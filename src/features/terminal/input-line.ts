import type { EditedLine } from './line-editor';
import type { OpenText, TerminalSize } from './screen-writer';
import { findEnd } from './text-layout';

/*
 * Draws the prompt and the line being typed, over as many rows as they need. Each change
 * draws all of it again, from its first row.
 */

const CLEAR_BELOW = '\u001b[J';

export class InputLine {
  /** The row the cursor is on, counted from the first row of the prompt. */
  private cursorRow = 0;

  /** Call this when the next drawing starts on a new row. */
  startOnNewRow(): void {
    this.cursorRow = 0;
  }

  erase(): string {
    const text = `${moveUp(this.cursorRow)}\r${CLEAR_BELOW}`;
    this.cursorRow = 0;
    return text;
  }

  draw(prompt: OpenText, line: EditedLine, { columns }: TerminalSize): string {
    const end = findEnd(prompt.plain + line.text, columns);
    const cursor = findEnd(prompt.plain + line.text.slice(0, line.cursor), columns);
    const erased = this.erase();
    this.cursorRow = cursor.row;
    return [
      erased,
      prompt.colored,
      line.text.replaceAll('\n', '\r\n'),
      // A terminal goes to the next row only when something is written there.
      endsOnFullRow(end) ? ' \r' : '',
      moveUp(end.row - cursor.row),
      '\r',
      moveRight(cursor.column),
    ].join('');
  }

  /** Leaves the typed line on the screen and goes to the row below it. */
  finish(prompt: OpenText, line: EditedLine, size: TerminalSize): string {
    const atEnd = { ...line, cursor: line.text.length };
    const drawn = this.draw(prompt, atEnd, size);
    const isOnNewRow = endsOnFullRow(findEnd(prompt.plain + line.text, size.columns));
    this.cursorRow = 0;
    return isOnNewRow ? drawn : `${drawn}\r\n`;
  }
}

function endsOnFullRow(end: { row: number; column: number }): boolean {
  return end.row > 0 && end.column === 0;
}

function moveUp(rows: number): string {
  return rows > 0 ? `\u001b[${String(rows)}A` : '';
}

function moveRight(columns: number): string {
  return columns > 0 ? `\u001b[${String(columns)}C` : '';
}
