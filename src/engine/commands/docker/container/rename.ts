import { PlanBuilder } from '../../../plan/plan-builder';
import { listContainers, lookUpContainer } from '../../../state/selectors';
import type { CommandDefinition } from '../../../types/command';
import { planUnsupported } from '../errors';
import { nameConflictMessage } from './container-lifecycle';

const PREFIX = 'failed to rename container: Error response from daemon:';
/** Docker's rule for container names. Its message for a bad name was not recorded. */
const VALID_NAME = /^[a-zA-Z0-9][a-zA-Z0-9_.-]+$/;

export const renameCommand: CommandDefinition = {
  path: ['docker', 'container', 'rename'],
  completes: 'containers',
  aliases: [['docker', 'rename']],
  summary: 'Rename a container',
  usage: 'docker container rename CONTAINER NEW_NAME',
  options: [],
  minArguments: 2,
  maxArguments: 2,
  plan: (parsed, context) => {
    const [typed = '', newName = ''] = parsed.arguments;
    const builder = new PlanBuilder(context.machine);
    const found = lookUpContainer(context.machine, typed);
    if (found.kind === 'ambiguous') {
      return planUnsupported(
        context.machine,
        `a container ID prefix that fits more than one: ${typed}`,
      );
    }
    if (found.kind === 'missing') {
      return builder.fail(`${PREFIX} No such container: ${typed}`, 1);
    }
    const container = found.value;
    if (container.name === newName) {
      return builder.fail(
        `${PREFIX} Renaming a container with the same name as its current name`,
        1,
      );
    }
    const holder = listContainers(context.machine).find((candidate) => candidate.name === newName);
    if (holder !== undefined) {
      return builder.fail(
        `${PREFIX} Error when allocating new name: ${nameConflictMessage(newName, holder)}`,
        1,
      );
    }
    if (!VALID_NAME.test(newName)) {
      return planUnsupported(context.machine, `the container name ${newName}`);
    }
    builder.addStep({
      title: 'Rename',
      narration: `The container is now called ${newName}. Its ID stays the same.`,
      events: [{ type: 'container.renamed', containerId: container.id, name: newName }],
      durationMs: 200,
    });
    return builder.succeed();
  },
};
