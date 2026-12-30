import { useSettingsStore } from '@/stores/settings-store';
import { findPlayingStep } from '@/stores/playback-state';
import { useWorkspaceStore } from '@/stores/workspace-store';

/*
 * The timers of playback (03-architecture.md, section 6). A step is applied at its start
 * and then lasts as long as it says, divided by the speed. The store knows what happens
 * next; this file only knows when.
 */

const CLOCK_TICK_MS = 1000;

/** Plays every plan the store gets, until the returned function is called. */
export function playPlans(): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;

  function playNext(): void {
    const { applyAllSteps, applyNextStep } = useWorkspaceStore.getState();
    if (useSettingsStore.getState().speed === 'instant') {
      applyAllSteps();
      return;
    }
    // Steps that take no time belong to the moment of the step before them.
    do {
      applyNextStep();
    } while (isPlayingStepWithoutTime());
  }

  function scheduleNext(): void {
    clearTimeout(timer);
    const state = useWorkspaceStore.getState();
    if (state.playbackStatus !== 'playing') {
      return;
    }
    const { speed } = useSettingsStore.getState();
    const step = findPlayingStep(state);
    const durationMs = speed === 'instant' ? 0 : (step?.durationMs ?? 0) / speed;
    timer = setTimeout(playNext, durationMs);
  }

  const stopListening = useWorkspaceStore.subscribe((state, previous) => {
    const isNewPlan = state.currentPlan !== previous.currentPlan;
    const isNewStep = state.appliedStepCount !== previous.appliedStepCount;
    const isNewStatus = state.playbackStatus !== previous.playbackStatus;
    if (isNewStep && !isNewPlan && shouldWaitForStudent()) {
      state.pause();
      return;
    }
    if (isNewPlan || isNewStep || isNewStatus) {
      scheduleNext();
    }
  });
  const stopListeningToSettings = useSettingsStore.subscribe((settings, previous) => {
    if (settings.speed !== previous.speed) {
      scheduleNext();
    }
  });
  scheduleNext();

  return () => {
    clearTimeout(timer);
    stopListening();
    stopListeningToSettings();
  };
}

function isPlayingStepWithoutTime(): boolean {
  const state = useWorkspaceStore.getState();
  return state.playbackStatus === 'playing' && findPlayingStep(state)?.durationMs === 0;
}

/** Step mode stops after each step that has something to explain. */
function shouldWaitForStudent(): boolean {
  const state = useWorkspaceStore.getState();
  const hasNarration = (findPlayingStep(state)?.narration ?? null) !== null;
  return (
    useSettingsStore.getState().isStepMode && state.playbackStatus === 'playing' && hasNarration
  );
}

/** Tells the store about the passing time once a second, but only while someone can see it. */
export function runClock(): () => void {
  function tick(): void {
    if (document.visibilityState === 'visible') {
      useWorkspaceStore.getState().passTime();
    }
  }
  const timer = setInterval(tick, CLOCK_TICK_MS);
  // Coming back to the page shows at once what happened meanwhile.
  document.addEventListener('visibilitychange', tick);
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', tick);
  };
}
