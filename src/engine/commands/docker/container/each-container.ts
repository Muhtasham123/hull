import { createLine, PlanBuilder } from '../../../plan/plan-builder';
import { lookUpContainer } from '../../../state/selectors';
import type { CommandContext } from '../../../types/command';
import type { Container } from '../../../types/machine';
import type { CommandPlan } from '../../../types/plan';
import { planUnsupported } from '../errors';

/*
 * Commands such as "docker stop a b c" work on each container in turn. A failure
 * prints an error and goes on with the next one; the command then exits with 1.
 * Texts from docs/real-output/08-containers.md.
 */

export type ContainerOutcome =
  /** Done. "printed" is the line for stdout, such as the name, or null for none. */
  | { kind: 'done'; printed: string | null }
  /** The whole message for stderr, such as "Error response from daemon: ...". */
  | { kind: 'failed'; message: string }
  | { kind: 'unsupported'; what: string };

export interface EachContainerRules {
  /** The message when no container has the name, or null to skip it quietly ("rm -f"). */
  describeMissing: (typed: string) => string | null;
  /** A last line after any failure, such as "failed to start containers: nope". */
  describeFailures?: (failedNames: readonly string[]) => string;
}

export function planEachContainer(
  typedNames: readonly string[],
  context: CommandContext,
  act: (builder: PlanBuilder, container: Container, typed: string) => ContainerOutcome,
  rules: EachContainerRules,
): CommandPlan {
  const builder = new PlanBuilder(context.machine);
  const failedNames: string[] = [];
  for (const typed of typedNames) {
    const outcome = actOn(builder, typed, act, rules);
    if (outcome.kind === 'unsupported') {
      return planUnsupported(context.machine, outcome.what);
    }
    if (outcome.kind === 'failed') {
      failedNames.push(typed);
      addErrorLines(builder, outcome.message);
      continue;
    }
    if (outcome.printed !== null) {
      builder.addStep({ title: 'Done', output: [createLine(outcome.printed)] });
    }
  }
  if (failedNames.length === 0) {
    return builder.succeed();
  }
  const summary = rules.describeFailures?.(failedNames);
  if (summary !== undefined) {
    addErrorLines(builder, summary);
  }
  return { ...builder.succeed(), exitCode: 1 };
}

function actOn(
  builder: PlanBuilder,
  typed: string,
  act: (builder: PlanBuilder, container: Container, typed: string) => ContainerOutcome,
  rules: EachContainerRules,
): ContainerOutcome {
  const found = lookUpContainer(builder.machine, typed);
  if (found.kind === 'ambiguous') {
    return { kind: 'unsupported', what: `a container ID prefix that fits more than one: ${typed}` };
  }
  if (found.kind === 'missing') {
    const message = rules.describeMissing(typed);
    return message === null ? { kind: 'done', printed: null } : { kind: 'failed', message };
  }
  return act(builder, found.value, typed);
}

function addErrorLines(builder: PlanBuilder, message: string): void {
  builder.addStep({
    title: 'Error',
    output: message.split('\n').map((text) => createLine(text, 'error', 'stderr')),
  });
}

/** What commands that need the running process say during the wait before a restart. */
export function isRestartingMessage(container: Container): string {
  return `Error response from daemon: Container ${container.id} is restarting, wait until the container is running`;
}

/** The message most commands print for a name that no container has. */
export function noSuchContainer(typed: string): string {
  return `Error response from daemon: No such container: ${typed}`;
}
