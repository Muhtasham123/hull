import type { ShellCommand } from '../../types/command';
import { planUnsupported } from '../docker/errors';
import { planShellResult, ShellOutput } from '../shell-output';

/** Only "-n" is simulated. "-e" and "-E" change how backslashes print, which is not. */
const UNSUPPORTED_OPTIONS = ['-e', '-E'];

export const echoCommand: ShellCommand = {
  name: 'echo',
  plan: (words, context) => {
    const unsupported = words.find((word) => UNSUPPORTED_OPTIONS.includes(word));
    if (unsupported !== undefined) {
      return planUnsupported(context.machine, `echo ${unsupported}`);
    }
    const hasNoNewline = words[0] === '-n';
    const text = (hasNoNewline ? words.slice(1) : words).join(' ');
    const output = new ShellOutput();
    output.out(hasNoNewline ? text : `${text}\n`);
    return planShellResult(context.machine, { output, exitCode: 0, title: 'Print text' });
  },
};
