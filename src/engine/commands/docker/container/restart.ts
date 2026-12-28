import type { CommandDefinition } from '../../../types/command';
import { addStopSteps } from './container-lifecycle';
import { noSuchContainer, planEachContainer } from './each-container';
import { startOne } from './start';

export const restartCommand: CommandDefinition = {
  path: ['docker', 'container', 'restart'],
  completes: 'containers',
  aliases: [['docker', 'restart']],
  summary: 'Restart one or more containers',
  usage: 'docker container restart [OPTIONS] CONTAINER [CONTAINER...]',
  options: [
    { name: 'time', shortName: 't', kind: 'number', description: 'Seconds to wait before killing' },
  ],
  minArguments: 1,
  maxArguments: null,
  plan: (parsed, context) =>
    planEachContainer(
      parsed.arguments,
      context,
      (builder, container, typed) => {
        addStopSteps(builder, container.id, context.nowMs + builder.elapsedMs, 'stop');
        const stopped = builder.machine.containers[container.id];
        if (stopped === undefined) {
          return { kind: 'done', printed: typed };
        }
        return startOne(builder, stopped, typed, context, false).result;
      },
      { describeMissing: noSuchContainer },
    ),
};
