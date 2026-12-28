import { formatAge } from '../../../format/age';
import { readEscapes, renderTemplate } from '../../../format/go-template';
import { shortenId } from '../../../format/id';
import { formatDecimalSize } from '../../../format/size';
import { formatTable } from '../../../format/table';
import { createLine, PlanBuilder } from '../../../plan/plan-builder';
import { containersOfImage } from '../../../state/selectors';
import type { CommandContext, CommandDefinition, ParsedCommand } from '../../../types/command';
import type { CommandPlan } from '../../../types/plan';
import { goTime } from '../container/container-format';
import { planUnsupported } from '../errors';
import type { ImageFilters, ImageRow } from './image-rows';
import {
  filterImageRows,
  isPulledTag,
  listImageRows,
  readImageFilters,
  repositoryOf,
  tagOf,
} from './image-rows';
import { formatImageView } from './images-view';

/*
 * "docker images" and "docker image ls". Texts from docs/real-output/07-images.md and
 * 01-images-containers-volumes-networks.md.
 *
 * Docker 29 prints a new list by default. "-q", "--digests", "--no-trunc" and "--format"
 * print the older table instead, sorted by creation time, newest first.
 */

export const imagesCommand: CommandDefinition = {
  path: ['docker', 'image', 'ls'],
  completes: 'images',
  aliases: [
    ['docker', 'image', 'list'],
    ['docker', 'images'],
  ],
  summary: 'List images',
  usage: 'docker image ls [OPTIONS] [REPOSITORY[:TAG]]',
  options: [
    { name: 'all', shortName: 'a', kind: 'flag', description: 'Show all images' },
    { name: 'digests', kind: 'flag', description: 'Show digests' },
    { name: 'filter', shortName: 'f', kind: 'filter', description: 'Filter output' },
    { name: 'format', kind: 'text', description: 'Format output' },
    { name: 'no-trunc', kind: 'flag', description: "Don't truncate output" },
    { name: 'quiet', shortName: 'q', kind: 'flag', description: 'Only show image IDs' },
    { name: 'tree', kind: 'flag', description: 'List multi-platform images as a tree' },
  ],
  minArguments: 0,
  maxArguments: 1,
  plan: planImages,
};

/** The heading Docker gives each field in a "table" format. */
const FIELD_HEADINGS: Readonly<Record<string, string>> = {
  Containers: 'CONTAINERS',
  CreatedAt: 'CREATED AT',
  CreatedSince: 'CREATED',
  Digest: 'DIGEST',
  ID: 'IMAGE ID',
  Repository: 'REPOSITORY',
  SharedSize: 'SHARED SIZE',
  Size: 'SIZE',
  Tag: 'TAG',
  UniqueSize: 'UNIQUE SIZE',
};

type Lines = string[] | null;

function planImages(parsed: ParsedCommand, context: CommandContext): CommandPlan {
  const { options } = parsed;
  const filterTexts = Array.isArray(options['filter'])
    ? (options['filter'] as readonly string[])
    : [];
  const reading = readImageFilters(filterTexts, parsed.arguments[0]);
  if (reading.kind === 'unsupported') {
    return planUnsupported(context.machine, describeTyped(context, filterTexts));
  }
  const rows = selectRows(parsed, context, reading.filters);
  const lines = usesTable(parsed)
    ? tableLines(rows, parsed, context, reading.filters)
    : viewLines(rows, parsed, context);
  if (lines === null) {
    return planUnsupported(context.machine, describeTyped(context, filterTexts));
  }
  const builder = new PlanBuilder(context.machine);
  builder.addStep({
    title: 'List images',
    narration:
      'The images stored on this computer. Each one is a stack of read-only layers that containers start from.',
    events: [{ type: 'trace.api-request', method: 'GET', path: '/images/json' }],
    output: lines.map((text) => createLine(text)),
  });
  return builder.succeed();
}

function describeTyped(context: CommandContext, filterTexts: readonly string[]): string {
  return [context.commandPath, ...filterTexts.map((text) => `--filter ${text}`)].join(' ');
}

/** Images without a tag are listed only with "-a" or when a dangling filter asks for them. */
function selectRows(
  parsed: ParsedCommand,
  context: CommandContext,
  filters: ImageFilters,
): ImageRow[] {
  const rows = filterImageRows(listImageRows(context.machine), filters);
  const showsUntagged = parsed.options['all'] === true || filters.dangling === true;
  return showsUntagged ? rows : rows.filter((row) => row.name !== null);
}

function usesTable(parsed: ParsedCommand): boolean {
  const { options } = parsed;
  return (
    options['quiet'] === true ||
    options['digests'] === true ||
    options['no-trunc'] === true ||
    typeof options['format'] === 'string'
  );
}

