import { countShownSteps, hasExplainedStepLeft } from '@/stores/look-back';
import type { PlaybackState } from '@/stores/playback-state';
import { useSettingsStore } from '@/stores/settings-store';
import { useWorkspaceStore } from '@/stores/workspace-store';

/*
 * The timers of playback (03-architecture.md, section 6). A step is applied at its start
 * and then lasts as long as it says, divided by the speed. The store knows what happens
 * next; this file only knows when.
 */

const CLOCK_TICK_MS = 1000;
/** A replay first shows the machine before the command for a moment. */
const REPLAY_START_MS = 500;

export interface PlayOptions {
  /**
   * How long the shown step needs at 1x speed. The machine view asks for more than the step
   * says when something still travels.
   */
  measureStepMs: () => number;
}

/** Plays every plan the store gets, and every replay, until the returned function is called. */
export function playPlans({ measureStepMs }: PlayOptions): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;

  function playOneStep(): void {
    const { isReplaying, showNextReplayStep, applyAllSteps, applyNextStep } =
      useWorkspaceStore.getState();
    if (isReplaying) {
      showNextReplayStep();
    } else if (useSettingsStore.getState().speed === 'instant') {
      applyAllSteps();
    } else {
      applyNextStep();
    }
  }

  function playNext(): void {
    // Steps that take no time belong to the moment of the step before them.
    do {
      playOneStep();
    } while (isMovingOn() && measureShownStep(useWorkspaceStore.getState()) === 0);
  }

  function scheduleNext(): void {
    clearTimeout(timer);
    const state = useWorkspaceStore.getState();
    const { speed } = useSettingsStore.getState();
    if (isMovingOn()) {
      timer = setTimeout(playNext, speed === 'instant' ? 0 : measureShownStep(state) / speed);
    }
  }

  function measureShownStep(state: PlaybackState): number {
    if (countShownSteps(state) > 0) {
      return measureStepMs();
    }
    return state.isReplaying ? REPLAY_START_MS : 0;
  }

  const stopListening = useWorkspaceStore.subscribe((state, previous) => {
    const isNewPlan = state.planNumber !== previous.planNumber;
    const isNewStep = countShownSteps(state) !== countShownSteps(previous);
    const isNewStatus =
      state.playbackStatus !== previous.playbackStatus ||
      state.isReplaying !== previous.isReplaying;
    if (isNewStep && !isNewPlan && shouldWaitForStudent(state)) {
      stopPlaying();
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
  // Nobody watches a hidden page: the step that plays is over, and the next one waits.
  const handleVisibility = (): void => {
    if (document.visibilityState === 'hidden') {
      stopPlaying();
    }
  };
  document.addEventListener('visibilitychange', handleVisibility);
  scheduleNext();

  return () => {
    clearTimeout(timer);
    stopListening();
    stopListeningToSettings();
    document.removeEventListener('visibilitychange', handleVisibility);
  };
}

function isMovingOn(): boolean {
  const { playbackStatus, isReplaying } = useWorkspaceStore.getState();
  return playbackStatus === 'playing' || isReplaying;
}

/** Pauses the command that plays, or stops a replay where it is. */
function stopPlaying(): void {
  const { isReplaying, stopReplay, pause } = useWorkspaceStore.getState();
  if (isReplaying) {
    stopReplay();
  } else {
    pause();
  }
}

/** Step mode stops after each step that has something to explain, except after the last. */
function shouldWaitForStudent(state: PlaybackState): boolean {
  const isMoving = state.playbackStatus === 'playing' || state.isReplaying;
  const step = state.currentPlan?.steps[countShownSteps(state) - 1];
  return (
    useSettingsStore.getState().isStepMode &&
    isMoving &&
    step !== undefined &&
    step.narration !== null &&
    hasExplainedStepLeft(state)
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
