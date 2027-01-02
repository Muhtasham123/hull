// @vitest-environment node
import type { Machine } from '@/engine';
import {
  addNetwork,
  addVolumes,
  findContainer,
  machineWithContainers,
} from '../testing/make-machines';
import { LinePlayer, machineAfter } from '../testing/play-lines';
import { BUILT_SCENES } from '../visualizer-types';
import type { Box, SceneGraph, SceneNode } from '../visualizer-types';
import { findBuildProgress } from './build-progress';
import { buildScene, NO_FOCUS } from './draw-scene';
import { measureText, TEXT_SIZE } from './fit-text';
import { COMPUTER_LABEL, HOST_LABEL, OWN_PROCESSES_LABEL, PACKET_CAPTION_BOX } from './host-frame';
import { findIncomingImage } from './incoming-image';
import { LAYERS_SCENE } from './layers-scene';
import { loadScene } from './load-scene';
import { listNodeTexts } from './node-texts';
import { OVERVIEW_SCENE } from './overview-scene';
import { NO_SLOTS, updateSlots } from './slots';

const LONG_NAME = 'a-container-with-a-really-long-name-for-one-box';

function crowdedMachine(): Machine {
  const machine = machineWithContainers(17, (number) => `${LONG_NAME}-${String(number)}`);
  return addVolumes(
    addNetwork(addNetwork(addNetwork(machine, 'app'), 'shop'), LONG_NAME),
    LONG_NAME,
    'data',
    'cache',
    'logs',
  );
}

function crowdedImages(): Machine {
  return machineAfter(
    'docker pull alpine',
    'docker pull ubuntu',
    'docker pull busybox',
    'docker pull redis',
    'docker pull hello-world',
    'docker pull postgres:17-alpine',
  );
}

function nodeOf(graph: SceneGraph, label: string): SceneNode {
  const node = graph.nodes.find((each) => each.label === label);
  if (node === undefined) {
    throw new Error(`${label} is not in the scene.`);
  }
  return node;
}

function placeOf({ x, y }: Box): { x: number; y: number } {
  return { x, y };
}

function doTouch(first: Box, second: Box): boolean {
  return (
    first.x < second.x + second.width &&
    second.x < first.x + first.width &&
    first.y < second.y + second.height &&
    second.y < first.y + first.height
  );
}

/** Every text of a scene with the box it fills. */
function listTexts(graph: SceneGraph): (Box & { text: string })[] {
  const markers = graph.markers.map((marker) => ({ ...marker, text: marker.label }));
  const ownTexts = {
    overview: [HOST_LABEL],
    network: [COMPUTER_LABEL, { ...PACKET_CAPTION_BOX, text: 'the words of a packet' }],
    build: [],
    layers: [],
    kernel: [OWN_PROCESSES_LABEL],
  };
  return [...graph.nodes.flatMap(listNodeTexts), ...markers, ...ownTexts[graph.sceneId]];
}

function findOverlaps(boxes: readonly (Box & { text: string })[]): string[] {
  return boxes.flatMap((first, index) =>
    boxes
      .slice(index + 1)
      .filter((second) => doTouch(first, second))
      .map((second) => `"${first.text}" touches "${second.text}"`),
  );
}

