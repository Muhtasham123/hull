import type { Group, User } from '../behaviours/users';
import { listGroups, listUsers } from '../behaviours/users';
import { FileChanges, newDirectory } from '../commands/host/file-changes';
import { createShellContext } from '../commands/in-container/programs';
import type { ProgramContext, ProgramPlan } from '../commands/in-container/programs';
import { planShellResult, ShellOutput } from '../commands/shell-output';
import type { ShellCommandContext } from '../types/command';
import { childPath } from '../files/paths';
import { readAccountOrder } from './account-order';
import type { AccountOrder } from './account-order';

/*
 * "adduser", "addgroup", "useradd" and "groupadd", which a Dockerfile uses so that its app does
 * not run as root. Texts, numbers and files from docs/real-output/25-run-in-a-build.md.
 */

const PASSWD = '/etc/passwd';
const GROUP = '/etc/group';
const FIRST_NORMAL_ID = 1000;
/** BusyBox counts the numbers for services up from here, Debian counts down from the other. */
const FIRST_BUSYBOX_SYSTEM_ID = 100;
const LAST_DEBIAN_SYSTEM_ID = 999;
const USERS_GROUP = 'users';
/** Days since 1970, the age of the password in /etc/shadow. Only its length matters here. */
const SHADOW_LINE_LENGTH = ':!:20455:0:99999:7:::\n'.length;
const SKELETON = ['.bashrc', '.profile', '.bash_logout'];

export function planAccount(
  program: string,
  words: readonly string[],
  context: ProgramContext,
): ProgramPlan {
  const shell = createShellContext(context);
  const order = readAccountOrder(program, words);
  // Another user may not change these files, and is told so in words we did not record.
  if (order === null || shell.user !== 'root') {
    return { kind: 'unsupported', what: [program, ...words].join(' ') };
  }
  const accounts = new Accounts(shell);
  const problem = accounts.carryOut(order);
  if (problem === 'unsupported') {
    return { kind: 'unsupported', what: [program, ...words].join(' ') };
  }
  const output = new ShellOutput();
  if (problem !== null) {
    output.error(`${program}: ${problem}`);
  }
  accounts.printed.forEach((line) => {
    output.out(`${line}\n`);
  });
  const plan = planShellResult(context.machine, {
    output,
    exitCode: problem === null ? 0 : 1,
    title: order.kind === 'user' ? 'Add a user' : 'Add a group',
    events: accounts.events,
  });
  return { kind: 'ran', plan, runsForMs: 0 };
}

type UserOrder = Extract<AccountOrder, { kind: 'user' }>;
type Problem = string | 'unsupported' | null;

/** The account files while one command changes them. */
class Accounts {
  readonly printed: string[] = [];
  private readonly files: FileChanges;

  constructor(private readonly shell: ShellCommandContext) {
    this.files = new FileChanges(shell);
  }

  get events() {
    return this.files.events;
  }

  private get isDebian(): boolean {
    return this.shell.tools === 'gnu';
  }

  private get users(): User[] {
    return listUsers(this.read(PASSWD));
  }

  private get groups(): Group[] {
    return listGroups(this.read(GROUP));
  }

  carryOut(order: AccountOrder): Problem {
    switch (order.kind) {
      case 'group':
        return this.addGroup(order);
      case 'member':
        return this.addMember(order.user, order.name);
      case 'user':
        return this.addUser(order);
    }
  }

  private addGroup({ name, isSystem, id }: Extract<AccountOrder, { kind: 'group' }>): Problem {
    if (this.groups.some((group) => group.name === name)) {
      return this.isDebian ? 'unsupported' : `group '${name}' in use`;
    }
    const taken = this.groups.map(({ gid }) => gid);
    if (id !== null && taken.includes(id)) {
      return 'unsupported';
    }
    this.appendGroup(name, id ?? this.freeId(taken, isSystem), '');
    return null;
  }

  private addMember(userName: string, groupName: string): Problem {
    const hasBoth =
      this.users.some(({ name }) => name === userName) &&
      this.groups.some(({ name }) => name === groupName);
    if (!hasBoth) {
      return 'unsupported';
    }
    this.joinGroup(userName, groupName);
    return null;
  }

  private addUser(order: UserOrder): Problem {
    const { name } = order;
    if (this.users.some((user) => user.name === name)) {
      return this.isDebian ? 'unsupported' : `user '${name}' in use`;
    }
    const taken = this.users.map(({ uid }) => uid);
    const uid = order.id ?? this.freeId(taken, order.isSystem);
    const group = this.groups.find((each) => each.name === (order.groupName ?? name));
    if (taken.includes(uid) || !this.canUseGroup(order, group)) {
      return 'unsupported';
    }
    const gid = group?.gid ?? this.newGroupFor(order, uid);
    this.appendUser(order, uid, gid);
    this.finishUser(order, group);
    this.describe(order, uid, gid);
    return null;
  }

  private finishUser(order: UserOrder, group: Group | undefined): void {
    if (group !== undefined && !this.isDebian) {
      this.joinGroup(order.name, group.name);
    }
    if (order.makesHome) {
      this.makeHome(order, group?.name ?? order.name);
    }
  }

