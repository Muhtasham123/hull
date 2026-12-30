import { findCatalogueImage, hasCatalogueRepository } from '../../../catalogue/catalogue';
import type { CatalogueImage, PullBlob } from '../../../catalogue/catalogue-image';
import type { PlanBuilder } from '../../../plan/plan-builder';
import { lookUpImage } from '../../../state/selectors';
import type { MachineEvent } from '../../../types/events';
import type { Image, Machine } from '../../../types/machine';
import type { OutputLine } from '../../../types/plan';
import type { ImageReference } from '../image-reference';
import { DOCKER_HUB, fullName, shortName, shortRepository } from '../image-reference';

/*
 * The steps of a pull, shared by "docker pull" and by "docker run" when the image is
 * missing. The texts are copied from docs/real-output/07-images.md, and the progress
 * lines from the pull of busybox in docs/real-output/08-containers.md.
 */

export type PullResult =
  | { kind: 'pulled'; image: Image }
  /** The daemon's message, without "Error response from daemon: " in front. */
  | { kind: 'failed'; daemonMessage: string }
  | { kind: 'unsupported'; what: string };

/** Up to three layers download at the same time, as Docker does. */
const PARALLEL_DOWNLOADS = 3;

/*
 * An image with many layers does not take longer than one with a few: its steps share this
 * time, so that no command takes more than 8 seconds (08-simulator-spec.md, "Durations").
 */
const DOWNLOAD_MS = { oneStep: 800, altogether: 2400 };
const UNPACK_MS = { oneStep: 400, altogether: 1400 };

export function addPullSteps(
  builder: PlanBuilder,
  reference: ImageReference,
  stream: OutputLine['stream'],
): PullResult {
  if (reference.registry !== DOCKER_HUB) {
    return { kind: 'unsupported', what: `pulling from ${reference.registry}` };
  }
  builder.addStep({
    title: 'Ask the daemon',
    narration: 'The docker command asks the Docker daemon to download the image.',
    events: [{ type: 'trace.api-request', method: 'POST', path: createPath(reference) }],
    durationMs: 150,
  });
  const entry = findCatalogueImage(shortRepository(reference), reference.tag);
  if (entry === null) {
    return { kind: 'failed', daemonMessage: describeMissing(reference) };
  }
  builder.addStep({
    title: 'Read the manifest',
    narration: 'The daemon asks Docker Hub which layers make up this image.',
    events: [{ type: 'trace.registry-request', host: DOCKER_HUB, purpose: 'manifest' }],
    output: [line(`${reference.tag}: Pulling from ${reference.path}`, stream)],
    durationMs: 300,
  });
  const tag = shortName(reference);
  const isUpToDate = builder.machine.images[entry.image.id]?.tags.includes(tag) === true;
  if (!isUpToDate) {
    addLayerSteps(builder, entry, stream);
  }
  const status = isUpToDate
    ? `Status: Image is up to date for ${tag}`
    : `Status: Downloaded newer image for ${tag}`;
  builder.addStep({
    title: isUpToDate ? 'Already up to date' : 'Store the image',
    narration: isUpToDate
      ? 'The image on this computer is already the newest one, so nothing is downloaded.'
      : `The layers are stacked into the image ${tag}.`,
    events: isUpToDate ? [] : storeEvents(builder.machine, entry, tag),
    output: [line(`Digest: ${entry.image.id}`, stream), line(status, stream)],
    durationMs: 200,
  });
  const image = builder.machine.images[entry.image.id];
  if (image === undefined) {
    throw new Error(`The pull of ${tag} did not store the image.`);
  }
  return { kind: 'pulled', image };
}

function createPath(reference: ImageReference): string {
  const name = `${reference.registry}/${reference.path}`;
  return `/images/create?fromImage=${name}&tag=${reference.tag}`;
}

function describeMissing(reference: ImageReference): string {
  const repository = shortRepository(reference);
  if (hasCatalogueRepository(repository)) {
    const name = fullName(reference);
    return `failed to resolve reference "${name}": ${name}: not found`;
  }
  return `pull access denied for ${repository}, repository does not exist or may require 'docker login'`;
}

/**
 * True when the layer and every layer under it are already on the computer, as the
 * start of another image. Docker stores each layer on top of the ones below it, so
 * the same layer on a different base is unpacked again: redis's empty layer
 * 4f4fb700ef54 says "Pull complete" in both redis pulls in docs/real-output/07-images.md.
 * The download must also still be here; see hasDownloaded.
 */
function hasLayerChain(machine: Machine, entry: CatalogueImage, blob: PullBlob): boolean {
  const chain = fileLayerDigests(entry.image);
  const depth = chain.findIndex((digest) => digest.startsWith(`sha256:${blob.shortId}`));
  if (depth === -1) {
    return false;
  }
  const wanted = chain.slice(0, depth + 1);
  const images = Object.values(machine.images);
  const hasChain = images.some((image) => {
    const local = fileLayerDigests(image);
    return wanted.every((digest, index) => local[index] === digest);
  });
  return hasChain && images.some((image) => hasDownloaded(image, chain[depth] ?? ''));
}

