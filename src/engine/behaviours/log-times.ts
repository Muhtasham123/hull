import type { LogLine } from '../types/machine';

/** How the program writes times into its own log lines. */
export type LogTimeFormat = 'nginx' | 'redis' | 'postgres' | 'none';

export interface RecordedLog {
  /** The first time written in the lines, to work out how far to move them. */
  recordedAtMs: number;
  timeFormat: LogTimeFormat;
  lines: readonly string[];
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const PATTERNS: Record<Exclude<LogTimeFormat, 'none'>, RegExp> = {
  nginx: /(\d{4})\/(\d{2})\/(\d{2}) (\d{2}):(\d{2}):(\d{2})/,
  redis: /(\d{1,2}) ([A-Z][a-z]{2}) (\d{4}) (\d{2}):(\d{2}):(\d{2})\.(\d{3})/,
  postgres: /(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})\.(\d{3}) UTC/,
};

/** The recorded lines as a container that started at startMs writes them. */
export function logLinesAt(
  log: RecordedLog,
  startMs: number,
  stream: LogLine['stream'] = 'stdout',
): LogLine[] {
  const shiftMs = startMs - log.recordedAtMs;
  return log.lines.map((text) => {
    const moved = moveTime(text, log.timeFormat, shiftMs);
    return { atMs: moved.atMs ?? startMs, stream, text: moved.text };
  });
}

function moveTime(
  text: string,
  format: LogTimeFormat,
  shiftMs: number,
): { text: string; atMs: number | null } {
  if (format === 'none') {
    return { text, atMs: null };
  }
  const match = PATTERNS[format].exec(text);
  if (match === null) {
    return { text, atMs: null };
  }
  const atMs = readTime(format, match) + shiftMs;
  return { text: text.replace(match[0], writeTime(format, atMs)), atMs };
}

function readTime(format: Exclude<LogTimeFormat, 'none'>, match: RegExpExecArray): number {
  const parts = match.slice(1).map((part) => (MONTHS.includes(part) ? part : Number(part)));
  const [first, second, third, hours, minutes, seconds, milliseconds = 0] = parts as number[];
  if (format === 'redis') {
    const month = MONTHS.indexOf(String(match[2]));
    return Date.UTC(third ?? 0, month, first, hours, minutes, seconds, milliseconds);
  }
  return Date.UTC(first ?? 0, (second ?? 1) - 1, third, hours, minutes, seconds, milliseconds);
}

function writeTime(format: Exclude<LogTimeFormat, 'none'>, atMs: number): string {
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
      return `${year}-${month}-${day} ${clock}.${milliseconds} UTC`;
  }
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}
