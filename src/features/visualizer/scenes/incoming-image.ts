import type { ExecutionStep, Image } from '@/engine';

/*
 * The layers of an image that is being pulled, alone or as the base of a build. The machine only gets the image when all of
 * its layers are here, so what is there until then comes from the steps that were played.
 */

export interface IncomingLayer {
  digest: string;
  /** Its place in the stack, counted from the bottom. It is the same from the start. */
  row: number;
  sizeBytes: number;
  /** "reused" was on the computer already, because another image has it. */
  state: 'downloaded' | 'unpacked' | 'reused';
}

export interface IncomingImage {
  /** The layers that are here so far, from the bottom of the stack to the top. */
  layers: readonly IncomingLayer[];
  /** How many the image will have in the end. */
  totalLayers: number;
}

/** What the first "stepCount" steps have downloaded and not yet made into an image. */
export function findIncomingImage(
  steps: readonly ExecutionStep[],
  stepCount: number,
): IncomingImage | null {
  const downloads = new Map<string, Pick<IncomingLayer, 'sizeBytes' | 'state'>>();
  for (const event of eventsOf(steps.slice(0, stepCount))) {
    if (event.type === 'image.added') {
      downloads.clear();
    } else if (event.type === 'trace.layer-download') {
      downloads.set(event.digest, { sizeBytes: event.sizeBytes, state: 'downloaded' });
    } else if (event.type === 'trace.layer-extract') {
      const download = downloads.get(event.digest);
      if (download !== undefined) {
        downloads.set(event.digest, { ...download, state: 'unpacked' });
      }
    }
  }
  const image = downloads.size === 0 ? null : findNextImage(steps.slice(stepCount));
  if (image === null) {
    return null;
  }
  const fileLayers = image.layers.filter(
    ({ digest }) => image.reusedLayerDigests.includes(digest) || willDownload(digest, steps),
  );
  const layers = fileLayers.flatMap(({ digest, sizeBytes }, row): IncomingLayer[] => {
    if (image.reusedLayerDigests.includes(digest)) {
      return [{ digest, row, sizeBytes, state: 'reused' }];
    }
    const download = downloads.get(digest);
    return download === undefined ? [] : [{ digest, row, ...download }];
  });
  // A build can download the base of a stage of which nothing is in the result.
  return layers.length === 0 ? null : { layers, totalLayers: fileLayers.length };
}

/** False for the layers that a build makes itself. */
function willDownload(digest: string, steps: readonly ExecutionStep[]): boolean {
  return eventsOf(steps).some(
    (event) => event.type === 'trace.layer-download' && event.digest === digest,
  );
}

/** The image that the steps to come will store. It knows the order of its layers. */
function findNextImage(steps: readonly ExecutionStep[]): Image | null {
  const added = eventsOf(steps).find((event) => event.type === 'image.added');
  return added?.image ?? null;
}

function eventsOf(steps: readonly ExecutionStep[]): ExecutionStep['events'] {
  return steps.flatMap((step) => step.events);
}
