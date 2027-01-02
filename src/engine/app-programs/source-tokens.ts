import { NotUnderstood } from './program-tree';

/* Splits a JavaScript or Python file into words, numbers, texts and marks. */

export type Language = 'javascript' | 'python';

export interface SourceToken {
  kind: 'name' | 'number' | 'text' | 'mark' | 'end';
  text: string;
  /** For a text with values in it: plain texts, and between them the source of each value. */
  parts: TextPart[] | null;
  line: number;
  /** How far the token is indented when it is the first on its line, or else null. */
  indent: number | null;
}

export type TextPart = { kind: 'plain'; text: string } | { kind: 'source'; source: string };

const SPACE = /\s+/y;
const COMMENTS: Readonly<Record<Language, RegExp>> = {
  javascript: /\/\/[^\n]*|\/\*[\s\S]*?\*\//y,
  python: /#[^\n]*/y,
};
const NUMBER = /\d[\d_]*(?:\.\d+)?/y;
const NAME = /[A-Za-z_$][\w$]*/y;
const MARK = /=>|===|!==|==|!=|<=|>=|\?\?|\|\||&&|[{}()[\].,;:=+?!<>*-]/y;
const TEXTS: Readonly<Record<Language, RegExp>> = {
  javascript: /'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\[\s\S])*`/y,
  python: /[fbr]?(?:"""[\s\S]*?"""|'''[\s\S]*?'''|'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*")/y,
};

export function readTokens(source: string, language: Language): SourceToken[] {
  const tokens: SourceToken[] = [];
  let position = 0;
  let line = 1;
  let isFirstOnLine = true;
  const take = (pattern: RegExp): string | null => {
    pattern.lastIndex = position;
    const text = pattern.exec(source)?.[0] ?? null;
    position += text?.length ?? 0;
    return text;
  };
  while (position < source.length) {
    const start = position;
    const blank = take(SPACE) ?? take(COMMENTS[language]);
    if (blank !== null) {
      isFirstOnLine ||= blank.includes('\n');
    } else {
      const indent = isFirstOnLine ? start - (source.lastIndexOf('\n', start - 1) + 1) : null;
      tokens.push({ ...takeToken(take, language, line), line, indent });
      isFirstOnLine = false;
    }
    line += source.slice(start, position).split('\n').length - 1;
  }
  return [...tokens, { kind: 'end', text: '', parts: null, line, indent: 0 }];
}

function takeToken(
  take: (pattern: RegExp) => string | null,
  language: Language,
  line: number,
): Pick<SourceToken, 'kind' | 'text' | 'parts'> {
  const typedText = take(TEXTS[language]);
  if (typedText !== null) {
    return { kind: 'text', ...readText(typedText, language) };
  }
  const name = take(NAME);
  if (name !== null) {
    return { kind: 'name', text: name, parts: null };
  }
  const number = take(NUMBER);
  if (number !== null) {
    return { kind: 'number', text: number.replaceAll('_', ''), parts: null };
  }
  const mark = take(MARK);
  if (mark === null) {
    throw new NotUnderstood(line);
  }
  return { kind: 'mark', text: mark, parts: null };
}

function readText(typed: string, language: Language): Pick<SourceToken, 'text' | 'parts'> {
  const prefix = /^[fbr]/.exec(typed)?.[0] ?? '';
  const quoted = typed.slice(prefix.length);
  const quoteLength = language === 'python' && /^("""|''')/.test(quoted) ? 3 : 1;
  const inner = quoted.slice(quoteLength, -quoteLength);
  if (prefix === 'r') {
    return { text: inner, parts: null };
  }
  if (prefix !== 'f' && !typed.startsWith('`')) {
    return { text: readEscapes(inner), parts: null };
  }
  return { text: '', parts: splitAtValues(inner, language) };
}

/** "Hello ${name}!" or "Hello {name}!" as the texts and the values in it. */
function splitAtValues(text: string, language: Language): TextPart[] {
  const value = language === 'javascript' ? /\$\{([^{}]*)\}/ : /\{([^{}]*)\}/;
  return text.split(value).map((part, index) =>
    // split() puts what the group found at every second place.
    index % 2 === 0 ? { kind: 'plain', text: readEscapes(part) } : { kind: 'source', source: part },
  );
}

const ESCAPES: Readonly<Record<string, string>> = { n: '\n', t: '\t', r: '\r', '0': '\0' };

function readEscapes(text: string): string {
  return text.replaceAll(
    /\\(?:u([0-9A-Fa-f]{4})|([\s\S]))/g,
    (_whole, code: string | undefined, character: string | undefined) =>
      code === undefined
        ? (ESCAPES[character ?? ''] ?? character ?? '')
        : String.fromCharCode(Number.parseInt(code, 16)),
  );
}
