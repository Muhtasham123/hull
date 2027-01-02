import { gzipSync } from 'node:zlib';

/*
 * How much JavaScript a built lesson page loads by itself: what the page and its workspace
 * import, the lab of the lesson, the scene it opens with and the engine data its commands
 * need. The labs, scenes and data of other lessons are files of their own, which the browser
 * does not load here. The code of the file editor comes only when a file is opened.
 */

/** The budget of 03-architecture.md, section 10. One KB is 1000 bytes. */
export const LESSON_LIMIT_BYTES = 480_000;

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
/** "nginx.data.Bq3xZ1aa.js": a part of the engine's data. */
const DATA_FILE = /\/([^/]+)\.data\.[^/]+\.js$/;

/** The part of the file editor with CodeMirror, which comes when a file is opened. */
const CODE_EDITOR_FILE = /\/CodeEditor\.[^/]+\.js$/;

/** What the page says about its lesson. */
interface LessonNeeds {
  labName: string | null;
  sceneId: string | null;
  dataNames: readonly string[];
}

export function measureLessonPage(html: string, site: BuiltSite): PageSize {
  const needs: LessonNeeds = {
    labName: readProp(html, 'labId')?.split('/').pop() ?? null,
    sceneId: readProp(html, 'sceneId'),
    dataNames: readListProp(html, 'dataNames'),
  };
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
    const needed = findAll(code, DYNAMIC_IMPORT).filter((path) => isForThisLesson(path, needs));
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
function isForThisLesson(path: string, { labName, sceneId, dataNames }: LessonNeeds): boolean {
  const lab = LAB_FILE.exec(path)?.[1];
  const scene = SCENE_FILE.exec(path)?.[1];
  const data = DATA_FILE.exec(path)?.[1];
  return (
    (lab === undefined || lab === labName) &&
    (scene === undefined || scene === sceneId) &&
    (data === undefined || dataNames.includes(data)) &&
    !CODE_EDITOR_FILE.test(path)
  );
}

/** A value that the page hands to the workspace. Null when it is missing or null. */
function readProp(html: string, name: string): string | null {
  const props = html.replaceAll('&quot;', '"');
  return new RegExp(`"${name}":\\[0,"([^"]+)"\\]`).exec(props)?.[1] ?? null;
}

/**
 * A list that the page hands to the workspace, such as [1,[[0,"nginx"],[0,"packages"]]]. A
 * page that does not say what it needs is a mistake, because its size would look too small.
 */
function readListProp(html: string, name: string): string[] {
  const props = html.replaceAll('&quot;', '"');
  const list = new RegExp(`"${name}":\\[1,\\[((?:\\[0,"[^"]*"\\],?)*)\\]\\]`).exec(props)?.[1];
  if (list === undefined) {
    throw new Error(`The page does not say its "${name}".`);
  }
  return findAll(list, /"([^"]*)"/g);
}

function findAll(text: string, pattern: RegExp): string[] {
  return [...text.matchAll(pattern)].map((match) => match[1] ?? '');
}

function compressedSize(text: string): number {
  return gzipSync(text, { level: 9 }).length;
}
