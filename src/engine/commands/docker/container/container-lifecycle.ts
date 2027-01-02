import { endsWhenAsked, stopServerLogs, stopSignalOf } from '../../../behaviours/main-process';
import type { SignalTarget, StopSignal } from '../../../behaviours/main-process';
import { serverShutdownEvents } from '../../../behaviours/server-files';
import { planNextStart } from '../../../behaviours/restart-policy';
import { createContainerName, describeBadName } from '../../../format/container-name';
import { createId } from '../../../format/id';
import { needEngineData } from '../../../data/engine-data';
import type { PlanBuilder } from '../../../plan/plan-builder';
import { findImageOf, isContainerUp, listContainers } from '../../../state/selectors';
import type { MachineEvent, SignalName } from '../../../types/events';
import type {
  BuiltFiles,
  Container,
  Healthcheck,
  Image,
  LogLine,
  Machine,
} from '../../../types/machine';
import type { OutputLine } from '../../../types/plan';
import type { ContainerRequest } from './container-options';
import { choosePorts } from './container-options';

/*
 * Creating and stopping containers, shared by the commands that do. The messages come from
 * docs/real-output/08-containers.md and 14-starting-and-stopping.md. Starting them is in
 * container-start.ts.
 */

/** 128 + 9, the number of SIGKILL. */
export const KILLED_EXIT_CODE = 137;

export function nameConflictMessage(name: string, holder: Container): string {
  return `Conflict. The container name "/${name}" is already in use by container "${holder.id}". You have to remove (or rename) that container to be able to reuse that name.`;
}

export type BuiltContainer =
  | { kind: 'built'; container: Container }
  | { kind: 'name-taken'; holder: Container }
  | { kind: 'no-command' }
  | { kind: 'bad-name'; message: string };

/** A new container in the Created state, or the container already using the name. */
export function buildContainer(
  request: ContainerRequest,
  image: Image,
  machine: Machine,
  nowMs: number,
): BuiltContainer {
  const nameProblem = request.name === null ? null : describeBadName(request.name);
  if (nameProblem !== null) {
    return { kind: 'bad-name', message: nameProblem };
  }
  const containers = listContainers(machine);
  const holder = containers.find((container) => container.name === request.name);
  if (request.name !== null && holder !== undefined) {
    return { kind: 'name-taken', holder };
  }
  const name =
    request.name ??
    createContainerName(machine.seed, machine.eventCount, (candidate) =>
      containers.some((container) => container.name === candidate),
    );
  const id = createId(machine.seed, machine.eventCount, `container:${name}`);
  const { entrypoint, command } = readCommand(request, image);
  if (command.length === 0) {
    return { kind: 'no-command' };
  }
  const container: Container = {
    id,
    name,
    imageId: image.id,
    imageReference: request.imageText,
    command,
    entrypoint,
    hostname: request.hostname ?? id.slice(0, 12),
    status: 'created',
    health: 'none',
    healthChecks: { failingStreak: 0, log: [], nextAtMs: null },
    healthcheck: request.hasHealthcheck ? image.config.healthcheck : NO_HEALTHCHECK,
    exitCode: null,
    startError: '',
    createdAtMs: nowMs,
    startedAtMs: null,
    finishedAtMs: null,
    isOomKilled: false,
    plannedExit: null,
    nextRoundAtMs: null,
    server: null,
    env: mergeEnvironment(request.env, image.config.env),
    workingDir: request.workingDir ?? image.config.workingDir,
    user: request.user ?? image.config.user,
    ports: choosePorts(request.ports, image.config.exposedPorts, request.publishesAll, containers),
    mounts: [],
    endpoints: [],
    limits: {
      memoryBytes: request.memoryBytes,
      memorySwapBytes: null,
      cpus: request.cpus,
      pids: request.pidsLimit,
    },
    restartPolicy: request.restartPolicy,
    restarts: { count: 0, waitMs: 0, nextStartAtMs: null },
    programs: { lastPid: 0, started: [] },
    packages: { hasLists: false, installed: [] },
    built: image.built === null ? null : builtFilesOf(image.built),
    isAutoRemoved: request.isAutoRemoved,
    isDetached: request.isDetached,
    isInteractive: request.isInteractive,
    hasTty: request.hasTty,
    publishesAllPorts: request.publishesAll,
    labels: { ...image.config.labels, ...request.labels },
    writableLayer: {},
    logs: [],
  };
  return { kind: 'built', container };
}

