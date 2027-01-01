import {
  formatDecimalSize,
  HOST_KERNEL,
  hostPidOf,
  listLastingProcesses,
  listListeningPorts,
} from '@/engine';
import type { Container, Image, ImageLayer, Machine, Mount, PublishedPort } from '@/engine';
import { describeStatus, formatPort, listOpenPorts } from '../scenes/describe-container';
import { NO_NAME } from '../scenes/image-tile';
import { buildMemoryBar, hasMemoryLimit } from '../scenes/memory-bar';
import {
  CLIENT_ID,
  containerNodeId,
  DAEMON_ID,
  DAEMON_PROCESS_ID,
  doorNodeId,
  imageNodeId,
  insidePortNodeId,
  INTERNET_ID,
  KERNEL_ID,
  layerNodeId,
  memoryNodeId,
  networkNodeId,
  processNodeId,
  registryNodeId,
  SHELL_PROCESS_ID,
  volumeNodeId,
  writableLayerNodeId,
} from '../scenes/object-ids';
import { countOf } from '../scenes/summary';

/*
 * What the inspector says about an object. The facts come from the machine, never from the
 * picture, which cuts long names.
 */

export interface Fact {
  name: string;
  value: string;
}

export interface ObjectDetails {
  /** What it is, such as "Container". */
  kind: string;
  name: string;
  /** One sentence that explains this kind of object. */
  explanation: string;
  facts: readonly Fact[];
}

const SHORT_ID_LENGTH = 12;
const OUTSIDE_CONTAINERS: Fact = { name: 'Runs in', value: 'no container' };

/** The details of an object, or null when it is not on the machine any more. */
export function describeObject(nodeId: string, machine: Machine): ObjectDetails | null {
  return (
    describeFixedPart(nodeId) ??
    describeContainerObject(nodeId, machine) ??
    describePort(nodeId, machine) ??
    describeProcess(nodeId, machine) ??
    describeMemory(nodeId, machine) ??
    describeImageObject(nodeId, machine) ??
    describeNetwork(nodeId, machine) ??
    describeVolume(nodeId, machine) ??
    describeRegistry(nodeId, machine)
  );
}

function describeFixedPart(nodeId: string): ObjectDetails | null {
  switch (nodeId) {
    case CLIENT_ID:
      return {
        kind: 'Command line',
        name: 'Client',
        explanation:
          'The commands you type. docker only sends requests to the Docker daemon, and curl asks for a web page.',
        facts: [],
      };
    case DAEMON_ID:
      return {
        kind: 'Program',
        name: 'Docker daemon',
        explanation:
          'It runs in the background and does the work: it downloads images and runs containers.',
        facts: [],
      };
    case INTERNET_ID:
      return {
        kind: 'Outside world',
        name: 'Internet',
        explanation:
          'Every other computer. A container can reach it, for example to install programs.',
        facts: [],
      };
    case KERNEL_ID:
      return {
        kind: 'Kernel',
        name: 'Linux kernel',
        explanation:
          'The core of the operating system. Every program on this computer runs on this one, in a container or not.',
        facts: [{ name: 'Release', value: HOST_KERNEL.release }],
      };
    case SHELL_PROCESS_ID:
      return {
        kind: 'Process',
        name: 'bash',
        explanation: 'The shell you type in, which is a running program too.',
        facts: [OUTSIDE_CONTAINERS],
      };
    case DAEMON_PROCESS_ID:
      return {
        kind: 'Process',
        name: 'dockerd',
        explanation: 'The Docker daemon: a running program like any other.',
        facts: [OUTSIDE_CONTAINERS],
      };
    default:
      return null;
  }
}

/** A door of the Network scene, or a port inside a container. */
function describePort(nodeId: string, machine: Machine): ObjectDetails | null {
  for (const container of Object.values(machine.containers)) {
    const door = listOpenPorts(container).find((port) => doorNodeId(container.id, port) === nodeId);
    if (door !== undefined) {
      return describeDoor(door, container);
    }
    const waiting = listListeningPorts(machine, container);
    const published = listOpenPorts(container).map(({ containerPort }) => containerPort);
    const inside = [...published, ...waiting].find(
      (port) => insidePortNodeId(container.id, port) === nodeId,
    );
    if (inside !== undefined) {
      return describeInsidePort(inside, container, waiting.includes(inside));
    }
  }
  return null;
}

