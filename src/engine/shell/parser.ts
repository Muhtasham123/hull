import { tokenizeLine } from './tokenizer';
import type { Token, Word } from './tokenizer';

/*
 * Turns tokens into the structure Bash runs: a list of pipelines joined by ;, && and ||.
 * Each pipeline is one or more simple commands joined by |.
 */

export interface Redirection {
  fileDescriptor: 1 | 2;
  isAppend: boolean;
  /** Where the stream goes: a file name, or stdout for "2>&1". */
  target: { kind: 'file'; word: Word } | { kind: 'stdout' };
}

export interface SimpleCommand {
  words: Word[];
  redirections: Redirection[];
}

export interface Pipeline {
  commands: SimpleCommand[];
}

export interface ListItem {
  /** When this pipeline runs, judged by the exit code of the one before it. */
  runsWhen: 'always' | 'previous-succeeded' | 'previous-failed';
  pipeline: Pipeline;
}

export type ParseResult =
  | { kind: 'parsed'; items: ListItem[] }
  /** Bash prints "syntax error near unexpected token" with this token. */
  | { kind: 'syntax-error'; unexpectedToken: string }
  | { kind: 'incomplete'; missing: 'single-quote' | 'double-quote' | 'parenthesis' | 'line' }
  | { kind: 'unsupported'; feature: string };

class ParseStop extends Error {
  constructor(readonly result: Exclude<ParseResult, { kind: 'parsed' }>) {
    super(result.kind);
  }
}

/** Parses a whole line. Several lines, as when text is pasted, become one list. */
export function parseLine(line: string): ParseResult {
  const tokenized = tokenizeLine(line);
  if (tokenized.kind !== 'tokens') {
    return tokenized;
  }
  try {
    return { kind: 'parsed', items: new Parser(tokenized.tokens).readList() };
  } catch (error) {
    if (error instanceof ParseStop) {
      return error.result;
    }
    throw error;
  }
}

class Parser {
  private position = 0;

  constructor(private readonly tokens: readonly Token[]) {}

  readList(): ListItem[] {
    const items: ListItem[] = [];
    let runsWhen: ListItem['runsWhen'] = 'always';
    this.skipNewlines();
    while (this.position < this.tokens.length) {
      items.push({ runsWhen, pipeline: this.readPipeline() });
      runsWhen = this.readConnector();
    }
    return items;
  }

  /** Reads what follows a pipeline and says when the next one runs. */
  private readConnector(): ListItem['runsWhen'] {
    const token = this.tokens[this.position];
    if (token === undefined) {
      return 'always';
    }
    if (token.kind !== 'operator') {
      throw new Error('A pipeline always ends at an operator or at the end of the line.');
    }
    if (token.operator === ';;') {
      throw new ParseStop({ kind: 'syntax-error', unexpectedToken: ';;' });
    }
    this.position += 1;
    if (token.operator === '&&' || token.operator === '||') {
      this.skipNewlines();
      this.expectMoreInput();
      return token.operator === '&&' ? 'previous-succeeded' : 'previous-failed';
    }
    this.skipNewlines();
    return 'always';
  }

  private readPipeline(): Pipeline {
    const commands = [this.readSimpleCommand()];
    while (this.isOperator('|')) {
      this.position += 1;
      this.skipNewlines();
      this.expectMoreInput();
      commands.push(this.readSimpleCommand());
    }
    return { commands };
  }

  private readSimpleCommand(): SimpleCommand {
    const words: Word[] = [];
    const redirections: Redirection[] = [];
    for (
      let token = this.tokens[this.position];
      token !== undefined;
      token = this.tokens[this.position]
    ) {
      if (token.kind === 'operator') {
        break;
      }
      this.position += 1;
      if (token.kind === 'word') {
        words.push(token.word);
        continue;
      }
      redirections.push(this.readRedirectionTarget(token));
    }
    if (words.length === 0 && redirections.length === 0) {
      throw new ParseStop({ kind: 'syntax-error', unexpectedToken: this.describeCurrentToken() });
    }
    return { words, redirections };
  }

  private readRedirectionTarget(token: Extract<Token, { kind: 'redirect' }>): Redirection {
    const base = { fileDescriptor: token.fileDescriptor, isAppend: token.isAppend };
    if (token.duplicatesStdout) {
      return { ...base, target: { kind: 'stdout' } };
    }
    const next = this.tokens[this.position];
    if (next?.kind !== 'word') {
      throw new ParseStop({ kind: 'syntax-error', unexpectedToken: this.describeCurrentToken() });
    }
    this.position += 1;
    return { ...base, target: { kind: 'file', word: next.word } };
  }

  /** After &&, || or | Bash waits for the rest of the command on the next line. */
  private expectMoreInput(): void {
    if (this.position >= this.tokens.length) {
      throw new ParseStop({ kind: 'incomplete', missing: 'line' });
    }
  }

  private skipNewlines(): void {
    while (this.isOperator('newline')) {
      this.position += 1;
    }
  }

  private isOperator(operator: string): boolean {
    const token = this.tokens[this.position];
    return token?.kind === 'operator' && token.operator === operator;
  }

  private describeCurrentToken(): string {
    const token = this.tokens[this.position];
    if (token === undefined) {
      return 'newline';
    }
    if (token.kind === 'operator') {
      return token.operator;
    }
    if (token.kind === 'redirect') {
      return describeRedirect(token);
    }
    throw new Error('A word is never an unexpected token.');
  }
}

/**
 * Bash reads the number in front of a redirection as a token of its own, so "ls > 2>&1"
 * stops at "2". Standard error is always written with its number.
 */
function describeRedirect(token: Extract<Token, { kind: 'redirect' }>): string {
  if (token.fileDescriptor === 2) {
    return '2';
  }
  if (token.duplicatesStdout) {
    return '>&';
  }
  return token.isAppend ? '>>' : '>';
}
