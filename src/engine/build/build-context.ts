import { listContextPaths, readDockerignore } from '../dockerfile/dockerignore';
import { findEntry, hostFileView } from '../files/file-view';
import type { FileView } from '../files/file-view';
import { childPath } from '../files/paths';
import type { BuildCacheEntry, FileEntry, FileTree, Machine } from '../types/machine';
import { createSourceKey } from './cache-key';

/*
 * The build context: the files that the docker command sends to the daemon. Sizes worked out
 * from the "transferring" lines in docs/real-output/23-builds.md and 24-dockerfile-errors.md.
 */

export interface BuildContext {
  /** The folder on the student's computer. */
  folder: string;
  /** What is sent, with "/" for the folder itself. */
  files: FileTree;
  ignoreText: string | null;
}

export function readContext(machine: Machine, folder: string): BuildContext {
  const view = hostFileView(machine);
  const ignoreText = readText(view, childPath(folder, '.dockerignore'));
  const isIgnored = readDockerignore(ignoreText ?? '');
  const paths = listContextPaths(Object.keys(machine.hostFiles), folder, isIgnored);
  const files: FileTree = {};
  for (const path of paths) {
    const entry = findEntry(view, childPath(folder, path));
    if (entry !== null) {
      files[`/${path}`] = entry;
    }
  }
  return { folder, files, ignoreText };
}

export function readText(view: FileView, path: string): string | null {
  const entry = findEntry(view, path);
  return entry?.kind === 'file' ? (entry.content ?? '') : null;
}

export function viewOfContext({ files }: BuildContext): FileView {
  return { layers: [files], knownTrees: ['/'], listedDirectories: [], linkCounts: {} };
}

/** What the daemon is told about a file besides its name and contents. */
const FILE_INFO_BYTES = 27;
/** An empty file has no size and no contents to send. */
const EMPTY_FILE_INFO_BYTES = 21;
/** An unchanged file is only compared, which takes a little less. */
const UNCHANGED_INFO_BYTES = 20;
/** What the daemon is sent when a file is not there. */
export const NOTHING_SENT_BYTES = 2;

/**
 * How much of the disk space of an installed package is sent: the files without their unused
 * blocks and folders. From docs/real-output/31-good-dockerfiles.md.
 */
const SENT_PACKAGE_PART = 0.557;

/** A size above 127 needs one byte more, in two places. */
function lengthBytes(size: number): number {
  if (size < 128) {
    return 0;
  }
  return size < 16_384 ? 2 : 4;
}

export function sentFileBytes(name: string, sizeBytes: number): number {
  const information = sizeBytes === 0 ? EMPTY_FILE_INFO_BYTES : FILE_INFO_BYTES;
  return information + name.length + sizeBytes + lengthBytes(sizeBytes);
}

/** How much the context sends: the daemon still has the files that did not change. */
export function sentContextBytes(
  copied: FileTree,
  earlier: BuildCacheEntry | undefined,
): { bytes: number; fileCount: number } {
  let bytes = 0;
  let fileCount = 0;
  for (const [path, entry] of Object.entries(copied)) {
    const name = path.slice(1);
    const before = earlier?.files[path];
    if (entry.kind !== 'file') {
      const packageBytes = newPackageBytes(before, entry);
      bytes += UNCHANGED_INFO_BYTES + name.length + packageBytes;
      fileCount += packageBytes > 0 ? 1 : 0;
      continue;
    }
    const isSame =
      before?.kind === 'file' &&
      before.content === entry.content &&
      before.modifiedAtMs === entry.modifiedAtMs;
    bytes += isSame ? UNCHANGED_INFO_BYTES + name.length : sentFileBytes(name, entry.sizeBytes);
    fileCount += isSame ? 0 : 1;
  }
  return { bytes: Math.max(bytes, NOTHING_SENT_BYTES), fileCount };
}

/** What the files of an installed package add, unless the daemon has them already. */
function newPackageBytes(before: FileEntry | undefined, entry: FileEntry): number {
  if (entry.kind !== 'directory' || entry.unknownBytes === undefined) {
    return 0;
  }
  const isSame =
    before?.kind === 'directory' &&
    before.unknownBytes === entry.unknownBytes &&
    before.modifiedAtMs === entry.modifiedAtMs;
  return isSame ? 0 : Math.round(entry.unknownBytes * SENT_PACKAGE_PART);
}

export function contextKey(folder: string): string {
  return createSourceKey('context', folder);
}
