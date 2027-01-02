import { needEngineData } from '../../../data/engine-data';
import type { CommandDefinition } from '../../../types/command';

/** "docker system df". The plan is in plan-df.ts, loaded when it is typed. */

export const systemDfCommand: CommandDefinition = {
  path: ['docker', 'system', 'df'],
  summary: 'Show docker disk usage',
  usage: 'docker system df [OPTIONS]',
  options: [
    {
      name: 'verbose',
      shortName: 'v',
      kind: 'flag',
      description: 'Show detailed information on space usage',
    },
  ],
  minArguments: 0,
  maxArguments: 0,
  plan: (parsed, context) => needEngineData('disk-commands').systemDf(parsed, context),
};
