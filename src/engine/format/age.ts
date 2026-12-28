/*
 * Durations exactly as Docker prints them, copied from HumanDuration in the Go library
 * "go-units": "Less than a second", "1 second", "About a minute", "3 days" and so on.
 */

const SECOND_MS = 1000;
const MINUTE_MS = 60 * SECOND_MS;
const HOUR_MS = 60 * MINUTE_MS;
const HOURS_PER_DAY = 24;
const HOURS_IN_TWO_DAYS = 48;
const HOURS_IN_TWO_WEEKS = HOURS_PER_DAY * 7 * 2;
const HOURS_IN_TWO_MONTHS = HOURS_PER_DAY * 30 * 2;
const HOURS_IN_TWO_YEARS = HOURS_PER_DAY * 365 * 2;

/** Says how long a duration is, such as "3 minutes" or "About an hour". */
export function formatDuration(durationMs: number): string {
  const seconds = Math.trunc(durationMs / SECOND_MS);
  if (seconds < 1) {
    return 'Less than a second';
  }
  if (seconds === 1) {
    return '1 second';
  }
  if (seconds < 60) {
    return `${String(seconds)} seconds`;
  }
  const minutes = Math.trunc(durationMs / MINUTE_MS);
  if (minutes === 1) {
    return 'About a minute';
  }
  if (minutes < 60) {
    return `${String(minutes)} minutes`;
  }
  return formatLongDuration(durationMs);
}

/** Says how long ago something happened, such as "2 weeks ago". */
export function formatAge(atMs: number, nowMs: number): string {
  return `${formatDuration(nowMs - atMs)} ago`;
}

/**
 * Some columns, such as CREATED in "docker ps" and "docker history", count from a time
 * that Docker cuts to whole seconds. That is why a new container can show
 * "1 second ago" while it has been up for "Less than a second".
 */
export function formatAgeFromWholeSeconds(atMs: number, nowMs: number): string {
  return formatAge(Math.floor(atMs / SECOND_MS) * SECOND_MS, nowMs);
}

function formatLongDuration(durationMs: number): string {
  // Go rounds hours here, unlike seconds and minutes above.
  const hours = Math.trunc(durationMs / HOUR_MS + 0.5);
  if (hours === 1) {
    return 'About an hour';
  }
  if (hours < HOURS_IN_TWO_DAYS) {
    return `${String(hours)} hours`;
  }
  if (hours < HOURS_IN_TWO_WEEKS) {
    return `${String(Math.trunc(hours / HOURS_PER_DAY))} days`;
  }
  if (hours < HOURS_IN_TWO_MONTHS) {
    return `${String(Math.trunc(hours / HOURS_PER_DAY / 7))} weeks`;
  }
  if (hours < HOURS_IN_TWO_YEARS) {
    return `${String(Math.trunc(hours / HOURS_PER_DAY / 30))} months`;
  }
  const wholeHours = Math.trunc(durationMs / HOUR_MS);
  return `${String(Math.trunc(wholeHours / HOURS_PER_DAY / 365))} years`;
}
