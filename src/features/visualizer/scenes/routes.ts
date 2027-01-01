import type { AnimationCue, Box, NodeKind, SceneGraph, SceneNode } from '../visualizer-types';
import { measureText, TEXT_SIZE } from './fit-text';
import { bottom, middleX, middleY, right } from './geometry';
import type { Point } from './geometry';
import { CAPTION_BOX, HOST_FRAME } from './host-frame';
import { routeDoorLine, routeThroughDoor, routeToBridge, routeToWall } from './network-routes';
import type { NetworkRoute } from './network-routes';

/*
 * The way a line or something that travels takes between two objects: straight pieces that
 * run beside the objects and never through them.
 */

export type { Point } from './geometry';

/** The height of the line from the client over the daemon to the registry. */
const REQUEST_Y = 74;
/** Beside the client column, just outside the Docker host. */
const OUTSIDE_X = 155;
/** Between the containers and the images. */
const IMAGE_GUTTER_X = 950;
/** The free row between the daemon and the first containers. */
const UNDER_DAEMON_Y = 139;
/** From the edge of a container to the middle of the gap beside it, and above it. */
const GAP_BESIDE = 11;
const GAP_ABOVE = 6;
const HEXAGON_WIDTH = 110;
/** From the images at the right of the Layers scene to the line in the gap beside them. */
const OTHER_IMAGE_GAP = 20;
/** The free row between the containers and the network rails. */
const ABOVE_RAILS_Y = 592;

type Route = (from: SceneNode, to: SceneNode) => Point[];

/** The ways in one direction. The way back is the same one. */
const ROUTES: Partial<Record<NodeKind, Partial<Record<NodeKind, Route>>>> = {
  client: {
    daemon: straightAcross,
    container: (client, container) => [
      { x: right(client), y: bottom(client) - 14 },
      { x: OUTSIDE_X, y: bottom(client) - 14 },
      { x: OUTSIDE_X, y: container.y - GAP_ABOVE },
      { x: middleX(container), y: container.y - GAP_ABOVE },
      { x: middleX(container), y: container.y },
    ],
  },
  daemon: { registry: straightAcross, container: routeSignal },
  registry: { image: routeLayer, layer: routeLayer },
  container: {
    network: (container, network) => [
      { x: right(container), y: middleY(container) },
      { x: right(container) + GAP_BESIDE, y: middleY(container) },
      { x: right(container) + GAP_BESIDE, y: network.y },
    ],
    volume: (container, volume) => [
      { x: right(container), y: bottom(container) - 16 },
      { x: right(container) + GAP_BESIDE - 5, y: bottom(container) - 16 },
      { x: right(container) + GAP_BESIDE - 5, y: ABOVE_RAILS_Y },
      { x: IMAGE_GUTTER_X, y: ABOVE_RAILS_Y },
      { x: IMAGE_GUTTER_X, y: middleY(volume) },
      { x: volume.x, y: middleY(volume) },
    ],
    internet: (container, internet) => [
      { x: container.x + 60, y: bottom(container) },
      { x: container.x + 60, y: bottom(container) + GAP_ABOVE },
      { x: OUTSIDE_X, y: bottom(container) + GAP_ABOVE },
      { x: OUTSIDE_X, y: middleY(internet) },
      { x: right(internet), y: middleY(internet) },
    ],
  },
  layer: {
    image: (layer, image) =>
      image.x > right(layer)
        ? routeToOtherImage(layer, image)
        : [
            { x: middleX(layer), y: bottom(layer) },
            { x: middleX(layer), y: image.y },
          ],
  },
};

const NETWORK_ROUTES: Partial<Record<NodeKind, Partial<Record<NodeKind, NetworkRoute>>>> = {
  client: { container: routeThroughDoor, client: routeToWall },
  door: { port: routeDoorLine },
  container: { network: routeToBridge },
};

/**
 * The corners of the way from one object to another. Null when one of them is not drawn, or
 * when the scene has no way between them.
 */
export function findRoute(
  graph: SceneGraph,
  fromNodeId: string,
  toNodeId: string,
  throughNodeIds: readonly string[] = [],
): Point[] | null {
  const from = findNode(graph, fromNodeId);
  const to = findNode(graph, toNodeId);
  if (from === null || to === null) {
    return null;
  }
  if (graph.sceneId === 'network') {
    return findNetworkRoute(graph, from, to, throughNodeIds);
  }
  // A request that leaves the client and finds no port. Only the Network scene shows that.
  if (from === to) {
    return null;
  }
  const route = ROUTES[from.kind]?.[to.kind];
  if (route !== undefined) {
    return route(from, to);
  }
  const wayBack = ROUTES[to.kind]?.[from.kind];
  if (wayBack !== undefined) {
    return wayBack(to, from).reverse();
  }
  return routeOverSharedNetwork(graph, from, to) ?? [centerOf(from), centerOf(to)];
}

/** The way of something that travels. */
export function findTravelRoute(
  graph: SceneGraph,
  cue: Extract<AnimationCue, { kind: 'travel' }>,
): Point[] | null {
  return findRoute(graph, cue.fromNodeId, cue.toNodeId, cue.throughNodeIds);
}

