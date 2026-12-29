import { findCatalogueImageById } from '../catalogue/catalogue';
import type { Container, Image, LogLine } from '../types/machine';
import { formatPostgresSeconds, logLinesAt } from './log-times';
import type { RecordedLog } from './log-times';
import {
  POSTGRES_ALPINE_RECOVERY,
  POSTGRES_ALPINE_RESTART,
  POSTGRES_ALPINE_START,
  POSTGRES_ALPINE_STOP,
  POSTGRES_ALPINE_TERMINAL_START,
  POSTGRES_DEBIAN_RECOVERY,
  POSTGRES_DEBIAN_RESTART,
  POSTGRES_DEBIAN_START,
  POSTGRES_DEBIAN_STOP,
  POSTGRES_DEBIAN_TERMINAL_START,
} from './postgres-logs';

/*
 * How postgres starts and stops, from docs/real-output/14-starting-and-stopping.md. The
 * first start sets the database up and takes some seconds. A later start finds the files
 * and is ready at once, unless "docker kill" left them unfinished: then it repairs them.
 */

type StartKind = 'setup' | 'restart' | 'recovery';

interface PostgresImage {
  start: RecordedLog;
  terminalStart: RecordedLog;
  restart: RecordedLog;
  recovery: RecordedLog;
  stop: RecordedLog;
  /** The helpers' names in the order they start, with the ID each start gives them. */
  helpers: readonly PostgresHelper[];
  dataFolder: string;
}

export interface PostgresHelper {
  name: string;
  pids: Readonly<Record<StartKind, number>>;
}

/** The final server is process 1; the setup runs a temporary one with another ID. */
const SERVER_READY = '[1] LOG:  database system is ready to accept connections';
const ANY_SERVER_READY = 'LOG:  database system is ready to accept connections';
const SERVER_STOPPED = '[1] LOG:  database system is shut down';
/** The last thing initdb says before the entrypoint creates the first database. */
const FILES_READY = 'syncing data to disk ... ok';
const SETUP_GIVEN_UP = 'initdb: removing contents of data directory';

function helper(name: string, setup: number, restart: number, recovery: number): PostgresHelper {
  return { name, pids: { setup, restart, recovery } };
}

/**
 * The IDs "ps" showed after a setup and a restart. After a repair only the checkpointer's
 * ID was recorded, in the log; the others follow it in the order they start. The ID that
 * is left out belongs to the process that opens the files and ends.
 */
const POSTGRES_17: PostgresImage = {
  start: POSTGRES_ALPINE_START,
  terminalStart: POSTGRES_ALPINE_TERMINAL_START,
  restart: POSTGRES_ALPINE_RESTART,
  recovery: POSTGRES_ALPINE_RECOVERY,
  stop: POSTGRES_ALPINE_STOP,
  dataFolder: '/var/lib/postgresql/data',
  helpers: [
    helper('checkpointer', 53, 27, 25),
    helper('background writer', 54, 28, 26),
    helper('walwriter', 56, 30, 28),
    helper('autovacuum launcher', 57, 31, 29),
    helper('logical replication launcher', 58, 32, 30),
  ],
};

const POSTGRES_LATEST: PostgresImage = {
  start: POSTGRES_DEBIAN_START,
  terminalStart: POSTGRES_DEBIAN_TERMINAL_START,
  restart: POSTGRES_DEBIAN_RESTART,
  recovery: POSTGRES_DEBIAN_RECOVERY,
  stop: POSTGRES_DEBIAN_STOP,
  dataFolder: '/var/lib/postgresql/19/docker',
  helpers: [
    helper('io worker 0', 66, 25, 26),
    helper('io worker 1', 67, 26, 27),
    helper('checkpointer', 68, 27, 28),
    helper('background writer', 69, 28, 29),
    helper('walwriter', 71, 30, 31),
    helper('autovacuum launcher', 72, 31, 32),
    helper('logical replication launcher', 73, 32, 33),
  ],
};

function describeImage(image: Image): PostgresImage {
  const isAlpine = findCatalogueImageById(image.id)?.tag.includes('alpine') === true;
  return isAlpine ? POSTGRES_17 : POSTGRES_LATEST;
}

/**
 * What postgres logs when the container starts at atMs. Null when an earlier start was
 * ended during the setup: how postgres goes on then depends on how far it had come.
 */
