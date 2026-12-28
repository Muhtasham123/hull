import type { ShellCommand } from '../../types/command';
import { planUnsupported } from '../docker/errors';
import { planShellResult, ShellOutput } from '../shell-output';
import { BASH_HELP_ENTRIES } from './bash-help-entries';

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
    output.out([...HELP_HEADING, ...formatBashHelp(context.terminalColumns)].join('\n') + '\n');
    return planShellResult(context.machine, { output, exitCode: 0, title: 'Show shell help' });
  },
};

/**
 * Two columns, each half the terminal wide, as bash's "help" prints them. bash cuts an
 * entry that does not fit and puts ">" in its last place.
 */
export function formatBashHelp(terminalColumns: number): string[] {
  const columnWidth = Math.floor(terminalColumns / 2);
  const rowCount = Math.ceil(BASH_HELP_ENTRIES.length / 2);
  const rows: string[] = [];
  for (let row = 0; row < rowCount; row += 1) {
    const left = fitEntry(row, columnWidth - 3);
    const right =
      BASH_HELP_ENTRIES[row + rowCount] === undefined
        ? null
        : fitEntry(row + rowCount, columnWidth - 4);
    rows.push(right === null ? left : left.padEnd(columnWidth) + right);
  }
  return rows;
}

/** An entry in "room" characters, with bash's mark for a long one. */
function fitEntry(index: number, room: number): string {
  const entry = BASH_HELP_ENTRIES[index];
  if (entry === undefined) {
    return '';
  }
  const isLong = entry.isCut || entry.text.length >= room;
  return ` ${entry.text.slice(0, room)}${isLong ? '>' : ''}`;
}
