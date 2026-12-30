import { applyEvents } from '@/engine';
import type { CommandPlan, ExecutionStep, Machine, MachineEvent, OutputLine } from '@/engine';

/*
 * The part of the workspace that plays a plan, as plain data and functions that return
 * the next state. The machine changes only here, and only by applying engine events.
 */

export type PlaybackStatus = 'idle' | 'playing' | 'paused' | 'attached';

/** What one step printed. The number lets the shell print every batch exactly once. */
export interface OutputBatch {
  number: number;
  lines: readonly OutputLine[];
}

/** What happened by itself while no plan played, such as the end of "sleep 5". */
export interface PassedTimeEvents {
  number: number;
  events: readonly MachineEvent[];
}

export interface PlaybackState {
  machine: Machine;
  playbackStatus: PlaybackStatus;
  /** Goes up with every plan, so that the views notice a new one. */
  planNumber: number;
  /** The plan of the last command. It stays after it finished, for looking back. */
  currentPlan: CommandPlan | null;
  /** The machine before the plan, and then after each applied step. */
  snapshots: readonly Machine[];
  appliedStepCount: number;
  /** Which snapshot is looked at. Null shows the present. */
  viewedStepIndex: number | null;
  /** True while the snapshots of the last plan are shown one after the other. */
  isReplaying: boolean;
  /** True when playing a step led to what is shown, so the machine view moves things there. */
  isShownByStep: boolean;
  passedTime: PassedTimeEvents | null;
  /** The simulated time at which the plan started. */
  planStartedAtMs: number;
  /**
   * How far the simulated clock is ahead of the real one. A command that plays faster than
   * its steps say leaves the machine in the future, and time must never run backwards.
   */
  clockAheadMs: number;
  outputBatches: readonly OutputBatch[];
}

/** The shell prints a batch as soon as it comes, so only the newest have to be kept. */
const KEPT_BATCHES = 50;

export function createPlaybackState(machine: Machine): PlaybackState {
  return {
    machine,
    playbackStatus: 'idle',
    planNumber: 0,
    currentPlan: null,
    snapshots: [machine],
    appliedStepCount: 0,
    viewedStepIndex: null,
    isReplaying: false,
    isShownByStep: false,
    passedTime: null,
    planStartedAtMs: 0,
    clockAheadMs: 0,
    outputBatches: [],
  };
}

export function startPlan(state: PlaybackState, plan: CommandPlan, nowMs: number): PlaybackState {
  return {
    ...state,
    planNumber: state.planNumber + 1,
    currentPlan: plan,
    playbackStatus: 'playing',
    snapshots: [state.machine],
    appliedStepCount: 0,
    viewedStepIndex: null,
    isReplaying: false,
    isShownByStep: false,
    planStartedAtMs: nowMs,
  };
}

/** Applies the next step completely, or ends the plan when there is none left. */
export function applyNextStep(state: PlaybackState, realNowMs: number): PlaybackState {
  const { currentPlan, appliedStepCount } = state;
  if (currentPlan === null || !isPlanRunning(state)) {
    return state;
  }
  const caughtUp = catchUpWithPlan(state, currentPlan, realNowMs);
  const step = currentPlan.steps[appliedStepCount];
  if (step === undefined) {
    const isAttached = currentPlan.attachment !== null;
    return { ...caughtUp, playbackStatus: isAttached ? 'attached' : 'idle' };
  }
  const machine = applyEvents(state.machine, step.events);
  return {
    ...addOutput(caughtUp, step.output),
    machine,
    snapshots: [...state.snapshots, machine],
    appliedStepCount: appliedStepCount + 1,
    isShownByStep: true,
  };
}

/** Applies every step that is left, so that only the end state is seen. */
export function applyAllSteps(state: PlaybackState, realNowMs: number): PlaybackState {
  let current = state;
  while (isPlanRunning(current)) {
    current = applyNextStep(current, realNowMs);
  }
  return { ...current, isShownByStep: false };
}

