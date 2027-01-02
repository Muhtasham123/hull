import type { SourceRange } from '../dockerfile/instruction';

/**
 * Ends the reading of a Dockerfile at its first mistake, from however deep inside. It never
 * leaves src/engine/build: plan-build.ts turns it into what the student sees.
 */
export class BuildProblem extends Error {
  constructor(
    readonly kind: 'wrong' | 'unsupported',
    /** Docker's words, or for "unsupported" what the simulator cannot do. */
    message: string,
    /** The lines to show. Null when the mistake is not in a line. */
    readonly range: SourceRange | null = null,
  ) {
    super(message);
  }
}
