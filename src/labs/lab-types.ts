import type { Machine } from '@/engine';

export interface LabDefinition {
  /** Matches "labId" in the lesson. */
  id: string;
  title: string;
  /** Builds the computer the student starts with. */
  createStartingMachine: (nowMs: number) => Machine;
  tasks: readonly LabTask[];
  /** Commands that solve the lab. A test runs them to prove it can be finished. */
  solution: readonly string[];
}

export interface LabTask {
  id: string;
  /** Says what to achieve, not which command to type. */
  instruction: string;
  /** From a gentle push to nearly the answer. Two or three. */
  hints: readonly string[];
  isDone: (progress: LabProgress) => boolean;
}

export interface LabProgress {
  machine: Machine;
  /** The machine when the lab began. */
  startingMachine: Machine;
  /** Lines the student has run, oldest first. Use only when the result leaves no trace. */
  history: readonly CommandRecord[];
}

export interface CommandRecord {
  line: string;
  exitCode: number;
  /** False when it was typed into a shell inside a container. */
  isOnHost: boolean;
}
