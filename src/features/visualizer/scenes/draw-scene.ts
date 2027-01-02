import type { Machine } from '@/engine';
import type { SceneGraph, SceneId } from '../visualizer-types';
import type { BuildProgress } from './build-progress';
import type { IncomingImage } from './incoming-image';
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
  /** The last build, which the machine itself keeps no record of. */
  build: BuildProgress | null;
}

export type FullFocus = SceneFocus & { slots: Slots };

/** One way to look at a machine. Each scene is a file of its own, loaded by load-scene.ts. */
export interface Scene {
  id: SceneId;
  build: (machine: Machine, focus: FullFocus) => SceneGraph;
}

export const NO_FOCUS: SceneFocus = { slots: null, imageId: null, incoming: null, build: null };

/** The picture of a machine. The same machine and focus always give the same picture. */
export function buildScene(
  machine: Machine,
  scene: Scene,
  focus: SceneFocus = NO_FOCUS,
): SceneGraph {
  return scene.build(machine, { ...focus, slots: focus.slots ?? updateSlots(NO_SLOTS, machine) });
}
