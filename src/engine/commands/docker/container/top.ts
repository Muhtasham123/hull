import { needEngineData } from '../../../data/engine-data';
import type { CommandDefinition } from '../../../types/command';

/** "docker top". The plan is in plan-top.ts, loaded when it is typed. */

export const topCommand: CommandDefinition = {
  path: ['docker', 'container', 'top'],
  aliases: [['docker', 'top']],
  completes: 'containers',
  summary: 'Display the running processes of a container',
  usage: 'docker container top CONTAINER [ps OPTIONS]',
  options: [],
  minArguments: 1,
  maxArguments: null,
  // Everything after the container is for "ps", such as "docker top web -o pid".
  stopsAtFirstArgument: true,
  plan: (parsed, context) => needEngineData('other-commands').top(parsed, context),
};
