import { logLineToOutput } from '../commands/docker/container/logs';
import { needEngineData } from '../data/engine-data';
import type { MachineEvent } from '../types/events';
import type { LogLine, Machine } from '../types/machine';
import type {
  Attachment,
  CommandPlan,
  FollowingLogs,
  ForegroundContainer,
  LiveView,
  OutputLine,
} from '../types/plan';
import { addExitCodeStep } from './exit-code-step';
import { createLine, PlanBuilder } from './plan-builder';
import { KILLED_WITH_CONTAINER_EXIT_CODE } from './plan-elapsed-time';

/*
 * What a command that holds the terminal does while time passes: "docker logs -f" prints
 * new lines, "docker stats" and "top" draw again, and all of them end with their container.
 * The store asks once a second. Texts and exit codes from
 * docs/real-output/19-live-screens.md.
 */

export interface PassedTime {
  /** The machine after the events. */
  machine: Machine;
  /** What planElapsedTime found due since the last time. */
  events: readonly MachineEvent[];
  nowMs: number;
  terminalColumns: number;
}

/**
 * Null when nothing is new. A plan with an attachment prints something and goes on; one
 * without an attachment ends the command.
 */
export function planWhileAttached(attachment: Attachment, passed: PassedTime): CommandPlan | null {
  switch (attachment.kind) {
    case 'question':
    case 'build':
      return null;
    case 'foreground-container':
      return planForeground(attachment, passed);
    case 'following-logs':
      return planFollowing(attachment, passed);
    case 'live-view':
      return planNextFrame(attachment, passed);
  }
}

/** "docker run" ends with the exit code of its container, also when that starts again. */
function planForeground(target: ForegroundContainer, passed: PassedTime): CommandPlan | null {
  const [containerId = ''] = target.containerIds;
  const end = findEnd(containerId, passed.events);
  if (end === null) {
    return showLoop(target, containerId, passed);
  }
  const lines = passed.events.flatMap((event) =>
    event.type === 'container.logged' && event.containerId === containerId
      ? event.lines.map((line) => logLineToOutput(line, false))
      : [],
  );
  return endWith(passed.machine, lines, end.exitCode);
}

/** An endless loop prints its new lines. Any other program printed its lines in its steps. */
function showLoop(
  target: ForegroundContainer,
  containerId: string,
  passed: PassedTime,
): CommandPlan | null {
  if (target.shownUntilMs === null) {
    return null;
  }
  const untilMs = passed.nowMs;
  const lines = linesBetween(passed.machine, containerId, target.shownUntilMs, untilMs);
  return lines.length === 0
    ? null
    : goOnWith(
        passed.machine,
        lines.map((line) => logLineToOutput(line, false)),
        { ...target, shownUntilMs: untilMs },
      );
}

function linesBetween(
  machine: Machine,
  containerId: string,
  afterMs: number,
  untilMs: number,
): LogLine[] {
  const logs = machine.containers[containerId]?.logs ?? [];
  return logs.filter((line) => line.atMs > afterMs && line.atMs <= untilMs);
}

function planFollowing(following: FollowingLogs, passed: PassedTime): CommandPlan | null {
  const { containerId, hasTimestamps, shownUntilMs } = following;
  const end = findEnd(containerId, passed.events);
  const untilMs = end?.atMs ?? passed.nowMs;
  const lines = linesBetween(passed.machine, containerId, shownUntilMs, untilMs).map((line) =>
    logLineToOutput(line, hasTimestamps),
  );
  if (end !== null) {
    return endWith(passed.machine, lines, 0);
  }
  return lines.length === 0
    ? null
    : goOnWith(passed.machine, lines, { ...following, shownUntilMs: untilMs });
}

function planNextFrame(view: LiveView, passed: PassedTime): CommandPlan | null {
  if (view.program === 'top' && findEnd(view.containerId, passed.events) !== null) {
    return endWith(passed.machine, [createLine('')], KILLED_WITH_CONTAINER_EXIT_CODE);
  }
  if (passed.nowMs < view.nextFrameAtMs) {
    return null;
  }
  // The command that opened the view has loaded this.
  const { drawTopFrame, drawStatsFrame } = needEngineData('live-screens');
  const frame = view.program === 'top' ? drawTopFrame(view, passed) : drawStatsFrame(view, passed);
  return goOnWith(passed.machine, frame.output, frame.view);
}

function findEnd(
  containerId: string,
  events: readonly MachineEvent[],
): { atMs: number; exitCode: number } | null {
  for (const event of events) {
    const isEnd = event.type === 'container.exited' || event.type === 'container.restarting';
    if (isEnd && event.containerId === containerId) {
      return { atMs: event.atMs, exitCode: event.exitCode };
    }
  }
  return null;
}

function goOnWith(machine: Machine, output: OutputLine[], attachment: Attachment): CommandPlan {
  const builder = new PlanBuilder(machine);
  builder.addStep({ title: 'Go on', output });
  return builder.succeed(attachment);
}

function endWith(machine: Machine, output: OutputLine[], exitCode: number): CommandPlan {
  const builder = new PlanBuilder(machine);
  if (output.length > 0) {
    builder.addStep({ title: 'Come to the end', output });
  }
  addExitCodeStep(builder, exitCode);
  return { ...builder.succeed(), exitCode };
}
