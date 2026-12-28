/*
 * Sizes exactly as Docker prints them. Docker uses the Go library "go-units", which
 * formats numbers with Go's "%g": a fixed number of significant digits, no trailing zeros.
 */

const DECIMAL_UNITS = ['B', 'kB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];
const BINARY_UNITS = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB', 'EiB', 'ZiB', 'YiB'];
const DECIMAL_BASE = 1000;
const BINARY_BASE = 1024;
/** "docker images", "docker history" and "docker system df" use three digits. */
export const IMAGE_SIZE_DIGITS = 3;
/** Totals such as "Total reclaimed space: 4.096kB" use four. */
export const TOTAL_SIZE_DIGITS = 4;

/** Formats bytes in decimal units, such as "103MB" or "9.49kB". */
export function formatDecimalSize(
  sizeBytes: number,
  significantDigits: number = IMAGE_SIZE_DIGITS,
): string {
  const { value, unit } = scaleToUnit(sizeBytes, DECIMAL_BASE, DECIMAL_UNITS);
  return `${formatLikeGoG(value, significantDigits)}${unit}`;
}

/** Formats bytes in binary units with four digits, such as "6.105MiB" in "docker stats". */
export function formatBinarySize(sizeBytes: number): string {
  const { value, unit } = scaleToUnit(sizeBytes, BINARY_BASE, BINARY_UNITS);
  return `${formatLikeGoG(value, TOTAL_SIZE_DIGITS)}${unit}`;
}

/**
 * Reads a size as Docker's --memory option does: a number with an optional unit
 * b, k, m or g, in binary units. Returns null when the text is not a size.
 */
export function parseMemorySize(text: string): number | null {
  const match = /^(\d+(?:\.\d+)?)\s*([kmgtp]?)(?:i?b)?$/i.exec(text.trim());
  if (match === null) {
    return null;
  }
  const [, amountText = '', unitLetter = ''] = match;
  const powers: Record<string, number> = { '': 0, k: 1, m: 2, g: 3, t: 4, p: 5 };
  const power = powers[unitLetter.toLowerCase()] ?? 0;
  return Math.floor(Number(amountText) * BINARY_BASE ** power);
}

function scaleToUnit(
  sizeBytes: number,
  base: number,
  units: readonly string[],
): { value: number; unit: string } {
  let value = sizeBytes;
  let unitIndex = 0;
  while (value >= base && unitIndex < units.length - 1) {
    value /= base;
    unitIndex += 1;
  }
  return { value, unit: units[unitIndex] ?? 'B' };
}

/**
 * Go's "%.Ng": N significant digits, trailing zeros removed, and exponent form
 * ("1e+03") once rounding reaches N digits before the point. Exact ties round to even,
 * as Go does.
 */
export function formatLikeGoG(value: number, significantDigits: number): string {
  if (value === 0) {
    return '0';
  }
  const exponent = Math.floor(Math.log10(Math.abs(value)));
  const rounded = roundToSignificantDigits(value, significantDigits, exponent);
  const roundedExponent = Math.floor(Math.log10(Math.abs(rounded)));
  if (roundedExponent < -4 || roundedExponent >= significantDigits) {
    return formatGoExponent(rounded, significantDigits);
  }
  const decimals = Math.max(0, significantDigits - 1 - roundedExponent);
  return removeTrailingZeros(rounded.toFixed(decimals));
}

function roundToSignificantDigits(
  value: number,
  significantDigits: number,
  exponent: number,
): number {
  const scale = 10 ** (significantDigits - 1 - exponent);
  const scaled = value * scale;
  const isExactTie = !Number.isInteger(scaled) && Number.isInteger(scaled * 2);
  if (isExactTie) {
    const lower = Math.floor(scaled);
    const even = lower % 2 === 0 ? lower : lower + 1;
    return even / scale;
  }
  return Number(value.toPrecision(significantDigits));
}

function formatGoExponent(value: number, significantDigits: number): string {
  const [mantissa = '', exponentText = '0'] = value.toExponential(significantDigits - 1).split('e');
  const exponentNumber = Number(exponentText);
  const sign = exponentNumber < 0 ? '-' : '+';
  const digits = String(Math.abs(exponentNumber)).padStart(2, '0');
  return `${removeTrailingZeros(mantissa)}e${sign}${digits}`;
}

function removeTrailingZeros(text: string): string {
  if (!text.includes('.')) {
    return text;
  }
  return text.replace(/0+$/, '').replace(/\.$/, '');
}
