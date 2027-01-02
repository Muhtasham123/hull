import { needEngineData } from '../../../data/engine-data';
import type { CommandDefinition } from '../../../types/command';

/** "docker update". The plan is in plan-update.ts, loaded when it is typed. */

export const updateCommand: CommandDefinition = {
  path: ['docker', 'container', 'update'],
  aliases: [['docker', 'update']],
  completes: 'containers',
  summary: 'Update configuration of one or more containers',
  usage: 'docker container update [OPTIONS] CONTAINER [CONTAINER...]',
  options: [
    { name: 'memory', shortName: 'm', kind: 'size', description: 'Memory limit' },
    {
      name: 'memory-swap',
      kind: 'text',
      description: 'Swap limit equal to memory plus swap: -1 to enable unlimited swap',
    },
    { name: 'cpus', kind: 'decimal', description: 'Number of CPUs' },
    {
      name: 'restart',
      kind: 'text',
      description: 'Restart policy to apply when a container exits',
    },
  ],
  minArguments: 1,
  maxArguments: null,
  plan: (parsed, context) => needEngineData('other-commands').update(parsed, context),
};
