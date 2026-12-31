import { findScrollTop } from './scroll-to-news';
import { blankNode, SCENE_HEIGHT, SCENE_WIDTH } from './scenes/scene-parts';
import type { SceneGraph, SceneId, SceneNode } from './visualizer-types';

function plate(id: string, y: number, detail = '1MB'): SceneNode {
  return { ...blankNode(id, 'layer', id), x: 0, y, width: 100, height: 50, detail };
}

function scene(nodes: SceneNode[], sceneId: SceneId = 'layers'): SceneGraph {
  return {
    sceneId,
    width: SCENE_WIDTH,
    height: SCENE_HEIGHT,
    nodes,
    edges: [],
    markers: [],
    summary: '',
  };
}

const TOP_PART = { top: 0, height: 400 };

describe('findScrollTop', () => {
  it('moves down as little as needed to show a new object', () => {
    expect(findScrollTop(scene([]), scene([plate('lowest', 600)]), TOP_PART)).toBe(250);
  });

  it('moves up to an object that says something new', () => {
    const before = scene([plate('box', 20)]);
    const after = scene([plate('box', 20, '2 changes')]);
    expect(findScrollTop(before, after, { top: 200, height: 400 })).toBe(20);
  });

  it('stays when the new object shows already', () => {
    expect(findScrollTop(scene([]), scene([plate('box', 100)]), TOP_PART)).toBeNull();
  });

  it('stays when nothing is new, so that it never fights with the student', () => {
    const same = scene([plate('lowest', 600)]);
    expect(findScrollTop(same, scene([plate('lowest', 600)]), TOP_PART)).toBeNull();
  });

  it('shows news that is too tall from its top, where a new container is', () => {
    const after = scene([plate('container', 6), plate('lowest', 600)]);
    expect(findScrollTop(scene([]), after, { top: 320, height: 400 })).toBe(6);
  });

  it('shows the objects of another scene when it opens', () => {
    const nodes = [plate('box', 500)];
    expect(findScrollTop(scene(nodes, 'overview'), scene(nodes), TOP_PART)).toBe(150);
  });
});
