import type { ShellCommand } from '../../types/command';
import { planShellResult, ShellOutput } from '../shell-output';
import { grepCommand } from '../text-filters/grep';
import { headCommand } from '../text-filters/head';
import { sortCommand } from '../text-filters/sort';
import { tailCommand } from '../text-filters/tail';
import { uniqCommand } from '../text-filters/uniq';
import { wcCommand } from '../text-filters/wc';
import { xargsCommand } from '../text-filters/xargs';
import { catCommand } from './cat';
import { cdCommand } from './cd';
import { clearCommand } from './clear';
import { cpCommand } from './cp';
import { curlCommand } from './curl';
import { dateCommand } from './date';
import { echoCommand } from './echo';
import { envCommand, printenvCommand } from './env';
import { exitCommand } from './exit';
import { exportCommand } from './export';
import { helpCommand } from './help';
import { historyCommand } from './history';
import { hostnameCommand } from './hostname';
import { lsCommand } from './ls';
import { mkdirCommand } from './mkdir';
import { mvCommand } from './mv';
import { EDITOR_COMMANDS } from './open-editor';
import { printfCommand } from './printf';
import { pwdCommand } from './pwd';
import { rmCommand } from './rm';
import { touchCommand } from './touch';
import { unameCommand } from './uname';
import { whoamiCommand } from './whoami';

/** "true" and "false" print nothing and only set the exit code. */
function exitWith(name: string, exitCode: number): ShellCommand {
  return {
    name,
    plan: (_words, context) =>
      planShellResult(context.machine, { output: new ShellOutput(), exitCode, title: name }),
  };
}

/** The commands of the student's own computer that the simulator runs. */
export const HOST_COMMANDS: readonly ShellCommand[] = [
  catCommand,
  cdCommand,
  clearCommand,
  cpCommand,
  curlCommand,
  dateCommand,
  echoCommand,
  envCommand,
  exitCommand,
  exportCommand,
  helpCommand,
  historyCommand,
  hostnameCommand,
  lsCommand,
  mkdirCommand,
  mvCommand,
  printenvCommand,
  printfCommand,
  pwdCommand,
  rmCommand,
  touchCommand,
  unameCommand,
  whoamiCommand,
  grepCommand,
  headCommand,
  sortCommand,
  tailCommand,
  uniqCommand,
  wcCommand,
  xargsCommand,
  ...EDITOR_COMMANDS,
  exitWith('true', 0),
  exitWith('false', 1),
];

/**
 * Programs and shell builtins the simulated Ubuntu has, which the simulator does not
 * run yet. They say so, instead of claiming the command does not exist.
 */
export const HOST_UNSIMULATED = new Set([
  'alias',
  'apt',
  'apt-get',
  'awk',
  'basename',
  'bash',
  'chmod',
  'chown',
  'cut',
  'df',
  'diff',
  'dirname',
  'du',
  'exec',
  'find',
  'free',
  'gzip',
  'id',
  'kill',
  'less',
  'ln',
  'man',
  'more',
  'ps',
  'read',
  'readlink',
  'sed',
  'seq',
  'set',
  'sh',
  'sleep',
  'source',
  'stat',
  'sudo',
  'tar',
  'tee',
  'test',
  'top',
  'tr',
  'type',
  'unset',
  'which',
  'yes',
]);
