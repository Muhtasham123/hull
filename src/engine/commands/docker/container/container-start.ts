import { runsDefaultCommand, startServer } from '../../../behaviours/main-process';
import type { ServerStart } from '../../../behaviours/main-process';
import { serverStartEvents } from '../../../behaviours/server-files';
import { createId } from '../../../format/id';
import type { PlanBuilder } from '../../../plan/plan-builder';
import { applyEvents } from '../../../state/apply-event';
import { findFreeIpAddress } from '../../../state/ip-addresses';
import { findPortHolder } from '../../../state/selectors';
import type { MachineEvent } from '../../../types/events';
import type { Container, Image, LogLine, PlannedExit } from '../../../types/machine';
import type { ForegroundContainer, OutputLine } from '../../../types/plan';
import { isInteractiveShell, planProgram } from '../../in-container/programs';
import type { ProgramPlan } from '../../in-container/programs';
import { addExitStep, logToOutput, requireContainer } from './container-lifecycle';

/*
 * Starting the main process of a container, for "docker run" and "docker start". The order
 * of the steps follows 08-simulator-spec.md, section 7, and the messages come from
 * docs/real-output/01-images-containers-volumes-networks.md and 08-containers.md.
 */

/** How long the start of a main process takes at least. */
const START_MS = 300;

interface ProcessOptions {
  nowMs: number;
  isAttached: boolean;
  terminalColumns: number;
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
    }
  /** The daemon's message, without "Error response from daemon: " in front. */
  | { kind: 'failed'; daemonMessage: string; exitCode: number }
  | { kind: 'unsupported'; what: string };

/** Docker would start such a container again each time it ends, which is not simulated. */
const RESTART_LOOP = 'a restart policy on a process that ends by itself';

function restartsByItself(container: Container): boolean {
  return container.restartPolicy.kind !== 'no';
}

