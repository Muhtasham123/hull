import type { ConvertedStage, FileStep } from './stage-step';
import { listSources } from './stages';
import type { Stage } from './stages';

/** "[2/5]", with the name of the stage when there is more than one thing to build from. */
export function labelOf(
  stages: readonly Stage[],
  stage: Stage,
  number: number,
  count: number,
): string {
  const copiesFromImage = stages.some((candidate) =>
    listSources(stages, candidate)
      .slice(1)
      .some(({ kind }) => kind === 'image'),
  );
  const isNamed = stages.length > 1 || copiesFromImage;
  const total = String(count);
  const padded = String(number).padStart(total.length);
  return `[${isNamed ? `${stage.label} ` : ''}${padded}/${total}]`;
}

/** The steps of a stage that have a line of their own, with the name in that line. */
export function listFileSteps(
  stages: readonly Stage[],
  { stage, steps, stepCount }: ConvertedStage,
): { step: FileStep; name: string }[] {
  const first = stage.base.kind === 'image' ? 2 : 1;
  const fileSteps = steps.filter((step) => step.kind !== 'setting');
  return fileSteps.map((step, index) => ({
    step,
    name: `${labelOf(stages, stage, first + index, stepCount)} ${step.name}`,
  }));
}
