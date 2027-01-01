// @vitest-environment node
import { resolveMotions } from '../cues/resolve-motions';
import type { Motion } from '../cues/resolve-motions';
import { scheduleStep } from '../cues/schedule-cues';
import { describeObject } from '../inspector/describe-object';
import { machineWithContainers } from '../testing/make-machines';
import { LinePlayer, machineAfter } from '../testing/play-lines';
import type { SceneGraph, SceneNode } from '../visualizer-types';
import { buildScene } from './build-scene';
import { COMPUTER_FRAME } from './host-frame';
import { listNodeTexts } from './node-texts';
import { NETWORK_SCENE } from './network-scene';
import { findRoute, pointAlong } from './routes';
import type { Point } from './routes';

function draw(...lines: string[]): SceneGraph {
  return buildScene(machineAfter(...lines), NETWORK_SCENE);
}

function nodeOf(graph: SceneGraph, label: string, kind: SceneNode['kind']): SceneNode {
  const node = graph.nodes.find((each) => each.label === label && each.kind === kind);
  if (node === undefined) {
    throw new Error(`There is no ${kind} ${label} in the scene.`);
  }
  return node;
}

function labelsOf(graph: SceneGraph, kind: SceneNode['kind']): string[] {
  return graph.nodes.filter((node) => node.kind === kind).map(({ label }) => label);
}

/** The motions of a line, as the view plays them. */
function motionsOf(player: LinePlayer, line: string): Motion[] {
  const { plan, snapshots } = player.play(line);
  return plan.steps.flatMap((step, index) => {
    const before = snapshots[index] ?? player.machine;
    const after = snapshots[index + 1] ?? player.machine;
    const picture = {
      machine: after,
      before: buildScene(before, NETWORK_SCENE),
      after: buildScene(after, NETWORK_SCENE),
    };
    let count = 0;
    return resolveMotions(scheduleStep(step, picture).cues, picture, {
      speed: 1,
      isReduced: false,
      makeId: () => String((count += 1)),
    });
  });
}

function travelsOf(motions: readonly Motion[]): Extract<Motion, { kind: 'travel' }>[] {
  return motions.filter((motion) => motion.kind === 'travel');
}

function isOn(route: readonly Point[], node: SceneNode): boolean {
  return Array.from({ length: 400 }, (_, index) => pointAlong(route, index / 400)).some(
    ({ x, y }) => x > node.x && x < node.x + node.width && y > node.y && y < node.y + node.height,
  );
}

describe('the network scene', () => {
  it('shows a container with its address and the port its program waits on', () => {
    const graph = draw('docker run -d --name web nginx:alpine');

    expect(nodeOf(graph, 'web', 'container')).toMatchObject({
      status: 'running',
      detail: '172.17.0.2',
    });
    expect(nodeOf(graph, '80', 'port').detail).toBe('open');
    expect(labelsOf(graph, 'door')).toEqual([]);
    expect(labelsOf(graph, 'network')).toEqual(['bridge']);
    expect(graph.edges.map(({ kind }) => kind)).toEqual(['network']);
    expect(graph.summary).toBe('This computer with 0 published ports, and 1 running container');
  });

  it('shows a published port as a door in the wall, with a line to the port inside', () => {
    const graph = draw('docker run -d --name web -p 8080:80 nginx:alpine');
    const door = nodeOf(graph, '8080', 'door');
    const inside = nodeOf(graph, '80', 'port');

    expect(door.x).toBeLessThan(COMPUTER_FRAME.wallX);
    expect(door.x + door.width).toBeGreaterThan(COMPUTER_FRAME.wallX);
    expect(graph.edges).toContainEqual(
      expect.objectContaining({ fromNodeId: door.id, toNodeId: inside.id }),
    );
    expect(graph.summary).toBe('This computer with 1 published port, and 1 running container');
  });

  it('leads to a closed port when the numbers are the wrong way round', () => {
    const graph = draw('docker run -d --name web -p 80:8080 nginx:alpine');

    expect(labelsOf(graph, 'door')).toEqual(['80']);
    expect(nodeOf(graph, '8080', 'port').detail).toBe('closed');
    expect(nodeOf(graph, '80', 'port').detail).toBe('open');
  });

  it('closes the doors of a stopped container, which has no address either', () => {
    const graph = draw('docker run -d --name web -p 8080:80 nginx:alpine', 'docker stop web');

    expect(labelsOf(graph, 'door')).toEqual([]);
    expect(labelsOf(graph, 'port')).toEqual([]);
    expect(nodeOf(graph, 'web', 'container').detail).toBe('no address');
  });

  it('never lets a container that could not start look open', () => {
    const graph = draw(
      'docker run -d --name web -p 8080:80 nginx:alpine',
      'docker run -d --name shop -p 8080:80 nginx:alpine',
    );

    expect(nodeOf(graph, 'shop', 'container')).toMatchObject({
      status: 'created',
      detail: 'no address',
    });
    expect(labelsOf(graph, 'door')).toEqual(['8080']);
  });

  it('draws two doors of a container and collapses the others', () => {
    const graph = draw('docker run -d -p 8080:80 -p 8081:80 -p 8082:80 nginx:alpine');

    expect(labelsOf(graph, 'door')).toEqual(['8080', '8081']);
    expect(graph.markers.map(({ hiddenNodes }) => hiddenNodes)).toEqual([
      [expect.objectContaining({ label: '8082' })],
    ]);
  });

  it('has room for four digits and the word beside them', () => {
    const graph = draw('docker run -d -p 6379:8080 redis');
    const ports = graph.nodes.filter(({ kind }) => kind === 'port');

    expect(ports.map((node) => listNodeTexts(node).map(({ text }) => text))).toEqual([
      ['8080', 'closed'],
      ['6379', 'open'],
    ]);
  });

  it('collapses the containers that have no room', () => {
    const graph = buildScene(machineWithContainers(6), NETWORK_SCENE);

    expect(labelsOf(graph, 'container')).toHaveLength(4);
    expect(graph.markers.find(({ id }) => id === 'more:containers')?.label).toBe('+2 more');
  });
});

