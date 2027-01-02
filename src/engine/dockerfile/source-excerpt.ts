import type { SourceRange } from './instruction';

const RULE = '--------------------';

/** The part of the file around a mistake, with ">>>" in front of the lines that have it. */
export function printExcerpt(fileName: string, text: string, range: SourceRange): string[] {
  const lines = text.split('\n');
  const { first, last } = surround(range, lines.length);
  const numbers = Array.from({ length: last - first + 1 }, (_, index) => first + index);
  return [
    `${fileName}:${range.startLine}`,
    RULE,
    ...numbers.map((number) => {
      const isMarked = number >= range.startLine && number <= range.endLine;
      const mark = isMarked ? '>>>' : '   ';
      return ` ${String(number).padStart(3)} | ${mark} ${lines[number - 1] ?? ''}`;
    }),
    RULE,
  ];
}

/** Docker adds lines above and below in turns, until it has added enough. */
function surround(range: SourceRange, lineCount: number): { first: number; last: number } {
  let first = range.startLine;
  let last = Math.min(range.endLine, lineCount);
  const wanted = first === last ? 4 : 2;
  let added = 0;
  while (added < wanted) {
    if (first > 1) {
      first -= 1;
      added += 1;
    }
    if (last < lineCount) {
      last += 1;
      added += 1;
    }
    // Counting each turn ends the loop in a file with few lines.
    added += 1;
  }
  return { first, last };
}
