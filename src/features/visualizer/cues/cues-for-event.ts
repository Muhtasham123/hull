import { formatDecimalSize, listLastingProcesses, listListeningPorts } from '@/engine';
import type { Container, Machine, MachineEvent, PacketEnd, PublishedPort } from '@/engine';
import {
  CLIENT_ID,
  containerNodeId,
  DAEMON_ID,
  doorEdgeId,
  doorNodeId,
  imageNodeId,
  insidePortNodeId,
  instructionNodeId,
  INTERNET_ID,
  layerNodeId,
  memoryNodeId,
  networkNodeId,
  plugEdgeId,
  portEdgeId,
  processNodeId,
  registryNodeId,
  volumeNodeId,
} from '../scenes/object-ids';
import { hasMemoryLimit } from '../scenes/memory-bar';
import type { AnimationCue, HighlightTone, TravelPayload } from '../visualizer-types';

/*
 * Which motions show an event: the table in 09-animation-spec.md, section 4. The same event
 * looks the same everywhere. A motion of something that a scene does not draw is left out
 * later, in resolve-motions.ts, so this table does not have to know the scenes.
 */

type EventsByType = {
  [Type in MachineEvent['type']]: Extract<MachineEvent, { type: Type }>;
};

/** Every kind of event has an entry, so a new kind cannot be forgotten. */
type CueTable = {
  [Type in keyof EventsByType]: (event: EventsByType[Type], machine: Machine) => AnimationCue[];
};

/** What Docker notes for a container that could not get its port. */
const PORT_TAKEN_EXIT_CODE = 128;

