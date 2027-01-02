import { needEngineData } from '../../../data/engine-data';
import type { CommandDefinition } from '../../../types/command';

/** "docker builder prune". The plan is in plan-builder-prune.ts, loaded when it is typed. */

export const builderPruneCommand: CommandDefinition = {
  path: ['docker', 'buildx', 'prune'],
  aliases: [['docker', 'builder', 'prune']],
  printsMainPath: true,
  summary: 'Remove build cache',
  usage: 'docker buildx prune',
  options: [
    { name: 'all', shortName: 'a', kind: 'flag', description: 'Also what an image still uses' },
    { name: 'force', shortName: 'f', kind: 'flag', description: 'Do not prompt for confirmation' },
  ],
  minArguments: 0,
  maxArguments: 0,
  plan: (parsed, context) => needEngineData('disk-commands').builderPrune(parsed, context),
};
