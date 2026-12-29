import { endsWhenAsked, stopServerLogs, stopSignalOf } from '../../../behaviours/main-process';
import type { SignalTarget, StopSignal } from '../../../behaviours/main-process';
import { serverShutdownEvents } from '../../../behaviours/server-files';
import { createContainerName } from '../../../format/container-name';
import { createId } from '../../../format/id';
import type { PlanBuilder } from '../../../plan/plan-builder';
import { isContainerUp, listContainers } from '../../../state/selectors';
import type { MachineEvent, SignalName } from '../../../types/events';
import type { Container, Image, LogLine, Machine } from '../../../types/machine';
import type { OutputLine } from '../../../types/plan';
import type { ContainerRequest } from './container-options';
import { choosePorts } from './container-options';

/*
 * Creating and stopping containers, shared by the commands that do. The messages come from
 * docs/real-output/08-containers.md and 14-starting-and-stopping.md. Starting them is in
 * container-start.ts.
 */

/** 128 + 9, the number of SIGKILL. */
const KILLED_EXIT_CODE = 137;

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

/** The main process ended. A container started with --rm is removed with it. */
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
