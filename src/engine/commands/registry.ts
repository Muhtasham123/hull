import type { CommandDefinition } from '../types/command';
import { createCommand, runCommand } from './docker/container/run';
import { psCommand } from './docker/container/ps';
import { startCommand } from './docker/container/start';
import { stopCommand } from './docker/container/stop';
import { restartCommand } from './docker/container/restart';
import { killCommand } from './docker/container/kill';
import { rmCommand } from './docker/container/rm';
import { renameCommand } from './docker/container/rename';
import { pauseCommand } from './docker/container/pause';
import { unpauseCommand } from './docker/container/unpause';
import { waitCommand } from './docker/container/wait';
import { logsCommand } from './docker/container/logs';
import { execCommand } from './docker/container/exec';
import { containerInspectCommand } from './docker/container/inspect';
import { portCommand } from './docker/container/port';
import { diffCommand } from './docker/container/diff';
import { cpCommand } from './docker/container/cp';
import { updateCommand } from './docker/container/update';
import { topCommand } from './docker/container/top';
import { statsCommand } from './docker/container/stats';

import { pullCommand } from './docker/image/pull';
import { buildCommand } from './docker/image/build';
import { commitCommand } from './docker/image/commit';
import { loadCommand, saveCommand } from './docker/image/save-load';
import { builderPruneCommand } from './docker/system/builder-prune';
import { imagesCommand } from './docker/image/images';
import { tagCommand } from './docker/image/tag';
import { rmiCommand } from './docker/image/rmi';
import { historyCommand } from './docker/image/history';
import { systemDfCommand } from './docker/system/df';
import { infoCommand } from './docker/system/info';
import { versionCommand } from './docker/system/version';
import {
  containerPruneCommand,
  imagePruneCommand,
  systemPruneCommand,
} from './docker/system/prune';
import { imageInspectCommand } from './docker/image/inspect';
import { inspectCommand } from './docker/inspect';

/**
 * Every Docker command the simulator runs. A real Docker command that is missing here
 * says "not supported"; anything else gives Docker's "unknown command" error.
 */
export const DOCKER_COMMANDS: readonly CommandDefinition[] = [
  runCommand,
  createCommand,
  psCommand,
  startCommand,
  stopCommand,
  restartCommand,
  killCommand,
  rmCommand,
  renameCommand,
  pauseCommand,
  unpauseCommand,
  waitCommand,
  logsCommand,
  execCommand,
  containerInspectCommand,
  portCommand,
  diffCommand,
  cpCommand,
  updateCommand,
  topCommand,
  statsCommand,
  buildCommand,
  pullCommand,
  imagesCommand,
  tagCommand,
  rmiCommand,
  imageInspectCommand,
  historyCommand,
  imagePruneCommand,
  containerPruneCommand,
  systemPruneCommand,
  builderPruneCommand,
  commitCommand,
  saveCommand,
  loadCommand,
  systemDfCommand,
  versionCommand,
  infoCommand,
  inspectCommand,
];

export interface CommandEntry {
  definition: CommandDefinition;
  /** As the student typed it, such as "docker container list". */
  typedPath: string;
  /** The path Docker prints in messages for what was typed, such as "docker container ls". */
  commandPath: string;
}

/** Finds commands by the path the student typed, such as "docker container list". */
export function indexCommands(
  definitions: readonly CommandDefinition[],
): ReadonlyMap<string, CommandEntry> {
  const index = new Map<string, CommandEntry>();
  for (const definition of definitions) {
    for (const typedPath of [definition.path, ...(definition.aliases ?? [])]) {
      const key = typedPath.join(' ');
      if (index.has(key)) {
        throw new Error(`Two commands are registered as "${key}".`);
      }
      const isMain = definition.printsMainPath === true;
      const commandPath = isMain
        ? definition.path.join(' ')
        : printedPath(definition.path, typedPath);
      index.set(key, { definition, typedPath: key, commandPath });
    }
  }
  return index;
}

/**
 * Docker prints the main name for an alias in the same group ("docker container list"
 * prints as "docker container ls") but keeps a top-level shortcut such as "docker ps".
 */
function printedPath(mainPath: readonly string[], typedPath: readonly string[]): string {
  const isSameGroup = mainPath.slice(0, -1).join(' ') === typedPath.slice(0, -1).join(' ');
  return (isSameGroup ? mainPath : typedPath).join(' ');
}

/** Every path a command can be typed as, main path first. */
export function listTypedPaths(definition: CommandDefinition): string[] {
  return [definition.path, ...(definition.aliases ?? [])].map((path) => path.join(' '));
}
