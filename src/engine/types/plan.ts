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

export type Attachment = ForegroundContainer | { kind: 'following-logs'; containerIds: string[] };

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
}

/** What Ctrl+C can reach: something attached, a command that is playing, or the prompt. */
export type InterruptTarget = Attachment | { kind: 'command' } | { kind: 'prompt' };

export interface CommandPlan {
  steps: ExecutionStep[];
  exitCode: number;
  /** Set when the command keeps running after its last step. */
  attachment: Attachment | null;
}
