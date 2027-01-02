import { findCatalogueImageById } from '../../../catalogue/catalogue';
import {
  cacheEntryBytes,
  digestsHeldByCache,
  isHeldByCache,
  listBuildCache,
  listUnsharedCache,
  sumCacheBytes,
} from '../../../behaviours/build-cache';
import { bytesFreedByRemoving, containerSizeBytes } from '../../../behaviours/disk-usage';
import { formatDecimalSize, TOTAL_SIZE_DIGITS } from '../../../format/size';
import { createLine } from '../../../plan/plan-builder';
import type { PlanBuilder } from '../../../plan/plan-builder';
import { isContainerUp, listContainers } from '../../../state/selectors';
import type { MachineEvent } from '../../../types/events';
import type { BuildCacheEntry, Container, Image, Machine } from '../../../types/machine';

/*
 * The steps "docker container prune", "docker image prune" and "docker system prune"
 * share. Texts from docs/real-output/12-disk-usage.md, 01, 07 and 08. Each list is
 * followed by an empty line, and the total comes last, with four digits.
 *
 * Real Docker removes images in a different order on each run; the simulator sorts them
 * by name, as docs/real-output/README.md, oddity 12, explains.
 */

const BUILT_IN_NETWORKS = new Set(['bridge', 'host', 'none']);

export type PruneOutcome =
  { kind: 'removed'; bytes: number } | { kind: 'unsupported'; what: string };

/** Every container that is not running. "docker ps -a" order: newest first. */
export function stoppedContainers(machine: Machine): Container[] {
  return listContainers(machine).filter((container) => !isContainerUp(container));
}

/** Removes the stopped containers in one step, or adds nothing when there are none. */
export function addContainerRemoval(builder: PlanBuilder): PruneOutcome {
  const containers = stoppedContainers(builder.machine);
  if (containers.length === 0) {
    return { kind: 'removed', bytes: 0 };
  }
  let bytes = 0;
  for (const container of containers) {
    const size = containerSizeBytes(container);
    if (size === null) {
      return {
        kind: 'unsupported',
        what: `pruning ${container.name}, whose files the simulator cannot measure`,
      };
    }
    bytes += size;
  }
  builder.addStep({
    title: 'Remove the stopped containers',
    narration:
      'Every container that is not running is removed, with its writable layer. Its image stays.',
    events: containers.map((container) => ({
      type: 'container.removed' as const,
      containerId: container.id,
    })),
    output: [
      createLine('Deleted Containers:'),
      ...containers.map((container) => createLine(container.id)),
      createLine(''),
    ],
  });
  return { kind: 'removed', bytes };
}

/**
 * Removes the images no container uses: only those without a name, or with "-a" all of
 * them. Adds nothing when there are none.
 */
export function addImageRemoval(builder: PlanBuilder, isAll: boolean): PruneOutcome {
  const machine = builder.machine;
  const images = unusedImages(machine, isAll);
  if (images.length === 0) {
    return { kind: 'removed', bytes: 0 };
  }
  const bytes = bytesFreedByRemoving(
    machine,
    images.map((image) => image.id),
  );
  const lines = describeRemovedImages(machine, images);
  if (bytes === null || lines === null) {
    return { kind: 'unsupported', what: 'pruning an image the simulator cannot measure' };
  }
  builder.addStep({
    title: 'Remove the unused images',
    narration: isAll
      ? 'Every image that no container uses is removed. Layers another image still needs stay.'
      : 'Images without a name are removed. A newer image took their name, so nothing points to them.',
    events: images.flatMap((image) => [
      ...image.tags.map((tag) => ({ type: 'image.untagged' as const, imageId: image.id, tag })),
      { type: 'image.removed' as const, imageId: image.id },
    ]),
    output: [
      createLine('Deleted Images:'),
      ...lines.map((line) => createLine(line)),
      createLine(''),
    ],
  });
  return { kind: 'removed', bytes };
}

