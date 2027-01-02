import {
  addInterruptSteps,
  forcedExitOutput,
} from '../commands/docker/container/container-interrupt';
import { planUnsupported } from '../commands/docker/errors';
import { toolsOf } from '../commands/in-container/container-process';
import { activeSessionOf } from '../shell/session-shell';
import type { Machine } from '../types/machine';
import type {
  CommandPlan,
  ForegroundContainer,
  InterruptTarget,
  LiveView,
  RunningBuild,
} from '../types/plan';
import { addExitCodeStep } from './exit-code-step';
import { createLine, PlanBuilder } from './plan-builder';

/*
 * Ctrl+C (03-architecture.md, section 6). The terminal shows "^C" itself. A plan that
 * still has an attachment means the command goes on: Ctrl+C was ignored.
 */

/** A shell reports a command ended by Ctrl+C with 128 + 2, the number of SIGINT. */
const INTERRUPTED_EXIT_CODE = 130;
/** "docker logs -f", "docker stats", "top" and the question of prune end without an error. */
const ENDED_AS_ASKED_EXIT_CODE = 0;
/** The docker client stops waiting at the third Ctrl+C that the container ignores. */
const LAST_IGNORED_INTERRUPT = 3;

export function planInterrupt(
  target: InterruptTarget,
  machine: Machine,
  nowMs: number,
): CommandPlan {
  switch (target.kind) {
    case 'prompt':
      return planAtPrompt(machine);
    case 'command':
      return finish(new PlanBuilder(machine), INTERRUPTED_EXIT_CODE);
    case 'following-logs':
      return planStopFollowing(machine);
    case 'build':
      return planCancelBuild(target, machine);
    case 'question':
      return finish(new PlanBuilder(machine), ENDED_AS_ASKED_EXIT_CODE);
    case 'live-view':
      return planEndLiveView(target, machine);
    case 'foreground-container':
      return planInterruptForeground(target, machine, nowMs);
  }
}

/** The line being typed is given up. BusyBox sh leaves an empty line after "^C". */
function planAtPrompt(machine: Machine): CommandPlan {
  const builder = new PlanBuilder(machine);
  const session = activeSessionOf(machine);
  const container = session.kind === 'container' ? machine.containers[session.containerId] : null;
  const isBusyBox =
    session.kind === 'container' &&
    session.shell === 'sh' &&
    container !== null &&
    container !== undefined &&
    toolsOf(container) === 'busybox';
  if (isBusyBox) {
    builder.addStep({ title: 'Give up the line', output: [createLine('')] });
  }
  return finish(builder, INTERRUPTED_EXIT_CODE);
}

/** "docker logs -f" ends; the container it followed goes on running. */
function planStopFollowing(machine: Machine): CommandPlan {
  const builder = new PlanBuilder(machine);
  builder.addStep({
    title: 'Stop following',
    narration: 'Ctrl+C ends docker logs. The container goes on running.',
  });
  return finish(builder, ENDED_AS_ASKED_EXIT_CODE);
}

/** As recorded in docs/real-output/29-more-builds.md. */
function planCancelBuild({ canceledOutput }: RunningBuild, machine: Machine): CommandPlan {
  const builder = new PlanBuilder(machine);
  builder.addStep({
    title: 'Cancel the build',
    narration: 'Ctrl+C stops the step that runs now. Finished steps stay in the build cache.',
    output: canceledOutput,
  });
  return finish(builder, INTERRUPTED_EXIT_CODE);
}

/** The prompt comes back below the screen that was drawn. "top" goes to a new line first. */
export function planEndLiveView(view: LiveView, machine: Machine): CommandPlan {
  const builder = new PlanBuilder(machine);
  if (view.program === 'top') {
    builder.addStep({ title: 'Leave top', output: [createLine('')] });
  }
  return finish(builder, ENDED_AS_ASKED_EXIT_CODE);
}

/**
 * "docker run" in the foreground passes SIGINT on. When the container ends, it exits with
 * the container's code. When the main process ignores the signal, the terminal stays
 * attached.
 */
function planInterruptForeground(
  target: ForegroundContainer,
  machine: Machine,
  nowMs: number,
): CommandPlan {
  const builder = new PlanBuilder(machine);
  let exitCode = INTERRUPTED_EXIT_CODE;
  let isIgnored = false;
  for (const containerId of target.containerIds) {
    // A container that already ended or was removed has nothing left to stop.
    const container = builder.machine.containers[containerId];
    if (container === undefined) {
      continue;
    }
    if (container.status === 'exited') {
      exitCode = container.exitCode ?? exitCode;
      continue;
    }
    const result = addInterruptSteps(builder, containerId, nowMs, target.waitingShell);
    if (result.kind === 'unsupported') {
      return { ...planUnsupported(machine, result.what), attachment: target };
    }
    if (result.kind === 'ignored') {
      isIgnored = true;
      continue;
    }
    exitCode = result.exitCode;
  }
  return isIgnored ? planIgnored(builder, target) : finish(builder, exitCode);
}

/** Without a terminal the client counts how often it was asked, and leaves at the third. */
function planIgnored(builder: PlanBuilder, target: ForegroundContainer): CommandPlan {
  const ignoredInterrupts = target.ignoredInterrupts + 1;
  const hasTty = target.containerIds.some((id) => builder.machine.containers[id]?.hasTty === true);
  if (!hasTty && ignoredInterrupts >= LAST_IGNORED_INTERRUPT) {
    builder.addStep({
      title: 'Stop waiting',
      narration: 'docker run gives up. The container goes on running in the background.',
      output: forcedExitOutput(),
    });
    return finish(builder, 1);
  }
  return builder.succeed({ ...target, ignoredInterrupts });
}

function finish(builder: PlanBuilder, exitCode: number): CommandPlan {
  addExitCodeStep(builder, exitCode);
  return { ...builder.succeed(), exitCode };
}
