import { useSettingsStore } from '@/stores/settings-store';
import type { Speed } from '@/stores/settings-store';
import type { PlaybackState } from '@/stores/playback-state';
import { useWorkspaceStore } from '@/stores/workspace-store';

/*
 * What the control bar and its keys do (09-animation-spec.md, section 6). A button and its
 * key use the same function, so they can never differ.
 */

export const SPEEDS: readonly { value: Speed; label: string; key: string }[] = [
  { value: 0.5, label: '0.5x', key: '1' },
  { value: 1, label: '1x', key: '2' },
  { value: 2, label: '2x', key: '3' },
  { value: 'instant', label: 'Instant', key: '0' },
];

export function isMoving(state: PlaybackState): boolean {
  return state.playbackStatus === 'playing' || state.isReplaying;
}

/** True when there is something to go on with: a paused command, or a step looked back at. */
export function canContinue(state: PlaybackState): boolean {
  return state.playbackStatus === 'paused' || state.viewedStepIndex !== null;
}

/** The store must not import this file, so the replay checks the speed here. */
export function canReplay(state: PlaybackState, speed: Speed): boolean {
  return speed !== 'instant' && state.playbackStatus !== 'playing' && state.appliedStepCount > 0;
}

export function togglePlaying(): void {
  const state = useWorkspaceStore.getState();
  if (state.isReplaying) {
    state.stopReplay();
  } else if (state.playbackStatus === 'playing') {
    state.pause();
  } else if (state.playbackStatus === 'paused') {
    state.resume();
  } else {
    state.continueReplay();
  }
}

export function replay(): void {
  const state = useWorkspaceStore.getState();
  if (canReplay(state, useSettingsStore.getState().speed)) {
    state.startReplay();
  }
}

export function toggleStepMode(): void {
  const { isStepMode, setStepMode } = useSettingsStore.getState();
  setStepMode(!isStepMode);
}

/** Does what a key means in the machine view. False when it means nothing there. */
export function pressViewKey(key: string): boolean {
  const { showPreviousStep, showNextStep } = useWorkspaceStore.getState();
  const speed = SPEEDS.find((choice) => choice.key === key);
  if (speed !== undefined) {
    useSettingsStore.getState().setSpeed(speed.value);
    return true;
  }
  const actions: Readonly<Record<string, () => void>> = {
    ' ': togglePlaying,
    ArrowLeft: showPreviousStep,
    ArrowRight: showNextStep,
    r: replay,
    s: toggleStepMode,
  };
  const action = actions[key.length === 1 ? key.toLowerCase() : key];
  action?.();
  return action !== undefined;
}
