import type { CommandDefinition } from '../../../types/command';
import { noSuchContainer, planEachContainer } from './each-container';

export const waitCommand: CommandDefinition = {
  path: ['docker', 'container', 'wait'],
  completes: 'containers',
  aliases: [['docker', 'wait']],
  summary: 'Block until one or more containers stop, then print their exit codes',
  usage: 'docker container wait CONTAINER [CONTAINER...]',
  options: [],
  minArguments: 1,
  maxArguments: null,
  plan: (parsed, context) =>
    planEachContainer(
      parsed.arguments,
      context,
      (_builder, container) => {
        if (container.status !== 'exited') {
          // Waiting for a container that is still running needs the clock of planElapsedTime.
          return {
            kind: 'unsupported',
            what: `${context.commandPath} on a container that has not stopped`,
          };
        }
        return { kind: 'done', printed: String(container.exitCode ?? 0) };
      },
      { describeMissing: noSuchContainer },
    ),
};
