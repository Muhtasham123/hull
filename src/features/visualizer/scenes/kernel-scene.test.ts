// @vitest-environment node
import { describeObject } from '../inspector/describe-object';
import { findContainer, machineWithContainers } from '../testing/make-machines';
import { LinePlayer, machineAfter } from '../testing/play-lines';
import type { SceneGraph, SceneNode } from '../visualizer-types';
import { buildScene } from './build-scene';
import { KERNEL_SCENE } from './kernel-scene';
import { listNodeTexts } from './node-texts';

function draw(...lines: string[]): SceneGraph {
  return buildScene(machineAfter(...lines), KERNEL_SCENE);
}

function processesIn(graph: SceneGraph, parentId: string | null): string[] {
  return graph.nodes
    .filter((node) => node.kind === 'process' && node.parentId === parentId)
    .map(({ label }) => label);
}

function nodeOf(graph: SceneGraph, label: string): SceneNode {
  const node = graph.nodes.find((each) => each.label === label);
  if (node === undefined) {
    throw new Error(`${label} is not in the scene.`);
  }
  return node;
}

function isInside(inner: SceneNode, outer: SceneNode): boolean {
  return (
    inner.x > outer.x &&
    inner.y > outer.y &&
    inner.x + inner.width < outer.x + outer.width &&
    inner.y + inner.height < outer.y + outer.height
  );
}

describe('the kernel scene', () => {
  it('has one kernel under everything, however many containers there are', () => {
    const graph = draw('docker run -d --name one nginx', 'docker run -d --name two redis');
    const kernels = graph.nodes.filter(({ kind }) => kind === 'kernel');

    expect(kernels).toHaveLength(1);
    const [kernel] = kernels;
    for (const node of graph.nodes.filter((each) => each !== kernel)) {
      expect(node.y + node.height).toBeLessThan(kernel?.y ?? 0);
    }
  });

  it('puts a box around the processes of a container, and none around those of the computer', () => {
    const graph = draw('docker run -d --name cache redis');
    const box = nodeOf(graph, 'cache');

    expect(box).toMatchObject({ kind: 'container', status: 'running', detail: null });
    expect(processesIn(graph, box.id)).toEqual(['redis-server *:6379']);
    expect(isInside(nodeOf(graph, 'redis-server *:6379'), box)).toBe(true);
    expect(processesIn(graph, null)).toEqual(['bash', 'dockerd']);
    expect(graph.summary).toBe('One Linux kernel, 1 running container with 1 process');
  });

  it('shows the box of a stopped container without a process', () => {
    const graph = draw('docker run --name hello alpine echo hello');
    const box = nodeOf(graph, 'hello');

    expect(box).toMatchObject({ status: 'exited (0)', detail: 'no process' });
    expect(processesIn(graph, box.id)).toEqual([]);
    expect(graph.summary).toBe('One Linux kernel, no running container');
  });

  it('shows a shell that was opened in a container', () => {
    const graph = draw('docker run -d --name web nginx:alpine', 'docker exec -it web sh');
    const box = nodeOf(graph, 'web');
    const hidden = graph.markers.flatMap(({ hiddenNodes }) => hiddenNodes);

    expect(processesIn(graph, box.id)).toHaveLength(3);
    expect(hidden.map(({ label }) => label)).toContain('sh');
  });

  it('has room for the whole name of a worker of nginx', () => {
    const worker = nodeOf(draw('docker run -d nginx'), 'nginx: worker process');

    expect(listNodeTexts(worker).map(({ text }) => text)).toEqual(['nginx: worker process']);
  });

  it('keeps a container in its place when another one goes', () => {
    const player = new LinePlayer();
    player.play('docker run -d --name one redis');
    player.play('docker run -d --name two redis');
    const { x, y } = nodeOf(buildScene(player.machine, KERNEL_SCENE), 'two');
    player.play('docker stop one');

    expect(nodeOf(buildScene(player.machine, KERNEL_SCENE), 'two')).toMatchObject({ x, y });
  });

  it('collapses the containers that have no room', () => {
    const graph = buildScene(machineWithContainers(6), KERNEL_SCENE);

    expect(graph.nodes.filter(({ kind }) => kind === 'container')).toHaveLength(4);
    expect(graph.markers.find(({ id }) => id === 'more:containers')?.label).toBe('+2 more');
  });

  it('gives a process two numbers: one in its container and one on the computer', () => {
    const machine = machineAfter('docker run -d --name cache redis');
    const { id } = findContainer(machine, 'cache');
    const facts = describeObject(`process:${id}:1`, machine)?.facts ?? [];

    expect(facts).toContainEqual({ name: 'Runs in', value: 'container cache' });
    expect(facts).toContainEqual({ name: 'Process ID in the container', value: '1' });
    const onTheComputer = facts.find(({ name }) => name === 'Process ID on the computer');
    expect(Number(onTheComputer?.value)).toBeGreaterThan(1);
  });
});

