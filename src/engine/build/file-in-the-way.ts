import { findEntry } from '../files/file-view';
import type { FileView } from '../files/file-view';
import { childPath, ROOT_DIRECTORY } from '../files/paths';

/*
 * "COPY server.js /app" without a slash makes /app a file, and then no folder /app can be made.
 * Recorded in docs/real-output/30-again-files-and-help.md.
 */

/** Ends a step. The message is Docker's. */
export class FileInTheWay extends Error {}

/** Stops when a file stands where this folder, or one above it, should be. */
export function checkFolderPath(view: FileView, path: string): void {
  let current = ROOT_DIRECTORY;
  let isBelowFile = false;
  for (const name of path.split('/').filter((part) => part !== '')) {
    current = childPath(current, name);
    if (isBelowFile) {
      throw new FileInTheWay(`lstat ${current}: not a directory`);
    }
    isBelowFile = findEntry(view, current)?.kind === 'file';
  }
  if (isBelowFile) {
    throw new FileInTheWay(`mkdir ${current}: not a directory`);
  }
}

/** Where Docker puts the files together. The number is another one in every build. */
const BUILD_FOLDER = '/var/lib/docker/buildkit/containerd-overlayfs/cachemounts/buildkit1843450652';

/** A folder is copied onto a path, which must not be a file. */
export function checkFolderTarget(view: FileView, path: string): void {
  if (findEntry(view, path)?.kind === 'file') {
    throw new FileInTheWay(`cannot copy to non-directory: ${BUILD_FOLDER}${path}`);
  }
}
