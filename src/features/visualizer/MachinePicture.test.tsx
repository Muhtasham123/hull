import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MachinePicture } from './MachinePicture';
import { ObjectList } from './ObjectList';
import { buildScene } from './scenes/build-scene';
import { KERNEL_SCENE } from './scenes/kernel-scene';
import { LAYERS_SCENE } from './scenes/layers-scene';
import { OVERVIEW_SCENE } from './scenes/overview-scene';
import { blankNode } from './scenes/scene-parts';
import { addVolumes, machineWithContainers } from './testing/make-machines';
import { machineAfter } from './testing/play-lines';
import type { NodeKind, SceneGraph } from './visualizer-types';

const ALL_KINDS: readonly NodeKind[] = [
  'client',
  'daemon',
  'image',
  'layer',
  'container',
  'memory',
  'network',
  'volume',
  'host-folder',
  'registry',
  'internet',
  'cluster-node',
];

function pictureOf(graph: SceneGraph) {
  render(<MachinePicture graph={graph} motions={[]} />);
  return screen.getByRole('img');
}

describe('MachinePicture', () => {
  it('says what it shows', () => {
    const machine = machineAfter('docker run -d --name web -p 8080:80 nginx');
    expect(pictureOf(buildScene(machine, OVERVIEW_SCENE))).toHaveAccessibleName(
      '1 container running, 1 image',
    );
  });

  it('writes the name, the status and the port of a container', () => {
    const machine = machineAfter('docker run -d --name web -p 8080:80 nginx');
    const picture = pictureOf(buildScene(machine, OVERVIEW_SCENE));

    for (const text of ['web', 'running', 'port 8080:80', 'nginx', 'bridge', 'Docker Hub']) {
      expect(picture).toHaveTextContent(text);
    }
  });

  it.each(ALL_KINDS)('draws a %s with an outline and its name', (kind) => {
    const node = { ...blankNode('one', kind, 'thing'), x: 10, y: 10, width: 240, height: 90 };
    const graph = { ...buildScene(machineAfter(), LAYERS_SCENE), nodes: [node] };
    const picture = pictureOf(graph);

    expect(picture.querySelector('[data-node="one"] > path')).toHaveAttribute('d');
    expect(picture).toHaveTextContent('thing');
  });

  it('draws an image with one plate for each layer', () => {
    const picture = pictureOf(buildScene(machineAfter('docker pull nginx'), OVERVIEW_SCENE));
    expect(picture.querySelectorAll('[data-node^="image:"] rect')).toHaveLength(7);
  });
});

describe('the memory bar in the picture', () => {
  it('is filled as far as the memory is used', () => {
    const bar = {
      ...blankNode('bar', 'memory', 'memory'),
      detail: '16MiB / 64MiB',
      fullShare: 0.25,
      x: 10,
      y: 10,
      width: 240,
      height: 48,
    };
    const graph = { ...buildScene(machineAfter(), LAYERS_SCENE), nodes: [bar] };
    const picture = pictureOf(graph);

    expect(picture.querySelector('[data-node="bar"] rect')).toHaveAttribute('width', '60');
    expect(picture).toHaveTextContent('16MiB / 64MiB');
  });
});

describe('ObjectList', () => {
  it('repeats every object of the picture in words', () => {
    const machine = addVolumes(machineWithContainers(14), 'data');
    const graph = buildScene(machine, OVERVIEW_SCENE);
    render(<ObjectList graph={graph} selectedId={null} onSelect={vi.fn()} />);
    const list = screen.getByRole('list', { name: 'Objects in the picture' });

    expect(within(list).getAllByRole('listitem')).toHaveLength(
      graph.nodes.length + graph.markers.length,
    );
    expect(
      within(list).getByRole('button', { name: 'container first, running, port 8080:80' }),
    ).toBeInTheDocument();
    expect(within(list).getByRole('button', { name: 'volume data' })).toBeInTheDocument();
    expect(
      within(list).getByRole('button', { name: '+2 more: web-13, web-14' }),
    ).toBeInTheDocument();
  });

  it('says which container a memory bar belongs to', () => {
    const machine = machineAfter(
      'docker run -d --name small --memory 64m nginx',
      'docker run -d --name large --memory 128m nginx',
    );
    render(
      <ObjectList graph={buildScene(machine, KERNEL_SCENE)} selectedId={null} onSelect={vi.fn()} />,
    );

    expect(
      screen.getByRole('button', { name: /^bar for memory of small, .+ \/ 64MiB$/ }),
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: /^bar for memory of large, .+ \/ 128MiB$/ }),
    ).toBeVisible();
  });

  it('selects with the keyboard', async () => {
    const user = userEvent.setup();
    const handleSelect = vi.fn();
    const graph = buildScene(machineAfter(), OVERVIEW_SCENE);
    render(<ObjectList graph={graph} selectedId="client" onSelect={handleSelect} />);

    expect(screen.getByRole('button', { pressed: true })).toHaveAccessibleName(
      'command line Client',
    );
    await user.tab();
    await user.tab();
    await user.keyboard('{Enter}');
    expect(handleSelect).toHaveBeenCalledExactlyOnceWith('daemon');
  });
});
