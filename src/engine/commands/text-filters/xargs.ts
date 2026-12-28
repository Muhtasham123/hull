import { applyEvents } from '../../state/apply-event';
import type { ShellCommand, ShellCommandContext } from '../../types/command';
import type { CommandPlan, ExecutionStep } from '../../types/plan';
import { planUnsupported } from '../docker/errors';

/** GNU xargs exits with 123 when a command it ran failed with 1 to 125. */
const SOME_COMMAND_FAILED_EXIT_CODE = 123;

/** Runs a command with the words read from stdin added at the end, "-n N" words at a time. */
export const xargsCommand: ShellCommand = {
  name: 'xargs',
  plan: (words, context) => {
    const parsed = readBatchSize(words);
    if (parsed === null || context.stdin === null || /["'\\]/.test(context.stdin)) {
      return planUnsupported(context.machine, ['xargs', ...words].join(' '));
    }
    const command = parsed.command.length === 0 ? ['echo'] : parsed.command;
    const inputWords = context.stdin.split(/\s+/).filter((word) => word !== '');
    const batches = splitIntoBatches(
      inputWords,
      parsed.batchSize ?? Math.max(1, inputWords.length),
    );
    return runBatches(command, batches, context);
  },
};

function readBatchSize(
  words: readonly string[],
): { batchSize: number | null; command: string[] } | null {
  if (words[0] !== '-n') {
    return words[0]?.startsWith('-') === true ? null : { batchSize: null, command: [...words] };
  }
  const size = Number(words[1]);
  return Number.isInteger(size) && size > 0 ? { batchSize: size, command: words.slice(2) } : null;
}

function splitIntoBatches(words: readonly string[], size: number): string[][] {
  if (words.length === 0) {
    // With nothing to read, GNU xargs still runs the command once.
    return [[]];
  }
  const batches: string[][] = [];
  for (let start = 0; start < words.length; start += size) {
    batches.push(words.slice(start, start + size));
  }
  return batches;
}

function runBatches(
  command: readonly string[],
  batches: readonly string[][],
  context: ShellCommandContext,
): CommandPlan {
  const steps: ExecutionStep[] = [];
  let machine = context.machine;
  let hasFailed = false;
  for (const batch of batches) {
    const plan = context.planWords([...command, ...batch], null, machine);
    steps.push(...plan.steps);
    machine = applyEvents(
      machine,
      plan.steps.flatMap((step) => step.events),
    );
    if (plan.exitCode > 125) {
      return { steps, exitCode: plan.exitCode, attachment: null };
    }
    hasFailed ||= plan.exitCode !== 0;
  }
  return { steps, exitCode: hasFailed ? SOME_COMMAND_FAILED_EXIT_CODE : 0, attachment: null };
}
