import { findCatalogueImageById } from '../../../catalogue/catalogue';
import { shortenId } from '../../../format/id';
import { formatDecimalSize } from '../../../format/size';
import { measureText, padEnd, padStart } from '../../../format/table';
import type { PlatformRow } from '../../../catalogue/catalogue-image';
import type { Image, Machine } from '../../../types/machine';
import type { ImageRow } from './image-rows';
import { isImageInUse } from './image-rows';

/*
 * The list "docker images" prints since Docker 29: IMAGE, ID, DISK USAGE, CONTENT SIZE
 * and EXTRA, sorted by name. The layout follows printImageTree in the Docker CLI
 * (cli/command/image/tree.go). The texts are from docs/real-output/07-images.md.
 */

const COLUMN_SPACING = '   ';
const UNTAGGED_NAME = '<untagged>';
/** The legend as a terminal shows it. Docker aligns it to the right edge of the terminal. */
const LEGEND = 'i Info →   U  In Use';
/** Docker raises a narrower terminal to this width. */
const NARROWEST_TERMINAL = 20;
/** Docker drops the last columns rather than leave the name column narrower than this. */
const NARROWEST_NAME_COLUMN = 12;
/**
 * Go measures the child prefix "└─ " in bytes, which is 7, although it shows as 3
 * columns. That is why the tree view's name column is wider than its longest line.
 */
const CHILD_PREFIX_BYTES = 7;

interface ViewDetails {
  shortId: string;
  diskUsage: string;
  contentSize: string;
  isInUse: boolean;
}

interface ViewBlock {
  /** Empty for an image without a tag. */
  names: string[];
  details: ViewDetails;
  children: { platform: string; details: ViewDetails }[];
}

interface Column {
  title: string;
  width: number;
  alignsRight: boolean;
  value: (details: ViewDetails) => string;
}

export interface ImageViewOptions {
  isTerminal: boolean;
  terminalColumns: number;
  isTree: boolean;
}

/** Lays out the rows the way Docker prints them to a terminal or a pipe. */
export function formatImageView(
  rows: readonly ImageRow[],
  machine: Machine,
  options: ImageViewOptions,
): string[] {
  const blocks = options.isTree ? treeBlocks(rows, machine) : flatBlocks(rows, machine);
  sortBlocks(blocks);
  const width = options.isTerminal ? Math.max(options.terminalColumns, NARROWEST_TERMINAL) : 0;
  const allColumns = createColumns(blocks, options.isTerminal);
  const widest = widestName(blocks);
  const { nameWidth, columns } = fitColumns(width, allColumns, widest);
  const lines: string[] = [];
  if (width > 0) {
    lines.push(' '.repeat(Math.max(width - measureText(LEGEND), 0)) + LEGEND);
  }
  lines.push(headingLine(nameWidth, columns));
  blocks.forEach((block, index) => {
    lines.push(...blockLines(block, nameWidth, columns));
    const isLast = index === blocks.length - 1;
    if (!isLast && block.children.length > 0) {
      lines.push('');
    }
  });
  return lines;
}

function flatBlocks(rows: readonly ImageRow[], machine: Machine): ViewBlock[] {
  return rows.map((row) => ({
    names: row.name === null ? [] : [row.name],
    details: imageDetails(row.image, machine),
    children: [],
  }));
}

/** One block per image, with a line for each platform of its index. */
function treeBlocks(rows: readonly ImageRow[], machine: Machine): ViewBlock[] {
  const images = new Map<string, Image>();
  for (const row of rows) {
    images.set(row.image.id, row.image);
  }
  return [...images.values()].map((image) => {
    const details = imageDetails(image, machine);
    const platforms = platformsOf(image);
    return {
      names: [...image.tags].sort(),
      details,
      children: platforms.map((platform, index) => ({
        platform: platform.platform,
        details: {
          shortId: platform.shortId,
          diskUsage: formatDecimalSize(platform.diskUsageBytes),
          contentSize: formatDecimalSize(platform.contentSizeBytes),
          // Containers run the first platform, which is the one of the simulated computer.
          isInUse: index === 0 && details.isInUse,
        },
      })),
    };
  });
}

/** A build makes an image for the simulated computer only. */
function platformsOf(image: Image): readonly PlatformRow[] {
  if (image.built === null) {
    return findCatalogueImageById(image.id)?.platforms ?? [];
  }
  return [
    {
      platform: 'linux/amd64',
      shortId: shortenId(image.built.manifestDigest),
      diskUsageBytes: image.diskUsageBytes,
      contentSizeBytes: image.contentSizeBytes,
    },
  ];
}