function findNetworkRoute(
  graph: SceneGraph,
  from: SceneNode,
  to: SceneNode,
  throughNodeIds: readonly string[],
): Point[] | null {
  const through = throughNodeIds.flatMap((id) => findNode(graph, id) ?? []);
  const route = NETWORK_ROUTES[from.kind]?.[to.kind];
  if (route !== undefined) {
    return route(from, to, through);
  }
  const wayBack = NETWORK_ROUTES[to.kind]?.[from.kind];
  if (wayBack !== undefined) {
    return wayBack(to, from, through)?.reverse() ?? null;
  }
  return routeOverSharedNetwork(graph, from, to);
}

/** Containers reach each other through the network that both are plugged into. */
function routeOverSharedNetwork(graph: SceneGraph, from: SceneNode, to: SceneNode): Point[] | null {
  const networksOf = (node: SceneNode): string[] =>
    graph.edges
      .filter((edge) => edge.kind === 'network' && edge.fromNodeId === node.id)
      .map((edge) => edge.toNodeId);
  const shared = networksOf(from).find((networkId) => networksOf(to).includes(networkId));
  const down = shared === undefined ? null : findRoute(graph, from.id, shared);
  const up = shared === undefined ? null : findRoute(graph, shared, to.id);
  return down === null || up === null ? null : [...down, ...up];
}

export function findNode(graph: SceneGraph, nodeId: string): SceneNode | null {
  return graph.nodes.find((node) => node.id === nodeId) ?? null;
}

export function measureRoute(route: readonly Point[]): number {
  return listPieces(route).reduce((total, piece) => total + piece.length, 0);
}

/** The point after a part of the way, where 0 is the start and 1 the end. */
export function pointAlong(route: readonly Point[], part: number): Point {
  let lengthLeft = measureRoute(route) * part;
  for (const { start, end, length } of listPieces(route)) {
    if (lengthLeft <= length && length > 0) {
      const partOfPiece = lengthLeft / length;
      return {
        x: start.x + (end.x - start.x) * partOfPiece,
        y: start.y + (end.y - start.y) * partOfPiece,
      };
    }
    lengthLeft -= length;
  }
  return route.at(-1) ?? { x: 0, y: 0 };
}

/**
 * Where the words of something that travels stand: beside the line to the registry when it
 * goes there, or else in the free place under the line from the client to the daemon.
 */
export function placeTravelLabel(route: readonly Point[], text: string): Box {
  const width = measureText(text);
  const xs = route.map(({ x }) => x);
  const isToRegistry =
    route.every(({ y }) => y === REQUEST_Y) && Math.max(...xs) > HOST_FRAME.cornerX;
  if (isToRegistry) {
    // The words end inside the host, because its edge would run through them.
    const x = HOST_FRAME.cornerX - width - GAP_ABOVE;
    return { x, y: REQUEST_Y - TEXT_SIZE - GAP_ABOVE, width, height: TEXT_SIZE };
  }
  return { x: CAPTION_BOX.x, y: CAPTION_BOX.y, width, height: CAPTION_BOX.height };
}

interface Piece {
  start: Point;
  end: Point;
  length: number;
}

function listPieces(route: readonly Point[]): Piece[] {
  return route.slice(1).map((end, index) => {
    const start = route[index] ?? end;
    return { start, end, length: Math.hypot(end.x - start.x, end.y - start.y) };
  });
}

function straightAcross(from: SceneNode, to: SceneNode): Point[] {
  const endX = to.kind === 'registry' ? middleX(to) - HEXAGON_WIDTH / 2 : to.x;
  return [
    { x: right(from), y: REQUEST_Y },
    { x: endX, y: REQUEST_Y },
  ];
}

/** Down from the registry: straight onto the first image, beside the images to the others. */
function routeLayer(registry: SceneNode, target: SceneNode): Point[] {
  const start = { x: middleX(registry), y: bottom(registry) };
  const isAtTop = target.y < HOST_FRAME.cornerY + 100;
  if (isAtTop) {
    return [start, { x: start.x, y: target.y }];
  }
  const betweenY = HOST_FRAME.cornerY + 7;
  return [
    start,
    { x: start.x, y: betweenY },
    { x: IMAGE_GUTTER_X, y: betweenY },
    { x: IMAGE_GUTTER_X, y: middleY(target) },
    { x: target.x, y: middleY(target) },
  ];
}

/** To the first row from above, and to the others through the gap at their right. */
function routeSignal(daemon: SceneNode, container: SceneNode): Point[] {
  const start = [
    { x: middleX(daemon), y: bottom(daemon) },
    { x: middleX(daemon), y: UNDER_DAEMON_Y },
  ];
  if (container.y < UNDER_DAEMON_Y + container.height) {
    return [
      ...start,
      { x: middleX(container), y: UNDER_DAEMON_Y },
      { x: middleX(container), y: container.y },
    ];
  }
  const gapX = right(container) + GAP_BESIDE;
  return [
    ...start,
    { x: gapX, y: UNDER_DAEMON_Y },
    { x: gapX, y: middleY(container) },
    { x: right(container), y: middleY(container) },
  ];
}

/** From a layer in the stack to an image beside it. All these lines run in the same gap. */
function routeToOtherImage(layer: SceneNode, image: SceneNode): Point[] {
  const gapX = image.x - OTHER_IMAGE_GAP;
  return [
    { x: right(layer), y: middleY(layer) },
    { x: gapX, y: middleY(layer) },
    { x: gapX, y: middleY(image) },
    { x: image.x, y: middleY(image) },
  ];
}

function centerOf(node: SceneNode): Point {
  return { x: middleX(node), y: middleY(node) };
}
