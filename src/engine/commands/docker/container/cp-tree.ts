import {
  findEntry,
  knowsAllOf,
  listNames,
  type ExistingFileEntry,
  type FileView,
} from '../../../files/file-view';
import { childPath } from '../../../files/paths';

/*
 * What "docker cp" carries: a file, a link or a folder with everything in it, packed
 * as a tar archive. The sizes it reports follow docs/real-output/11-container-tools.md:
 * each entry has a 512-byte header, a file's data is rounded up to 512 bytes, and the
 * archive ends with 1024 bytes of zeros.
 */

const TAR_BLOCK_BYTES = 512;
const TAR_END_BYTES = 1024;
/** A tar header holds names up to 100 bytes; longer ones need extra headers, not simulated. */
const TAR_NAME_BYTES = 100;

export interface CopiedEntry {
  /** The path below the copied root, "" for the root itself, such as "/sub/b.bin". */
  relativePath: string;
  entry: ExistingFileEntry;
}

export type CopiedTree =
  | { kind: 'found'; entries: CopiedEntry[] }
  | { kind: 'missing' }
  /** A folder whose files the simulator does not all know. */
  | { kind: 'unknown' };

/** The entry at rootPath and, for a folder, everything below it, parents first. */
export function collectTree(view: FileView, rootPath: string): CopiedTree {
  const root = findEntry(view, rootPath);
  if (root === null) {
    return { kind: 'missing' };
  }
  const entries: CopiedEntry[] = [{ relativePath: '', entry: root }];
  if (root.kind !== 'directory') {
    return { kind: 'found', entries };
  }
  const isComplete = addChildren(view, rootPath, '', entries);
  return isComplete ? { kind: 'found', entries } : { kind: 'unknown' };
}

function addChildren(
  view: FileView,
  folderPath: string,
  relativeFolder: string,
  entries: CopiedEntry[],
): boolean {
  if (!knowsAllOf(view, folderPath)) {
    return false;
  }
  for (const name of listNames(view, folderPath)) {
    const path = childPath(folderPath, name);
    const entry = findEntry(view, path);
    if (entry === null) {
      continue;
    }
    const relativePath = `${relativeFolder}/${name}`;
    entries.push({ relativePath, entry });
    if (entry.kind === 'directory' && !addChildren(view, path, relativePath, entries)) {
      return false;
    }
  }
  return true;
}

/** The bytes of the files themselves, as "Successfully copied 706B" counts them. */
export function measureContent(entries: readonly CopiedEntry[]): number {
  return entries.reduce((total, { entry }) => {
    if (entry.kind === 'file') {
      return total + entry.sizeBytes;
    }
    if (entry.kind === 'symlink') {
      return total + entry.target.length;
    }
    return total;
  }, 0);
}

/** The size of the tar archive, as "(transferred 4.61kB)" counts it. */
export function measureArchive(entries: readonly CopiedEntry[]): number {
  return entries.reduce((total, { entry }) => {
    const dataBytes =
      entry.kind === 'file' ? Math.ceil(entry.sizeBytes / TAR_BLOCK_BYTES) * TAR_BLOCK_BYTES : 0;
    return total + TAR_BLOCK_BYTES + dataBytes;
  }, TAR_END_BYTES);
}

/** True when every name fits one tar header, as "rootName" plus the path below it. */
export function fitsTarHeaders(rootName: string, entries: readonly CopiedEntry[]): boolean {
  return entries.every(
    ({ relativePath }) =>
      new TextEncoder().encode(rootName + relativePath).length <= TAR_NAME_BYTES,
  );
}
