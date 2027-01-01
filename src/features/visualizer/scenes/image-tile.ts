import type { Image } from '@/engine';
import type { SceneNode } from '../visualizer-types';
import { imageNodeId } from './object-ids';
import { blankNode } from './scene-parts';

/** What "docker images -a" prints for an image that has lost its last name. */
export const NO_NAME = '<untagged>';

/** An image as a small box, still without a place. */
export function imageTile(image: Image): SceneNode {
  return {
    ...blankNode(imageNodeId(image.id), 'image', nameOfRepository(image)),
    detail: describeTags(image),
    layerCount: image.layers.filter((layer) => !layer.isMetadataOnly).length,
  };
}

/** The repository: "nginx" of "nginx:alpine". */
function nameOfRepository(image: Image): string {
  const [tag] = image.tags;
  return tag === undefined ? NO_NAME : tag.slice(0, tag.lastIndexOf(':'));
}

function describeTags(image: Image): string {
  const [tag, ...others] = image.tags;
  if (tag === undefined) {
    return 'no tag';
  }
  const rest = others.length === 0 ? '' : ` +${String(others.length)}`;
  return `${tag.slice(tag.lastIndexOf(':') + 1)}${rest}`;
}
