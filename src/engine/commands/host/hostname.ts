import type { ShellCommand } from '../../types/command';
import { planUnsupported } from '../docker/errors';
import { planShellResult, ShellOutput } from '../shell-output';

export const hostnameCommand: ShellCommand = {
  name: 'hostname',
  plan: (words, context) => {
    if (words.length > 0) {
      return planUnsupported(context.machine, ['hostname', ...words].join(' '));
    }
    const output = new ShellOutput();
    output.out(`${context.hostname}\n`);
    return planShellResult(context.machine, { output, exitCode: 0, title: 'Print computer name' });
  },
};
