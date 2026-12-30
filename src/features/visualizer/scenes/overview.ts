import type { Container, Image, Machine } from '@/engine';
import type {
  Box,
  HiddenNode,
  MoreMarker,
  SceneEdge,
  SceneGraph,
  SceneNode,
} from '../visualizer-types';
import { describeStatus, formatPort, listOpenPorts } from './describe-container';
import type { IncomingImage } from './incoming-image';
import {
  CLIENT_ID,
  containerNodeId,
  DAEMON_ID,
  imageNodeId,
  INTERNET_ID,
  layerNodeId,
  networkNodeId,
  plugEdgeId,
  portEdgeId,
  registryNodeId,
  volumeNodeId,
} from './object-ids';
import { blankNode, SCENE_HEIGHT, SCENE_WIDTH } from './scene-parts';
import {
  CONTAINER_CAPACITY,
  IMAGE_CAPACITY,
  listDrawnNetworks,
  NETWORK_CAPACITY,
  VOLUME_CAPACITY,
} from './slots';
import type { SlotMap, Slots } from './slots';
import { summarizeMachine } from './summary';

/*
 * The whole computer: the client on the left, the Docker host in the middle and the
 * registry on the right (09-animation-spec.md, section 5). Every place is fixed, so an
 * object never moves. Requests travel along the top row, layers come down on the right.
 */

/** The outline of the Docker host. The registry stands in its cut-out corner. */
export const HOST_FRAME = {
  left: 160,
  right: 1192,
  top: 8,
  bottom: 712,
  cornerX: 966,
  cornerY: 142,
} as const;

/** The name of the frame, in the free strip over the daemon. */
export const HOST_LABEL = { text: 'Docker host', x: 176, y: 18, width: 176, height: 28 } as const;

/** Where a short text can always stand: under the line from the client to the daemon. */
export const CAPTION_BOX: Box = { x: 176, y: 96, width: 374, height: 30 };

const CLIENT_BOX: Box = { x: 8, y: 44, width: 142, height: 84 };
const DAEMON_BOX: Box = { x: 560, y: 44, width: 240, height: 84 };
const REGISTRY_BOX: Box = { x: 990, y: 44, width: 190, height: 90 };
const INTERNET_BOX: Box = { x: 8, y: 612, width: 142, height: 84 };

const CONTAINER_COLUMNS = 3;
const CONTAINER_GRID = { x: 174, y: 150, width: 238, height: 100, stepX: 260, stepY: 112 };
const IMAGE_COLUMN = { x: 956, y: 156, width: 224, height: 84, stepY: 94 };
const NETWORK_ROWS = { x: 174, y: 598, width: 772, height: 36, stepY: 41 };
const VOLUME_COLUMN = { x: 956, y: 580, width: 224, height: 40, stepY: 48 };

/** Wide enough for "+99 more". */
const MORE_SIZE = { width: 136, height: 38 };
const MORE_CONTAINERS_BOX: Box = { x: 812, y: 94, ...MORE_SIZE };
const MORE_IMAGES_BOX: Box = { x: 956, y: 532, ...MORE_SIZE };
const MORE_VOLUMES_BOX: Box = { x: 956, y: 671, ...MORE_SIZE };
const MORE_NETWORKS_BOX: Box = { x: 174, y: 677, width: MORE_SIZE.width, height: 33 };
/** Where layers wait when all places for images are taken. */
const LAYERS_WITHOUT_PLACE_BOX: Box = { x: 1094, y: 534, width: 86, height: 34 };

const THICKEST_PLATE = 14;
const DOCKER_HUB = 'docker.io';

