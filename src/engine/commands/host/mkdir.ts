import type { ShellCommand, ShellCommandContext } from '../../types/command';
import type { CommandPlan } from '../../types/plan';
import { planUnsupported } from '../docker/errors';
import { planShellResult, ShellOutput } from '../shell-output';
import { readShortFlags } from '../short-flags';
import { FileChanges, newDirectory } from './file-changes';
import { parentDirectory } from '../../files/paths';

export const mkdirCommand: ShellCommand = {
  name: 'mkdir',
  plan: (words, context) => {
    const { flags, operands, unknownOption } = readShortFlags(words, 'p');
    if (unknownOption !== null || operands.length === 0) {
      return planUnsupported(context.machine, ['mkdir', ...words].join(' '));
    }
    return planMakeDirectories(operands, flags.has('p'), context);
  },
};

function planMakeDirectories(
  typedPaths: readonly string[],
  makesParents: boolean,
  context: ShellCommandContext,
): CommandPlan {
  const changes = new FileChanges(context);
  const output = new ShellOutput();
  let exitCode = 0;
  for (const typed of typedPaths) {
    const path = changes.resolve(typed);
    const forbidden = findForbidden(typed, path, makesParents, changes);
    if (forbidden !== null) {
      const name = context.tools === 'busybox' ? forbidden : forbidden.replace(/\/+$/, '');
      output.error(describeProblem(name, 'Permission denied', context));
      exitCode = 1;
      continue;
    }
    if (!changes.canChange(path)) {
      return planUnsupported(context.machine, `mkdir ${typed}`);
    }
    const problem = makesParents
      ? makeWithParents(path, changes, context)
      : makeOne(path, changes, context);
    if (problem === 'unsupported') {
      return planUnsupported(context.machine, `mkdir ${typed}`);
    }
    if (problem !== null) {
      output.error(describeProblem(typed, problem, context));
      exitCode = 1;
    }
  }
  return planShellResult(context.machine, {
    output,
    exitCode,
    events: changes.events,
    title: 'Make directories',
  });
}

function describeProblem(name: string, problem: string, context: ShellCommandContext): string {
  const cannot = context.tools === 'busybox' ? "can't" : 'cannot';
  return `mkdir: ${cannot} create directory '${name}': ${problem}`;
}

/**
 * The folder that the user may not make, as the program names it. BusyBox leaves a "/" behind
 * the name of a parent folder.
 */
function findForbidden(
  typed: string,
  path: string,
  makesParents: boolean,
  changes: FileChanges,
): string | null {
  if (changes.find(path) !== null) {
    return null;
  }
  if (!makesParents || changes.find(parentDirectory(path)) !== null) {
    return changes.isForbidden(path) ? typed : null;
  }
  const typedParent = typed.replace(/[^/]*\/*$/, '');
  return findForbidden(typedParent, parentDirectory(path), true, changes);
}

type Problem = 'File exists' | 'No such file or directory' | 'unsupported' | null;

function makeOne(path: string, changes: FileChanges, context: ShellCommandContext): Problem {
  if (changes.find(path) !== null) {
    return 'File exists';
  }
  const parent = changes.find(parentDirectory(path));
  if (parent === null) {
    return 'No such file or directory';
  }
  if (parent.kind !== 'directory') {
    return 'unsupported';
  }
  changes.write(path, newDirectory(context));
  return null;
}

function makeWithParents(
  path: string,
  changes: FileChanges,
  context: ShellCommandContext,
): Problem {
  const existing = changes.find(path);
  if (existing !== null) {
    return existing.kind === 'directory' ? null : 'unsupported';
  }
  const problem = makeWithParents(parentDirectory(path), changes, context);
  return problem ?? makeOne(path, changes, context);
}
