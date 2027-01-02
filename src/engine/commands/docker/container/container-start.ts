import {
  hasPostgresPassword,
  runsDefaultCommand,
  startServer,
} from '../../../behaviours/main-process';
import { findUnsupportedCheck } from '../../../behaviours/health-checks';
import { mainWordsOf } from '../../../behaviours/main-words';
import type { ServerStart } from '../../../behaviours/main-process';
import { mainTerminalOf } from '../../../behaviours/processes';
import { serverStartEvents } from '../../../behaviours/server-files';
import { createId } from '../../../format/id';
import { PlanBuilder } from '../../../plan/plan-builder';
import { applyEvents } from '../../../state/apply-event';
import { findFreeIpAddress } from '../../../state/ip-addresses';
import { findPortHolder } from '../../../state/selectors';
import type { MachineEvent } from '../../../types/events';
import type {
  Container,
  Image,
  LogLine,
  Machine,
  PlannedExit,
  PublishedPort,
} from '../../../types/machine';
import type { ForegroundContainer, OutputLine } from '../../../types/plan';
import { isInteractiveShell, planProgram } from '../../in-container/programs';
import type { ProgramPlan } from '../../in-container/programs';
import { describePathProblem, exitCodeOfProblem } from '../../in-container/program-path';
import type { StartScript } from '../../in-container/start-scripts';
import {
  describeScriptFailure,
  shellOfScript,
  startScriptOf,
} from '../../in-container/start-scripts';
import {
  addExitStep,
  exitEvents,
  KILLED_EXIT_CODE,
  logToOutput,
  requireContainer,
  requireImage,
} from './container-lifecycle';

/*
 * Starting the main process of a container, for "docker run" and "docker start". The order
 * of the steps follows 08-simulator-spec.md, section 7, and the messages come from
 * docs/real-output/01-images-containers-volumes-networks.md and 08-containers.md.
 */

/** How long the start of a main process takes at least. */
const START_MS = 300;

/** What "docker inspect" shows for a container whose process was never tried. */
const NO_START_EXIT_CODE = 128;
const PROGRAM_NOT_FOUND_EXIT_CODE = 127;

/** How wide the terminal is for a program nobody watches. */
const DEFAULT_TERMINAL_COLUMNS = 80;

type RunningProgram = Extract<ProgramPlan, { kind: 'ran' }>;

interface StartOptions {
  nowMs: number;
  isAttached: boolean;
  terminalColumns: number;
}

interface ProcessOptions extends StartOptions {
  startedBy: 'student' | 'restart-policy';
}

/** How the container's main process was started, as a run or a start reports it. */
export type StartResult =
  | {
      kind: 'started';
      /** What the process printed straight away, for an attached client. */
      output: OutputLine[];
      /** True when the process already ended inside this plan. */
      hasEnded: boolean;
      exitCode: number;
      /** What an attached client shows from now on, when the program goes on by itself. */
      attachment?: ForegroundContainer;
    }
  /** The daemon's message, without "Error response from daemon: " in front. */
  | { kind: 'failed'; daemonMessage: string; exitCode: number; hint?: string }
  | { kind: 'unsupported'; what: string };

/** Starts the container's main process. The container must exist in the builder's machine. */
export function addStartSteps(
  builder: PlanBuilder,
  containerId: string,
  options: StartOptions,
): StartResult {
  const container = requireContainer(builder.machine, containerId);
  const image = requireImage(builder.machine, container);
  const conflict = findPortConflict(builder, container);
  if (conflict !== null) {
    return conflict;
  }
  addIsolationSteps(builder, container, image);
  // The process starts after the steps before it, as on a real computer.
  const nowMs = options.nowMs + builder.elapsedMs;
  const result = startMainProcess(builder, container, image, {
    ...options,
    nowMs,
    startedBy: 'student',
  });
  const started = builder.machine.containers[containerId];
  const unsupportedCheck =
    started?.status === 'running' ? findUnsupportedCheck(builder.machine, started, nowMs) : null;
  return unsupportedCheck === null ? result : { kind: 'unsupported', what: unsupportedCheck };
}

