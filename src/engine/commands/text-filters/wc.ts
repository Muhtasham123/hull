import type { ShellCommand } from '../../types/command';
import { planUnsupported } from '../docker/errors';
import { planShellResult, ShellOutput } from '../shell-output';
import { readInput } from './read-input';

/** Only "wc -l" is simulated. It counts newline characters, as the real one does. */
export const wcCommand: ShellCommand = {
  name: 'wc',
  plan: (words, context) => {
    const [option, ...typedFiles] = words;
    if (option !== '-l' || typedFiles.length > 1) {
      return planUnsupported(context.machine, ['wc', ...words].join(' '));
    }
    const input = readInput('wc', typedFiles, context);
    if (input.kind === 'unsupported') {
      return planUnsupported(context.machine, input.what);
    }
    const output = new ShellOutput();
    for (const named of input.inputs) {
      const count = named.text.split('\n').length - 1;
      output.out(named.name === null ? `${count}\n` : `${count} ${named.name}\n`);
    }
    return planShellResult(context.machine, { output, exitCode: 0, title: 'Count lines' });
  },
};