/** Starts the container's main process. The container must exist in the builder's machine. */
export function addStartSteps(
  builder: PlanBuilder,
  containerId: string,
  options: ProcessOptions,
): StartResult {
  const container = requireContainer(builder.machine, containerId);
  const image = builder.machine.images[container.imageId];
  if (image === undefined) {
    throw new Error(`Container ${container.name} has no image.`);
  }
  const conflict = findPortConflict(builder, container);
  if (conflict !== null) {
    return conflict;
  }
  addIsolationSteps(builder, container, image);
  // The process starts after the steps before it, as on a real computer.
  const startMs = options.nowMs + builder.elapsedMs;
  if (runsDefaultCommand(container, image) && image.behaviourId !== 'interactive-shell') {
    return startDefaultProcess(builder, container, image, { ...options, nowMs: startMs });
  }
  return startProgram(builder, container, image, { ...options, nowMs: startMs });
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
    builder.addStep({
      title: 'Port already taken',
      narration: `Host port ${String(port.hostPort)} already belongs to ${holder.name}, so this container cannot use it.`,
      events: [
        { type: 'trace.port-conflict', hostPort: port.hostPort, holderContainerId: holder.id },
      ],
      durationMs: 300,
    });
    return {
      kind: 'failed',
      exitCode: 125,
      daemonMessage: `failed to set up container networking: driver failed programming external connectivity on endpoint ${container.name} (${endpointId}): Bind for ${port.hostIp}:${String(port.hostPort)} failed: port is already allocated`,
    };
  }
  return null;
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
  const timesStarted = container.startedAtMs === null ? 0 : 1;
  const server = startServer(container, image, nowMs, timesStarted);
  if (server === null) {
    return { kind: 'unsupported', what: describeUnsupportedStart(container) };
  }
  if (server.exitsAfterMs !== null && restartsByItself(container)) {
    return { kind: 'unsupported', what: RESTART_LOOP };
  }
  const plannedExit = readServerExit(server, nowMs);
  const hasEnded = server.exitsAfterMs === 0;
  // An attached terminal shows the lines of a server that goes on running as they come.
  const showsLinesLater = isAttached && !hasEnded;
  builder.addStep({
    title: 'Start the process',
    narration: 'The main process starts. The container lives as long as this process does.',
    events: [
      { type: 'container.started', containerId: container.id, atMs: nowMs, plannedExit },
      { type: 'container.logged', containerId: container.id, lines: server.logs },
      // A server that keeps running writes its files; one that gives up straight away does not.
      ...(plannedExit === null ? serverStartEvents(container, image, server.logs) : []),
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
): ForegroundContainer {
  return {
    kind: 'foreground-container',
    containerIds: [containerId],
    ignoredInterrupts: 0,
    waitingShell,
  };
}

/** The only server start that is not simulated is one after a setup that never finished. */
function describeUnsupportedStart(container: Container): string {
  return container.startedAtMs === null
    ? `starting ${container.imageReference}`
    : `starting ${container.imageReference} again after its setup was interrupted`;
}

function startProgram(
  builder: PlanBuilder,
  container: Container,
  image: Image,
  options: ProcessOptions,
): StartResult {
  const words = container.command.slice(image.config.entrypoint.length);
  // With its input open, through a terminal or -i alone, a shell waits for commands.
  if ((container.hasTty || container.isInteractive) && isInteractiveShell(words)) {
    return startWaitingShell(builder, container, options);
  }
  const started: MachineEvent = {
    type: 'container.started',
    containerId: container.id,
    atMs: options.nowMs,
    plannedExit: null,
  };
  // The program is planned on the machine as it finds it: with its container running.
  const machine = applyEvents(builder.machine, [started]);
  const result = planProgram(words, {
    machine,
    container: requireContainer(machine, container.id),
    nowMs: options.nowMs,
    isTerminal: container.hasTty,
    terminalColumns: options.terminalColumns,
    user: container.user,
    workingDir: container.workingDir,
    extraEnv: {},
  });
  const plannedExit = readPlannedExit(result, options.nowMs);
  if (plannedExit !== null && restartsByItself(container)) {
    return { kind: 'unsupported', what: RESTART_LOOP };
  }
  builder.addStep({
    title: 'Start the process',
    narration: `The container runs ${words.join(' ')} as its main process.`,
    events: [{ ...started, plannedExit }],
    durationMs: START_MS,
  });
  if (result.kind !== 'ran') {
    return describeFailedProgram(result);
  }
  const output = result.plan.steps.flatMap((step) => step.output);
  addProgramSteps(builder, container.id, result, options);
  if (plannedExit !== null && (options.isAttached || plannedExit.atMs === options.nowMs)) {
    addExitStep(builder, container.id, plannedExit.atMs, plannedExit.exitCode);
    return { kind: 'started', output, hasEnded: true, exitCode: plannedExit.exitCode };
  }
  return { kind: 'started', output, hasEnded: false, exitCode: 0 };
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
      },
    ],
    durationMs: START_MS,
  });
  return { kind: 'started', output: [], hasEnded: false, exitCode: 0 };
}

/** When the program ends by itself. Null when it does not, or did not even start. */
function readPlannedExit(result: ProgramPlan, startMs: number): PlannedExit | null {
  if (result.kind !== 'ran' || result.runsForMs === null) {
    return null;
  }
  return { atMs: startMs + result.runsForMs, exitCode: result.plan.exitCode };
}

/**
 * What the program does and prints. In the foreground each step lasts as long as it does in
 * the program; in the background everything is noted at once, with the time it will happen.
 */
function addProgramSteps(
  builder: PlanBuilder,
  containerId: string,
  program: Extract<ProgramPlan, { kind: 'ran' }>,
  options: { nowMs: number; isAttached: boolean },
): void {
  const { waitingShell } = program;
  let atMs = options.nowMs;
  program.plan.steps.forEach((step, index) => {
    const lines: LogLine[] = step.output.map(({ stream, text }) => ({ atMs, stream, text }));
    const isShellWaiting = waitingShell !== undefined && index < waitingShell.untilStep;
    builder.addStep({
      title: 'Run the program',
      events: [...step.events, { type: 'container.logged', containerId, lines }],
      output: options.isAttached ? step.output : [],
      durationMs: options.isAttached ? step.durationMs : 0,
      attachment: foregroundOf(containerId, isShellWaiting ? waitingShell.shell : null),
    });
    atMs += step.durationMs;
  });
}

function describeFailedProgram(result: Exclude<ProgramPlan, { kind: 'ran' }>): StartResult {
  if (result.kind === 'unsupported') {
    return result;
  }
  return {
    kind: 'failed',
    exitCode: 127,
    daemonMessage: `failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "${result.program}": executable file not found in $PATH`,
  };
}