/** The restart policy starts the container again at atMs. Nobody asked, so only events come. */
export function restartEvents(machine: Machine, containerId: string, atMs: number): MachineEvent[] {
  const builder = new PlanBuilder(machine);
  const container = requireContainer(machine, containerId);
  const image = requireImage(machine, container);
  addIsolationSteps(builder, container, image);
  const result = startMainProcess(builder, container, image, {
    nowMs: atMs,
    isAttached: false,
    terminalColumns: DEFAULT_TERMINAL_COLUMNS,
    startedBy: 'restart-policy',
  });
  if (result.kind !== 'started') {
    // What worked the first time can meet something the simulator does not know, for example
    // on another container. Then the container stays as its last run left it.
    return exitEvents(container, container.finishedAtMs ?? atMs, container.exitCode ?? 0);
  }
  return builder.succeed().steps.flatMap((step) => step.events);
}

function startMainProcess(
  builder: PlanBuilder,
  container: Container,
  image: Image,
  options: ProcessOptions,
): StartResult {
  if (runsDefaultCommand(container, image) && image.behaviourId !== 'interactive-shell') {
    return startDefaultProcess(builder, container, image, options);
  }
  const [firstWord = ''] = mainWordsOf(container);
  if (firstWord.startsWith('-') && startScriptOf(container)?.takesOptions === true) {
    return startServerWithOptions(builder, container, image, options);
  }
  return startProgram(builder, container, options);
}

/**
 * "docker run postgres -e NAME=value": the scripts of postgres and redis hand words that start
 * with "-" to their server. The simulator knows only how postgres gives up before it.
 */
function startServerWithOptions(
  builder: PlanBuilder,
  container: Container,
  image: Image,
  options: ProcessOptions,
): StartResult {
  const givesUpFirst = image.behaviourId === 'database' && !hasPostgresPassword(container);
  return givesUpFirst
    ? startDefaultProcess(builder, container, image, options)
    : {
        kind: 'unsupported',
        what: `${container.imageReference} with the options "${container.command.slice(1).join(' ')}"`,
      };
}

function findPortConflict(builder: PlanBuilder, container: Container): StartResult | null {
  for (const port of container.ports) {
    const holder = findPortHolder(builder.machine, port.hostIp, port.hostPort, port.protocol);
    if (holder === null || holder.id === container.id) {
      continue;
    }
    const endpointId = createId(
      builder.machine.seed,
      builder.machine.eventCount,
      `endpoint:${container.id}`,
    );
    const daemonMessage = `failed to set up container networking: driver failed programming external connectivity on endpoint ${container.name} (${endpointId}): Bind for ${port.hostIp}:${String(port.hostPort)} failed: port is already allocated`;
    builder.addStep({
      title: 'Port already taken',
      narration: `Host port ${String(port.hostPort)} already belongs to ${holder.name}, so this container cannot use it.`,
      events: [
        { type: 'trace.port-conflict', hostPort: port.hostPort, holderContainerId: holder.id },
        {
          type: 'container.start-failed',
          containerId: container.id,
          exitCode: NO_START_EXIT_CODE,
          error: daemonMessage,
        },
      ],
      durationMs: 300,
    });
    return {
      kind: 'failed',
      exitCode: 125,
      daemonMessage,
      hint: `${holder.name} uses port ${String(port.hostPort)}. Choose another number before the colon, as in -p ${String(findNextFreePort(builder, port))}:${String(port.containerPort)}, or remove ${holder.name} first.`,
    };
  }
  return null;
}

