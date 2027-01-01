import { buildScene, NO_FOCUS } from '@/features/visualizer/scenes/build-scene';
import { containerNodeId } from '@/features/visualizer/scenes/object-ids';
import { loadScene } from '@/features/visualizer/scenes/load-scene';
import type { SceneId, SceneGraph, SceneNode } from '@/features/visualizer/visualizer-types';
import { Student } from './testing/student';

/* What the last lessons of module 3 say about the picture, checked in the picture itself. */

async function draw(student: Student, sceneId: SceneId): Promise<SceneGraph> {
  return buildScene(student.machine, await loadScene(sceneId));
}

function containerIn(graph: SceneGraph, name: string): SceneNode | undefined {
  return graph.nodes.find(({ kind, label }) => kind === 'container' && label === name);
}

describe('the picture of "Settings through variables"', () => {
  it('shows the database ended without a password, and running with one', async () => {
    const student = await Student.openLesson('containers/environment');
    expect(containerIn(await draw(student, 'overview'), 'store')?.status).toBe('exited (1)');

    student.run('docker run --name db postgres:17-alpine');
    expect(containerIn(await draw(student, 'overview'), 'db')?.status).toBe('exited (1)');

    student.run('docker rm db');
    student.run('docker run -d --name db -e POSTGRES_PASSWORD=secret postgres:17-alpine');
    expect(containerIn(await draw(student, 'overview'), 'db')?.status).toBe('running');
  });
});

describe('the picture of "Exit codes and debugging"', () => {
  it('shows the state that each step of the lesson names', async () => {
    const student = await Student.openLesson('containers/exit-codes');
    student.run('docker run -d --name job alpine cat /list.txt');
    student.run('docker run -d --name greet alpine ehco hi');
    student.run('docker run -d --name nap alpine sleep 600');
    student.run('docker kill nap');
    const graph = await draw(student, 'overview');

    expect(['job', 'greet', 'nap'].map((name) => containerIn(graph, name)?.status)).toEqual([
      'exited (1)',
      'created',
      'exited (137)',
    ]);
  });
});

describe('the picture of "Restarting and limits"', () => {
  /** The name of each container that has a memory bar, with the words on it. */
  function barsIn({ nodes }: SceneGraph): Record<string, string | null> {
    const bars = nodes.filter(({ kind }) => kind === 'memory');
    return Object.fromEntries(
      bars.map((bar) => [nodes.find(({ id }) => id === bar.parentId)?.label, bar.detail]),
    );
  }

  it('shows the use, the full bar and the empty bar that the lesson describes', async () => {
    const student = await Student.openLesson('containers/limits-and-restarts');
    student.run('docker run -d --name web --memory 64m nginx:alpine');
    student.run('docker run --name big --memory 64m alpine tail /dev/zero');
    const graph = await draw(student, 'kernel');

    expect(barsIn(graph)).toEqual({
      morning: '0B / 64MiB',
      evening: 'full / 64MiB',
      web: '3.3MiB / 64MiB',
      big: 'full / 64MiB',
    });
    expect(containerIn(graph, 'web')?.status).toBe('running');
    expect(containerIn(graph, 'big')).toMatchObject({
      status: 'exited (137)',
      detail: 'no process',
    });

    student.run('docker kill web');
    const later = await draw(student, 'kernel');
    expect(containerIn(later, 'web')?.status).toBe('exited (137)');
    expect(barsIn(later)).toMatchObject({ web: '0B / 64MiB', big: 'full / 64MiB' });
  });

  it('keeps every container of the lesson in the picture', async () => {
    const student = await Student.openLesson('containers/limits-and-restarts');
    student.run("docker run -d --name busy alpine sh -c 'while true; do :; done'");
    student.run("docker run -d --name half --cpus 0.5 alpine sh -c 'while true; do :; done'");
    const graph = await draw(student, 'kernel');

    expect(containerIn(graph, 'busy')?.status).toBe('running');
    expect(containerIn(graph, 'half')?.status).toBe('running');
  });
});

describe('the picture of "Copying and comparing files"', () => {
  /** What the box of a container says, in the picture of its image. */
  async function changesOf(student: Student, name: string): Promise<string | null | undefined> {
    const container = Object.values(student.machine.containers).find((each) => each.name === name);
    const graph = buildScene(student.machine, await loadScene('layers'), {
      ...NO_FOCUS,
      imageId: container?.imageId ?? null,
    });
    return graph.nodes.find(({ id }) => id === containerNodeId(container?.id ?? ''))?.detail;
  }

  it('counts the changes that docker diff lists', async () => {
    const student = await Student.openLesson('containers/files');
    student.run('docker run -d --name web -p 9000:80 nginx:alpine');
    expect(await changesOf(student, 'web')).toBe('14 changes');
    expect(student.run('docker diff web')).toHaveLength(14);

    student.run("echo 'Made on my computer' > index.html");
    student.run('docker cp index.html web:/usr/share/nginx/html/index.html');
    expect(await changesOf(student, 'web')).toBe('19 changes');
    expect(student.run('docker diff web')).toHaveLength(19);
  });

  it('counts an added, a changed and a deleted file, and the folder they are in', async () => {
    const student = await Student.openLesson('containers/files');
    student.run(
      "docker run --name abc alpine sh -c 'touch /new.txt; echo Hello > /etc/motd; rm /etc/issue'",
    );
    expect(await changesOf(student, 'abc')).toBe('4 changes');
  });
});
