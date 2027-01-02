import { needEngineData } from '../../../data/engine-data';
import type { CommandDefinition } from '../../../types/command';

/** "docker commit". The plan is in src/engine/build/commit-image.ts, loaded when it is typed. */
export const commitCommand: CommandDefinition = {
  path: ['docker', 'container', 'commit'],
  aliases: [['docker', 'commit']],
  completes: 'containers',
  summary: "Create a new image from a container's changes",
  usage: 'docker container commit [OPTIONS] CONTAINER [REPOSITORY[:TAG]]',
  options: [
    { name: 'author', shortName: 'a', kind: 'text', description: 'Author' },
    { name: 'message', shortName: 'm', kind: 'text', description: 'Commit message' },
  ],
  minArguments: 1,
  maxArguments: 2,
  plan: (parsed, context) => needEngineData('build').commit(parsed, context),
};
