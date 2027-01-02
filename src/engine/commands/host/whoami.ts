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
    // A user that is only a number, as in "docker run -u 1000".
    if (/^\d+$/.test(context.user)) {
      if (context.tools === 'gnu') {
        return planUnsupported(context.machine, 'whoami for a user without a name');
      }
      output.error(`whoami: unknown uid ${context.user}`);
      return planShellResult(context.machine, { output, exitCode: 1, title: 'Print user' });
    }
    output.out(`${context.user}\n`);
    return planShellResult(context.machine, { output, exitCode: 0, title: 'Print user' });
  },
};
