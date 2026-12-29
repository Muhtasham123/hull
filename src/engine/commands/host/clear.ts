import type { ShellCommand } from '../../types/command';
import { planUnsupported } from '../docker/errors';
import { createLine, PlanBuilder } from '../../plan/plan-builder';

/** What "clear" printed in the recording: cursor home, clear the screen, clear scrollback. */
const CLEAR_SCREEN = '\u001b[H\u001b[2J\u001b[3J';

export const clearCommand: ShellCommand = {
  name: 'clear',
  plan: (words, context) => {
    if (words.length > 0) {
      return planUnsupported(context.machine, ['clear', ...words].join(' '));
    }
    const builder = new PlanBuilder(context.machine);
    builder.addStep({
      title: 'Clear the screen',
      output: [{ ...createLine(CLEAR_SCREEN), hasNewline: false, controlsScreen: true }],
    });
    return builder.succeed();
  },
};
