import { findBaseImage } from '../catalogue/catalogue';
import { mainProcessPid } from '../state/process-ids';
import type { Container, Image, Machine, StartedProgram } from '../types/machine';
import { NGINX_WORKER_PIDS, runsDefaultCommand } from './main-process';
import { listPostgresHelpers } from './postgres';

/*
 * The processes that run in a container, for "docker top" and for "ps" and "top" inside it. A server image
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
  /** "pts/0", or "?" without a terminal. */
  terminal: string;
  startedAtMs: number;
}

/** How far the host's IDs of the container's other processes are from the main one. */
const HOST_PID_GAP = 21;
/** containerd's shim, the parent of the main process, started just before it. */
const SHIM_PID_GAP = 23;

const NGINX_UID = 101;
const REDIS_UID = 999;
/** postgres has its own user: 70 in Alpine, 999 in Debian. */
const POSTGRES_ALPINE_UID = 70;
const POSTGRES_DEBIAN_UID = 999;

export type ProcessList =
  | { kind: 'listed'; processes: ContainerProcess[] }
  /** The main process runs as a user the simulator cannot find. */
  | { kind: 'unknown-user'; user: string };

const NO_TERMINAL = '?';
const FIRST_TERMINAL = 'pts/0';
const SECOND_TERMINAL = 'pts/1';

/** The terminal of the main process. */
export function mainTerminalOf(container: Container): string {
  return container.hasTty ? FIRST_TERMINAL : NO_TERMINAL;
}

/** The terminal of a program of "docker exec": -t gives it one of its own. */
export function execTerminalOf(container: Container, hasTty: boolean): string {
  if (!hasTty) {
    return NO_TERMINAL;
  }
  return container.hasTty ? SECOND_TERMINAL : FIRST_TERMINAL;
}

/**
 * The processes of a running container at nowMs, in the order of their IDs: the main
 * process and its helpers, a shell the student opened, and programs in the background.
 */
export function listProcesses(
  machine: Machine,
  container: Container,
  image: Image,
  nowMs: number,
): ProcessList {
  const main = listMainProcesses(container, image);
  if (main.kind === 'unknown-user') {
    return main;
  }
  const byPid = new Map(main.processes.map((process) => [process.pid, process]));
  for (const program of [...listOpenShells(machine, container), ...container.programs.started]) {
    if (!isRunningAt(program, nowMs)) {
      continue;
    }
    const uid = readUid(program.user, image);
    if (uid === null) {
      return { kind: 'unknown-user', user: program.user };
    }
    const { pid, parentPid, command, terminal } = program;
    // A shell that became its last command keeps its ID, so the later entry replaces it.
    byPid.set(pid, { pid, parentPid, uid, command, terminal, startedAtMs: program.startsAtMs });
  }
  const processes = [...byPid.values()].sort((first, second) => first.pid - second.pid);
  return { kind: 'listed', processes };
}

/**
 * The processes of a container that stay until it stops, for the machine view: a picture
 * has no clock, so a program that ends by itself is left out. None when it does not run.
 */
export function listLastingProcesses(machine: Machine, container: Container): ContainerProcess[] {
  const image = machine.images[container.imageId];
  const isUp = container.status === 'running' || container.status === 'paused';
  if (!isUp || image === undefined) {
    return [];
  }
  const list = listProcesses(machine, container, image, Number.MAX_SAFE_INTEGER);
  return list.kind === 'listed' ? list.processes : [];
}

function isRunningAt(program: StartedProgram, nowMs: number): boolean {
  return program.startsAtMs <= nowMs && (program.endsAtMs === null || nowMs < program.endsAtMs);
}

/** The shells of "docker exec -it". The main process's own shell is already process 1. */
function listOpenShells(machine: Machine, container: Container): StartedProgram[] {
  const shells: StartedProgram[] = [];
  for (const session of machine.sessions) {
    if (session.kind === 'container' && session.containerId === container.id) {
      const { pid, command, user, openedAtMs } = session;
      if (!session.isMainProcess) {
        shells.push({
          pid,
          parentPid: 0,
          user,
          command,
          terminal: execTerminalOf(container, true),
          startsAtMs: openedAtMs,
          endsAtMs: null,
        });
      }
    }
  }
  return shells;
}

/** The ID the next program in the container gets: one more than any so far. */
export function nextProcessId(
  machine: Machine,
  container: Container,
  image: Image,
  nowMs: number,
): number {
  const list = listProcesses(machine, container, image, nowMs);
  const running = list.kind === 'listed' ? list.processes.map((process) => process.pid) : [];
  return Math.max(container.programs.lastPid, ...running) + 1;
}

function listMainProcesses(container: Container, image: Image): ProcessList {
  if (runsDefaultCommand(container, image)) {
    const serverProcesses = listServerProcesses(container, image);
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
  return { kind: 'listed', processes: [mainRunProcess(container, 1, uid, command)] };
}

/** The main process, or one it started: they share its terminal. */
function mainRunProcess(
  container: Container,
  pid: number,
  uid: number,
  command: string,
): ContainerProcess {
  return {
    pid,
    parentPid: pid === 1 ? 0 : 1,
    uid,
    command,
    terminal: mainTerminalOf(container),
    startedAtMs: container.startedAtMs ?? 0,
  };
}

function listServerProcesses(container: Container, image: Image): ContainerProcess[] | null {
  switch (image.behaviourId) {
    case 'web-server':
      return [
        mainRunProcess(container, 1, 0, 'nginx: master process nginx -g daemon off;'),
        ...NGINX_WORKER_PIDS.map((pid) =>
          mainRunProcess(container, pid, NGINX_UID, 'nginx: worker process'),
        ),
      ];
    case 'cache':
      return [mainRunProcess(container, 1, REDIS_UID, 'redis-server *:6379')];
    case 'database':
      return listPostgresProcesses(container, image);
    default:
      return null;
  }
}

function listPostgresProcesses(container: Container, image: Image): ContainerProcess[] {
  const isAlpine = findBaseImage(image)?.tag.includes('alpine') === true;
  const uid = isAlpine ? POSTGRES_ALPINE_UID : POSTGRES_DEBIAN_UID;
  return [
    mainRunProcess(container, 1, uid, 'postgres'),
    ...listPostgresHelpers(container, image).map(({ name, pid }) =>
      mainRunProcess(container, pid, uid, `postgres: ${name}`),
    ),
  ];
}

const PASSWD_FILE = '/etc/passwd';

/** A user name or number, read from the image's /etc/passwd as the kernel would. */
export function readUid(user: string, image: Image): number | null {
  const [name = ''] = user.split(':');
  if (name === '' || name === 'root') {
    return 0;
  }
  if (/^\d+$/.test(name)) {
    return Number(name);
  }
  const passwd = image.built?.files[PASSWD_FILE] ?? findBaseImage(image)?.files[PASSWD_FILE];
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
