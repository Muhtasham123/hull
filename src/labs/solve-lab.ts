import { applyEvents, planElapsedTime, planLine } from '@/engine';
import { findDoneTasks } from './find-done-tasks';
import type { CommandRecord, LabDefinition } from './lab-types';

/** A student reads before typing the next line, and containers go on in that time. */
const PAUSE_MS = 3000;

/**
 * Runs lines in a lab as the page does, and returns the IDs of the tasks that were done
 * after any step. Without lines it runs the lab's own solution.
 */
export function solveLab(
  lab: LabDefinition,
  nowMs: number,
  lines: readonly string[] = lab.solution,
): Set<string> {
  const startingMachine = lab.createStartingMachine(nowMs);
  const history: CommandRecord[] = [];
  const doneTaskIds = new Set<string>();
  let machine = startingMachine;
  let currentMs = nowMs;

  function noteDoneTasks(): void {
    for (const taskId of findDoneTasks(lab, { machine, startingMachine, history })) {
      doneTaskIds.add(taskId);
    }
  }

  for (const line of lines) {
    const isOnHost = machine.sessions.length === 1;
    const plan = planLine(line, machine, currentMs);
    for (const step of plan.steps) {
      machine = applyEvents(machine, step.events);
      currentMs += step.durationMs;
      noteDoneTasks();
    }
    history.push({ line, exitCode: plan.exitCode, isOnHost });
    currentMs += PAUSE_MS;
    machine = applyEvents(machine, planElapsedTime(machine, currentMs));
    noteDoneTasks();
  }
  return doneTaskIds;
}
