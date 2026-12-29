import type { ExistingFileEntry } from '../../files/file-view';

/** One name "ls" prints, with what it needs for "-l". */
export interface ListedFile {
  name: string;
  entry: ExistingFileEntry;
  linkCount: number;
}

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
/** GNU ls shows the year instead of the time for files older than about six months. */
const SIX_MONTHS_MS = (365.2425 * 24 * 60 * 60 * 1000) / 2;
const BLOCK_BYTES = 4096;
const GNU_COLUMN_GAP = 2;
const BUSYBOX_COLUMN_GAP = 2;
const TAB_SIZE = 8;

/**
 * Names in columns, filled top to bottom, the way GNU ls prints to a terminal: the
 * most columns that fit, each as wide as its longest name plus two spaces, the last
 * column without them.
 */
export function formatGnuColumns(names: readonly string[], terminalColumns: number): string[] {
  if (names.length === 0) {
    return [];
  }
  const widestFirst = Math.min(names.length, Math.max(1, Math.floor(terminalColumns / 3)));
  for (let columnCount = widestFirst; columnCount > 1; columnCount -= 1) {
    const layout = layOutColumns(names, columnCount);
    if (layout.lineLength < terminalColumns) {
      return formatRows(names, layout);
    }
  }
  return [...names];
}

interface ColumnLayout {
  rowCount: number;
  widths: number[];
  lineLength: number;
}

function layOutColumns(names: readonly string[], columnCount: number): ColumnLayout {
  const rowCount = Math.ceil(names.length / columnCount);
  const usedColumns = Math.ceil(names.length / rowCount);
  const widths: number[] = Array.from({ length: usedColumns }, () => 0);
  names.forEach((name, index) => {
    const column = Math.floor(index / rowCount);
    const isLastColumn = column === usedColumns - 1;
    const width = name.length + (isLastColumn ? 0 : GNU_COLUMN_GAP);
    widths[column] = Math.max(widths[column] ?? 0, width);
  });
  // GNU counts the gap of every column it planned, even one left empty at the end.
  const plannedGap = usedColumns < columnCount ? GNU_COLUMN_GAP : 0;
  const lineLength = widths.reduce((sum, width) => sum + width, 0) + plannedGap;
  return { rowCount, widths, lineLength };
}

function formatRows(names: readonly string[], layout: ColumnLayout): string[] {
  const rows: string[] = [];
  for (let row = 0; row < layout.rowCount; row += 1) {
    let text = '';
    let position = 0;
    for (let column = 0; column < layout.widths.length; column += 1) {
      const name = names[column * layout.rowCount + row];
      if (name === undefined) {
        break;
      }
      text += name;
      if (names[(column + 1) * layout.rowCount + row] === undefined) {
        break;
      }
      const nextPosition = position + (layout.widths[column] ?? 0);
      text += gnuIndent(position + name.length, nextPosition);
      position = nextPosition;
    }
    rows.push(text);
  }
  return rows;
}

/**
 * The gap GNU ls leaves between columns. It uses a tab wherever one reaches the next
 * tab stop without going past the column, and spaces for the rest, as recorded.
 */
export function gnuIndent(from: number, to: number): string {
  let gap = '';
  let position = from;
  while (position < to) {
    const canUseTab = Math.floor(to / TAB_SIZE) > Math.floor((position + 1) / TAB_SIZE);
    if (canUseTab) {
      gap += '\t';
      position += TAB_SIZE - (position % TAB_SIZE);
    } else {
      gap += ' ';
      position += 1;
    }
  }
  return gap;
}

/**
 * Names in columns the way BusyBox ls prints to a terminal: every column as wide as the
 * longest name plus two spaces, as many as fit, filled top to bottom. The recorded
 * Alpine "ls" (05-shells.md) and "docker exec -t web ls /" (08-containers.md) show it.
 */
