import { runsStartScript } from '../../behaviours/main-words';
import { findBaseImage } from '../../catalogue/catalogue';
import type { ShellKind } from '../../types/command';
import type { Container } from '../../types/machine';
import type { PathProblem } from './program-path';
import type { ContainerShell } from './shell-environment';

/*
 * nginx, redis, postgres and Node.js start with a script of their own, which then turns into the
 * program. So a program that cannot run fails inside the script: the container did start, and
 * the script says why. Recorded in docs/real-output/22-memory-settings-and-paths.md.
 */

/** "exec "$@"", the last line of the script of Node.js. */
const NODE_SCRIPT_LINE = 11;

export interface StartScript {
  path: string;
  /** The line of the script that starts the program. */
  line: number;
  shellKind: ShellKind;
  /** The newer bash of Debian says twice that it cannot run a folder. */
  isNewBash?: boolean;
  /** It hands words that start with "-" to the server as its options. */
  takesOptions?: boolean;
  /** It hands everything that is not a program to this one. */
  handsWordsTo?: string;
}

export function startScriptOf(container: Container): StartScript | null {
  const image = findBaseImage(container);
  if (image === null || !runsStartScript(container)) {
    return null;
  }
  const isAlpine = image.tag.includes('alpine');
  switch (image.repository) {
    case 'nginx':
      return { path: '/docker-entrypoint.sh', line: 47, shellKind: isAlpine ? 'ash' : 'dash' };
    case 'redis':
      return {
        path: '/usr/local/bin/docker-entrypoint.sh',
        takesOptions: true,
        line: 188,
        shellKind: isAlpine ? 'ash' : 'bash',
        isNewBash: !isAlpine,
      };
    case 'postgres':
      return {
        path: '/usr/local/bin/docker-entrypoint.sh',
        takesOptions: true,
        line: 389,
        shellKind: 'bash',
        isNewBash: !isAlpine,
      };
    case 'node':
      return {
        path: '/usr/local/bin/docker-entrypoint.sh',
        line: NODE_SCRIPT_LINE,
        shellKind: isAlpine ? 'ash' : 'dash',
        handsWordsTo: 'node',
      };
    default:
      return null;
  }
}

/** The script as the shell its program comes from: it sets PWD, and bash and ash SHLVL. */
export function shellOfScript({ shellKind }: StartScript): ContainerShell {
  const levels = { bash: 0, ash: 1, dash: null };
  return {
    kind: shellKind,
    runsLine: true,
    isStartScript: true,
    level: levels[shellKind],
    unexported: {},
    previousDirectory: null,
  };
}

export function describeScriptFailure(
  { path, line, shellKind, isNewBash }: StartScript,
  program: string,
  problem: PathProblem | 'not-found',
): string[] {
  const place = String(line);
  if (shellKind === 'bash') {
    const start = `${path}: line ${place}:`;
    switch (problem) {
      case 'not-found':
        return [`${start} exec: ${program}: not found`];
      case 'no-such-file':
        return [`${start} ${program}: No such file or directory`];
      case 'may-not-run':
        return [`${start} ${program}: Permission denied`];
      case 'is-directory':
        return [
          `${start} ${program}: Is a directory`,
          ...(isNewBash === true
            ? [`${start} exec: ${program}: cannot execute: Is a directory`]
            : []),
        ];
    }
  }
  const isMissing = problem === 'not-found' || problem === 'no-such-file';
  const reason = isMissing ? 'not found' : 'Permission denied';
  return shellKind === 'ash'
    ? [`${path}: exec: line ${place}: ${program}: ${reason}`]
    : [`${path}: ${place}: exec: ${program}: ${reason}`];
}
