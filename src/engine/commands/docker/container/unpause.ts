import type { CommandDefinition } from '../../../types/command';
import type { MachineEvent } from '../../../types/events';
import type { Container } from '../../../types/machine';
import { noSuchContainer, planEachContainer } from './each-container';

/** The time of a pause does not count for an endless loop: it goes on from now. */
function thawEvents(container: Container, atMs: number): MachineEvent[] {
  const { id: containerId, nextRoundAtMs } = container;
  const thawed: MachineEvent = { type: 'container.unpaused', containerId };
  return nextRoundAtMs === null
    ? [thawed]
    : [
        thawed,
        {
          type: 'container.round-planned',
          containerId,
          atMs,
          nextRoundAtMs: Math.max(atMs, nextRoundAtMs),
        },
      ];
}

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
          events: thawEvents(container, context.nowMs + builder.elapsedMs),
          durationMs: 200,
        });
        return { kind: 'done', printed: typed };
      },
      { describeMissing: noSuchContainer },
    ),
};
