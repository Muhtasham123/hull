import type { Instruction } from '../dockerfile/instruction';
import type { BuildOutlineLine, BuildOutlineStage } from '../types/events';
import type { Stage } from './stages';

/*
 * What a Dockerfile looks like to the machine view: its stages, and the instructions in each
 * one. The Build scene draws it, and follows the steps by the numbers of the lines.
 */

const KINDS_WITH_LAYER = new Set<Instruction['kind']>(['run', 'copy', 'add', 'workdir']);

/** The stages with their lines. The "ARG" lines above the first FROM belong to the first one. */
export function outlineOfStages(
  instructions: readonly Instruction[],
  stages: readonly Stage[],
  needed: readonly Stage[],
): BuildOutlineStage[] {
  const [first] = stages;
  const above = instructions.slice(0, first === undefined ? 0 : instructions.indexOf(first.from));
  return stages.map((stage) => ({
    name: stage.from.stageName,
    isNeeded: needed.includes(stage),
    lines: [
      ...(stage === first ? above : []).map(describeLine),
      describeLine(stage.from),
      ...stage.instructions.map(describeLine),
    ],
  }));
}

/** A file that Docker cannot read has no stages. Its lines are all there is to show. */
export function outlineOfText(text: string): BuildOutlineStage[] {
  const lines = text
    .split('\n')
    .map((line, index): BuildOutlineLine => ({
      line: index + 1,
      text: line.trim(),
      makes: 'nothing',
    }))
    .filter((line) => line.text !== '' && !line.text.startsWith('#'));
  return lines.length === 0 ? [] : [{ name: null, isNeeded: true, lines }];
}

function describeLine(instruction: Instruction): BuildOutlineLine {
  const { startLine, text, kind } = instruction;
  if (kind === 'from') {
    return { line: startLine, text, makes: 'base' };
  }
  return { line: startLine, text, makes: KINDS_WITH_LAYER.has(kind) ? 'layer' : 'nothing' };
}
