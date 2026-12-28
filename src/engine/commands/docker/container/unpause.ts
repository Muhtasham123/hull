import type { CommandDefinition } from '../../../types/command';
import { noSuchContainer, planEachContainer } from './each-container';

export const unpauseCommand: CommandDefinition = {
  path: ['docker', 'container', 'unpause'],
  completes: 'containers',
  aliases: [['docker', 'unpause']],
  summary: 'Unpause all processes within one or more containers',
  usage: 'docker container unpause CONTAINER [CONTAINER...]',
  options: [],
  minArguments: 1,
  maxArguments: null,
  plan: (parsed, context) =>
    planEachContainer(
      parsed.arguments,
      context,
      (builder, container, typed) => {
        if (container.status !== 'paused') {
          return {
            kind: 'failed',
            message: `Error response from daemon: Container ${container.id} is not paused`,
          };
        }
        builder.addStep({
          title: 'Thaw the processes',
          narration: 'The processes carry on from where they were frozen.',
          events: [{ type: 'container.unpaused', containerId: container.id }],
          durationMs: 200,
        });
        return { kind: 'done', printed: typed };
      },
      { describeMissing: noSuchContainer },
    ),
};