function describeDoor(port: PublishedPort, container: Container): ObjectDetails {
  return {
    kind: 'Published port',
    name: String(port.hostPort),
    explanation:
      'A port of this computer that leads into a container. What arrives here is sent on to the port inside.',
    facts: [
      { name: 'Leads to', value: `port ${String(port.containerPort)} of ${container.name}` },
      {
        name: 'Open to',
        value:
          port.hostIp === '127.0.0.1' ? 'this computer only' : 'this computer and other computers',
      },
    ],
  };
}

function describeInsidePort(
  port: number,
  container: Container,
  isWaitedOn: boolean,
): ObjectDetails {
  return {
    kind: 'Port in a container',
    name: String(port),
    explanation: isWaitedOn
      ? 'A program in the container waits for connections here.'
      : 'No program in the container waits here, so a connection to it is refused.',
    facts: [
      { name: 'Container', value: container.name },
      { name: 'Status', value: isWaitedOn ? 'open' : 'closed' },
    ],
  };
}

function describeProcess(nodeId: string, machine: Machine): ObjectDetails | null {
  for (const container of Object.values(machine.containers)) {
    const process = listLastingProcesses(machine, container).find(
      ({ pid }) => processNodeId(container.id, pid) === nodeId,
    );
    if (process !== undefined) {
      return {
        kind: 'Process',
        name: process.command,
        explanation:
          'A running program. The kernel runs it like every other one, but shows it only what belongs to its container.',
        facts: [
          { name: 'Runs in', value: `container ${container.name}` },
          { name: 'Process ID in the container', value: String(process.pid) },
          { name: 'Process ID on the computer', value: String(hostPidOf(container, process)) },
        ],
      };
    }
  }
  return null;
}

function describeMemory(nodeId: string, machine: Machine): ObjectDetails | null {
  const container = Object.values(machine.containers).find(
    (each) => memoryNodeId(each.id) === nodeId && hasMemoryLimit(each),
  );
  if (container === undefined) {
    return null;
  }
  return {
    kind: 'Memory',
    name: container.name,
    explanation: container.isOomKilled
      ? 'The container wanted more memory than it may use, so the kernel ended the program that asked for it.'
      : 'What the container uses of the memory it may use. When it wants more, the kernel ends its program.',
    facts: [
      { name: 'Use', value: buildMemoryBar(machine, container).detail ?? '' },
      { name: 'Ended by the kernel (OOMKilled)', value: container.isOomKilled ? 'yes' : 'no' },
    ],
  };
}

function describeContainerObject(nodeId: string, machine: Machine): ObjectDetails | null {
  const containers = Object.values(machine.containers);
  const container = containers.find(({ id }) => containerNodeId(id) === nodeId);
  if (container !== undefined) {
    return describeContainer(container, machine);
  }
  const owner = containers.find(({ id }) => writableLayerNodeId(id) === nodeId);
  if (owner === undefined) {
    return null;
  }
  const changes = countOf(Object.keys(owner.writableLayer).length, 'changed file');
  return {
    kind: 'Writable layer',
    name: owner.name,
    explanation:
      'Everything this container writes goes here. It is deleted together with the container.',
    facts: [{ name: 'Contents', value: changes }],
  };
}

function describeContainer(container: Container, machine: Machine): ObjectDetails {
  const ports = listOpenPorts(container);
  return {
    kind: 'Container',
    name: container.name,
    explanation:
      'What Docker makes from an image to run its program, with files and a network of its own.',
    facts: [
      { name: 'Status', value: describeStatus(container).status },
      { name: 'Image', value: container.imageReference },
      { name: 'Command', value: container.command.join(' ') },
      ...(ports.length === 0
        ? []
        : [
            {
              name: 'Ports',
              value: `${ports.map(formatPort).join(', ')} (this computer:container)`,
            },
          ]),
      ...container.endpoints.map((endpoint) => ({
        name: `Network ${machine.networks[endpoint.networkId]?.name ?? ''}`,
        value: endpoint.ipAddress === '' ? 'connected' : endpoint.ipAddress,
      })),
      ...container.mounts.map((mount) => ({ name: 'Mount', value: describeMount(mount) })),
      { name: 'ID', value: container.id.slice(0, SHORT_ID_LENGTH) },
    ],
  };
}

function describeMount(mount: Mount): string {
  switch (mount.kind) {
    case 'volume':
      return `volume ${mount.volumeName} at ${mount.target}`;
    case 'bind':
      return `folder ${mount.hostPath} at ${mount.target}`;
    case 'tmpfs':
      return `memory at ${mount.target}`;
  }
}

