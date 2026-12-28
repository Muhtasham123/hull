/*
 * Splits one shell line into words and operators, the way Bash does before it runs anything.
 * Quotes and escapes are resolved here; variables and $(...) are kept as parts of a word so
 * that expansion can decide later how to split them.
 */

export type WordPart =
  | { kind: 'text'; text: string; isQuoted: boolean }
  | { kind: 'variable'; name: string; isQuoted: boolean }
  | { kind: 'substitution'; source: string; isQuoted: boolean }
  | { kind: 'tilde' };

export interface Word {
  parts: WordPart[];
}

/** ";;" ends a branch of "case", which the simulator lacks, so it is always unexpected. */
export type ControlOperator = '&&' | '||' | '|' | ';' | ';;' | 'newline';

export type Token =
  | { kind: 'word'; word: Word }
  | { kind: 'operator'; operator: ControlOperator }
  | { kind: 'redirect'; fileDescriptor: 1 | 2; isAppend: boolean; duplicatesStdout: boolean };

export type TokenizeResult =
  | { kind: 'tokens'; tokens: Token[] }
  /** The line stops inside a quote, a $(...) or after a backslash, so Bash would wait for more. */
  | { kind: 'incomplete'; missing: 'single-quote' | 'double-quote' | 'parenthesis' | 'line' }
  /** Valid Bash that the simulator does not handle, such as "<" or a background "&". */
  | { kind: 'unsupported'; feature: string };

const VARIABLE_START = /[A-Za-z_]/;
const VARIABLE_CHARACTER = /[A-Za-z0-9_]/;
const SPECIAL_VARIABLES = new Set(['?', '$', '#', '0']);
const WHITESPACE = new Set([' ', '\t']);

/** Raised inside the tokenizer to stop at the first problem; never leaves this file. */
class TokenizeStop extends Error {
  constructor(readonly result: Exclude<TokenizeResult, { kind: 'tokens' }>) {
    super(result.kind);
  }
}

export function tokenizeLine(line: string): TokenizeResult {
  try {
    return { kind: 'tokens', tokens: new Tokenizer(line).readAll() };
  } catch (error) {
    if (error instanceof TokenizeStop) {
      return error.result;
    }
    throw error;
  }
}

class Tokenizer {
  private position = 0;
  private readonly tokens: Token[] = [];
  private parts: WordPart[] = [];
  private isInWord = false;

  constructor(private readonly line: string) {}

  readAll(): Token[] {
    while (this.position < this.line.length) {
      this.readNext();
    }
    this.finishWord();
    return this.tokens;
  }

  private readNext(): void {
    const character = this.peek();
    if (WHITESPACE.has(character)) {
      this.finishWord();
      this.position += 1;
      return;
    }
    if (character === '\\') {
      this.readBackslash();
      return;
    }
    if (character === '#' && !this.isInWord) {
      this.skipComment();
      return;
    }
    if (this.tryReadOperator()) {
      return;
    }
    this.readWordCharacter(character);
  }

  private readWordCharacter(character: string): void {
    if (character === "'") {
      this.readSingleQuoted();
      return;
    }
    if (character === '"') {
      this.readDoubleQuoted();
      return;
    }
    if (character === '$') {
      this.readDollar({ isQuoted: false });
      return;
    }
    if (character === '`') {
      throw new TokenizeStop({ kind: 'unsupported', feature: 'backquote command substitution' });
    }
    if (character === '~' && !this.isInWord && this.isTildeEnd(this.position + 1)) {
      this.addPart({ kind: 'tilde' });
      this.position += 1;
      return;
    }
    this.addText(character, { isQuoted: false });
    this.position += 1;
  }

  private readBackslash(): void {
    const next = this.line[this.position + 1];
    if (next === undefined) {
      throw new TokenizeStop({ kind: 'incomplete', missing: 'line' });
    }
    this.position += 2;
    // A backslash before a line break joins the two lines, as in a pasted multi-line command.
    if (next === '\n') {
      return;
    }
    this.addText(next, { isQuoted: true });
  }

  private skipComment(): void {
    while (this.position < this.line.length && this.peek() !== '\n') {
      this.position += 1;
    }
  }

