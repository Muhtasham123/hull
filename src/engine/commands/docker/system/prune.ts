import { createLine, PlanBuilder } from '../../../plan/plan-builder';
import type { CommandContext, CommandDefinition, ParsedCommand } from '../../../types/command';
import type { CommandPlan } from '../../../types/plan';
import { planUnsupported } from '../errors';
import type { PruneOutcome } from './prune-steps';
import { addContainerRemoval, addImageRemoval, totalLine, unusedNetworkNames } from './prune-steps';

/*
 * "docker container prune", "docker image prune" and "docker system prune". Texts from
 * docs/real-output/12-disk-usage.md, 01, 03, 04, 07 and 08.
 *
 * Without -f, Docker asks "Are you sure you want to continue? [y/N]" and waits for an
 * answer. The simulated shell cannot answer a question, so that is not simulated.
 */

const FORCE_OPTION = {
  name: 'force',
  shortName: 'f',
  kind: 'flag',
  description: 'Do not prompt for confirmation',
} as const;

export const containerPruneCommand: CommandDefinition = {
  path: ['docker', 'container', 'prune'],
  summary: 'Remove all stopped containers',
  usage: 'docker container prune [OPTIONS]',
  options: [FORCE_OPTION],
  minArguments: 0,
  maxArguments: 0,
  plan: (parsed, context) =>
    planPrune(parsed, context, ['/containers/prune'], (builder) => [addContainerRemoval(builder)]),
};

export const imagePruneCommand: CommandDefinition = {
  path: ['docker', 'image', 'prune'],
  summary: 'Remove unused images',
  usage: 'docker image prune [OPTIONS]',
  options: [
    {
      name: 'all',
      shortName: 'a',
      kind: 'flag',
      description: 'Remove all unused images, not just dangling ones',
    },
    FORCE_OPTION,
  ],
  minArguments: 0,
  maxArguments: 0,
  plan: (parsed, context) =>
    planPrune(parsed, context, ['/images/prune'], (builder) => [
      addImageRemoval(builder, parsed.options['all'] === true),
    ]),
};

export const systemPruneCommand: CommandDefinition = {
  path: ['docker', 'system', 'prune'],
  summary: 'Remove unused data',
  usage: 'docker system prune [OPTIONS]',
  options: [
    {
      name: 'all',
      shortName: 'a',
      kind: 'flag',
      description: 'Remove all unused images not just dangling ones',
    },
    FORCE_OPTION,
    { name: 'volumes', kind: 'flag', description: 'Prune anonymous volumes' },
  ],
  minArguments: 0,
  maxArguments: 0,
  plan: planSystemPrune,
};

type Removals = (builder: PlanBuilder) => PruneOutcome[];

function planPrune(
  parsed: ParsedCommand,
  context: CommandContext,
  apiPaths: readonly string[],
  removals: Removals,
): CommandPlan {
  if (parsed.options['force'] !== true) {
    return planUnsupported(
      context.machine,
      `${context.commandPath} without -f: it asks a question the shell cannot answer`,
    );
  }
  const builder = new PlanBuilder(context.machine);
  let bytes = 0;
  // Containers go first, so "docker system prune -a" also removes the images they used.
  for (const outcome of removals(builder)) {
    if (outcome.kind === 'unsupported') {
      return planUnsupported(context.machine, outcome.what);
    }
    bytes += outcome.bytes;
  }
  builder.addStep({
    title: 'Count the space',
    narration: 'Docker adds up the disk space the removed containers and images took.',
    events: apiPaths.map((path) => ({ type: 'trace.api-request' as const, method: 'POST', path })),
    output: [createLine(totalLine(bytes))],
  });
  return builder.succeed();
}

function planSystemPrune(parsed: ParsedCommand, context: CommandContext): CommandPlan {
  const { machine } = context;
  // Networks are made in a later phase, and build cache by builds.
  if (unusedNetworkNames(machine).length > 0) {
    return planUnsupported(machine, 'docker system prune with networks to remove');
  }
  if (Object.keys(machine.buildCache).length > 0) {
    return planUnsupported(machine, 'docker system prune with build cache to remove');
  }
  if (parsed.options['volumes'] === true && Object.keys(machine.volumes).length > 0) {
    return planUnsupported(machine, 'docker system prune --volumes with volumes');
  }
  return planPrune(
    parsed,
    context,
    ['/containers/prune', '/networks/prune', '/images/prune', '/build/prune'],
    (builder) => {
      const containers = addContainerRemoval(builder);
      if (containers.kind === 'unsupported') {
        return [containers];
      }
      return [containers, addImageRemoval(builder, parsed.options['all'] === true)];
    },
  );
}
