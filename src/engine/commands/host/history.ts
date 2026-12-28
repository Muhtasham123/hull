import type { ShellCommand, ShellCommandContext } from '../../types/command';
import type { CommandPlan } from '../../types/plan';
import { planUnsupported } from '../docker/errors';
import { planShellResult, ShellOutput } from '../shell-output';

/*
 * bash's "history" on the student's computer. Copied from docs/real-output/05-shells.md:
 * Ubuntu's .bashrc sets HISTCONTROL=ignoreboth and HISTSIZE=1000, so a line that
 * starts with a space, or repeats the line before it, is not remembered.
 */

/** HISTSIZE in Ubuntu's .bashrc: bash keeps this many lines, and their numbers go on. */
const REMEMBERED_LINES = 1000;
/** The options bash's history has, which the simulator does not run. */
const REAL_OPTION_LETTERS = 'cdanrwps';
const USAGE =
  'history: usage: history [-c] [-d offset] [n] or history -anrw [filename] or history -ps arg [arg...]';

/** The lines bash remembers from the typed ones, oldest first, under HISTCONTROL=ignoreboth. */
export function rememberLines(typedLines: readonly string[]): string[] {
  const remembered: string[] = [];
  for (const line of typedLines) {
    if (line.trim() === '' || line.startsWith(' ') || line === remembered.at(-1)) {
      continue;
    }
    remembered.push(line);
  }
  return remembered;
}

export const historyCommand: ShellCommand = {
  name: 'history',
  plan: (words, context) => planHistory(words, context),
};

function planHistory(words: readonly string[], context: ShellCommandContext): CommandPlan {
  const [first, ...rest] = words;
  if (first?.startsWith('-') === true) {
    return planOption(first, words, context);
  }
  if (first !== undefined && !/^\d+$/.test(first)) {
    return fail(context, [`bash: history: ${first}: numeric argument required`], 1);
  }
  if (rest.length > 0) {
    return fail(context, ['bash: history: too many arguments'], 1);
  }
  const output = new ShellOutput();
  for (const line of listedLines(context.history, first)) {
    output.out(`${line}\n`);
  }
  return planShellResult(context.machine, {
    output,
    exitCode: 0,
    title: 'List typed lines',
    narration: 'bash numbers the lines typed in this terminal, oldest first.',
  });
}

/** "-z" is not an option of history at all; a real option such as "-c" is not simulated. */
function planOption(
  option: string,
  words: readonly string[],
  context: ShellCommandContext,
): CommandPlan {
  const letter = option.slice(1);
  if (letter.length === 1 && letter !== '-' && !REAL_OPTION_LETTERS.includes(letter)) {
    return fail(context, [`bash: history: ${option}: invalid option`, USAGE], 2);
  }
  return planUnsupported(context.machine, ['history', ...words].join(' '));
}

/** Lines such as "    3  history", the last ones only when a count is given. */
function listedLines(history: readonly string[], count: string | undefined): string[] {
  const firstKept = Math.max(0, history.length - REMEMBERED_LINES);
  const numbered = history.map((line, index) => `${String(index + 1).padStart(5)}  ${line}`);
  const kept = numbered.slice(firstKept);
  if (count === undefined) {
    return kept;
  }
  const shown = Number(count);
  return shown === 0 ? [] : kept.slice(-shown);
}

function fail(context: ShellCommandContext, lines: readonly string[], exitCode: number) {
  const output = new ShellOutput();
  for (const line of lines) {
    output.error(line);
  }
  return planShellResult(context.machine, { output, exitCode, title: 'history' });
}
