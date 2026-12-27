import type { PlanBuilder } from '../../../plan/plan-builder';
import type { CommandContext, CommandDefinition } from '../../../types/command';
import type { Container } from '../../../types/machine';
import { isContainerUp } from '../../../state/selectors';
import { addStartSteps } from './container-lifecycle';
import type { ContainerOutcome } from './each-container';
import { noSuchContainer, planEachContainer } from './each-container';

/** The terminal of the simulated shell, until planLine passes its real width. */
const TERMINAL_COLUMNS = 80;

export const startCommand: CommandDefinition = {
  path: ['docker', 'container', 'start'],
  aliases: [['docker', 'start']],
  summary: 'Start one or more stopped containers',
  usage: 'docker container start [OPTIONS] CONTAINER [CONTAINER...]',
  options: [{ name: 'attach', shortName: 'a', kind: 'flag', description: 'Attach STDOUT/STDERR' }],
  minArguments: 1,
  maxArguments: null,
  plan: (parsed, context) => {
    const isAttached = parsed.options['attach'] === true;
    let exitCode = 0;
    const plan = planEachContainer(
      parsed.arguments,
      context,
      (builder, container, typed) => {
        const outcome = startOne(builder, container, typed, context, isAttached);
        exitCode = outcome.exitCode;
        return outcome.result;
      },
      {
        describeMissing: noSuchContainer,
        describeFailures: (names) => `failed to start containers: ${names.join(', ')}`,
      },
    );
    return isAttached && plan.exitCode === 0 ? { ...plan, exitCode } : plan;
  },
};

/** Starting a running container changes nothing, and still prints its name. */
export function startOne(
  builder: PlanBuilder,
  container: Container,
  typed: string,
  context: CommandContext,
  isAttached: boolean,
): { result: ContainerOutcome; exitCode: number } {
  if (isContainerUp(container)) {
    return { result: { kind: 'done', printed: isAttached ? null : typed }, exitCode: 0 };
  }
  const result = addStartSteps(builder, container.id, {
    nowMs: context.nowMs + builder.elapsedMs,
    isAttached,
    terminalColumns: TERMINAL_COLUMNS,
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
      };
  }
}
