import type { Container, LogLine } from '../types/machine';
import { logLinesAt } from './log-times';
import type { RecordedLog } from './log-times';
import { REDIS_LOADING, REDIS_LOGO, REDIS_STOP } from './redis-logs';

/*
 * How redis starts and stops, from docs/real-output/14-starting-and-stopping.md. A clean
 * stop saves the data to a file, and every later start loads that file.
 */

const SAVED = '* DB saved on disk';
const READY = 'Ready to accept connections tcp';
const MODE_LINE = 'Running mode=standalone';

export function redisStartLogs(
  container: Container,
  firstStart: RecordedLog,
  atMs: number,
): LogLine[] {
  const logs = drawLogo(container, logLinesAt(firstStart, atMs));
  const lastSave = container.logs.findLast((line) => line.text.endsWith(SAVED));
  if (lastSave === undefined) {
    return logs;
  }
  const readyIndex = logs.findIndex((line) => line.text.includes(READY));
  const loadedAtMs = logs[readyIndex - 1]?.atMs ?? atMs;
  // The file's age is rounded down to whole seconds.
  const ageSeconds = Math.floor((loadedAtMs - lastSave.atMs) / 1000);
  const loading = logLinesAt(REDIS_LOADING, loadedAtMs).map((line) => ({
    ...line,
    text: line.text.replace(/RDB age \d+ seconds/, `RDB age ${String(ageSeconds)} seconds`),
  }));
  const loadingMs = (loading.at(-1)?.atMs ?? loadedAtMs) - loadedAtMs;
  return [
    ...logs.slice(0, readyIndex),
    ...loading,
    ...logLinesAt(
      { ...firstStart, lines: firstStart.lines.slice(-(logs.length - readyIndex)) },
      atMs + loadingMs,
    ),
  ];
}

function drawLogo(container: Container, logs: LogLine[]): LogLine[] {
  if (!container.hasTty) {
    return logs;
  }
  return logs.flatMap((line) =>
    line.text.includes(MODE_LINE) ? REDIS_LOGO.map((text) => ({ ...line, text })) : [line],
  );
}

export function redisStopLogs(signal: 'SIGTERM' | 'SIGINT', atMs: number): LogLine[] {
  return logLinesAt(REDIS_STOP, atMs).map((line) => ({
    ...line,
    text: line.text.replace('Received SIGTERM', `Received ${signal}`),
  }));
}
