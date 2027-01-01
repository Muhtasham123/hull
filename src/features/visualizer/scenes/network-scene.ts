import { listListeningPorts } from '@/engine';
import type { Container, Machine, Network, PublishedPort } from '@/engine';
import type { Box, MoreMarker, SceneEdge, SceneGraph, SceneNode } from '../visualizer-types';
import type { FullFocus, Scene } from './build-scene';
import { describeStatus, listOpenPorts } from './describe-container';
import {
  CLIENT_ID,
  containerNodeId,
  doorEdgeId,
  doorNodeId,
  insidePortNodeId,
  networkNodeId,
  plugEdgeId,
} from './object-ids';
import { blankNode, SCENE_HEIGHT, SCENE_WIDTH } from './scene-parts';
import type { SlotMap } from './slots';
import { countOf } from './summary';

/*
 * How a request gets from this computer into a container. At the left is the computer, and a
 * published port is a door in its wall. Behind it is a line to a port inside a container. All
 * containers are plugged into the bridge network at the right. This is the simple version:
 * several networks come in phase 6 (09-animation-spec.md, section 5).
 */

/** The shell is level with a free place in the wall: what finds no door stops there. */
const SHELL_BOX: Box = { x: 26, y: 331, width: 180, height: 94 };
const BRIDGE_BOX: Box = { x: 1000, y: 8, width: 192, height: 704 };
const MORE_CONTAINERS_BOX: Box = { x: 26, y: 656, width: 136, height: 38 };

const CONTAINER_CAPACITY = 4;
const CONTAINER_ROWS = { x: 460, y: 8, width: 490, height: 168, stepY: 178 };

/** Doors stand in the wall, beside their container. The first is level with the ports inside. */
const DOOR = { x: 262, width: 150, height: 48 };
const DOOR_TOPS = [108, 50];
const MORE_DOORS = { x: 342, width: 114, height: 40 };
/** The ports inside a container, side by side under its address. */
const INSIDE_PORT = { top: 108, height: 48 };
const INSIDE_PORT_PLACES = [
  { left: 33, width: 220 },
  { left: 261, width: 220 },
];

export const NETWORK_SCENE: Scene = { id: 'network', build: buildNetwork };

interface Parts {
  nodes: SceneNode[];
  edges: SceneEdge[];
  markers: MoreMarker[];
}

function buildNetwork(machine: Machine, { slots }: FullFocus): SceneGraph {
  const containers = Object.values(machine.containers);
  const bridge = Object.values(machine.networks).find(({ name }) => name === 'bridge');
  const rows = containers.flatMap((container) => {
    const slot = slotOf(container, slots.containers);
    return slot === null ? [] : [buildRow(machine, container, slot, bridge)];
  });
  return {
    sceneId: 'network',
    width: SCENE_WIDTH,
    height: SCENE_HEIGHT,
    nodes: [
      { ...blankNode(CLIENT_ID, 'client', 'Shell'), ...SHELL_BOX },
      ...rows.flatMap(({ nodes }) => nodes),
      ...(bridge === undefined
        ? []
        : [{ ...blankNode(networkNodeId(bridge.id), 'network', bridge.name), ...BRIDGE_BOX }]),
    ],
    edges: rows.flatMap(({ edges }) => edges),
    markers: [
      ...rows.flatMap(({ markers }) => markers),
      ...moreContainers(containers, slots.containers),
    ],
    summary: summarize(machine),
  };
}

