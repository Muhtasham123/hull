import { readEscapes, renderTemplate } from '../../../format/go-template';
import type { TemplateValue } from '../../../format/go-template';
import { formatAge } from '../../../format/age';
import { shortenId } from '../../../format/id';
import { formatTable } from '../../../format/table';
import { createLine, PlanBuilder } from '../../../plan/plan-builder';
import { listContainers } from '../../../state/selectors';
import type { CommandContext, CommandDefinition, ParsedCommand } from '../../../types/command';
import type { Container } from '../../../types/machine';
import type { CommandPlan } from '../../../types/plan';
import { planUnsupported } from '../errors';
import { readImageReference, shortName } from '../image-reference';
import { commandCell, goTime, portsText, stateText, statusText } from './container-format';

/*
 * "docker ps" and "docker container ls". Texts from docs/real-output/08-containers.md.
 */

export const psCommand: CommandDefinition = {
  path: ['docker', 'container', 'ls'],
  aliases: [
    ['docker', 'container', 'list'],
    ['docker', 'container', 'ps'],
    ['docker', 'ps'],
  ],
  summary: 'List containers',
  usage: 'docker container ls [OPTIONS]',
  options: [
    { name: 'all', shortName: 'a', kind: 'flag', description: 'Show all containers' },
    { name: 'quiet', shortName: 'q', kind: 'flag', description: 'Only display container IDs' },
    { name: 'last', shortName: 'n', kind: 'number', description: 'Show n last created' },
    { name: 'latest', shortName: 'l', kind: 'flag', description: 'Show the latest created' },
    { name: 'no-trunc', kind: 'flag', description: "Don't truncate output" },
    { name: 'filter', shortName: 'f', kind: 'filter', description: 'Filter output' },
    { name: 'format', kind: 'text', description: 'Format output' },
  ],
  minArguments: 0,
  maxArguments: 0,
  plan: planPs,
};

const HEADINGS = ['CONTAINER ID', 'IMAGE', 'COMMAND', 'CREATED', 'STATUS', 'PORTS', 'NAMES'];

/** The heading Docker gives each field in a "table" format. */
const FIELD_HEADINGS: Readonly<Record<string, string>> = {
  ID: 'CONTAINER ID',
  Image: 'IMAGE',
  Command: 'COMMAND',
  CreatedAt: 'CREATED AT',
  RunningFor: 'CREATED',
  Ports: 'PORTS',
  State: 'STATE',
  Status: 'STATUS',
  Names: 'NAMES',
  Labels: 'LABELS',
};

function planPs(parsed: ParsedCommand, context: CommandContext): CommandPlan {
  const { options } = parsed;
  const selected = selectContainers(parsed, context);
  if (selected === null) {
    return planUnsupported(
      context.machine,
      `${context.commandPath} --filter ${String(options['filter'])}`,
    );
  }
  const isTruncated = options['no-trunc'] !== true;
  const builder = new PlanBuilder(context.machine);
  const lines = formatLines(selected, parsed, context, isTruncated);
  if (lines === null) {
    return planUnsupported(
      context.machine,
      `${context.commandPath} --format ${String(options['format'])}`,
    );
  }
  builder.addStep({
    title: 'List containers',
    narration:
      options['all'] === true
        ? 'Every container, stopped ones too.'
        : 'Only running containers are listed. Add -a to see stopped ones.',
    events: [{ type: 'trace.api-request', method: 'GET', path: '/containers/json' }],
    output: lines.map((text) => createLine(text)),
  });
  return builder.succeed();
}

function selectContainers(parsed: ParsedCommand, context: CommandContext): Container[] | null {
  const { options } = parsed;
  const last = readLastCount(options);
  const showsAll = options['all'] === true || last > 0;
  let containers = listContainers(context.machine);
  if (!showsAll) {
    containers = containers.filter(
      (container) => container.status === 'running' || container.status === 'paused',
    );
  }
  const filters = Array.isArray(options['filter']) ? (options['filter'] as readonly string[]) : [];
  for (const filter of filters) {
    const matcher = readFilter(filter, context);
    if (matcher === null) {
      return null;
    }
    containers = containers.filter(matcher);
  }
  return last > 0 ? containers.slice(0, last) : containers;
}

/** "-n 3" shows the 3 newest containers, "-l" the newest one, whatever their state. */
function readLastCount(options: ParsedCommand['options']): number {
  if (typeof options['last'] === 'number') {
    return options['last'];
  }
  return options['latest'] === true ? 1 : -1;
}

function readFilter(
  filter: string,
  context: CommandContext,
): ((container: Container) => boolean) | null {
  const separator = filter.indexOf('=');
  const key = filter.slice(0, separator);
  const value = filter.slice(separator + 1);
  switch (key) {
    case 'name':
      return (container) => container.name.includes(value);
    case 'status':
      return (container) => container.status === value;
    case 'label':
      return (container) => matchesLabel(container, value);
    case 'ancestor':
      return (container) => isAncestor(container, value, context);
    default:
      return null;
  }
}

function matchesLabel(container: Container, filter: string): boolean {
  const separator = filter.indexOf('=');
  if (separator === -1) {
    return filter in container.labels;
  }
  return container.labels[filter.slice(0, separator)] === filter.slice(separator + 1);
}

function isAncestor(container: Container, text: string, context: CommandContext): boolean {
  const reading = readImageReference(text);
  const image = context.machine.images[container.imageId];
  if (image === undefined) {
    return false;
  }
  if (reading.kind === 'name') {
    return image.tags.includes(shortName(reading.reference));
  }
  return image.id.replace('sha256:', '').startsWith(text);
}

function formatLines(
  containers: readonly Container[],
  parsed: ParsedCommand,
  context: CommandContext,
  isTruncated: boolean,
): string[] | null {
  const { options } = parsed;
  if (options['quiet'] === true) {
    return containers.map((container) => (isTruncated ? shortenId(container.id) : container.id));
  }
  const format = typeof options['format'] === 'string' ? readEscapes(options['format']) : null;
  if (format === null || format === 'table') {
    const rows = containers.map((container) => tableRow(container, context, isTruncated));
    return formatTable(HEADINGS, rows);
  }
  return formatWithTemplate(containers, format, context, isTruncated);
}

function tableRow(container: Container, context: CommandContext, isTruncated: boolean): string[] {
  return [
    isTruncated ? shortenId(container.id) : container.id,
    container.imageReference,
    commandCell(container, isTruncated),
    formatAge(container.createdAtMs, context.nowMs),
    statusText(container, context.nowMs),
    portsText(container, context.machine),
    container.name,
  ];
}

function formatWithTemplate(
  containers: readonly Container[],
  format: string,
  context: CommandContext,
  isTruncated: boolean,
): string[] | null {
  const isTable = format.startsWith('table ');
  const template = isTable ? format.slice('table '.length) : format;
  const rendered: string[] = [];
  for (const container of containers) {
    const result = renderTemplate(template, templateData(container, context, isTruncated));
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

function templateData(
  container: Container,
  context: CommandContext,
  isTruncated: boolean,
): TemplateValue {
  return {
    ID: isTruncated ? shortenId(container.id) : container.id,
    Image: container.imageReference,
    Command: commandCell(container, isTruncated),
    CreatedAt: goTime(container.createdAtMs),
    RunningFor: formatAge(container.createdAtMs, context.nowMs),
    Ports: portsText(container, context.machine),
    State: stateText(container),
    Status: statusText(container, context.nowMs),
    Names: container.name,
    Labels: Object.entries(container.labels)
      .map(([key, value]) => `${key}=${value}`)
      .join(','),
  };
}
