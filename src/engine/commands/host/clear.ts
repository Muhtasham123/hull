import type { ShellCommand } from '../../types/command';
import { planUnsupported } from '../docker/errors';
import { planShellResult, ShellOutput } from '../shell-output';

/** What "clear" printed in the recording: cursor home, clear the screen, clear scrollback. */
const CLEAR_SCREEN = '\u001b[H\u001b[2J\u001b[3J';

export const clearCommand: ShellCommand = {
  name: 'clear',
  plan: (words, context) => {
    if (words.length > 0) {
      return planUnsupported(context.machine, ['clear', ...words].join(' '));
    }
    const output = new ShellOutput();
    output.out(CLEAR_SCREEN);
    return planShellResult(context.machine, { output, exitCode: 0, title: 'Clear the screen' });
  },
};
