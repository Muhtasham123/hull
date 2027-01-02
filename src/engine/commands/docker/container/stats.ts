import { needEngineData } from '../../../data/engine-data';
import type { CommandDefinition } from '../../../types/command';

/** "docker stats". The plan is in plan-stats.ts, loaded when it is typed. */

export const statsCommand: CommandDefinition = {
  path: ['docker', 'container', 'stats'],
  aliases: [['docker', 'stats']],
  completes: 'containers',
  summary: 'Display a live stream of container(s) resource usage statistics',
  usage: 'docker container stats [OPTIONS] [CONTAINER...]',
  options: [
    {
      name: 'all',
      shortName: 'a',
      kind: 'flag',
      description: 'Show all containers (default shows just running)',
    },
    { name: 'format', kind: 'text', description: 'Format output using a custom template' },
    {
      name: 'no-stream',
      kind: 'flag',
      description: 'Disable streaming stats and only pull the first result',
    },
  ],
  minArguments: 0,
  maxArguments: null,
  plan: (parsed, context) => needEngineData('live-screens').planStats(parsed, context),
};
