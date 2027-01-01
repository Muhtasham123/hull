import type { ListItem } from './parser';
import type { Word } from './tokenizer';

/*
 * Words that belong to the shell's own language, such as "while" and "if". The simulator
 * runs plain commands only, and one kind of endless loop as the main process of a container
 * (endless-loop.ts). Anything else with these words must say that it is not supported.
 */

const KEYWORDS = new Set([
  'if',
  'then',
  'elif',
  'else',
  'fi',
  'for',
  'while',
  'until',
  'do',
  'done',
  'case',
  'esac',
  'select',
  'function',
  'time',
  '{',
  '}',
  '!',
  '[[',
]);

/** The word as typed, or null when a part is quoted or comes from a variable. */
export function plainTextOf(word: Word | undefined): string | null {
  if (word === undefined) {
    return null;
  }
  let text = '';
  for (const part of word.parts) {
    if (part.kind !== 'text' || part.isQuoted) {
      return null;
    }
    text += part.text;
  }
  return text;
}

/** True when a command of the line starts with a word of the shell's language. */
export function usesKeywords(items: readonly ListItem[]): boolean {
  return items.some((item) =>
    item.pipeline.commands.some((command) => KEYWORDS.has(plainTextOf(command.words[0]) ?? '')),
  );
}
