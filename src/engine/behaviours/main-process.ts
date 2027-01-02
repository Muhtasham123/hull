import { baseImageIdOf, findBaseImage } from '../catalogue/catalogue';
import { CATALOGUE_INDEX } from '../catalogue/catalogue-index';
import { needEngineData } from '../data/engine-data';
import type { Container, Image, LogLine } from '../types/machine';
import { logLinesAt } from './log-times';
import type { RecordedLog } from './log-times';
import type { NginxConfigResult } from './nginx-config';
import { findSiteFileState, isStockSiteFile } from './server-files';
import { isPostgresReady, postgresStartLogs, postgresStopLogs } from './postgres';
import { HELLO_WORLD, POSTGRES_WITHOUT_PASSWORD } from './recorded-logs';
import { redisStartLogs, redisStopLogs } from './redis';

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

/** A start the simulator cannot show. */
export interface UnsupportedStart {
  unsupported: string;
}

/** The start of a server image's main process, with the files as they are in the container. */
export function startServer(
  container: Container,
  image: Image,
  atMs: number,
): ServerStart | UnsupportedStart {
  switch (image.behaviourId) {
    case 'one-shot':
      return { logs: logLinesAt(HELLO_WORLD, atMs), exitsAfterMs: 0, exitCode: 0 };
    case 'web-server':
      return startNginx(container, image, atMs);
    case 'cache':
      return {
        logs: redisStartLogs(container, recordedStartOf(image), atMs),
        exitsAfterMs: null,
        exitCode: 0,
      };
    case 'database':
      return startPostgres(container, image, atMs);
    default:
      return { unsupported: `starting ${container.imageReference}` };
  }
}

/** What the server of a loaded image logged when it was recorded. */
function recordedStartOf(image: Image): RecordedLog {
  const entry = CATALOGUE_INDEX.find(({ imageId }) => imageId === baseImageIdOf(image));
  const log = entry?.dataName ? needEngineData(entry.dataName).startLog : undefined;
  if (log === undefined) {
    throw new Error(`No start is recorded for ${image.tags.join(', ')}.`);
  }
  return log;
}

/** Without one of these, the start script of postgres gives up. */
export function hasPostgresPassword({ env }: Container): boolean {
  return (env['POSTGRES_PASSWORD'] ?? '') !== '' || env['POSTGRES_HOST_AUTH_METHOD'] === 'trust';
}

function startPostgres(
  container: Container,
  image: Image,
  atMs: number,
): ServerStart | UnsupportedStart {
  if (!hasPostgresPassword(container)) {
    return {
      logs: logLinesAt(POSTGRES_WITHOUT_PASSWORD, atMs, 'stderr'),
      exitsAfterMs: QUICK_EXIT_MS,
      exitCode: 1,
    };
  }
  const logs = postgresStartLogs(container, image, atMs);
  return logs === null
    ? { unsupported: `starting ${container.imageReference} again after its setup was interrupted` }
    : { logs, exitsAfterMs: null, exitCode: 0 };
}

/**
 * Reads the settings of nginx as they are in the container now. Settings that nobody changed are
 * valid, and then the long list of everything nginx understands does not have to be loaded.
 */
export function checkNginxConfig(container: Container, image: Image): NginxConfigResult {
  const changedFiles = { ...container.built?.files, ...container.writableLayer };
  const isUnchanged = Object.keys(changedFiles).every(
    (path) => !path.startsWith('/etc/nginx/') || path === '/etc/nginx/conf.d' || path === SITE_FILE,
  );
  return isUnchanged && isStockSiteFile(container, image)
    ? { kind: 'valid' }
    : needEngineData('nginx-config').readNginxConfig(container);
}

/**
 * The start script logs what it finds in default.conf, then nginx reads its configuration.
 * It writes a mistake to its log twice: with the time, and with its name in front.
 */
function startNginx(
  container: Container,
  image: Image,
  atMs: number,
): ServerStart | UnsupportedStart {
  const config = checkNginxConfig(container, image);
  if (config.kind === 'unsupported') {
    return { unsupported: config.what };
  }
  const logs = nginxStartLogs(container, image, atMs);
  if (config.kind === 'valid') {
    return { logs, exitsAfterMs: null, exitCode: 0 };
  }
  const scriptLines = logs.slice(
    0,
    logs.findIndex((line) => line.text.includes('[notice]')),
  );
  const { level, message } = config;
  const mistake = [
    `${formatNginxTime(atMs)} [${level}] 1#1: ${message}`,
    `nginx: [${level}] ${message}`,
  ].map((text): LogLine => ({ atMs, stream: 'stderr', text }));
  return { logs: [...scriptLines, ...mistake], exitsAfterMs: QUICK_EXIT_MS, exitCode: 1 };
}

const IPV6_SCRIPT = '10-listen-on-ipv6-by-default.sh: info:';
const SITE_FILE = '/etc/nginx/conf.d/default.conf';