describe('the lines of the network scene', () => {
  it('reach every port without crossing the other one', () => {
    const graph = draw('docker run -d -p 8080:81 -p 8081:80 nginx:alpine');
    const ports = graph.nodes.filter(({ kind }) => kind === 'port');
    const doorLines = graph.edges.filter(({ id }) => id.startsWith('door-line:'));

    expect(doorLines).toHaveLength(2);
    for (const { fromNodeId, toNodeId } of doorLines) {
      const route = findRoute(graph, fromNodeId, toNodeId) ?? [];
      const others = ports.filter(({ id }) => id !== toNodeId);
      expect(route.length).toBeGreaterThan(1);
      expect(others.filter((port) => isOn(route, port))).toEqual([]);
    }
  });
});

describe('the motions of the network scene', () => {
  it('send a request through the door of the port, and the answer back', () => {
    const player = new LinePlayer();
    player.play('docker run -d --name one -p 8080:80 nginx:alpine');
    player.play('docker run -d --name two -p 8081:80 nginx:alpine');
    const graph = buildScene(player.machine, NETWORK_SCENE);
    const packets = travelsOf(motionsOf(player, 'curl localhost:8081'));
    const [there = [], back = []] = packets.map(({ route }) => [...route]);

    expect(packets.map(({ arrives, label }) => [arrives, label?.text])).toEqual([
      [true, 'GET /'],
      [true, '200 OK'],
    ]);
    expect(isOn(there, nodeOf(graph, '8081', 'door'))).toBe(true);
    expect(isOn(there, nodeOf(graph, '8080', 'door'))).toBe(false);
    expect(back).toEqual([...there].reverse());
  });

  it('stop a request at the wall when no port is published', () => {
    const player = new LinePlayer();
    player.play('docker run -d --name web nginx:alpine');
    const [packet, ...others] = travelsOf(motionsOf(player, 'curl localhost:80'));

    expect(others).toEqual([]);
    expect(packet?.arrives).toBe(false);
    expect(pointAlong(packet?.route ?? [], 0.5).x).toBe(COMPUTER_FRAME.wallX);
  });

  it('point at the container and the door that have the port', () => {
    const player = new LinePlayer();
    player.play('docker run -d --name web -p 8080:80 nginx:alpine');
    const motions = motionsOf(player, 'docker run -d --name shop -p 8080:80 nginx:alpine');
    const marked = motions.flatMap((motion) =>
      motion.kind === 'highlight' && motion.tone === 'error' ? [motion.node.label] : [],
    );

    expect(marked).toEqual(['web', '8080']);
  });

  it('close the door when the container stops', () => {
    const player = new LinePlayer();
    player.play('docker run -d --name web -p 8080:80 nginx:alpine');
    const motions = motionsOf(player, 'docker stop web');

    expect(
      motions.flatMap((motion) => (motion.kind === 'disappear-node' ? [motion.node.label] : [])),
    ).toEqual(['80', '8080']);
    expect(motions.some(({ kind }) => kind === 'disappear-line')).toBe(true);
  });
});

describe('the inspector on the network scene', () => {
  it('says where a door leads and who can use it', () => {
    const machine = machineAfter(
      'docker run -d --name web -p 8080:80 nginx:alpine',
      'docker run -d --name own -p 127.0.0.1:8081:80 nginx:alpine',
    );
    const doors = buildScene(machine, NETWORK_SCENE).nodes.filter(({ kind }) => kind === 'door');

    expect(doors.map(({ id }) => describeObject(id, machine)?.facts)).toEqual([
      [
        { name: 'Leads to', value: 'port 80 of web' },
        { name: 'Open to', value: 'this computer and other computers' },
      ],
      [
        { name: 'Leads to', value: 'port 80 of own' },
        { name: 'Open to', value: 'this computer only' },
      ],
    ]);
  });

  it('explains an open and a closed port inside a container', () => {
    const machine = machineAfter('docker run -d --name web -p 80:8080 nginx:alpine');
    const ports = buildScene(machine, NETWORK_SCENE).nodes.filter(({ kind }) => kind === 'port');

    expect(ports.map(({ id }) => describeObject(id, machine)?.explanation)).toEqual([
      'No program in the container waits here, so a connection to it is refused.',
      'A program in the container waits for connections here.',
    ]);
  });
});
