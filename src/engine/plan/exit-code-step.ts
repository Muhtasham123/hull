import { activeSessionOf } from '../shell/session-shell';
import type { PlanBuilder } from './plan-builder';

/** Sets $? in the active shell when the code changed, so the next line can read it. */
export function addExitCodeStep(builder: PlanBuilder, exitCode: number): void {
  if (activeSessionOf(builder.machine).lastExitCode === exitCode) {
    return;
  }
  builder.addStep({
    title: 'Remember the exit code',
    events: [{ type: 'session.exit-code-set', exitCode }],
  });
}
