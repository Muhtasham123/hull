import type { ExistingFileEntry } from '../../files/file-view';
import type { ShellCommand, ShellCommandContext } from '../../types/command';
import { planUnsupported } from '../docker/errors';
import { planShellResult, ShellOutput } from '../shell-output';
import { readShortFlags } from '../short-flags';
import { FileChanges } from './file-changes';

type Problem = 'Permission denied' | 'No such file or directory' | 'Is a directory';

export const rmCommand: ShellCommand = {
  name: 'rm',
  plan: (words, context) => {
    const { flags, operands, unknownOption } = readShortFlags(words, 'rRf');
    if (unknownOption !== null || operands.length === 0) {
      return planUnsupported(context.machine, ['rm', ...words].join(' '));
    }
    const isRecursive = flags.has('r') || flags.has('R');
    const isForced = flags.has('f');
    const changes = new FileChanges(context);
    const output = new ShellOutput();
    let exitCode = 0;
    for (const typed of operands) {
      const path = changes.resolve(typed);
      const entry = changes.find(path);
      const isRefused = isFileForbidden(entry, path, changes);
      if (!isRefused && !changes.canChange(path)) {
        return planUnsupported(context.machine, `rm ${typed}`);
      }
      if (entry === null && isForced) {
        continue;
      }
      const problem = isRefused ? 'Permission denied' : findProblem(entry, isRecursive);
      if (problem === null) {
        changes.remove(path);
        continue;
      }
      output.error(describeProblem(typed, problem, context.tools));
      exitCode = 1;
    }
    return planShellResult(context.machine, {
      output,
      exitCode,
      events: changes.events,
      title: 'Remove files',
    });
  },
};

function findProblem(entry: ExistingFileEntry | null, isRecursive: boolean): Problem | null {
  if (entry === null) {
    return 'No such file or directory';
  }
  return entry.kind === 'directory' && !isRecursive ? 'Is a directory' : null;
}

function describeProblem(
  typed: string,
  problem: Problem,
  tools: ShellCommandContext['tools'],
): string {
  if (tools !== 'busybox') {
    return `rm: cannot remove '${typed}': ${problem}`;
  }
  return problem === 'Is a directory'
    ? `rm: '${typed}' is a directory`
    : `rm: can't remove '${typed}': ${problem}`;
}

/** A folder is emptied first, and the real program then names every file in it. */
function isFileForbidden(
  entry: ExistingFileEntry | null,
  path: string,
  changes: FileChanges,
): boolean {
  return entry?.kind === 'file' && changes.isForbidden(path);
}
