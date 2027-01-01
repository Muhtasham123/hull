import type { CommandDefinition } from '../../../types/command';
import { addStopSteps } from './container-lifecycle';
import type { ContainerOutcome } from './each-container';
import { noSuchContainer, planEachContainer } from './each-container';
import { startOne } from './start';

const DAEMON_ERROR = 'Error response from daemon: ';

/** "docker restart" puts its own words between the prefix and the reason. */
function explainFailure(message: string, typed: string): ContainerOutcome {
  const reason = message.slice(DAEMON_ERROR.length);
  return {
    kind: 'failed',
    message: `${DAEMON_ERROR}Cannot restart container ${typed}: ${reason}`,
  };
}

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
        const { result } = startOne(builder, stopped, typed, context, false);
        return result.kind === 'failed' ? explainFailure(result.message, typed) : result;
      },
      { describeMissing: noSuchContainer },
    ),
};