export function buildOverview(
  machine: Machine,
  slots: Slots,
  incoming: IncomingImage | null,
): SceneGraph {
  const containers = Object.values(machine.containers);
  const images = Object.values(machine.images);
  const networks = listDrawnNetworks(machine);
  const volumes = Object.values(machine.volumes);
  return {
    sceneId: 'overview',
    width: SCENE_WIDTH,
    height: SCENE_HEIGHT,
    nodes: [
      ...fixedNodes(),
      ...containers
        .filter((container) => hasPlace(slots.containers, container.id, CONTAINER_CAPACITY))
        .map((container) => containerNode(container, slots.containers[container.id] ?? 0)),
      ...images
        .filter((image) => hasPlace(slots.images, image.id, IMAGE_CAPACITY))
        .map((image) => imageNode(image, slots.images[image.id] ?? 0)),
      ...incomingLayerNodes(incoming, slots.images),
      ...networks
        .filter((network) => hasPlace(slots.networks, network.id, NETWORK_CAPACITY))
        .map((network) => ({
          ...blankNode(networkNodeId(network.id), 'network', network.name),
          ...placeInColumn(NETWORK_ROWS, slots.networks[network.id] ?? 0),
          detail: network.subnet,
        })),
      ...volumes
        .filter((volume) => hasPlace(slots.volumes, volume.name, VOLUME_CAPACITY))
        .map((volume) => ({
          ...blankNode(volumeNodeId(volume.name), 'volume', volume.name),
          ...placeInColumn(VOLUME_COLUMN, slots.volumes[volume.name] ?? 0),
        })),
    ],
    edges: listEdges(machine, slots),
    markers: listMarkers(machine, slots),
    summary: summarizeMachine(machine),
  };
}

function fixedNodes(): SceneNode[] {
  return [
    { ...blankNode(CLIENT_ID, 'client', 'Client'), ...CLIENT_BOX },
    { ...blankNode(DAEMON_ID, 'daemon', 'Docker daemon'), ...DAEMON_BOX },
    { ...blankNode(registryNodeId(DOCKER_HUB), 'registry', 'Docker Hub'), ...REGISTRY_BOX },
    { ...blankNode(INTERNET_ID, 'internet', 'Internet'), ...INTERNET_BOX },
  ];
}

function containerNode(container: Container, slot: number): SceneNode {
  const column = slot % CONTAINER_COLUMNS;
  const row = Math.floor(slot / CONTAINER_COLUMNS);
  const { status, tone } = describeStatus(container);
  return {
    ...blankNode(containerNodeId(container.id), 'container', container.name),
    x: CONTAINER_GRID.x + column * CONTAINER_GRID.stepX,
    y: CONTAINER_GRID.y + row * CONTAINER_GRID.stepY,
    width: CONTAINER_GRID.width,
    height: CONTAINER_GRID.height,
    detail: describePorts(container) ?? container.imageReference,
    status,
    tone,
  };
}

/** "port 8080:80", or "5000:80 +1" for two ports. Null when no port is open. */
function describePorts(container: Container): string | null {
  const [first, ...others] = listOpenPorts(container);
  if (first === undefined) {
    return null;
  }
  return others.length === 0
    ? `port ${formatPort(first)}`
    : `${formatPort(first)} +${String(others.length)}`;
}

function imageNode(image: Image, slot: number): SceneNode {
  return {
    ...blankNode(imageNodeId(image.id), 'image', nameOfImage(image)),
    ...placeInColumn(IMAGE_COLUMN, slot),
    detail: describeTags(image),
    layerCount: image.layers.filter((layer) => !layer.isMetadataOnly).length,
  };
}

/** The repository: "nginx" of "nginx:alpine". An image without a tag shows "<none>". */
function nameOfImage(image: Image): string {
  const [tag] = image.tags;
  return tag === undefined ? '<none>' : tag.slice(0, tag.lastIndexOf(':'));
}

function describeTags(image: Image): string {
  const [tag, ...others] = image.tags;
  if (tag === undefined) {
    return 'no tag';
  }
  const rest = others.length === 0 ? '' : ` +${String(others.length)}`;
  return `${tag.slice(tag.lastIndexOf(':') + 1)}${rest}`;
}

/** The layers that already came lie as thin plates where the image will be. */
function incomingLayerNodes(incoming: IncomingImage | null, imageSlots: SlotMap): SceneNode[] {
  if (incoming === null) {
    return [];
  }
  const takenSlots = new Set(Object.values(imageSlots));
  const freeSlot = Array.from({ length: IMAGE_CAPACITY }, (_, slot) => slot).find(
    (slot) => !takenSlots.has(slot),
  );
  const box =
    freeSlot === undefined ? LAYERS_WITHOUT_PLACE_BOX : placeInColumn(IMAGE_COLUMN, freeSlot);
  const step = Math.min(THICKEST_PLATE, box.height / incoming.totalLayers);
  const gap = step / 4;
  return incoming.layers.map((layer, index) => ({
    ...blankNode(layerNodeId(layer.digest), 'layer', `layer ${shortDigest(layer.digest)}`),
    x: box.x,
    y: box.y + box.height - (index + 1) * step + gap,
    width: box.width,
    height: step - gap,
    status: layer.isUnpacked ? 'unpacked' : 'downloaded',
  }));
}

