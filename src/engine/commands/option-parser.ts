import { parseMemorySize } from '../format/size';
import type { OptionDefinition, OptionValue, ParsedCommand } from '../types/command';
import type { KnownFlag } from './known-flags';

/*
 * Reads the options of a Docker command the way Docker's flag library (cobra and pflag)
 * does, and gives its exact error text. The texts are in docs/real-output/05-docker-29-recorded.md.
 */

export interface OptionParserInput {
  words: readonly string[];
  options: readonly OptionDefinition[];
  /**
   * Every flag the real command has, read from its help text. Asked only about a flag that is
   * not in "options", because the help texts are loaded on demand.
   */
  readKnownFlags: () => readonly KnownFlag[];
  /** "docker run" and "docker exec" stop reading options at the first argument. */
  stopsAtFirstArgument: boolean;
}

export type OptionParseResult =
  | { kind: 'parsed'; parsed: ParsedCommand }
  | { kind: 'help'; isDeprecatedShorthand: boolean }
  /** A flag error, printed with the usage line. Docker exits with 125. */
  | { kind: 'flag-error'; message: string }
  /** A real Docker flag that this simulator does not handle yet. */
  | { kind: 'unsupported-flag'; flagName: string };

class OptionStop extends Error {
  constructor(readonly result: Exclude<OptionParseResult, { kind: 'parsed' }>) {
    super(result.kind);
  }
}

/** Splits the words after the command path into options and arguments. */
export function parseOptions(input: OptionParserInput): OptionParseResult {
  try {
    return { kind: 'parsed', parsed: new OptionParser(input).read() };
  } catch (error) {
    if (error instanceof OptionStop) {
      return error.result;
    }
    throw error;
  }
}

class OptionParser {
  private readonly arguments: string[] = [];
  private readonly values: Record<string, OptionValue> = {};
  private position = 0;

  constructor(private readonly input: OptionParserInput) {}

  read(): ParsedCommand {
    const { words } = this.input;
    while (this.position < words.length) {
      const word = words[this.position] ?? '';
      this.position += 1;
      if (word === '--') {
        this.arguments.push(...words.slice(this.position));
        break;
      }
      if (word.startsWith('--')) {
        this.readLongFlag(word.slice(2));
      } else if (word.startsWith('-') && word !== '-') {
        this.readShortFlags(word.slice(1));
      } else if (this.input.stopsAtFirstArgument) {
        this.arguments.push(word, ...words.slice(this.position));
        break;
      } else {
        this.arguments.push(word);
      }
    }
    return { arguments: this.arguments, options: this.values };
  }

  private readLongFlag(text: string): void {
    if (text.startsWith('-') || text.startsWith('=')) {
      throw new OptionStop({ kind: 'flag-error', message: `bad flag syntax: --${text}` });
    }
    const [name = '', ...valueParts] = text.split('=');
    const inlineValue = valueParts.length > 0 ? valueParts.join('=') : null;
    if (name === 'help') {
      throw new OptionStop({ kind: 'help', isDeprecatedShorthand: false });
    }
    const option = this.findOption((candidate) => candidate.name === name, name);
    if (option === null) {
      throw new OptionStop({ kind: 'flag-error', message: `unknown flag: --${name}` });
    }
    if (option.kind === 'flag') {
      this.storeValue(option, inlineValue ?? 'true');
      return;
    }
    this.storeValue(option, inlineValue ?? this.takeNextWord(`--${name}`));
  }

  private readShortFlags(letters: string): void {
    for (let index = 0; index < letters.length; index += 1) {
      const letter = letters[index] ?? '';
      if (letter === 'h' && !this.hasShortName('h')) {
        throw new OptionStop({ kind: 'help', isDeprecatedShorthand: true });
      }
      const option = this.findOption((candidate) => candidate.shortName === letter, letter);
      if (option === null) {
        throw new OptionStop({
          kind: 'flag-error',
          message: `unknown shorthand flag: '${letter}' in -${letters}`,
        });
      }
      const rest = letters.slice(index + 1);
      if (option.kind === 'flag') {
        if (rest.startsWith('=')) {
          this.storeValue(option, rest.slice(1));
          return;
        }
        this.storeValue(option, 'true');
        continue;
      }
      // A value flag takes the rest of the word, or the next word, as its value.
      const value = rest.startsWith('=') ? rest.slice(1) : rest;
      this.storeValue(
        option,
        value !== '' ? value : this.takeNextWord(`'${letter}' in -${letter}`),
      );
      return;
    }
  }