const CUE_TABLE: CueTable = {
  'trace.api-request': (event) => [
    travel(CLIENT_ID, DAEMON_ID, 'request', `${event.method} ${withoutLongParts(event.path)}`),
  ],
  'trace.registry-request': (event) => [
    travel(DAEMON_ID, registryNodeId(event.host), 'request', event.purpose),
  ],
  'trace.layer-download': (event) => [
    travel(registryNodeId(event.host), layerNodeId(event.digest), 'layer', null),
    { kind: 'fill', nodeId: layerNodeId(event.digest) },
  ],
  'trace.layer-extract': (event) => [highlight(layerNodeId(event.digest))],
  'trace.layer-upload': (event) =>
    event.alreadyExists
      ? [highlight(registryNodeId(event.host))]
      : [travel(layerNodeId(event.digest), registryNodeId(event.host), 'layer', null)],
  'trace.build-context-sent': (event) => [
    travel(CLIENT_ID, DAEMON_ID, 'file', formatDecimalSize(event.sizeBytes)),
  ],
  'trace.build-planned': noMotion,
  // A cached step does not move anything. That contrast is what the lesson shows.
  'trace.build-step': (event) => {
    const line = instructionNodeId(event.line);
    if (event.layerDigest === null) {
      return [highlight(line)];
    }
    const layer = layerNodeId(event.layerDigest);
    return event.isCached
      ? [highlight(line, 'success'), highlight(layer, 'success')]
      : [highlight(line), { kind: 'fill', nodeId: layer }];
  },
  'trace.build-failed': ({ line }) =>
    line === null ? [] : [highlight(instructionNodeId(line), 'error')],
  'trace.namespaces-created': (event) => [highlight(containerNodeId(event.containerId))],
  // The gauge for the CPU comes with the full Kernel scene of phase 9.
  'trace.cgroup-created': noMotion,
  'trace.filesystem-mounted': (event, machine) => {
    const container = machine.containers[event.containerId];
    const image = container === undefined ? [] : [highlight(imageNodeId(container.imageId))];
    return [...image, highlight(containerNodeId(event.containerId))];
  },
  'trace.process-signal': (event) => [
    travel(DAEMON_ID, containerNodeId(event.containerId), 'signal', event.signal),
  ],
  'trace.port-conflict': (event, machine) => {
    const holder = machine.containers[event.holderContainerId];
    const port = holder === undefined ? undefined : findPort(holder, event.hostPort);
    const door = holder === undefined || port === undefined ? [] : [doorNodeId(holder.id, port)];
    return [containerNodeId(event.holderContainerId), ...door].map((id) => highlight(id, 'error'));
  },
  'trace.dns-lookup': (event, machine) => {
    const [endpoint] = machine.containers[event.containerId]?.endpoints ?? [];
    if (endpoint === undefined) {
      return [];
    }
    const container = containerNodeId(event.containerId);
    const network = networkNodeId(endpoint.networkId);
    return [
      travel(container, network, 'request', event.name),
      travel(network, container, 'request', event.answer ?? 'no such name'),
    ];
  },
  'trace.editor-opened': noMotion,
  'trace.packet': (event, machine) => [
    {
      kind: 'travel',
      fromNodeId: packetEndId(event.from),
      toNodeId: packetEndId(event.to),
      ...passDoor(event, machine),
      payload: 'packet',
      label: event.label,
      arrives: event.isDelivered,
    },
  ],

  'image.added': (event) => [appear(imageNodeId(event.image.id))],
  'image.removed': (event) => [disappear(imageNodeId(event.imageId))],
  'image.tagged': (event) => [highlight(imageNodeId(event.imageId))],
  'image.untagged': (event) => [highlight(imageNodeId(event.imageId))],

  'container.created': ({ container }) => [
    appear(containerNodeId(container.id)),
    ...(hasMemoryLimit(container) ? [appear(memoryNodeId(container.id))] : []),
  ],
  'container.removed': (event) => [disappear(containerNodeId(event.containerId))],
  'container.renamed': (event) => [highlight(containerNodeId(event.containerId))],
  'container.updated': (event) => [highlight(containerNodeId(event.containerId))],
  // A published port opens together with the process.
  'container.started': (event, machine) => [
    changeStatus(event.containerId),
    appear(portEdgeId(event.containerId)),
    ...listPortParts(event.containerId, machine).map(appear),
    ...appearProcesses(event.containerId, machine),
  ],
  // The port inside opens when the student's own web server says so.
  'container.server-started': (event, machine) =>
    listPortParts(event.containerId, machine).map(appear),
  'container.paused': (event) => [changeStatus(event.containerId)],
  'container.unpaused': (event) => [changeStatus(event.containerId)],
  'container.health-changed': (event) => [changeStatus(event.containerId)],
  'container.health-checked': noMotion,
  'container.memory-exhausted': (event) => [
    { kind: 'fill', nodeId: memoryNodeId(event.containerId) },
    highlight(memoryNodeId(event.containerId), 'error'),
  ],
  'container.exited': (event, machine) => [
    ...listPortParts(event.containerId, machine).map(disappear),
    ...showEnd(event.containerId, event.exitCode),
  ],
  // It never ran, so nothing stops. The box only shows that something went wrong. After a port
  // conflict, the container to look at is the other one: the one that has the port.
  'container.start-failed': (event) =>
    event.exitCode === PORT_TAKEN_EXIT_CODE
      ? []
      : [highlight(containerNodeId(event.containerId), 'error')],
  // The box looks the same in every round.
  'container.round-planned': noMotion,
  'container.restarting': (event) => showEnd(event.containerId, event.exitCode),
  // One that ends by itself is not drawn, because a picture has no clock.
  'container.programs-started': (event) =>
    event.programs
      .filter(({ endsAtMs }) => endsAtMs === null)
      .map(({ pid }) => appear(processNodeId(event.containerId, pid))),
  // These say something in the shell, or change what is inside a container.
  'container.logged': noMotion,
  'container.packages-changed': noMotion,
  // The Storage scene of phase 6 shows where a file went.
  'container.file-written': noMotion,
  'container.file-deleted': noMotion,
  'volume.file-written': noMotion,
  'volume.file-deleted': noMotion,

  'network.created': (event) => [appear(networkNodeId(event.network.id))],
  'network.removed': (event) => [disappear(networkNodeId(event.networkId))],
  'network.connected': (event) => [appear(plugEdgeId(event.containerId, event.endpoint.networkId))],
  'network.disconnected': (event) => [disappear(plugEdgeId(event.containerId, event.networkId))],

  'volume.created': (event) => [appear(volumeNodeId(event.volume.name))],
  'volume.removed': (event) => [disappear(volumeNodeId(event.volumeName))],

  'registry.logged-in': (event) => [highlight(registryNodeId(event.host))],
  'registry.logged-out': (event) => [highlight(registryNodeId(event.host))],
  'registry.image-pushed': (event) => [highlight(registryNodeId(event.host))],

  'session.opened': ({ session }) =>
    session.kind === 'container'
      ? [
          highlight(containerNodeId(session.containerId)),
          // The shell of the main process came with the container.
          ...(session.isMainProcess
            ? []
            : [appear(processNodeId(session.containerId, session.pid))]),
        ]
      : [],
  'session.closed': noMotion,
  'session.directory-changed': noMotion,
  'session.variable-set': noMotion,
  'session.shell-variable-set': noMotion,
  'session.exit-code-set': noMotion,
  'host.file-written': noMotion,
  'host.file-deleted': noMotion,
  'build-cache.stored': noMotion,
  'build-cache.removed': noMotion,
};

