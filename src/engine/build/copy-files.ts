import { findUser, groupsOf } from '../behaviours/users';
import { findEntry, knowsAllOf, lookUp } from '../files/file-view';
import type { ExistingFileEntry, FileView } from '../files/file-view';
import {
  baseName,
  childPath,
  isSameOrInside,
  normalisePath,
  parentDirectory,
} from '../files/paths';
import type { FileEntry, FileTree } from '../types/machine';
import { BuildProblem } from './build-problem';
import { checkFolderPath, checkFolderTarget } from './file-in-the-way';
import type { FileStep } from './stage-step';
import { createBuildContainer, hasDirectory, viewOfStage } from './stage-files';
import type { StageFiles } from './stage-files';

/*
 * COPY and ADD: which files go where. The rules were checked against
 * docs/real-output/26-built-images.md, where folders, names and owners were copied.
 */

export type CopyStep = Extract<FileStep, { kind: 'copy' }>;

export type CopySelection =
  /** The source paths with what is there, for the cache key and for the sizes. */
  | { kind: 'selected'; roots: SelectedRoot[]; files: FileTree }
  /** As Docker names it, such as "/package.json". */
  | { kind: 'missing'; path: string }
  | { kind: 'unknown'; path: string };

interface SelectedRoot {
  path: string;
  entry: ExistingFileEntry;
  isFromPattern: boolean;
}

