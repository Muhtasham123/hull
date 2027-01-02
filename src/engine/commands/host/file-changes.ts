import { deleteFileEvents, fileViewOf, writeFileEvent } from '../../files/file-target';
import {
  findEntry,
  knowsAllOf,
  type ExistingFileEntry,
  type FileView,
} from '../../files/file-view';
import { isSameOrInside, parentDirectory, resolvePath } from '../../files/paths';
import { hasAccess } from '../../files/permissions';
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

/** What a set of file changes needs to know: whose files, where, by whom and when. */
export type FileChangesContext = Pick<
  ShellCommandContext,
  'machine' | 'files' | 'currentDirectory' | 'homeDirectory' | 'user' | 'nowMs'
>;

export function newFile(context: FileChangesContext, content: string): FileEntry {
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

export function newDirectory(context: FileChangesContext): FileEntry {
  return {
    kind: 'directory',
    mode: context.files.kind === 'host' ? HOST_DIRECTORY_MODE : CONTAINER_DIRECTORY_MODE,
    owner: context.user,
    group: context.user,
    modifiedAtMs: context.nowMs,
  };
}

const DOCKER_WRITTEN_PATHS = ['/.dockerenv', '/etc/hostname', '/etc/hosts', '/etc/resolv.conf'];

function isDockerWritten(path: string, context: FileChangesContext): boolean {
  return context.files.kind === 'container' && DOCKER_WRITTEN_PATHS.includes(path);
}

/** Collects the file changes of one command, reading its own changes back as it goes. */
export class FileChanges {
  readonly events: MachineEvent[] = [];
  private readonly context: FileChangesContext;
  private view: FileView;

  constructor(context: FileChangesContext) {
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
   * False where the simulator cannot show what the real computer would do: in a
   * directory it knows only in part, where the user may not write, and on the files
   * Docker itself writes into a container. Ask "isForbidden" first where the message of
   * the real program is known.
   */
  canChange(path: string): boolean {
    const parentPath = parentDirectory(path);
    const parent = this.find(parentPath);
    const isKnownPlace = this.context.files.kind !== 'host' || knowsAllOf(this.view, parentPath);
    const isWritable = parent === null || hasAccess(parent, this.context.user, 'write');
    return isKnownPlace && isWritable && !isDockerWritten(path, this.context);
  }

  /**
   * True when the user may not add, replace or remove this path in its folder. The messages
   * of each program are in docs/real-output/25-run-in-a-build.md. Only known for containers:
   * on the student's own computer, a folder outside the home folder is known only in part.
   */
  isForbidden(path: string): boolean {
    const parent = this.find(parentDirectory(path));
    return (
      this.context.files.kind === 'container' &&
      parent?.kind === 'directory' &&
      !hasAccess(parent, this.context.user, 'write')
    );
  }

  /** True when the user may not change what is in this file. */
  isReadOnly(path: string): boolean {
    const entry = this.find(path);
    return (
      this.context.files.kind === 'container' &&
      entry !== null &&
      !hasAccess(entry, this.context.user, 'write')
    );
  }

  /** Writes an entry. Its directory changes too, as in a real file system. */
  write(path: string, entry: FileEntry): void {
    this.push([writeFileEvent(this.context.files, path, entry), ...this.parentTouched(path)]);
  }

  /**
   * Writes an entry inside a folder this command is filling, such as one "docker cp"
   * unpacks: the folder keeps the time it was given, as tar restores it.
   */
  writeKeepingFolderTime(path: string, entry: FileEntry): void {
    this.push([writeFileEvent(this.context.files, path, entry)]);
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
