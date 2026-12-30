import { gzipSync } from 'node:zlib';

/*
 * How much JavaScript a built lesson page loads by itself: what the page and its workspace
 * import, the lab of the lesson and the scene it opens with. The labs and scenes of other
 * lessons are files of their own, which the browser does not load here.
 */

/** The budget of 03-architecture.md, section 10. One KB is 1000 bytes. */
export const LESSON_LIMIT_BYTES = 450_000;

export interface PageSize {
  /** Compressed size of everything the page loads by itself. */
  bytes: number;
  /** The files that were counted, largest first. */
  files: readonly { name: string; bytes: number }[];
}

export interface BuiltSite {
  /** Reads a script by its address, such as "/_astro/engine.FNSGy43s.js". */
  readScript: (address: string) => string;
}

const SCRIPT_ADDRESS = /(?:src|component-url|renderer-url|before-hydration-url)="([^"]+\.js)"/g;
const INLINE_SCRIPT = /<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g;
const STATIC_IMPORT = /(?:\bfrom|\bimport)\s*["'`](\.{1,2}\/[^"'`]+\.js)["'`]/g;
const DYNAMIC_IMPORT = /\bimport\(\s*["'`](\.{1,2}\/[^"'`]+\.js)["'`]\s*\)/g;
/** "first-container.lab.sblX71jY.js" and "kernel-scene.C3crNfvN.js". */
const LAB_FILE = /\/([^/]+)\.lab\.[^/]+\.js$/;
const SCENE_FILE = /\/([^/]+)-scene\.[^/]+\.js$/;

export function measureLessonPage(html: string, site: BuiltSite): PageSize {
  const labName = readProp(html, 'labId')?.split('/').pop() ?? null;
  const sceneId = readProp(html, 'sceneId');
  const sizes = new Map<string, number>();
  const waiting = findAll(html, SCRIPT_ADDRESS);
  if (waiting.length === 0) {
    throw new Error('The page loads no script, so its size cannot be measured.');
  }
  for (let address = waiting.pop(); address !== undefined; address = waiting.pop()) {
    if (sizes.has(address)) {
      continue;
    }
    const code = site.readScript(address);
    sizes.set(address, compressedSize(code));
    const needed = findAll(code, DYNAMIC_IMPORT).filter((path) =>
      isForThisLesson(path, labName, sceneId),
    );
    for (const path of [...findAll(code, STATIC_IMPORT), ...needed]) {
      waiting.push(new URL(path, `http://site${address}`).pathname);
    }
  }
  const inline = findAll(html, INLINE_SCRIPT).join('\n');
  const files = [
    ...[...sizes].map(([name, bytes]) => ({ name, bytes })),
    { name: 'scripts inside the page', bytes: compressedSize(inline) },
  ].sort((first, second) => second.bytes - first.bytes);
  return { files, bytes: files.reduce((total, file) => total + file.bytes, 0) };
}

/** Anything that is not clearly for another lesson counts, so the check never says too little. */
function isForThisLesson(path: string, labName: string | null, sceneId: string | null): boolean {
  const lab = LAB_FILE.exec(path)?.[1];
  const scene = SCENE_FILE.exec(path)?.[1];
  return (lab === undefined || lab === labName) && (scene === undefined || scene === sceneId);
}

/** A value that the page hands to the workspace. Null when it is missing or null. */
function readProp(html: string, name: string): string | null {
  const props = html.replaceAll('&quot;', '"');
  return new RegExp(`"${name}":\\[0,"([^"]+)"\\]`).exec(props)?.[1] ?? null;
}

function findAll(text: string, pattern: RegExp): string[] {
  return [...text.matchAll(pattern)].map((match) => match[1] ?? '');
}

function compressedSize(text: string): number {
  return gzipSync(text, { level: 9 }).length;
}