function viewLines(
  rows: readonly ImageRow[],
  parsed: ParsedCommand,
  context: CommandContext,
): Lines {
  const result = formatImageView(rows, context.machine, {
    isTerminal: context.isTerminal,
    terminalColumns: context.terminalColumns,
    isTree: parsed.options['tree'] === true,
  });
  return result.kind === 'lines' ? result.lines : null;
}

function tableLines(
  rows: readonly ImageRow[],
  parsed: ParsedCommand,
  context: CommandContext,
  filters: ImageFilters,
): Lines {
  const { options } = parsed;
  if (options['tree'] === true) {
    return null;
  }
  const sorted = sortNewestFirst(rows);
  const isTruncated = options['no-trunc'] !== true;
  if (options['quiet'] === true) {
    return quietLines(sorted, isTruncated, filters);
  }
  // The older table prints an image without a tag as "<none>", which was not recorded.
  const tagged = sorted.flatMap((row) => (row.name === null ? [] : [{ ...row, name: row.name }]));
  if (tagged.length !== sorted.length) {
    return null;
  }
  const format = typeof options['format'] === 'string' ? readEscapes(options['format']) : 'table';
  if (format === 'table') {
    return standardTable(tagged, context, isTruncated, options['digests'] === true);
  }
  return templateLines(tagged, format === 'json' ? '{{json .}}' : format, context, isTruncated);
}

function sortNewestFirst(rows: readonly ImageRow[]): ImageRow[] {
  return [...rows].sort((first, second) => {
    if (first.image.createdAtMs !== second.image.createdAtMs) {
      return second.image.createdAtMs - first.image.createdAtMs;
    }
    if (first.image.id === second.image.id) {
      return 0;
    }
    return first.image.id < second.image.id ? -1 : 1;
  });
}

function quietLines(rows: readonly ImageRow[], isTruncated: boolean, filters: ImageFilters): Lines {
  // Only "-q" with "dangling=true" was recorded for images without a tag.
  if (filters.dangling !== true && rows.some((row) => row.name === null)) {
    return null;
  }
  return rows.map((row) => (isTruncated ? shortenId(row.image.id) : row.image.id));
}

interface TaggedRow {
  image: ImageRow['image'];
  name: string;
}

function standardTable(
  rows: readonly TaggedRow[],
  context: CommandContext,
  isTruncated: boolean,
  showsDigests: boolean,
): Lines {
  if (showsDigests && rows.some((row) => !isPulledTag(row.image, row.name))) {
    return null;
  }
  const headings = ['REPOSITORY', 'TAG', ...(showsDigests ? ['DIGEST'] : [])];
  headings.push('IMAGE ID', 'CREATED', 'SIZE');
  const cells = rows.map((row) => {
    const data = rowData(row, context, isTruncated);
    const digest = showsDigests ? [data.Digest] : [];
    return [data.Repository, data.Tag, ...digest, data.ID, data.CreatedSince, data.Size];
  });
  return formatTable(headings, cells);
}

function templateLines(
  rows: readonly TaggedRow[],
  format: string,
  context: CommandContext,
  isTruncated: boolean,
): Lines {
  const isTable = format.startsWith('table ');
  const template = isTable ? format.slice('table '.length) : format;
  if (
    /\.Digest\b|json \./.test(template) &&
    rows.some((row) => !isPulledTag(row.image, row.name))
  ) {
    return null;
  }
  const rendered: string[] = [];
  for (const row of rows) {
    const result = renderTemplate(template, rowData(row, context, isTruncated));
    if (result.kind === 'unsupported') {
      return null;
    }
    rendered.push(result.text);
  }
  if (!isTable) {
    return rendered;
  }
  const headings = template.replace(
    /\{\{\s*\.(\w+)\s*\}\}/g,
    (_match, field: string) => FIELD_HEADINGS[field] ?? field.toUpperCase(),
  );
  return formatTable(
    headings.split('\t'),
    rendered.map((row) => row.split('\t')),
  );
}

/** The fields of one row, in the order Docker prints them with {{json .}}. */
function rowData(row: TaggedRow, context: CommandContext, isTruncated: boolean) {
  const { image, name } = row;
  return {
    Containers: String(containersOfImage(context.machine, image.id).length),
    CreatedAt: goTime(image.createdAtMs),
    CreatedSince: formatAge(image.createdAtMs, context.nowMs),
    // Docker stores pulled images by the digest of their index, so the two are the same.
    Digest: image.id,
    ID: isTruncated ? shortenId(image.id) : image.id,
    Repository: repositoryOf(name),
    SharedSize: 'N/A',
    Size: formatDecimalSize(image.diskUsageBytes),
    Tag: tagOf(name),
    UniqueSize: 'N/A',
  };
}
