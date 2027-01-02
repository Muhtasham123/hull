import { createId } from '../format/id';
import type { Image, ImageLayer, Machine } from '../types/machine';
import type { ConvertedStage } from './stage-step';
import type { StageFiles } from './stage-files';

/** Makes an image of the finished stage: its settings, and all layers from the base up. */

export const BUILDKIT_COMMENT = 'buildkit.dockerfile.v0';
/** The config, the manifests and the note about how it was built. */
const IMAGE_METADATA_BYTES = 3400;

export interface FinishedStage {
  converted: ConvertedStage;
  baseImage: Image | null;
  /** The layers of the base, then one for each step of the stage. */
  layers: ImageLayer[];
  files: StageFiles;
}

export interface BuiltResult {
  image: Image;
  configDigest: string;
}

export function createImageOfStage(
  { converted, baseImage, layers, files }: FinishedStage,
  machine: Machine,
  nowMs: number,
): BuiltResult {
  const { stopSignal, shell, ...config } = converted.config;
  const contents = JSON.stringify([layers, converted.config]);
  const manifestDigest = `sha256:${createId('manifest', 0, contents)}`;
  // The attestation says when the image was built, so each build makes a new image ID.
  const build = `${contents}${String(nowMs)}`;
  const attestationDigest = digestOf(machine, `attestation:${build}`);
  const downloadBytes = sum(layers.map(({ downloadSizeBytes }) => downloadSizeBytes));
  const unpackedBytes = sum(layers.map(({ sizeBytes }) => sizeBytes));
  const contentSizeBytes = downloadBytes + IMAGE_METADATA_BYTES;
  const image: Image = {
    id: digestOf(machine, `image:${build}`),
    tags: [],
    layers,
    contentSizeBytes,
    diskUsageBytes: unpackedBytes + contentSizeBytes,
    createdAtMs: nowMs,
    config,
    behaviourId: readBehaviour(config, baseImage),
    reusedLayerDigests: [],
    built: { ...files, stopSignal, shell, manifestDigest, attestationDigest, commit: null },
  };
  return { image, configDigest: `sha256:${createId('config', 0, contents)}` };
}

/** An image that starts the same program as its base behaves like it, such as a web server. */
export function readBehaviour(
  config: Image['config'],
  baseImage: Image | null,
): Image['behaviourId'] {
  const isSameProgram =
    baseImage !== null &&
    isSameList(config.entrypoint, baseImage.config.entrypoint) &&
    isSameList(config.cmd, baseImage.config.cmd);
  return isSameProgram ? baseImage.behaviourId : 'interactive-shell';
}

function isSameList(first: readonly string[], second: readonly string[]): boolean {
  return JSON.stringify(first) === JSON.stringify(second);
}

function digestOf(machine: Machine, purpose: string): string {
  return `sha256:${createId(machine.seed, machine.eventCount, purpose)}`;
}

export function sum(numbers: readonly number[]): number {
  return numbers.reduce((total, number) => total + number, 0);
}

/**
 * The history of a stage: settings have no files, and count as made together with the next
 * step that has some.
 */
export function createHistory(
  steps: readonly { createdBy: string; layer: ImageLayer | null }[],
  nowMs: number,
): ImageLayer[] {
  const lastTime = steps.findLast(({ layer }) => layer !== null)?.layer?.createdAtMs ?? nowMs;
  return steps.map(({ createdBy, layer }, index) => {
    if (layer !== null) {
      return layer;
    }
    const next = steps.slice(index).find((step) => step.layer !== null)?.layer;
    return {
      digest: '',
      createdBy,
      sizeBytes: 0,
      downloadSizeBytes: 0,
      isMetadataOnly: true,
      createdAtMs: next?.createdAtMs ?? lastTime,
      comment: BUILDKIT_COMMENT,
    };
  });
}
