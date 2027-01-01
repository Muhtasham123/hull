import { PlanBuilder } from '../../../plan/plan-builder';
import type { CommandContext, CommandDefinition } from '../../../types/command';
import type { Container } from '../../../types/machine';
import type { Attachment } from '../../../types/plan';
import { isContainerUp, lookUpContainer } from '../../../state/selectors';
import { addStartSteps, foregroundOf } from './container-start';
import type { ContainerOutcome } from './each-container';
import { noSuchContainer, planEachContainer } from './each-container';

export const startCommand: CommandDefinition = {
  path: ['docker', 'container', 'start'],
  completes: 'containers',
  aliases: [['docker', 'start']],
  summary: 'Start one or more stopped containers',
  usage: 'docker container start [OPTIONS] CONTAINER [CONTAINER...]',
  options: [{ name: 'attach', shortName: 'a', kind: 'flag', description: 'Attach STDOUT/STDERR' }],
  minArguments: 1,
  maxArguments: null,
  plan: (parsed, context) => {
    const isAttached = parsed.options['attach'] === true;
    const restarting = isAttached ? findRestarting(parsed.arguments, context) : null;
    if (restarting !== null) {
      return new PlanBuilder(context.machine).fail(
        `unable to upgrade to tcp, received 409: Error response from daemon: container ${restarting.id} is restarting, wait until the container is running`,
        1,
      );
    }
    let exitCode = 0;
    let attachment: Attachment | null = null;
    const plan = planEachContainer(
      parsed.arguments,
      context,
      (builder, container, typed) => {
        const outcome = startOne(builder, container, typed, context, isAttached);
        exitCode = outcome.exitCode;
        attachment = outcome.attachment ?? null;
        return outcome.result;
      },
      {
        describeMissing: noSuchContainer,
        // With -a the client waits for one container, and prints only the daemon's message.
        ...(isAttached
          ? {}
          : { describeFailures: (names) => `failed to start containers: ${names.join(', ')}` }),
      },
    );
    return isAttached && plan.exitCode === 0
      ? { ...plan, exitCode: attachment === null ? exitCode : 0, attachment }
      : plan;
  },
};

/** "docker start -a" cannot show a container that is between two runs. */
function findRestarting(typedNames: readonly string[], context: CommandContext): Container | null {
  for (const typed of typedNames) {
    const found = lookUpContainer(context.machine, typed);
    if (found.kind === 'found' && found.value.status === 'restarting') {
      return found.value;
    }
  }
  return null;
}

interface StartOutcome {
  result: ContainerOutcome;
  exitCode: number;
  /** With -a, a container that goes on running keeps the terminal, as with "docker run". */
  attachment?: Attachment;
}

/** Starting a running container changes nothing, and still prints its name. */
export function startOne(
  builder: PlanBuilder,
  container: Container,
  typed: string,
  context: CommandContext,
  isAttached: boolean,
): StartOutcome {
  if (isContainerUp(container)) {
    return { result: { kind: 'done', printed: isAttached ? null : typed }, exitCode: 0 };
  }
  const result = addStartSteps(builder, container.id, {
    nowMs: context.nowMs + builder.elapsedMs,
    isAttached,
    terminalColumns: context.terminalColumns,
  });
  switch (result.kind) {
    case 'unsupported':
      return { result, exitCode: 1 };
    case 'failed':
      return {
        result: { kind: 'failed', message: `Error response from daemon: ${result.daemonMessage}` },
        exitCode: 1,
      };
    case 'started':
      return {
        result: { kind: 'done', printed: isAttached ? null : typed },
        exitCode: result.exitCode,
        ...(isAttached && !result.hasEnded
          ? { attachment: result.attachment ?? foregroundOf(container.id, null) }
          : {}),
      };
  }
}
