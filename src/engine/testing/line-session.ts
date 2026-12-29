import { joinLines } from '../commands/shell-output';
import { planLine } from '../plan/plan-line';
import { applyEvents } from '../state/apply-event';
import { createMachine } from '../state/create-machine';
import type { Machine } from '../types/machine';
import type { CommandPlan } from '../types/plan';
import { assertMachineIsValid } from './assert-machine-is-valid';
import { showOnScreen } from './docker-session';
import { TEST_NOW_MS, TEST_SEED } from './machine-with';

export interface LineRun {
  plan: CommandPlan;
  /** Everything printed, stdout and stderr in order, as a terminal receives it. */
  text: string;
  /** What is left on the screen, one entry per line. */
  lines: string[];
  exitCode: number;
}

/** Types whole lines into the simulated terminal, as the student does. */
export class LineSession {
  machine: Machine;
  nowMs: number;
  terminalColumns: number;
  /** Every line typed so far, oldest first, which bash's "history" lists. */
  readonly typedLines: string[] = [];

  constructor(
    options: { seed?: string; nowMs?: number; machine?: Machine; terminalColumns?: number } = {},
  ) {
    this.nowMs = options.nowMs ?? TEST_NOW_MS;
    this.machine = options.machine ?? createMachine(options.seed ?? TEST_SEED, this.nowMs);
    this.terminalColumns = options.terminalColumns ?? 80;
  }

  /**
   * Plans the line and plays every step, checking the machine after each one. The clock
   * moves on while the steps play, as it does on the site.
   */
  run(line: string): LineRun {
    const plan = planLine(line, this.machine, this.nowMs, {
      terminalColumns: this.terminalColumns,
      history: this.typedLines,
    });
    this.typedLines.push(line);
    for (const step of plan.steps) {
      this.machine = applyEvents(this.machine, step.events);
      assertMachineIsValid(this.machine);
      this.nowMs += step.durationMs;
    }
    const output = plan.steps.flatMap((step) => step.output);
    return { plan, text: joinLines(output), lines: showOnScreen(output), exitCode: plan.exitCode };
  }

  /** Moves the clock on, as the time between two typed lines. */
  wait(durationMs: number): void {
    this.nowMs += durationMs;
  }
}