/** What --no-healthcheck leaves in the container. */
const NO_HEALTHCHECK: Healthcheck = {
  test: ['NONE'],
  intervalMs: 0,
  timeoutMs: 0,
  retries: 0,
  startPeriodMs: 0,
};

/** --entrypoint replaces ENTRYPOINT, and with it the image's own CMD, which belonged to it. */
function readCommand(
  { entrypoint: given, commandWords }: ContainerRequest,
  { config }: Image,
): { entrypoint: string[]; command: string[] } {
  if (given === null) {
    const words = commandWords.length > 0 ? commandWords : config.cmd;
    return { entrypoint: config.entrypoint, command: [...config.entrypoint, ...words] };
  }
  const entrypoint = given === '' ? [] : [given];
  return { entrypoint, command: [...entrypoint, ...commandWords] };
}

/**
 * Docker puts the variables the student gave first, then the image's own that they did
 * not replace, as "docker inspect" shows in Config.Env.
 */
function mergeEnvironment(
  given: Readonly<Record<string, string>>,
  fromImage: Readonly<Record<string, string>>,
): Record<string, string> {
  const environment = { ...given };
  for (const [name, value] of Object.entries(fromImage)) {
    environment[name] ??= value;
  }
  return environment;
}

/** A container keeps what its image brought, so that its files can be read without the image. */
function builtFilesOf({ baseImageId, files, packages }: BuiltFiles): BuiltFiles {
  return { baseImageId, files, packages };
}

export function addCreateStep(builder: PlanBuilder, container: Container): void {
  builder.addStep({
    title: 'Create the container',
    narration: 'A container is the image plus a thin writable layer of its own.',
    events: [{ type: 'container.created', container }],
    durationMs: 300,
  });
}

/** The process ended by itself. A container started with --rm is removed with it. */
export function addExitStep(
  builder: PlanBuilder,
  containerId: string,
  atMs: number,
  exitCode: number,
) {
  const container = requireContainer(builder.machine, containerId);
  const events = ownEndEvents(container, atMs, exitCode);
  builder.addStep({
    title: 'The process ends',
    narration: describeEnd(container, events),
    events,
    durationMs: 200,
  });
}

export function describeEnd(container: Container, events: readonly MachineEvent[]): string {
  if (events.some((event) => event.type === 'container.restarting')) {
    return 'The main process ended. The restart policy makes Docker start it again after a wait.';
  }
  return container.isAutoRemoved
    ? 'The main process ended, so the container stopped, and --rm removed it.'
    : 'The main process ended, so the container stopped. It stays until it is removed.';
}

/** The main process ended by itself, so the restart policy decides what comes next. */
export function ownEndEvents(container: Container, atMs: number, exitCode: number): MachineEvent[] {
  const next = planNextStart(container, atMs, exitCode);
  return next === null
    ? exitEvents(container, atMs, exitCode)
    : [{ type: 'container.restarting', containerId: container.id, atMs, exitCode, ...next }];
}

/**
 * "docker stop" and "docker kill": signal the main process and wait for it to end.
 * A server ends on its own signal with code 0; a process that ignores the signal, like
 * "sleep" or a postgres that is still setting itself up, is killed after the wait and
 * ends with 137.
 */
export function addStopSteps(
  builder: PlanBuilder,
  containerId: string,
  nowMs: number,
  how: 'stop' | 'kill',
): void {
  const container = requireContainer(builder.machine, containerId);
  const image = findImageOf(builder.machine, container);
  if (image === undefined || !isContainerUp(container)) {
    return;
  }
  if (container.status === 'restarting') {
    addEndOfRestartsStep(builder, container);
    return;
  }
  const signal = how === 'kill' ? 'SIGKILL' : stopSignalOf(image);
  if (container.server !== null && signal !== 'SIGKILL') {
    addServerStopSteps(builder, container, signal, nowMs);
    return;
  }
  const endsOnSignal = how === 'stop' && endsWhenAsked(container, image, nowMs);
  const signalledForMs = addSignalSteps(builder, containerId, signal, endsOnSignal);
  const atMs = nowMs + signalledForMs;
  const shutdown =
    endsOnSignal && signal !== 'SIGKILL'
      ? shutDownServer(container, image, { name: signal, target: 'main-process' }, atMs)
      : { logs: [], events: [], endedAtMs: atMs };
  const end = exitEvents(container, shutdown.endedAtMs, endsOnSignal ? 0 : KILLED_EXIT_CODE);
  builder.addStep({
    title: 'The container stops',
    narration: describeEnd(container, end),
    events: [...shutdown.events, ...end],
    durationMs: 300,
  });
}

