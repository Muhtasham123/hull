import type { Machine } from '@/engine';
import type { SceneGraph, SceneId } from '../visualizer-types';
import type { IncomingImage } from './incoming-image';
import { buildLayers } from './layers';
import { buildOverview } from './overview';
import { NO_SLOTS, updateSlots } from './slots';
import type { Slots } from './slots';

/** What the picture is about, besides the machine itself. */
export interface SceneFocus {
  /** The places the objects had so far. Null gives out places by creation time. */
  slots: Slots | null;
  /** The image the Layers scene shows. Null, or one that is gone, shows the newest. */
  imageId: string | null;
  /** An image that is being pulled and is not on the machine yet. */
  incoming: IncomingImage | null;
}

export const NO_FOCUS: SceneFocus = { slots: null, imageId: null, incoming: null };

/** The picture of a machine. The same machine and focus always give the same picture. */
export function buildScene(
  machine: Machine,
  sceneId: SceneId,
  focus: SceneFocus = NO_FOCUS,
): SceneGraph {
  const slots = focus.slots ?? updateSlots(NO_SLOTS, machine);
  switch (sceneId) {
    case 'overview':
      return buildOverview(machine, slots, focus.incoming);
    case 'layers': {
      const newestImage = Object.values(machine.images).at(-1) ?? null;
      const image = machine.images[focus.imageId ?? ''] ?? newestImage;
      return buildLayers(machine, image, slots.containersOfImage, focus.incoming);
    }
  }
}
