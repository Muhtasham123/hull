import { needEngineData } from '../../../data/engine-data';
import type { CommandDefinition } from '../../../types/command';

/** The prune commands. Their plans are in plan-prune.ts, loaded when one is typed. */

const FORCE_OPTION = {
  name: 'force',
  shortName: 'f',
  kind: 'flag',
  description: 'Do not prompt for confirmation',
} as const;

export const containerPruneCommand: CommandDefinition = {
  path: ['docker', 'container', 'prune'],
  summary: 'Remove all stopped containers',
  usage: 'docker container prune [OPTIONS]',
  options: [FORCE_OPTION],
  minArguments: 0,
  maxArguments: 0,
  plan: (parsed, context) => needEngineData('disk-commands').containerPrune(parsed, context),
};

export const imagePruneCommand: CommandDefinition = {
  path: ['docker', 'image', 'prune'],
  summary: 'Remove unused images',
  usage: 'docker image prune [OPTIONS]',
  options: [
    {
      name: 'all',
      shortName: 'a',
      kind: 'flag',
      description: 'Remove all unused images, not just dangling ones',
    },
    FORCE_OPTION,
  ],
  minArguments: 0,
  maxArguments: 0,
  plan: (parsed, context) => needEngineData('disk-commands').imagePrune(parsed, context),
};

export const systemPruneCommand: CommandDefinition = {
  path: ['docker', 'system', 'prune'],
  summary: 'Remove unused data',
  usage: 'docker system prune [OPTIONS]',
  options: [
    {
      name: 'all',
      shortName: 'a',
      kind: 'flag',
      description: 'Remove all unused images not just dangling ones',
    },
    FORCE_OPTION,
    { name: 'volumes', kind: 'flag', description: 'Prune anonymous volumes' },
  ],
  minArguments: 0,
  maxArguments: 0,
  plan: (parsed, context) => needEngineData('disk-commands').systemPrune(parsed, context),
};