function buildRow(
  machine: Machine,
  container: Container,
  slot: number,
  bridge: Network | undefined,
): Parts {
  const top = CONTAINER_ROWS.y + slot * CONTAINER_ROWS.stepY;
  const id = containerNodeId(container.id);
  // It gets its address when it starts, and gives it back when it stops.
  const endpoint = container.endpoints.find(({ networkId }) => networkId === bridge?.id);
  const isConnected = endpoint !== undefined && endpoint.ipAddress !== '';
  const doors = buildDoors(container, top);
  const insidePorts = buildInsidePorts(machine, container, top);
  const plug: SceneEdge[] = isConnected
    ? [
        {
          id: plugEdgeId(container.id, endpoint.networkId),
          fromNodeId: id,
          toNodeId: networkNodeId(endpoint.networkId),
          kind: 'network',
          label: null,
        },
      ]
    : [];
  return {
    nodes: [
      {
        ...blankNode(id, 'container', container.name),
        ...describeStatus(container),
        x: CONTAINER_ROWS.x,
        y: top,
        width: CONTAINER_ROWS.width,
        height: CONTAINER_ROWS.height,
        detail: isConnected ? endpoint.ipAddress : 'no address',
      },
      ...doors.nodes,
      ...insidePorts.nodes,
    ],
    edges: [...plug, ...doors.edges],
    markers: [...doors.markers, ...insidePorts.markers],
  };
}

function buildDoors(container: Container, top: number): Parts {
  const ports = listOpenPorts(container);
  const drawn = ports.slice(0, DOOR_TOPS.length);
  const nodes = drawn.map((port, index) => ({
    ...blankNode(doorNodeId(container.id, port), 'door', String(port.hostPort)),
    ...DOOR,
    y: top + (DOOR_TOPS[index] ?? 0),
  }));
  const edges = drawn.map((port): SceneEdge => ({
    id: doorEdgeId(container.id, port),
    fromNodeId: doorNodeId(container.id, port),
    toNodeId: insidePortNodeId(container.id, port.containerPort),
    kind: 'network',
    label: null,
  }));
  const hidden = ports.slice(drawn.length);
  return { nodes, edges, markers: hidden.length === 0 ? [] : [moreDoors(container, hidden, top)] };
}

/** Over the doors and right of the wall, which would run through the words. */
function moreDoors(
  container: Container,
  hidden: readonly PublishedPort[],
  top: number,
): MoreMarker {
  return {
    id: `more:doors:${container.id}`,
    label: `+${String(hidden.length)} more`,
    hiddenNodes: hidden.map((port) => ({
      id: doorNodeId(container.id, port),
      label: String(port.hostPort),
      status: null,
    })),
    ...MORE_DOORS,
    y: top,
  };
}

/** The ports a line leads to, and those the program waits on. They can be different ones. */
function buildInsidePorts(machine: Machine, container: Container, top: number): Parts {
  const waiting = listListeningPorts(machine, container);
  const published = listOpenPorts(container).map(({ containerPort }) => containerPort);
  const ports = [...new Set([...published, ...waiting])];
  const nodes = ports.slice(0, INSIDE_PORT_PLACES.length).map((port, index) => {
    const place = INSIDE_PORT_PLACES[index] ?? { left: 0, width: 0 };
    return {
      ...blankNode(insidePortNodeId(container.id, port), 'port', String(port)),
      detail: waiting.includes(port) ? 'open' : 'closed',
      x: CONTAINER_ROWS.x + place.left,
      y: top + INSIDE_PORT.top,
      width: place.width,
      height: INSIDE_PORT.height,
      parentId: containerNodeId(container.id),
    };
  });
  return { nodes, edges: [], markers: [] };
}

function moreContainers(containers: readonly Container[], slots: SlotMap): MoreMarker[] {
  const hiddenNodes = containers
    .filter((container) => slotOf(container, slots) === null)
    .map((container) => ({
      id: containerNodeId(container.id),
      label: container.name,
      status: describeStatus(container).status,
    }));
  if (hiddenNodes.length === 0) {
    return [];
  }
  const label = `+${String(hiddenNodes.length)} more`;
  return [{ id: 'more:containers', label, hiddenNodes, ...MORE_CONTAINERS_BOX }];
}

function slotOf(container: Container, slots: SlotMap): number | null {
  const slot = slots[container.id];
  return slot === undefined || slot >= CONTAINER_CAPACITY ? null : slot;
}

function summarize(machine: Machine): string {
  const containers = Object.values(machine.containers);
  const runningCount = containers.filter(({ status }) => status === 'running').length;
  const doorCount = containers.flatMap(listOpenPorts).length;
  return `This computer with ${countOf(doorCount, 'published port')}, and ${countOf(runningCount, 'running container')}`;
}