describe.each(BUILT_SCENES)('the %s scene', async (sceneId) => {
  const scene = await loadScene(sceneId);

  it('gives the same picture for the same machine', () => {
    const machine = machineAfter('docker run -d -p 8080:80 nginx');
    const copy = JSON.parse(JSON.stringify(machine)) as Machine;

    expect(buildScene(copy, scene)).toEqual(buildScene(machine, scene));
  });

  it.each([
    ['an empty machine', () => machineAfter()],
    ['one container', () => machineAfter('docker run -d -p 8080:80 nginx')],
    ['too many containers with long names', crowdedMachine],
    ['too many images', crowdedImages],
  ])('never lets two texts touch: %s', (_name, makeMachine) => {
    const graph = buildScene(makeMachine(), scene);

    expect(findOverlaps(listTexts(graph))).toEqual([]);
  });

  it('draws every moment of a build, and a container of what it made', () => {
    const player = new LinePlayer();
    const lines = [
      'docker run -d --name old -p 8080:80 nginx',
      "echo 'FROM alpine AS one' > Dockerfile; echo 'RUN echo hi > /hi' >> Dockerfile",
      "echo 'FROM nginx' >> Dockerfile; echo 'COPY --from=one /hi /hi' >> Dockerfile",
      'docker build -t app .',
      'docker build -t app --no-cache .',
      'docker run -d --name new -p 8081:80 app',
      'docker commit new copy',
      'docker builder prune -af',
    ];
    for (const line of lines) {
      const { plan, snapshots } = player.play(line);
      expect(plan.exitCode).toBe(0);
      for (const [index, machine] of snapshots.entries()) {
        const incoming = findIncomingImage(plan.steps, index);
        const build = findBuildProgress(plan.steps, index);
        const graph = buildScene(machine, scene, { ...NO_FOCUS, incoming, build });
        expect(findOverlaps(listTexts(graph))).toEqual([]);
      }
    }
  });

  it('keeps every text inside its object and every object inside the picture', () => {
    const graph = buildScene(crowdedMachine(), scene);
    for (const node of graph.nodes) {
      expect(node.x).toBeGreaterThanOrEqual(0);
      expect(node.y).toBeGreaterThanOrEqual(0);
      expect(node.x + node.width).toBeLessThanOrEqual(graph.width);
      expect(node.y + node.height).toBeLessThanOrEqual(graph.height);
      for (const text of listNodeTexts(node)) {
        expect(text.x).toBeGreaterThanOrEqual(node.x);
        expect(text.x + text.width).toBeLessThanOrEqual(node.x + node.width + 0.1);
        expect(text.y).toBeGreaterThanOrEqual(node.y);
        expect(text.y + text.height).toBeLessThanOrEqual(node.y + node.height);
      }
    }
    for (const marker of graph.markers) {
      expect(measureText(marker.label)).toBeLessThanOrEqual(marker.width);
      expect(marker.height).toBeGreaterThanOrEqual(TEXT_SIZE);
    }
  });

  it('gives every object, line and mark its own ID', () => {
    const { nodes, edges, markers } = buildScene(crowdedMachine(), scene);
    const ids = [...nodes, ...edges, ...markers].map(({ id }) => id);

    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('the overview', () => {
  it('shows what docker ps shows', () => {
    const machine = machineAfter('docker run -d --name web -p 8080:80 nginx');
    const graph = buildScene(machine, OVERVIEW_SCENE);

    expect(nodeOf(graph, 'web')).toMatchObject({
      kind: 'container',
      status: 'running',
      tone: 'active',
      detail: 'port 8080:80',
    });
    expect(nodeOf(graph, 'nginx')).toMatchObject({ kind: 'image', detail: 'latest' });
    expect(graph.summary).toBe('1 container running, 1 image');
  });

  it('draws an image with one plate for each layer that holds files', () => {
    const machine = machineAfter('docker pull nginx');
    expect(nodeOf(buildScene(machine, OVERVIEW_SCENE), 'nginx').layerCount).toBe(7);
  });

  it('shows the end of a container in words and color, and closes its port', () => {
    const player = new LinePlayer();
    player.play('docker run -d --name web -p 8080:80 nginx');
    player.play('docker run --name broken alpine sh -c "exit 3"');
    player.play('docker stop web');
    const graph = buildScene(player.machine, OVERVIEW_SCENE);

    expect(nodeOf(graph, 'web')).toMatchObject({
      status: 'exited (0)',
      tone: 'idle',
      detail: 'nginx',
    });
    expect(nodeOf(graph, 'broken')).toMatchObject({ status: 'exited (3)', tone: 'error' });
    expect(graph.edges.filter(({ id }) => id.startsWith('port:'))).toEqual([]);
  });

  it('plugs a container into its network and shows its open port', () => {
    const machine = machineAfter('docker run -d --name web -p 8080:80 nginx');
    const { id } = findContainer(machine, 'web');
    const labels = buildScene(machine, OVERVIEW_SCENE)
      .edges.filter((edge) => edge.id.includes(id))
      .map((edge) => edge.label);

    expect(labels).toEqual(['172.17.0.2', '8080:80']);
  });

  it('shows whole port numbers when a container has more than one', () => {
    const machine = machineAfter('docker run -d --name web -p 5000:80 -p 5001:80 nginx');
    const texts = listNodeTexts(nodeOf(buildScene(machine, OVERVIEW_SCENE), 'web'));

    expect(texts.at(-1)?.text).toBe('5000:80 +1');
  });

  it('keeps every container where it is when others go and come', () => {
    const player = new LinePlayer();
    for (const name of ['one', 'two', 'three']) {
      player.play(`docker run -d --name ${name} nginx`);
    }
    const slots = updateSlots(NO_SLOTS, player.machine);
    const before = buildScene(player.machine, OVERVIEW_SCENE, { ...NO_FOCUS, slots });
    player.play('docker rm -f one');
    const slotsAfter = updateSlots(slots, player.machine);
    const after = buildScene(player.machine, OVERVIEW_SCENE, { ...NO_FOCUS, slots: slotsAfter });

    expect(placeOf(nodeOf(after, 'two'))).toEqual(placeOf(nodeOf(before, 'two')));
    expect(placeOf(nodeOf(after, 'three'))).toEqual(placeOf(nodeOf(before, 'three')));

    player.play('docker run -d --name four nginx');
    const withFour = buildScene(player.machine, OVERVIEW_SCENE, {
      ...NO_FOCUS,
      slots: updateSlots(slotsAfter, player.machine),
    });
    expect(placeOf(nodeOf(withFour, 'four'))).toEqual(placeOf(nodeOf(before, 'one')));
  });

  it('draws twelve containers and collapses the rest', () => {
    expect(buildScene(machineWithContainers(12), OVERVIEW_SCENE).markers).toEqual([]);

    const graph = buildScene(machineWithContainers(16), OVERVIEW_SCENE);
    expect(graph.nodes.filter(({ kind }) => kind === 'container')).toHaveLength(12);
    const [marker] = graph.markers;
    expect(marker?.label).toBe('+4 more');
    expect(marker?.hiddenNodes.map(({ label }) => label)).toEqual([
      'web-13',
      'web-14',
      'web-15',
      'web-16',
    ]);
  });

  it('lays the layers that came so far where the image will be', () => {
    const { plan, snapshots } = new LinePlayer().play('docker pull nginx');
    const stored = plan.steps.findIndex(({ title }) => title === 'Store the image');
    const incoming = findIncomingImage(plan.steps, stored);
    const machine = snapshots[stored] ?? machineAfter();
    const layers = buildScene(machine, OVERVIEW_SCENE, { ...NO_FOCUS, incoming }).nodes.filter(
      ({ kind }) => kind === 'layer',
    );
    const image = nodeOf(buildScene(machineAfter('docker pull nginx'), OVERVIEW_SCENE), 'nginx');

    expect(layers).toHaveLength(7);
    expect(layers.every(({ status }) => status === 'unpacked')).toBe(true);
    for (const layer of layers) {
      expect(layer.x).toBe(image.x);
      expect(layer.y).toBeGreaterThanOrEqual(image.y);
      expect(layer.y + layer.height).toBeLessThanOrEqual(image.y + image.height);
    }
  });
});

describe('the layers scene', () => {
  it('draws the shared layers once and gives each container a thin one of its own', () => {
    const machine = machineAfter(
      'docker run -d --name one nginx',
      'docker run -d --name two nginx',
    );
    const graph = buildScene(machine, LAYERS_SCENE);
    const layers = graph.nodes.filter(({ kind }) => kind === 'layer');

    expect(layers.filter(({ label }) => label === 'writable layer')).toHaveLength(2);
    expect(layers).toHaveLength(9);
    expect(graph.summary).toBe('Image nginx:latest: 7 layers, used by 2 containers');
  });

  it('makes the writable layer high enough to press in a small picture', () => {
    const graph = buildScene(machineAfter('docker run -d --name web nginx'), LAYERS_SCENE);

    // The picture has about half its size beside the text, and a target needs 24 px.
    expect(nodeOf(graph, 'writable layer').height).toBeGreaterThanOrEqual(48);
  });

  it('names the writable layer in full and counts the changes of its container', () => {
    const graph = buildScene(machineAfter('docker run -d --name web nginx'), LAYERS_SCENE);
    const layer = nodeOf(graph, 'writable layer');

    expect(listNodeTexts(layer).map(({ text }) => text)).toEqual(['writable layer']);
    expect(nodeOf(graph, 'web').detail).toBe('14 changes');
  });

  it('counts one new file as one change, as docker diff does', () => {
    const machine = machineAfter('docker run --name sheet alpine touch /note.txt');

    expect(nodeOf(buildScene(machine, LAYERS_SCENE), 'sheet').detail).toBe('1 change');
  });

  it('shows the size of each layer', () => {
    const graph = buildScene(machineAfter('docker pull alpine'), LAYERS_SCENE);
    const [layer] = graph.nodes.filter(({ kind }) => kind === 'layer');

    expect(layer?.detail).toMatch(/^[\d.]+MB$/);
  });

  it('shows the chosen image, or else the newest', () => {
    const machine = machineAfter('docker pull alpine', 'docker pull redis');
    const [alpine] = Object.values(machine.images);

    expect(buildScene(machine, LAYERS_SCENE).summary).toMatch(/^Image redis:latest/);
    expect(
      buildScene(machine, LAYERS_SCENE, { ...NO_FOCUS, imageId: alpine?.id ?? null }).summary,
    ).toMatch(/^Image alpine:latest/);
  });

  it('collapses the layers and containers that have no room', () => {
    const machine = machineWithContainers(6);
    const [marker] = buildScene(machine, LAYERS_SCENE).markers;

    expect(marker?.label).toBe('+3 more');
  });

  it('marks a layer that two images share, and leads to the other image', () => {
    const machine = machineAfter('docker pull alpine:3.24', 'docker pull nginx:alpine');
    const graph = buildScene(machine, LAYERS_SCENE);
    const plates = graph.nodes.filter(({ kind }) => kind === 'layer');
    const [lowest, ...above] = plates;
    const other = nodeOf(graph, 'alpine');

    expect(lowest?.detail).toBe('shared, 9.09MB');
    expect(above.filter(({ detail }) => detail?.includes('shared'))).toEqual([]);
    expect(other).toMatchObject({ kind: 'image', detail: '3.24', layerCount: 1 });
    expect(graph.edges).toMatchObject([
      { kind: 'shares-layer', fromNodeId: lowest?.id, toNodeId: other.id },
    ]);
    expect(graph.summary).toBe(
      'Image nginx:alpine: 8 layers, used by 0 containers, shares layers with alpine:3.24',
    );
  });

  it('draws the layers of a base once for the image built on it', () => {
    const graph = buildScene(
      machineAfter(
        'docker pull alpine',
        "echo 'FROM alpine' > Dockerfile; echo 'RUN echo hi > /hi' >> Dockerfile",
        'docker build -t app .',
      ),
      LAYERS_SCENE,
    );

    expect(
      graph.nodes
        .filter(({ kind }) => kind === 'layer')
        .map(({ label, detail }) => [label.slice(0, 20), detail]),
    ).toEqual([
      ['ADD alpine-minirootfs', 'shared, 9.12MB'].map((text) => text.slice(0, 20)),
      ['RUN /bin/sh -c echo ', '8.19kB'],
    ]);
  });

  it('draws no line between images that only have similar names', () => {
    const machine = machineAfter('docker pull alpine', 'docker pull nginx:alpine');
    const graph = buildScene(machine, LAYERS_SCENE);

    expect(nodeOf(graph, 'alpine').kind).toBe('image');
    expect(graph.edges).toEqual([]);
    expect(graph.nodes.filter(({ detail }) => detail?.includes('shared'))).toEqual([]);
  });

  it('shows every name of an image, and says when it has none', () => {
    const player = new LinePlayer();
    player.play('docker pull alpine');
    player.play('docker tag alpine base:stable');
    const graph = buildScene(player.machine, LAYERS_SCENE);
    const frame = nodeOf(graph, 'alpine:latest, base:stable');
    expect(listNodeTexts(frame)[0]?.text).toBe('alpine:latest, base:stable');
    expect(graph.nodes.filter(({ kind }) => kind === 'image')).toHaveLength(1);

    player.play('docker rmi alpine');
    player.play('docker pull busybox');
    player.play('docker tag busybox base:stable');
    expect(nodeOf(buildScene(player.machine, LAYERS_SCENE), '<untagged>')).toMatchObject({
      kind: 'image',
      detail: 'no tag',
    });
  });

  it('collapses the other images that have no room', () => {
    const graph = buildScene(crowdedImages(), LAYERS_SCENE);
    const marker = graph.markers.find(({ id }) => id === 'more:images');

    expect(graph.nodes.filter(({ kind }) => kind === 'image')).toHaveLength(5);
    expect(marker?.hiddenNodes.map(({ label }) => label)).toEqual(['hello-world:latest']);
  });

  it('shows during a pull which layer was here already, each at its final height', () => {
    const player = new LinePlayer();
    player.play('docker pull alpine:3.24');
    const { plan, snapshots } = player.play('docker pull nginx:alpine');
    const first = plan.steps.findIndex(({ title }) => title === 'Download layers') + 1;
    const incoming = findIncomingImage(plan.steps, first);
    const before = snapshots[first] ?? machineAfter();
    const graph = buildScene(before, LAYERS_SCENE, { ...NO_FOCUS, incoming });
    const after = buildScene(player.machine, LAYERS_SCENE);
    const plates = graph.nodes.filter(({ kind }) => kind === 'layer');

    expect(plates.filter(({ detail }) => detail === 'already here')).toHaveLength(1);
    expect(plates).toHaveLength(4);
    expect(findOverlaps(listTexts(graph))).toEqual([]);
    for (const plate of plates) {
      const { x, y, width, height } = plate;
      expect(after.nodes.find(({ id }) => id === plate.id)).toMatchObject({ x, y, width, height });
    }
    expect(graph.edges).toMatchObject([{ kind: 'shares-layer' }]);
    expect(graph.summary).toContain('3 layers of 8 downloaded, 1 already here');
  });
});

describe('findIncomingImage', () => {
  it('knows at every step of a pull what came and what will come', () => {
    const { plan } = new LinePlayer().play('docker pull nginx');
    const counts = plan.steps.map((_, index) => {
      const incoming = findIncomingImage(plan.steps, index + 1);
      return incoming === null
        ? null
        : `${String(incoming.layers.length)}/${String(incoming.totalLayers)}`;
    });

    expect(counts.filter((count) => count !== null).slice(0, 3)).toEqual(['3/7', '6/7', '7/7']);
    expect(counts.at(-1)).toBeNull();
  });

  it('knows the place of a layer in the stack, whenever it comes', () => {
    const { plan, snapshots } = new LinePlayer().play('docker pull nginx');
    const image = Object.values(snapshots.at(-1)?.images ?? {})[0];
    const digests = image?.layers.filter((layer) => !layer.isMetadataOnly) ?? [];
    const first = plan.steps.findIndex(({ title }) => title === 'Download layers') + 1;
    const layers = findIncomingImage(plan.steps, first)?.layers ?? [];

    expect(layers.map(({ row }) => digests[row]?.digest)).toEqual(
      layers.map(({ digest }) => digest),
    );
  });

  it('shows the base image that a build downloads, without the layers the build makes', () => {
    const player = new LinePlayer();
    player.play("echo 'FROM alpine' > Dockerfile; echo 'RUN echo hi > /hi' >> Dockerfile");
    const { plan, snapshots } = player.play('docker build -t app .');
    const counts = plan.steps.map((_, index) => findIncomingImage(plan.steps, index + 1));

    expect(counts.find((incoming) => incoming !== null)).toMatchObject({ totalLayers: 1 });
    expect(counts.at(-1)).toBeNull();
    const image = Object.values(snapshots.at(-1)?.images ?? {})[0];
    expect(image?.layers.filter(({ isMetadataOnly }) => !isMetadataOnly)).toHaveLength(2);
  });

  it('counts no layer twice when one line pulls two images', () => {
    const { plan } = new LinePlayer().play('docker pull alpine && docker pull redis');
    expect(findIncomingImage(plan.steps, plan.steps.length)).toBeNull();
  });
});
