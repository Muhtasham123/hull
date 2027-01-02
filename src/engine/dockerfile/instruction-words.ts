import type { NameAndValue } from './instruction';

/** Splits at spaces outside quotes. The quotes stay, because variables are filled in later. */
export function splitWords(text: string): string[] {
  const words: string[] = [];
  let word = '';
  let quote: string | null = null;
  for (let index = 0; index < text.length; index += 1) {
    const character = text.charAt(index);
    if (character === '\\' && quote !== "'") {
      word += character + text.charAt(index + 1);
      index += 1;
    } else if (quote === null && /\s/.test(character)) {
      if (word !== '') {
        words.push(word);
      }
      word = '';
    } else {
      quote = nextQuote(quote, character);
      word += character;
    }
  }
  return word === '' ? words : [...words, word];
}

function nextQuote(quote: string | null, character: string): string | null {
  if (character === quote) {
    return null;
  }
  return quote === null && (character === '"' || character === "'") ? character : quote;
}

/** The words of ["npm", "start"], or null for anything that is not a list of texts. */
export function readJsonWords(text: string): string[] | null {
  if (!text.startsWith('[')) {
    return null;
  }
  try {
    const value: unknown = JSON.parse(text);
    const isListOfTexts = Array.isArray(value) && value.every((word) => typeof word === 'string');
    return isListOfTexts ? value : null;
  } catch {
    return null;
  }
}

/** The options in front of the arguments, such as "--from=build", and what follows them. */
export function splitOptions(text: string): { options: NameAndValue[]; rest: string } {
  const options: NameAndValue[] = [];
  let rest = text;
  for (;;) {
    const match = /^--([^\s=]*)(?:=(\S*))?(?:\s+|$)/.exec(rest);
    if (match === null) {
      return { options, rest };
    }
    options.push({ name: match[1] ?? '', value: match[2] ?? null });
    rest = rest.slice(match[0].length);
  }
}
