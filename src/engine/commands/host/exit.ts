import { createLine, PlanBuilder } from '../../plan/plan-builder';
import type { ShellCommand } from '../../types/command';

/**
 * A real "exit" would close the window. The student's shell is part of the page and stays
 * open, so this says so in our own words, as a hint. In a container, SessionShell handles
 * "exit" itself.
 */
export const exitCommand: ShellCommand = {
  name: 'exit',
  plan: (_words, context) => {
    const builder = new PlanBuilder(context.machine);
    const text = 'hint: this is your main shell, so there is nothing to exit.';
    builder.addStep({ title: 'Stay in the shell', output: [createLine(text, 'hint', 'stderr')] });
    return builder.succeed();
  },
};
