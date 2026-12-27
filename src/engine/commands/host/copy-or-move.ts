import type { ExistingFileEntry } from '../../files/file-view';
import { baseName, childPath } from '../../files/paths';
import type { ShellCommandContext } from '../../types/command';
import type { CommandPlan } from '../../types/plan';
import { planUnsupported } from '../docker/errors';
import { planShellResult, ShellOutput } from '../shell-output';
import { FileChanges } from './file-changes';

export interface CopyOrMove {
  name: 'cp' | 'mv';
  /** True for "cp -r" and always for "mv". */
  takesDirectories: boolean;
}

/**
 * Plans "cp" and "mv" with one source and one destination. A destination that is a
 * directory receives the source inside it, under the same name.
 */
export function planCopyOrMove(
  how: CopyOrMove,
  operands: readonly string[],
  context: ShellCommandContext,
): CommandPlan {
  const [typedSource, typedDestination] = operands;
  if (operands.length !== 2 || typedSource === undefined || typedDestination === undefined) {
    return planUnsupported(context.machine, [how.name, ...operands].join(' '));
  }
  const changes = new FileChanges(context);
  const source = changes.resolve(typedSource);
  const sourceProblem = describeSourceProblem(how, typedSource, changes.find(source));
  if (sourceProblem !== null) {
    const output = new ShellOutput();
    output.error(sourceProblem);
    return planShellResult(context.machine, { output, exitCode: 1, title: titleOf(how) });
  }
  const destination = destinationOf(source, changes.resolve(typedDestination), changes);
  if (!isSupported(source, destination, changes)) {
    return planUnsupported(context.machine, [how.name, ...operands].join(' '));
  }

  copyTree(source, destination, how, changes, context);
  if (how.name === 'mv') {
    changes.remove(source);
  }
  return planShellResult(context.machine, {
    output: new ShellOutput(),
    exitCode: 0,
    events: changes.events,
    title: titleOf(how),
  });
}

function describeSourceProblem(
  how: CopyOrMove,
  typedSource: string,
  sourceEntry: ExistingFileEntry | null,
): string | null {
  if (sourceEntry === null) {
    return `${how.name}: cannot stat '${typedSource}': No such file or directory`;
  }
  if (sourceEntry.kind === 'directory' && !how.takesDirectories) {
    return `cp: -r not specified; omitting directory '${typedSource}'`;
  }
  return null;
}

/** A destination that is a directory receives the source inside it. */
function destinationOf(source: string, destinationPath: string, changes: FileChanges): string {
  const isDirectory = changes.find(destinationPath)?.kind === 'directory';
  return isDirectory ? childPath(destinationPath, baseName(source)) : destinationPath;
}

/** Copying into itself, over a directory or outside the known files is not simulated. */
function isSupported(source: string, destination: string, changes: FileChanges): boolean {
  const isIntoItself = destination === source || destination.startsWith(`${source}/`);
  const isOverDirectory = changes.find(destination)?.kind === 'directory';
  return (
    changes.canChange(source) && changes.canChange(destination) && !isIntoItself && !isOverDirectory
  );
}

function copyTree(
  source: string,
  destination: string,
  how: CopyOrMove,
  changes: FileChanges,
  context: ShellCommandContext,
): void {
  for (const path of changes.pathsAtOrBelow(source)) {
    const entry = changes.find(path);
    if (entry === null) {
      continue;
    }
    const target = destination + path.slice(source.length);
    // "mv" keeps a file as it is. "cp" makes a new file: it belongs to whoever copies it.
    const copied =
      how.name === 'mv'
        ? entry
        : { ...entry, owner: context.user, group: context.user, modifiedAtMs: context.nowMs };
    changes.write(target, copied);
  }
}

function titleOf(how: CopyOrMove): string {
  return how.name === 'cp' ? 'Copy files' : 'Move files';
}
