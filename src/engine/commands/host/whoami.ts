import type { ShellCommand } from '../../types/command';
import { planUnsupported } from '../docker/errors';
import { planShellResult, ShellOutput } from '../shell-output';

export const whoamiCommand: ShellCommand = {
  name: 'whoami',
  plan: (words, context) => {
    if (words.length > 0) {
      return planUnsupported(context.machine, ['whoami', ...words].join(' '));
    }
    const output = new ShellOutput();
    output.out(`${context.user}\n`);
    return planShellResult(context.machine, { output, exitCode: 0, title: 'Print user' });
  },
};
