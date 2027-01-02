import { FileChanges, newFile } from '../commands/host/file-changes';
import { parentDirectory } from '../files/paths';
import type { ShellCommandContext } from '../types/command';
import type { MachineEvent } from '../types/events';

/*
 * The file after ">" or ">>". bash creates or empties it before the command runs, then
 * the command's output is added to it. When bash cannot open the file, it says so and does
 * not run the command. The shell of "sh -c" uses its own words for that, recorded in
 * docs/real-output/22-memory-settings-and-paths.md and 25-run-in-a-build.md. Cases whose
 * messages were not recorded say the simulator lacks them.
 */

export interface RedirectedWrite {
  typedPath: string;
  text: string;
  /** False empties the file first, as ">" does. */
  isAppend: boolean;
}

export type WriteResult =
  | { kind: 'written'; events: MachineEvent[] }
  /** The line the shell prints instead of running the command, and its exit code. */
  | { kind: 'refused'; message: string; exitCode: number }
  | { kind: 'unsupported' };

export function writeRedirectedFile(
  context: ShellCommandContext,
  write: RedirectedWrite,
): WriteResult {
  const changes = new FileChanges(context);
  const path = changes.resolve(write.typedPath);
  const problem = findProblem(changes, path);
  const message = problem === null ? null : describeProblem(context, write.typedPath, problem);
  if (message !== null) {
    return { kind: 'refused', message, exitCode: context.shellKind === 'dash' ? 2 : 1 };
  }
  const parent = changes.find(parentDirectory(path));
  return parent?.kind === 'directory' && changes.canChange(path)
    ? writeInto(changes, path, context, write)
    : { kind: 'unsupported' };
}

function writeInto(
  changes: FileChanges,
  path: string,
  context: ShellCommandContext,
  write: RedirectedWrite,
): WriteResult {
  const existing = changes.find(path);
  if (existing === null) {
    changes.write(path, newFile(context, write.text));
    return { kind: 'written', events: changes.events };
  }
  if (existing.kind !== 'file' || existing.content === null) {
    return { kind: 'unsupported' };
  }
  if (write.isAppend && write.text === '') {
    return { kind: 'written', events: [] };
  }
  const content = write.isAppend ? existing.content + write.text : write.text;
  changes.write(path, {
    ...existing,
    content,
    sizeBytes: new TextEncoder().encode(content).length,
    modifiedAtMs: context.nowMs,
  });
  return { kind: 'written', events: changes.events };
}

type OpenProblem =
  'Not a directory' | 'No such file or directory' | 'Is a directory' | 'Permission denied';

/** Null when the words of this shell were not recorded. */
function describeProblem(
  context: ShellCommandContext,
  typedPath: string,
  problem: OpenProblem,
): string | null {
  const isLine = context.runsShellLine;
  if (context.shellKind === 'bash') {
    return `bash: ${isLine ? 'line 1: ' : ''}${typedPath}: ${problem}`;
  }
  if (!isLine || problem === 'Not a directory') {
    return null;
  }
  const isMissingFolder = problem === 'No such file or directory';
  return context.shellKind === 'ash'
    ? `sh: line 0: can't create ${typedPath}: ${isMissingFolder ? 'nonexistent directory' : problem}`
    : `sh: 1: cannot create ${typedPath}: ${isMissingFolder ? 'Directory nonexistent' : problem}`;
}

/** Why no file can be opened there. Null when it can, or when the simulator cannot tell. */
function findProblem(changes: FileChanges, path: string): OpenProblem | null {
  let firstMissing = path;
  while (changes.find(parentDirectory(firstMissing)) === null) {
    firstMissing = parentDirectory(firstMissing);
  }
  if (changes.find(parentDirectory(firstMissing))?.kind === 'file') {
    return 'Not a directory';
  }
  if (firstMissing === path && isDenied(changes, path)) {
    return 'Permission denied';
  }
  if (!changes.canChange(firstMissing)) {
    return null;
  }
  if (firstMissing !== path) {
    return 'No such file or directory';
  }
  return changes.find(path)?.kind === 'directory' ? 'Is a directory' : null;
}

function isDenied(changes: FileChanges, path: string): boolean {
  const existing = changes.find(path);
  if (existing === null) {
    return changes.isForbidden(path);
  }
  return existing.kind !== 'directory' && changes.isReadOnly(path);
}