function describeImageObject(nodeId: string, machine: Machine): ObjectDetails | null {
  const images = Object.values(machine.images);
  const image = images.find(({ id }) => imageNodeId(id) === nodeId);
  if (image !== undefined) {
    return describeImage(image, machine);
  }
  const holders = images.filter(({ layers }) =>
    layers.some(({ digest }) => layerNodeId(digest) === nodeId),
  );
  const layer = holders[0]?.layers.find(({ digest }) => layerNodeId(digest) === nodeId);
  return layer === undefined ? null : describeLayer(layer, holders);
}

function describeImage(image: Image, machine: Machine): ObjectDetails {
  const users = Object.values(machine.containers).filter(({ imageId }) => imageId === image.id);
  return {
    kind: 'Image',
    name: image.tags[0] ?? NO_NAME,
    explanation: 'A read-only template of layers. Containers are made from it.',
    facts: [
      ...(image.tags.length > 1 ? [{ name: 'Tags', value: image.tags.join(', ') }] : []),
      { name: 'Layers', value: String(listFileLayers(image).length) },
      { name: 'Size on disk', value: formatDecimalSize(image.diskUsageBytes) },
      { name: 'Used by', value: users.map(({ name }) => name).join(', ') || 'no container' },
      { name: 'ID', value: shortDigest(image.id) },
    ],
  };
}

function describeLayer(layer: ImageLayer, holders: readonly Image[]): ObjectDetails {
  return {
    kind: 'Layer',
    name: shortDigest(layer.digest),
    explanation:
      'What one build step changed: files it added, changed or removed. A layer never changes, so images can share it.',
    facts: [
      { name: 'Made by', value: layer.createdBy },
      { name: 'Size', value: formatDecimalSize(layer.sizeBytes) },
      { name: 'Part of', value: holders.map(({ tags }) => tags[0] ?? NO_NAME).join(', ') },
    ],
  };
}

function describeNetwork(nodeId: string, machine: Machine): ObjectDetails | null {
  const network = Object.values(machine.networks).find(({ id }) => networkNodeId(id) === nodeId);
  if (network === undefined) {
    return null;
  }
  const members = Object.values(machine.containers).filter(({ endpoints }) =>
    endpoints.some(({ networkId }) => networkId === network.id),
  );
  return {
    kind: 'Network',
    name: network.name,
    explanation: 'Containers that are plugged into the same network can reach each other.',
    facts: [
      { name: 'Driver', value: network.driver },
      ...(network.subnet === null ? [] : [{ name: 'Addresses', value: network.subnet }]),
      ...(network.gateway === null ? [] : [{ name: 'Gateway', value: network.gateway }]),
      { name: 'Containers', value: members.map(({ name }) => name).join(', ') || 'none' },
    ],
  };
}

function describeVolume(nodeId: string, machine: Machine): ObjectDetails | null {
  const volume = Object.values(machine.volumes).find(({ name }) => volumeNodeId(name) === nodeId);
  if (volume === undefined) {
    return null;
  }
  const users = Object.values(machine.containers).filter(({ mounts }) =>
    mounts.some((mount) => mount.kind === 'volume' && mount.volumeName === volume.name),
  );
  return {
    kind: 'Volume',
    name: volume.name,
    explanation: 'Storage that Docker keeps apart from containers, so data outlives them.',
    facts: [
      { name: 'Files', value: String(Object.keys(volume.files).length) },
      { name: 'Used by', value: users.map(({ name }) => name).join(', ') || 'no container' },
    ],
  };
}

function describeRegistry(nodeId: string, machine: Machine): ObjectDetails | null {
  const registry = Object.values(machine.registries).find(
    ({ host }) => registryNodeId(host) === nodeId,
  );
  if (registry === undefined) {
    return null;
  }
  return {
    kind: 'Registry',
    name: registry.host,
    explanation: 'A server that stores images. Docker downloads from it what is not here yet.',
    facts: [{ name: 'Signed in', value: registry.isLoggedIn ? 'yes' : 'no' }],
  };
}

function listFileLayers(image: Image): ImageLayer[] {
  return image.layers.filter(({ isMetadataOnly }) => !isMetadataOnly);
}

function shortDigest(digest: string): string {
  return digest.replace(/^sha256:/, '').slice(0, SHORT_ID_LENGTH);
}
