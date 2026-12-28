import type { ShellCommand } from '../../types/command';
import { planUnsupported } from '../docker/errors';
import { planShellResult, ShellOutput } from '../shell-output';
import { joinAsLines, linesOf, readInput } from './read-input';

/** Drops a line that repeats the line just before it. */
export const uniqCommand: ShellCommand = {
  name: 'uniq',
  plan: (words, context) => {
    if (words.some((word) => word.startsWith('-')) || words.length > 1) {
      return planUnsupported(context.machine, ['uniq', ...words].join(' '));
    }
    const input = readInput('uniq', words, context);
    if (input.kind === 'unsupported') {
      return planUnsupported(context.machine, input.what);
    }
    const lines = input.inputs.flatMap((named) => linesOf(named.text));
    const kept = lines.filter((line, index) => index === 0 || line !== lines[index - 1]);
    const output = new ShellOutput();
    output.out(joinAsLines(kept));
    return planShellResult(context.machine, { output, exitCode: 0, title: 'Drop repeated lines' });
  },
};
