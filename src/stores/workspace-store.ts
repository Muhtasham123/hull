import { create } from 'zustand';
import {
  applyEvents,
  createMachine,
  planAnswer,
  planElapsedTime,
  planInterrupt,
  planKeyPress,
  planLine,
  planWhileAttached,
  rememberLines,
} from '@/engine';
import type { Attachment, CommandPlan, InterruptTarget, Machine } from '@/engine';
import {
  addOutput,
  applyAllSteps,
  applyNextStep,
  createPlaybackState,
  findPlayingStep,
  isPlanRunning,
  startInterruptPlan,
  startPlan,
} from './playback-state';
import type { PlaybackState } from './playback-state';

/*
 * Everything the workspace shares: the machine, the plan that plays and the typed lines.
 * The clock is read here and passed to the engine, which has none.
 */

interface WorkspaceState extends PlaybackState {
  /** Lines typed into the host's shell, oldest first, as typed. */
  commandHistory: readonly string[];
  /** Lines typed into the open shell of a container. A new shell starts without any. */
  containerHistory: readonly string[];
  terminalColumns: number;
  /** Set when our own code failed. The page then offers to start again. */
  hasCrashed: boolean;

  openMachine: (machine: Machine) => void;
  setTerminalColumns: (columns: number) => void;
  submitLine: (line: string) => void;
  /** The answer to a question such as the one of "docker system prune". */
  submitAnswer: (answer: string) => void;
  /** A key for a program that fills the screen, such as "q" in "top". */
  pressKey: (key: string) => void;
  interrupt: () => void;
  applyNextStep: () => void;
  applyAllSteps: () => void;
  pause: () => void;
  resume: () => void;
  /** Shows the machine after an earlier step. It never changes the machine. */
  viewStep: (index: number | null) => void;
  /** Lets happen what is due by now. Called once a second while the page is visible. */
  passTime: () => void;
}

const FIRST_SEED = 'hull';
const DEFAULT_COLUMNS = 80;

export const useWorkspaceStore = create<WorkspaceState>()((set, get) => {
  /** Makes a change, and notes a bug of ours instead of leaving a shell that hangs. */
  function change(makeNext: (state: WorkspaceState) => Partial<WorkspaceState>): void {
    try {
      set(makeNext(get()));
    } catch (error) {
      set({ hasCrashed: true });
      reportError(error);
    }
  }

  function startFromAttachment(
    state: WorkspaceState,
    makePlan: (attachment: Attachment, nowMs: number) => CommandPlan | null,
  ): Partial<WorkspaceState> {
    const attachment = findAttachment(state);
    const nowMs = readNowMs(state);
    const plan = attachment === null ? null : makePlan(attachment, nowMs);
    return plan === null ? {} : startPlan(state, plan, nowMs);
  }

  return {
    ...createPlaybackState(createMachine(FIRST_SEED, Date.now())),
    commandHistory: [],
    containerHistory: [],
    terminalColumns: DEFAULT_COLUMNS,
    hasCrashed: false,

    openMachine: (machine) => {
      set({
        ...createPlaybackState(machine),
        commandHistory: [],
        containerHistory: [],
        hasCrashed: false,
      });
    },
    setTerminalColumns: (terminalColumns) => {
      set({ terminalColumns });
    },
    submitLine: (line) => {
      change((state) => (state.playbackStatus === 'idle' ? runLine(state, line) : {}));
    },
    submitAnswer: (answer) => {
      change((state) =>
        startFromAttachment(state, (attachment, nowMs) =>
          attachment.kind === 'question'
            ? planAnswer(attachment, answer, state.machine, nowMs)
            : null,
        ),
      );
    },
    pressKey: (key) => {
      change((state) =>
        startFromAttachment(state, (attachment) =>
          attachment.kind === 'live-view' ? planKeyPress(attachment, key, state.machine) : null,
        ),
      );
    },
    interrupt: () => {
      change((state) => {
        const nowMs = readNowMs(state);
        const plan = planInterrupt(findInterruptTarget(state), state.machine, nowMs);
        return startInterruptPlan(state, plan, nowMs);
      });
    },
    applyNextStep: () => {
      change((state) => applyNextStep(state, Date.now()));
    },
    applyAllSteps: () => {
      change((state) => applyAllSteps(state, Date.now()));
    },
    pause: () => {
      change((state) => (state.playbackStatus === 'playing' ? { playbackStatus: 'paused' } : {}));
    },
    resume: () => {
      change((state) => (state.playbackStatus === 'paused' ? { playbackStatus: 'playing' } : {}));
    },
    viewStep: (viewedStepIndex) => {
      change((state) => (state.playbackStatus === 'playing' ? {} : { viewedStepIndex }));
    },
    passTime: () => {
      change((state) => (isPlanRunning(state) ? {} : letTimePass(state)));
    },
  };
});

/** The machine to draw: the present, or an earlier step while looking back. */
export function selectShownMachine(state: PlaybackState): Machine {
  const { viewedStepIndex, snapshots, machine } = state;
  return viewedStepIndex === null ? machine : (snapshots[viewedStepIndex] ?? machine);
}

/** The lines Up walks through in the active shell, as the shell remembers them. */
export function selectRecallHistory(state: WorkspaceState): string[] {
  const isOnHost = state.machine.sessions.length === 1;
  return rememberLines(isOnHost ? state.commandHistory : state.containerHistory);
}

/** What holds the terminal now that the steps of the command are done. */
export function findAttachment(state: PlaybackState): Attachment | null {
  return state.playbackStatus === 'attached' ? (state.currentPlan?.attachment ?? null) : null;
}

function readNowMs(state: PlaybackState): number {
  return Date.now() + state.clockAheadMs;
}

function runLine(state: WorkspaceState, line: string): Partial<WorkspaceState> {
  const nowMs = readNowMs(state);
  // What is due happens before the command, so that the command finds it done.
  const machine = applyEvents(state.machine, planElapsedTime(state.machine, nowMs));
  const isOnHost = machine.sessions.length === 1;
  const plan = planLine(line, machine, nowMs, {
    terminalColumns: state.terminalColumns,
    history: state.commandHistory,
  });
  return {
    ...startPlan({ ...state, machine }, plan, nowMs),
    commandHistory: isOnHost ? [...state.commandHistory, line] : state.commandHistory,
    containerHistory: isOnHost ? [] : [...state.containerHistory, line],
  };
}

function findInterruptTarget(state: PlaybackState): InterruptTarget {
  if (isPlanRunning(state)) {
    return findPlayingStep(state)?.attachment ?? { kind: 'command' };
  }
  return findAttachment(state) ?? { kind: 'prompt' };
}

function letTimePass(state: WorkspaceState): Partial<WorkspaceState> {
  const nowMs = readNowMs(state);
  const events = planElapsedTime(state.machine, nowMs);
  const attachment = findAttachment(state);
  const machine = events.length === 0 ? state.machine : applyEvents(state.machine, events);
  if (attachment === null || state.currentPlan === null) {
    return events.length === 0 ? {} : { machine };
  }
  const plan = planWhileAttached(attachment, {
    machine,
    events,
    nowMs,
    terminalColumns: state.terminalColumns,
  });
  if (plan === null) {
    return events.length === 0 ? {} : { machine };
  }
  if (plan.attachment === null) {
    return startPlan({ ...state, machine }, plan, nowMs);
  }
  // The command goes on: only what it printed is new.
  const lines = plan.steps.flatMap((step) => step.output);
  return {
    ...addOutput({ ...state, machine }, lines),
    currentPlan: { ...state.currentPlan, attachment: plan.attachment },
  };
}
