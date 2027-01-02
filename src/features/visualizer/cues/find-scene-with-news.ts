import type { Machine, MachineEvent } from '@/engine';
import { BUILT_SCENES } from '../visualizer-types';
import type { AnimationCue, SceneId } from '../visualizer-types';
import { cuesForEvent } from './cues-for-event';

/*
 * Which kinds of object and line each scene draws, by the first word of their names in
 * object-ids.ts. It is a list and not a look at the scenes, because most of them are not
 * loaded. A test compares the two.
 */
export const DRAWN_KINDS: Readonly<Record<SceneId, readonly string[]>> = {
  overview: [
    ...['client', 'daemon', 'internet', 'registry', 'container', 'image', 'layer'],
    ...['network', 'volume', 'plug', 'port'],
  ],
  network: ['client', 'container', 'network', 'plug', 'door', 'door-line', 'inside-port'],
  // Its layers are also in other pictures, but only here they stand beside their lines.
  build: ['instruction'],
  layers: ['container', 'image', 'layer'],
  kernel: ['kernel', 'container', 'process', 'memory'],
};

/** Another scene that shows what these events did. Null when there is none. */
export function findSceneWithNews(
  events: readonly MachineEvent[],
  machine: Machine,
  openSceneId: SceneId,
): SceneId | null {
  const cues = events.flatMap((event) => cuesForEvent(event, machine));
  const other = BUILT_SCENES.find(
    (sceneId) => sceneId !== openSceneId && cues.some((cue) => doesShow(sceneId, cue)),
  );
  return other ?? null;
}

function doesShow(sceneId: SceneId, cue: AnimationCue): boolean {
  const ids = cue.kind === 'travel' ? [cue.fromNodeId, cue.toNodeId] : [cue.nodeId];
  return ids.every((id) => DRAWN_KINDS[sceneId].includes(kindOfId(id)));
}

/** "container" of "container:5e2c...". */
export function kindOfId(id: string): string {
  return id.split(':')[0] ?? id;
}
