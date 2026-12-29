import { isContainerUp } from '../../../state/selectors';
import type { CommandDefinition } from '../../../types/command';
import { addStopSteps } from './container-lifecycle';
import { noSuchContainer, planEachContainer } from './each-container';

export const rmCommand: CommandDefinition = {
  path: ['docker', 'container', 'rm'],
  completes: 'containers',
  aliases: [
    ['docker', 'container', 'remove'],
    ['docker', 'rm'],
  ],
  summary: 'Remove one or more containers',
  usage: 'docker container rm [OPTIONS] CONTAINER [CONTAINER...]',
  options: [
    { name: 'force', shortName: 'f', kind: 'flag', description: 'Force the removal' },
    { name: 'volumes', shortName: 'v', kind: 'flag', description: 'Remove anonymous volumes' },
  ],
  minArguments: 1,
  maxArguments: null,
  plan: (parsed, context) => {
    const isForced = parsed.options['force'] === true;
    return planEachContainer(
      parsed.arguments,
      context,
      (builder, container, typed) => {
        if (isContainerUp(container) && !isForced) {
          return {
            kind: 'failed',
            message: `Error response from daemon: cannot remove container "${typed}": container is ${container.status}: stop the container before removing or force remove`,
          };
        }
        addStopSteps(builder, container.id, context.nowMs + builder.elapsedMs, 'kill');
        if (builder.machine.containers[container.id] !== undefined) {
          builder.addStep({
            title: 'Remove the container',
            narration: 'The container and its writable layer are deleted. The image stays.',
            events: [{ type: 'container.removed', containerId: container.id }],
            durationMs: 200,
          });
        }
        return { kind: 'done', printed: typed };
      },
      { describeMissing: (typed) => (isForced ? null : noSuchContainer(typed)) },
    );
  },
};
