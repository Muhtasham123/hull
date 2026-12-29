import { planDockerCommand } from '../commands/docker/plan-docker-command';
import { isYes } from '../commands/docker/system/prune-question';
import type { Machine } from '../types/machine';
import type { CommandPlan, Question } from '../types/plan';
import { addExitCodeStep } from './exit-code-step';
import { PlanBuilder } from './plan-builder';

/** Width for texts that do not depend on it: a prune prints no table. */
const TERMINAL_COLUMNS = 80;

/**
 * What follows the answer to "Are you sure you want to continue? [y/N]". Anything but a yes
 * ends the command without a word, with exit code 0 (docs/real-output/19-live-screens.md).
 */
export function planAnswer(
  question: Question,
  answer: string,
  machine: Machine,
  nowMs: number,
): CommandPlan {
  const builder = new PlanBuilder(machine);
  if (!isYes(answer)) {
    builder.addStep({
      title: 'Nothing is removed',
      narration: 'Only the answer y goes on, so Docker leaves everything as it is.',
    });
    addExitCodeStep(builder, 0);
    return builder.succeed();
  }
  const plan = planDockerCommand(question.wordsWhenYes, {
    machine,
    nowMs,
    stdin: null,
    terminalColumns: TERMINAL_COLUMNS,
    isTerminal: true,
  });
  for (const step of plan.steps) {
    builder.addStep(step);
  }
  addExitCodeStep(builder, plan.exitCode);
  return { ...builder.succeed(), exitCode: plan.exitCode };
}
