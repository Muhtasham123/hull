import type { CommandDefinition } from '../../../types/command';
import { addStopSteps } from './container-lifecycle';
import { noSuchContainer, planEachContainer } from './each-container';

export const stopCommand: CommandDefinition = {
  path: ['docker', 'container', 'stop'],
  completes: 'containers',
  aliases: [['docker', 'stop']],
  summary: 'Stop one or more running containers',
  usage: 'docker container stop [OPTIONS] CONTAINER [CONTAINER...]',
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
        return { kind: 'done', printed: typed };
      },
      { describeMissing: noSuchContainer },
    ),
};
