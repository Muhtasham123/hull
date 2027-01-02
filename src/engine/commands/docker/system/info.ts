import { needEngineData } from '../../../data/engine-data';
import type { CommandDefinition } from '../../../types/command';

/** "docker info". The plan is in plan-info.ts, loaded when it is typed. */

export const infoCommand: CommandDefinition = {
  path: ['docker', 'system', 'info'],
  aliases: [['docker', 'info']],
  summary: 'Display system-wide information',
  usage: 'docker system info [OPTIONS]',
  options: [],
  minArguments: 0,
  maxArguments: 0,
  plan: (parsed, context) => needEngineData('other-commands').info(parsed, context),
};