describe('the memory bar', () => {
  const FILL = 'docker run --name big --memory 64m alpine tail /dev/zero';

  function barOf(graph: SceneGraph): SceneNode | undefined {
    return graph.nodes.find(({ kind }) => kind === 'memory');
  }

  it('belongs to a container with a limit only', () => {
    expect(barOf(draw('docker run -d --name cache redis'))).toBeUndefined();
  });

  it('shows the use and the limit in words and as a part of the bar', () => {
    const graph = draw('docker run -d --name cache --memory 64m redis');
    const bar = barOf(graph);

    expect(bar).toMatchObject({ label: 'memory', tone: 'active' });
    expect(bar?.detail).toMatch(/^[\d.]+MiB \/ 64MiB$/);
    expect(bar?.fullShare).toBeGreaterThan(0);
    expect(bar?.fullShare).toBeLessThan(0.5);
    expect(isInside(bar as SceneNode, nodeOf(graph, 'cache'))).toBe(true);
  });

  it('is full when the limit is reached, and the container is exited (137) without a process', () => {
    const graph = draw(FILL);
    const box = nodeOf(graph, 'big');

    expect(barOf(graph)).toMatchObject({
      detail: 'full / 64MiB',
      fullShare: 1,
      tone: 'error',
    });
    expect(box).toMatchObject({ status: 'exited (137)', detail: 'no process' });
    expect(processesIn(graph, box.id)).toEqual([]);
  });

  it('says what happens in each step: filling up, full, ended', () => {
    const { snapshots } = new LinePlayer().play(FILL);
    const words = snapshots.map((each) => barOf(buildScene(each, KERNEL_SCENE))?.detail);

    expect([...new Set(words)]).toEqual([undefined, '0B / 64MiB', 'filling up', 'full / 64MiB']);
  });

  it('is empty, not full, after a container was killed by hand', () => {
    const graph = draw('docker run -d --name cache --memory 64m redis', 'docker kill cache');

    expect(nodeOf(graph, 'cache').status).toBe('exited (137)');
    expect(barOf(graph)).toMatchObject({ detail: '0B / 64MiB', fullShare: 0 });
  });

  it('keeps its row when there are more processes than places', () => {
    const graph = draw(
      'docker run -d --name web --memory 64m nginx',
      'docker exec -d web sleep 1000',
      'docker exec -d web sleep 1001',
    );
    const inBox = graph.nodes.filter(({ parentId }) => parentId === nodeOf(graph, 'web').id);
    const rows = inBox.map(({ y }) => y);

    expect(new Set(rows).size).toBe(rows.length);
    expect(barOf(graph)?.y).toBe(Math.max(...rows));
  });

  it('has room for its words', () => {
    const bar = barOf(draw(FILL)) as SceneNode;

    expect(listNodeTexts(bar).map(({ text }) => text)).toEqual(['memory', 'full / 64MiB']);
    const longest = { ...bar, detail: '3.3MiB / 128MiB' };
    expect(listNodeTexts(longest).map(({ text }) => text)).toEqual(['memory', longest.detail]);
  });

  it('is explained by the inspector', () => {
    const machine = machineAfter(FILL);
    const details = describeObject(`memory:${findContainer(machine, 'big').id}`, machine);

    expect(details).toMatchObject({ kind: 'Memory', name: 'big' });
    expect(details?.facts).toContainEqual({
      name: 'Ended by the kernel (OOMKilled)',
      value: 'yes',
    });
  });
});
