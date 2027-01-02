const UNITS = ['B', 'kB', 'MB', 'GB'];

/** "758B" and "41.36MB": a build shows two digits after the point, unlike "docker images". */
export function formatTransferSize(sizeBytes: number): string {
  let size = sizeBytes;
  let unit = 0;
  while (size >= 1000 && unit < UNITS.length - 1) {
    size /= 1000;
    unit += 1;
  }
  return `${unit === 0 ? String(Math.round(size)) : size.toFixed(2)}${UNITS[unit] ?? ''}`;
}
