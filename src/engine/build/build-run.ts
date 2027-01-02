import type { ImageReference } from '../commands/docker/image-reference';
import type { Instruction, SourceRange } from '../dockerfile/instruction';
import { readDockerignore } from '../dockerfile/dockerignore';
import { parseDockerfile } from '../dockerfile/parse-dockerfile';
import { printExcerpt } from '../dockerfile/source-excerpt';
import { hostFileView } from '../files/file-view';
import { normalisePath } from '../files/paths';
import type { BuildOutlineStage } from '../types/events';
import type { Machine } from '../types/machine';
import { BaseLoader } from './base-loader';
import { readContext, readText, viewOfContext } from './build-context';
import type { BuildContext } from './build-context';
import { BuildFailure, NotSimulated, readFailure } from './build-failure';
import { BuildProblem } from './build-problem';
import type { BuildRequest } from './build-request';
import type { ConvertedStage, FileStep } from './stage-step';
import { selectSources } from './copy-files';
import type { CopySelection, CopyStep } from './copy-files';
import { outlineOfStages, outlineOfText } from './build-outline';
import { createExportVertex } from './export-vertex';
import { createHistory, createImageOfStage } from './image-of-stage';
import { SourceVertices } from './source-vertices';
import { StageRunner } from './stage-runner';
import { findTarget, listNeededStages, readStages } from './stages';
import type { StageList } from './stages';
import { StepRunner } from './step-runner';
import type { StageState } from './step-runner';
import type { BuildScript, Vertex } from './vertex';
import { Warnings } from './warnings';

/*
 * Goes through a whole build, and writes down what it does and shows. Docker reads and
 * checks everything before the first step runs, and so does this.
 */

export type BuildOutcome =
  | { kind: 'script'; script: BuildScript }
  /** A real image that the simulator does not have. */
  | { kind: 'not-simulated'; reference: ImageReference };

export function runBuild(request: BuildRequest, machine: Machine, nowMs: number): BuildOutcome {
  try {
    return { kind: 'script', script: new BuildRun(request, machine, nowMs).run() };
  } catch (error) {
    if (error instanceof NotSimulated) {
      return { kind: 'not-simulated', reference: error.reference };
    }
    throw error;
  }
}

class BuildRun {
  private readonly vertices: Vertex[] = [];
  private readonly warnings = new Warnings();
  private readonly context: BuildContext;
  private readonly runner: StepRunner;
  private readonly sources: SourceVertices;
  private stageList: StageList = { stages: [], globalArgs: {} };
  private graphStart = Number.POSITIVE_INFINITY;
  private dockerfile = '';
  private outline: readonly BuildOutlineStage[] = [];

  constructor(
    private readonly request: BuildRequest,
    private readonly machine: Machine,
    private readonly nowMs: number,
  ) {
    this.context = readContext(machine, request.contextFolder);
    this.sources = new SourceVertices(machine, request.contextFolder, nowMs);
    this.runner = new StepRunner(machine, { usesCache: request.usesCache, nowMs });
  }

  run(): BuildScript {
    try {
      const imageId = this.build();
      return this.close({ error: null, imageId, range: null, skippedSteps: 0 });
    } catch (error) {
      const ending = readFailure(error);
      return this.close({ ...ending, imageId: null });
    }
  }

  private close(ending: {
    error: string | null;
    imageId: string | null;
    range: SourceRange | null;
    skippedSteps: number;
  }): BuildScript {
    const { error, imageId, range, skippedSteps } = ending;
    const excerpt =
      range === null ? [] : printExcerpt(this.request.dockerfileName, this.dockerfile, range);
    // The first line of the build sends the Dockerfile. From then on the scene can show it.
    this.vertices[0]?.events.push({ type: 'trace.build-planned', stages: this.outline });
    return {
      vertices: this.vertices,
      graphStart: this.graphStart,
      skippedSteps,
      warnings: this.warnings.toLines(),
      excerpt,
      error,
      failedLine: range?.startLine ?? null,
      imageId,
    };
  }

