import { listProcesses } from '../../../behaviours/processes';
import {
  NETWORK_RECEIVED_BYTES,
  NETWORK_SENT_BYTES,
  recordedUsageOf,
} from '../../../behaviours/resource-usage';
import { readEscapes, renderTemplate } from '../../../format/go-template';
import { shortenId } from '../../../format/id';
import { formatBinarySize, formatDecimalSize } from '../../../format/size';
import { formatTable } from '../../../format/table';
import { createLine, PlanBuilder } from '../../../plan/plan-builder';
import { listContainers, lookUpContainer } from '../../../state/selectors';
import type { CommandContext, CommandDefinition, ParsedCommand } from '../../../types/command';
import type { Container, Machine } from '../../../types/machine';
import type { CommandPlan } from '../../../types/plan';
import { planUnsupported } from '../errors';
import { HOST_MEMORY_BYTES } from './container-options';
import { noSuchContainer } from './each-container';

/*
 * "docker stats --no-stream": one measurement of each container's CPU, memory,
 * network, disk and processes. Layout, zeros and errors from
 * docs/real-output/11-container-tools.md and 01-images-containers-volumes-networks.md;
 * the numbers from behaviours/resource-usage.ts. The memory limit of a container
 * without one is the simulated host's 8 GiB, from 08-simulator-spec.md, section 11.
 * Without --no-stream, Docker redraws the table every second until Ctrl+C, which is
 * not simulated.
 */

export const statsCommand: CommandDefinition = {
  path: ['docker', 'container', 'stats'],
  aliases: [['docker', 'stats']],
  completes: 'containers',
  summary: 'Display a live stream of container(s) resource usage statistics',
  usage: 'docker container stats [OPTIONS] [CONTAINER...]',
  options: [
    {
      name: 'all',
      shortName: 'a',
      kind: 'flag',
      description: 'Show all containers (default shows just running)',
    },
    { name: 'format', kind: 'text', description: 'Format output using a custom template' },
    {
      name: 'no-stream',
      kind: 'flag',
      description: 'Disable streaming stats and only pull the first result',
    },
  ],
  minArguments: 0,
  maxArguments: null,
  plan: planStats,
};

const ZERO_TEXT = { cpu: '0.00%', pair: '0B / 0B' };

/** The headings a "table" format gives each field, from the default table's headings. */
const HEADINGS: Readonly<Record<string, string>> = {
  ID: 'CONTAINER ID',
  Name: 'NAME',
  CPUPerc: 'CPU %',
  MemUsage: 'MEM USAGE / LIMIT',
  MemPerc: 'MEM %',
  NetIO: 'NET I/O',
  BlockIO: 'BLOCK I/O',
  PIDs: 'PIDS',
};
const DEFAULT_FIELDS = ['ID', 'Name', 'CPUPerc', 'MemUsage', 'MemPerc', 'NetIO', 'BlockIO', 'PIDs'];

type StatsRow = Record<string, string>;

function planStats(parsed: ParsedCommand, context: CommandContext): CommandPlan {
  if (parsed.options['no-stream'] !== true) {
    return planUnsupported(context.machine, 'docker stats without --no-stream: a live view');
  }
  const chosen = chooseContainers(parsed, context.machine);
  if (chosen.kind === 'missing') {
    return new PlanBuilder(context.machine).fail(noSuchContainer(chosen.typed), 1);
  }
  if (chosen.kind === 'unsupported') {
    return planUnsupported(context.machine, chosen.what);
  }
  const rows: StatsRow[] = [];
  for (const { container, typed } of chosen.containers) {
    const row = measure(context.machine, container, typed, context.nowMs);
    if (row === null) {
      return planUnsupported(
        context.machine,
        `docker stats of ${container.imageReference} running ${container.command.join(' ')}`,
      );
    }
    rows.push(row);
  }
  const lines = formatRows(rows, parsed.options['format']);
  if (lines === null) {
    return planUnsupported(
      context.machine,
      `docker stats --format ${String(parsed.options['format'])}`,
    );
  }
  const builder = new PlanBuilder(context.machine);
  builder.addStep({
    title: 'Measure the containers',
    narration:
      "The daemon reads each container's cgroup: how much CPU, memory and disk its processes use.",
    events: chosen.containers.map(({ container }) => ({
      type: 'trace.api-request' as const,
      method: 'GET',
      path: `/containers/${container.name}/stats?stream=false`,
    })),
    output: lines.map((line) => createLine(line)),
    durationMs: 300,
  });
  return builder.succeed();
}

type ChosenContainers =
  | { kind: 'chosen'; containers: { container: Container; typed: string }[] }
  | { kind: 'missing'; typed: string }
  | { kind: 'unsupported'; what: string };

