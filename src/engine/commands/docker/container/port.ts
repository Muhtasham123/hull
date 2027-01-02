import { needEngineData } from '../../../data/engine-data';
import type { CommandDefinition } from '../../../types/command';

/** "docker port". The plan is in plan-port.ts, loaded when it is typed. */

export const portCommand: CommandDefinition = {
  path: ['docker', 'container', 'port'],
  completes: 'containers',
  aliases: [['docker', 'port']],
  summary: 'List port mappings or a specific mapping for the container',
  usage: 'docker container port CONTAINER [PRIVATE_PORT[/PROTO]]',
  options: [],
  minArguments: 1,
  maxArguments: 2,
  plan: (parsed, context) => needEngineData('other-commands').port(parsed, context),
};