  /**
   * Finds a supported option. A real Docker flag that is not supported stops parsing
   * with its own message; anything else returns null and becomes an "unknown flag" error.
   */
  private findOption(
    matches: (option: OptionDefinition | KnownFlag) => boolean,
    typedName: string,
  ): OptionDefinition | null {
    const option = this.input.options.find(matches);
    if (option !== undefined) {
      return option;
    }
    const knownFlag = this.input.readKnownFlags().find(matches);
    if (knownFlag !== undefined) {
      throw new OptionStop({ kind: 'unsupported-flag', flagName: knownFlag.name });
    }
    if (typedName === '') {
      throw new OptionStop({ kind: 'flag-error', message: 'bad flag syntax: --' });
    }
    return null;
  }

  private hasShortName(letter: string): boolean {
    const isSupported = this.input.options.some((option) => option.shortName === letter);
    return isSupported || this.input.readKnownFlags().some((flag) => flag.shortName === letter);
  }

  private takeNextWord(description: string): string {
    const next = this.input.words[this.position];
    if (next === undefined) {
      throw new OptionStop({
        kind: 'flag-error',
        message: `flag needs an argument: ${description}`,
      });
    }
    this.position += 1;
    return next;
  }

  private storeValue(option: OptionDefinition, text: string): void {
    const value = convertValue(option, text);
    if (option.kind === 'list' || option.kind === 'key-value' || option.kind === 'filter') {
      const earlier = this.values[option.name];
      const earlierList = Array.isArray(earlier) ? earlier : [];
      this.values[option.name] = [...earlierList, String(value)];
      return;
    }
    this.values[option.name] = value;
  }
}

/** Converts the text of a flag to its value, or stops with Docker's "invalid argument" error. */
function convertValue(option: OptionDefinition, text: string): boolean | string | number {
  switch (option.kind) {
    case 'flag':
      return readBoolean(option, text);
    case 'number':
      return readInteger(option, text);
    case 'size':
      return readSize(option, text);
    case 'decimal':
      return readDecimal(option, text);
    case 'filter':
      if (!text.includes('=')) {
        throw invalidArgument(option, text, 'bad format of filter (expected name=value)');
      }
      return text;
    case 'text':
    case 'list':
    case 'key-value':
      return text;
  }
}

function readBoolean(option: OptionDefinition, text: string): boolean {
  // These are the spellings Go's strconv.ParseBool accepts.
  if (['1', 't', 'T', 'true', 'TRUE', 'True'].includes(text)) {
    return true;
  }
  if (['0', 'f', 'F', 'false', 'FALSE', 'False'].includes(text)) {
    return false;
  }
  throw invalidArgument(option, text, `strconv.ParseBool: parsing "${text}": invalid syntax`);
}

function readInteger(option: OptionDefinition, text: string): number {
  if (!/^[+-]?\d+$/.test(text)) {
    throw invalidArgument(option, text, `strconv.ParseInt: parsing "${text}": invalid syntax`);
  }
  return Number(text);
}

function readSize(option: OptionDefinition, text: string): number {
  const sizeBytes = parseMemorySize(text);
  if (sizeBytes === null) {
    throw invalidArgument(option, text, `invalid size: '${text}'`);
  }
  return sizeBytes;
}

function readDecimal(option: OptionDefinition, text: string): number {
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(text)) {
    throw invalidArgument(option, text, `failed to parse ${text} as a rational number`);
  }
  return Number(text);
}

function invalidArgument(option: OptionDefinition, text: string, reason: string): OptionStop {
  return new OptionStop({
    kind: 'flag-error',
    message: `invalid argument "${text}" for "${describeFlag(option)}" flag: ${reason}`,
  });
}

/** Names a flag the way Docker's errors do: "-n, --last" or "--cpus". */
export function describeFlag(option: Pick<OptionDefinition, 'name' | 'shortName'>): string {
  if (option.shortName === undefined) {
    return `--${option.name}`;
  }
  return `-${option.shortName}, --${option.name}`;
}
