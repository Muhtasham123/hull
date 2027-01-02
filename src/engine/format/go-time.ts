/** Go's RFC 3339 time with nanoseconds, which drops the zeros at the end of the fraction. */
export function goTimeNano(atMs: number): string {
  const iso = new Date(atMs).toISOString();
  return iso.replace(/\.?0+Z$/, 'Z');
}

/** "1m30s", "3s" or "500ms". */
export function goDuration(durationMs: number): string {
  if (durationMs > 0 && durationMs < 1000) {
    return `${String(durationMs)}ms`;
  }
  const seconds = (durationMs % 60_000) / 1000;
  const minutes = Math.floor(durationMs / 60_000);
  const hours = Math.floor(minutes / 60);
  if (hours > 0) {
    return `${String(hours)}h${String(minutes % 60)}m${String(seconds)}s`;
  }
  return minutes > 0 ? `${String(minutes)}m${String(seconds)}s` : `${String(seconds)}s`;
}
