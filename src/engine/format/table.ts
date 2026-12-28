/*
 * Tables laid out like Go's "tabwriter", which Docker uses for "docker ps", "docker top"
 * and most other lists. A column is as wide as its longest cell plus the padding, but
 * never narrower than the minimum width. The last column is not padded.
 */

export interface TableLayout {
  /** Most Docker lists use 10. "docker top" uses 20. */
  minimumWidth: number;
  /** Spaces after the longest cell. Docker always uses 3. */
  padding: number;
}

export const DOCKER_TABLE: TableLayout = { minimumWidth: 10, padding: 3 };
export const DOCKER_TOP_TABLE: TableLayout = { minimumWidth: 20, padding: 3 };

/** Lays out the heading row and the rows. Every row must have as many cells as the headings. */
export function formatTable(
  headings: readonly string[],
  rows: readonly (readonly string[])[],
  layout: TableLayout = DOCKER_TABLE,
): string[] {
  const allRows = [headings, ...rows];
  const widths = headings.map((_, columnIndex) => measureColumn(allRows, columnIndex, layout));
  return allRows.map((row) => formatRow(row, widths));
}

function measureColumn(
  rows: readonly (readonly string[])[],
  columnIndex: number,
  layout: TableLayout,
): number {
  const longest = Math.max(...rows.map((row) => measureText(row[columnIndex] ?? '')));
  return Math.max(longest + layout.padding, layout.minimumWidth);
}

function formatRow(row: readonly string[], widths: readonly number[]): string {
  const lastIndex = row.length - 1;
  const cells = row.map((cell, index) =>
    index === lastIndex ? cell : padEnd(cell, widths[index] ?? 0),
  );
  return cells.join('').trimEnd();
}

/** Counts characters the way a terminal shows them, so "…" is one. */
export function measureText(text: string): number {
  return [...text].length;
}

export function padEnd(text: string, width: number): string {
  return text + ' '.repeat(Math.max(0, width - measureText(text)));
}

export function padStart(text: string, width: number): string {
  return ' '.repeat(Math.max(0, width - measureText(text))) + text;
}

/** Cuts text to a length, ending with "…", as Docker does for long commands. */
export function shortenWithEllipsis(text: string, maximumLength: number): string {
  const characters = [...text];
  if (characters.length <= maximumLength) {
    return text;
  }
  return `${characters.slice(0, maximumLength - 1).join('')}…`;
}
