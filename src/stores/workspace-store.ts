import { create } from 'zustand';
import {
  createMachine,
  MissingEngineData,
  planAnswer,
  planElapsedTime,
  planInterrupt,
  planKeyPress,
  planLine,
  planWhileAttached,
  rememberLines,
} from '@/engine';
import type {
  Attachment,
  CommandPlan,
  EngineDataName,
  InterruptTarget,
  Machine,
  OutputLine,
} from '@/engine';
import { loadEngineData } from './load-engine-data';
import {
  applyExplainedStep,
  continueReplay,
  lookBack,
  lookForward,
  returnToNow,
  showNextReplayStep,
  startReplay,
} from './look-back';
import {
  addOutput,
  applyAllSteps,
  applyNextStep,
  applyPassedTime,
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

/** A line the student ran and how it ended. */
export interface CommandRecord {
  line: string;
  exitCode: number;
  /** False when it was typed into a shell inside a container. */
  isOnHost: boolean;
}

/** What a workspace starts with, apart from the machine. Left out for a new machine. */
export interface OpeningState {
  commandHistory: readonly string[];
  /** How far the machine is ahead of the real time. */
  clockAheadMs: number;
}

interface WorkspaceState extends PlaybackState {
  /** Goes up with every opened machine, so that the shell notices a new one. */
  machineNumber: number;
  /** True when the machine was saved by an earlier visit. The shell then says so. */
  isRestored: boolean;
  /** The finished lines, oldest first, for the few lab tasks that leave no trace. */
  commandRecords: readonly CommandRecord[];
  /** The line that is playing or attached now. */
  runningLine: Pick<CommandRecord, 'line' | 'isOnHost'> | null;
  /** Lines typed into the host's shell, oldest first, as typed. */
  commandHistory: readonly string[];
  /** Lines typed into the open shell of a container. A new shell starts without any. */
  containerHistory: readonly string[];
  terminalColumns: number;
  /** True while a command waits for data of the simulator. The prompt is away until then. */
  isLoading: boolean;
  /** Set when our own code failed. The page then offers to start again. */
  hasCrashed: boolean;

  openMachine: (machine: Machine, opening?: OpeningState) => void;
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
  /** Shows an earlier step, after pausing what plays. It never changes the machine. */
  showPreviousStep: () => void;
  /** Shows the step after the one looked at. In a paused plan, plays the next one. */
  showNextStep: () => void;
  /** Ends looking back and a replay. */
  returnToNow: () => void;
  /** Shows the steps of the last plan once more. It never changes the machine. */
  startReplay: () => void;
  stopReplay: () => void;
  /** Plays on from the step that is looked at. */
  continueReplay: () => void;
  showNextReplayStep: () => void;
  /** Lets happen what is due by now. Called once a second while the page is visible. */
  passTime: () => void;
}

const FIRST_SEED = 'hull';
const DEFAULT_COLUMNS = 80;
/** Our own words. A command that could not be planned must not look like an error of Docker. */
const LOADING_FAILED: readonly OutputLine[] = [
  ['error', 'A part of the simulator could not be loaded, so this command did not run.'],
  ['hint', 'hint: check your internet connection and type it again, or reload the page.'],
].map(([tone, text]) => ({
  stream: 'stderr',
  text: text ?? '',
  tone: tone === 'hint' ? 'hint' : 'error',
  replaceKey: null,
  hasNewline: true,
}));

export const useWorkspaceStore = create<WorkspaceState>()((set, get) => {
  /** The newest request for data. An answer to an older one comes too late to matter. */
  let loadNumber = 0;

  /** Makes a change, and notes a bug of ours instead of leaving a shell that hangs. */
  function change(makeNext: (state: WorkspaceState) => Partial<WorkspaceState>): void {
    try {
      const before = get();
      const changed = makeNext(before);
      set({ ...changed, ...recordFinishedLine({ ...before, ...changed }) });
    } catch (error) {
      if (error instanceof MissingEngineData) {
        loadThenChange(error.dataName, makeNext);
        return;
      }
      set({ hasCrashed: true });
      reportError(error);
    }
  }

  /** The engine needs more data for its answer: brings it, and asks the same question again. */
  function loadThenChange(
    dataName: EngineDataName,
    makeNext: (state: WorkspaceState) => Partial<WorkspaceState>,
  ): void {
    loadNumber += 1;
    const number = loadNumber;
    set({ isLoading: true });
    loadEngineData([dataName]).then(
      () => {
        if (number === loadNumber) {
          // In one step, so that the prompt does not come back in between.
          change((state) => ({ ...makeNext(state), isLoading: false }));
        }
      },
      () => {
        if (number === loadNumber) {
          set((state) => ({ ...addOutput(state, LOADING_FAILED), isLoading: false }));
        }
      },
    );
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
    machineNumber: 0,
    isRestored: false,
    commandRecords: [],
    runningLine: null,
    commandHistory: [],
    containerHistory: [],
    terminalColumns: DEFAULT_COLUMNS,
    isLoading: false,
    hasCrashed: false,

    openMachine: (machine, opening) => {
      loadNumber += 1;
      set((state) => ({
        ...createPlaybackState(machine),
        clockAheadMs: opening?.clockAheadMs ?? 0,
        machineNumber: state.machineNumber + 1,
        isRestored: opening !== undefined,
        commandRecords: [],
        runningLine: null,
        commandHistory: opening?.commandHistory ?? [],
        containerHistory: [],
        isLoading: false,
        hasCrashed: false,
      }));
    },
    setTerminalColumns: (terminalColumns) => {
      set({ terminalColumns });
    },
    submitLine: (line) => {
      if (get().playbackStatus === 'idle' && !get().isLoading) {
        change((state) => runLine(state, line));
      }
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
      // A command that waits for its data is given up, so the data comes for nothing.
      loadNumber += 1;
      change((state) => {
        const nowMs = readNowMs(state);
        const plan = planInterrupt(findInterruptTarget(state), state.machine, nowMs);
        return { ...startInterruptPlan(state, plan, nowMs), isLoading: false };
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
      change((state) =>
        state.playbackStatus === 'paused'
          ? { ...returnToNow(state), playbackStatus: 'playing' }
          : {},
      );
    },
    showPreviousStep: () => {
      change((state) =>
        lookBack(
          state.playbackStatus === 'playing' ? { ...state, playbackStatus: 'paused' } : state,
        ),
      );
    },
    showNextStep: () => {
      change((state) => {
        if (state.viewedStepIndex !== null) {
          return lookForward(state);
        }
        return state.playbackStatus === 'paused' ? applyExplainedStep(state, Date.now()) : {};
      });
    },
    returnToNow: () => {
      change(returnToNow);
    },
    startReplay: () => {
      change(startReplay);
    },
    stopReplay: () => {
      change(() => ({ isReplaying: false }));
    },
    continueReplay: () => {
      change(continueReplay);
    },
    showNextReplayStep: () => {
      change(showNextReplayStep);
    },
    passTime: () => {
      if (!get().isLoading) {
        change((state) => (isPlanRunning(state) ? {} : letTimePass(state)));
      }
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

/** The time of the simulated computer. */
export function readNowMs(state: PlaybackState): number {
  return Date.now() + state.clockAheadMs;
}

/** Notes the line that has just ended, with the exit code the shell now has. */
function recordFinishedLine(state: WorkspaceState): Partial<WorkspaceState> {
  if (state.runningLine === null || state.playbackStatus !== 'idle') {
    return {};
  }
  const record = { ...state.runningLine, exitCode: state.currentPlan?.exitCode ?? 0 };
  return { commandRecords: [...state.commandRecords, record], runningLine: null };
}

function runLine(state: WorkspaceState, line: string): Partial<WorkspaceState> {
  const nowMs = readNowMs(state);
  // What is due happens before the command, so that the command finds it done.
  const caughtUp = applyPassedTime(state, planElapsedTime(state.machine, nowMs));
  const { machine } = caughtUp;
  const isOnHost = machine.sessions.length === 1;
  const plan = planLine(line, machine, nowMs, {
    terminalColumns: state.terminalColumns,
    history: state.commandHistory,
  });
  return {
    ...startPlan(caughtUp, plan, nowMs),
    runningLine: { line, isOnHost },
    commandHistory: isOnHost ? [...state.commandHistory, line] : state.commandHistory,
    containerHistory: isOnHost ? [] : [...state.containerHistory, line],
  };
}

function findInterruptTarget(state: WorkspaceState): InterruptTarget {
  if (isPlanRunning(state)) {
    return findPlayingStep(state)?.attachment ?? { kind: 'command' };
  }
  return findAttachment(state) ?? { kind: state.isLoading ? 'command' : 'prompt' };
}

function letTimePass(state: WorkspaceState): Partial<WorkspaceState> {
  const nowMs = readNowMs(state);
  const events = planElapsedTime(state.machine, nowMs);
  const passed = applyPassedTime(state, events);
  const attachment = findAttachment(state);
  if (attachment === null || state.currentPlan === null) {
    return passed;
  }
  const plan = planWhileAttached(attachment, {
    machine: passed.machine,
    events,
    nowMs,
    terminalColumns: state.terminalColumns,
  });
  if (plan === null) {
    return passed;
  }
  if (plan.attachment === null) {
    return startPlan(passed, plan, nowMs);
  }
  // The command goes on: only what it printed is new.
  const lines = plan.steps.flatMap((step) => step.output);
  return {
    ...addOutput(passed, lines),
    currentPlan: { ...state.currentPlan, attachment: plan.attachment },
  };
}
