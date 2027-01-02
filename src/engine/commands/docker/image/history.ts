import { needEngineData } from '../../../data/engine-data';
import type { CommandDefinition } from '../../../types/command';

/** "docker history". The plan is in plan-history.ts, loaded when it is typed. */

export const historyCommand: CommandDefinition = {
  path: ['docker', 'image', 'history'],
  aliases: [['docker', 'history']],
  completes: 'images',
  summary: 'Show the history of an image',
  usage: 'docker image history [OPTIONS] IMAGE',
  options: [
    { name: 'format', kind: 'text', description: 'Format output using a custom template' },
    {
      name: 'human',
      shortName: 'H',
      kind: 'flag',
      description: 'Print sizes and dates in human readable format (default true)',
    },
    { name: 'no-trunc', kind: 'flag', description: "Don't truncate output" },
    { name: 'quiet', shortName: 'q', kind: 'flag', description: 'Only show image IDs' },
  ],
  minArguments: 1,
  maxArguments: 1,
  plan: (parsed, context) => needEngineData('history').planHistory(parsed, context),
};
