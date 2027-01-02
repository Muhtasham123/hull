import { formatAge } from '../../../format/age';
import { readEscapes, renderTemplate } from '../../../format/go-template';
import { shortenId } from '../../../format/id';
import { formatDecimalSize } from '../../../format/size';
import { formatTable, shortenWithEllipsis } from '../../../format/table';
import { createLine, PlanBuilder } from '../../../plan/plan-builder';
import { lookUpImage } from '../../../state/selectors';
import type { CommandContext, CommandDefinition, ParsedCommand } from '../../../types/command';
import type { Image, ImageCommit, ImageLayer, Machine } from '../../../types/machine';
import type { CommandPlan } from '../../../types/plan';
import { planUnsupported } from '../errors';
import { readImageReference, shortName } from '../image-reference';

/*
 * "docker history" and "docker image history": the steps that built an image, newest
 * first. Layout, options and errors from docs/real-output/07-images.md and
 * 01-images-containers-volumes-networks.md. Only the newest step shows the image's ID;
 * the others are "<missing>", because a build does not make an image of each step. Below the
 * layer of a "docker commit" comes the ID of the image that the container was made from.
 */

export const historyCommand: CommandDefinition = {
  path: ['docker', 'image', 'history'],
  aliases: [['docker', 'history']],
  completes: 'images',
  summary: 'Show the history of an image',
  usage: 'docker image history [OPTIONS] IMAGE',
  options: [
    { name: 'format', kind: 'text', description: 'Format output using a custom template' },
    {
      name: 'human',
      shortName: 'H',
      kind: 'flag',
      description: 'Print sizes and dates in human readable format (default true)',
    },
    { name: 'no-trunc', kind: 'flag', description: "Don't truncate output" },
    { name: 'quiet', shortName: 'q', kind: 'flag', description: 'Only show image IDs' },
  ],
  minArguments: 1,
  maxArguments: 1,
  plan: planHistory,
};

/** Docker cuts CREATED BY to this many characters, the last one being "…". */
const CREATED_BY_LENGTH = 45;
const MISSING_ID = '<missing>';

/** The headings a "table" format gives each field. */
const HEADINGS: Readonly<Record<string, string>> = {
  ID: 'IMAGE',
  CreatedSince: 'CREATED',
  CreatedAt: 'CREATED AT',
  CreatedBy: 'CREATED BY',
  Size: 'SIZE',
  Comment: 'COMMENT',
};
const HUMAN_FIELDS = ['ID', 'CreatedSince', 'CreatedBy', 'Size', 'Comment'];
const PLAIN_FIELDS = ['ID', 'CreatedAt', 'CreatedBy', 'Size', 'Comment'];

type HistoryRow = Record<string, string>;

interface RowOptions {
  isHuman: boolean;
  isTruncated: boolean;
  nowMs: number;
}

function planHistory(parsed: ParsedCommand, context: CommandContext): CommandPlan {
  const typed = parsed.arguments[0] ?? '';
  const found = lookUpImage(context.machine, typed);
  if (found.kind === 'ambiguous') {
    return planUnsupported(context.machine, `an image ID prefix that fits more than one: ${typed}`);
  }
  if (found.kind === 'missing') {
    return planMissingImage(context, typed);
  }
  const lines = historyLines(found.value, parsed, context);
  if (lines === null) {
    return planUnsupported(context.machine, describeTyped(parsed, context));
  }
  const builder = new PlanBuilder(context.machine);
  builder.addStep({
    title: 'Show the history',
    narration:
      'Each row is one step of the Dockerfile that built the image, newest first. Steps such as ENV and CMD only change settings, so they add 0B.',
    events: [{ type: 'trace.api-request', method: 'GET', path: `/images/${typed}/history` }],
    output: lines.map((line) => createLine(line)),
  });
  return builder.succeed();
}

function planMissingImage(context: CommandContext, typed: string): CommandPlan {
  const reading = readImageReference(typed);
  if (reading.kind !== 'name') {
    return planUnsupported(context.machine, `docker history ${typed}`);
  }
  return new PlanBuilder(context.machine).fail(
    `Error response from daemon: No such image: ${shortName(reading.reference)}`,
    1,
  );
}

function describeTyped(parsed: ParsedCommand, context: CommandContext): string {
  const format = parsed.options['format'];
  return typeof format === 'string'
    ? `${context.commandPath} --format ${format}`
    : `${context.commandPath} with these options`;
}

