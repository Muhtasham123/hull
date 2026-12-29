import type { Completion } from '@/engine';
import { insertText } from './line-editor';
import type { EditedLine } from './line-editor';

/*
 * What Tab does with the engine's suggestions, as bash does it: it types what all of them
 * share, and lists them when it cannot type anything more.
 */

export type CompletionResult =
  { kind: 'typed'; line: EditedLine } | { kind: 'choices'; names: string[] } | { kind: 'nothing' };

export function completeWord(line: EditedLine, completion: Completion): CompletionResult {
  const { candidates, sharedStart, wordStart } = completion;
  const [first] = candidates;
  if (first === undefined) {
    return { kind: 'nothing' };
  }
  const typed = line.text.slice(wordStart, line.cursor);
  if (candidates.length === 1) {
    // After a folder the path can go on, so no space follows.
    const ending = first.endsWith('/') ? '' : ' ';
    return { kind: 'typed', line: insertText(line, first.slice(typed.length) + ending) };
  }
  if (sharedStart.length > typed.length) {
    return { kind: 'typed', line: insertText(line, sharedStart.slice(typed.length)) };
  }
  return { kind: 'choices', names: candidates.map(lastPartOf) };
}

/** Of "docs/notes.txt" bash lists only "notes.txt". */
function lastPartOf(candidate: string): string {
  const folderEnd = candidate.lastIndexOf('/', candidate.length - 2);
  return candidate.slice(folderEnd + 1);
}

/** Names in columns, sorted downwards, as wide as the terminal allows. */
export function arrangeInColumns(names: readonly string[], columns: number): string[] {
  const columnWidth = Math.max(...names.map((name) => name.length)) + 2;
  const columnCount = Math.max(1, Math.floor(columns / columnWidth));
  const rowCount = Math.ceil(names.length / columnCount);
  return Array.from({ length: rowCount }, (_, row) =>
    names
      .filter((_name, index) => index % rowCount === row)
      .map((name) => name.padEnd(columnWidth))
      .join('')
      .trimEnd(),
  );
}
