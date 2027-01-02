import { findUser } from '../behaviours/users';
import { catalogueNameOf } from '../catalogue/catalogue';
import { planProgram } from '../commands/in-container/programs';
import type { ProgramPlan } from '../commands/in-container/programs';
import { applyEvents } from '../state/apply-event';
import type { FileTree, Image, Machine, PackageState } from '../types/machine';
import type { CommandPlan } from '../types/plan';
import { createId } from '../format/id';
import type { FileStep } from './stage-step';
import { layerSizeBytes } from './layer-size';
import { BUILD_HOSTNAME, createBuildContainer, NO_PACKAGES } from './stage-files';
import type { StageFiles } from './stage-files';

/*
 * RUN: the command really runs in the simulator, in a container that is thrown away, and what
 * it changed becomes the layer. So it finds and misses the same files and programs as
 * "docker run" does. Texts from docs/real-output/25-run-in-a-build.md.
 */

export type RunStep = Extract<FileStep, { kind: 'run' }>;

export interface LogLine {
  afterMs: number;
  text: string;
}

export type RunResult =
  | {
      kind: 'done';
      log: LogLine[];
      runsForMs: number;
      files: FileTree;
      packages: PackageState;
      sizeBytes: number;
      /** False when the simulator cannot do what the command does, and says so. */
      isReal: boolean;
    }
  /** The reason in Docker's words, such as "exit code: 1". */
  | { kind: 'failed'; log: LogLine[]; runsForMs: number; reason: string }
  /** It would never end, and neither would the build. */
  | { kind: 'endless' };

const START_MS = 200;
/** One program that only prints something. */
const SHORT_RUN_MS = 300;

export function runStep(
  step: RunStep,
  files: StageFiles,
  machine: Machine,
  options: { key: string; nowMs: number; stepsAbove: readonly string[] },
): RunResult {
  const { machine: scratch, containerId } = createRunMachine(step, files, machine, options);
  const container = scratch.containers[containerId];
  if (container === undefined) {
    throw new Error('The container of a RUN command was not made.');
  }
  if (findUser(container, step.user) === null) {
    const [name = ''] = step.user.split(':');
    const reason = `unable to find user ${name}: no matching entries in passwd file`;
    return { kind: 'failed', log: [], runsForMs: START_MS, reason };
  }
  const result = planProgram(step.words, {
    machine: scratch,
    container,
    nowMs: options.nowMs,
    isTerminal: false,
    terminalColumns: 80,
    user: step.user,
    workingDir: step.workingDir,
    extraEnv: {},
    process: { pid: 1, parentPid: 0, terminal: '?', isRemembered: false, listBeside: () => [] },
  });
  return result.kind === 'unsupported'
    ? (findMissingLists(step, options.stepsAbove) ?? describeNotReallyRun(step, files))
    : readResult(result, step, { scratch, containerId });
}

/** A copy of the student's machine with the image so far and a container of it. */
function createRunMachine(
  step: RunStep,
  files: StageFiles,
  machine: Machine,
  { key, nowMs }: { key: string; nowMs: number },
): { machine: Machine; containerId: string } {
  const containerId = createId(machine.seed, machine.eventCount, `build:${key}`);
  const imageId = `sha256:${key}`;
  const config = { env: step.env, user: step.user, workingDir: step.workingDir };
  const container = createBuildContainer({
    id: containerId,
    imageId,
    files,
    config,
    command: step.words,
    nowMs,
  });
  const bridge = Object.values(machine.networks).find(({ name }) => name === 'bridge');
  const endpoint = { networkId: bridge?.id ?? '', ipAddress: '172.17.0.254', aliases: [] };
  return {
    containerId,
    machine: applyEvents(machine, [
      { type: 'image.added', image: createRunImage(imageId, files, step) },
      { type: 'container.created', container },
      { type: 'network.connected', containerId, endpoint },
      {
        type: 'container.started',
        containerId,
        atMs: nowMs,
        plannedExit: null,
        startedBy: 'student',
      },
    ]),
  };
}

function createRunImage(id: string, files: StageFiles, step: RunStep): Image {
  return {
    id,
    tags: [],
    layers: [],
    contentSizeBytes: 0,
    diskUsageBytes: 0,
    createdAtMs: 0,
    config: {
      env: step.env,
      entrypoint: [],
      cmd: step.words,
      workingDir: step.workingDir,
      user: step.user,
      exposedPorts: [],
      volumePaths: [],
      labels: {},
      healthcheck: null,
    },
    behaviourId: 'one-shot',
    reusedLayerDigests: [],
    built: {
      ...files,
      stopSignal: '',
      shell: [],
      manifestDigest: '',
      attestationDigest: '',
      commit: null,
    },
  };
}

function readResult(
  result: Exclude<ProgramPlan, { kind: 'unsupported' }>,
  step: RunStep,
  run: { scratch: Machine; containerId: string },
): RunResult {
  switch (result.kind) {
    case 'not-found':
    case 'bad-path':
      return describeMissingProgram(step);
    case 'ran':
      return result.runsForMs === null
        ? { kind: 'endless' }
        : describeRun(result.plan, result.runsForMs, run);
  }
}

