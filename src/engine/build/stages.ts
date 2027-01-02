import type { ImageReference } from '../commands/docker/image-reference';
import { readImageReference } from '../commands/docker/image-reference';
import type { Instruction } from '../dockerfile/instruction';
import { fillVariables } from '../dockerfile/variables';
import { BuildProblem } from './build-problem';
import type { Warnings } from './warnings';

/*
 * The stages of a Dockerfile: each FROM starts one. Only the stages that the result needs are
 * built. Texts from docs/real-output/24-dockerfile-errors.md.
 */

export type StageBase =
  | { kind: 'scratch' }
  | { kind: 'stage'; index: number }
  | { kind: 'image'; text: string; reference: ImageReference };

export type FromInstruction = Extract<Instruction, { kind: 'from' }>;

export interface Stage {
  index: number;
  /** In small letters, or "stage-1" for a stage without a name. */
  label: string;
  from: FromInstruction;
  base: StageBase;
  instructions: Instruction[];
}

export interface StageList {
  stages: Stage[];
  /** The "ARG" lines before the first FROM, with their values. */
  globalArgs: Readonly<Record<string, string>>;
}

export function readStages(
  instructions: readonly Instruction[],
  buildArgs: Readonly<Record<string, string>>,
  warnings: Warnings,
): StageList {
  const globalArgs: Record<string, string> = {};
  const stages: Stage[] = [];
  for (const instruction of instructions) {
    const stage = stages.at(-1);
    if (instruction.kind === 'from') {
      const base = readBase(instruction, stages, globalArgs, warnings);
      const label = instruction.stageName?.toLowerCase() ?? `stage-${String(stages.length)}`;
      warnings.checkStageName(instruction, stages);
      stages.push({ index: stages.length, label, from: instruction, base, instructions: [] });
    } else if (stage !== undefined) {
      stage.instructions.push(instruction);
    } else if (instruction.kind === 'arg') {
      addGlobalArgs(instruction.pairs, buildArgs, globalArgs);
    }
  }
  return { stages, globalArgs };
}

/** "ARG" above the first FROM. An ARG without any value stays unknown. */
function addGlobalArgs(
  pairs: readonly { name: string; value: string | null }[],
  buildArgs: Readonly<Record<string, string>>,
  globalArgs: Record<string, string>,
): void {
  for (const { name, value } of pairs) {
    const filled = value === null ? null : fillFrom(value, globalArgs).text;
    const given = buildArgs[name] ?? filled;
    if (given !== null) {
      globalArgs[name] = given;
    }
  }
}

function fillFrom(text: string, args: Readonly<Record<string, string>>) {
  const filled = fillVariables(text, (name) => args[name]);
  if (filled.kind !== 'filled') {
    throw filled.kind === 'wrong'
      ? new BuildProblem('wrong', filled.message)
      : new BuildProblem('unsupported', filled.what);
  }
  return filled;
}

function readBase(
  from: FromInstruction,
  earlier: readonly Stage[],
  globalArgs: Readonly<Record<string, string>>,
  warnings: Warnings,
): StageBase {
  const { text, undefinedNames } = fillFrom(from.image, globalArgs);
  const reading = readImageReference(text);
  const isWrong = text === '' || reading.kind === 'invalid';
  warnings.checkFrom(from, undefinedNames, isWrong);
  if (text === 'scratch') {
    return { kind: 'scratch' };
  }
  const stage = findStage(earlier, text);
  if (stage !== null) {
    return { kind: 'stage', index: stage.index };
  }
  if (text === '') {
    throw new BuildProblem('wrong', `base name (${from.image}) should not be blank`, from);
  }
  return readImageBase(text, from);
}

function readImageBase(text: string, range: Instruction): StageBase {
  const reading = readImageReference(text);
  switch (reading.kind) {
    case 'name':
      return { kind: 'image', text, reference: reading.reference };
    case 'invalid': {
      // Docker names the official "library" here, unlike "docker run" does.
      const reason = reading.message.replace(/name \(([^/)]+)\)/, 'name (library/$1)');
      throw new BuildProblem('wrong', `failed to parse stage name "${text}": ${reason}`, range);
    }
    default:
      throw new BuildProblem('unsupported', `FROM ${text}`);
  }
}

/** A stage by its name, whatever its capital letters. The last one with a name wins. */
export function findStage(stages: readonly Stage[], name: string): Stage | null {
  return (
    stages.findLast((stage) => stage.from.stageName?.toLowerCase() === name.toLowerCase()) ?? null
  );
}

/** The stage that "--target" names, or the last one. */
export function findTarget(stages: readonly Stage[], target: string | null): Stage {
  const found =
    target === null || target === '' ? stages.at(-1) : findStageOrNumber(stages, target);
  if (found === undefined || found === null) {
    throw new BuildProblem('wrong', `target stage "${target ?? ''}" could not be found`);
  }
  return found;
}

function findStageOrNumber(stages: readonly Stage[], text: string): Stage | null {
  return findStage(stages, text) ?? (/^\d+$/.test(text) ? (stages[Number(text)] ?? null) : null);
}

/** What "--from" of a COPY names: a stage above it, or else an image. */
export function findCopySource(stages: readonly Stage[], current: Stage, from: string): StageBase {
  const earlier = stages.slice(0, current.index);
  const stage = findStageOrNumber(earlier, from);
  return stage === null ? readImageBase(from, current.from) : { kind: 'stage', index: stage.index };
}

/** The target with every stage it needs, in the order of the file. */
export function listNeededStages(stages: readonly Stage[], target: Stage): Stage[] {
  const needed = new Set<number>();
  const waiting = [target];
  for (let stage = waiting.pop(); stage !== undefined; stage = waiting.pop()) {
    if (needed.has(stage.index)) {
      continue;
    }
    needed.add(stage.index);
    for (const source of listSources(stages, stage)) {
      const next = source.kind === 'stage' ? stages[source.index] : undefined;
      if (next !== undefined) {
        waiting.push(next);
      }
    }
  }
  return stages.filter(({ index }) => needed.has(index));
}

/** What a stage is made from: its base, and everything that its COPY lines name. */
export function listSources(stages: readonly Stage[], stage: Stage): StageBase[] {
  const copied = stage.instructions.flatMap((instruction) =>
    instruction.kind === 'copy' && instruction.from !== null
      ? [findCopySource(stages, stage, instruction.from)]
      : [],
  );
  return [stage.base, ...copied];
}
