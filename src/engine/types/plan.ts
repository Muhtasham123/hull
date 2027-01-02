import type { MachineEvent } from './events';

export type OutputTone = 'normal' | 'error' | 'dim' | 'success' | 'warning' | 'info' | 'hint';

export interface OutputLine {
  stream: 'stdout' | 'stderr';
  text: string;
  tone: OutputTone;
  /**
   * Lines with the same key replace each other on screen, the way "docker pull"
   * updates its progress. Null for ordinary lines.
   */
  replaceKey: string | null;
  /**
   * False when the text does not end its line, as after "echo -n": the next output or
   * the prompt follows on the same line, and a pipe or a file gets no newline.
   */
  hasNewline: boolean;
  /**
   * True when the text moves the cursor or clears the screen, as "clear" and "top" do. In
   * every other line the shell shows control codes to nobody and leaves them out.
   */
  controlsScreen?: true;
}

export interface ExecutionStep {
  /** Short name for the step list, such as "Pull layer 2 of 3". */
  title: string;
  /** One plain sentence for the student. Null hides the step from step mode. */
  narration: string | null;
  events: MachineEvent[];
  output: OutputLine[];
  /** Duration at 1x speed. */
  durationMs: number;
  /** What Ctrl+C reaches while this step plays. Null: it only drops the steps that are left. */
  attachment: Attachment | null;
}

export type Attachment = ForegroundContainer | FollowingLogs | Question | LiveView | RunningBuild;

/** "docker logs -f": new lines of the container's log are printed as they come. */
export interface FollowingLogs {
  kind: 'following-logs';
  containerId: string;
  /** "-t": Docker's own time stands in front of each line. */
  hasTimestamps: boolean;
  /** Lines written up to this time are on the screen already. */
  shownUntilMs: number;
}

/** "docker build". Ctrl+C stops it, and the steps that are finished stay in the build cache. */
export interface RunningBuild {
  kind: 'build';
  /** How the list of steps looks when it is stopped here, with the error below it. */
  canceledOutput: OutputLine[];
}

/** "Are you sure you want to continue? [y/N]". The next typed line is the answer. */
export interface Question {
  kind: 'question';
  /** The words of the command that does the work after a yes. */
  wordsWhenYes: string[];
}

/** A program that draws its screen again and again, until a key or Ctrl+C ends it. */
export type LiveView = StatsView | TopView;

interface LiveViewBase {
  kind: 'live-view';
  nextFrameAtMs: number;
}

/** "docker stats" without --no-stream. Only Ctrl+C ends it. */
export interface StatsView extends LiveViewBase {
  program: 'stats';
  /** The containers as typed. Empty for every running one. */
  typedNames: string[];
  isAll: boolean;
  format: string | null;
}

/** "top" inside a container. "q" ends it too. */
export interface TopView extends LiveViewBase {
  program: 'top';
  containerId: string;
  user: string;
  pid: number;
  parentPid: number;
  terminal: string;
  /** How many screens it has drawn. */
  frameCount: number;
}

export interface ForegroundContainer {
  kind: 'foreground-container';
  containerIds: string[];
  /** How often Ctrl+C was already pressed and ignored. */
  ignoredInterrupts: number;
  /**
   * The shell of "sh -c '...'" while it waits for one of its commands. Null when what runs
   * now is the main process itself.
   */
  waitingShell: 'sh' | 'bash' | null;
  /**
   * For an endless loop: lines it wrote up to this time are on the screen already, and newer
   * ones are printed as they come. Null for a program whose steps print its lines.
   */
  shownUntilMs: number | null;
}

/** What Ctrl+C can reach: something attached, a command that is playing, or the prompt. */
export type InterruptTarget = Attachment | { kind: 'command' } | { kind: 'prompt' };

export interface CommandPlan {
  steps: ExecutionStep[];
  exitCode: number;
  /** Set when the command keeps running after its last step. */
  attachment: Attachment | null;
}