export function formatBusyBoxColumns(names: readonly string[], terminalColumns: number): string[] {
  if (names.length === 0) {
    return [];
  }
  const columnWidth = widestOf(names) + BUSYBOX_COLUMN_GAP;
  const fittingColumns = Math.max(1, Math.floor(terminalColumns / columnWidth));
  const rowCount = Math.ceil(names.length / fittingColumns);
  const columnCount = Math.ceil(names.length / rowCount);
  const rows: string[] = [];
  for (let row = 0; row < rowCount; row += 1) {
    const cells: string[] = [];
    for (let column = 0; column < columnCount; column += 1) {
      const name = names[column * rowCount + row];
      if (name !== undefined) {
        cells.push(name);
      }
    }
    const lastCell = cells.pop() ?? '';
    rows.push(cells.map((cell) => cell.padEnd(columnWidth)).join('') + lastCell);
  }
  return rows;
}

/**
 * The lines of BusyBox "ls -l": link counts four wide, owner and group eight wide and
 * sizes nine wide, as in "-rw-r--r--    1 root     root           497 Dec  2 18:21".
 */
export function formatBusyBoxLongListing(files: readonly ListedFile[], nowMs: number): string[] {
  return files.map((file) => {
    const name = file.entry.kind === 'symlink' ? `${file.name} -> ${file.entry.target}` : file.name;
    return [
      modeOf(file.entry),
      String(file.linkCount).padStart(4),
      file.entry.owner.padEnd(8),
      file.entry.group.padEnd(8),
      String(sizeOf(file.entry)).padStart(9),
      formatLsDate(file.entry.modifiedAtMs, nowMs),
      name,
    ].join(' ');
  });
}

/** The lines of "ls -l" for these files, without the "total" line. */
export function formatGnuLongListing(files: readonly ListedFile[], nowMs: number): string[] {
  const rows = files.map((file) => ({
    mode: modeOf(file.entry),
    links: String(file.linkCount),
    owner: file.entry.owner,
    group: file.entry.group,
    size: String(sizeOf(file.entry)),
    date: formatLsDate(file.entry.modifiedAtMs, nowMs),
    name: file.entry.kind === 'symlink' ? `${file.name} -> ${file.entry.target}` : file.name,
  }));
  const linksWidth = widestOf(rows.map((row) => row.links));
  const ownerWidth = widestOf(rows.map((row) => row.owner));
  const groupWidth = widestOf(rows.map((row) => row.group));
  const sizeWidth = widestOf(rows.map((row) => row.size));
  return rows.map((row) =>
    [
      row.mode,
      row.links.padStart(linksWidth),
      row.owner.padEnd(ownerWidth),
      row.group.padEnd(groupWidth),
      row.size.padStart(sizeWidth),
      row.date,
      row.name,
    ].join(' '),
  );
}

/** The number after "total": space used, in blocks of 1024 bytes, as GNU ls counts it. */
export function totalBlocks(files: readonly ListedFile[]): number {
  return files.reduce((sum, file) => sum + blocksOf(file.entry), 0);
}

/** "Dec 27 21:21" for a recent file, "Apr 22  2024" for an older one, in UTC. */
export function formatLsDate(modifiedAtMs: number, nowMs: number): string {
  const date = new Date(modifiedAtMs);
  const month = MONTH_NAMES[date.getUTCMonth()] ?? '';
  const day = String(date.getUTCDate()).padStart(2);
  const isRecent = modifiedAtMs <= nowMs && nowMs - modifiedAtMs < SIX_MONTHS_MS;
  if (isRecent) {
    const hours = String(date.getUTCHours()).padStart(2, '0');
    const minutes = String(date.getUTCMinutes()).padStart(2, '0');
    return `${month} ${day} ${hours}:${minutes}`;
  }
  return `${month} ${day}  ${date.getUTCFullYear()}`;
}

export function modeOf(entry: ExistingFileEntry): string {
  return entry.kind === 'symlink' ? 'lrwxrwxrwx' : entry.mode;
}

export function sizeOf(entry: ExistingFileEntry): number {
  switch (entry.kind) {
    case 'directory':
      return BLOCK_BYTES;
    case 'file':
      return entry.sizeBytes;
    case 'symlink':
      return entry.target.length;
  }
}

function blocksOf(entry: ExistingFileEntry): number {
  switch (entry.kind) {
    case 'directory':
      return BLOCK_BYTES / 1024;
    case 'file':
      return (Math.ceil(entry.sizeBytes / BLOCK_BYTES) * BLOCK_BYTES) / 1024;
    case 'symlink':
      return 0;
  }
}

function widestOf(texts: readonly string[]): number {
  return texts.reduce((widest, text) => Math.max(widest, text.length), 0);
}
