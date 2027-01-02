import { findBaseImage } from '../catalogue/catalogue';
import { packageChanges, packagesIn } from '../catalogue/packages/packages';
import { UBUNTU_24_04 } from '../catalogue/ubuntu-24-04';
import type { Container, FileEntry, FileTree, Machine } from '../types/machine';
import { childPath, isSameOrInside, normalisePath, parentDirectory, ROOT_DIRECTORY } from './paths';

export type ExistingFileEntry = Exclude<FileEntry, { kind: 'deleted' }>;

/**
 * The files one shell can see: trees stacked like image layers, the lowest first.
 * A higher tree wins, and a "deleted" entry hides the path and everything below it.
 */
export interface FileView {
  layers: readonly FileTree[];
  /** Directories known with everything below them, such as the student's home. */
  knownTrees: readonly string[];
  /** Directories inside those that hold more than the simulator knows. */
  unknownTrees?: readonly string[];
  /** Directories whose names are all known, but not what is inside their subdirectories. */
  listedDirectories: readonly string[];
  /** Link counts recorded for the directories of the lowest layer. */
  linkCounts: Readonly<Record<string, number>>;
}

/** A directory that holds known files but was not recorded itself. */
const IMPLIED_DIRECTORY: ExistingFileEntry = {
  kind: 'directory',
  mode: 'drwxr-xr-x',
  owner: 'root',
  group: 'root',
  modifiedAtMs: 0,
};

/**
 * Docker writes these into /etc of every container, and they were not recorded, so the
 * simulator cannot list /etc of a container in full.
 */
const DIRECTORIES_DOCKER_WRITES_TO = ['/etc'];

/**
 * The simulated computer is Ubuntu 24.04, recorded as a container of the "ubuntu:24.04"
 * image, so its files are that image's with the student's own files on top.
 */
export function hostFileView(machine: Machine): FileView {
  return {
    layers: [UBUNTU_24_04.files, machine.hostFiles],
    knownTrees: [machine.sessions[0].env['HOME'] ?? ''],
    listedDirectories: UBUNTU_24_04.listedDirectories.filter(
      (directory) => !DIRECTORIES_DOCKER_WRITES_TO.includes(directory),
    ),
    linkCounts: UBUNTU_24_04.linkCounts,
  };
}

/** The image's files, what a build added to them, and the container's writable layer on top. */
export function containerFileView(container: Container): FileView {
  const catalogueImage = findBaseImage(container);
  const imageFiles = catalogueImage?.files ?? {};
  const builtFiles = container.built?.files ?? {};
  const addedFiles = { ...builtFiles, ...container.writableLayer };
  const createdDirectories = Object.keys(addedFiles).filter(
    (path) => addedFiles[path]?.kind === 'directory' && imageFiles[path] === undefined,
  );
  const packages = describePackageFiles(container);
  return {
    layers: [
      withoutPaths(imageFiles, packages.paths),
      builtFiles,
      dockerWrittenFiles(container),
      container.writableLayer,
    ],
    knownTrees: createdDirectories.filter((path) => !isPartlyKnown(addedFiles[path])),
    unknownTrees: Object.keys(addedFiles).filter((path) => isPartlyKnown(addedFiles[path])),
    listedDirectories: (catalogueImage?.listedDirectories ?? []).filter(
      (directory) =>
        !DIRECTORIES_DOCKER_WRITES_TO.includes(directory) && !packages.folders.has(directory),
    ),
    linkCounts: catalogueImage?.linkCounts ?? {},
  };
}

function isPartlyKnown(entry: FileEntry | undefined): boolean {
  return entry?.kind === 'directory' && entry.unknownBytes !== undefined;
}

/**
 * The paths an installed package wrote are known, but not their contents and sizes. So the
 * simulator no longer knows these files, nor how the folders that hold them look in a list.
 */
function describePackageFiles(container: Container): { paths: Set<string>; folders: Set<string> } {
  const changes = packageChanges(container, packagesIn(container));
  const foldersWithChanges = new Set([...changes.keys()].map(parentDirectory));
  const paths = new Set<string>();
  const folders = new Set<string>();
  for (const [path, change] of changes) {
    const isFolderOfTheImage = change === 'C' && foldersWithChanges.has(path);
    if (!isFolderOfTheImage) {
      paths.add(path);
      folders.add(parentDirectory(path));
    }
  }
  return { paths, folders };
}

function withoutPaths(files: FileTree, paths: ReadonlySet<string>): FileTree {
  if (paths.size === 0) {
    return files;
  }
  return Object.fromEntries(Object.entries(files).filter(([path]) => !paths.has(path)));
}

/**
 * Files Docker writes into every container, as recorded in docs/real-output/09-image-files.md.
 * /etc/hosts and /etc/resolv.conf are also written, but depend on settings the simulated
 * host does not share, so they are left unknown.
 */
export function dockerWrittenFiles(container: Container): FileTree {
  const hostname = `${container.id.slice(0, 12)}\n`;
  return {
    '/.dockerenv': {
      kind: 'file',
      mode: '-rwxr-xr-x',
      owner: 'root',
      group: 'root',
      content: '',
      sizeBytes: 0,
      modifiedAtMs: container.createdAtMs,
    },
    '/etc/hostname': {
      kind: 'file',
      mode: '-rw-r--r--',
      owner: 'root',
      group: 'root',
      content: hostname,
      sizeBytes: hostname.length,
      modifiedAtMs: container.createdAtMs,
    },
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
  if (view.listedDirectories.includes(directory)) {
    return true;
  }
  const holders = (trees: readonly string[]) =>
    trees.filter((tree) => isSameOrInside(directory, tree)).map((tree) => tree.length);
  // A folder made by hand inside an installed package is known again, so the nearest one counts.
  return (
    Math.max(0, ...holders(view.knownTrees)) > Math.max(0, ...holders(view.unknownTrees ?? []))
  );
}

/**
 * The link count "ls -l" shows. A directory has a link from its parent, from its own
 * ".", and from the ".." of each subdirectory. In a container, overlay reports 1 for a
 * directory that both the image and a layer above it hold, as the recordings show.
 */
export function linkCountOf(view: FileView, path: string, entry: ExistingFileEntry): number {
  if (entry.kind !== 'directory') {
    return 1;
  }
  const [lowestLayer, ...higherLayers] = view.layers;
  const isInLowest = lowestLayer?.[path] !== undefined;
  const isInHigher = higherLayers.some((layer) => layer[path] !== undefined);
  if (isInLowest && isInHigher) {
    return 1;
  }
  const recorded = isInLowest ? view.linkCounts[path] : undefined;
  if (recorded !== undefined) {
    return recorded;
  }
  const subdirectories = listNames(view, path).filter(
    (name) => findEntry(view, childPath(path, name))?.kind === 'directory',
  );
  return 2 + subdirectories.length;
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
  if (path === ROOT_DIRECTORY || view.layers.some((layer) => layer[path]?.kind === 'deleted')) {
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