/** The motions of an event, in the order in which they happen. "machine" is the one after it. */
export function cuesForEvent(event: MachineEvent, machine: Machine): AnimationCue[] {
  return readTable(event.type, event, machine);
}

function readTable<Type extends keyof EventsByType>(
  type: Type,
  event: EventsByType[Type],
  machine: Machine,
): AnimationCue[] {
  return CUE_TABLE[type](event, machine);
}

function noMotion(): AnimationCue[] {
  return [];
}

function appear(nodeId: string): AnimationCue {
  return { kind: 'appear', nodeId };
}

function disappear(nodeId: string): AnimationCue {
  return { kind: 'disappear', nodeId };
}

function highlight(nodeId: string, tone: HighlightTone = 'accent'): AnimationCue {
  return { kind: 'highlight', nodeId, tone };
}

function changeStatus(containerId: string): AnimationCue {
  return { kind: 'change-status', nodeId: containerNodeId(containerId) };
}

function appearProcesses(containerId: string, machine: Machine): AnimationCue[] {
  const container = machine.containers[containerId];
  const processes = container === undefined ? [] : listLastingProcesses(machine, container);
  return processes.map(({ pid }) => appear(processNodeId(containerId, pid)));
}

/**
 * What the Network scene draws of the ports of a container that runs: the ports its program
 * waits on, and a door with a line for each published one. They come and go with the program.
 */
function listPortParts(containerId: string, machine: Machine): string[] {
  const container = machine.containers[containerId];
  if (container === undefined) {
    return [];
  }
  const waiting = listListeningPorts(machine, { ...container, status: 'running' });
  const published = container.ports.map(({ containerPort }) => containerPort);
  return [
    ...new Set([...published, ...waiting].map((port) => insidePortNodeId(containerId, port))),
    ...container.ports.map((port) => doorNodeId(containerId, port)),
    ...container.ports.map((port) => doorEdgeId(containerId, port)),
  ];
}

/** The door and the port inside that a packet goes through, whichever way it goes. */
function passDoor(
  { from, to, throughPort }: EventsByType['trace.packet'],
  machine: Machine,
): { throughNodeIds?: readonly string[] } {
  const end = to.kind === 'container' ? to : from;
  const container = end.kind === 'container' ? machine.containers[end.containerId] : undefined;
  const port =
    container === undefined || throughPort === null ? undefined : findPort(container, throughPort);
  if (container === undefined || port === undefined) {
    return {};
  }
  return {
    throughNodeIds: [
      doorNodeId(container.id, port),
      insidePortNodeId(container.id, port.containerPort),
    ],
  };
}

function findPort(container: Container, hostPort: number): PublishedPort | undefined {
  return container.ports.find((port) => port.hostPort === hostPort);
}

/** The main process leaves, and an end with an error also gets a red outline. */
function showEnd(containerId: string, exitCode: number): AnimationCue[] {
  const end = [disappear(processNodeId(containerId, 1)), changeStatus(containerId)];
  return exitCode === 0 ? end : [...end, highlight(containerNodeId(containerId), 'error')];
}

function travel(
  fromNodeId: string,
  toNodeId: string,
  payload: TravelPayload,
  label: string | null,
): AnimationCue {
  return { kind: 'travel', fromNodeId, toNodeId, payload, label, arrives: true };
}

function packetEndId(end: PacketEnd): string {
  switch (end.kind) {
    case 'host':
      return CLIENT_ID;
    case 'internet':
      return INTERNET_ID;
    case 'container':
      return containerNodeId(end.containerId);
  }
}

/** "/images/create" of a path with a query, and "/containers/3f2a…/logs" of one with an ID. */
function withoutLongParts(path: string): string {
  const [withoutQuery = ''] = path.split('?');
  return withoutQuery.replace(/[0-9a-f]{64}/g, (id) => `${id.slice(0, 4)}…`);
}
