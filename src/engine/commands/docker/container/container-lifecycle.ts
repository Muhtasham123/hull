import {
  endsWhenAsked,
  runsDefaultCommand,
  startServer,
  stopServerLogs,
  stopSignalOf,
} from '../../../behaviours/main-process';
import type { SignalTarget, StopSignal } from '../../../behaviours/main-process';
import { serverShutdownEvents, serverStartEvents } from '../../../behaviours/server-files';
import { createContainerName } from '../../../format/container-name';
import { createId } from '../../../format/id';
import type { PlanBuilder } from '../../../plan/plan-builder';
import { findFreeIpAddress } from '../../../state/ip-addresses';
import { findPortHolder, isContainerUp, listContainers } from '../../../state/selectors';
import type { MachineEvent, SignalName } from '../../../types/events';
import type { Container, Image, LogLine, Machine } from '../../../types/machine';
import type { OutputLine } from '../../../types/plan';
import { isInteractiveShell, planProgram } from '../../in-container/programs';
import type { ProgramPlan } from '../../in-container/programs';
import type { ContainerRequest } from './container-options';
import { choosePorts } from './container-options';

/*
 * Creating and starting containers, shared by "docker run", "create", "start" and
 * "restart". The order of the steps follows 08-simulator-spec.md, section 7, and the
 * messages come from docs/real-output/01-images-containers-volumes-networks.md and
 * 08-containers.md.
 */

/** 128 + 9, the number of SIGKILL. */
const KILLED_EXIT_CODE = 137;
/** How long the start of a main process takes at least. */
const START_MS = 300;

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

export function nameConflictMessage(name: string, holder: Container): string {
  return `Conflict. The container name "/${name}" is already in use by container "${holder.id}". You have to remove (or rename) that container to be able to reuse that name.`;
}