  // eslint-disable-next-line complexity -- one flat list of Bash operators reads best as such
  private tryReadOperator(): boolean {
    const character = this.peek();
    const next = this.line[this.position + 1] ?? '';
    if (character === '&' && next === '&') {
      return this.addOperator('&&', 2);
    }
    if (character === '|' && next === '|') {
      return this.addOperator('||', 2);
    }
    if (character === '|') {
      return this.addOperator('|', 1);
    }
    if (character === ';') {
      return next === ';' ? this.addOperator(';;', 2) : this.addOperator(';', 1);
    }
    if (character === '\n') {
      return this.addOperator('newline', 1);
    }
    if (character === '>') {
      this.readRedirect();
      return true;
    }
    if (character === '&' && next === '>') {
      throw new TokenizeStop({ kind: 'unsupported', feature: 'the &> redirection' });
    }
    if (character === '&') {
      throw new TokenizeStop({
        kind: 'unsupported',
        feature: 'running a command in the background with &',
      });
    }
    if (character === '<') {
      throw new TokenizeStop({ kind: 'unsupported', feature: 'reading input with <' });
    }
    if (character === '(' || character === ')') {
      throw new TokenizeStop({ kind: 'unsupported', feature: 'subshells with ( )' });
    }
    return false;
  }

  private addOperator(operator: ControlOperator, length: number): boolean {
    this.finishWord();
    this.tokens.push({ kind: 'operator', operator });
    this.position += length;
    return true;
  }

  /** Reads ">", ">>", "2>", "2>>" and "2>&1". A lone 1 or 2 just before ">" names the stream. */
  private readRedirect(): void {
    const fileDescriptor = this.takeFileDescriptorWord();
    this.finishWord();
    this.position += 1;
    const isAppend = this.peek() === '>';
    if (isAppend) {
      this.position += 1;
    }
    const duplicatesStdout = !isAppend && this.line.startsWith('&1', this.position);
    if (duplicatesStdout) {
      if (fileDescriptor !== 2) {
        throw new TokenizeStop({ kind: 'unsupported', feature: 'this kind of >& redirection' });
      }
      this.position += 2;
    } else if (this.peek() === '&') {
      throw new TokenizeStop({ kind: 'unsupported', feature: 'this kind of >& redirection' });
    }
    this.tokens.push({ kind: 'redirect', fileDescriptor, isAppend, duplicatesStdout });
  }

  private takeFileDescriptorWord(): 1 | 2 {
    const onlyPart = this.parts.length === 1 ? this.parts[0] : undefined;
    const isBareDigit =
      onlyPart?.kind === 'text' &&
      !onlyPart.isQuoted &&
      (onlyPart.text === '1' || onlyPart.text === '2');
    if (!isBareDigit) {
      return 1;
    }
    this.parts = [];
    this.isInWord = false;
    return onlyPart.text === '2' ? 2 : 1;
  }

  private readSingleQuoted(): void {
    const end = this.line.indexOf("'", this.position + 1);
    if (end === -1) {
      throw new TokenizeStop({ kind: 'incomplete', missing: 'single-quote' });
    }
    this.addText(this.line.slice(this.position + 1, end), { isQuoted: true });
    this.position = end + 1;
  }

  private readDoubleQuoted(): void {
    this.position += 1;
    // An empty "" still makes a word, so mark the word as started.
    this.addText('', { isQuoted: true });
    while (this.position < this.line.length) {
      const character = this.peek();
      if (character === '"') {
        this.position += 1;
        return;
      }
      this.readDoubleQuotedCharacter(character);
    }
    throw new TokenizeStop({ kind: 'incomplete', missing: 'double-quote' });
  }

  private readDoubleQuotedCharacter(character: string): void {
    if (character === '\\') {
      const next = this.line[this.position + 1] ?? '';
      // Inside double quotes a backslash only escapes these characters, as in Bash.
      if ('"\\$`'.includes(next) && next !== '') {
        this.addText(next, { isQuoted: true });
        this.position += 2;
        return;
      }
      if (next === '\n') {
        this.position += 2;
        return;
      }
    }
    if (character === '$') {
      this.readDollar({ isQuoted: true });
      return;
    }
    if (character === '`') {
      throw new TokenizeStop({ kind: 'unsupported', feature: 'backquote command substitution' });
    }
    this.addText(character, { isQuoted: true });
    this.position += 1;
  }

