import { applyEvents, createMachine, planLine } from '@/engine';
import type { CommandPlan, Machine } from '@/engine';

export const TEST_NOW_MS = Date.UTC(2027, 0, 1);

export interface PlayedLine {
  plan: CommandPlan;
  /** The machine before the line, and then after each step. */
  snapshots: Machine[];
}

/** Types lines one after the other, so that a test draws a machine that really can exist. */
export class LinePlayer {
  machine: Machine = createMachine('test', TEST_NOW_MS);
  nowMs = TEST_NOW_MS;

  play(line: string): PlayedLine {
    const plan = planLine(line, this.machine, this.nowMs, { terminalColumns: 80, history: [] });
    const snapshots = [this.machine];
    for (const step of plan.steps) {
      this.machine = applyEvents(this.machine, step.events);
      this.nowMs += step.durationMs;
      snapshots.push(this.machine);
    }
    return { plan, snapshots };
  }
}

export function machineAfter(...lines: string[]): Machine {
  const player = new LinePlayer();
  lines.forEach((line) => player.play(line));
  return player.machine;
}