  private canUseGroup({ isSystem, groupName }: UserOrder, group: Group | undefined): boolean {
    if (groupName !== null) {
      return group !== undefined;
    }
    // Without "-G", BusyBox puts a service user in "nogroup", which was not recorded.
    return group === undefined && (this.isDebian || !isSystem);
  }

  /** A user gets a group with the same name, and the same number when that is free. */
  private newGroupFor({ name, isSystem }: { name: string; isSystem: boolean }, uid: number) {
    const taken = this.groups.map(({ gid }) => gid);
    const gid = taken.includes(uid) ? this.freeId(taken, isSystem) : uid;
    this.appendGroup(name, gid, '');
    return gid;
  }

  private freeId(taken: readonly number[], isSystem: boolean): number {
    const countsDown = isSystem && this.isDebian;
    let id = FIRST_NORMAL_ID;
    if (isSystem) {
      id = this.isDebian ? LAST_DEBIAN_SYSTEM_ID : FIRST_BUSYBOX_SYSTEM_ID;
    }
    while (taken.includes(id)) {
      id += countsDown ? -1 : 1;
    }
    return id;
  }

  private appendUser(order: UserOrder, uid: number, gid: number): void {
    const { name, home, shell, comment } = order;
    this.append(PASSWD, `${name}:x:${String(uid)}:${String(gid)}:${comment}:${home}:${shell}\n`);
    this.grow('/etc/shadow', name.length + SHADOW_LINE_LENGTH);
    if (this.isDebian && !order.isSystem) {
      this.grow('/etc/subuid', `${name}:100000:65536\n`.length);
      this.grow('/etc/subgid', `${name}:100000:65536\n`.length);
    }
  }

  private appendGroup(name: string, gid: number, members: string): void {
    this.append(GROUP, `${name}:x:${String(gid)}:${members}\n`);
    if (this.isDebian) {
      this.grow('/etc/gshadow', `${name}:!::\n`.length);
    }
  }

  private joinGroup(userName: string, groupName: string): void {
    const text = this.read(GROUP)
      .split('\n')
      .map((line) => {
        if (!line.startsWith(`${groupName}:`)) {
          return line;
        }
        return line.endsWith(':') ? `${line}${userName}` : `${line},${userName}`;
      })
      .join('\n');
    this.writeText(GROUP, text);
  }

  private makeHome({ name, home, program }: UserOrder, group: string): void {
    const owned = { owner: name, group };
    // Debian closes the folder for other users. BusyBox keeps its group for new files.
    const mode = this.isDebian ? 'drwx------' : 'drwxr-sr-x';
    const folder = { ...newDirectory(this.shell), ...owned, mode } as const;
    this.files.write(home, folder);
    for (const file of SKELETON) {
      const entry = this.files.find(`/etc/skel/${file}`);
      if (entry?.kind === 'file' && program !== 'busybox') {
        const copied = { ...entry, ...owned, modifiedAtMs: this.shell.nowMs };
        this.files.write(childPath(home, file), copied);
      }
    }
  }

  /** Only Debian's "adduser" says what it does. */
  private describe({ name, home, program }: UserOrder, uid: number, gid: number): void {
    if (program !== 'debian-adduser') {
      return;
    }
    this.joinGroup(name, USERS_GROUP);
    this.printed.push(
      `Adding user \`${name}' ...`,
      `Adding new group \`${name}' (${String(gid)}) ...`,
      `Adding new user \`${name}' (${String(uid)}) with group \`${name} (${String(gid)})' ...`,
      `Creating home directory \`${home}' ...`,
      "Copying files from `/etc/skel' ...",
      `Adding new user \`${name}' to supplemental / extra groups \`${USERS_GROUP}' ...`,
      `Adding user \`${name}' to group \`${USERS_GROUP}' ...`,
    );
  }

  private read(path: string): string {
    const entry = this.files.find(path);
    return entry?.kind === 'file' ? (entry.content ?? '') : '';
  }

  private append(path: string, line: string): void {
    this.writeText(path, `${this.read(path)}${line}`);
  }

  private writeText(path: string, content: string): void {
    this.keepOld(path);
    const old = this.files.find(path);
    if (old?.kind === 'file') {
      const entry = { ...old, content, sizeBytes: content.length, modifiedAtMs: this.shell.nowMs };
      this.files.write(path, entry);
    }
  }

  /** For the files with secrets, whose contents were not recorded. */
  private grow(path: string, bytes: number): void {
    const old = this.files.find(path);
    if (old?.kind === 'file') {
      this.keepOld(path);
      const sizeBytes = old.sizeBytes + bytes;
      this.files.write(path, { ...old, content: null, sizeBytes, modifiedAtMs: this.shell.nowMs });
    }
  }

  /** The programs leave a copy of every file they change, such as "/etc/passwd-". */
  private keepOld(path: string): void {
    const old = this.files.find(path);
    if (old?.kind === 'file') {
      this.files.write(`${path}-`, { ...old, modifiedAtMs: this.shell.nowMs });
    }
  }
}
