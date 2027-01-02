import type { MachineEvent } from '../types/events';
import type { LogLine } from './run-step';

/** One line of a build with what stands below it, such as "[2/5] WORKDIR /app". */
export interface Vertex {
  /** As the build shows it, without "CACHED". */
  name: string;
  state: 'done' | 'cached' | 'error' | 'canceled';
  details: VertexDetail[];
  /** What a RUN command printed. */
  log: LogLine[];
  /** Our own words, for a RUN command that the simulator could not run. */
  note: string | null;
  /** Docker's words for a step that failed. */
  error: string | null;
  durationMs: number;
  /** Only RUN takes as long as its program, until the build would become too long. */
  canBeShortened: boolean;
  /** For the machine view: what happens while it runs. */
  title: string;
  narration: string;
  events: MachineEvent[];
  /** What the machine has when it is finished, such as a new entry of the build cache. */
  results: MachineEvent[];
}

export interface VertexDetail {
  text: string;
  durationMs: number;
  /** A warning stands in the list like a step of its own, and has no time in plain text. */
  isWarning?: boolean;
}

type VertexInput = Pick<Vertex, 'name' | 'title' | 'narration' | 'durationMs'> & Partial<Vertex>;

export function createVertex(input: VertexInput): Vertex {
  return {
    state: 'done',
    details: [],
    log: [],
    note: null,
    error: null,
    canBeShortened: false,
    events: [],
    results: [],
    ...input,
  };
}

/** Everything a build does and shows, in order. */
export interface BuildScript {
  vertices: Vertex[];
  /** From this one on, Docker knows how many there are. */
  graphStart: number;
  /** Steps that a failed build never came to. */
  skippedSteps: number;
  /** Below the steps. "-q" leaves them out. */
  warnings: string[];
  /** The lines of the Dockerfile around a mistake, below everything else. */
  excerpt: string[];
  /** Null when the build worked. */
  error: string | null;
  /** The line of the Dockerfile that stopped the build, if it was one. */
  failedLine: number | null;
  /** The ID of the new image, and null when the build failed. */
  imageId: string | null;
}

/** "0.3s" */
export function formatSeconds(durationMs: number): string {
  return `${(durationMs / 1000).toFixed(1)}s`;
}
