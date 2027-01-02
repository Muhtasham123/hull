import type { CatalogueImage } from '../catalogue/catalogue-image';
import { isSameOrInside, parentDirectory } from '../files/paths';
import type { Container } from '../types/machine';

/*
 * Whether a path of a container's writable layer was already in its image. "docker diff"
 * shows such a path as C instead of A, and "docker system df" counts it as copied up.
 */

export type ImageKnowledge = 'has' | 'lacks' | 'unknown';

/**
 * "unknown" when the catalogue did not record the folder that would hold the path, so
 * the simulator cannot tell.
 */
export function describeImagePath(
  image: CatalogueImage | null,
  container: Container,
  path: string,
): ImageKnowledge {
  const files = { ...image?.files, ...container.built?.files };
  const hasPathOrBelow = Object.keys(files).some((imagePath) => isSameOrInside(imagePath, path));
  if (hasPathOrBelow) {
    return 'has';
  }
  const folder = parentDirectory(path);
  if (image?.listedDirectories.includes(folder) === true) {
    return 'lacks';
  }
  // A path inside a folder the container added cannot be in the image either.
  const folderEntry = container.writableLayer[folder];
  if (folderEntry !== undefined && folderEntry.kind !== 'deleted') {
    return describeImagePath(image, container, folder) === 'lacks' ? 'lacks' : 'unknown';
  }
  return 'unknown';
}
