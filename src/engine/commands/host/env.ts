import type { ShellCommand } from '../../types/command';
import { planUnsupported } from '../docker/errors';
import { planShellResult, ShellOutput } from '../shell-output';
import { inBashExportOrder } from './bash-environment';

/** bash sets "_" to the program it runs, after every exported variable. */
const ENV_PROGRAM_PATH = '/usr/bin/env';

export const envCommand: ShellCommand = {
  name: 'env',
  plan: (words, context) => {
    if (words.length > 0 || context.tools !== 'gnu') {
      return planUnsupported(context.machine, ['env', ...words].join(' '));
    }
    const lines = inBashExportOrder(Object.keys(context.env)).map(
      (name) => `${name}=${context.env[name] ?? ''}`,
    );
    const output = new ShellOutput();
    output.out([...lines, `_=${ENV_PROGRAM_PATH}`].join('\n') + '\n');
    return planShellResult(context.machine, { output, exitCode: 0, title: 'Print environment' });
  },
};
