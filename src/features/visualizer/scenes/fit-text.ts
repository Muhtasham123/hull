/*
 * How much room text takes in a scene. The font has one width for every letter, so this
 * needs no browser: a scene can be checked for overlapping text in a plain test.
 */

/**
 * The size of all text in a scene, in drawing units. The view is never narrower than
 * 594 px, where a unit is 0.495 px and this is 13 px, the smallest size in docs/05-theme.md.
 */
export const TEXT_SIZE = 26.5;

/** JetBrains Mono: every letter is 0.6 of its size wide. */
const LETTER_WIDTH = TEXT_SIZE * 0.6;

export function measureText(text: string): number {
  return [...text].length * LETTER_WIDTH;
}

/** Cuts text in the middle when it is wider than the room, as in "inspi…moser". */
export function fitText(text: string, room: number): string {
  const letters = [...text];
  const lettersThatFit = Math.max(1, Math.floor(room / LETTER_WIDTH));
  if (letters.length <= lettersThatFit) {
    return text;
  }
  const keptLetters = lettersThatFit - 1;
  const lettersAtStart = Math.ceil(keptLetters / 2);
  const lettersAtEnd = keptLetters - lettersAtStart;
  const start = letters.slice(0, lettersAtStart).join('');
  const end = letters.slice(letters.length - lettersAtEnd).join('');
  return `${start}…${end}`;
}