/** The lines to print, or null for a format that cannot be shown. */
function historyLines(
  image: Image,
  parsed: ParsedCommand,
  { machine, nowMs }: CommandContext,
): string[] | null {
  const { options } = parsed;
  const rowOptions: RowOptions = {
    // "-H=false" turns the readable sizes and ages into bytes and timestamps.
    isHuman: options['human'] !== false,
    isTruncated: options['no-trunc'] !== true,
    nowMs,
  };
  const rows = listRows(image, listKnownIds(image, machine), rowOptions);
  const format = options['format'];
  if (options['quiet'] === true) {
    // How "-q" and "--format" behave together was not recorded.
    return typeof format === 'string' ? null : rows.map((row) => row['ID'] ?? '');
  }
  if (typeof format !== 'string') {
    return defaultTable(rows, rowOptions.isHuman);
  }
  return formatRows(rows, readEscapes(format), rowOptions.isHuman);
}

/** The ID of the image, and of those below it that containers were made from, newest first. */
function listKnownIds(image: Image, machine: Machine): string[] {
  const ids: string[] = [];
  let current: Image | undefined = image;
  while (current !== undefined) {
    ids.push(current.id);
    const commit: ImageCommit | null = current.built?.commit ?? null;
    current = commit === null ? undefined : machine.images[commit.parentId];
  }
  return ids;
}

/** One row per layer, newest first. */
function listRows(image: Image, knownIds: readonly string[], options: RowOptions): HistoryRow[] {
  const newestFirst = [...image.layers].reverse();
  return newestFirst.map((layer, index) => {
    const id = knownIds[index];
    const shownId = id === undefined ? MISSING_ID : describeImageId(id, options.isTruncated);
    return describeLayer(layer, shownId, options);
  });
}

function describeImageId(imageId: string, isTruncated: boolean): string {
  return isTruncated ? shortenId(imageId) : imageId;
}

function describeLayer(layer: ImageLayer, id: string, options: RowOptions): HistoryRow {
  const createdAt = formatRfc3339(layer.createdAtMs);
  // Docker shows a tab in a step as a space.
  const createdBy = layer.createdBy.replaceAll('\t', ' ');
  return {
    Comment: layer.comment,
    CreatedAt: createdAt,
    CreatedBy: options.isTruncated ? shortenWithEllipsis(createdBy, CREATED_BY_LENGTH) : createdBy,
    CreatedSince: options.isHuman ? formatAge(layer.createdAtMs, options.nowMs) : createdAt,
    ID: id,
    Size: options.isHuman ? formatDecimalSize(layer.sizeBytes) : String(layer.sizeBytes),
  };
}

/** "2026-12-16T01:13:48Z": whole seconds in UTC, as Docker prints CreatedAt here. */
function formatRfc3339(atMs: number): string {
  const iso = new Date(Math.floor(atMs / 1000) * 1000).toISOString();
  return `${iso.slice(0, 19)}Z`;
}

function defaultTable(rows: readonly HistoryRow[], isHuman: boolean): string[] {
  const fields = isHuman ? HUMAN_FIELDS : PLAIN_FIELDS;
  return formatTable(
    fields.map((field) => HEADINGS[field] ?? field),
    rows.map((row) => fields.map((field) => row[field] ?? '')),
  );
}

/** "json", "table", a "table ..." template or a plain one; null for one it cannot show. */
function formatRows(
  rows: readonly HistoryRow[],
  format: string,
  isHuman: boolean,
): string[] | null {
  if (format === 'table') {
    return defaultTable(rows, isHuman);
  }
  // The fields of a row are already in the alphabetical order of Docker's JSON.
  const isTable = format.startsWith('table ');
  const template = chooseTemplate(format, isTable);
  const rendered: string[] = [];
  for (const row of rows) {
    const result = renderTemplate(template, row);
    if (result.kind === 'unsupported') {
      return null;
    }
    rendered.push(result.text);
  }
  if (isTable) {
    return tableFromTemplate(template, rendered);
  }
  // Some ubuntu steps hold line breaks, which a terminal shows as separate lines.
  return rendered.flatMap((text) => text.split('\n'));
}

function chooseTemplate(format: string, isTable: boolean): string {
  if (format === 'json') {
    return '{{json .}}';
  }
  return isTable ? format.slice('table '.length) : format;
}

function tableFromTemplate(template: string, rendered: readonly string[]): string[] | null {
  const fieldPattern = /\{\{\s*\.(\w+)\s*\}\}/g;
  const fields = [...template.matchAll(fieldPattern)].map((match) => match[1] ?? '');
  if (fields.some((field) => HEADINGS[field] === undefined)) {
    return null;
  }
  const headings = template.replace(
    fieldPattern,
    (_match, field: string) => HEADINGS[field] ?? field,
  );
  return formatTable(
    headings.split('\t'),
    rendered.map((line) => line.split('\t')),
  );
}
