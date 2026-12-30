import type { ExecutionStep } from '@/engine';

/*
 * The layers of an image that is being pulled. The machine only gets the image when all of
 * its layers are here, so what is there until then comes from the steps that were played.
 */

export interface IncomingLayer {
  digest: string;
  sizeBytes: number;
  isUnpacked: boolean;
}

export interface IncomingImage {
  /** The layers that came so far, in the order in which they came. */
  layers: readonly IncomingLayer[];
  /** How many will come, so that each layer has its final place from the start. */
  totalLayers: number;
}

/** What the first "stepCount" steps have downloaded and not yet made into an image. */
export function findIncomingImage(
  steps: readonly ExecutionStep[],
  stepCount: number,
): IncomingImage | null {
  let layers: IncomingLayer[] = [];
  for (const event of eventsOf(steps.slice(0, stepCount))) {
    if (event.type === 'image.added') {
      layers = [];
    } else if (event.type === 'trace.layer-download') {
      layers.push({ digest: event.digest, sizeBytes: event.sizeBytes, isUnpacked: false });
    } else if (event.type === 'trace.layer-extract') {
      const { digest } = event;
      layers = layers.map((layer) =>
        layer.digest === digest ? { ...layer, isUnpacked: true } : layer,
      );
    }
  }
  if (layers.length === 0) {
    return null;
  }
  return { layers, totalLayers: layers.length + countDownloadsLeft(steps.slice(stepCount)) };
}

/** Downloads that still belong to this image: those before the next image is stored. */
function countDownloadsLeft(steps: readonly ExecutionStep[]): number {
  const events = eventsOf(steps);
  const end = events.findIndex((event) => event.type === 'image.added');
  const ofThisImage = end === -1 ? events : events.slice(0, end);
  return ofThisImage.filter((event) => event.type === 'trace.layer-download').length;
}

function eventsOf(steps: readonly ExecutionStep[]): ExecutionStep['events'] {
  return steps.flatMap((step) => step.events);
}
