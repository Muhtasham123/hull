// @vitest-environment node
import type { MachineEvent } from '@/engine';
import { buildScene } from '../scenes/build-scene';
import { loadScene } from '../scenes/load-scene';
import { addVolumes } from '../testing/make-machines';
import { LinePlayer, machineAfter } from '../testing/play-lines';
import { BUILT_SCENES } from '../visualizer-types';
import { DRAWN_KINDS, findSceneWithNews, kindOfId } from './find-scene-with-news';

function eventsOf(line: string): MachineEvent[] {
  return new LinePlayer().play(line).plan.steps.flatMap(({ events }) => events);
}

describe('findSceneWithNews', () => {
  it.each(BUILT_SCENES)('knows what the %s scene draws', async (sceneId) => {
    const machine = addVolumes(machineAfter('docker run -d -p 8080:80 --memory 64m nginx'), 'data');
    const { nodes, edges } = buildScene(machine, await loadScene(sceneId));
    const drawn = new Set([...nodes, ...edges].map(({ id }) => kindOfId(id)));

    expect(DRAWN_KINDS[sceneId].filter((kind) => !drawn.has(kind) && kind !== 'layer')).toEqual([]);
  });

  it('finds the scene that shows what the open one cannot', () => {
    const pull = eventsOf('docker pull alpine');
    expect(findSceneWithNews(pull, machineAfter(), 'layers')).toBe('overview');
  });

  it('finds nothing when no scene shows it', () => {
    expect(findSceneWithNews(eventsOf('echo hello'), machineAfter(), 'layers')).toBeNull();
  });
});
