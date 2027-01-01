import { buildScene } from '@/features/visualizer/scenes/build-scene';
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
