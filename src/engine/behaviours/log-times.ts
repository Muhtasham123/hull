import type { LogLine } from '../types/machine';

/** How the program writes times into its own log lines. */
export type LogTimeFormat = 'nginx' | 'redis' | 'postgres' | 'none';

export interface RecordedLog {
  /** When the recorded process started, or else the first time written in its lines. */
  recordedAtMs: number;
  /** When "docker logs -t" says each line came, counted from the start, where recorded. */
  lineTimesMs?: readonly number[];
  timeFormat: LogTimeFormat;
  lines: readonly string[];
}

type WrittenFormat = Exclude<LogTimeFormat, 'none'>;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** postgres leaves the milliseconds out inside a sentence: "was shut down at ... UTC". */
const PATTERNS: Record<WrittenFormat, RegExp> = {
  nginx: /(\d{4})\/(\d{2})\/(\d{2}) (\d{2}):(\d{2}):(\d{2})/g,
  redis: /(\d{1,2}) ([A-Z][a-z]{2}) (\d{4}) (\d{2}):(\d{2}):(\d{2})\.(\d{3})/g,
  postgres: /(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})(?:\.(\d{3}))? UTC/g,
};
/** redis's signal handler writes seconds since 1970: "1:signal-handler (1798567482) Received". */
const REDIS_SIGNAL_SECONDS = /(?<=signal-handler \()\d+(?=\))/;

/**
 * The recorded lines as a container that started at startMs writes them. A line without
 * a time of its own was written right after the line before it.
 */
export function logLinesAt(
  log: RecordedLog,
  startMs: number,
  stream: LogLine['stream'] = 'stdout',
): LogLine[] {
  const shiftMs = startMs - log.recordedAtMs;
  let latestMs = startMs;
  return log.lines.map((text, index) => {
    const moved = moveTimes(text, log.timeFormat, shiftMs);
    const lineTimeMs = log.lineTimesMs?.[index];
    latestMs = lineTimeMs === undefined ? (moved.atMs ?? latestMs) : startMs + lineTimeMs;
    return { atMs: latestMs, stream, text: moved.text };
  });
}

/** The line with every time in it moved, and the first of them: when it was written. */
function moveTimes(
  text: string,
  format: LogTimeFormat,
  shiftMs: number,
): { text: string; atMs: number | null } {
  if (format === 'none') {
    return { text, atMs: null };
  }
  let atMs: number | null = null;
  const signalSeconds = format === 'redis' ? REDIS_SIGNAL_SECONDS.exec(text) : null;
  if (signalSeconds !== null) {
    atMs = Number(signalSeconds[0]) * 1000 + shiftMs;
    const seconds = String(Math.floor(atMs / 1000));
    return { text: text.replace(REDIS_SIGNAL_SECONDS, seconds), atMs };
  }
  let moved = text;
  for (const match of text.matchAll(PATTERNS[format])) {
    const movedMs = readTime(format, match) + shiftMs;
    atMs ??= movedMs;
    const hasMilliseconds = match[7] !== undefined;
    moved = moved.replace(match[0], writeTime(format, movedMs, hasMilliseconds));
  }
  return { text: moved, atMs };
}

function readTime(format: WrittenFormat, match: RegExpExecArray): number {
  // The milliseconds are missing from nginx's times and from some of postgres's.
  const numbers = match.slice(1).map((part: string | undefined) => Number(part ?? 0));
  const [first = 0, second = 1, third = 0, hours, minutes, seconds, milliseconds = 0] = numbers;
  if (format === 'redis') {
    const month = MONTHS.indexOf(match[2] ?? '');
    return Date.UTC(third, month, first, hours, minutes, seconds, milliseconds);
  }
  return Date.UTC(first, second - 1, third, hours, minutes, seconds, milliseconds);
}

function writeTime(format: WrittenFormat, atMs: number, hasMilliseconds: boolean): string {
  const date = new Date(atMs);
  const day = pad(date.getUTCDate());
  const month = pad(date.getUTCMonth() + 1);
  const year = String(date.getUTCFullYear());
  const clock = `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())}`;
  const milliseconds = String(date.getUTCMilliseconds()).padStart(3, '0');
  switch (format) {
    case 'nginx':
      return `${year}/${month}/${day} ${clock}`;
    case 'redis':
      return `${day} ${MONTHS[date.getUTCMonth()] ?? ''} ${year} ${clock}.${milliseconds}`;
    case 'postgres':
      return `${year}-${month}-${day} ${clock}${hasMilliseconds ? `.${milliseconds}` : ''} UTC`;
  }
}

/** "2026-12-29 17:51:37", as postgres writes a time inside a sentence. */
export function formatPostgresSeconds(atMs: number): string {
  return new Date(atMs).toISOString().slice(0, 19).replace('T', ' ');
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}