/** A web server of the student: most of them ignore the signal. */
function addServerStopSteps(
  builder: PlanBuilder,
  container: Container,
  signal: StopSignal,
  nowMs: number,
): void {
  const ask = (atMs: number) =>
    needEngineData('app-programs').end(container, { name: signal, target: 'main-process' }, atMs);
  const endsOnSignal = typeof ask(nowMs) !== 'string';
  const atMs = nowMs + addSignalSteps(builder, container.id, signal, endsOnSignal);
  const answer = ask(atMs);
  const { exitCode, logs } =
    typeof answer === 'string' ? { exitCode: KILLED_EXIT_CODE, logs: [] } : answer;
  const end = exitEvents(container, atMs, exitCode);
  builder.addStep({
    title: 'The container stops',
    narration: describeEnd(container, end),
    events: [{ type: 'container.logged', containerId: container.id, lines: logs }, ...end],
    durationMs: 300,
  });
}

/** No process runs during the wait, so there is nothing to signal: Docker only stops trying. */
function addEndOfRestartsStep(builder: PlanBuilder, container: Container): void {
  builder.addStep({
    title: 'Stop restarting',
    narration: 'The container was waiting for its next start. Now it stays stopped.',
    events: exitEvents(container, container.finishedAtMs ?? 0, container.exitCode ?? 0),
    durationMs: 300,
  });
}

/** What a server logs and removes as it shuts down, and when it is done. */
export function shutDownServer(
  container: Container,
  image: Image,
  signal: { name: StopSignal; target: SignalTarget },
  atMs: number,
): { logs: LogLine[]; events: MachineEvent[]; endedAtMs: number } {
  const logs = stopServerLogs(container, image, signal, atMs);
  return {
    logs,
    events: [
      { type: 'container.logged', containerId: container.id, lines: logs },
      ...serverShutdownEvents(container, image, atMs),
    ],
    endedAtMs: Math.max(atMs, logs.at(-1)?.atMs ?? atMs),
  };
}

/** The container stops and stays stopped. One started with --rm is removed with it. */
export function exitEvents(container: Container, atMs: number, exitCode: number): MachineEvent[] {
  const events: MachineEvent[] = [
    { type: 'container.exited', containerId: container.id, atMs, exitCode },
  ];
  if (container.isAutoRemoved) {
    events.push({ type: 'container.removed', containerId: container.id });
  }
  return events;
}

/** Sends the signal, and SIGKILL after a wait when it is ignored. Returns how long that took. */
function addSignalSteps(
  builder: PlanBuilder,
  containerId: string,
  signal: SignalName,
  endsOnSignal: boolean,
): number {
  const startedMs = builder.elapsedMs;
  builder.addStep({
    title: `Send ${signal}`,
    narration:
      signal === 'SIGKILL'
        ? 'SIGKILL ends the process at once. It gets no chance to clean up.'
        : 'docker stop asks the main process to end, and waits for it.',
    events: [{ type: 'trace.process-signal', containerId, signal }],
    durationMs: 300,
  });
  if (signal !== 'SIGKILL' && !endsOnSignal) {
    builder.addStep({
      title: 'Wait, then SIGKILL',
      narration: `The process ignored ${signal}, so after the wait Docker kills it.`,
      events: [{ type: 'trace.process-signal', containerId, signal: 'SIGKILL' }],
      durationMs: 1000,
    });
  }
  return builder.elapsedMs - startedMs;
}

/** The image a container was made from, which stays as long as the container does. */
export function requireImage(machine: Machine, container: Container): Image {
  const image = findImageOf(machine, container);
  if (image === undefined) {
    throw new Error(`Container ${container.name} has no image.`);
  }
  return image;
}

export function requireContainer(machine: Machine, containerId: string): Container {
  const container = machine.containers[containerId];
  if (container === undefined) {
    throw new Error(`No container ${containerId}.`);
  }
  return container;
}

export function logToOutput(line: LogLine): OutputLine {
  return {
    stream: line.stream,
    text: line.text,
    tone: 'normal',
    replaceKey: null,
    hasNewline: true,
  };
}
