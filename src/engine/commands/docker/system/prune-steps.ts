import { findCatalogueImageById } from '../../../catalogue/catalogue';
import { bytesFreedByRemoving, containerSizeBytes } from '../../../behaviours/disk-usage';
import { formatDecimalSize, TOTAL_SIZE_DIGITS } from '../../../format/size';
import { createLine } from '../../../plan/plan-builder';
import type { PlanBuilder } from '../../../plan/plan-builder';
import { isContainerUp, listContainers } from '../../../state/selectors';
import type { Container, Image, Machine } from '../../../types/machine';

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
  const lines: string[] = [];
  for (const image of images) {
    const imageLines = describeRemovedImage(image);
    if (imageLines === null) {
      return {
        kind: 'unsupported',
        what: `pruning the image ${image.tags.join(', ') || image.id}`,
      };
    }
    lines.push(...imageLines);
  }
  if (bytes === null) {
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

/** Images without a container, sorted by the name they print. */
function unusedImages(machine: Machine, isAll: boolean): Image[] {
  const usedIds = new Set(Object.values(machine.containers).map((container) => container.imageId));
  return Object.values(machine.images)
    .filter((image) => !usedIds.has(image.id) && (isAll || image.tags.length === 0))
    .sort((first, second) => (removalName(first) < removalName(second) ? -1 : 1));
}

function removalName(image: Image): string {
  return image.tags[0] ?? image.id;
}

/** "untagged:" then "deleted:" lines; null when they were not recorded for this image. */
function describeRemovedImage(image: Image): string[] | null {
  const entry = findCatalogueImageById(image.id);
  // An image with several names would print each of them, which was not recorded.
  if (entry === null || image.tags.length > 1) {
    return null;
  }
  const [manifest, attestation] = entry.removedManifestDigests;
  return [
    `untagged: ${removalName(image)}`,
    `deleted: ${image.id}`,
    `deleted: ${manifest}`,
    `deleted: ${attestation}`,
  ];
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

export function totalLine(bytes: number): string {
  return `Total reclaimed space: ${formatDecimalSize(bytes, TOTAL_SIZE_DIGITS)}`;
}
