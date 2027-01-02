import type { Instruction } from '../dockerfile/instruction';
import type { StageConfig } from './stage-config';
import type { Stage } from './stages';

/** A step that makes a layer. The numbers such as "[2/5]" count these. */
export type FileStep = {
  /** With the variables filled in, as the build shows it. */
  name: string;
  /** As "docker history" shows it. */
  createdBy: string;
  instruction: Instruction;
} & (
  | { kind: 'workdir'; path: string }
  | {
      kind: 'copy';
      sources: string[];
      destination: string;
      from: string | null;
      chown: string | null;
    }
  | {
      kind: 'run';
      /** The program with its words, such as "/bin/sh", "-c" and the line. */
      words: string[];
      /** ENV and ARG together, as the command sees them. */
      env: Record<string, string>;
      user: string;
      workingDir: string;
    }
);

/** A step such as ENV, which only changes settings, is a line of the history and no more. */
export type StageStep = FileStep | { kind: 'setting'; createdBy: string };

export interface ConvertedStage {
  stage: Stage;
  steps: StageStep[];
  config: StageConfig;
  /** How many numbers the stage has, the FROM included. */
  stepCount: number;
}
