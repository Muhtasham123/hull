import type { Box, SceneGraph, SceneNode } from './visualizer-types';

/** The part of the picture that shows, in the units of the scene. */
export interface VisiblePart {
  top: number;
  height: number;
}

/**
 * Where the visible part must start to show what is new, moved as little as possible.
 * Null when it can stay: nothing is new, all of it shows already, or it is too tall to fit.
 */
export function findScrollTop(
  before: SceneGraph,
  after: SceneGraph,
  visible: VisiblePart,
): number | null {
  const news = listNews(before, after);
  if (news.length === 0) {
    return null;
  }
  const top = Math.min(...news.map((box) => box.y));
  const bottom = Math.max(...news.map((box) => box.y + box.height));
  if (bottom - top > visible.height) {
    return null;
  }
  if (top < visible.top) {
    return top;
  }
  return bottom > visible.top + visible.height ? bottom - visible.height : null;
}

/** The objects that came or say something else. In another scene that is all of them. */
function listNews(before: SceneGraph, after: SceneGraph): Box[] {
  if (before.sceneId !== after.sceneId) {
    return [...after.nodes];
  }
  const known = new Map(before.nodes.map((node) => [node.id, node]));
  return after.nodes.filter((node) => !saysTheSame(known.get(node.id), node));
}

function saysTheSame(before: SceneNode | undefined, after: SceneNode): boolean {
  return (
    before !== undefined &&
    before.label === after.label &&
    before.detail === after.detail &&
    before.status === after.status
  );
}
