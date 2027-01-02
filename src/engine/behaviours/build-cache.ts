import type { BuildCacheEntry, Image, Machine } from '../types/machine';

/*
 * What "docker system df" and the prune commands say about the build cache. Recorded in
 * docs/real-output/26-built-images.md.
 */

/** In the order of "docker system df -v": what was used last comes last. */
export function listBuildCache(machine: Machine): BuildCacheEntry[] {
  return Object.values(machine.buildCache).sort(
    (first, second) =>
      first.lastUsedAtMs - second.lastUsedAtMs || first.createdAtMs - second.createdAtMs,
  );
}

/** An exported step is here twice: its files, and the compressed copy that the image uses. */
export function cacheEntryBytes({ kind, isExported, layer, sizeBytes }: BuildCacheEntry): number {
  const isHereTwice = kind === 'step' && isExported;
  return sizeBytes + (isHereTwice ? (layer?.downloadSizeBytes ?? 0) : 0);
}

/** The entries that no image uses. "docker builder prune" removes only these. */
export function listUnsharedCache(machine: Machine): BuildCacheEntry[] {
  const usedDigests = new Set(
    Object.values(machine.images).flatMap(({ layers }) => layers.map(({ digest }) => digest)),
  );
  return listBuildCache(machine).filter(
    ({ layer }) => layer === null || !usedDigests.has(layer.digest),
  );
}

export function sumCacheBytes(entries: readonly BuildCacheEntry[]): number {
  return entries.reduce((total, entry) => total + cacheEntryBytes(entry), 0);
}

/** The layers of base images that stay on the disk as long as the build cache holds them. */
export function digestsHeldByCache(machine: Machine): Set<string> {
  const bases = Object.values(machine.buildCache).filter(({ kind }) => kind === 'base');
  return new Set(bases.flatMap(({ layer }) => (layer === null ? [] : [layer.digest])));
}

/** True for a downloaded image that a build started from: removing it then frees nothing. */
export function isHeldByCache(image: Image, heldDigests: ReadonlySet<string>): boolean {
  const filled = image.layers.filter((layer) => !layer.isMetadataOnly);
  return (
    image.built === null &&
    filled.length > 0 &&
    filled.every(({ digest }) => heldDigests.has(digest))
  );
}