/** The next number up that a new container could have. */
function findNextFreePort(builder: PlanBuilder, taken: PublishedPort): number {
  let hostPort = taken.hostPort + 1;
  while (findPortHolder(builder.machine, taken.hostIp, hostPort, taken.protocol) !== null) {
    hostPort += 1;
  }
  return hostPort;
}

function addIsolationSteps(builder: PlanBuilder, container: Container, image: Image): void {
  const layerCount = image.layers.filter((layer) => !layer.isMetadataOnly).length + 1;
  builder.addStep({
    title: 'Prepare the files',
    narration:
      "The image's layers are stacked under the container's own writable layer, not copied.",
    events: [{ type: 'trace.filesystem-mounted', containerId: container.id, layerCount }],
    durationMs: 300,
  });
  builder.addStep({
    title: 'Isolate the process',
    narration: 'The process gets its own view of processes, network and files, and its own limits.',
    events: [
      {
        type: 'trace.namespaces-created',
        containerId: container.id,
        namespaces: ['pid', 'net', 'mnt', 'uts', 'ipc'],
      },
      { type: 'trace.cgroup-created', containerId: container.id },
    ],
    durationMs: 300,
  });
  const bridge = Object.values(builder.machine.networks).find(
    (network) => network.name === 'bridge',
  );
  const ipAddress = bridge === undefined ? null : findFreeIpAddress(builder.machine, bridge);
  if (bridge !== undefined && ipAddress !== null) {
    builder.addStep({
      title: 'Connect the network',
      narration: `The container joins the default bridge network with the address ${ipAddress}.`,
      events: [
        {
          type: 'network.connected',
          containerId: container.id,
          endpoint: { networkId: bridge.id, ipAddress, aliases: [] },
        },
      ],
      durationMs: 300,
    });
  }
}

function startDefaultProcess(
  builder: PlanBuilder,
  container: Container,
  image: Image,
  options: ProcessOptions,
): StartResult {
  const { nowMs, isAttached } = options;
  const server = startServer(container, image, nowMs);
  if ('unsupported' in server) {
    return { kind: 'unsupported', what: server.unsupported };
  }
  const plannedExit = readServerExit(server, nowMs);
  const hasEnded = server.exitsAfterMs === 0;
  // An attached terminal shows the lines of a server that goes on running as they come.
  const showsLinesLater = isAttached && !hasEnded;
  builder.addStep({
    title: 'Start the process',
    narration: 'The main process starts. The container lives as long as this process does.',
    events: [
      {
        type: 'container.started',
        containerId: container.id,
        atMs: nowMs,
        plannedExit,
        startedBy: options.startedBy,
      },
      { type: 'container.logged', containerId: container.id, lines: server.logs },
      ...serverStartEvents(container, image, server.logs, plannedExit !== null),
    ],
    output: isAttached && hasEnded ? server.logs.map(logToOutput) : [],
    durationMs: showsLinesLater ? 0 : START_MS,
  });
  if (showsLinesLater) {
    addArrivingLines(builder, container.id, server.logs, nowMs);
  }
  if (hasEnded) {
    addExitStep(builder, container.id, nowMs, server.exitCode);
  }
  return {
    kind: 'started',
    output: server.logs.map(logToOutput),
    hasEnded,
    exitCode: server.exitCode,
  };
}

function readServerExit(server: ServerStart, startMs: number): PlannedExit | null {
  return server.exitsAfterMs === null
    ? null
    : { atMs: startMs + server.exitsAfterMs, exitCode: server.exitCode };
}

/**
 * An attached terminal shows the lines as the server writes them, one step for each moment.
 * Ctrl+C then stops the server where it is, and the lines after that never come.
 */
function addArrivingLines(
  builder: PlanBuilder,
  containerId: string,
  logs: readonly LogLine[],
  startMs: number,
): void {
  const times = [...new Set([startMs, ...logs.map((line) => line.atMs)])].sort(
    (first, second) => first - second,
  );
  times.forEach((atMs, index) => {
    const nextMs = times[index + 1] ?? Math.max(atMs, startMs + START_MS);
    builder.addStep({
      title: 'The main process writes to its log',
      output: logs.filter((line) => line.atMs === atMs).map(logToOutput),
      durationMs: nextMs - atMs,
      attachment: foregroundOf(containerId, null),
    });
  });
}

