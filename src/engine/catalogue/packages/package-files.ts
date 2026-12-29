/*
 * The files a package manager wrote, as "docker diff" listed them. Each line is one path:
 * a space for every folder above it, then "+" for an added path or "~" for a changed one,
 * then its name. A small install writes hundreds of files whose paths look alike, and this
 * shape keeps the site small and the lists readable.
 */

export type FileTreeText = string;

export type RecordedChange = 'A' | 'C';

/** Every path of the tree with what happened to it. */
export function readChangedPaths(tree: FileTreeText): Map<string, RecordedChange> {
  const changes = new Map<string, RecordedChange>();
  const folders: string[] = [];
  for (const line of tree.split('\n')) {
    const match = /^( *)([+~])(.+)$/.exec(line);
    if (match === null) {
      continue;
    }
    const [, indent = '', mark = '', name = ''] = match;
    folders.length = indent.length;
    folders.push(name);
    changes.set(`/${folders.join('/')}`, mark === '+' ? 'A' : 'C');
  }
  return changes;
}
