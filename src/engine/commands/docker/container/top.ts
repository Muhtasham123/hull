import {
  findUserNameIn,
  hostParentPidOf,
  hostPidOf,
  listProcesses,
} from '../../../behaviours/processes';
import { findEntry, hostFileView } from '../../../files/file-view';
import { DOCKER_TOP_TABLE, formatTable } from '../../../format/table';
import { createLine, PlanBuilder } from '../../../plan/plan-builder';
import { lookUpContainer } from '../../../state/selectors';
import type { CommandContext, CommandDefinition, ParsedCommand } from '../../../types/command';
import type { Container, Machine } from '../../../types/machine';
import type { CommandPlan } from '../../../types/plan';
import { planUnsupported } from '../errors';
import { isRestartingMessage, noSuchContainer } from './each-container';

/*
 * "docker top": the container's processes as the host's own "ps -ef" sees them, with
 * the host's process IDs and user names. The simulated host is Ubuntu, whose "ps" is
 * GNU's, so the columns are those of docs/real-output/01-images-containers-volumes-networks.md.
 * Which processes run comes from 11-container-tools.md; errors from 11 and 06.
 */

export const topCommand: CommandDefinition = {
  path: ['docker', 'container', 'top'],
  aliases: [['docker', 'top']],
  completes: 'containers',
  summary: 'Display the running processes of a container',
  usage: 'docker container top CONTAINER [ps OPTIONS]',
  options: [],
  minArguments: 1,
  maxArguments: null,
  // Everything after the container is for "ps", such as "docker top web -o pid".
  stopsAtFirstArgument: true,
  plan: planTop,
};

const HEADINGS = ['UID', 'PID', 'PPID', 'C', 'STIME', 'TTY', 'TIME', 'CMD'];
const DAY_MS = 24 * 60 * 60 * 1000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function planTop(parsed: ParsedCommand, context: CommandContext): CommandPlan {
  const [typed = '', ...psOptions] = parsed.arguments;
  if (psOptions.length > 0) {
    return planUnsupported(context.machine, `docker top with ps options: ${psOptions.join(' ')}`);
  }
  const builder = new PlanBuilder(context.machine);
  const found = lookUpContainer(context.machine, typed);
  if (found.kind === 'ambiguous') {
    return planUnsupported(
      context.machine,
      `a container ID prefix that fits more than one: ${typed}`,
    );
  }
  if (found.kind === 'missing') {
    return builder.fail(noSuchContainer(typed), 1);
  }
  const container = found.value;
  if (container.status === 'created' || container.status === 'exited') {
    return builder.fail(`Error response from daemon: container ${container.id} is not running`, 1);
  }
  if (container.status === 'restarting') {
    return builder.fail(isRestartingMessage(container), 1);
  }
  const image = context.machine.images[container.imageId];
  if (container.status !== 'running' || image === undefined) {
    return planUnsupported(
      context.machine,
      `docker top of a container that is ${container.status}`,
    );
  }
  const list = listProcesses(container, image);
  if (list.kind === 'unknown-user') {
    return planUnsupported(context.machine, `docker top of a process that runs as ${list.user}`);
  }
  const rows = list.processes.map((process) => [
    hostUserName(context.machine, process.uid),
    String(hostPidOf(container, process)),
    String(hostParentPidOf(container, process)),
    '0',
    formatStartTime(container, context.nowMs),
    container.hasTty ? 'pts/0' : '?',
    '00:00:00',
    process.command,
  ]);
  builder.addStep({
    title: 'List the processes',
    narration:
      "The host sees the container's processes as its own, with its own process IDs: a container is a group of host processes.",
    events: [
      { type: 'trace.api-request', method: 'GET', path: `/containers/${container.name}/top` },
    ],
    output: formatTable(HEADINGS, rows, DOCKER_TOP_TABLE).map((line) => createLine(line)),
    durationMs: 100,
  });
  return builder.succeed();
}

/** The host knows its own users only, so a user that only the image has shows as a number. */
function hostUserName(machine: Machine, uid: number): string {
  const passwd = findEntry(hostFileView(machine), '/etc/passwd');
  const content = passwd?.kind === 'file' ? (passwd.content ?? '') : '';
  return findUserNameIn(content, uid) ?? String(uid);
}

/** GNU ps shows the time a process started today, and only the day for older ones. */
function formatStartTime(container: Container, nowMs: number): string {
  const startedAtMs = container.startedAtMs ?? nowMs;
  const date = new Date(startedAtMs);
  if (nowMs - startedAtMs < DAY_MS) {
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`;
  }
  return `${MONTHS[date.getUTCMonth()] ?? ''}${String(date.getUTCDate()).padStart(2, '0')}`;
}
