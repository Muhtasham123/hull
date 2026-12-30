import { create } from 'zustand';
import { createMachine } from '@/engine';
import type { Motion } from './cues/resolve-motions';
import { buildScene } from './scenes/build-scene';
import type { SceneGraph, SceneId } from './visualizer-types';

/*
 * What the machine view shows right now. follow-playback.ts keeps it up to date with the
 * workspace, and the components only read it.
 */

interface MachineViewState {
  graph: SceneGraph;
  /** The motions that play now, or start in a moment. */
  motions: readonly Motion[];
  /** Another scene that shows what the last step did, when this one cannot. */
  sceneWithNews: SceneId | null;
  /** The object, or the "+4 more" mark, that the inspector describes. */
  selectedId: string | null;
  /** Its delay is over, so it plays from now on. */
  startMotion: (id: string) => void;
  removeMotion: (id: string) => void;
}

export const useMachineViewStore = create<MachineViewState>()((set) => ({
  graph: buildScene(createMachine('empty', 0), 'overview'),
  motions: [],
  sceneWithNews: null,
  selectedId: null,
  startMotion: (id) => {
    set((state) => ({
      motions: state.motions.map((motion) =>
        motion.id === id ? { ...motion, isWaiting: false } : motion,
      ),
    }));
  },
  removeMotion: (id) => {
    set((state) => ({ motions: state.motions.filter((motion) => motion.id !== id) }));
  },
}));
