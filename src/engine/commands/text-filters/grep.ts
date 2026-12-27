import type { ShellCommand } from '../../types/command';
import { planUnsupported } from '../docker/errors';
import { planShellResult, ShellOutput } from '../shell-output';
import { readShortFlags } from '../short-flags';
import { joinAsLines, linesOf, readInput } from './read-input';

const NO_PATTERN_USAGE = [
  'Usage: grep [OPTION]... PATTERNS [FILE]...',
  "Try 'grep --help' for more information.",
];
/** GNU grep exits with 1 when no line matched and 2 on an error. */
const NO_MATCH_EXIT_CODE = 1;
const ERROR_EXIT_CODE = 2;

export const grepCommand: ShellCommand = {
  name: 'grep',
  plan: (words, context) => {
    const { flags, operands, unknownOption } = readShortFlags(words, 'ivc');
    if (unknownOption !== null) {
      return planUnsupported(context.machine, `grep ${unknownOption}`);
    }
    const [pattern, ...typedFiles] = operands;
    if (pattern === undefined) {
      const output = new ShellOutput();
      NO_PATTERN_USAGE.forEach((line) => output.error(line));
      return planShellResult(context.machine, {
        output,
        exitCode: ERROR_EXIT_CODE,
        title: 'Search',
      });
    }
    const matcher = basicPatternToRegExp(pattern, flags.has('i'));
    const input = readInput('grep', typedFiles, context);
    if (matcher === null || input.kind === 'unsupported' || typedFiles.length > 1) {
      const what = input.kind === 'unsupported' ? input.what : ['grep', ...words].join(' ');
      return planUnsupported(context.machine, what);
    }
    const isInverted = flags.has('v');
    const lines = input.inputs.flatMap((named) => linesOf(named.text));
    const matching = lines.filter((line) => matcher.test(line) !== isInverted);
    const output = new ShellOutput();
    output.out(flags.has('c') ? `${matching.length}\n` : joinAsLines(matching));
    const exitCode = matching.length > 0 ? 0 : NO_MATCH_EXIT_CODE;
    return planShellResult(context.machine, { output, exitCode, title: 'Search' });
  },
};

/**
 * Turns a basic regular expression into a JavaScript one. Only ".", "*", "^", "$" and
 * plain brackets are simulated. A backslash, which starts GNU's extra operators, gives
 * null so the command says it is not supported.
 */
export function basicPatternToRegExp(pattern: string, ignoresCase: boolean): RegExp | null {
  if (pattern.includes('\\')) {
    return null;
  }
  const source = [...pattern]
    .map((character, index) =>
      keepsMeaning(character, index, pattern) ? character : literal(character),
    )
    .join('');
  try {
    return new RegExp(source, ignoresCase ? 'i' : '');
  } catch {
    return null;
  }
}

/** Characters that mean the same in a basic regular expression and in JavaScript. */
function keepsMeaning(character: string, index: number, pattern: string): boolean {
  if (character === '^') {
    return index === 0;
  }
  if (character === '$') {
    return index === pattern.length - 1;
  }
  return ['.', '*', '[', ']'].includes(character);
}

/** In a basic regular expression these are plain characters; JavaScript needs a backslash. */
function literal(character: string): string {
  return /[{}()|+?^$]/.test(character) ? `\\${character}` : character;
}
