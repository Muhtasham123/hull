import { findCatalogueImageById } from '../catalogue/catalogue';
import { mainProcessPid } from '../state/process-ids';
import type { Container, Image } from '../types/machine';
import { runsDefaultCommand } from './main-process';

/*
 * The processes that run in a container, for "docker top" and "ps". A server image
 * runs the processes "docker top" showed for it in docs/real-output/11-container-tools.md:
 * nginx a master and one worker for each of the simulated host's 4 CPUs, redis one
 * server, postgres its server and helpers. Any other main process is a single process.
 *
 * Process IDs inside a container are the ones the recorded logs name, such as nginx's
 * workers 20 to 23. The IDs on the host are made up, as in state/process-ids.ts.
 */

export interface ContainerProcess {
  /** The ID inside the container. The main process is 1. */
  pid: number;
  /** The parent's ID inside the container, 0 for the main process. */
  parentPid: number;
  /** The user ID the process runs as. */
  uid: number;
  /** The command line, as "ps" shows it. */
  command: string;
}

/** How far the host's IDs of the container's other processes are from the main one. */
const HOST_PID_GAP = 21;
/** containerd's shim, the parent of the main process, started just before it. */
const SHIM_PID_GAP = 23;

const NGINX_WORKER_PIDS = [20, 21, 22, 23];
const NGINX_UID = 101;
const REDIS_UID = 999;
/** postgres has its own user: 70 in Alpine, 999 in Debian. */
const POSTGRES_ALPINE_UID = 70;
const POSTGRES_DEBIAN_UID = 999;
/** The helpers postgres starts once it is ready, as "docker top" listed them. */
const POSTGRES_17_HELPERS = [
  'checkpointer',
  'background writer',
  'walwriter',
  'autovacuum launcher',
  'logical replication launcher',
];
const POSTGRES_LATEST_HELPERS = ['io worker 0', 'io worker 1', ...POSTGRES_17_HELPERS];
/** The first ID of postgres's helpers inside the container; the setup before used the ones below. */
const POSTGRES_FIRST_HELPER_PID = 60;

export type ProcessList =
  | { kind: 'listed'; processes: ContainerProcess[] }
  /** The main process runs as a user the simulator cannot find. */
  | { kind: 'unknown-user'; user: string };

/** The processes of a running container, the main process first. */
export function listProcesses(container: Container, image: Image): ProcessList {
  if (runsDefaultCommand(container, image)) {
    const serverProcesses = listServerProcesses(image);
    if (serverProcesses !== null) {
      return { kind: 'listed', processes: serverProcesses };
    }
  }
  const user = container.user === '' ? image.config.user : container.user;
  const uid = readUid(user, image);
  if (uid === null) {
    return { kind: 'unknown-user', user };
  }
  const words = container.command.slice(image.config.entrypoint.length);
  const command = (words.length > 0 ? words : container.command).join(' ');
  return { kind: 'listed', processes: [{ pid: 1, parentPid: 0, uid, command }] };
}

function listServerProcesses(image: Image): ContainerProcess[] | null {
  switch (image.behaviourId) {
    case 'web-server':
      return [
        { pid: 1, parentPid: 0, uid: 0, command: 'nginx: master process nginx -g daemon off;' },
        ...NGINX_WORKER_PIDS.map((pid) => ({
          pid,
          parentPid: 1,
          uid: NGINX_UID,
          command: 'nginx: worker process',
        })),
      ];
    case 'cache':
      return [{ pid: 1, parentPid: 0, uid: REDIS_UID, command: 'redis-server *:6379' }];
    case 'database':
      return listPostgresProcesses(image);
    default:
      return null;
  }
}

function listPostgresProcesses(image: Image): ContainerProcess[] {
  const isAlpine = findCatalogueImageById(image.id)?.tag.includes('alpine') === true;
  const uid = isAlpine ? POSTGRES_ALPINE_UID : POSTGRES_DEBIAN_UID;
  const helpers = isAlpine ? POSTGRES_17_HELPERS : POSTGRES_LATEST_HELPERS;
  return [
    { pid: 1, parentPid: 0, uid, command: 'postgres' },
    ...helpers.map((name, index) => ({
      pid: POSTGRES_FIRST_HELPER_PID + index,
      parentPid: 1,
      uid,
      command: `postgres: ${name}`,
    })),
  ];
}

/** A user name or number, read from the image's /etc/passwd as the kernel would. */
function readUid(user: string, image: Image): number | null {
  const [name = ''] = user.split(':');
  if (name === '' || name === 'root') {
    return 0;
  }
  if (/^\d+$/.test(name)) {
    return Number(name);
  }
  const passwd = findCatalogueImageById(image.id)?.files['/etc/passwd'];
  const content = passwd?.kind === 'file' ? (passwd.content ?? '') : '';
  return findUidIn(content, name);
}

/** The user ID of a name in the text of an /etc/passwd file, or null. */
export function findUidIn(passwd: string, name: string): number | null {
  for (const line of passwd.split('\n')) {
    const [entryName, , uidText] = line.split(':');
    if (entryName === name && uidText !== undefined && /^\d+$/.test(uidText)) {
      return Number(uidText);
    }
  }
  return null;
}

/** The name of a user ID in the text of an /etc/passwd file, or null. */
export function findUserNameIn(passwd: string, uid: number): string | null {
  for (const line of passwd.split('\n')) {
    const [entryName, , uidText] = line.split(':');
    if (entryName !== undefined && uidText === String(uid)) {
      return entryName;
    }
  }
  return null;
}

/** The host's ID of a process of the container. */
export function hostPidOf(container: Container, process: ContainerProcess): number {
  const mainPid = mainProcessPid(container);
  return process.pid === 1 ? mainPid : mainPid + HOST_PID_GAP + process.pid;
}

/** The host's ID of a process's parent: the shim for the main process. */
export function hostParentPidOf(container: Container, process: ContainerProcess): number {
  if (process.parentPid === 0) {
    return mainProcessPid(container) - SHIM_PID_GAP;
  }
  return hostPidOf(container, { ...process, pid: process.parentPid });
}
