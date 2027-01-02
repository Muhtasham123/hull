import { findBaseImage } from '../catalogue/catalogue';
import type { FileTarget } from '../types/command';
import type { MachineEvent } from '../types/events';
import type { Container, FileEntry, Machine } from '../types/machine';
import { containerFileView, hostFileView, type FileView } from './file-view';
import { isSameOrInside } from './paths';

export function fileViewOf(machine: Machine, target: FileTarget): FileView {
  if (target.kind === 'host') {
    return hostFileView(machine);
  }
  const container = machine.containers[target.containerId];
  if (container === undefined) {
    throw new Error(`No container ${target.containerId} for a file view`);
  }
  return containerFileView(container);
}

export function writeFileEvent(target: FileTarget, path: string, entry: FileEntry): MachineEvent {
  if (target.kind === 'host') {
    return { type: 'host.file-written', path, entry };
  }
  return { type: 'container.file-written', containerId: target.containerId, path, entry };
}

/**
 * Events that remove a file or a directory with everything in it. In a container, a path
 * that comes from the image cannot be removed from the image, so it is marked deleted
 * in the writable layer instead, which is how a real container hides it.
 */
export function deleteFileEvents(
  machine: Machine,
  target: FileTarget,
  path: string,
): MachineEvent[] {
  if (target.kind === 'host') {
    return pathsAtOrBelow(Object.keys(machine.hostFiles), path).map((removedPath) => ({
      type: 'host.file-deleted',
      path: removedPath,
    }));
  }
  const container = machine.containers[target.containerId];
  if (container === undefined) {
    throw new Error(`No container ${target.containerId} to delete a file in`);
  }
  const events: MachineEvent[] = pathsAtOrBelow(Object.keys(container.writableLayer), path).map(
    (removedPath) => ({
      type: 'container.file-deleted',
      containerId: target.containerId,
      path: removedPath,
    }),
  );
  if (imageHasPathAtOrBelow(container, path)) {
    events.push(writeFileEvent(target, path, { kind: 'deleted' }));
  }
  return events;
}

function pathsAtOrBelow(paths: readonly string[], directory: string): string[] {
  return paths.filter((path) => isSameOrInside(path, directory));
}

function imageHasPathAtOrBelow(container: Container, path: string): boolean {
  const imageFiles = { ...findBaseImage(container)?.files, ...container.built?.files };
  return Object.keys(imageFiles).some((imagePath) => isSameOrInside(imagePath, path));
}
