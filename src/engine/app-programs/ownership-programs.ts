import { findUser, groupsOf } from '../behaviours/users';
import { FileChanges } from '../commands/host/file-changes';
import { createShellContext } from '../commands/in-container/programs';
import type { ProgramContext, ProgramPlan } from '../commands/in-container/programs';
import { planShellResult, ShellOutput } from '../commands/shell-output';
import { readShortFlags } from '../commands/short-flags';
import type { ExistingFileEntry } from '../files/file-view';
import { containerFileView, findEntry, knowsAllOf } from '../files/file-view';
import type { Container } from '../types/machine';
import { changeMode } from './file-modes';

/*
 * "chown" and "chmod" in a container. Texts from docs/real-output/25-run-in-a-build.md.
 */

type Change = (entry: ExistingFileEntry) => ExistingFileEntry;
type ReadChange =
  { kind: 'change'; change: Change } | { kind: 'wrong'; message: string } | { kind: 'unsupported' };

export function planChown(words: readonly string[], context: ProgramContext): ProgramPlan {
  return planChange('chown', words, context, (typed) => readOwner(typed, context));
}

export function planChmod(words: readonly string[], context: ProgramContext): ProgramPlan {
  return planChange('chmod', words, context, readMode);
}

function planChange(
  program: string,
  words: readonly string[],
  context: ProgramContext,
  read: (typed: string) => ReadChange,
): ProgramPlan {
  const unsupported = { kind: 'unsupported' as const, what: [program, ...words].join(' ') };
  const shell = createShellContext(context);
  const { flags, operands, unknownOption } = readShortFlags(words, 'R');
  const [typed, ...paths] = operands;
  const isIncomplete = typed === undefined || paths.length === 0;
  if (unknownOption !== null || isIncomplete || shell.user !== 'root') {
    return unsupported;
  }
  const change = read(typed);
  if (change.kind === 'wrong' && shell.tools === 'busybox') {
    return planMistake(context, `${program}: ${change.message}`);
  }
  // GNU's words for a wrong name or mode were not recorded.
  if (change.kind !== 'change') {
    return unsupported;
  }
  const changes = new FileChanges(shell);
  const isRecursive = flags.has('R');
  for (const path of paths.map((typedPath) => changes.resolve(typedPath))) {
    if (!canChangeAll(path, changes, context.container, isRecursive)) {
      return unsupported;
    }
    changeFiles(changes, isRecursive ? changes.pathsAtOrBelow(path) : [path], change.change);
  }
  const plan = planShellResult(context.machine, {
    output: new ShellOutput(),
    exitCode: 0,
    title: program === 'chown' ? 'Change the owner' : 'Change the permissions',
    events: changes.events,
  });
  return { kind: 'ran', plan, runsForMs: 0 };
}

function changeFiles(changes: FileChanges, paths: readonly string[], change: Change): void {
  for (const path of paths) {
    const entry = changes.find(path);
    if (entry !== null && entry.kind !== 'symlink') {
      changes.writeKeepingFolderTime(path, change(entry));
    }
  }
}

function planMistake(context: ProgramContext, message: string): ProgramPlan {
  const output = new ShellOutput();
  output.error(message);
  const plan = planShellResult(context.machine, { output, exitCode: 1, title: 'Error' });
  return { kind: 'ran', plan, runsForMs: 0 };
}

/** With "-R", the folder must be known completely, or some files would keep the old owner. */
function canChangeAll(
  path: string,
  changes: FileChanges,
  container: Container,
  isRecursive: boolean,
): boolean {
  const view = containerFileView(container);
  if (changes.find(path) === null) {
    return false;
  }
  return (
    !isRecursive ||
    changes
      .pathsAtOrBelow(path)
      .every((each) => findEntry(view, each)?.kind !== 'directory' || isKnown(view, each))
  );
}

/** A folder that an installation filled counts too: what is in it changes with it. */
function isKnown(view: ReturnType<typeof containerFileView>, path: string): boolean {
  const entry = findEntry(view, path);
  return (
    knowsAllOf(view, path) || (entry?.kind === 'directory' && entry.unknownBytes !== undefined)
  );
}

/** "app", "app:app", ":app" or "1000:1000" */
function readOwner(typed: string, { container }: ProgramContext): ReadChange {
  const [userName = '', groupName] = typed.split(':');
  const user = userName === '' ? null : nameOfUser(userName, container);
  const group =
    groupName === undefined || groupName === '' ? null : nameOfGroup(groupName, container);
  if (user === 'unknown' || group === 'unknown') {
    const what = groupName === undefined ? 'unknown user' : 'unknown user/group';
    return { kind: 'wrong', message: `${what} ${typed}` };
  }
  return {
    kind: 'change',
    change: (entry) => ({ ...entry, owner: user ?? entry.owner, group: group ?? entry.group }),
  };
}

function nameOfUser(typed: string, container: Container): string {
  return findUser(container, typed)?.name ?? 'unknown';
}

function nameOfGroup(typed: string, container: Container): string {
  const isNumber = /^\d+$/.test(typed);
  const found = groupsOf(container).find(({ name, gid }) =>
    isNumber ? gid === Number(typed) : name === typed,
  );
  return found?.name ?? (isNumber ? typed : 'unknown');
}

function readMode(typed: string): ReadChange {
  if (changeMode('-rwxrwxrwx', typed) === null) {
    const isNumber = /^\d+$/.test(typed);
    const isKnownMistake = isNumber && !/^[0-7]{4}$/.test(typed);
    return isKnownMistake
      ? { kind: 'wrong', message: `invalid mode '${typed}'` }
      : { kind: 'unsupported' };
  }
  return {
    kind: 'change',
    change: (entry) =>
      entry.kind === 'symlink'
        ? entry
        : { ...entry, mode: changeMode(entry.mode, typed) ?? entry.mode },
  };
}
