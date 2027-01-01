// @vitest-environment node
import { buildScene } from '../scenes/build-scene';
import { loadScene } from '../scenes/load-scene';
import { addVolumes, findContainer } from '../testing/make-machines';
import { LinePlayer, machineAfter } from '../testing/play-lines';
import { BUILT_SCENES } from '../visualizer-types';
import { describeObject } from './describe-object';
import type { ObjectDetails } from './describe-object';

const machine = addVolumes(
  machineAfter('docker run -d --name web -p 8080:80 --memory 64m nginx'),
  'data',
);
const container = findContainer(machine, 'web');

function factsOf(details: ObjectDetails | null): Record<string, string> {
  return Object.fromEntries((details?.facts ?? []).map(({ name, value }) => [name, value]));
}

describe('describeObject', () => {
  it.each(BUILT_SCENES)('knows every object of the %s scene', async (sceneId) => {
    const unknown = buildScene(machine, await loadScene(sceneId))
      .nodes.filter(({ id }) => describeObject(id, machine) === null)
      .map(({ label }) => label);

    expect(unknown).toEqual([]);
  });

  it('tells what a container runs and how to reach it', () => {
    const details = describeObject(`container:${container.id}`, machine);

    expect(details).toMatchObject({ kind: 'Container', name: 'web' });
    expect(factsOf(details)).toMatchObject({
      Status: 'running',
      Image: 'nginx',
      Ports: '8080:80 (this computer:container)',
      'Network bridge': '172.17.0.2',
      ID: container.id.slice(0, 12),
    });
  });

  it('shows no port of a container that has stopped', () => {
    const player = new LinePlayer();
    player.play('docker run -d --name web -p 8080:80 nginx');
    player.play('docker stop web');
    const { id } = findContainer(player.machine, 'web');

    expect(factsOf(describeObject(`container:${id}`, player.machine))).not.toHaveProperty('Ports');
  });

  it('tells who uses an image, a network and a volume', () => {
    expect(factsOf(describeObject(`image:${container.imageId}`, machine))).toMatchObject({
      Layers: '7',
      'Used by': 'web',
    });
    const [endpoint] = container.endpoints;
    expect(factsOf(describeObject(`network:${endpoint?.networkId ?? ''}`, machine))).toMatchObject({
      Addresses: '172.17.0.0/16',
      Containers: 'web',
    });
    expect(factsOf(describeObject('volume:data', machine))).toMatchObject({
      'Used by': 'no container',
    });
  });

  it('knows nothing about an object that is gone', () => {
    expect(describeObject('container:gone', machine)).toBeNull();
  });
});
