import { createLine, PlanBuilder } from '../../../plan/plan-builder';
import type { CommandContext, ParsedCommand } from '../../../types/command';
import type { CommandPlan } from '../../../types/plan';
import { planUnsupported } from '../errors';
import { askBeforePruning } from './prune-question';
import type { PruneOutcome } from './prune-steps';
import {
  addCacheRemoval,
  addContainerRemoval,
  addImageRemoval,
  totalLine,
  unusedNetworkNames,
} from './prune-steps';

/*
 * "docker container prune", "docker image prune" and "docker system prune". Texts from
 * docs/real-output/12-disk-usage.md, 01, 03, 04, 07 and 08.
 *
 * Without -f, Docker asks first. The questions are in 06-help-and-flags.md, and what each
 * answer does in 19-live-screens.md; plan/plan-answer.ts plans the answer.
 */

type Removals = (builder: PlanBuilder) => PruneOutcome[];

export function planContainerPrune(parsed: ParsedCommand, context: CommandContext): CommandPlan {
  return planPrune(parsed, context, ['/containers/prune'], (builder) => [
    addContainerRemoval(builder),
  ]);
}

export function planImagePrune(parsed: ParsedCommand, context: CommandContext): CommandPlan {
  return planPrune(parsed, context, ['/images/prune'], (builder) => [
    addImageRemoval(builder, parsed.options['all'] === true),
  ]);
}

function planPrune(
  parsed: ParsedCommand,
  context: CommandContext,
  apiPaths: readonly string[],
  removals: Removals,
): CommandPlan {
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
  const pruning = builder.succeed();
  return parsed.options['force'] === true ? pruning : askBeforePruning(parsed, context, pruning);
}

export function planSystemPrune(parsed: ParsedCommand, context: CommandContext): CommandPlan {
  const { machine } = context;
  // Networks are made in a later phase.
  if (unusedNetworkNames(machine).length > 0) {
    return planUnsupported(machine, 'docker system prune with networks to remove');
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
      const isAll = parsed.options['all'] === true;
      const images = addImageRemoval(builder, isAll);
      return [containers, images, addCacheRemoval(builder, isAll)];
    },
  );
}