/** What Ctrl+C reaches while the container holds the terminal. */
export function foregroundOf(
  containerId: string,
  waitingShell: ForegroundContainer['waitingShell'],
  shownUntilMs: number | null = null,
): ForegroundContainer {
  return {
    kind: 'foreground-container',
    containerIds: [containerId],
    ignoredInterrupts: 0,
    waitingShell,
    shownUntilMs,
  };
}

function startProgram(
  builder: PlanBuilder,
  container: Container,
  options: ProcessOptions,
): StartResult {
  const words = mainWordsOf(container);
  const started: MachineEvent = {
    type: 'container.started',
    containerId: container.id,
    atMs: options.nowMs,
    plannedExit: null,
    startedBy: options.startedBy,
  };
  // The program is planned on the machine as it finds it: with its container running.
  const machine = applyEvents(builder.machine, [started]);
  const result = failInScript(
    planMainProgram(machine, container.id, words, options),
    machine,
    container,
  );
  if (result.kind === 'unsupported') {
    return result;
  }
  if (result.kind === 'not-found') {
    return failToStart(builder, container, {
      reason: `exec: "${result.program}": executable file not found in $PATH`,
      exitCode: PROGRAM_NOT_FOUND_EXIT_CODE,
      narration: `The image has no program called ${result.program}, so the container cannot start. It never ran.`,
    });
  }
  if (result.kind === 'bad-path') {
    return failToStart(builder, container, {
      reason: describePathProblem(result.path, result.problem),
      exitCode: exitCodeOfProblem(result.problem),
      narration: `There is no program to run at ${result.path}, so the container cannot start. It never ran.`,
    });
  }
  // With its input open, through a terminal or -i alone, a shell waits for commands.
  if ((container.hasTty || container.isInteractive) && isInteractiveShell(words)) {
    return startWaitingShell(builder, container, options);
  }
  if (result.roundMs !== undefined) {
    return startLoop(
      builder,
      container.id,
      started,
      { ...result, roundMs: result.roundMs },
      options,
    );
  }
  const plannedExit = readPlannedExit(result, options.nowMs);
  builder.addStep({
    title: 'Start the process',
    narration: `The container runs ${words.join(' ')} as its main process.`,
    events: [{ ...started, plannedExit }],
    durationMs: START_MS,
  });
  const output = result.plan.steps.flatMap((step) => step.output);
  addProgramSteps(builder, container.id, result, options);
  if (plannedExit !== null && (options.isAttached || plannedExit.atMs === options.nowMs)) {
    addExitStep(builder, container.id, plannedExit.atMs, plannedExit.exitCode);
    return { kind: 'started', output, hasEnded: true, exitCode: plannedExit.exitCode };
  }
  return { kind: 'started', output, hasEnded: false, exitCode: 0 };
}

/** In an image with a start script, that script runs first, and says what it cannot start. */
function failInScript(result: ProgramPlan, machine: Machine, container: Container): ProgramPlan {
  const script = startScriptOf(container);
  if (script === null || (result.kind !== 'not-found' && result.kind !== 'bad-path')) {
    return result;
  }
  const [program, problem] =
    result.kind === 'bad-path'
      ? ([result.path, result.problem] as const)
      : ([result.program, 'not-found'] as const);
  if (script.shellKind === 'ash' && program.startsWith('-')) {
    return failAtOption(script, program, machine);
  }
  const exitCode =
    problem === 'not-found' ? PROGRAM_NOT_FOUND_EXIT_CODE : exitCodeOfProblem(problem);
  const message = describeScriptFailure(script, program, problem).join('\n');
  return { kind: 'ran', plan: new PlanBuilder(machine).fail(message, exitCode), runsForMs: 0 };
}