export function postgresStartLogs(
  container: Container,
  image: Image,
  atMs: number,
): LogLine[] | null {
  const recorded = describeImage(image);
  // After Ctrl+C during initdb the data folder is empty, so the setup starts from nothing.
  const hasNoFiles = container.logs.at(-1)?.text.startsWith(SETUP_GIVEN_UP) === true;
  if (container.startedAtMs === null || hasNoFiles) {
    return logLinesAt(container.hasTty ? recorded.terminalStart : recorded.start, atMs);
  }
  const lastReady = container.logs.findLast((line) => line.text.includes(SERVER_READY));
  if (lastReady === undefined) {
    return null;
  }
  if (container.logs.at(-1)?.text.includes(SERVER_STOPPED) === true) {
    const stoppedAt = formatPostgresSeconds(container.finishedAtMs ?? atMs);
    return replaceTimeAfter(logLinesAt(recorded.restart, atMs), 'was shut down at ', stoppedAt);
  }
  const readyAt = formatPostgresSeconds(lastReady.atMs);
  return replaceTimeAfter(logLinesAt(recorded.recovery, atMs), 'last known up at ', readyAt);
}

function replaceTimeAfter(lines: LogLine[], words: string, time: string): LogLine[] {
  return lines.map((line) => {
    const index = line.text.indexOf(words);
    return index === -1
      ? line
      : { ...line, text: `${line.text.slice(0, index)}${words}${time} UTC` };
  });
}

/** A clean stop, after "docker stop" or Ctrl+C. It names the helpers by their IDs. */
export function postgresStopLogs(container: Container, image: Image, atMs: number): LogLine[] {
  const { helpers, stop } = describeImage(image);
  const kind = findStartKind(container);
  return logLinesAt(stop, atMs).map((line) => {
    let { text } = line;
    for (const { pids } of helpers) {
      // The stop was recorded after a setup, so its IDs are the ones of a setup.
      text = text
        .replace(`(PID ${String(pids.setup)})`, `(PID ${String(pids[kind])})`)
        .replace(`UTC [${String(pids.setup)}] `, `UTC [${String(pids[kind])}] `);
    }
    return { ...line, text };
  });
}

/** The helpers that run next to the server, with their process IDs. */
export function listPostgresHelpers(
  container: Container,
  image: Image,
): { name: string; pid: number }[] {
  const kind = findStartKind(container);
  return describeImage(image).helpers.map(({ name, pids }) => ({ name, pid: pids[kind] }));
}

/** How the server that runs now started, read from what it logged. */
function findStartKind(container: Container): StartKind {
  if (hasLoggedSinceStart(container, 'was not properly shut down', Number.POSITIVE_INFINITY)) {
    return 'recovery';
  }
  return hasLoggedSinceStart(container, 'Skipping initialization', Number.POSITIVE_INFINITY)
    ? 'restart'
    : 'setup';
}

/** How far a setup that is not done has come: initdb first makes the files of the database. */
export function findSetupStage(
  container: Container,
  nowMs: number,
): 'making-files' | 'creating-database' {
  return hasLoggedSinceStart(container, FILES_READY, nowMs) ? 'creating-database' : 'making-files';
}

/** What initdb says when Ctrl+C in a terminal ends it. */
export function postgresInterruptedSetupLogs(image: Image, atMs: number): LogLine[] {
  return ['caught signal', `${SETUP_GIVEN_UP} "${describeImage(image).dataFolder}"`].map(
    (text) => ({ atMs, stream: 'stdout', text }),
  );
}

/** Once it is ready, postgres shuts down when it is asked to. During the setup it does not. */
export function isPostgresReady(container: Container, nowMs: number): boolean {
  return hasLoggedSinceStart(container, SERVER_READY, nowMs);
}

/** True as soon as a server, the temporary one of the setup or the final one, answers. */
export function hasPostgresAnswered(container: Container, nowMs: number): boolean {
  return hasLoggedSinceStart(container, ANY_SERVER_READY, nowMs);
}

/** True once the container's main process has logged the text, since it last started. */
export function hasLoggedSinceStart(container: Container, text: string, nowMs: number): boolean {
  const startedAtMs = container.startedAtMs ?? Number.POSITIVE_INFINITY;
  return container.logs.some(
    (line) => line.atMs >= startedAtMs && line.atMs <= nowMs && line.text.includes(text),
  );
}
