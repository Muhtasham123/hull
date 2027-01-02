import { needEngineData } from '../../data/engine-data';
import type { ShellCommand } from '../../types/command';
import { planUnsupported } from '../docker/errors';
import { planShellResult, ShellOutput } from '../shell-output';

const HELP_HEADING = [
  'GNU bash, version 5.2.21(1)-release (x86_64-pc-linux-gnu)',
  "These shell commands are defined internally.  Type `help' to see this list.",
  "Type `help name' to find out more about the function `name'.",
  "Use `info bash' to find out more about the shell in general.",
  "Use `man -k' or `info' to find out more about commands not in this list.",
  '',
  'A star (*) next to a name means that the command is disabled.',
  '',
];

/** The recording shows enough of each entry for terminals up to this wide. */
const WIDEST_KNOWN_TERMINAL = 160;

export const helpCommand: ShellCommand = {
  name: 'help',
  plan: (words, context) => {
    if (words.length > 0 || context.terminalColumns > WIDEST_KNOWN_TERMINAL) {
      return planUnsupported(context.machine, ['help', ...words].join(' '));
    }
    const output = new ShellOutput();
    output.out(
      [
        ...HELP_HEADING,
        ...needEngineData('other-commands').formatBashHelp(context.terminalColumns),
      ].join('\n') + '\n',
    );
    return planShellResult(context.machine, { output, exitCode: 0, title: 'Show shell help' });
  },
};