/** A new container in the Created state, or the container already using the name. */
export function buildContainer(
  request: ContainerRequest,
  image: Image,
  machine: Machine,
  nowMs: number,
): { kind: 'built'; container: Container } | { kind: 'name-taken'; holder: Container } {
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
  const command = [
    ...image.config.entrypoint,
    ...(request.commandWords.length > 0 ? request.commandWords : image.config.cmd),
  ];
  const takenPorts = new Set(
    containers.flatMap((container) => container.ports.map((port) => port.hostPort)),
  );
  const container: Container = {
    id,
    name,
    imageId: image.id,
    imageReference: request.imageText,
    command,
    hostname: request.hostname ?? id.slice(0, 12),
    status: 'created',
    health: 'none',
    exitCode: null,
    createdAtMs: nowMs,
    startedAtMs: null,
    finishedAtMs: null,
    plannedExit: null,
    env: mergeEnvironment(request.env, image.config.env),
    workingDir: request.workingDir ?? image.config.workingDir,
    user: request.user ?? image.config.user,
    ports: choosePorts(request.ports, image.config.exposedPorts, request.publishesAll, takenPorts),
    mounts: [],
    endpoints: [],
    limits: {
      memoryBytes: request.memoryBytes,
      memorySwapBytes: null,
      cpus: request.cpus,
      pids: request.pidsLimit,
    },
    restartPolicy: request.restartPolicy,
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

export function addCreateStep(builder: PlanBuilder, container: Container): void {
  builder.addStep({
    title: 'Create the container',
    narration: 'A container is the image plus a thin writable layer of its own.',
    events: [{ type: 'container.created', container }],
    durationMs: 300,
  });
}

/** Starts the container's main process. The container must exist in the builder's machine. */
export function addStartSteps(
  builder: PlanBuilder,
  containerId: string,
  options: { nowMs: number; isAttached: boolean; terminalColumns: number },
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
    return startDefaultProcess(builder, container, image, startMs, options.isAttached);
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
  nowMs: number,
  isAttached: boolean,
): StartResult {
  const timesStarted = container.startedAtMs === null ? 0 : 1;
  const server = startServer(container, image, nowMs, timesStarted);
  if (server === null) {
    return { kind: 'unsupported', what: describeUnsupportedStart(container) };
  }
  if (server.exitsAfterMs !== null && restartsByItself(container)) {
    return { kind: 'unsupported', what: RESTART_LOOP };
  }
  const plannedExit =
    server.exitsAfterMs === null
      ? null
      : { atMs: nowMs + server.exitsAfterMs, exitCode: server.exitCode };
  builder.addStep({
    title: 'Start the process',
    narration: 'The main process starts. The container lives as long as this process does.',
    events: [
      { type: 'container.started', containerId: container.id, atMs: nowMs, plannedExit },
      { type: 'container.logged', containerId: container.id, lines: server.logs },
      // A server that keeps running writes its files; one that gives up straight away does not.
      ...(plannedExit === null ? serverStartEvents(container, image, server.logs) : []),
    ],
    output: isAttached ? server.logs.map(logToOutput) : [],
    // An attached terminal shows the lines as they come, so it waits for the last one.
    durationMs: isAttached
      ? Math.max(START_MS, (server.logs.at(-1)?.atMs ?? nowMs) - nowMs)
      : START_MS,
  });
  const hasEnded = server.exitsAfterMs === 0;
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
  options: { nowMs: number; isAttached: boolean; terminalColumns: number },
): StartResult {
  const words = container.command.slice(image.config.entrypoint.length);
  // With its input open, through a terminal or -i alone, a shell waits for commands.
  if ((container.hasTty || container.isInteractive) && isInteractiveShell(words)) {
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
      durationMs: 300,
    });
    return { kind: 'started', output: [], hasEnded: false, exitCode: 0 };
  }
  builder.addStep({
    title: 'Start the process',
    narration: `The container runs ${words.join(' ')} as its main process.`,
    events: [
      {
        type: 'container.started',
        containerId: container.id,
        atMs: options.nowMs,
        plannedExit: null,
      },
    ],
    durationMs: 300,
  });
  const result = planProgram(words, {
    machine: builder.machine,
    container: requireContainer(builder.machine, container.id),
    nowMs: options.nowMs,
    isTerminal: container.hasTty,
    terminalColumns: options.terminalColumns,
    user: container.user,
    workingDir: container.workingDir,
    extraEnv: {},
  });
  if (result.kind !== 'ran') {
    return describeFailedProgram(result);
  }
  if (result.runsForMs !== null && restartsByItself(container)) {
    return { kind: 'unsupported', what: RESTART_LOOP };
  }
  const output = result.plan.steps.flatMap((step) => step.output);
  const events = result.plan.steps.flatMap((step) => step.events);
  const logs: LogLine[] = output.map((line) => ({
    atMs: options.nowMs,
    stream: line.stream,
    text: line.text,
  }));
  builder.addStep({
    title: 'Run the program',
    narration: null,
    events: [...events, { type: 'container.logged', containerId: container.id, lines: logs }],
    output: options.isAttached ? output : [],
    durationMs: result.runsForMs ?? 0,
  });
  if (result.runsForMs === null) {
    return { kind: 'started', output, hasEnded: false, exitCode: 0 };
  }
  const endsAtMs = options.nowMs + result.runsForMs;
  if (options.isAttached || result.runsForMs === 0) {
    addExitStep(builder, container.id, endsAtMs, result.plan.exitCode);
    return { kind: 'started', output, hasEnded: true, exitCode: result.plan.exitCode };
  }
  builder.addStep({
    title: 'Keep running',
    events: [
      {
        type: 'container.started',
        containerId: container.id,
        atMs: options.nowMs,
        plannedExit: { atMs: endsAtMs, exitCode: result.plan.exitCode },
      },
    ],
  });
  return { kind: 'started', output, hasEnded: false, exitCode: 0 };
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

/** The process ended by itself. A container started with --rm is removed with it. */
export function addExitStep(
  builder: PlanBuilder,
  containerId: string,
  atMs: number,
  exitCode: number,
) {
  const container = requireContainer(builder.machine, containerId);
  builder.addStep({
    title: 'The process ends',
    narration: container.isAutoRemoved
      ? 'The main process ended, so the container stopped, and --rm removed it.'
      : 'The main process ended, so the container stopped. It stays until it is removed.',
    events: exitEvents(container, atMs, exitCode),
    durationMs: 200,
  });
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
  const image = builder.machine.images[container.imageId];
  if (image === undefined || !isContainerUp(container)) {
    return;
  }
  const endsOnSignal = how === 'stop' && endsWhenAsked(container, image, nowMs);
  const signal = how === 'kill' ? 'SIGKILL' : stopSignalOf(image);
  const signalledForMs = addSignalSteps(builder, containerId, signal, endsOnSignal);
  const atMs = nowMs + signalledForMs;
  const shutdown =
    endsOnSignal && signal !== 'SIGKILL'
      ? shutDownServer(container, image, { name: signal, target: 'main-process' }, atMs)
      : { logs: [], events: [], endedAtMs: atMs };
  builder.addStep({
    title: 'The container stops',
    events: [
      ...shutdown.events,
      ...exitEvents(container, shutdown.endedAtMs, endsOnSignal ? 0 : KILLED_EXIT_CODE),
    ],
    durationMs: 300,
  });
}

/** What a server logs and removes as it shuts down, and when it is done. */
function shutDownServer(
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

/** The main process ended. A container started with --rm is removed with it. */
function exitEvents(container: Container, atMs: number, exitCode: number): MachineEvent[] {
  const events: MachineEvent[] = [
    { type: 'container.exited', containerId: container.id, atMs, exitCode },
  ];
  if (container.isAutoRemoved) {
    events.push({ type: 'container.removed', containerId: container.id });
  }
  return events;
}

/** How Ctrl+C on a foreground container went. */
export type InterruptResult =
  { kind: 'stopped'; exitCode: number } | { kind: 'unsupported'; what: string };

/**
 * Ctrl+C on "docker run" in the foreground: the client passes SIGINT on to the main
 * process. Only nginx's answer was recorded, in 08-containers.md: it logs its shutdown
 * and ends with 0. Other processes answer in their own ways, which were not recorded.
 */
export function addInterruptSteps(
  builder: PlanBuilder,
  containerId: string,
  nowMs: number,
): InterruptResult {
  const container = requireContainer(builder.machine, containerId);
  const image = builder.machine.images[container.imageId];
  const isNginx =
    image !== undefined &&
    image.behaviourId === 'web-server' &&
    runsDefaultCommand(container, image);
  if (image === undefined || !isNginx || container.status !== 'running') {
    return { kind: 'unsupported', what: `Ctrl+C on ${container.imageReference} in the foreground` };
  }
  builder.addStep({
    title: 'Send SIGINT',
    narration: "Ctrl+C sends SIGINT, and docker run passes it on to the container's main process.",
    events: [{ type: 'trace.process-signal', containerId, signal: 'SIGINT' }],
    durationMs: 300,
  });
  const logs = stopServerLogs(
    container,
    image,
    { name: 'SIGINT', target: container.hasTty ? 'every-process' : 'main-process' },
    nowMs + builder.elapsedMs,
  );
  const events: MachineEvent[] = [
    { type: 'container.logged', containerId, lines: logs },
    ...serverShutdownEvents(container, image, nowMs + builder.elapsedMs),
    { type: 'container.exited', containerId, atMs: nowMs + builder.elapsedMs, exitCode: 0 },
  ];
  if (container.isAutoRemoved) {
    events.push({ type: 'container.removed', containerId });
  }
  builder.addStep({
    title: 'The container stops',
    narration: container.isAutoRemoved
      ? 'nginx shut down, so the container stopped, and --rm removed it.'
      : 'nginx shut down, so the container stopped. It stays until it is removed.',
    events,
    output: logs.map(logToOutput),
    durationMs: 300,
  });
  return { kind: 'stopped', exitCode: 0 };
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

export function requireContainer(machine: Machine, containerId: string): Container {
  const container = machine.containers[containerId];
  if (container === undefined) {
    throw new Error(`No container ${containerId}.`);
  }
  return container;
}

function logToOutput(line: LogLine): OutputLine {
  return {
    stream: line.stream,
    text: line.text,
    tone: 'normal',
    replaceKey: null,
    hasNewline: true,
  };
}