/** Only for the form with brackets: with a shell, the shell is always there. */
function describeMissingProgram(step: RunStep): RunResult {
  const [program = ''] = step.words;
  const text = `runc run failed: unable to start container process: error during container init: exec: "${program}": executable file not found in $PATH`;
  const log = [{ afterMs: START_MS, text }];
  return { kind: 'failed', log, runsForMs: SHORT_RUN_MS, reason: 'exit code: 1' };
}

/** What "apt-get install curl" adds to the images whose packages the simulator does not know. */
const APT_LAYER_BYTES: Readonly<Record<string, number>> = {
  'node:24-slim': 36_800_000,
  'python:3.14-slim': 38_800_000,
};

/** The images come without lists of packages, so "apt-get update" has to be there first. */
function findMissingLists(step: RunStep, stepsAbove: readonly string[]): RunResult | null {
  const command = step.words.join(' ');
  const [beforeInstall = '', wanted] = command.split(/\bapt-get (?:-\S+ )*install\b/);
  if (wanted === undefined || leavesLists(beforeInstall) || stepsAbove.some(leavesLists)) {
    return null;
  }
  const [words = ''] = wanted.split(/&&|;|\|/);
  const names = words.split(/\s+/).filter((word) => word !== '' && !word.startsWith('-'));
  const texts = [
    'Reading package lists...',
    'Building dependency tree...',
    'Reading state information...',
    ...names.map((name) => `E: Unable to locate package ${name}`),
  ];
  const log = texts.map((text, index) => ({ afterMs: START_MS + index * 50, text }));
  return { kind: 'failed', log, runsForMs: 2 * SHORT_RUN_MS, reason: 'exit code: 100' };
}

function leavesLists(command: string): boolean {
  const [, afterUpdate] = command.split(/\bapt-get (?:-\S+ )*update\b/);
  return afterUpdate !== undefined && !afterUpdate.includes('/var/lib/apt/lists');
}

/** A believable layer without any files. The build says that the command did not run. */
function describeNotReallyRun(step: RunStep, files: StageFiles): RunResult {
  const baseName = catalogueNameOf({ imageId: files.baseImageId, built: null });
  const isAptInstall = /\bapt-get\b.*\binstall\b/.test(step.words.join(' '));
  const added = isAptInstall ? (APT_LAYER_BYTES[baseName] ?? 0) : 0;
  return {
    kind: 'done',
    log: [],
    runsForMs: SHORT_RUN_MS,
    files: {},
    packages: NO_PACKAGES,
    sizeBytes: layerSizeBytes({}) + added,
    isReal: false,
  };
}

function describeRun(
  plan: CommandPlan,
  programMs: number,
  { scratch, containerId }: { scratch: Machine; containerId: string },
): RunResult {
  const { log, playsForMs } = readLog(plan);
  const runsForMs = Math.max(SHORT_RUN_MS, START_MS + Math.max(playsForMs, programMs));
  if (plan.exitCode !== 0) {
    return { kind: 'failed', log, runsForMs, reason: `exit code: ${String(plan.exitCode)}` };
  }
  const after = applyEvents(
    scratch,
    plan.steps.flatMap(({ events }) => events),
  ).containers[containerId];
  const files = after?.writableLayer ?? {};
  const packages = after?.packages ?? NO_PACKAGES;
  const sizeBytes = layerSizeBytes(files) + packageBytes(packages);
  return { kind: 'done', log, runsForMs, files, packages, sizeBytes, isReal: true };
}

/** The layers of "apk add --no-cache" and "apt-get install" in the recordings, for each package. */
const PACKAGE_BYTES = { curl: 5_390_000, 'iputils-ping': 2_000_000, lists: 3_000_000 };

export function packageBytes({ hasLists, installed }: PackageState): number {
  const names = hasLists ? [...installed, 'lists' as const] : installed;
  return names.reduce((total, name) => total + PACKAGE_BYTES[name], 0);
}

function readLog(plan: CommandPlan): { log: LogLine[]; playsForMs: number } {
  const log: LogLine[] = [];
  let playsForMs = 0;
  for (const step of plan.steps) {
    for (const { text } of step.output) {
      if (!isOnlyInContainers(text)) {
        log.push({ afterMs: START_MS + playsForMs, text: nameShell(text) });
      }
    }
    playsForMs += step.durationMs;
  }
  return { log, playsForMs };
}

/** What Docker adds to a container, and a build does not. */
function isOnlyInContainers(text: string): boolean {
  return text === `HOSTNAME=${BUILD_HOSTNAME}` || /(?:^|\s)\.dockerenv$/.test(text);
}

/** A build starts the shell with its path, and the shell puts that before its messages. */
function nameShell(text: string): string {
  return (
    text
      .replace(/^sh: /, '/bin/sh: ')
      // "docker run" counts the user's own group twice, and a build does not.
      .replace(/( gid=(\d+\(\w+\)) groups=\2),\2(?=,|$)/, '$1')
  );
}
