import { findBaseImage, findCatalogueImageById } from '../catalogue/catalogue';
import { packageChanges } from '../catalogue/packages/packages';
import { parentDirectory, ROOT_DIRECTORY } from '../files/paths';
import type { Container, FileEntry, Image, Machine } from '../types/machine';
import { digestsHeldByCache, isHeldByCache } from './build-cache';
import { describeImagePath } from './image-paths';

/*
 * How much disk Docker counts for images and containers, for "docker system df" and the
 * prune commands. The rules were worked out from real numbers in
 * docs/real-output/12-disk-usage.md:
 *
 * - A container's size is what its writable layer takes on the disk, in 4 KiB blocks:
 *   one for the layer's root, one for each folder, enough for each file's bytes. A
 *   deleted file leaves a marker that takes none. A folder that came from the image and
 *   holds an entry that also came from it takes one block more, for the notes overlayfs
 *   keeps about where both came from.
 * - An image's size is its layers, each counted twice (the downloaded archive and the
 *   unpacked files), plus its own configuration, manifests and attestations.
 * - A layer counts as shared when another image uses it too. The archive is shared when
 *   another image has the same archive anywhere; the unpacked files only when another
 *   image has the very same layers below it.
 * - Removing an image frees what no remaining image uses, plus the image index, which
 *   the image's size leaves out. The total of all images includes the indexes. What the build
 *   cache keeps of a base image is not freed.
 */

export const BLOCK_BYTES = 4096;
/** The image index of every recorded build: one image and its attestation. */
export const BUILT_INDEX_BYTES = 856;
/** A symbolic link this short is kept in the inode itself, so it takes no block. */
const SHORT_LINK_LENGTH = 60;

/**
 * The writable layer's size in bytes, or null when it is not known: where a path came from,
 * or how large the files of an installed package are.
 */
export function containerSizeBytes(container: Container): number | null {
  if (packageChanges(container).size > 0) {
    return null;
  }
  const image = findBaseImage(container);
  const paths = pathsOfWritableLayer(container);
  let total = BLOCK_BYTES;
  for (const path of paths) {
    const entry = container.writableLayer[path];
    const size = entrySizeBytes(entry);
    if (entry?.kind === 'deleted') {
      continue;
    }
    total += size;
    if (entry !== undefined && entry.kind !== 'directory') {
      continue;
    }
    const isCopiedUp = describeImagePath(image, container, path);
    if (isCopiedUp === 'unknown') {
      return null;
    }
    const children = paths.filter((other) => parentDirectory(other) === path);
    const copiedChild = holdsCopiedEntry(image, container, children);
    if (copiedChild === null) {
      return null;
    }
    if (isCopiedUp === 'has' && copiedChild) {
      total += BLOCK_BYTES;
    }
  }
  return total;
}

/** Every path in the writable layer with the folders above it, without "/" itself. */
function pathsOfWritableLayer(container: Container): string[] {
  const paths = new Set<string>();
  for (const path of Object.keys(container.writableLayer)) {
    let current = path;
    while (current !== ROOT_DIRECTORY && !paths.has(current)) {
      paths.add(current);
      current = parentDirectory(current);
    }
  }
  return [...paths];
}

/** A folder that only holds a change is not in the layer itself; it is a plain folder. */
function entrySizeBytes(entry: FileEntry | undefined): number {
  if (entry === undefined || entry.kind === 'directory') {
    return BLOCK_BYTES;
  }
  if (entry.kind === 'deleted') {
    return 0;
  }
  if (entry.kind === 'symlink') {
    return entry.target.length < SHORT_LINK_LENGTH ? 0 : BLOCK_BYTES;
  }
  return Math.ceil(entry.sizeBytes / BLOCK_BYTES) * BLOCK_BYTES;
}

/** True when one of the entries came from the image; null when that is not known. */
function holdsCopiedEntry(
  image: ReturnType<typeof findCatalogueImageById>,
  container: Container,
  children: readonly string[],
): boolean | null {
  for (const child of children) {
    if (container.writableLayer[child]?.kind === 'deleted') {
      continue;
    }
    const knowledge = describeImagePath(image, container, child);
    if (knowledge === 'unknown') {
      return null;
    }
    if (knowledge === 'has') {
      return true;
    }
  }
  return false;
}

