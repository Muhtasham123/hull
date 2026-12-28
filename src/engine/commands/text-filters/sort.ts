import { compareInCLocale } from '../../files/file-view';
import type { ShellCommand } from '../../types/command';
import { planUnsupported } from '../docker/errors';
import { planShellResult, ShellOutput } from '../shell-output';
import { joinAsLines, linesOf, readInput } from './read-input';

/** Sorts by character code: the recorded shell had no language set, so it used the C locale. */
export const sortCommand: ShellCommand = {
  name: 'sort',
  plan: (words, context) => {
    if (words.some((word) => word.startsWith('-')) || words.length > 1) {
      return planUnsupported(context.machine, ['sort', ...words].join(' '));
    }
    const input = readInput('sort', words, context);
    if (input.kind === 'unsupported') {
      return planUnsupported(context.machine, input.what);
    }
    const lines = input.inputs.flatMap((named) => linesOf(named.text));
    const output = new ShellOutput();
    output.out(joinAsLines([...lines].sort(compareInCLocale)));
    return planShellResult(context.machine, { output, exitCode: 0, title: 'Sort lines' });
  },
};
