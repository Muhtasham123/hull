import { sumCacheBytes } from '../../../behaviours/build-cache';
import { formatAge } from '../../../format/age';
import { formatDecimalSize, TOTAL_SIZE_DIGITS } from '../../../format/size';
import { createLine, PlanBuilder } from '../../../plan/plan-builder';
import type { CommandContext, CommandDefinition, ParsedCommand } from '../../../types/command';
import type { CommandPlan } from '../../../types/plan';
import { askBeforePruning, BUILDER_PRUNE } from './prune-question';
import { cacheRow, planCacheRemoval } from './prune-steps';

/*
 * "docker builder prune", which is "docker buildx prune". Texts from
 * docs/real-output/26-built-images.md.
 */

const HEADER = 'ID\t\t\t\t\t\tRECLAIMABLE\tSIZE\t\tLAST ACCESSED';

export const builderPruneCommand: CommandDefinition = {
  path: BUILDER_PRUNE.split(' '),
  aliases: [['docker', 'builder', 'prune']],
  printsMainPath: true,
  summary: 'Remove build cache',
  usage: BUILDER_PRUNE,
  options: [
    { name: 'all', shortName: 'a', kind: 'flag', description: 'Also what an image still uses' },
    { name: 'force', shortName: 'f', kind: 'flag', description: 'Do not prompt for confirmation' },
  ],
  minArguments: 0,
  maxArguments: 0,
  plan: planBuilderPrune,
};

function planBuilderPrune(parsed: ParsedCommand, context: CommandContext): CommandPlan {
  const { machine, nowMs } = context;
  const { entries, events, narration } = planCacheRemoval(machine, parsed.options['all'] === true);
  const rows = entries.map((entry, index) =>
    cacheRow(entry, formatAge(entry.lastUsedAtMs, nowMs), index === 0),
  );
  const total = `Total:\t${formatDecimalSize(sumCacheBytes(entries), TOTAL_SIZE_DIGITS)}`;
  const builder = new PlanBuilder(machine);
  builder.addStep({
    title: 'Remove the build cache',
    narration: entries.length === 0 ? 'There is no build cache that can be removed.' : narration,
    events,
    output: [...(entries.length === 0 ? [] : [HEADER, ...rows]), total].map((line) =>
      createLine(line),
    ),
  });
  const pruning = builder.succeed();
  return parsed.options['force'] === true ? pruning : askBeforePruning(parsed, context, pruning);
}
