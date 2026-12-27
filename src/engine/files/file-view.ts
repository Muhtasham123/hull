import { findCatalogueImageById } from '../catalogue/catalogue';
import type { Container, FileEntry, FileTree, Machine } from '../types/machine';
import { childPath, isSameOrInside, normalisePath, parentDirectory, ROOT_DIRECTORY } from './paths';

export type ExistingFileEntry = Exclude<FileEntry, { kind: 'deleted' }>;

/**
 * The files one shell can see: trees stacked like image layers, the lowest first.
 * A higher tree wins, and a "deleted" entry hides the path and everything below it.
 */
export interface FileView {
  layers: readonly FileTree[];
  /**
   * Directories whose whole contents the simulator knows. Everything below them is known
   * too. Listing another directory must say so instead of printing a list that is short.
   */
  knownDirectories: readonly string[];
  /** Link counts that were recorded, by directory. Others are worked out. */
  linkCounts: Readonly<Record<string, number>>;
}

/** A directory that holds known files but was not recorded itself, such as "/home". */
const IMPLIED_DIRECTORY: ExistingFileEntry = {
  kind: 'directory',
  mode: 'drwxr-xr-x',
  owner: 'root',
  group: 'root',
  modifiedAtMs: 0,
};

export function hostFileView(machine: Machine): FileView {
  return {
    layers: [machine.hostFiles],
    knownDirectories: [machine.sessions[0].env['HOME'] ?? ''],
    linkCounts: {},
  };
}

/** The image's files with the container's writable layer on top. */
export function containerFileView(container: Container): FileView {
  const catalogueImage = findCatalogueImageById(container.imageId);
  const imageFiles = catalogueImage?.files ?? {};
  const createdDirectories = Object.keys(container.writableLayer).filter(
    (path) => container.writableLayer[path]?.kind === 'directory' && imageFiles[path] === undefined,
  );
  return {
    layers: [imageFiles, container.writableLayer],
    knownDirectories: [...(catalogueImage?.completeDirectories ?? []), ...createdDirectories],
    linkCounts: catalogueImage?.linkCounts ?? {},
  };
}

/** What is at a path, or null when nothing is there. */
export function findEntry(view: FileView, path: string): ExistingFileEntry | null {
  for (let index = view.layers.length - 1; index >= 0; index -= 1) {
    const layer = view.layers[index] ?? {};
    if (isHiddenBy(layer, path)) {
      return null;
    }
    const entry = layer[path];
    if (entry !== undefined && entry.kind !== 'deleted') {
      return entry;
    }
  }
  return hasVisibleEntryBelow(view, path) ? IMPLIED_DIRECTORY : null;
}

/** Names directly inside a directory, in the order "ls" prints them in the C locale. */
export function listNames(view: FileView, directory: string): string[] {
  const candidates = new Set<string>();
  for (const layer of view.layers) {
    for (const path of Object.keys(layer)) {
      const name = nameOfChildOn(path, directory);
      if (name !== null) {
        candidates.add(name);
      }
    }
  }
  const visibleNames = [...candidates].filter(
    (name) => findEntry(view, childPath(directory, name)) !== null,
  );
  return visibleNames.sort(compareInCLocale);
}

/** True when the simulator knows every file in the directory. */
export function knowsAllOf(view: FileView, directory: string): boolean {
  return view.knownDirectories.some((known) => isSameOrInside(directory, known));
}

/** Sorts by character code, as "ls" and "sort" do when no language is set. */
export function compareInCLocale(left: string, right: string): number {
  if (left === right) {
    return 0;
  }
  return left < right ? -1 : 1;
}

function isHiddenBy(layer: FileTree, path: string): boolean {
  let current = path;
  for (;;) {
    if (layer[current]?.kind === 'deleted') {
      return true;
    }
    if (current === ROOT_DIRECTORY) {
      return false;
    }
    current = parentDirectory(current);
  }
}

function hasVisibleEntryBelow(view: FileView, directory: string): boolean {
  return view.layers.some((layer) =>
    Object.keys(layer).some(
      (path) =>
        path !== directory &&
        isSameOrInside(path, directory) &&
        layer[path]?.kind !== 'deleted' &&
        findEntry(view, path) !== null,
    ),
  );
}

/** The name of the child of "directory" that holds "path", or null when it is not below. */
function nameOfChildOn(path: string, directory: string): string | null {
  if (path === directory || !isSameOrInside(path, directory)) {
    return null;
  }
  const rest = directory === ROOT_DIRECTORY ? path.slice(1) : path.slice(directory.length + 1);
  const slash = rest.indexOf('/');
  return slash === -1 ? rest : rest.slice(0, slash);
}

export type LookUpResult =
  | { kind: 'found'; entry: ExistingFileEntry }
  | { kind: 'missing' }
  /** Nothing is recorded there, but the real computer may have something. */
  | { kind: 'unknown' };

/** Linux gives up after this many links in one path. */
const MOST_LINKS_FOLLOWED = 40;

/**
 * Finds a path, telling a file that is surely missing from one the simulator does not
 * know. Symbolic links are followed, the last one only when "followsLastLink" is true,
 * as "ls -l" shows a link itself while "cat" reads what it points to.
 */
export function lookUp(view: FileView, path: string, followsLastLink = true): LookUpResult {
  const realPath = resolveLinks(view, path, followsLastLink);
  if (realPath === null) {
    return { kind: 'missing' };
  }
  return lookUpExactly(view, realPath);
}

/** The path with its symbolic links replaced, or null when they go round in a loop. */
export function resolveLinks(view: FileView, path: string, followsLastLink = true): string | null {
  const parts = path.split('/').filter((part) => part !== '');
  let resolved = ROOT_DIRECTORY;
  let linksFollowed = 0;
  while (parts.length > 0) {
    const part = parts.shift() ?? '';
    const candidate = normalisePath(childPath(resolved, part));
    const entry = findEntry(view, candidate);
    const isLast = parts.length === 0;
    if (entry?.kind !== 'symlink' || (isLast && !followsLastLink)) {
      resolved = candidate;
      continue;
    }
    linksFollowed += 1;
    if (linksFollowed > MOST_LINKS_FOLLOWED) {
      return null;
    }
    const target = entry.target.startsWith('/') ? entry.target : childPath(resolved, entry.target);
    parts.unshift(...target.split('/').filter((targetPart) => targetPart !== ''));
    resolved = ROOT_DIRECTORY;
  }
  return resolved;
}

function lookUpExactly(view: FileView, path: string): LookUpResult {
  const entry = findEntry(view, path);
  if (entry !== null) {
    return { kind: 'found', entry };
  }
  return isKnownPlace(view, path) ? { kind: 'missing' } : { kind: 'unknown' };
}

/** True when the simulator would know a file at this path if there were one. */
function isKnownPlace(view: FileView, path: string): boolean {
  if (path === ROOT_DIRECTORY) {
    return true;
  }
  const parent = parentDirectory(path);
  if (knowsAllOf(view, parent)) {
    return true;
  }
  const parentEntry = findEntry(view, parent);
  // Below a file, or below a directory that is surely missing, nothing can exist.
  return parentEntry === null ? isKnownPlace(view, parent) : parentEntry.kind !== 'directory';
}