/** Changes the machine by what is due, and notes it for the machine view. */
export function applyPassedTime(
  state: PlaybackState,
  events: readonly MachineEvent[],
): PlaybackState {
  if (events.length === 0) {
    return state;
  }
  const number = (state.passedTime?.number ?? 0) + 1;
  return { ...state, machine: applyEvents(state.machine, events), passedTime: { number, events } };
}

export function isPlanRunning({ playbackStatus }: PlaybackState): boolean {
  return playbackStatus === 'playing' || playbackStatus === 'paused';
}

/** The step that is playing now, or null before the first one. */
export function findPlayingStep(state: PlaybackState): ExecutionStep | null {
  if (!isPlanRunning(state)) {
    return null;
  }
  return state.currentPlan?.steps[state.appliedStepCount - 1] ?? null;
}

export function addOutput(state: PlaybackState, lines: readonly OutputLine[]): PlaybackState {
  if (lines.length === 0) {
    return state;
  }
  const number = (state.outputBatches.at(-1)?.number ?? 0) + 1;
  return {
    ...state,
    outputBatches: [...state.outputBatches, { number, lines }].slice(-KEPT_BATCHES),
  };
}

/**
 * Starts the plan of a Ctrl+C. When the command ignored it, the interrupt plan still has an
 * attachment: then the steps that are left go on behind it.
 */
export function startInterruptPlan(
  state: PlaybackState,
  interruptPlan: CommandPlan,
  nowMs: number,
): PlaybackState {
  const { currentPlan } = state;
  if (interruptPlan.attachment === null || currentPlan === null) {
    return startPlan(state, interruptPlan, nowMs);
  }
  if (state.playbackStatus === 'attached') {
    return startPlan(state, interruptPlan, nowMs);
  }
  const ignored = interruptPlan.attachment;
  const passOn = (step: ExecutionStep): ExecutionStep => ({
    ...step,
    attachment: countIgnoredInterrupts(step.attachment, ignored),
  });
  const interruptMs = sumDurations(interruptPlan.steps);
  const stepsLeft = currentPlan.steps.slice(state.appliedStepCount);
  const plan: CommandPlan = {
    steps: [
      ...interruptPlan.steps.map((step) => ({ ...step, attachment: ignored })),
      ...finishPlayingStep(state, nowMs, interruptMs).map(passOn),
      ...stepsLeft.map(passOn),
    ],
    exitCode: currentPlan.exitCode,
    attachment: countIgnoredInterrupts(currentPlan.attachment, ignored),
  };
  return startPlan(state, plan, nowMs);
}

/** The rest of the time of the step that was playing. What it does was already applied. */
function finishPlayingStep(
  state: PlaybackState,
  nowMs: number,
  interruptMs: number,
): ExecutionStep[] {
  const step = findPlayingStep(state);
  if (step === null) {
    return [];
  }
  const endsAtMs = state.planStartedAtMs + sumAppliedDurations(state);
  const durationMs = Math.max(0, endsAtMs - nowMs - interruptMs);
  return [{ ...step, events: [], output: [], durationMs }];
}

/** Each step keeps saying what runs in it; only the number of ignored presses is new. */
function countIgnoredInterrupts(
  attachment: ExecutionStep['attachment'],
  ignored: NonNullable<ExecutionStep['attachment']>,
): ExecutionStep['attachment'] {
  if (attachment?.kind !== 'foreground-container' || ignored.kind !== 'foreground-container') {
    return attachment;
  }
  return { ...attachment, ignoredInterrupts: ignored.ignoredInterrupts };
}

function catchUpWithPlan(
  state: PlaybackState,
  plan: CommandPlan,
  realNowMs: number,
): PlaybackState {
  const stepStartsAtMs =
    state.planStartedAtMs + sumDurations(plan.steps.slice(0, state.appliedStepCount));
  return { ...state, clockAheadMs: Math.max(state.clockAheadMs, stepStartsAtMs - realNowMs) };
}

function sumAppliedDurations({ currentPlan, appliedStepCount }: PlaybackState): number {
  return sumDurations(currentPlan?.steps.slice(0, appliedStepCount) ?? []);
}

function sumDurations(steps: readonly ExecutionStep[]): number {
  return steps.reduce((total, step) => total + step.durationMs, 0);
}
