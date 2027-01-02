import { createLine, PlanBuilder } from '../../../plan/plan-builder';
import type { CommandContext, ParsedCommand } from '../../../types/command';
import type { CommandPlan } from '../../../types/plan';

/*
 * What the prune commands ask without -f. The warnings are copied from
 * docs/real-output/06-help-and-flags.md, the answers from 19-live-screens.md.
 */

export const BUILDER_PRUNE = 'docker buildx prune';
const QUESTION = 'Are you sure you want to continue? [y/N] ';

/** Only "y" and "Y" go on. "yes" does not. */
export function isYes(answer: string): boolean {
  return answer.trim().toLowerCase() === 'y';
}

/** Prints the warning and waits for the answer, or takes it from a pipe. */
export function askBeforePruning(
  parsed: ParsedCommand,
  context: CommandContext,
  pruning: CommandPlan,
): CommandPlan {
  const builder = new PlanBuilder(context.machine);
  const isAll = parsed.options['all'] === true;
  const hasVolumes = parsed.options['volumes'] === true;
  builder.addStep({
    title: 'Ask first',
    narration: 'Docker cannot bring back what it removes, so it asks before it starts.',
    output: [
      ...warningOf(context.commandPath, isAll, hasVolumes).map((text) => createLine(text)),
      { ...createLine(questionOf(context.commandPath, isAll)), hasNewline: false },
    ],
  });
  if (context.stdin === null) {
    const flags = [...(isAll ? ['--all'] : []), ...(hasVolumes ? ['--volumes'] : [])];
    const wordsWhenYes = [...context.commandPath.split(' '), '--force', ...flags];
    return builder.succeed({ kind: 'question', wordsWhenYes });
  }
  if (isYes(context.stdin.split('\n')[0] ?? '')) {
    for (const step of pruning.steps) {
      builder.addStep(step);
    }
  }
  return builder.succeed();
}

/** The program behind "docker build" asks on the line of its warning. */
function questionOf(commandPath: string, isAll: boolean): string {
  return commandPath === BUILDER_PRUNE
    ? `WARNING! This will remove all ${isAll ? '' : 'dangling '}build cache. ${QUESTION}`
    : QUESTION;
}

function warningOf(commandPath: string, isAll: boolean, hasVolumes: boolean): string[] {
  switch (commandPath) {
    case 'docker container prune':
      return ['WARNING! This will remove all stopped containers.'];
    case 'docker image prune':
      return [
        isAll
          ? 'WARNING! This will remove all images without at least one container associated to them.'
          : 'WARNING! This will remove all dangling images.',
      ];
    case BUILDER_PRUNE:
      return [];
    default:
      return systemWarning(isAll, hasVolumes);
  }
}

function systemWarning(isAll: boolean, hasVolumes: boolean): string[] {
  return [
    'WARNING! This will remove:',
    '  - all stopped containers',
    '  - all networks not used by at least one container',
    ...(hasVolumes ? ['  - all anonymous volumes not used by at least one container'] : []),
    isAll
      ? '  - all images without at least one container associated to them'
      : '  - all dangling images',
    isAll ? '  - all build cache' : '  - unused build cache',
    '',
  ];
}