/** The start script adds an IPv6 line to the stock default.conf, and leaves any other alone. */
function nginxStartLogs(container: Container, image: Image, atMs: number): LogLine[] {
  const logs = logLinesAt(recordedStartOf(image), atMs);
  const checksum = logs.findIndex((line) => line.text.includes('Getting the checksum'));
  const note = (text: string): LogLine => ({
    atMs,
    stream: 'stdout',
    text: `${IPV6_SCRIPT} ${text}`,
  });
  const before = logs.slice(0, checksum);
  const after = logs.slice(checksum + 2);
  switch (findSiteFileState(container, image)) {
    case 'stock':
      return logs;
    case 'has-ipv6':
      return [...before, note('IPv6 listen already enabled'), ...after];
    case 'changed':
      return [
        ...logs.slice(0, checksum + 1),
        note(`${SITE_FILE} differs from the packaged version`),
        ...after,
      ];
    case 'missing':
      return [...before, note(`${SITE_FILE} is not a file or does not exist`), ...after];
  }
}

/** The signals that ask a server to end: "docker stop" sends the image's own, Ctrl+C SIGINT. */
export type StopSignal = 'SIGQUIT' | 'SIGTERM' | 'SIGINT';

/** Who gets the signal: process 1, or with a terminal's Ctrl+C every process in it. */
export type SignalTarget = 'main-process' | 'every-process';

/**
 * True when the main process shuts down cleanly when asked to. Any other process 1 ignores
 * the signal, and so does postgres while it still sets the database up.
 */
export function endsWhenAsked(container: Container, image: Image, nowMs: number): boolean {
  if (!runsDefaultCommand(container, image)) {
    return false;
  }
  switch (image.behaviourId) {
    case 'web-server':
    case 'cache':
      return true;
    case 'database':
      return isPostgresReady(container, nowMs);
    default:
      return false;
  }
}

/** What a server logs as it shuts down at atMs, from docs/real-output/14-starting-and-stopping.md. */
export function stopServerLogs(
  container: Container,
  image: Image,
  signal: { name: StopSignal; target: SignalTarget },
  atMs: number,
): LogLine[] {
  switch (image.behaviourId) {
    case 'web-server':
      return nginxStopLogs(signal.name, signal.target, atMs);
    case 'cache':
      return redisStopLogs(signal.name === 'SIGINT' ? 'SIGINT' : 'SIGTERM', atMs);
    case 'database':
      return postgresStopLogs(container, image, atMs);
    default:
      return [];
  }
}

/**
 * What nginx logs as it shuts down, in the order "docker logs web2" shows for its two
 * workers in 08-containers.md, for each of the simulated host's four workers. A terminal's
 * Ctrl+C reaches the workers too, so each of them logs the signal, before the master does.
 */
function nginxStopLogs(signal: StopSignal, target: SignalTarget, atMs: number): LogLine[] {
  const master =
    signal === 'SIGINT'
      ? '1#1: signal 2 (SIGINT) received, exiting'
      : '1#1: signal 3 (SIGQUIT) received, shutting down';
  const [firstPid] = NGINX_WORKER_PIDS;
  const texts = [
    ...(target === 'every-process'
      ? [...NGINX_WORKER_PIDS.flatMap(interruptedWorkerTexts), master]
      : [master, ...NGINX_WORKER_PIDS.flatMap((pid) => endedWorkerTexts(pid, signal))]),
    `1#1: signal 17 (SIGCHLD) received from ${String(firstPid)}`,
    ...NGINX_WORKER_PIDS.map((pid) => `1#1: worker process ${String(pid)} exited with code 0`),
    '1#1: exit',
  ];
  const stamp = formatNginxTime(atMs);
  return texts.map((text) => ({ atMs, stream: 'stderr', text: `${stamp} [notice] ${text}` }));
}

function interruptedWorkerTexts(pid: number): string[] {
  const tag = pidTag(pid);
  return [`${tag}: signal 2 (SIGINT) received, exiting`, `${tag}: exiting`, `${tag}: exit`];
}

function endedWorkerTexts(pid: number, signal: StopSignal): string[] {
  const tag = pidTag(pid);
  const ending = [`${tag}: exiting`, `${tag}: exit`];
  return signal === 'SIGINT' ? ending : [`${tag}: gracefully shutting down`, ...ending];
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

/** The signal the image asks "docker stop" to send, SIGTERM when it names none. */
export function stopSignalOf(image: Image): StopSignal {
  const signal = stopSignalTextOf(image);
  return signal === 'SIGQUIT' || signal === 'SIGINT' ? signal : 'SIGTERM';
}

/** The signal as the image names it, or '' when it names none. */
export function stopSignalTextOf(image: Image): string {
  return image.built?.stopSignal ?? findBaseImage(image)?.inspect.stopSignal ?? '';
}
