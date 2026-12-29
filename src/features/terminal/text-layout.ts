/*
 * Where text lands on the screen once the terminal has wrapped it. The input line needs
 * this to find its way back to its first row before it draws itself again.
 */

export interface ScreenPosition {
  /** Rows below the row where the text starts. */
  row: number;
  column: number;
}

const TAB_WIDTH = 8;

/** Signs of East Asian scripts that a terminal draws two columns wide, as xterm.js does. */
const WIDE_CHARACTER =
  /[\u1100-\u115f\u2e80-\u303e\u3041-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6]|[\u{20000}-\u{3fffd}]/u;
/** Accents and joiners that share the column of the sign before them. */
const ZERO_WIDTH_CHARACTER = /\p{Mn}|\p{Me}|[\u200b-\u200f]|[\ufe00-\ufe0f]/u;

/** The place right after the text, on a terminal with this many columns. */
export function findEnd(
  text: string,
  columns: number,
  start: ScreenPosition = { row: 0, column: 0 },
): ScreenPosition {
  let { row, column } = start;
  for (const character of text) {
    if (character === '\n') {
      row += 1;
      column = 0;
      continue;
    }
    const width = measureCharacter(character, column);
    if (column + width > columns) {
      row += 1;
      column = 0;
    }
    column += width;
  }
  // A full row leaves no room for the next character, which goes to the row below.
  return column >= columns ? { row: row + 1, column: 0 } : { row, column };
}

function measureCharacter(character: string, column: number): number {
  if (character === '\t') {
    return TAB_WIDTH - (column % TAB_WIDTH);
  }
  if (ZERO_WIDTH_CHARACTER.test(character)) {
    return 0;
  }
  return WIDE_CHARACTER.test(character) ? 2 : 1;
}
