/*
 * SHA-1, which Express uses for the "ETag" header of a page. The browser's own version is
 * asynchronous, and the engine cannot wait.
 */

const BLOCK_BYTES = 64;
const LENGTH_BYTES = 8;
const WORD_BYTES = 4;
const ROUNDS = 80;
const START = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0];

function rotateLeft(value: number, bits: number): number {
  return (value << bits) | (value >>> (32 - bits));
}

/** The text, a 1 bit, zeros, and the length in bits, as whole blocks. */
function padText(text: string): DataView {
  const bytes = new TextEncoder().encode(text);
  const size = Math.ceil((bytes.length + 1 + LENGTH_BYTES) / BLOCK_BYTES) * BLOCK_BYTES;
  const padded = new Uint8Array(size);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(size - WORD_BYTES, bytes.length * 8);
  return view;
}

function mixFor(round: number, b: number, c: number, d: number): [mixed: number, key: number] {
  if (round < 20) {
    return [(b & c) | (~b & d), 0x5a827999];
  }
  if (round < 40) {
    return [b ^ c ^ d, 0x6ed9eba1];
  }
  return round < 60 ? [(b & c) | (b & d) | (c & d), 0x8f1bbcdc] : [b ^ c ^ d, 0xca62c1d6];
}

function readWords(view: DataView, blockStart: number): number[] {
  const words: number[] = [];
  for (let index = 0; index < ROUNDS; index += 1) {
    const at = (back: number) => words[index - back] ?? 0;
    words.push(
      index < BLOCK_BYTES / WORD_BYTES
        ? view.getInt32(blockStart + index * WORD_BYTES)
        : rotateLeft(at(3) ^ at(8) ^ at(14) ^ at(16), 1),
    );
  }
  return words;
}

export function sha1InBase64(text: string): string {
  const view = padText(text);
  let state = START;
  for (let blockStart = 0; blockStart < view.byteLength; blockStart += BLOCK_BYTES) {
    let [a = 0, b = 0, c = 0, d = 0, e = 0] = state;
    readWords(view, blockStart).forEach((word, round) => {
      const [mixed, key] = mixFor(round, b, c, d);
      const next = (rotateLeft(a, 5) + mixed + e + key + word) | 0;
      [a, b, c, d, e] = [next, a, rotateLeft(b, 30), c, d];
    });
    const changes = [a, b, c, d, e];
    state = state.map((value, index) => (value + (changes[index] ?? 0)) | 0);
  }
  const bytes = state.flatMap((value) => [24, 16, 8, 0].map((shift) => (value >>> shift) & 0xff));
  return btoa(String.fromCharCode(...bytes));
}
