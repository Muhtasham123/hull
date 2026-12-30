import { parseLine } from './parser';

/*
 * A line that ends in "\", "&&" or "|", or inside quotes, goes on in the next one. The
 * shell then shows "> " and waits.
 */

/** An odd number of backslashes: the last one belongs to the line break after it. */
const ENDS_IN_BACKSLASH = /(?<!\\)(?:\\\\)*\\$/;

/**
 * What to put in front of the next typed line, or null when the line is complete. The shell
 * drops a "\" at the end of a line, except inside single quotes.
 */
export function readUnfinishedLine(line: string): string | null {
  const parsed = parseLine(line);
  if (parsed.kind !== 'incomplete') {
    return null;
  }
  if (parsed.missing === 'single-quote') {
    return `${line}\n`;
  }
  if (ENDS_IN_BACKSLASH.test(line)) {
    return line.slice(0, -1);
  }
  return parsed.missing === 'line' ? `${line} ` : `${line}\n`;
}
