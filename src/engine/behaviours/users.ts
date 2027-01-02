import { containerFileView, findEntry } from '../files/file-view';
import type { Container } from '../types/machine';

/*
 * The users and groups of a container, read from its own /etc/passwd and /etc/group as the
 * kernel and the programs do. Recorded in docs/real-output/25-run-in-a-build.md.
 */

export interface User {
  /** The number as text for a user without a line in /etc/passwd. */
  name: string;
  uid: number;
  gid: number;
  home: string;
}

export interface Group {
  name: string;
  gid: number;
  members: string[];
}

const PASSWD_FILE = '/etc/passwd';
const GROUP_FILE = '/etc/group';
const ROOT: User = { name: 'root', uid: 0, gid: 0, home: '/root' };

/** Finds "app", "1000" or "app:app". Null for a name that the container does not know. */
export function findUser(container: Container, typed: string): User | null {
  const [name = ''] = typed.split(':');
  if (name === '' || name === 'root' || name === '0') {
    return ROOT;
  }
  const users = listUsers(readEtcFile(container, PASSWD_FILE));
  const isNumber = /^\d+$/.test(name);
  const found = users.find((user) => (isNumber ? user.uid === Number(name) : user.name === name));
  // Docker accepts any number. Such a user has no name, no home and the group of root.
  return found ?? (isNumber ? { name, uid: Number(name), gid: 0, home: '/' } : null);
}

export function listUsers(passwd: string): User[] {
  return readRows(passwd).map(([name = '', , uid, gid, , home = '/']) => ({
    name,
    uid: Number(uid),
    gid: Number(gid),
    home,
  }));
}

export function listGroups(group: string): Group[] {
  return readRows(group).map(([name = '', , gid, members = '']) => ({
    name,
    gid: Number(gid),
    members: members.split(',').filter((member) => member !== ''),
  }));
}

export function groupsOf(container: Container): Group[] {
  return listGroups(readEtcFile(container, GROUP_FILE));
}

function readRows(text: string): string[][] {
  return text
    .split('\n')
    .filter((line) => line !== '')
    .map((line) => line.split(':'));
}

function readEtcFile(container: Container, path: string): string {
  const entry = findEntry(containerFileView(container), path);
  return entry?.kind === 'file' ? (entry.content ?? '') : '';
}