/** ash reads "-e" as an option of its own "exec". */
function failAtOption(script: StartScript, option: string, machine: Machine): ProgramPlan {
  if (!/^-[b-z]$/.test(option)) {
    return { kind: 'unsupported', what: `${option} after the image name` };
  }
  const message = `${script.path}: exec: line ${String(script.line)}: illegal option ${option}`;
  return { kind: 'ran', plan: new PlanBuilder(machine).fail(message, 2), runsForMs: 0 };
}

/** Plans the program on a machine where its container already runs. */
function planMainProgram(
  machine: Machine,
  containerId: string,
  words: readonly string[],
  options: { nowMs: number; terminalColumns: number },
): ProgramPlan {
  const container = requireContainer(machine, containerId);
  const script = startScriptOf(container);
  const planWords = (programWords: readonly string[]) =>
    planProgram(programWords, {
      machine,
      container,
      ...(script === null ? {} : { shell: shellOfScript(script) }),
      nowMs: options.nowMs,
      isTerminal: container.hasTty,
      terminalColumns: options.terminalColumns,
      user: container.user,
      workingDir: container.workingDir,
      extraEnv: {},
      isMainProgram: true,
      process: {
        pid: 1,
        parentPid: 0,
        terminal: mainTerminalOf(container),
        isRemembered: true,
        listBeside: () => [],
      },
    });
  if (script?.handsWordsTo === undefined) {
    return planWords(words);
  }
  // The script of Node.js gives node everything that is not a program.
  const withNode = [script.handsWordsTo, ...words];
  if (words[0]?.startsWith('-') === true) {
    return planWords(withNode);
  }
  const result = planWords(words);
  const isProgram =
    result.kind !== 'not-found' &&
    (result.kind !== 'bad-path' || result.problem === 'is-directory');
  return isProgram ? result : planWords(withNode);
}

type LoopingProgram = RunningProgram & { roundMs: number };

/**
 * An endless loop notes its first round at once, with the time each line will be written.
 * plan-elapsed-time.ts plans every later round when it is due.
 */
function startLoop(
  builder: PlanBuilder,
  containerId: string,
  started: MachineEvent,
  program: LoopingProgram,
  options: ProcessOptions,
): StartResult {
  const { nowMs } = options;
  const lines = loopLines(program, nowMs).filter((line) => line.atMs === nowMs);
  const attachment = foregroundOf(containerId, program.waitingShell?.shell ?? null, nowMs);
  builder.addStep({
    title: 'Start the process',
    narration:
      'The container runs an endless loop as its main process, so it never ends by itself.',
    events: [started, ...roundEvents(containerId, program, nowMs)],
    output: options.isAttached ? lines.map(logToOutput) : [],
    durationMs: START_MS,
    attachment: options.isAttached ? attachment : null,
  });
  return { kind: 'started', output: [], hasEnded: false, exitCode: 0, attachment };
}

/** The round of an endless loop that starts at atMs: what it does and writes, and its length. */
export function planLoopRound(
  machine: Machine,
  containerId: string,
  atMs: number,
): { events: MachineEvent[]; roundMs: number } {
  const container = requireContainer(machine, containerId);
  const words = mainWordsOf(container);
  const options = { nowMs: atMs, terminalColumns: DEFAULT_TERMINAL_COLUMNS };
  const result = planMainProgram(machine, containerId, words, options);
  if (result.kind !== 'ran' || result.roundMs === undefined) {
    throw new Error(`Container ${container.name} no longer runs its loop.`);
  }
  const program = { ...result, roundMs: result.roundMs };
  return { events: roundEvents(containerId, program, atMs), roundMs: program.roundMs };
}