  private build(): string {
    const instructions = this.readDockerfile();
    this.warnings.checkWriting(this.dockerfile, instructions);
    this.stageList = readStages(instructions, this.request.buildArgs, this.warnings);
    const target = findTarget(this.stageList.stages, this.request.target);
    const needed = listNeededStages(this.stageList.stages, target);
    this.outline = outlineOfStages(instructions, this.stageList.stages, needed);
    const bases = new BaseLoader(this.stageList, this.machine, this.nowMs);
    bases.addMetadata(needed, this.sources, this.vertices);
    this.vertices.push(this.sources.ignoreFile(this.context.ignoreText));
    const converted = bases.convertStages(needed, this.request.buildArgs, this.warnings);
    this.graphStart = this.vertices.length;
    const selections = this.loadContext(converted);
    this.vertices.push(...bases.listFromVertices(converted));
    const { machine, nowMs, vertices, runner } = this;
    const { stages } = this.stageList;
    const stageRunner = new StageRunner(stages, bases, runner, machine, nowMs, vertices);
    stageRunner.checkSelections(converted, selections, this.graphStart);
    stageRunner.runSteps(converted, selections);
    return this.exportImage(stageRunner.stateOf(target));
  }

  private readDockerfile(): Instruction[] {
    const { dockerfilePath, dockerfileName } = this.request;
    const text = readText(hostFileView(this.machine), dockerfilePath);
    this.vertices.push(this.sources.dockerfile(dockerfileName, text));
    if (text === null) {
      const message = `failed to read dockerfile: open ${dockerfileName}: no such file or directory`;
      throw new BuildFailure(message, null);
    }
    this.dockerfile = text;
    this.outline = outlineOfText(text);
    const reading = parseDockerfile(text);
    switch (reading.kind) {
      case 'read':
        return reading.instructions;
      case 'wrong':
        throw new BuildFailure(reading.error.message, reading.error.range);
      case 'unsupported':
        throw new BuildProblem('unsupported', reading.what);
    }
  }

  /** Only files that a COPY or ADD names are sent. */
  private loadContext(converted: readonly ConvertedStage[]): Map<FileStep, CopySelection> {
    const view = viewOfContext(this.context);
    const selections = new Map<FileStep, CopySelection>();
    for (const step of converted.flatMap(({ steps }) => steps)) {
      if (step.kind === 'copy' && step.from === null) {
        const selection = selectSources(step, view);
        selections.set(step, selection);
        if (selection.kind === 'missing') {
          this.warnAboutIgnoredFiles(step);
        }
      }
    }
    if (selections.size === 0) {
      return selections;
    }
    const files = Object.assign(
      {},
      ...[...selections.values()].map((found) => (found.kind === 'selected' ? found.files : {})),
    ) as BuildContext['files'];
    this.vertices.push(this.sources.context(files));
    return selections;
  }

  /** Docker shows this warning twice: below the line of the Dockerfile, and at the end. */
  private warnAboutIgnoredFiles({ instruction, sources }: CopyStep): void {
    const isIgnored = readDockerignore(this.context.ignoreText ?? '');
    for (const source of sources) {
      const path = normalisePath(`/${source}`).slice(1);
      if (isIgnored(path)) {
        const text = this.warnings.addIgnoredCopy(instruction, path);
        this.vertices[0]?.details.push({ text, durationMs: 0, isWarning: true });
      }
    }
  }

  private exportImage(state: StageState): string {
    const history = createHistory(state.done, this.nowMs);
    const { converted, baseImage, files } = state;
    const layers = [...state.layersBelow, ...history];
    const finished = { converted, baseImage, files, layers };
    const { image, configDigest } = createImageOfStage(finished, this.machine, this.nowMs);
    this.vertices.push(
      createExportVertex({
        image,
        configDigest,
        tags: this.request.tags,
        replacedImageIds: this.findReplacedImages(),
        entries: this.runner.entriesOf(layers),
      }),
    );
    return image.id;
  }

  /** As recorded in docs/real-output/30-again-files-and-help.md. An image with another name stays. */
  private findReplacedImages(): string[] {
    const newNames = new Set(this.request.tags.map(({ name }) => name));
    return Object.values(this.machine.images)
      .filter(({ tags }) => tags.length > 0 && tags.every((tag) => newNames.has(tag)))
      .map(({ id }) => id);
  }
}
