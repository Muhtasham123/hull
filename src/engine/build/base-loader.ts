import { fullName, shortName } from '../commands/docker/image-reference';
import type { ImageReference } from '../commands/docker/image-reference';
import type { Instruction, SourceRange } from '../dockerfile/instruction';
import type { Image, Machine } from '../types/machine';
import { findImageFor } from './base-image';
import { BuildFailure, NotSimulated } from './build-failure';
import { convertStage } from './convert-stage';
import type { ConvertedStage } from './stage-step';
import { createFromVertex, isBaseCached } from './from-vertex';
import { describeMissingBase } from './missing-base';
import type { SourceVertices } from './source-vertices';
import { configOfImage, SCRATCH_CONFIG } from './stage-config';
import type { StageConfig } from './stage-config';
import { listSources } from './stages';
import type { Stage, StageBase, StageList } from './stages';
import { labelOf } from './step-names';
import type { Vertex } from './vertex';
import type { Warnings } from './warnings';

/** The images that a build starts from: finds them, reads their settings and shows them. */
export class BaseLoader {
  private readonly stages: readonly Stage[];

  constructor(
    private readonly stageList: StageList,
    private readonly machine: Machine,
    private readonly nowMs: number,
  ) {
    this.stages = stageList.stages;
  }

  /** Every image that is needed, by name. Docker asks for one that does not exist, too. */
  addMetadata(needed: readonly Stage[], sources: SourceVertices, vertices: Vertex[]): void {
    const images = new Map<string, { base: StageBase & { kind: 'image' }; range: SourceRange }>();
    for (const stage of needed) {
      for (const base of listSources(this.stages, stage)) {
        if (base.kind === 'image' && !images.has(fullName(base.reference))) {
          images.set(fullName(base.reference), { base, range: this.rangeOf(stage, base) });
        }
      }
    }
    const entries = [...images.entries()].sort(([first], [second]) => (first < second ? -1 : 1));
    const missing = entries.find(([, { base }]) => this.isMissing(base.reference));
    // Docker shows the one that failed first.
    const sorted = missing === undefined ? entries : [...new Set([missing, ...entries])];
    for (const [name, { base }] of sorted) {
      const isMissing = this.isMissing(base.reference);
      vertices.push(sources.metadata(name, base.reference, isMissing));
    }
    if (missing !== undefined) {
      const [name, { base, range }] = missing;
      throw new BuildFailure(describeMissingBase(name, base), range);
    }
  }

  private isMissing(reference: ImageReference): boolean {
    const found = findImageFor(this.machine, reference);
    if (found.kind === 'not-simulated') {
      throw new NotSimulated(reference);
    }
    return found.kind === 'missing';
  }

  /** The line that names the image: the FROM, or a "COPY --from". */
  private rangeOf(stage: Stage, base: StageBase): SourceRange {
    if (base === stage.base) {
      return stage.from;
    }
    const isThis = (instruction: Instruction) =>
      instruction.kind === 'copy' &&
      instruction.from !== null &&
      base.kind === 'image' &&
      base.text === instruction.from;
    return stage.instructions.find(isThis) ?? stage.from;
  }

  /** The settings that a stage starts with. */
  private configBelow(base: StageBase, finished: ReadonlyMap<number, ConvertedStage>): StageConfig {
    switch (base.kind) {
      case 'scratch':
        return SCRATCH_CONFIG;
      case 'stage':
        return finished.get(base.index)?.config ?? SCRATCH_CONFIG;
      case 'image':
        return configOfImage(this.find(base.reference));
    }
  }

  convertStages(
    needed: readonly Stage[],
    buildArgs: Readonly<Record<string, string>>,
    warnings: Warnings,
  ): ConvertedStage[] {
    const finished = new Map<number, ConvertedStage>();
    for (const stage of needed) {
      const config = this.configBelow(stage.base, finished);
      const { globalArgs } = this.stageList;
      const options = { config, buildArgs, globalArgs, warnings };
      finished.set(stage.index, convertStage(stage, options));
    }
    return [...finished.values()];
  }

  find(reference: ImageReference): Image {
    const found = findImageFor(this.machine, reference);
    if (found.kind !== 'found') {
      throw new Error(`The base image ${shortName(reference)} was not checked first.`);
    }
    return found.image;
  }

  listFromVertices(converted: readonly ConvertedStage[]): Vertex[] {
    const images = new Map<string, Vertex>();
    for (const { stage, stepCount } of converted) {
      for (const base of listSources(this.stages, stage)) {
        if (base.kind !== 'image' || images.has(fullName(base.reference))) {
          continue;
        }
        const image = this.find(base.reference);
        const place = base === stage.base ? `${labelOf(this.stages, stage, 1, stepCount)} ` : '';
        const name = `${place}FROM ${fullName(base.reference)}@${image.id}`;
        const isOnlyCopied = base !== stage.base;
        const vertex = createFromVertex({
          name,
          reference: base.reference,
          image,
          machine: this.machine,
          nowMs: this.nowMs,
        });
        if (isOnlyCopied && isBaseCached(this.machine, image)) {
          vertex.state = 'cached';
        }
        images.set(fullName(base.reference), vertex);
      }
    }
    return [...images.values()];
  }
}