function roundEvents(containerId: string, program: LoopingProgram, atMs: number): MachineEvent[] {
  return [
    ...program.plan.steps.flatMap((step) => step.events),
    { type: 'container.logged', containerId, lines: loopLines(program, atMs) },
    {
      type: 'container.round-planned',
      containerId,
      atMs,
      nextRoundAtMs: atMs + program.roundMs,
    },
  ];
}

/** Each line with the moment its command prints it. */
function loopLines(program: LoopingProgram, startMs: number): LogLine[] {
  let atMs = startMs;
  return program.plan.steps.flatMap((step) => {
    const lines = step.output.map(({ stream, text }) => ({ atMs, stream, text }));
    atMs += step.durationMs;
    return lines;
  });
}

function startWaitingShell(
  builder: PlanBuilder,
  container: Container,
  options: ProcessOptions,
): StartResult {
  builder.addStep({
    title: 'Start the shell',
    narration: 'The shell starts and waits for commands from the terminal.',
    events: [
      {
        type: 'container.started',
        containerId: container.id,
        atMs: options.nowMs,
        plannedExit: null,
        startedBy: options.startedBy,
      },
    ],
    durationMs: START_MS,
  });
  return { kind: 'started', output: [], hasEnded: false, exitCode: 0 };
}

/** When the program ends by itself. Null when it does not. */
function readPlannedExit(program: RunningProgram, startMs: number): PlannedExit | null {
  if (program.runsForMs === null) {
    return null;
  }
  const end = { atMs: startMs + program.runsForMs, exitCode: program.plan.exitCode };
  return endsOutOfMemory(program) ? { ...end, isOutOfMemory: true } : end;
}

/** True when the end of the program itself comes from a full memory, not that of a helper. */
function endsOutOfMemory({ plan }: RunningProgram): boolean {
  return plan.exitCode === KILLED_EXIT_CODE && plan.steps.some(hasFullMemory);
}

function hasFullMemory(step: { events: readonly MachineEvent[] }): boolean {
  return step.events.some(({ type }) => type === 'container.memory-exhausted');
}

/**
 * What the program does and prints. In the foreground each step lasts as long as it does in
 * the program; in the background everything is noted at once, with the time it will happen.
 */
function addProgramSteps(
  builder: PlanBuilder,
  containerId: string,
  program: RunningProgram,
  options: { nowMs: number; isAttached: boolean },
): void {
  const { waitingShell } = program;
  // In the background the memory is not full yet: the event comes with the planned end.
  const waitsForEnd = !options.isAttached && endsOutOfMemory(program);
  let atMs = options.nowMs;
  program.plan.steps.forEach((step, index) => {
    const lines: LogLine[] = step.output.map(({ stream, text }) => ({ atMs, stream, text }));
    const isShellWaiting = waitingShell !== undefined && index < waitingShell.untilStep;
    const events = step.events.filter(
      ({ type }) => !waitsForEnd || type !== 'container.memory-exhausted',
    );
    builder.addStep({
      ...(hasFullMemory(step) ? step : { title: 'Run the program' }),
      events: [...events, { type: 'container.logged', containerId, lines }],
      output: options.isAttached ? step.output : [],
      durationMs: options.isAttached ? step.durationMs : 0,
      attachment: foregroundOf(containerId, isShellWaiting ? waitingShell.shell : null),
    });
    atMs += step.durationMs;
  });
}

/** Nothing can be run, so no process ever starts and neither does the container. */
function failToStart(
  builder: PlanBuilder,
  container: Container,
  failure: { reason: string; exitCode: number; narration: string },
): StartResult {
  const { reason, exitCode, narration } = failure;
  const daemonMessage = `failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: ${reason}`;
  builder.addStep({
    title: 'No such program',
    narration,
    events: [
      {
        type: 'container.start-failed',
        containerId: container.id,
        exitCode,
        error: daemonMessage,
      },
    ],
    durationMs: START_MS,
  });
  return { kind: 'failed', exitCode, daemonMessage };
}
