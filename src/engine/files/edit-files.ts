import { FileChanges, newFile } from '../commands/host/file-changes';
import type { FileChangesContext } from '../commands/host/file-changes';
import type { MachineEvent } from '../types/events';
import type { Machine } from '../types/machine';
import { findEntry, hostFileView, resolveLinks } from './file-view';
import { displayPath, isSameOrInside, parentDirectory, resolvePath } from './paths';

/*
 * What the file editor of the site needs: the text files of the student's computer, and the
 * events that saving one of them gives.
 */

export type FileSave =
  { kind: 'saved'; events: MachineEvent[] } | { kind: 'failed'; message: string };

/** What opening a path in the editor leads to. */
export type EditorTarget =
  /** "text" is null for a file that does not exist yet. */
  | { kind: 'text'; path: string; text: string | null }
  | { kind: 'folder' }
  | { kind: 'no-folder'; folder: string }
  /** A program, an archive, or a place outside the home folder. */
  | { kind: 'not-editable' };

/** The settings of the shell, which a list of the student's own files would only hide behind. */
const SHELL_SETTINGS = /^\.(?:bash|profile)/;

/** A name that is not a whole path starts in the home folder. */
export function findEditorTarget(machine: Machine, typedPath: string): EditorTarget {
  const view = hostFileView(machine);
  const home = homeOf(machine);
  const path = resolveLinks(view, resolvePath(typedPath, home, home));
  if (path === null || !isSameOrInside(path, homeOf(machine))) {
    return { kind: 'not-editable' };
  }
  const entry = findEntry(view, path);
  if (entry === null) {
    const folder = parentDirectory(path);
    const isFolderThere = findEntry(view, folder)?.kind === 'directory';
    return isFolderThere ? { kind: 'text', path, text: null } : { kind: 'no-folder', folder };
  }
  if (entry.kind === 'directory') {
    return { kind: 'folder' };
  }
  const text = entry.kind === 'file' && entry.savedImages === undefined ? entry.content : null;
  return text === null ? { kind: 'not-editable' } : { kind: 'text', path, text };
}

/** The text in a file now, or null when there is no such text file. */
export function readEditedFile(machine: Machine, path: string): string | null {
  const target = findEditorTarget(machine, path);
  return target.kind === 'text' ? target.text : null;
}

/** The student's own text files, for the list from which one is opened. */
export function listEditableFiles(machine: Machine): string[] {
  return Object.keys(machine.hostFiles)
    .filter((path) => !SHELL_SETTINGS.test(path.slice(homeOf(machine).length + 1)))
    .filter((path) => readEditedFile(machine, path) !== null)
    .sort();
}

/** Writes the text of the editor into the file. Who may use the file stays as it is. */
export function planFileSave(
  machine: Machine,
  path: string,
  text: string,
  nowMs: number,
): FileSave {
  const shownPath = displayPath(path, homeOf(machine));
  const target = findEditorTarget(machine, path);
  if (target.kind === 'no-folder') {
    return { kind: 'failed', message: `${shownPath} was not saved: its folder does not exist.` };
  }
  if (target.kind === 'folder') {
    return { kind: 'failed', message: `${shownPath} was not saved: a folder has this name now.` };
  }
  if (target.kind === 'not-editable') {
    return { kind: 'failed', message: `${shownPath} was not saved: the editor cannot change it.` };
  }
  const [host] = machine.sessions;
  const context: FileChangesContext = {
    machine,
    files: { kind: 'host' },
    currentDirectory: homeOf(machine),
    homeDirectory: homeOf(machine),
    user: host.user,
    nowMs,
  };
  const changes = new FileChanges(context);
  const existing = changes.find(target.path);
  const written = newFile(context, text);
  changes.write(
    target.path,
    existing?.kind === 'file' && written.kind === 'file'
      ? { ...written, mode: existing.mode, owner: existing.owner, group: existing.group }
      : written,
  );
  return { kind: 'saved', events: changes.events };
}

function homeOf(machine: Machine): string {
  return machine.sessions[0].env['HOME'] ?? '';
}
