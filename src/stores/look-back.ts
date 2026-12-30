import type { CommandPlan, ExecutionStep } from '@/engine';
import { applyNextStep, isPlanRunning } from './playback-state';
import type { PlaybackState } from './playback-state';

/*
 * Looking at the earlier steps of the last command, and playing them again. All of this
 * only chooses which saved snapshot is shown. The machine stays as it is.
 *
 * To the student a step is one that explains something. The steps between, which only
 * print text, are not counted and not stopped at.
 */

/** Which explained step is shown, such as number 3 of 7. */
export interface StepPosition {
  number: number;
  total: number;
  step: ExecutionStep;
}

/** How many steps of the plan the shown picture has behind it. */
export function countShownSteps({ viewedStepIndex, appliedStepCount }: PlaybackState): number {
  return viewedStepIndex ?? appliedStepCount;
}

export function findStepPosition(state: PlaybackState): StepPosition | null {
  const { currentPlan } = state;
  if (currentPlan === null) {
    return null;
  }
  const explained = listExplainedSteps(currentPlan);
  const shownCount = countShownSteps(state);
  const number = explained.filter((stepCount) => stepCount <= shownCount).length;
  const step = currentPlan.steps[(explained[number - 1] ?? 0) - 1];
  return step === undefined ? null : { number, total: explained.length, step };
}

/** Shows the explained step before the shown one. The same state when there is none. */
export function lookBack(state: PlaybackState): PlaybackState {
  const previous = listStepsSoFar(state).at(-2);
  if (previous === undefined || state.playbackStatus === 'playing') {
    return state;
  }
  return { ...state, viewedStepIndex: previous, isReplaying: false, isShownByStep: false };
}

/** Shows the explained step after the shown one. The last one is the present. */
export function lookForward(state: PlaybackState): PlaybackState {
  const { currentPlan, viewedStepIndex, appliedStepCount } = state;
  if (currentPlan === null || viewedStepIndex === null) {
    return state;
  }
  const [next, afterNext] = listExplainedSteps(currentPlan).filter(
    (stepCount) => stepCount > viewedStepIndex && stepCount <= appliedStepCount,
  );
  const isPresent = next === undefined || afterNext === undefined;
  return {
    ...state,
    viewedStepIndex: isPresent ? null : next,
    isReplaying: false,
    isShownByStep: true,
  };
}

export function returnToNow(state: PlaybackState): PlaybackState {
  return { ...state, viewedStepIndex: null, isReplaying: false, isShownByStep: false };
}

/** Goes back to the machine before the command, to play its steps again from there. */
export function startReplay(state: PlaybackState): PlaybackState {
  if (state.playbackStatus === 'playing' || state.appliedStepCount === 0) {
    return state;
  }
  return { ...state, viewedStepIndex: 0, isReplaying: true, isShownByStep: false };
}

/** Goes on with a replay that was stopped, or plays on from the step that is looked at. */
export function continueReplay(state: PlaybackState): PlaybackState {
  const isLookingBack = state.viewedStepIndex !== null && state.playbackStatus !== 'playing';
  return isLookingBack ? { ...state, isReplaying: true } : state;
}

/** Shows the next step of a replay. After the last one the present is back. */
export function showNextReplayStep(state: PlaybackState): PlaybackState {
  const { viewedStepIndex, appliedStepCount } = state;
  if (!state.isReplaying || viewedStepIndex === null) {
    return state;
  }
  const next = viewedStepIndex + 1;
  const isLast = next >= appliedStepCount;
  return {
    ...state,
    viewedStepIndex: isLast ? null : next,
    isReplaying: !isLast,
    isShownByStep: true,
  };
}

/** In a paused plan: applies steps up to the next one that explains something. */
export function applyExplainedStep(state: PlaybackState, realNowMs: number): PlaybackState {
  let current = state;
  do {
    current = applyNextStep(current, realNowMs);
  } while (isPlanRunning(current) && !hasExplainedStepPlayed(current));
  return current;
}

function hasExplainedStepPlayed({ currentPlan, appliedStepCount }: PlaybackState): boolean {
  const step = currentPlan?.steps[appliedStepCount - 1];
  return step !== undefined && step.narration !== null;
}

function listStepsSoFar(state: PlaybackState): number[] {
  const { currentPlan } = state;
  const explained = currentPlan === null ? [] : listExplainedSteps(currentPlan);
  return explained.filter((stepCount) => stepCount <= countShownSteps(state));
}

/** True when a later step of the plan has something to explain. */
export function hasExplainedStepLeft(state: PlaybackState): boolean {
  const left = state.currentPlan?.steps.slice(countShownSteps(state)) ?? [];
  return left.some((step) => step.narration !== null);
}

/** For each step that explains something, how many steps are done once it is. */
function listExplainedSteps(plan: CommandPlan): number[] {
  return plan.steps.flatMap((step, index) => (step.narration === null ? [] : [index + 1]));
}