  private readDollar(quoting: { isQuoted: boolean }): void {
    const next = this.line[this.position + 1] ?? '';
    if (next === '(') {
      this.readSubstitution(quoting);
      return;
    }
    if (next === '{') {
      this.readBracedVariable(quoting);
      return;
    }
    if (SPECIAL_VARIABLES.has(next)) {
      this.addPart({ kind: 'variable', name: next, isQuoted: quoting.isQuoted });
      this.position += 2;
      return;
    }
    if (!VARIABLE_START.test(next)) {
      // A dollar sign that starts nothing is just a character.
      this.addText('$', quoting);
      this.position += 1;
      return;
    }
    let end = this.position + 1;
    while (end < this.line.length && VARIABLE_CHARACTER.test(this.line[end] ?? '')) {
      end += 1;
    }
    this.addPart({
      kind: 'variable',
      name: this.line.slice(this.position + 1, end),
      isQuoted: quoting.isQuoted,
    });
    this.position = end;
  }

  private readBracedVariable(quoting: { isQuoted: boolean }): void {
    const end = this.line.indexOf('}', this.position + 2);
    if (end === -1) {
      throw new TokenizeStop({ kind: 'incomplete', missing: 'line' });
    }
    const name = this.line.slice(this.position + 2, end);
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name) && !SPECIAL_VARIABLES.has(name)) {
      throw new TokenizeStop({ kind: 'unsupported', feature: `the expansion \${${name}}` });
    }
    this.addPart({ kind: 'variable', name, isQuoted: quoting.isQuoted });
    this.position = end + 1;
  }

  private readSubstitution(quoting: { isQuoted: boolean }): void {
    const start = this.position + 2;
    const end = findClosingParenthesis(this.line, start);
    if (end === -1) {
      throw new TokenizeStop({ kind: 'incomplete', missing: 'parenthesis' });
    }
    this.addPart({
      kind: 'substitution',
      source: this.line.slice(start, end),
      isQuoted: quoting.isQuoted,
    });
    this.position = end + 1;
  }

  private isTildeEnd(index: number): boolean {
    const character = this.line[index];
    return (
      character === undefined ||
      character === '/' ||
      WHITESPACE.has(character) ||
      character === '\n'
    );
  }

  private addText(text: string, quoting: { isQuoted: boolean }): void {
    const last = this.parts.at(-1);
    if (last?.kind === 'text' && last.isQuoted === quoting.isQuoted) {
      last.text += text;
    } else {
      this.parts.push({ kind: 'text', text, isQuoted: quoting.isQuoted });
    }
    this.isInWord = true;
  }

  private addPart(part: WordPart): void {
    this.parts.push(part);
    this.isInWord = true;
  }

  private finishWord(): void {
    if (!this.isInWord) {
      return;
    }
    this.tokens.push({ kind: 'word', word: { parts: this.parts } });
    this.parts = [];
    this.isInWord = false;
  }

  private peek(): string {
    return this.line[this.position] ?? '';
  }
}

/**
 * Finds the ")" that ends a "$(" starting at "start", skipping quoted text and nested
 * parentheses. Returns -1 when the line ends first.
 */
function findClosingParenthesis(line: string, start: number): number {
  let depth = 1;
  let quote: "'" | '"' | null = null;
  for (let index = start; index < line.length; index += 1) {
    const character = line[index];
    if (quote !== null) {
      if (character === '\\' && quote === '"') {
        index += 1;
      } else if (character === quote) {
        quote = null;
      }
      continue;
    }
    if (character === "'" || character === '"') {
      quote = character;
    } else if (character === '\\') {
      index += 1;
    } else if (character === '(') {
      depth += 1;
    } else if (character === ')') {
      depth -= 1;
      if (depth === 0) {
        return index;
      }
    }
  }
  return -1;
}
