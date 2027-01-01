import { PlanBuilder } from '../../../plan/plan-builder';
import { listContainers, lookUpContainer } from '../../../state/selectors';
import type { CommandDefinition } from '../../../types/command';
import { planUnsupported } from '../errors';
import { describeBadName } from '../../../format/container-name';
import { nameConflictMessage } from './container-lifecycle';

const PREFIX = 'failed to rename container: Error response from daemon:';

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
    const nameProblem = describeBadName(newName);
    if (nameProblem !== null) {
      return builder.fail(`${PREFIX} Error when allocating new name: ${nameProblem}`, 1);
    }
    const holder = listContainers(context.machine).find((candidate) => candidate.name === newName);
    if (holder !== undefined) {
      return builder.fail(
        `${PREFIX} Error when allocating new name: ${nameConflictMessage(newName, holder)}`,
        1,
      );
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
