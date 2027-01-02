import { describePathProblem } from '../../in-container/program-path';
import type { ProgramPlan } from '../../in-container/programs';

/** Docker's own work for an exec uses about this many process IDs after the program's. */
export const IDS_USED_BY_EXEC = 5;

/** Why a program could not even start in a running container, for exec and health checks. */
export function describeExecFailure(
  result: Extract<ProgramPlan, { kind: 'not-found' | 'bad-path' }>,
): string {
  const reason =
    result.kind === 'not-found'
      ? `exec: "${result.program}": executable file not found in $PATH`
      : describePathProblem(result.path, result.problem);
  return `OCI runtime exec failed: exec failed: unable to start container process: ${reason}`;
}
