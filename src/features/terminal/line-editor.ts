import type { Deletion, Movement } from './read-keys';

/*
 * The line being typed, as plain data. Every function returns the next line and changes
 * nothing, so the editor can be tested without a terminal.
 */

export interface EditedLine {
  text: string;
  /** Where the next character goes, from 0 to the length of the text. */
  cursor: number;
  recall: HistoryRecall | null;
}

/** Set while Up and Down walk through earlier lines. */
interface HistoryRecall {
  /** The place of the shown line in the history. */
  index: number;
  /** What was typed before the first Up. Down brings it back. */
  draft: string;
}

export const EMPTY_LINE: EditedLine = { text: '', cursor: 0, recall: null };

export function insertText(line: EditedLine, inserted: string): EditedLine {
  const before = line.text.slice(0, line.cursor) + inserted;
  return { ...line, text: before + line.text.slice(line.cursor), cursor: before.length };
}

export function moveCursor(line: EditedLine, to: Movement): EditedLine {
  return { ...line, cursor: findTarget(line, to) };
}

export function deletePart(line: EditedLine, what: Deletion): EditedLine {
  switch (what) {
    case 'character-before':
      return cut(line, findTarget(line, 'left'), line.cursor);
    case 'character-after':
      return cut(line, line.cursor, findTarget(line, 'right'));
    case 'to-start':
      return cut(line, 0, line.cursor);
    case 'to-end':
      return cut(line, line.cursor, line.text.length);
    case 'word-before':
      return cut(line, findSpacedWordStart(line), line.cursor);
  }
}

/** Shows the line before or after the shown one. At either end the line stays as it is. */
export function recallLine(
  line: EditedLine,
  history: readonly string[],
  direction: 'older' | 'newer',
): EditedLine {
  const currentIndex = line.recall?.index ?? history.length;
  const index = direction === 'older' ? currentIndex - 1 : currentIndex + 1;
  if (index < 0 || index > history.length) {
    return line;
  }
  const draft = line.recall?.draft ?? line.text;
  const recalled = history[index];
  if (recalled === undefined) {
    return { text: draft, cursor: draft.length, recall: null };
  }
  return { text: recalled, cursor: recalled.length, recall: { index, draft } };
}

function cut(line: EditedLine, start: number, end: number): EditedLine {
  return { ...line, text: line.text.slice(0, start) + line.text.slice(end), cursor: start };
}

function findTarget({ text, cursor }: EditedLine, to: Movement): number {
  switch (to) {
    case 'left':
      return cursor - (Array.from(text.slice(0, cursor)).pop() ?? '').length;
    case 'right':
      return cursor + (Array.from(text.slice(cursor)).shift() ?? '').length;
    case 'start':
      return 0;
    case 'end':
      return text.length;
    case 'word-left':
      return findWordStart(text.slice(0, cursor));
    case 'word-right':
      return text.length - text.slice(cursor).replace(/^[^\p{L}\p{N}]*[\p{L}\p{N}]*/u, '').length;
  }
}

/** Like bash, moving by words stops at every sign: "nginx:alpine" is two words. */
function findWordStart(textBefore: string): number {
  return textBefore.replace(/[\p{L}\p{N}]+[^\p{L}\p{N}]*$|[^\p{L}\p{N}]+$/u, '').length;
}

/** Ctrl+W takes everything back to the last space, so "nginx:alpine" goes as one word. */
function findSpacedWordStart({ text, cursor }: EditedLine): number {
  return text.slice(0, cursor).replace(/\S+\s*$|\s+$/, '').length;
}