export interface ImageSpace {
  sizeBytes: number;
  sharedBytes: number;
}

/** Each image's size and the part other images share, or null for an unknown image. */
export function measureImages(machine: Machine): Map<string, ImageSpace> | null {
  const images = Object.values(machine.images);
  const spaces = new Map<string, ImageSpace>();
  for (const image of images) {
    if (image.built === null && findCatalogueImageById(image.id) === null) {
      return null;
    }
    const others = images.filter((other) => other.id !== image.id);
    spaces.set(image.id, {
      sizeBytes: image.diskUsageBytes,
      sharedBytes: sharedBytes(image, others),
    });
  }
  return spaces;
}

/**
 * What all images take together, each shared layer counted once. Unlike the size of one
 * image, the total includes each image index.
 */
export function totalImageBytes(machine: Machine): number {
  const images = Object.values(machine.images);
  const ownBytes = images.reduce(
    (total, image) => total + ownMetadataBytes(image) + indexBytes(image),
    0,
  );
  return ownBytes + layerBytesUsedBy(images);
}

function indexBytes(image: Image): number {
  return image.built === null
    ? (findCatalogueImageById(image.id)?.inspect.descriptorSizeBytes ?? 0)
    : BUILT_INDEX_BYTES;
}

/** The bytes removing these images frees, or null when one of them is not known. */
export function bytesFreedByRemoving(machine: Machine, imageIds: readonly string[]): number | null {
  const removed = new Set(imageIds);
  const images = Object.values(machine.images);
  const remaining = images.filter((image) => !removed.has(image.id));
  const leaving = images.filter((image) => removed.has(image.id));
  const held = digestsHeldByCache(machine);
  let total = layerBytesUsedBy(images, held) - layerBytesUsedBy(remaining, held);
  for (const image of leaving) {
    if (image.built === null && findCatalogueImageById(image.id) === null) {
      return null;
    }
    total += isHeldByCache(image, held) ? 0 : ownMetadataBytes(image) + indexBytes(image);
  }
  return total;
}

function sharedBytes(image: Image, others: readonly Image[]): number {
  const otherArchives = new Set(
    others.flatMap((other) => filledLayers(other).map((layer) => layer.digest)),
  );
  const otherChains = new Set(others.flatMap((other) => chainsOf(other)));
  const chains = chainsOf(image);
  let total = 0;
  filledLayers(image).forEach((layer, index) => {
    if (otherArchives.has(layer.digest)) {
      total += layer.downloadSizeBytes;
    }
    if (otherChains.has(chains[index] ?? '')) {
      total += layer.sizeBytes;
    }
  });
  return total;
}

/** Archives counted once by digest, unpacked layers once by the layers below them. */
function layerBytesUsedBy(
  images: readonly Image[],
  leftOutDigests: ReadonlySet<string> = new Set(),
): number {
  const archives = new Map<string, number>();
  const unpacked = new Map<string, number>();
  for (const image of images) {
    const chains = chainsOf(image);
    filledLayers(image).forEach((layer, index) => {
      if (leftOutDigests.has(layer.digest)) {
        return;
      }
      archives.set(layer.digest, layer.downloadSizeBytes);
      unpacked.set(chains[index] ?? '', layer.sizeBytes);
    });
  }
  const sum = (values: Iterable<number>) => [...values].reduce((total, value) => total + value, 0);
  return sum(archives.values()) + sum(unpacked.values());
}

/** The configuration, manifests and attestations: the size without the layers. */
function ownMetadataBytes(image: Image): number {
  const layerBytes = filledLayers(image).reduce(
    (total, layer) => total + layer.sizeBytes + layer.downloadSizeBytes,
    0,
  );
  return image.diskUsageBytes - layerBytes;
}

/** The layers that hold files; ENV, CMD and the like only change settings. */
function filledLayers(image: Image): Image['layers'] {
  return image.layers.filter((layer) => !layer.isMetadataOnly);
}

/** For each filled layer, the digests of it and every layer below it. */
function chainsOf(image: Image): string[] {
  const chains: string[] = [];
  let chain = '';
  for (const layer of filledLayers(image)) {
    chain = `${chain}/${layer.digest}`;
    chains.push(chain);
  }
  return chains;
}
