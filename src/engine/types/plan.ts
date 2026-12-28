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
}

export type Attachment =
  | { kind: 'foreground-container'; containerIds: string[] }
  | { kind: 'following-logs'; containerIds: string[] };

export interface CommandPlan {
  steps: ExecutionStep[];
  exitCode: number;
  /** Set when the command keeps running after its last step. */
  attachment: Attachment | null;
}
