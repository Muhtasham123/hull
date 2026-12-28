import type { ShellCommandContext } from '../../types/command';
import type { CommandPlan } from '../../types/plan';
import { planUnsupported } from '../docker/errors';
import { planShellResult, ShellOutput } from '../shell-output';
import { joinAsLines, linesOf, readInput } from './read-input';

const DEFAULT_LINE_COUNT = 10;

/**
 * Plans "head" and "tail": "-n 2" or, for head, "-2". With no count they keep ten
 * lines, as GNU does.
 */
export function planLineFilter(
  name: 'head' | 'tail',
  words: readonly string[],
  context: ShellCommandContext,
  pick: (lines: readonly string[], count: number) => readonly string[],
): CommandPlan {
  const parsed = readLineCount(name, words);
  if (parsed === null) {
    return planUnsupported(context.machine, [name, ...words].join(' '));
  }
  const input = readInput(name, parsed.files, context);
  if (input.kind === 'unsupported' || parsed.files.length > 1) {
    const what = input.kind === 'unsupported' ? input.what : [name, ...words].join(' ');
    return planUnsupported(context.machine, what);
  }
  const lines = input.inputs.flatMap((named) => linesOf(named.text));
  const output = new ShellOutput();
  output.out(joinAsLines(pick(lines, parsed.count)));
  return planShellResult(context.machine, { output, exitCode: 0, title: `Keep lines (${name})` });
}

interface LineCount {
  count: number;
  files: string[];
}

function readLineCount(name: 'head' | 'tail', words: readonly string[]): LineCount | null {
  let count = DEFAULT_LINE_COUNT;
  const files: string[] = [];
  for (let index = 0; index < words.length; index += 1) {
    const word = words[index] ?? '';
    if (word === '-n') {
      const value = parseCount(words[index + 1]);
      if (value === null) {
        return null;
      }
      count = value;
      index += 1;
      continue;
    }
    if (name === 'head' && /^-\d+$/.test(word)) {
      count = Number(word.slice(1));
      continue;
    }
    if (word.startsWith('-')) {
      return null;
    }
    files.push(word);
  }
  return { count, files };
}

function parseCount(text: string | undefined): number | null {
  return text !== undefined && /^\d+$/.test(text) ? Number(text) : null;
}
