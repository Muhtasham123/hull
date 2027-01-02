/** Go's RFC 3339 time with nanoseconds, which drops the zeros at the end of the fraction. */
export function goTimeNano(atMs: number): string {
  const iso = new Date(atMs).toISOString();
  return iso.replace(/\.?0+Z$/, 'Z');
}
