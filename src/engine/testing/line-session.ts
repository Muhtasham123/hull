import { joinLines } from '../commands/shell-output';
import { planLine } from '../plan/plan-line';
import { applyEvents } from '../state/apply-event';
import { createMachine } from '../state/create-machine';
import type { Machine } from '../types/machine';
import type { Attachment, CommandPlan, ExecutionStep, InterruptTarget } from '../types/plan';
import { planElapsedTime } from '../plan/plan-elapsed-time';
import { planInterrupt } from '../plan/plan-interrupt';
import { planWhileAttached } from '../plan/plan-while-attached';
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

/** A line that is still playing, as after "runUntil". */
interface RunningLine {
  plan: CommandPlan;
  stepsLeft: ExecutionStep[];
  target: InterruptTarget;
}

/** Types whole lines into the simulated terminal, as the student does. */
export class LineSession {
  machine: Machine;
  nowMs: number;
  terminalColumns: number;
  /** Every line typed so far, oldest first, which bash's "history" lists. */
  readonly typedLines: string[] = [];
  private runningLine: RunningLine | null = null;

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
    const rest = this.waitForEnd(plan.attachment);
    const output = [...plan.steps, ...(rest?.steps ?? [])].flatMap((step) => step.output);
    const { exitCode } = rest ?? plan;
    return { plan, text: joinLines(output), lines: showOnScreen(output), exitCode };
  }

  /** The prompt comes back when a container in the foreground ends by itself, as on the site. */
  private waitForEnd(attachment: Attachment | null): CommandPlan | null {
    if (attachment?.kind !== 'foreground-container') {
      return null;
    }
    const [containerId = ''] = attachment.containerIds;
    const plannedExit = this.machine.containers[containerId]?.plannedExit ?? null;
    if (plannedExit === null) {
      return null;
    }
    const plan = this.waitAttached(attachment, Math.max(0, plannedExit.atMs - this.nowMs));
    plan?.steps.forEach((step) => {
      this.play(step.events);
    });
    return plan;
  }

  /**
   * Plays the line up to the middle of the step that keeps the terminal busy after "text"
   * was printed. Of a "docker run", only the steps that show the container count. Returns
   * what was printed so far.
   */
  runUntil(line: string, text: string): string[] {
    const plan = planLine(line, this.machine, this.nowMs, {
      terminalColumns: this.terminalColumns,
      history: this.typedLines,
    });
    this.typedLines.push(line);
    const printed: string[] = [];
    for (const [index, step] of plan.steps.entries()) {
      this.play(step.events);
      printed.push(...step.output.map((outputLine) => outputLine.text));
      const isBusy = step.durationMs > 0 && printed.join('\n').includes(text);
      if (isBusy && (step.attachment !== null || !line.startsWith('docker run'))) {
        this.nowMs += Math.floor(step.durationMs / 2);
        const target = step.attachment ?? { kind: 'command' };
        this.runningLine = { plan, stepsLeft: plan.steps.slice(index + 1), target };
        return printed;
      }
      this.nowMs += step.durationMs;
    }
    this.runningLine = { plan, stepsLeft: [], target: plan.attachment ?? { kind: 'prompt' } };
    return printed;
  }

  /** What holds the terminal after "runUntil", or null at the prompt and for a plain command. */
  get attachment(): Attachment | null {
    const target = this.runningLine?.target;
    return target === undefined || target.kind === 'prompt' || target.kind === 'command'
      ? null
      : target;
  }

  /** Ctrl+C. Without a running line it is pressed at the prompt. */
  pressControlC(): { printed: string[]; exitCode: number; goesOn: boolean } {
    const target = this.runningLine?.target ?? { kind: 'prompt' };
    const plan = planInterrupt(target, this.machine, this.nowMs);
    for (const step of plan.steps) {
      this.play(step.events);
      this.nowMs += step.durationMs;
    }
    if (plan.attachment !== null && this.runningLine !== null) {
      this.runningLine.target = plan.attachment;
    } else {
      this.runningLine = null;
    }
    const printed = plan.steps.flatMap((step) => step.output.map((outputLine) => outputLine.text));
    return { printed, exitCode: plan.exitCode, goesOn: plan.attachment !== null };
  }

  /** Lets the rest of a line play that Ctrl+C did not end. */
  finishLine(): { printed: string[]; exitCode: number } {
    const { runningLine } = this;
    if (runningLine === null) {
      throw new Error('No line is running.');
    }
    this.runningLine = null;
    for (const step of runningLine.stepsLeft) {
      this.play(step.events);
      this.nowMs += step.durationMs;
    }
    const printed = runningLine.stepsLeft.flatMap((step) => step.output.map(({ text }) => text));
    return { printed, exitCode: runningLine.plan.exitCode };
  }

  private play(events: ExecutionStep['events']): void {
    this.machine = applyEvents(this.machine, events);
    assertMachineIsValid(this.machine);
  }

  /** Moves the clock on, as the time between two typed lines, with what happens meanwhile. */
  wait(durationMs: number): void {
    this.nowMs += durationMs;
    this.play(planElapsedTime(this.machine, this.nowMs));
  }

  /** Lets time pass while a command holds the terminal. Returns what it does meanwhile. */
  waitAttached(attachment: Attachment, durationMs: number): CommandPlan | null {
    this.nowMs += durationMs;
    const events = planElapsedTime(this.machine, this.nowMs);
    this.play(events);
    const { machine, nowMs, terminalColumns } = this;
    return planWhileAttached(attachment, { machine, events, nowMs, terminalColumns });
  }

  /** Plays a plan that no typed line made, such as the answer to a question. */
  playPlan(plan: CommandPlan): void {
    for (const step of plan.steps) {
      this.play(step.events);
      this.nowMs += step.durationMs;
    }
  }
}
