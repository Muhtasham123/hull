import { create } from 'zustand';

/*
 * How the student wants commands to play. Phase 3 adds the controls that change these
 * values, and phase 4 saves them.
 */

export type Speed = 0.5 | 1 | 2 | 'instant';

interface SettingsState {
  speed: Speed;
  /** Waits after every step that has something to explain. */
  isStepMode: boolean;
  setSpeed: (speed: Speed) => void;
  setStepMode: (isStepMode: boolean) => void;
}

export const useSettingsStore = create<SettingsState>()((set) => ({
  speed: 1,
  isStepMode: false,
  setSpeed: (speed) => {
    set({ speed });
  },
  setStepMode: (isStepMode) => {
    set({ isStepMode });
  },
}));
