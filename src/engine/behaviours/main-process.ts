import { findCatalogueImageById } from '../catalogue/catalogue';
import type { Container, Image, LogLine } from '../types/machine';
import { logLinesAt } from './log-times';
import type { RecordedLog } from './log-times';
import {
  HELLO_WORLD,
  NGINX_ALPINE_START,
  NGINX_DEBIAN_START,
  POSTGRES_ALPINE_START,
  POSTGRES_DEBIAN_START,
  POSTGRES_WITHOUT_PASSWORD,
  REDIS_ALPINE_START,
  REDIS_DEBIAN_START,
} from './recorded-logs';

/*
 * What the image's own main process does when a container starts it with the
 * image's default command: what it logs, whether it ends by itself, and how it
 * ends when stopped. A command the student gives instead is a program, planned in
 * commands/in-container.
 */

export interface ServerStart {
  logs: LogLine[];
  /** Null when it runs until something stops it. */
  exitsAfterMs: number | null;
  /** The exit code when it ends by itself. */
  exitCode: number;
}

/** How long the server takes to give up, such as postgres without a password. */
const QUICK_EXIT_MS = 1000;
/** The simulated host has 4 CPUs, and nginx starts one worker for each. */
export const NGINX_WORKER_PIDS = [20, 21, 22, 23];

/** True when the container runs the image's own command, not one the student typed. */
export function runsDefaultCommand(container: Container, image: Image): boolean {
  const defaultCommand = [...image.config.entrypoint, ...image.config.cmd];
  return (
    container.command.length === defaultCommand.length &&
    container.command.every((word, index) => word === defaultCommand[index])
  );
}

/**
 * The start of a server image's main process. "timesStarted" counts earlier starts of
 * the same container, because nginx logs one line differently the second time.
 */
export function startServer(
  container: Container,
  image: Image,
  atMs: number,
  timesStarted: number,
): ServerStart | null {
  const flavour = describeFlavour(image);
  switch (image.behaviourId) {
    case 'one-shot':
      return { logs: logLinesAt(HELLO_WORLD, atMs), exitsAfterMs: 0, exitCode: 0 };
    case 'web-server':
      return { logs: nginxStartLogs(flavour, atMs, timesStarted), exitsAfterMs: null, exitCode: 0 };
    case 'cache':
      return {
        logs: logLinesAt(flavour === 'alpine' ? REDIS_ALPINE_START : REDIS_DEBIAN_START, atMs),
        exitsAfterMs: null,
        exitCode: 0,
      };
    case 'database':
      return startPostgres(container, flavour, atMs);
    default:
      return null;
  }
}

type Flavour = 'alpine' | 'debian';

function describeFlavour(image: Image): Flavour {
  const entry = findCatalogueImageById(image.id);
  const isAlpine = entry?.repository === 'alpine' || entry?.tag.includes('alpine') === true;
  return isAlpine ? 'alpine' : 'debian';
}

function startPostgres(container: Container, flavour: Flavour, atMs: number): ServerStart {
  const hasPassword =
    (container.env['POSTGRES_PASSWORD'] ?? '') !== '' ||
    container.env['POSTGRES_HOST_AUTH_METHOD'] === 'trust';
  if (!hasPassword) {
    return {
      logs: logLinesAt(POSTGRES_WITHOUT_PASSWORD, atMs, 'stderr'),
      exitsAfterMs: QUICK_EXIT_MS,
      exitCode: 1,
    };
  }
  const log: RecordedLog = flavour === 'alpine' ? POSTGRES_ALPINE_START : POSTGRES_DEBIAN_START;
  return { logs: logLinesAt(log, atMs), exitsAfterMs: null, exitCode: 0 };
}

/**
 * The second start finds the IPv6 line already in default.conf, and says so instead,
 * as "docker logs web2" after "docker restart web2" shows in 08-containers.md.
 */
function nginxStartLogs(flavour: Flavour, atMs: number, timesStarted: number): LogLine[] {
  const log = flavour === 'alpine' ? NGINX_ALPINE_START : NGINX_DEBIAN_START;
  const logs = logLinesAt(log, atMs);
  if (timesStarted === 0) {
    return logs;
  }
  const checksum = logs.findIndex((line) => line.text.includes('Getting the checksum'));
  const replacement = {
    atMs,
    stream: 'stdout' as const,
    text: '10-listen-on-ipv6-by-default.sh: info: IPv6 listen already enabled',
  };
  return [...logs.slice(0, checksum), replacement, ...logs.slice(checksum + 2)];
}

/** The signal "docker stop" sends: nginx's image asks for SIGQUIT. */
export type StopSignal = 'SIGQUIT' | 'SIGTERM' | 'SIGINT';

/**
 * What nginx logs as it shuts down, in the order "docker logs web2" shows for its
 * two workers in 08-containers.md, for each of the simulated host's four workers.
 * Other servers' shutdown lines were not recorded, so they log nothing.
 */
export function stopServerLogs(image: Image, signal: StopSignal, atMs: number): LogLine[] {
  if (image.behaviourId !== 'web-server') {
    return [];
  }
  const stamp = formatNginxTime(atMs);
  const header =
    signal === 'SIGINT'
      ? `${stamp} [notice] 1#1: signal 2 (SIGINT) received, exiting`
      : `${stamp} [notice] 1#1: signal 3 (SIGQUIT) received, shutting down`;
  const workerLines =
    signal === 'SIGINT'
      ? NGINX_WORKER_PIDS.flatMap((pid) => [`${pidTag(pid)}: exiting`, `${pidTag(pid)}: exit`])
      : NGINX_WORKER_PIDS.flatMap((pid) => [
          `${pidTag(pid)}: gracefully shutting down`,
          `${pidTag(pid)}: exiting`,
          `${pidTag(pid)}: exit`,
        ]);
  const [firstPid] = NGINX_WORKER_PIDS;
  const texts = [
    header,
    ...workerLines.map((text) => `${stamp} [notice] ${text}`),
    `${stamp} [notice] 1#1: signal 17 (SIGCHLD) received from ${String(firstPid)}`,
    ...NGINX_WORKER_PIDS.map(
      (pid) => `${stamp} [notice] 1#1: worker process ${String(pid)} exited with code 0`,
    ),
    `${stamp} [notice] 1#1: exit`,
  ];
  return texts.map((text) => ({ atMs, stream: 'stderr', text }));
}

function pidTag(pid: number): string {
  return `${String(pid)}#${String(pid)}`;
}

export function formatNginxTime(atMs: number): string {
  const date = new Date(atMs);
  const pad = (value: number) => String(value).padStart(2, '0');
  return (
    `${String(date.getUTCFullYear())}/${pad(date.getUTCMonth() + 1)}/${pad(date.getUTCDate())} ` +
    `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())}`
  );
}

/** The signal the image asks "docker stop" to send. */
export function stopSignalOf(image: Image): StopSignal {
  return image.behaviourId === 'web-server' ? 'SIGQUIT' : 'SIGTERM';
}