function shortDigest(digest: string): string {
  return digest.replace(/^sha256:/, '').slice(0, 12);
}

function listEdges(machine: Machine, slots: Slots): SceneEdge[] {
  const containers = Object.values(machine.containers).filter((container) =>
    hasPlace(slots.containers, container.id, CONTAINER_CAPACITY),
  );
  return [
    apiEdge(CLIENT_ID, DAEMON_ID),
    apiEdge(DAEMON_ID, registryNodeId(DOCKER_HUB)),
    ...containers.flatMap((container) => [
      ...plugEdges(container, slots.networks),
      ...portEdges(container),
      ...mountEdges(container, slots.volumes),
    ]),
  ];
}

function apiEdge(fromNodeId: string, toNodeId: string): SceneEdge {
  return { id: `api:${toNodeId}`, fromNodeId, toNodeId, kind: 'api', label: null };
}

function plugEdges(container: Container, networkSlots: SlotMap): SceneEdge[] {
  return container.endpoints
    .filter((endpoint) => hasPlace(networkSlots, endpoint.networkId, NETWORK_CAPACITY))
    .map((endpoint) => ({
      id: plugEdgeId(container.id, endpoint.networkId),
      fromNodeId: containerNodeId(container.id),
      toNodeId: networkNodeId(endpoint.networkId),
      kind: 'network',
      label: endpoint.ipAddress,
    }));
}

function portEdges(container: Container): SceneEdge[] {
  const ports = listOpenPorts(container);
  if (ports.length === 0) {
    return [];
  }
  return [
    {
      id: portEdgeId(container.id),
      fromNodeId: CLIENT_ID,
      toNodeId: containerNodeId(container.id),
      kind: 'network',
      label: ports.map(formatPort).join(', '),
    },
  ];
}

function mountEdges(container: Container, volumeSlots: SlotMap): SceneEdge[] {
  return container.mounts.flatMap((mount) => {
    if (mount.kind !== 'volume' || !hasPlace(volumeSlots, mount.volumeName, VOLUME_CAPACITY)) {
      return [];
    }
    return [
      {
        id: `mount:${container.id}:${mount.target}`,
        fromNodeId: containerNodeId(container.id),
        toNodeId: volumeNodeId(mount.volumeName),
        kind: 'mount' as const,
        label: mount.target,
      },
    ];
  });
}

function listMarkers(machine: Machine, slots: Slots): MoreMarker[] {
  const containers = Object.values(machine.containers)
    .filter((container) => !hasPlace(slots.containers, container.id, CONTAINER_CAPACITY))
    .map((container) => ({
      id: containerNodeId(container.id),
      label: container.name,
      status: describeStatus(container).status,
    }));
  const images = Object.values(machine.images)
    .filter((image) => !hasPlace(slots.images, image.id, IMAGE_CAPACITY))
    .map((image) => ({
      id: imageNodeId(image.id),
      label: image.tags[0] ?? '<none>',
      status: null,
    }));
  const networks = listDrawnNetworks(machine)
    .filter((network) => !hasPlace(slots.networks, network.id, NETWORK_CAPACITY))
    .map((network) => ({ id: networkNodeId(network.id), label: network.name, status: null }));
  const volumes = Object.keys(machine.volumes)
    .filter((name) => !hasPlace(slots.volumes, name, VOLUME_CAPACITY))
    .map((name) => ({ id: volumeNodeId(name), label: name, status: null }));
  return [
    ...markerFor('containers', containers, MORE_CONTAINERS_BOX),
    ...markerFor('images', images, MORE_IMAGES_BOX),
    ...markerFor('networks', networks, MORE_NETWORKS_BOX),
    ...markerFor('volumes', volumes, MORE_VOLUMES_BOX),
  ];
}

function markerFor(name: string, hiddenNodes: readonly HiddenNode[], box: Box): MoreMarker[] {
  if (hiddenNodes.length === 0) {
    return [];
  }
  return [
    { id: `more:${name}`, label: `+${String(hiddenNodes.length)} more`, hiddenNodes, ...box },
  ];
}

function placeInColumn(
  column: { x: number; y: number; width: number; height: number; stepY: number },
  slot: number,
): Box {
  const { x, y, width, height, stepY } = column;
  return { x, y: y + slot * stepY, width, height };
}

function hasPlace(slots: SlotMap, id: string, capacity: number): boolean {
  const slot = slots[id];
  return slot !== undefined && slot < capacity;
}