/** What is removed of the build cache: what no image uses, or with "-a" everything. */
export function planCacheRemoval(
  machine: Machine,
  isAll: boolean,
): { entries: BuildCacheEntry[]; events: MachineEvent[]; narration: string } {
  const entries = isAll ? listBuildCache(machine) : listUnsharedCache(machine);
  return {
    entries,
    events: [{ type: 'build-cache.removed', keys: entries.map(({ key }) => key) }],
    narration: isAll
      ? 'Everything that earlier builds kept is removed, so the next build runs every step again.'
      : 'Only what no image uses is removed from the build cache, such as the files that were sent for a build.',
  };
}

/** "docker system prune" lists only the IDs. Adds nothing when there is nothing to remove. */
export function addCacheRemoval(builder: PlanBuilder, isAll: boolean): PruneOutcome {
  const { entries, events, narration } = planCacheRemoval(builder.machine, isAll);
  if (entries.length === 0) {
    return { kind: 'removed', bytes: 0 };
  }
  builder.addStep({
    title: 'Remove the build cache',
    narration,
    events,
    output: [
      createLine('Deleted build cache objects:'),
      ...entries.map(({ id }) => createLine(id)),
      createLine(''),
    ],
  });
  return { kind: 'removed', bytes: sumCacheBytes(entries) };
}

/** Images without a container. */
function unusedImages(machine: Machine, isAll: boolean): Image[] {
  const usedIds = new Set(Object.values(machine.containers).map((container) => container.imageId));
  return Object.values(machine.images).filter(
    (image) => !usedIds.has(image.id) && (isAll || image.tags.length === 0),
  );
}

/**
 * "untagged:" for each name, and after the last name of an image its "deleted:" lines. Null
 * for an image nobody recorded. Two builds with the same result share their manifest, which
 * is deleted with the last of them.
 */
function describeRemovedImages(machine: Machine, images: readonly Image[]): string[] | null {
  const remaining = new Set(Object.values(machine.images));
  const held = digestsHeldByCache(machine);
  const lines: string[] = [];
  for (const { image, name, isLast } of listRemovedNames(images)) {
    lines.push(`untagged: ${name}`);
    if (!isLast || isHeldByCache(image, held)) {
      continue;
    }
    const digests = manifestDigestsOf(image);
    if (digests === null) {
      return null;
    }
    remaining.delete(image);
    const stillUsed = new Set([...remaining].flatMap((other) => manifestDigestsOf(other) ?? []));
    const deleted = [image.id, ...digests.filter((digest) => !stillUsed.has(digest))];
    lines.push(...deleted.map((digest) => `deleted: ${digest}`));
  }
  return lines;
}

function listRemovedNames(images: readonly Image[]) {
  const names = images.flatMap((image) => {
    const tags = image.tags.length === 0 ? [image.id] : [...image.tags].sort();
    return tags.map((name, index) => ({ image, name, isLast: index === tags.length - 1 }));
  });
  return names.sort((first, second) => (first.name < second.name ? -1 : 1));
}

/** The image of "docker commit" has one manifest, which is the image itself. */
function manifestDigestsOf({ id, built }: Image): readonly string[] | null {
  if (built === null) {
    return findCatalogueImageById(id)?.removedManifestDigests ?? null;
  }
  return built.commit === null ? [built.manifestDigest, built.attestationDigest] : [];
}

/** Networks a user made that no container is connected to. */
export function unusedNetworkNames(machine: Machine): string[] {
  const usedIds = new Set(
    Object.values(machine.containers).flatMap((container) =>
      container.endpoints.map((endpoint) => endpoint.networkId),
    ),
  );
  return Object.values(machine.networks)
    .filter((network) => !BUILT_IN_NETWORKS.has(network.name) && !usedIds.has(network.id))
    .map((network) => network.name);
}

/** One line of "docker builder prune". Its own table has a tab more in front of the first size. */
export function cacheRow(entry: BuildCacheEntry, lastAccessed: string, isFirst: boolean): string {
  const id = `${entry.id}${entry.kind === 'source' ? '*' : ''}`;
  const size = formatDecimalSize(cacheEntryBytes(entry), TOTAL_SIZE_DIGITS);
  return `${id.padEnd(40)}\ttrue ${isFirst ? '\t\t' : '\t'}${size.padEnd(10)}\t${lastAccessed}`;
}

export function totalLine(bytes: number): string {
  return `Total reclaimed space: ${formatDecimalSize(bytes, TOTAL_SIZE_DIGITS)}`;
}
