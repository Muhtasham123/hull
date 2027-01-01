import type { NodeKind, SceneNode } from '../visualizer-types';

/** All scenes use this drawing area, which scales to the panel. */
export const SCENE_WIDTH = 1200;
export const SCENE_HEIGHT = 720;

/** A node without a place and without anything to say. The scene fills in the rest. */
export function blankNode(id: string, kind: NodeKind, label: string): SceneNode {
  return {
    id,
    kind,
    label,
    detail: null,
    status: null,
    tone: null,
    layerCount: null,
    fullShare: null,
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    parentId: null,
    ownerName: null,
  };
}
