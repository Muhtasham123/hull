import { findCatalogueImage, findCatalogueImageById } from '../catalogue/catalogue';
import type { ImageInspectDetails } from '../catalogue/catalogue-image';
import type { ImageReference } from '../commands/docker/image-reference';
import { DOCKER_HUB, shortName, shortRepository } from '../commands/docker/image-reference';
import { isRealButNotSimulated } from '../commands/docker/image/missing-image';
import { lookUpImage } from '../state/selectors';
import type { Image, ImageLayer, Machine } from '../types/machine';
import { createBaseKey } from './cache-key';

/** Finds the images that a Dockerfile starts from or copies from. */

export type BaseLookup =
  | { kind: 'found'; image: Image }
  /** Docker Hub does not have it, in the real world either. */
  | { kind: 'missing' }
  | { kind: 'not-simulated' };

/** An image on the computer wins over the one in the registry, as in Docker. */
export function findImageFor(machine: Machine, reference: ImageReference): BaseLookup {
  const local = lookUpImage(machine, shortName(reference));
  if (local.kind === 'found') {
    return { kind: 'found', image: local.value };
  }
  if (reference.registry !== DOCKER_HUB) {
    return { kind: 'not-simulated' };
  }
  const entry = findCatalogueImage(shortRepository(reference), reference.tag);
  if (entry !== null) {
    return { kind: 'found', image: entry.image };
  }
  return isRealButNotSimulated(reference) ? { kind: 'not-simulated' } : { kind: 'missing' };
}

export function catalogueInspectOf(image: Image): ImageInspectDetails | null {
  return findCatalogueImageById(image.id)?.inspect ?? null;
}

export function filledLayersOf({ layers }: Pick<Image, 'layers'>): ImageLayer[] {
  return layers.filter((layer) => !layer.isMetadataOnly);
}

export interface BaseLayer {
  key: string;
  layer: ImageLayer;
}

/**
 * The layers of a base image with their keys in the build cache. Two images with the same
 * layers at the bottom share those entries.
 */
export function listBaseLayers(image: Image): BaseLayer[] {
  let chain = '';
  return filledLayersOf(image).map((layer) => {
    chain = `${chain}/${layer.digest}`;
    return { key: createBaseKey(chain), layer };
  });
}

/** True when an earlier build started from this image, so its layers are in the build cache. */
export function wasUsedByBuild(machine: Machine, image: Image): boolean {
  const layers = listBaseLayers(image);
  return layers.length > 0 && layers.every(({ key }) => machine.buildCache[key] !== undefined);
}
