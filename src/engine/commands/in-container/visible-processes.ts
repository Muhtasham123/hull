import { findImageOf } from '../../state/selectors';
import { findUserNameIn, listProcesses } from '../../behaviours/processes';
import type { ContainerProcess } from '../../behaviours/processes';
import { findUser } from '../../behaviours/users';
import { containerFileView, findEntry } from '../../files/file-view';
import type { Container } from '../../types/machine';
import { toolsOf } from './container-process';
import type { ProgramContext } from './programs';

/*
 * The processes "ps" and "top" find inside a container: the ones the machine knows, the
 * program itself, and what runs beside it. Rules and values come from
 * docs/real-output/15-processes-and-addresses.md.
 */

export interface VisibleProcess extends ContainerProcess {
  /** The user's name in the container, or the number of a user without one. */
  userName: string;
  /** The program's own name, without its options, such as "nginx". */
  programName: string;
  /** True for the "ps" or "top" that is looking. */
  isLooking: boolean;
}

/** In the order of their IDs. Null when a process runs as a user the image does not have. */
export function listVisibleProcesses(
  context: Pick<ProgramContext, 'machine' | 'container' | 'nowMs' | 'user' | 'process'>,
  ownWords: readonly string[],
): VisibleProcess[] | null {
  const { machine, process, nowMs } = context;
  const container = machine.containers[context.container.id];
  const image = container === undefined ? undefined : findImageOf(machine, container);
  if (container === undefined || image === undefined) {
    return null;
  }
  const known = listProcesses(machine, container, image, nowMs);
  const uid = findUser(container, context.user)?.uid;
  if (known.kind === 'unknown-user' || uid === undefined) {
    return null;
  }
  const own = { pid: process.pid, parentPid: process.parentPid, command: ownWords.join(' ') };
  const byPid = new Map(known.processes.map((each) => [each.pid, each]));
  for (const each of [...process.listBeside(), own]) {
    byPid.set(each.pid, { ...each, uid, terminal: process.terminal, startedAtMs: nowMs });
  }
  const passwd = findEntry(containerFileView(container), '/etc/passwd');
  const passwdText = passwd?.kind === 'file' ? (passwd.content ?? '') : '';
  return [...byPid.values()]
    .sort((first, second) => first.pid - second.pid)
    .map((each) => ({
      ...each,
      command: withThreadName(withPostgresSpace(each.command), container),
      userName: findUserNameIn(passwdText, each.uid) ?? String(each.uid),
      programName: isNode(each.command) ? NODE_THREAD : programNameOf(each.command),
      isLooking: each.pid === process.pid,
    }));
}

/** Node.js gives its main thread this name, and the tools show it. */
const NODE_THREAD = 'MainThread';

function isNode(command: string): boolean {
  return /^(\S*\/)?node( |$)/.test(command);
}

/** BusyBox puts the name in front when it is not the one of the program. */
function withThreadName(command: string, container: Container): string {
  return isNode(command) && toolsOf(container) === 'busybox'
    ? `{${NODE_THREAD}} ${command}`
    : command;
}

/** postgres ends the title of each helper with a space, except for the io workers. */
function withPostgresSpace(command: string): string {
  const isHelper = command.startsWith('postgres: ') && !command.startsWith('postgres: io worker');
  return isHelper ? `${command} ` : command;
}

/** "/bin/sh -c ..." gives "sh", and "nginx: worker process" gives "nginx". */
function programNameOf(command: string): string {
  const [path = ''] = command.split(' ');
  return (path.split('/').pop() ?? path).replace(/:$/, '');
}
