import { createLine, PlanBuilder } from '../../../plan/plan-builder';
import { isContainerUp, lookUpContainer } from '../../../state/selectors';
import type { CommandContext, CommandDefinition, ParsedCommand } from '../../../types/command';
import type { Container, LogLine } from '../../../types/machine';
import type { OutputLine } from '../../../types/plan';
import { planUnsupported } from '../errors';
import { noSuchContainer } from './each-container';

/*
 * "docker logs". Texts from docs/real-output/08-containers.md.
 */

export const logsCommand: CommandDefinition = {
  path: ['docker', 'container', 'logs'],
  completes: 'containers',
  aliases: [['docker', 'logs']],
  summary: 'Fetch the logs of a container',
  usage: 'docker container logs [OPTIONS] CONTAINER',
  options: [
    { name: 'follow', shortName: 'f', kind: 'flag', description: 'Follow log output' },
    { name: 'tail', shortName: 'n', kind: 'text', description: 'Number of lines to show' },
    { name: 'since', kind: 'text', description: 'Show logs since a time' },
    { name: 'timestamps', shortName: 't', kind: 'flag', description: 'Show timestamps' },
  ],
  minArguments: 1,
  maxArguments: 1,
  plan: planLogs,
};

const UNIT_MS: Readonly<Record<string, number>> = { s: 1000, m: 60_000, h: 3_600_000 };

function planLogs(parsed: ParsedCommand, context: CommandContext) {
  const typed = parsed.arguments[0] ?? '';
  const found = lookUpContainer(context.machine, typed);
  if (found.kind === 'ambiguous') {
    return planUnsupported(
      context.machine,
      `a container ID prefix that fits more than one: ${typed}`,
    );
  }
  if (found.kind === 'missing') {
    return new PlanBuilder(context.machine).fail(noSuchContainer(typed), 1);
  }
  const container = found.value;
  const selected = selectLines(container, parsed, context);
  if (selected === null) {
    return planUnsupported(context.machine, `${context.commandPath} with those options`);
  }
  const hasTimestamps = parsed.options['timestamps'] === true;
  const builder = new PlanBuilder(context.machine);
  builder.addStep({
    title: 'Read the logs',
    narration: 'Docker kept everything the main process printed, and prints it again.',
    events: [
      { type: 'trace.api-request', method: 'GET', path: `/containers/${container.id}/logs` },
    ],
    output: selected.map((line) => logLineToOutput(line, hasTimestamps)),
  });
  // Between two runs of a restart policy no process writes, so there is nothing to follow.
  const hasProcess = isContainerUp(container) && container.status !== 'restarting';
  if (parsed.options['follow'] === true && hasProcess) {
    return builder.succeed({
      kind: 'following-logs',
      containerId: container.id,
      hasTimestamps,
      shownUntilMs: writtenUntilMs(container, context.nowMs),
    });
  }
  return builder.succeed();
}

function selectLines(
  container: Container,
  parsed: ParsedCommand,
  context: CommandContext,
): LogLine[] | null {
  const untilMs = writtenUntilMs(container, context.nowMs);
  let lines = container.logs.filter((line) => line.atMs <= untilMs);
  const since = parsed.options['since'];
  if (typeof since === 'string') {
    const match = /^(\d+)([smh])$/.exec(since);
    if (match === null) {
      return null;
    }
    const fromMs = context.nowMs - Number(match[1]) * (UNIT_MS[match[2] ?? 's'] ?? 1000);
    lines = lines.filter((line) => line.atMs >= fromMs);
  }
  const tail = parsed.options['tail'];
  if (typeof tail === 'string' && tail !== 'all') {
    if (!/^\d+$/.test(tail)) {
      return null;
    }
    const count = Number(tail);
    lines = count === 0 ? [] : lines.slice(-count);
  }
  return lines;
}

/**
 * A server that is still starting has lines that it writes only later. The commands of one
 * typed line share one time, so a container may have started after it.
 */
function writtenUntilMs(container: Container, nowMs: number): number {
  return Math.max(nowMs, container.startedAtMs ?? 0);
}

/** "-t" puts Docker's own time in front, with nanoseconds: 2026-12-27T20:38:05.502028400Z. */
export function logLineToOutput(line: LogLine, hasTimestamps: boolean): OutputLine {
  const prefix = hasTimestamps
    ? `${new Date(line.atMs).toISOString().replace('Z', '000000Z')} `
    : '';
  return createLine(`${prefix}${line.text}`, 'normal', line.stream);
}
