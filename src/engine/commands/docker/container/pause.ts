import type { CommandDefinition } from '../../../types/command';
import { isRestartingMessage, noSuchContainer, planEachContainer } from './each-container';

export const pauseCommand: CommandDefinition = {
  path: ['docker', 'container', 'pause'],
  completes: 'containers',
  aliases: [['docker', 'pause']],
  summary: 'Pause all processes within one or more containers',
  usage: 'docker container pause CONTAINER [CONTAINER...]',
  options: [],
  minArguments: 1,
  maxArguments: null,
  plan: (parsed, context) =>
    planEachContainer(
      parsed.arguments,
      context,
      (builder, container, typed) => {
        if (container.status === 'paused') {
          return {
            kind: 'failed',
            message: `Error response from daemon: container ${container.id} is already paused`,
          };
        }
        if (container.status === 'restarting') {
          return { kind: 'failed', message: isRestartingMessage(container) };
        }
        if (container.status !== 'running') {
          return {
            kind: 'failed',
            message: `Error response from daemon: container ${container.id} is not running`,
          };
        }
        builder.addStep({
          title: 'Freeze the processes',
          narration:
            'The processes are frozen where they are. They keep their memory but get no CPU time.',
          events: [{ type: 'container.paused', containerId: container.id }],
          durationMs: 200,
        });
        return { kind: 'done', printed: typed };
      },
      { describeMissing: noSuchContainer },
    ),
};
