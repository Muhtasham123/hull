import type { Word } from './tokenizer';

const ASSIGNMENT_NAME = /^[A-Za-z_][A-Za-z0-9_]*=/;

/** True for a word such as NAME=web, which the shell reads as setting a variable. */
export function isAssignment(word: Word): boolean {
  const [first] = word.parts;
  return first?.kind === 'text' && !first.isQuoted && ASSIGNMENT_NAME.test(first.text);
}

export function splitAssignment(text: string): { name: string; value: string } {
  const separator = text.indexOf('=');
  return { name: text.slice(0, separator), value: text.slice(separator + 1) };
}
