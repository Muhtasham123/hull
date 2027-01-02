import { BLOCK_BYTES } from '../behaviours/disk-usage';
import { parentDirectory, ROOT_DIRECTORY } from '../files/paths';
import type { FileEntry, FileTree } from '../types/machine';

/*
 * How large the layer of a step is. Worked out from "docker history" in
 * docs/real-output/25-run-in-a-build.md and 26-built-images.md: every file and every folder
 * takes whole blocks of 4 KiB, and a folder counts as soon as something in it changes.
 */

/** Text gets much smaller in the compressed copy, and a compiled program does not. */
const COMPRESSED_PART = { text: 0.35, program: 0.613 };
/** What a package manager leaves behind, by the folder it is in. */
const COMPRESSED_FOLDERS: readonly (readonly [RegExp, number])[] = [
  [/\/\.npm$/, 0.198],
  [/\/node_modules\b/, 0.156],
  [/\/site-packages\b/, 0.34],
];
const OTHER_FOLDER_PART = 0.229;
/** What the archive of a layer needs for itself and for each entry in it. */
const ARCHIVE_BYTES = { base: 60, entry: 70 };

export function layerSizeBytes(changes: FileTree): number {
  const folders = new Set([ROOT_DIRECTORY]);
  let total = 0;
  for (const [path, entry] of Object.entries(changes)) {
    addFoldersAbove(path, folders);
    if (entry.kind === 'directory') {
      folders.add(path);
      total += entry.unknownBytes ?? 0;
    } else if (entry.kind === 'file') {
      total += Math.ceil(entry.sizeBytes / BLOCK_BYTES) * BLOCK_BYTES;
    }
  }
  return total + folders.size * BLOCK_BYTES;
}

function addFoldersAbove(path: string, folders: Set<string>): void {
  let current = parentDirectory(path);
  while (!folders.has(current)) {
    folders.add(current);
    current = parentDirectory(current);
  }
}

/** An installation is mostly programs, which get about a third as large when compressed. */
export const COMPRESSED_PACKAGE_PART = 0.33;

/** The compressed copy of the layer, which an image also keeps. */
export function compressedSizeBytes(changes: FileTree, packageBytes = 0): number {
  const entries = Object.entries(changes);
  const contents = entries.reduce(
    (total, [path, entry]) => total + compressedContentBytes(path, entry),
    0,
  );
  const packages = packageBytes * COMPRESSED_PACKAGE_PART;
  return Math.round(
    ARCHIVE_BYTES.base + entries.length * ARCHIVE_BYTES.entry + contents + packages,
  );
}

function compressedContentBytes(path: string, entry: FileEntry): number {
  if (entry.kind === 'directory') {
    const [, part] = COMPRESSED_FOLDERS.find(([folder]) => folder.test(path)) ?? [];
    return (entry.unknownBytes ?? 0) * (part ?? OTHER_FOLDER_PART);
  }
  if (entry.kind !== 'file') {
    return 0;
  }
  const part = entry.content === null ? COMPRESSED_PART.program : COMPRESSED_PART.text;
  return entry.sizeBytes * part;
}
