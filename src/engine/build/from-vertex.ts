import { fullName, shortName } from '../commands/docker/image-reference';
import type { ImageReference } from '../commands/docker/image-reference';
import { createBuildId, createId } from '../format/id';
import { lookUpImage } from '../state/selectors';
import type { MachineEvent } from '../types/events';
import type { BuildCacheEntry, Image, ImageLayer, Machine } from '../types/machine';
import { listBaseLayers, wasUsedByBuild } from './base-image';
import type { BaseLayer } from './base-image';
import { createBaseKey } from './cache-key';
import type { ConvertedStage } from './stage-step';
import { filesOfImage, NO_PACKAGES, SCRATCH_FILES } from './stage-files';
import type { StageState } from './step-runner';
import { formatTransferSize } from './transfer-size';
import { createVertex } from './vertex';
import type { Vertex, VertexDetail } from './vertex';

/*
 * The line of a FROM. An image that is not on the computer is downloaded for the build only:
 * "docker images" does not list it. Recorded in docs/real-output/29-more-builds.md.
 */

const RESOLVE_MS = 100;
const DOWNLOAD_MS = { oneLayer: 800, altogether: 2000 };
const UNPACK_MS = { oneLayer: 300, altogether: 1000 };

export interface FromInput {
  name: string;
  reference: ImageReference;
  image: Image;
  machine: Machine;
  nowMs: number;
}

export function createFromVertex(input: FromInput): Vertex {
  const { name, reference, image, machine } = input;
  const layers = listBaseLayers(image);
  const resolve = {
    text: `resolve ${fullName(reference)}@${image.id}`,
    durationMs: RESOLVE_MS,
  };
  const isHere = lookUpImage(machine, shortName(reference)).kind === 'found';
  const pulled = isHere ? [] : layers.filter(({ key }) => machine.buildCache[key] === undefined);
  const downloads = describeDownloads(pulled, reference);
  const pullMs = downloads.details.reduce((total, { durationMs }) => total + durationMs, 0);
  return createVertex({
    name,
    details: [resolve, ...downloads.details],
    durationMs: RESOLVE_MS + pullMs,
    title: `Start from ${shortName(reference)}`,
    narration:
      pulled.length === 0
        ? 'The layers of the base image are here already. The new layers go on top of them.'
        : 'The base image is not on this computer, so the daemon downloads its layers for this build.',
    events: downloads.events,
    results: layers.map((layer) => ({
      type: 'build-cache.stored' as const,
      entry: createBaseEntry(layer, input),
    })),
  });
}

function describeDownloads(
  pulled: readonly BaseLayer[],
  { registry }: ImageReference,
): { details: VertexDetail[]; events: MachineEvent[] } {
  const layers = pulled.map(({ layer }) => layer);
  const withFiles = layers.filter(({ sizeBytes }) => sizeBytes > 0);
  const downloadMs = shareTime(DOWNLOAD_MS, withFiles.length);
  const unpackMs = shareTime(UNPACK_MS, layers.length);
  const downloads = [...withFiles].reverse().map(({ digest, downloadSizeBytes }) => {
    const size = formatTransferSize(downloadSizeBytes);
    return { text: `${digest} ${size} / ${size}`, durationMs: downloadMs };
  });
  const unpacked = layers.map(({ digest }) => ({
    text: `extracting ${digest}`,
    durationMs: unpackMs,
  }));
  return {
    details: [...downloads, ...unpacked],
    events: [
      ...withFiles.map(({ digest, downloadSizeBytes }): MachineEvent => ({
        type: 'trace.layer-download',
        host: registry,
        digest,
        sizeBytes: downloadSizeBytes,
      })),
      ...layers.map(({ digest }): MachineEvent => ({ type: 'trace.layer-extract', digest })),
    ],
  };
}

function shareTime(time: { oneLayer: number; altogether: number }, count: number): number {
  return Math.min(time.oneLayer, Math.floor(time.altogether / Math.max(1, count)));
}

function createBaseEntry(
  { key, layer }: BaseLayer,
  { machine, nowMs }: FromInput,
): BuildCacheEntry {
  const earlier = machine.buildCache[key];
  return {
    key,
    id: earlier?.id ?? createBuildId(machine.seed, machine.eventCount, key),
    kind: 'base',
    description: `pulled from ${layer.createdBy}`,
    layer,
    files: {},
    packages: NO_PACKAGES,
    sizeBytes: earlier?.sizeBytes ?? baseEntryBytes(key, layer, machine),
    isExported: true,
    createdAtMs: earlier?.createdAtMs ?? nowMs,
    lastUsedAtMs: nowMs,
    usageCount: (earlier?.usageCount ?? 0) + 1,
  };
}

/** The files of a layer count here only when no image on the computer has unpacked them. */
function baseEntryBytes(key: string, layer: ImageLayer, machine: Machine): number {
  const isUnpacked = Object.values(machine.images).some((image) =>
    listBaseLayers(image).some((other) => other.key === key),
  );
  return layer.downloadSizeBytes + (isUnpacked ? 0 : layer.sizeBytes);
}

export function isBaseCached(machine: Machine, image: Image): boolean {
  return wasUsedByBuild(machine, image);
}

/** A stage before its first step. */
export function createBaseState(converted: ConvertedStage, baseImage: Image | null): StageState {
  return {
    converted,
    baseImage,
    key: createBaseKey(baseImage === null ? 'scratch' : createId('image', 0, baseImage.id)),
    files: baseImage === null ? SCRATCH_FILES : filesOfImage(baseImage),
    layersBelow: baseImage?.layers ?? [],
    isCachedSoFar: true,
    done: [],
  };
}
