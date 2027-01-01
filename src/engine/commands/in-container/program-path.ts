import { containerFileView, lookUp } from '../../files/file-view';
import type { FileView } from '../../files/file-view';
import { parentDirectory, resolvePath } from '../../files/paths';
import type { Container } from '../../types/machine';
import type { ContainerShell } from './shell-environment';

/*
 * A program given with its path, such as "/bin/ls" or "./start.sh". Linux does not search for
 * it, so the path must lead to a file that may be run. What Docker and each shell say when it
 * does not is recorded in docs/real-output/22-memory-settings-and-paths.md.
 */

export type PathProblem = 'is-directory' | 'may-not-run' | 'no-such-file';

const CANNOT_RUN_EXIT_CODE = 126;
const NOT_FOUND_EXIT_CODE = 127;

/**
 * Null when the path leads to a program. "unknown" when the simulator cannot tell, and
 * "goes-through-file" for "/etc/passwd/x", which Docker and the shells each treat their own way.
 */
export function findPathProblem(
  typedPath: string,
  container: Container,
  workingDir: string,
): PathProblem | 'unknown' | 'goes-through-file' | null {
  if (!typedPath.includes('/')) {
    return null;
  }
  const view = containerFileView(container);
  const path = resolvePath(typedPath, workingDir === '' ? '/' : workingDir, '/root');
  const found = lookUp(view, path);
  if (found.kind === 'missing') {
    return goesThroughFile(view, path) ? 'goes-through-file' : 'no-such-file';
  }
  if (found.kind === 'unknown') {
    return 'unknown';
  }
  const { entry } = found;
  if (entry.kind === 'directory') {
    return 'is-directory';
  }
  return entry.kind === 'file' && !entry.mode.includes('x') ? 'may-not-run' : null;
}

/** "/etc/passwd/x": a file is used as if it were a folder. */
function goesThroughFile(view: FileView, path: string): boolean {
  let parent = parentDirectory(path);
  while (parent !== '/') {
    const found = lookUp(view, parent);
    if (found.kind === 'found') {
      return found.entry.kind === 'file';
    }
    parent = parentDirectory(parent);
  }
  return false;
}

export function exitCodeOfProblem(problem: PathProblem): number {
  return problem === 'no-such-file' ? NOT_FOUND_EXIT_CODE : CANNOT_RUN_EXIT_CODE;
}

/** The end of Docker's message, after "unable to start container process: ". */
export function describePathProblem(typedPath: string, problem: PathProblem): string {
  const start = `exec: "${typedPath}": `;
  switch (problem) {
    case 'is-directory':
      return `${start}is a directory: permission denied`;
    case 'may-not-run':
      return `${start}permission denied`;
    case 'no-such-file':
      return `${start}stat ${typedPath}: no such file or directory`;
  }
}

/** What the shell of "sh -c" says. Null for a typed shell, which was not recorded. */
export function shellPathMessage(
  shell: Pick<ContainerShell, 'kind' | 'runsLine'>,
  typedPath: string,
  problem: PathProblem,
): string | null {
  if (!shell.runsLine) {
    return null;
  }
  if (shell.kind === 'bash') {
    const reasons = {
      'is-directory': 'Is a directory',
      'may-not-run': 'Permission denied',
      'no-such-file': 'No such file or directory',
    };
    return `bash: line 1: ${typedPath}: ${reasons[problem]}`;
  }
  const line = shell.kind === 'ash' ? 'line 0' : '1';
  const reason = problem === 'no-such-file' ? 'not found' : 'Permission denied';
  return `sh: ${line}: ${typedPath}: ${reason}`;
}
