const DAY_MS = 24 * 60 * 60 * 1000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** GNU ps shows the time a process started today, and only the day for older ones. */
export function formatStartTime(startedAtMs: number, nowMs: number): string {
  const date = new Date(startedAtMs);
  const pad = (value: number) => String(value).padStart(2, '0');
  if (nowMs - startedAtMs < DAY_MS) {
    return `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`;
  }
  return `${MONTHS[date.getUTCMonth()] ?? ''}${pad(date.getUTCDate())}`;
}
