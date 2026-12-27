/**
 * Paths on the simulated computer and inside containers. Every path the engine stores
 * is absolute and normalised: it starts with "/", has no "." or ".." parts, no double
 * slashes and no slash at the end, except for "/" itself.
 */

export const ROOT_DIRECTORY = '/';

/** Turns a path the student typed into a normalised absolute path. */
export function resolvePath(
  typedPath: string,
  currentDirectory: string,
  homeDirectory: string,
): string {
  const absolutePath = makeAbsolute(expandHome(typedPath, homeDirectory), currentDirectory);
  return normalisePath(absolutePath);
}

/** Removes ".", ".." and repeated slashes. ".." at the root stays at the root, as in Linux. */
export function normalisePath(absolutePath: string): string {
  const parts: string[] = [];
  for (const part of absolutePath.split('/')) {
    if (part === '' || part === '.') {
      continue;
    }
    if (part === '..') {
      parts.pop();
      continue;
    }
    parts.push(part);
  }
  return `/${parts.join('/')}`;
}

export function parentDirectory(path: string): string {
  if (path === ROOT_DIRECTORY) {
    return ROOT_DIRECTORY;
  }
  const lastSlash = path.lastIndexOf('/');
  return lastSlash === 0 ? ROOT_DIRECTORY : path.slice(0, lastSlash);
}

/** The last part of a path, such as "b.txt" for "/home/student/b.txt". */
export function baseName(path: string): string {
  if (path === ROOT_DIRECTORY) {
    return ROOT_DIRECTORY;
  }
  return path.slice(path.lastIndexOf('/') + 1);
}

export function childPath(directory: string, name: string): string {
  return directory === ROOT_DIRECTORY ? `/${name}` : `${directory}/${name}`;
}

/** True when "path" is "directory" itself or anything below it. */
export function isSameOrInside(path: string, directory: string): boolean {
  if (directory === ROOT_DIRECTORY) {
    return true;
  }
  return path === directory || path.startsWith(`${directory}/`);
}

/** The path as a shell prompt shows it: the home directory becomes "~". */
export function displayPath(path: string, homeDirectory: string): string {
  if (path === homeDirectory) {
    return '~';
  }
  if (isSameOrInside(path, homeDirectory)) {
    return `~${path.slice(homeDirectory.length)}`;
  }
  return path;
}

function expandHome(typedPath: string, homeDirectory: string): string {
  if (typedPath === '~') {
    return homeDirectory;
  }
  if (typedPath.startsWith('~/')) {
    return `${homeDirectory}${typedPath.slice(1)}`;
  }
  return typedPath;
}

function makeAbsolute(path: string, currentDirectory: string): string {
  if (path.startsWith('/')) {
    return path;
  }
  return `${currentDirectory}/${path}`;
}