/** Finds what the sources of the step name. A pattern that fits nothing is no mistake. */
export function selectSources(step: CopyStep, source: FileView): CopySelection {
  const roots: SelectedRoot[] = [];
  for (const typed of step.sources) {
    const path = normalisePath(`/${typed}`);
    if (/[*?[]/.test(path)) {
      roots.push(...matchPattern(source, path));
      continue;
    }
    if (path === '/') {
      roots.push({ path, entry: ROOT_FOLDER, isFromPattern: false });
      continue;
    }
    const found = lookUp(source, path);
    if (found.kind !== 'found') {
      return { kind: found.kind, path };
    }
    roots.push({ path, entry: found.entry, isFromPattern: false });
  }
  return addContents(roots, source);
}

const ROOT_FOLDER: ExistingFileEntry = {
  kind: 'directory',
  mode: 'drwxr-xr-x',
  owner: 'root',
  group: 'root',
  modifiedAtMs: 0,
};

function addContents(roots: SelectedRoot[], source: FileView): CopySelection {
  const files: FileTree = {};
  for (const { path, entry } of roots) {
    if (path !== '/') {
      files[path] = entry;
    }
    for (const inside of entry.kind === 'directory' ? listInside(source, path) : []) {
      const found = findEntry(source, inside);
      if (found?.kind === 'directory' && !isComplete(source, inside)) {
        return { kind: 'unknown', path: inside };
      }
      if (found !== null) {
        files[inside] = found;
      }
    }
    if (entry.kind === 'directory' && !isComplete(source, path)) {
      return { kind: 'unknown', path };
    }
  }
  return { kind: 'selected', roots, files };
}

/** A folder filled by an installation is copied with its size, whatever is in it. */
function isComplete(source: FileView, path: string): boolean {
  const isInPackage = (source.unknownTrees ?? []).some((tree) => isSameOrInside(path, tree));
  return isInPackage || knowsAllOf(source, path);
}

function listInside(source: FileView, folder: string): string[] {
  const paths = new Set<string>();
  for (const layer of source.layers) {
    for (const path of Object.keys(layer)) {
      addPathAndFolders(path, folder, paths);
    }
  }
  return [...paths].filter((path) => findEntry(source, path) !== null).sort();
}

/** A folder may be there only because something is in it. */
function addPathAndFolders(path: string, folder: string, paths: Set<string>): void {
  let current = path;
  while (current !== folder && current !== '/' && isSameOrInside(current, folder)) {
    paths.add(current);
    current = parentDirectory(current);
  }
}

/** "*.js" and "src/*": a star stays inside one folder. */
function matchPattern(source: FileView, pattern: string): SelectedRoot[] {
  const expression = new RegExp(
    `^${pattern
      .replace(/[.+^${}()|\\]/g, '\\$&')
      .replace(/\*/g, '[^/]*')
      .replace(/\?/g, '[^/]')}$`,
  );
  return listInside(source, '/')
    .filter((path) => expression.test(path))
    .flatMap((path) => {
      const entry = findEntry(source, path);
      return entry === null ? [] : [{ path, entry, isFromPattern: true }];
    });
}

export interface PlacedFiles {
  /** Everything that was copied, which the build cache keeps. */
  all: FileTree;
  /** Without what is the same as before. This is the layer. */
  changes: FileTree;
}

/** Puts the selected files at their new places. */
export function placeFiles(
  step: CopyStep,
  selection: Extract<CopySelection, { kind: 'selected' }>,
  stage: StageFiles,
  nowMs: number,
): PlacedFiles {
  const target = new CopyTarget(step.chown, stage, nowMs);
  const destination = normalisePath(step.destination);
  const isFolder =
    step.destination.endsWith('/') ||
    selection.roots.length > 1 ||
    hasDirectory(target.view, destination);
  if (selection.roots.length > 1 && !step.destination.endsWith('/')) {
    checkSeveralSources(target.view, destination, step.name);
  }
  for (const root of selection.roots) {
    if (root.entry.kind !== 'directory') {
      const place = isFolder ? childPath(destination, baseName(root.path)) : destination;
      checkFolderPath(target.view, parentDirectory(place));
      target.put(place, root.entry);
      continue;
    }
    checkFolderPath(target.view, parentDirectory(destination));
    checkFolderTarget(target.view, destination);
    target.makeFolder(destination, root.path === '/' ? null : root.entry);
    const inside = Object.entries(selection.files).filter(
      ([path]) => path !== root.path && isSameOrInside(path, root.path),
    );
    for (const [path, entry] of inside) {
      target.put(childOf(destination, path, root.path), entry);
    }
  }
  return { all: target.all, changes: target.changes };
}

/** What Docker does then was recorded, but it is too odd to be worth copying. */
function checkSeveralSources(view: FileView, destination: string, stepName: string): void {
  if (findEntry(view, destination)?.kind === 'file') {
    throw new BuildProblem('unsupported', `${stepName} where ${destination} is a file`);
  }
}

/** What WORKDIR adds: the folder with those above it, or nothing when it is there. */
export function makeFolders(path: string, stage: StageFiles, nowMs: number): FileTree {
  const target = new CopyTarget(null, stage, nowMs);
  checkFolderPath(target.view, path);
  target.makeFolder(path, null);
  return target.changes;
}

function childOf(destination: string, path: string, root: string): string {
  return childPath(destination, path.slice(root === '/' ? 1 : root.length + 1));
}

class CopyTarget {
  readonly all: FileTree = {};
  readonly changes: FileTree = {};
  readonly view: FileView;
  private readonly owner: { owner: string; group: string };

  constructor(
    chown: string | null,
    stage: StageFiles,
    private readonly nowMs: number,
  ) {
    this.view = viewOfStage(stage);
    this.owner = readOwner(chown, stage);
  }

  put(path: string, entry: FileEntry): void {
    if (entry.kind === 'deleted') {
      return;
    }
    if (entry.kind === 'directory' && entry.unknownBytes === undefined) {
      this.makeFolder(path, entry);
      return;
    }
    // The files of an installed package are written again, even where the same ones are.
    this.makeFolder(parentDirectory(path), null);
    this.write(path, { ...entry, ...this.owner });
  }

  /** Makes a folder with those above it. One that is there already stays as it is. */
  makeFolder(path: string, like: ExistingFileEntry | null): void {
    if (hasDirectory(this.view, path) || this.all[path]?.kind === 'directory') {
      return;
    }
    this.makeFolder(parentDirectory(path), null);
    const entry: FileEntry =
      like?.kind === 'directory'
        ? { ...like, ...this.owner }
        : { ...ROOT_FOLDER, ...this.owner, modifiedAtMs: this.nowMs };
    this.write(path, entry);
  }

  private write(path: string, entry: FileEntry): void {
    const before = findEntry(this.view, path)?.kind;
    const isClash = (before === 'directory') !== (entry.kind === 'directory');
    if (before !== undefined && before !== 'symlink' && isClash) {
      // What Docker says to this deep inside a copied folder was not recorded.
      throw new BuildProblem('unsupported', `a file and a folder with the same name, ${path}`);
    }
    this.all[path] = entry;
    if (!isSameFile(findEntry(this.view, path), entry)) {
      this.changes[path] = entry;
    }
  }
}

function isSameFile(before: FileEntry | null, after: FileEntry): boolean {
  return (
    before?.kind === 'file' &&
    after.kind === 'file' &&
    before.content === after.content &&
    before.content !== null &&
    before.mode === after.mode &&
    before.owner === after.owner &&
    before.group === after.group &&
    before.modifiedAtMs === after.modifiedAtMs
  );
}

/** Without "--chown", everything belongs to root. An unknown name does, too, as recorded. */
function readOwner(chown: string | null, files: StageFiles): { owner: string; group: string } {
  const root = { owner: 'root', group: 'root' };
  if (chown === null) {
    return root;
  }
  const input = { id: '', imageId: '', command: [], nowMs: 0 };
  const config = { env: {}, user: '', workingDir: '/' };
  const container = createBuildContainer({ ...input, config, files });
  const [userName = '', groupName] = chown.split(':');
  const user = findUser(container, userName);
  const groups = groupsOf(container);
  const group =
    groupName === undefined
      ? groups.find(({ gid }) => gid === user?.gid)
      : groups.find(({ name, gid }) => name === groupName || String(gid) === groupName);
  return {
    owner: user?.name ?? root.owner,
    group: group?.name ?? (/^\d+$/.test(groupName ?? '') ? (groupName ?? '') : root.group),
  };
}
