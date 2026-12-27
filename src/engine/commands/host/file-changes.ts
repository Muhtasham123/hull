import { deleteFileEvents, fileViewOf, writeFileEvent } from '../../files/file-target';
import {
  findEntry,
  knowsAllOf,
  type ExistingFileEntry,
  type FileView,
} from '../../files/file-view';
import { isSameOrInside, parentDirectory, resolvePath } from '../../files/paths';
import { applyEvents } from '../../state/apply-event';
import type { ShellCommandContext } from '../../types/command';
import type { MachineEvent } from '../../types/events';
import type { FileEntry, Machine } from '../../types/machine';

/*
 * The student's shell has umask 002, as an Ubuntu user has, so new files are
 * "-rw-rw-r--". A container's root user has umask 022, so they are "-rw-r--r--".
 */
const HOST_FILE_MODE = '-rw-rw-r--';
const HOST_DIRECTORY_MODE = 'drwxrwxr-x';
const CONTAINER_FILE_MODE = '-rw-r--r--';
const CONTAINER_DIRECTORY_MODE = 'drwxr-xr-x';

export function newFile(context: ShellCommandContext, content: string): FileEntry {
  return {
    kind: 'file',
    mode: context.files.kind === 'host' ? HOST_FILE_MODE : CONTAINER_FILE_MODE,
    owner: context.user,
    group: context.user,
    content,
    sizeBytes: new TextEncoder().encode(content).length,
    modifiedAtMs: context.nowMs,
  };
}

export function newDirectory(context: ShellCommandContext): FileEntry {
  return {
    kind: 'directory',
    mode: context.files.kind === 'host' ? HOST_DIRECTORY_MODE : CONTAINER_DIRECTORY_MODE,
    owner: context.user,
    group: context.user,
    modifiedAtMs: context.nowMs,
  };
}

/** Collects the file changes of one command, reading its own changes back as it goes. */
export class FileChanges {
  readonly events: MachineEvent[] = [];
  private readonly context: ShellCommandContext;
  private view: FileView;

  constructor(context: ShellCommandContext) {
    this.context = context;
    this.view = fileViewOf(context.machine, context.files);
  }

  /** The absolute path of a name the student typed. */
  resolve(typedPath: string): string {
    return resolvePath(typedPath, this.context.currentDirectory, this.context.homeDirectory);
  }

  find(path: string): ExistingFileEntry | null {
    return findEntry(this.view, path);
  }

  /**
   * False on the host outside the home directory, where the simulator does not know
   * what is there, so a change must say it is not supported.
   */
  canChange(path: string): boolean {
    return this.context.files.kind !== 'host' || knowsAllOf(this.view, parentDirectory(path));
  }

  /** Writes an entry. Its directory changes too, as in a real file system. */
  write(path: string, entry: FileEntry): void {
    this.push([writeFileEvent(this.context.files, path, entry), ...this.parentTouched(path)]);
  }

  /** Removes a path with everything below it. */
  remove(path: string): void {
    const machine = this.machineSoFar();
    this.push([
      ...deleteFileEvents(machine, this.context.files, path),
      ...this.parentTouched(path),
    ]);
  }

  /** Every path at or below a directory, the directory first, for copies and moves. */
  pathsAtOrBelow(path: string): string[] {
    const paths = this.view.layers.flatMap((layer) => Object.keys(layer));
    const visible = [...new Set(paths)].filter(
      (candidate) => isSameOrInside(candidate, path) && this.find(candidate) !== null,
    );
    return visible.sort();
  }

  private parentTouched(path: string): MachineEvent[] {
    const parentPath = parentDirectory(path);
    const parent = this.find(parentPath);
    if (parent?.kind !== 'directory' || !this.isRecorded(parentPath)) {
      return [];
    }
    return [
      writeFileEvent(this.context.files, parentPath, {
        ...parent,
        modifiedAtMs: this.context.nowMs,
      }),
    ];
  }

  /** Directories that only exist because something is inside them have no time to change. */
  private isRecorded(path: string): boolean {
    return this.view.layers.some((layer) => layer[path] !== undefined);
  }

  private push(events: readonly MachineEvent[]): void {
    this.events.push(...events);
    this.view = fileViewOf(this.machineSoFar(), this.context.files);
  }

  private machineSoFar(): Machine {
    return applyEvents(this.context.machine, this.events);
  }
}