function imageDetails(image: Image, machine: Machine): ViewDetails {
  return {
    shortId: shortenId(image.id),
    diskUsage: formatDecimalSize(image.diskUsageBytes),
    contentSize: formatDecimalSize(image.contentSizeBytes),
    isInUse: isImageInUse(machine, image),
  };
}

/** By name, compared byte by byte, with images without a tag last. */
function sortBlocks(blocks: ViewBlock[]): void {
  blocks.sort((first, second) => {
    const firstName = first.names[0] ?? '';
    const secondName = second.names[0] ?? '';
    if ((firstName === '') !== (secondName === '')) {
      return firstName === '' ? 1 : -1;
    }
    if (firstName === secondName) {
      return first.details.shortId < second.details.shortId ? -1 : 1;
    }
    return firstName < secondName ? -1 : 1;
  });
}

function createColumns(blocks: readonly ViewBlock[], isTerminal: boolean): Column[] {
  const hasInUse = blocks.some(
    (block) => block.details.isInUse || block.children.some((child) => child.details.isInUse),
  );
  // A terminal shows the marker as a colored chip " U ", a pipe as a plain "U".
  const chip = isTerminal ? ' U ' : 'U';
  const placeholder = isTerminal ? '   ' : ' ';
  return [
    { title: 'ID', width: 12, alignsRight: false, value: (details) => details.shortId },
    { title: 'DISK USAGE', width: 10, alignsRight: true, value: (details) => details.diskUsage },
    {
      title: 'CONTENT SIZE',
      width: 12,
      alignsRight: true,
      value: (details) => details.contentSize,
    },
    {
      title: 'EXTRA',
      width: Math.max('EXTRA'.length, hasInUse ? chip.length : 0),
      alignsRight: false,
      value: (details) => {
        if (!hasInUse) {
          return '';
        }
        return details.isInUse ? chip : placeholder;
      },
    },
  ];
}

function widestName(blocks: readonly ViewBlock[]): number {
  let widest = 'IMAGE'.length;
  for (const block of blocks) {
    const names = block.names.length === 0 ? [UNTAGGED_NAME] : block.names;
    for (const name of names) {
      widest = Math.max(widest, name.length);
    }
    for (const child of block.children) {
      widest = Math.max(widest, child.platform.length + CHILD_PREFIX_BYTES);
    }
  }
  return widest;
}

/**
 * The name column takes what the other columns leave of the terminal, but no more than
 * the longest name. Without a terminal it is as wide as the longest name.
 */
function fitColumns(
  width: number,
  allColumns: readonly Column[],
  widest: number,
): { nameWidth: number; columns: Column[] } {
  let nameWidth = width;
  let columns = [...allColumns];
  if (width > 0) {
    for (const [index, column] of allColumns.entries()) {
      const needed = column.width + COLUMN_SPACING.length;
      if (nameWidth - needed < NARROWEST_NAME_COLUMN) {
        columns = allColumns.slice(0, index);
        break;
      }
      nameWidth -= needed;
    }
  }
  if (width === 0 || nameWidth > widest) {
    nameWidth = widest;
  }
  return { nameWidth, columns };
}

function headingLine(nameWidth: number, columns: readonly Column[]): string {
  const cells = columns.map((column) => COLUMN_SPACING + align(column.title, column));
  return (padEnd('IMAGE', nameWidth) + cells.join('')).trimEnd();
}

function blockLines(block: ViewBlock, nameWidth: number, columns: readonly Column[]): string[] {
  // Only the tree view has several names for one image: the last one gets the details.
  const name = block.names.at(-1) ?? UNTAGGED_NAME;
  const lines = [
    ...block.names.slice(0, -1),
    ...nameAndDetails(name, block.details, nameWidth, columns),
  ];
  block.children.forEach((child, index) => {
    const prefix = index === block.children.length - 1 ? '└─ ' : '├─ ';
    lines.push(...nameAndDetails(prefix + child.platform, child.details, nameWidth, columns));
  });
  return lines;
}

/** A name too long for its column gets a line of its own, with the values below it. */
function nameAndDetails(
  name: string,
  details: ViewDetails,
  nameWidth: number,
  columns: readonly Column[],
): string[] {
  const values = columns.map((column) => COLUMN_SPACING + align(column.value(details), column));
  if (measureText(name) > nameWidth) {
    return [name, (' '.repeat(nameWidth) + values.join('')).trimEnd()];
  }
  // The recordings keep no spaces at the end of a line, and a terminal shows none.
  return [(padEnd(name, nameWidth) + values.join('')).trimEnd()];
}

function align(text: string, column: Column): string {
  return column.alignsRight ? padStart(text, column.width) : padEnd(text, column.width);
}
