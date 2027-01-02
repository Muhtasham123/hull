import { readEscapes, renderTemplate } from '../../../format/go-template';
import type { TemplateValue } from '../../../format/go-template';
import { formatAge } from '../../../format/age';
import { shortenId } from '../../../format/id';
import { formatTable } from '../../../format/table';
import { createLine, PlanBuilder } from '../../../plan/plan-builder';
import { isContainerUp, listContainers } from '../../../state/selectors';
import type { CommandContext, CommandDefinition, ParsedCommand } from '../../../types/command';
import type { Container, HealthStatus } from '../../../types/machine';
import type { CommandPlan } from '../../../types/plan';
import { planUnsupported } from '../errors';
import { readImageReference, shortName } from '../image-reference';
import {
  commandCell,
  goTime,
  imageCell,
  portsText,
  stateText,
  statusText,
} from './container-format';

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

const JSON_OF_ALL_FIELDS = /\{\{\s*json\s+\.\s*\}\}/;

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

/** Every filter "docker ps" knows. The daemon refuses any other. */
const FILTER_KEYS = new Set([
  'ancestor',
  'before',
  'exited',
  'expose',
  'health',
  'id',
  'is-task',
  'isolation',
  'label',
  'name',
  'network',
  'publish',
  'since',
  'status',
  'volume',
]);

const HEALTH_STATUSES: readonly HealthStatus[] = ['none', 'starting', 'healthy', 'unhealthy'];

function planPs(parsed: ParsedCommand, context: CommandContext): CommandPlan {
  const { options } = parsed;
  const unknownKey = readFilters(options).find((filter) => !FILTER_KEYS.has(filterKey(filter)));
  if (unknownKey !== undefined) {
    return new PlanBuilder(context.machine).fail(
      `Error response from daemon: invalid filter '${filterKey(unknownKey)}'`,
      1,
    );
  }
  const badHealth = readFilters(options).find(hasUnknownHealth);
  if (badHealth !== undefined) {
    const value = badHealth.slice('health='.length);
    return new PlanBuilder(context.machine).fail(
      `Error response from daemon: invalid filter '${badHealth}': invalid value for health (${value}): must be one of ${HEALTH_STATUSES.join(', ')}`,
      1,
    );
  }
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
    containers = containers.filter(isContainerUp);
  }
  for (const filter of readFilters(options)) {
    const matcher = readFilter(filter, context);
    if (matcher === null) {
      return null;
    }
    containers = containers.filter(matcher);
  }
  return last > 0 ? containers.slice(0, last) : containers;
}

function readFilters(options: ParsedCommand['options']): readonly string[] {
  return Array.isArray(options['filter']) ? (options['filter'] as readonly string[]) : [];
}

function hasUnknownHealth(filter: string): boolean {
  const value = filter.slice(filter.indexOf('=') + 1);
  return filterKey(filter) === 'health' && !HEALTH_STATUSES.some((status) => status === value);
}

function filterKey(filter: string): string {
  return filter.slice(0, filter.indexOf('='));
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
    case 'health':
      return (container) => container.health === value;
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
  const idText = image.id.replace('sha256:', '');
  // A short image ID such as "62223d644fa2" is also a valid name, so it is tried first.
  if (/^[0-9a-f]+$/.test(text) && idText.startsWith(text)) {
    return true;
  }
  if (reading.kind === 'name') {
    return image.tags.includes(shortName(reading.reference));
  }
  return idText.startsWith(text.replace('sha256:', ''));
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
    imageCell(container, context.machine, isTruncated),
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
  // Docker's JSON also has sizes, mounts, networks and the platform, which are not simulated.
  if (JSON_OF_ALL_FIELDS.test(template)) {
    return null;
  }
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
    Image: imageCell(container, context.machine, isTruncated),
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
