import { applyEvents } from '../state/apply-event';
import type { MachineEvent } from '../types/events';
import type { Machine } from '../types/machine';
import type { Attachment, CommandPlan, ExecutionStep, OutputLine, OutputTone } from '../types/plan';

export interface StepInput {
  title: string;
  narration?: string | null;
  events?: MachineEvent[];
  output?: OutputLine[];
  durationMs?: number;
  attachment?: Attachment | null;
}

/** Without it the machine view would still explain the step before the error. */
const ERROR_NARRATION = 'The command stopped with an error. The shell says why.';

/**
 * Collects the steps of one command.
 *
 * After each step, "machine" is the machine as it will be at that point, so a handler
 * can create a network in one step and read it back in the next.
 */
export class PlanBuilder {
  private readonly steps: ExecutionStep[] = [];
  private workingMachine: Machine;
  private elapsed = 0;

  constructor(machine: Machine) {
    this.workingMachine = machine;
  }

  get machine(): Machine {
    return this.workingMachine;
  }

  /** How long the steps so far take at 1x speed, so a later event can carry its own time. */
  get elapsedMs(): number {
    return this.elapsed;
  }

  addStep(input: StepInput): void {
    const events = input.events ?? [];
    this.workingMachine = applyEvents(this.workingMachine, events);
    this.steps.push({
      title: input.title,
      narration: input.narration ?? null,
      events,
      output: input.output ?? [],
      durationMs: input.durationMs ?? 0,
      attachment: input.attachment ?? null,
    });
    this.elapsed += input.durationMs ?? 0;
  }

  succeed(attachment: Attachment | null = null): CommandPlan {
    return { steps: this.steps, exitCode: 0, attachment };
  }

  /** Ends the command with an error message, and an optional hint in our own words. */
  fail(message: string, exitCode: number, hint?: string): CommandPlan {
    const output = message.split('\n').map((text) => createLine(text, 'error', 'stderr'));
    if (hint !== undefined) {
      output.push(createLine(`hint: ${hint}`, 'hint', 'stderr'));
    }
    this.addStep({ title: 'Error', narration: hint ?? ERROR_NARRATION, output });
    return { steps: this.steps, exitCode, attachment: null };
  }
}

export function createLine(
  text: string,
  tone: OutputTone = 'normal',
  stream: OutputLine['stream'] = 'stdout',
): OutputLine {
  return { stream, text, tone, replaceKey: null, hasNewline: true };
}
