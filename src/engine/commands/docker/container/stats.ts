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
import type { CommandPlan, OutputLine, StatsView } from '../../../types/plan';
import { createFrame } from '../../live-frame';
import { planUnsupported } from '../errors';
import { HOST_MEMORY_BYTES } from './container-options';
import { noSuchContainer } from './each-container';

/*
 * "docker stats": measurements of each container's CPU, memory,
 * network, disk and processes. Layout, zeros and errors from
 * docs/real-output/11-container-tools.md and 01-images-containers-volumes-networks.md;
 * the numbers from behaviours/resource-usage.ts. The memory limit of a container
 * without one is the simulated host's 8 GiB, from 08-simulator-spec.md, section 11.
 * Without --no-stream the table is drawn again and again until Ctrl+C, as recorded in
 * 19-live-screens.md. The measured values are fixed, so only the containers can change.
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

/** Docker draws every half second; the page looks at the clock once a second. */
const FRAME_INTERVAL_MS = 1000;
/** The daemon needs two measurements before it can tell how busy a CPU is. */
const FIRST_FRAME_MS = 1000;

type StatsRow = Record<string, string>;

type StatsRequest = Pick<StatsView, 'typedNames' | 'isAll' | 'format'>;

type Measurement =
  | { kind: 'measured'; containers: readonly Container[]; lines: string[] }
  | { kind: 'missing'; typed: string }
  | { kind: 'unsupported'; what: string };

function planStats(parsed: ParsedCommand, context: CommandContext): CommandPlan {
  const { format, 'no-stream': noStream } = parsed.options;
  const isLive = noStream !== true;
  const request: StatsRequest = {
    typedNames: [...parsed.arguments],
    isAll: parsed.options['all'] === true,
    format: typeof format === 'string' ? format : null,
  };
  if (isLive && !context.isTerminal) {
    return planUnsupported(context.machine, 'docker stats without --no-stream into a pipe or file');
  }
  const measurement = measureAll(request, context.machine, context.nowMs, isLive);
  if (measurement.kind === 'missing') {
    return new PlanBuilder(context.machine).fail(noSuchContainer(measurement.typed), 1);
  }
  if (measurement.kind === 'unsupported') {
    return planUnsupported(context.machine, measurement.what);
  }
  const builder = new PlanBuilder(context.machine);
  const step = {
    title: 'Measure the containers',
    narration:
      "The daemon reads each container's cgroup: how much CPU, memory and disk its processes use.",
    events: measurement.containers.map((container) => ({
      type: 'trace.api-request' as const,
      method: 'GET',
      path: `/containers/${container.name}/stats${isLive ? '' : '?stream=false'}`,
    })),
  };
  if (!isLive) {
    const output = measurement.lines.map((line) => createLine(line));
    builder.addStep({ ...step, output, durationMs: 300 });
    return builder.succeed();
  }
  const view: StatsView = {
    kind: 'live-view',
    program: 'stats',
    ...request,
    nextFrameAtMs: context.nowMs + FIRST_FRAME_MS + FRAME_INTERVAL_MS,
  };
  builder.addStep({ ...step, durationMs: FIRST_FRAME_MS, attachment: view });
  builder.addStep({ title: 'Show the table', output: [createStatsFrame(measurement.lines)] });
  return builder.succeed(view);
}

/** The table as it is now. No output when a watched container was removed: the last one stays. */
export function drawStatsFrame(
  view: StatsView,
  input: { machine: Machine; nowMs: number },
): { output: OutputLine[]; view: StatsView } {
  const measurement = measureAll(view, input.machine, input.nowMs, true);
  const output = measurement.kind === 'measured' ? [createStatsFrame(measurement.lines)] : [];
  return { output, view: { ...view, nextFrameAtMs: input.nowMs + FRAME_INTERVAL_MS } };
}

/** Docker leaves an empty row below the table, and the cursor on the row after it. */
function createStatsFrame(lines: readonly string[]): OutputLine {
  return createFrame([...lines, '', '']);
}

function measureAll(
  request: StatsRequest,
  machine: Machine,
  nowMs: number,
  isLive: boolean,
): Measurement {
  const chosen = chooseContainers(request, machine);
  if (chosen.kind !== 'chosen') {
    return chosen;
  }
  const rows: StatsRow[] = [];
  for (const { container, typed } of chosen.containers) {
    const row = measure(machine, container, typed, nowMs);
    if (row === null) {
      const command = container.command.join(' ');
      return {
        kind: 'unsupported',
        what: `docker stats of ${container.imageReference} running ${command}`,
      };
    }
    rows.push(row);
  }
  // With nothing to measure, only the live view shows the headings.
  const lines = rows.length === 0 && !isLive ? [] : formatRows(rows, request.format);
  if (lines === null) {
    return { kind: 'unsupported', what: `docker stats --format ${String(request.format)}` };
  }
  const containers = chosen.containers.map(({ container }) => container);
  return { kind: 'measured', containers, lines };
}

type ChosenContainers =
  | { kind: 'chosen'; containers: { container: Container; typed: string }[] }
  | { kind: 'missing'; typed: string }
  | { kind: 'unsupported'; what: string };

/** The named containers in the order given, or else the running ones, newest first. */
function chooseContainers({ typedNames, isAll }: StatsRequest, machine: Machine): ChosenContainers {
  if (typedNames.length === 0) {
    const containers = listContainers(machine)
      .filter(
        (container) => isAll || container.status === 'running' || container.status === 'paused',
      )
      .map((container) => ({ container, typed: container.name }));
    return { kind: 'chosen', containers };
  }
  const containers: { container: Container; typed: string }[] = [];
  for (const typed of typedNames) {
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
  // The numbers of a container that is filling its memory change too fast to have been recorded.
  const usage = container.plannedExit?.isOutOfMemory === true ? null : recordedUsageOf(image);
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
function formatRows(rows: readonly StatsRow[], typedFormat: string | null): string[] | null {
  const format = typedFormat === null ? 'table' : readEscapes(typedFormat);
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