/**
 * Docker keeps a layer's download only while an image that downloaded it is here. In
 * docs/real-output/07-images.md alpine's layer da0a1c98e295 says "Pull complete" again
 * after alpine is removed, although postgres:17-alpine, which reused it, is still there.
 */
function hasDownloaded(image: Image, digest: string): boolean {
  return fileLayerDigests(image).includes(digest) && !image.reusedLayerDigests.includes(digest);
}

function fileLayerDigests(image: Image): string[] {
  return image.layers.filter((layer) => !layer.isMetadataOnly).map((layer) => layer.digest);
}

function addLayerSteps(builder: PlanBuilder, entry: CatalogueImage, stream: OutputLine['stream']) {
  const layers = entry.pullBlobs.filter((blob) => blob.isLayer);
  const metadata = entry.pullBlobs.filter((blob) => !blob.isLayer);
  const missing = layers.filter((blob) => !hasLayerChain(builder.machine, entry, blob));
  builder.addStep({
    title: 'List the layers',
    narration:
      missing.length < layers.length
        ? 'Layers this computer already has are reused, not downloaded again.'
        : 'Each layer is downloaded on its own.',
    output: layers.map((blob) =>
      progressLine(blob, missing.includes(blob) ? 'Pulling fs layer' : 'Already exists', stream),
    ),
    durationMs: 200,
  });
  addDownloadSteps(builder, entry, missing, metadata, stream);
  const unpackMs = shareTime(UNPACK_MS, missing.length);
  for (const blob of missing) {
    const digest = digestOf(entry, blob);
    builder.addStep({
      title: `Unpack layer ${blob.shortId}`,
      narration: 'The downloaded layer is unpacked onto the disk.',
      events: [{ type: 'trace.layer-extract', digest }],
      output: [progressLine(blob, 'Pull complete', stream)],
      durationMs: unpackMs,
    });
  }
}

function addDownloadSteps(
  builder: PlanBuilder,
  entry: CatalogueImage,
  missing: readonly PullBlob[],
  metadata: readonly PullBlob[],
  stream: OutputLine['stream'],
): void {
  const groups = splitIntoGroups(missing, PARALLEL_DOWNLOADS);
  if (groups.length === 0) {
    groups.push([]);
  }
  const downloadMs = shareTime(DOWNLOAD_MS, groups.length);
  groups.forEach((group, index) => {
    const finished = index === 0 ? [...group, ...metadata] : group;
    builder.addStep({
      title: 'Download layers',
      narration: 'Up to three layers download from Docker Hub at the same time.',
      events: group.map((blob) => downloadEvent(entry, blob)),
      output: finished.map((blob) => progressLine(blob, 'Download complete', stream)),
      durationMs: downloadMs,
    });
  });
}

function shareTime(time: { oneStep: number; altogether: number }, stepCount: number): number {
  return Math.min(time.oneStep, Math.floor(time.altogether / Math.max(1, stepCount)));
}

function downloadEvent(entry: CatalogueImage, blob: PullBlob): MachineEvent {
  const layer = entry.image.layers.find((candidate) => candidate.digest === digestOf(entry, blob));
  return {
    type: 'trace.layer-download',
    host: DOCKER_HUB,
    digest: digestOf(entry, blob),
    sizeBytes: layer?.downloadSizeBytes ?? 0,
  };
}

function digestOf(entry: CatalogueImage, blob: PullBlob): string {
  const prefix = `sha256:${blob.shortId}`;
  const layer = entry.image.layers.find((candidate) => candidate.digest.startsWith(prefix));
  return layer?.digest ?? prefix;
}

function splitIntoGroups<T>(items: readonly T[], size: number): T[][] {
  const groups: T[][] = [];
  for (let start = 0; start < items.length; start += size) {
    groups.push(items.slice(start, start + size));
  }
  return groups;
}

/** Adds the image, unless it is here under another name, and moves the tag onto it. */
function storeEvents(machine: Machine, entry: CatalogueImage, tag: string): MachineEvent[] {
  const events: MachineEvent[] = [];
  if (machine.images[entry.image.id] === undefined) {
    const reusedLayerDigests = entry.pullBlobs
      .filter((blob) => blob.isLayer && hasLayerChain(machine, entry, blob))
      .map((blob) => digestOf(entry, blob));
    events.push({ type: 'image.added', image: { ...entry.image, tags: [], reusedLayerDigests } });
  }
  events.push({ type: 'image.tagged', imageId: entry.image.id, tag });
  return events;
}

/** A blob's line, which later lines with the same key replace, as on a real screen. */
function progressLine(blob: PullBlob, status: string, stream: OutputLine['stream']): OutputLine {
  return {
    stream,
    text: `${blob.shortId}: ${status}`,
    tone: 'normal',
    replaceKey: `pull:${blob.shortId}`,
    hasNewline: true,
  };
}

function line(text: string, stream: OutputLine['stream']): OutputLine {
  return { stream, text, tone: 'normal', replaceKey: null, hasNewline: true };
}

/** True when the student named an image the computer already has. */
export function isImageHere(machine: Machine, reference: ImageReference): boolean {
  return lookUpImage(machine, shortName(reference)).kind === 'found';
}
