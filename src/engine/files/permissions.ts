import type { ExistingFileEntry } from './file-view';

export type Access = 'read' | 'write' | 'enter';

const SUPERUSER = 'root';
/** Where each kind of access sits in a group of three, as in "rwx". */
const ACCESS_PLACE: Record<Access, number> = { read: 0, write: 1, enter: 2 };

/**
 * True when the user may read, change or enter the entry, by its mode. root may do
 * anything. Every simulated user belongs only to the group with its own name.
 */
export function hasAccess(entry: ExistingFileEntry, user: string, access: Access): boolean {
  if (user === SUPERUSER || entry.kind === 'symlink') {
    return true;
  }
  const bits = bitsFor(entry, user);
  const bit = bits[ACCESS_PLACE[access]];
  if (access === 'enter') {
    // "s" and "t" also allow entering: they add set-group and sticky to "x".
    return bit === 'x' || bit === 's' || bit === 't';
  }
  return bit === (access === 'read' ? 'r' : 'w');
}

function bitsFor(entry: { mode: string; owner: string; group: string }, user: string): string {
  if (entry.owner === user) {
    return entry.mode.slice(1, 4);
  }
  if (entry.group === user) {
    return entry.mode.slice(4, 7);
  }
  return entry.mode.slice(7, 10);
}
