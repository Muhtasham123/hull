import { createBuildId } from '../format/id';
import { fullName } from '../commands/docker/image-reference';
import type { Machine } from '../types/machine';
import type { BaseLoader } from './base-loader';
import { BuildFailure } from './build-failure';
import { BuildProblem } from './build-problem';
import type { ConvertedStage, FileStep } from './stage-step';
import { selectSources } from './copy-files';
import type { CopySelection } from './copy-files';
import { createBaseState, isBaseCached } from './from-vertex';
import { createHistory } from './image-of-stage';
import { filesOfImage, viewOfStage } from './stage-files';
import { findCopySource } from './stages';
import type { Stage } from './stages';
import { listFileSteps } from './step-names';
import { addToStage } from './step-runner';
import type { StageState, StepRunner } from './step-runner';
import { createVertex } from './vertex';
import type { Vertex } from './vertex';

/** Does the steps of every stage in order, and adds a line to the build for each. */
export class StageRunner {
  private readonly states = new Map<number, StageState>();

  constructor(
    private readonly stages: readonly Stage[],
    private readonly bases: BaseLoader,
    private readonly runner: StepRunner,
    private readonly machine: Machine,
    private readonly nowMs: number,
    /** The lines of the build so far. New ones are added here. */
    private readonly vertices: Vertex[],
  ) {}

  /** The finished stage that becomes the image. */
  stateOf(stage: Stage): StageState {
    const state = this.states.get(stage.index);
    if (state === undefined) {
      throw new Error('The target of a build was not built.');
    }
    return state;
  }

  /** A file that is missing ends the build before any step has run. */
  checkSelections(
    converted: readonly ConvertedStage[],
    selections: ReadonlyMap<FileStep, CopySelection>,
    graphStart: number,
  ): void {
    for (const { step, name } of converted.flatMap((stage) => listFileSteps(this.stages, stage))) {
      const selection = selections.get(step);
      if (selection?.kind !== 'missing') {
        continue;
      }
      const started = this.vertices.slice(graphStart);
      for (const vertex of started.filter(({ name: shown }) => shown.includes('FROM '))) {
        vertex.state = 'canceled';
      }
      this.failCopy(step, name, selection.path, 0);
    }
  }

  private failCopy(step: FileStep, name: string, path: string, skippedSteps: number): never {
    const { seed, eventCount } = this.machine;
    const ref = ['mount', path].map((part) => createBuildId(seed, eventCount, part)).join('::');
    const message = `failed to compute cache key: failed to calculate checksum of ref ${ref}: "${path}": not found`;
    this.vertices.push(
      createVertex({
        name,
        state: 'error',
        error: message,
        durationMs: 0,
        title: step.name,
        narration: `${path} is not there, so the build stops.`,
      }),
    );
    throw new BuildFailure(message, step.instruction, skippedSteps);
  }

  runSteps(
    converted: readonly ConvertedStage[],
    selections: ReadonlyMap<FileStep, CopySelection>,
  ): void {
    let left = converted.flatMap((stage) => listFileSteps(this.stages, stage)).length;
    for (const stage of converted) {
      const state = this.createState(stage);
      this.states.set(stage.stage.index, state);
      const names = new Map(
        listFileSteps(this.stages, stage).map(({ step, name }) => [step, name]),
      );
      let isFirst = true;
      for (const step of stage.steps) {
        if (step.kind === 'setting') {
          state.done.push({ createdBy: step.createdBy, layer: null });
          continue;
        }
        left -= 1;
        const name = names.get(step) ?? step.name;
        const wasCached = this.runStep({ step, name, state, selections, left });
        if (isFirst && !wasCached) {
          this.markBaseAsCached(state);
        }
        isFirst = false;
      }
      if (isFirst) {
        this.markBaseAsCached(state);
      }
    }
  }

  /** Does a step unless another stage of this build did the same. True when nothing was done. */
  private runStep(work: {
    step: FileStep;
    name: string;
    state: StageState;
    selections: ReadonlyMap<FileStep, CopySelection>;
    left: number;
  }): boolean {
    const { step, name, state, left } = work;
    const selection = this.select(step, state, work.selections);
    if (selection?.kind === 'missing') {
      this.failCopy(step, name, selection.path, left);
    }
    if (selection?.kind === 'unknown') {
      const what = `${step.name} (the simulator does not know everything in ${selection.path})`;
      throw new BuildProblem('unsupported', what);
    }
    const made = this.runner.hasMade(step, state, selection);
    if (made !== null) {
      addToStage(state, made, state.isCachedSoFar);
      return true;
    }
    const { vertex, entry, error } = this.runner.run(step, name, state, selection);
    this.vertices.push(vertex);
    if (entry === null) {
      throw new BuildFailure(error ?? '', step.instruction, left);
    }
    const wasCached = vertex.state === 'cached';
    addToStage(state, entry, wasCached);
    return wasCached;
  }

  private select(
    step: FileStep,
    state: StageState,
    selections: ReadonlyMap<FileStep, CopySelection>,
  ): CopySelection | null {
    if (step.kind !== 'copy') {
      return null;
    }
    if (step.from === null) {
      return selections.get(step) ?? null;
    }
    const source = findCopySource(this.stages, state.converted.stage, step.from);
    if (source.kind === 'scratch') {
      throw new BuildProblem('unsupported', step.name);
    }
    const files =
      source.kind === 'stage'
        ? this.states.get(source.index)?.files
        : filesOfImage(this.bases.find(source.reference));
    return files === undefined ? null : selectSources(step, viewOfStage(files));
  }

  private createState(converted: ConvertedStage): StageState {
    const { base } = converted.stage;
    const below = base.kind === 'stage' ? this.states.get(base.index) : undefined;
    if (below !== undefined) {
      const { key, files, baseImage, isCachedSoFar } = below;
      const layersBelow = [...below.layersBelow, ...createHistory(below.done, this.nowMs)];
      return { converted, baseImage, key, files, layersBelow, isCachedSoFar, done: [] };
    }
    const image = base.kind === 'image' ? this.bases.find(base.reference) : null;
    return createBaseState(converted, image);
  }

  /** As recorded: the FROM line says CACHED only when the step after it is not. */
  private markBaseAsCached({ converted, baseImage }: StageState): void {
    const { base } = converted.stage;
    if (base.kind !== 'image' || baseImage === null || !isBaseCached(this.machine, baseImage)) {
      return;
    }
    const ending = `FROM ${fullName(base.reference)}@${baseImage.id}`;
    const vertex = this.vertices.find(({ name }) => name.endsWith(ending));
    if (vertex !== undefined) {
      vertex.state = 'cached';
    }
  }
}
