import { addInterruptSteps } from '../commands/docker/container/container-lifecycle';
import { planUnsupported } from '../commands/docker/errors';
import type { Machine } from '../types/machine';
import type { Attachment, CommandPlan } from '../types/plan';
import { addExitCodeStep } from './exit-code-step';
import { PlanBuilder } from './plan-builder';

/*
 * Ctrl+C while a command is still attached (03-architecture.md, section 6). The
 * terminal shows "^C" itself, as it does when Ctrl+C drops the steps of a plan.
 */

/** A shell reports a command ended by Ctrl+C with 128 + 2, the number of SIGINT. */
const INTERRUPTED_EXIT_CODE = 130;

export function planInterrupt(
  attachment: Attachment,
  machine: Machine,
  nowMs: number,
): CommandPlan {
  switch (attachment.kind) {
    case 'following-logs':
      return planStopFollowing(machine);
    case 'foreground-container':
      return planStopForeground(attachment, machine, nowMs);
  }
}

/** "docker logs -f" ends; the container it followed goes on running. */
function planStopFollowing(machine: Machine): CommandPlan {
  const builder = new PlanBuilder(machine);
  builder.addStep({
    title: 'Stop following',
    narration: 'Ctrl+C ends docker logs. The container goes on running.',
  });
  return finish(builder, INTERRUPTED_EXIT_CODE);
}

/**
 * "docker run" in the foreground passes SIGINT on, waits for the container to end and
 * exits with the container's code. When that is not simulated, the terminal stays
 * attached, because the container is still running.
 */
function planStopForeground(attachment: Attachment, machine: Machine, nowMs: number): CommandPlan {
  const builder = new PlanBuilder(machine);
  let exitCode = INTERRUPTED_EXIT_CODE;
  for (const containerId of attachment.containerIds) {
    // A container that already ended or was removed has nothing left to stop.
    const container = builder.machine.containers[containerId];
    if (container === undefined) {
      continue;
    }
    if (container.status === 'exited') {
      exitCode = container.exitCode ?? exitCode;
      continue;
    }
    const result = addInterruptSteps(builder, containerId, nowMs);
    if (result.kind === 'unsupported') {
      return { ...planUnsupported(machine, result.what), attachment };
    }
    exitCode = result.exitCode;
  }
  return finish(builder, exitCode);
}

function finish(builder: PlanBuilder, exitCode: number): CommandPlan {
  addExitCodeStep(builder, exitCode);
  return { ...builder.succeed(), exitCode };
}
