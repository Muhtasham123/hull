import type { ShellCommand } from '../../types/command';
import { planUnsupported } from '../docker/errors';
import { planShellResult, ShellOutput } from '../shell-output';

export const pwdCommand: ShellCommand = {
  name: 'pwd',
  plan: (words, context) => {
    if (words.length > 0) {
      return planUnsupported(context.machine, ['pwd', ...words].join(' '));
    }
    const output = new ShellOutput();
    output.out(`${context.currentDirectory}\n`);
    return planShellResult(context.machine, { output, exitCode: 0, title: 'Print directory' });
  },
};
