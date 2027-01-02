const ID_LENGTH = 64;
const SHORT_ID_LENGTH = 12;
const HEX_DIGITS_PER_ROUND = 8;
const BUILD_ID_LENGTH = 25;
const BUILD_ID_LETTERS = 'abcdefghijklmnopqrstuvwxyz0123456789';

/**
 * Creates a 64-character hexadecimal ID, like the ones Docker prints.
 * The same inputs always give the same ID, which keeps tests and saved labs stable.
 * This is for display only and is not cryptographically secure.
 */
export function createId(seed: string, eventCount: number, purpose: string): string {
  let id = '';
  for (let round = 0; id.length < ID_LENGTH; round += 1) {
    const hash = hashText(`${seed}|${String(eventCount)}|${purpose}|${String(round)}`);
    id += hash.toString(16).padStart(HEX_DIGITS_PER_ROUND, '0');
  }
  return id;
}

/** The form of the IDs of builds and of the build cache: 25 letters and digits. */
export function createBuildId(seed: string, eventCount: number, purpose: string): string {
  const digits = createId(seed, eventCount, `build-id:${purpose}`);
  return Array.from({ length: BUILD_ID_LENGTH }, (_, index) => {
    const number = Number.parseInt(digits.slice(index * 2, index * 2 + 2), 16);
    return BUILD_ID_LETTERS[number % BUILD_ID_LETTERS.length] ?? 'a';
  }).join('');
}

export function shortenId(id: string): string {
  return id.replace(/^sha256:/, '').slice(0, SHORT_ID_LENGTH);
}

/** FNV-1a followed by a final mix, so that similar inputs give very different results. */
function hashText(text: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x85ebca6b);
  hash ^= hash >>> 13;
  hash = Math.imul(hash, 0xc2b2ae35);
  hash ^= hash >>> 16;
  return hash >>> 0;
}