/** The named containers in the order given, or else the running ones, newest first. */
function chooseContainers(parsed: ParsedCommand, machine: Machine): ChosenContainers {
  if (parsed.arguments.length === 0) {
    const isAll = parsed.options['all'] === true;
    const containers = listContainers(machine)
      .filter(
        (container) => isAll || container.status === 'running' || container.status === 'paused',
      )
      .map((container) => ({ container, typed: container.name }));
    return { kind: 'chosen', containers };
  }
  const containers: { container: Container; typed: string }[] = [];
  for (const typed of parsed.arguments) {
    const found = lookUpContainer(machine, typed);
    if (found.kind === 'ambiguous') {
      return {
        kind: 'unsupported',
        what: `a container ID prefix that fits more than one: ${typed}`,
      };
    }
    // One missing name stops the whole command, as "docker stats al nope lim" shows.
    if (found.kind === 'missing') {
      return { kind: 'missing', typed };
    }
    containers.push({ container: found.value, typed });
  }
  return { kind: 'chosen', containers };
}

/** One container's values, or null when its image was not measured running this. */
function measure(
  machine: Machine,
  container: Container,
  typed: string,
  nowMs: number,
): StatsRow | null {
  const identity = { ID: shortenId(container.id), Name: container.name, Container: typed };
  const isUp = container.status === 'running' || container.status === 'paused';
  const image = machine.images[container.imageId];
  if (!isUp || image === undefined) {
    return {
      ...identity,
      CPUPerc: ZERO_TEXT.cpu,
      MemUsage: ZERO_TEXT.pair,
      MemPerc: ZERO_TEXT.cpu,
      NetIO: ZERO_TEXT.pair,
      BlockIO: ZERO_TEXT.pair,
      PIDs: '0',
    };
  }
  const usage = recordedUsageOf(image);
  const processes = listProcesses(machine, container, image, nowMs);
  if (usage === null || processes.kind !== 'listed') {
    return null;
  }
  const limit = container.limits.memoryBytes ?? HOST_MEMORY_BYTES;
  const isConnected = container.endpoints.length > 0;
  // A paused container's processes are frozen, so they use no CPU.
  const cpuPercent = container.status === 'paused' ? 0 : usage.cpuPercent;
  return {
    ...identity,
    CPUPerc: `${cpuPercent.toFixed(2)}%`,
    MemUsage: `${formatBinarySize(usage.memoryBytes)} / ${formatBinarySize(limit)}`,
    MemPerc: `${((usage.memoryBytes / limit) * 100).toFixed(2)}%`,
    NetIO: isConnected
      ? `${formatDecimalSize(NETWORK_RECEIVED_BYTES)} / ${formatDecimalSize(NETWORK_SENT_BYTES)}`
      : ZERO_TEXT.pair,
    BlockIO: `${formatDecimalSize(usage.blockReadBytes)} / ${formatDecimalSize(usage.blockWrittenBytes)}`,
    PIDs: String(processes.processes.length),
  };
}

/** The default table, a "table ..." template or a plain one; null for one it cannot show. */
function formatRows(rows: readonly StatsRow[], formatOption: unknown): string[] | null {
  if (rows.length === 0) {
    // With nothing to measure Docker prints nothing at all, not even the headings.
    return [];
  }
  const format = typeof formatOption === 'string' ? readEscapes(formatOption) : 'table';
  if (format === 'table') {
    return formatTable(
      DEFAULT_FIELDS.map((field) => HEADINGS[field] ?? field),
      rows.map((row) => DEFAULT_FIELDS.map((field) => row[field] ?? '')),
    );
  }
  const isTable = format.startsWith('table ');
  const template = isTable ? format.slice('table '.length) : format;
  const rendered: string[] = [];
  for (const row of rows) {
    // Docker's JSON lists the fields in alphabetical order.
    const sortedRow = Object.fromEntries(
      Object.entries(row).sort(([first], [second]) => (first < second ? -1 : 1)),
    );
    const result = renderTemplate(template, sortedRow);
    if (result.kind === 'unsupported') {
      return null;
    }
    rendered.push(result.text);
  }
  if (!isTable) {
    return rendered;
  }
  const fields = [...template.matchAll(/\{\{\s*\.(\w+)\s*\}\}/g)].map((match) => match[1] ?? '');
  if (fields.some((field) => HEADINGS[field] === undefined)) {
    return null;
  }
  const headings = template.replace(
    /\{\{\s*\.(\w+)\s*\}\}/g,
    (_match, field: string) => HEADINGS[field] ?? field,
  );
  return formatTable(
    headings.split('\t'),
    rendered.map((line) => line.split('\t')),
  );
}
