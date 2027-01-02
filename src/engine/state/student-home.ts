import { UBUNTU_24_04 } from '../catalogue/ubuntu-24-04';
import type { FileEntry, FileTree } from '../types/machine';

const HOME = '/home/student';
const SKELETON = '/etc/skel';
const USER = 'student';

/**
 * The files "useradd -m student" makes on Ubuntu 24.04: the home directory, with the
 * files of /etc/skel copied in and given to the student. Adding the home also changes
 * /home. docs/real-output/05-shells.md lists a fresh home made this way.
 */
export function createStudentHome(nowMs: number): FileTree {
  const home: FileTree = {
    '/home': { ...requireDirectory('/home'), modifiedAtMs: nowMs },
    [HOME]: {
      kind: 'directory',
      mode: 'drwxr-x---',
      owner: USER,
      group: USER,
      modifiedAtMs: nowMs,
    },
  };
  for (const [path, entry] of Object.entries(UBUNTU_24_04.files)) {
    if (path.startsWith(`${SKELETON}/`) && entry.kind === 'file') {
      home[HOME + path.slice(SKELETON.length)] = { ...entry, owner: USER, group: USER };
    }
  }
  return home;
}

function requireDirectory(path: string): Extract<FileEntry, { kind: 'directory' }> {
  const entry = UBUNTU_24_04.files[path];
  if (entry?.kind !== 'directory') {
    throw new Error(`The ubuntu:24.04 catalogue has no directory ${path}`);
  }
  return entry;
}
