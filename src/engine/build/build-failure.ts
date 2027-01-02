import { shortName } from '../commands/docker/image-reference';
import type { ImageReference } from '../commands/docker/image-reference';
import type { SourceRange } from '../dockerfile/instruction';
import { BuildProblem } from './build-problem';

/** Ends the build, with what stands below the list of steps. */
export class BuildFailure extends Error {
  constructor(
    message: string,
    readonly range: SourceRange | null,
    readonly skippedSteps = 0,
  ) {
    super(message);
  }
}

/** A real image that the simulator does not have. */
export class NotSimulated extends Error {
  constructor(readonly reference: ImageReference) {
    super(shortName(reference));
  }
}

export interface FailureDetails {
  error: string;
  range: SourceRange | null;
  skippedSteps: number;
}

/** What a failed build shows. Anything that is not its failure is thrown on. */
export function readFailure(error: unknown): FailureDetails {
  if (error instanceof BuildFailure) {
    return { error: error.message, range: error.range, skippedSteps: error.skippedSteps };
  }
  if (error instanceof BuildProblem && error.kind === 'wrong') {
    return { error: error.message, range: error.range, skippedSteps: 0 };
  }
  throw error;
}
