/*
 * Splits an nginx configuration file into directives, the way nginx does: words up to a ";"
 * or a "{", with "#" for comments. A mistake carries the number of the line that nginx had
 * reached, which is often the one after the mistake.
 */

/** A mistake that ends nginx. The message is nginx's own. */
export class ConfigProblem extends Error {
  constructor(
    message: string,
    readonly level: 'emerg' | 'crit' = 'emerg',
  ) {
    super(message);
  }
}

/** Something valid, or not surely wrong, that the simulator does not know. */
export class UnknownToSimulator extends Error {}

export interface Directive {
  name: string;
  values: string[];
  /** True when "{" ended it, false for ";". */
  opensBlock: boolean;
}

const SPACE = /\s/;
const QUOTES = ['"', "'"];

export class NginxFileReader {
  /** The line nginx has read up to, counted from 1. */
  line = 1;
  private position = 0;

  constructor(
    readonly path: string,
    private readonly text: string,
  ) {}

  /** The next directive, or "end" at the end of the file or of the block. */
  readNext(isInBlock: boolean): Directive | 'end' {
    const words: string[] = [];
    for (;;) {
      this.skipSpaceAndComments();
      const character = this.text[this.position];
      if (character === undefined) {
        return this.endOfFile(words, isInBlock);
      }
      if (character === '}') {
        if (words.length > 0 || !isInBlock) {
          throw this.unexpected('"}"');
        }
        this.position += 1;
        return 'end';
      }
      if (character === ';' || character === '{') {
        const [name, ...values] = words;
        if (name === undefined) {
          throw this.unexpected(`"${character}"`);
        }
        this.position += 1;
        return { name, values, opensBlock: character === '{' };
      }
      words.push(this.readWord(character));
    }
  }

  private endOfFile(words: readonly string[], isInBlock: boolean): 'end' {
    if (words.length > 0) {
      throw this.unexpected('end of file, expecting ";" or "}"');
    }
    if (isInBlock) {
      throw this.unexpected('end of file, expecting "}"');
    }
    return 'end';
  }

  private readWord(first: string): string {
    const isQuoted = QUOTES.includes(first);
    const start = isQuoted ? this.position + 1 : this.position;
    let end = start;
    while (end < this.text.length && !endsWord(this.text, end, isQuoted ? first : null)) {
      const character = this.text[end];
      // A backslash and ${name} have rules of their own, which were not recorded.
      if (character === '\\' || (character === '{' && this.text[end - 1] === '$')) {
        throw new UnknownToSimulator('this way of writing a value in the nginx settings');
      }
      this.line += character === '\n' ? 1 : 0;
      end += 1;
    }
    this.position = isQuoted ? end + 1 : end;
    if (isQuoted) {
      this.checkQuoteIsClosed(end);
    }
    return this.text.slice(start, end);
  }

  private checkQuoteIsClosed(quoteIndex: number): void {
    const after = this.text[quoteIndex + 1];
    const isClosed =
      quoteIndex < this.text.length && (after === undefined || /[\s;{)]/.test(after));
    if (!isClosed) {
      throw new UnknownToSimulator('a quote that is not closed in the nginx settings');
    }
  }

  private skipSpaceAndComments(): void {
    for (;;) {
      const character = this.text[this.position];
      if (character === '#') {
        const lineEnd = this.text.indexOf('\n', this.position);
        this.position = lineEnd === -1 ? this.text.length : lineEnd;
      } else if (character === undefined || !SPACE.test(character)) {
        return;
      } else {
        this.line += character === '\n' ? 1 : 0;
        this.position += 1;
      }
    }
  }

  private unexpected(what: string): ConfigProblem {
    return new ConfigProblem(`unexpected ${what} in ${this.path}:${String(this.line)}`);
  }
}

function endsWord(text: string, index: number, quote: string | null): boolean {
  const character = text[index] ?? '';
  return quote === null ? /[\s;{]/.test(character) : character === quote;
}
