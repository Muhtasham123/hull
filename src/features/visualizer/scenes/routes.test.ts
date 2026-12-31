// @vitest-environment node
import { addVolumes, findContainer, machineWithContainers } from '../testing/make-machines';
import type { SceneGraph, SceneNode } from '../visualizer-types';
import { buildScene } from './build-scene';
import { TEXT_SIZE } from './fit-text';
import { HOST_FRAME, HOST_LABEL } from './host-frame';
import { listNodeTexts } from './node-texts';
import { CLIENT_ID, containerNodeId, DAEMON_ID, INTERNET_ID, registryNodeId } from './object-ids';
import { OVERVIEW_SCENE } from './overview-scene';
import { findRoute, measureRoute, placeTravelLabel, pointAlong } from './routes';
import type { Point } from './routes';

const DOCKER_HUB = registryNodeId('docker.io');
const machine = addVolumes(machineWithContainers(12), 'data', 'cache');
const graph = buildScene(machine, OVERVIEW_SCENE);

function idsOfKind(kind: SceneNode['kind']): string[] {
  return graph.nodes.filter((node) => node.kind === kind).map(({ id }) => id);
}

/** Objects that a way goes through, besides the two it joins and the rails it may cross. */
function findObjectsInTheWay(route: readonly Point[], ends: readonly string[]): string[] {
  const steps = Array.from({ length: 400 }, (_, index) => pointAlong(route, index / 400));
  return graph.nodes
    .filter(({ id, kind }) => !ends.includes(id) && kind !== 'network')
    .filter((node) => steps.some((point) => isInside(point, node)))
    .map(({ label }) => label);
}

function isInside({ x, y }: Point, node: SceneNode): boolean {
  return x > node.x && x < node.x + node.width && y > node.y && y < node.y + node.height;
}

function routeBetween(scene: SceneGraph, from: string, to: string): Point[] {
  const route = findRoute(scene, from, to);
  if (route === null) {
    throw new Error(`There is no way from ${from} to ${to}.`);
  }
  return route;
}

describe('findRoute', () => {
  const containers = idsOfKind('container');
  const pairs: [string, string][] = [
    [CLIENT_ID, DAEMON_ID],
    [DAEMON_ID, DOCKER_HUB],
    ...idsOfKind('image').map((id): [string, string] => [DOCKER_HUB, id]),
    ...containers.flatMap((id): [string, string][] => [
      [CLIENT_ID, id],
      [DAEMON_ID, id],
      [id, INTERNET_ID],
      ...idsOfKind('volume').map((volume): [string, string] => [id, volume]),
      ...idsOfKind('network').map((network): [string, string] => [id, network]),
    ]),
  ];

  it('never goes through another object', () => {
    const problems = pairs.flatMap(([from, to]) =>
      findObjectsInTheWay(routeBetween(graph, from, to), [from, to]).map(
        (label) => `${from} to ${to} goes through ${label}`,
      ),
    );

    expect(problems).toEqual([]);
  });

  it('is the same way back', () => {
    const [container = ''] = containers;
    const there = routeBetween(graph, CLIENT_ID, container);

    expect(routeBetween(graph, container, CLIENT_ID)).toEqual([...there].reverse());
  });

  it('leads from container to container over their network', () => {
    const [first = '', second = ''] = containers;
    const [rail] = graph.nodes.filter(({ kind }) => kind === 'network');
    const route = routeBetween(graph, first, second);

    expect(route.some(({ y }) => y === rail?.y)).toBe(true);
  });

  it('is unknown when an object is not drawn', () => {
    expect(findRoute(graph, CLIENT_ID, 'container:gone')).toBeNull();
  });
});

describe('pointAlong', () => {
  const route = [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 100, y: 50 },
  ];

  it('follows the corners', () => {
    expect(measureRoute(route)).toBe(150);
    expect(pointAlong(route, 0)).toEqual({ x: 0, y: 0 });
    expect(pointAlong(route, 0.5)).toEqual({ x: 75, y: 0 });
    expect(pointAlong(route, 1)).toEqual({ x: 100, y: 50 });
  });
});

describe('placeTravelLabel', () => {
  it.each([
    ['a request to the daemon', CLIENT_ID, DAEMON_ID, 'POST /containers/create'],
    ['a question to Docker Hub', DAEMON_ID, DOCKER_HUB, 'manifest'],
    ['a signal', DAEMON_ID, containerNodeId(findContainer(machine, 'first').id), 'SIGQUIT'],
    ['a packet', CLIENT_ID, containerNodeId(findContainer(machine, 'web-12').id), 'GET /'],
  ])('puts the words of %s where nothing else stands', (_name, from, to, text) => {
    const box = placeTravelLabel(routeBetween(graph, from, to), text);
    const touched = [...graph.nodes.flatMap(listNodeTexts), HOST_LABEL].filter(
      (other) =>
        box.x < other.x + other.width &&
        other.x < box.x + box.width &&
        box.y < other.y + other.height &&
        other.y < box.y + box.height,
    );

    expect(touched).toEqual([]);
    const edge = HOST_FRAME.cornerX;
    expect(box.x < edge && box.x + box.width > edge).toBe(false);
    expect(box.height).toBeGreaterThanOrEqual(TEXT_SIZE);
  });
});
