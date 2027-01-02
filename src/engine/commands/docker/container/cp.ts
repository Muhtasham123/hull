import { needEngineData } from '../../../data/engine-data';
import type { CommandDefinition } from '../../../types/command';

/** "docker cp". The plan is in plan-cp.ts, loaded when it is typed. */

export const cpCommand: CommandDefinition = {
  path: ['docker', 'container', 'cp'],
  aliases: [['docker', 'cp']],
  completes: 'containers',
  summary: 'Copy files/folders between a container and the local filesystem',
  usage:
    'docker container cp [OPTIONS] CONTAINER:SRC_PATH DEST_PATH|-\n\tdocker cp [OPTIONS] SRC_PATH|- CONTAINER:DEST_PATH',
  options: [
    {
      name: 'quiet',
      shortName: 'q',
      kind: 'flag',
      description:
        'Suppress progress output during copy. Progress output is automatically suppressed if no terminal is attached',
    },
  ],
  minArguments: 2,
  maxArguments: 2,
  plan: (parsed, context) => needEngineData('other-commands').cp(parsed, context),
};
