import type { Image, ImageLayer, Machine, BuildCacheEntry } from '../types/machine';
import type { MachineEvent } from '../types/events';
import { createBuildId, createId } from '../format/id';
import { BuildProblem } from './build-problem';
import { createStepKey, describeFiles } from './cache-key';
import type { ConvertedStage, FileStep } from './stage-step';
import type { CopySelection, CopyStep } from './copy-files';
import { makeFolders, placeFiles } from './copy-files';
import { FileInTheWay } from './file-in-the-way';
import { BUILDKIT_COMMENT } from './image-of-stage';
import { COMPRESSED_PACKAGE_PART, compressedSizeBytes, layerSizeBytes } from './layer-size';
import { runStep } from './run-step';
import type { RunStep } from './run-step';
import { addLayer, NO_PACKAGES } from './stage-files';
import type { StageFiles } from './stage-files';
import { createVertex } from './vertex';
import type { Vertex } from './vertex';

/*
 * Does one step of a Dockerfile, or finds it in the build cache. Nothing changes the machine
 * here: a step says which events its end brings.
 */

/** A stage while its steps are done one after the other. */
export interface StageState {
  converted: ConvertedStage;
  baseImage: Image | null;
  key: string;
  files: StageFiles;
  /** One for each finished step, and null for a setting. */
  done: { createdBy: string; layer: ImageLayer | null }[];
  layersBelow: ImageLayer[];
  /** True until a step had to be done again. */
  isCachedSoFar: boolean;
}

export interface StepOutcome {
  vertex: Vertex;
  /** Null when the step failed. */
  entry: BuildCacheEntry | null;
  error: string | null;
}

/** The build cache keeps one block more of each RUN than the image gets from it. */
const RUN_LEFTOVER_BYTES = 4096;

type EntryContent = Pick<BuildCacheEntry, 'files' | 'packages' | 'sizeBytes'> & {
  layerBytes: number;
  downloadBytes: number;
};

const STEP_MS = { file: 150, cached: 80 };
export const SIMULATED_NOTE = 'simulated: this RUN command was not really executed';

export class StepRunner {
  /** What this build has made so far. A second stage can use it. */
  private readonly made: Record<string, BuildCacheEntry> = {};

  constructor(
    private readonly machine: Machine,
    private readonly options: { usesCache: boolean; nowMs: number },
  ) {}

  run(
    step: FileStep,
    name: string,
    stage: StageState,
    selection: CopySelection | null,
  ): StepOutcome {
    const key = this.keyOf(step, stage.key, selection);
    const cached = this.findEntry(step, key, stage);
    if (cached !== null) {
      return { vertex: this.describeCached(step, name, cached), entry: cached, error: null };
    }
    if (step.kind === 'run') {
      return this.runCommand(step, name, key, stage);
    }
    try {
      const content =
        step.kind === 'workdir'
          ? this.makeFolder(step.path, stage.files)
          : this.copy(step, selection, stage.files);
      return this.finish(step, name, key, content);
    } catch (problem) {
      if (problem instanceof FileInTheWay) {
        return describeBlocked(step, name, problem.message);
      }
      throw problem;
    }
  }

  /** True when the same step was already done for another stage of this build. */
  hasMade(
    step: FileStep,
    stage: StageState,
    selection: CopySelection | null,
  ): BuildCacheEntry | null {
    return this.made[this.keyOf(step, stage.key, selection)] ?? null;
  }

  /** The steps of this build that are in the image. Their compressed copies are made last. */
  entriesOf(layers: readonly ImageLayer[]): BuildCacheEntry[] {
    const digests = new Set(layers.map(({ digest }) => digest));
    return Object.values(this.made).filter(({ layer }) => digests.has(layer?.digest ?? ''));
  }

  private keyOf(step: FileStep, parentKey: string, selection: CopySelection | null): string {
    return createStepKey(parentKey, {
      text: step.createdBy,
      inputs: describeInputs(step, selection),
    });
  }

  /**
   * "--no-cache" does COPY and RUN again. A WORKDIR on top of steps from the cache is still
   * found, as recorded in docs/real-output/23-builds.md.
   */
  private findEntry(step: FileStep, key: string, stage: StageState): BuildCacheEntry | null {
    const mayUseCache = this.options.usesCache || (step.kind === 'workdir' && stage.isCachedSoFar);
    return mayUseCache ? (this.machine.buildCache[key] ?? null) : null;
  }

  private describeCached(step: FileStep, name: string, entry: BuildCacheEntry): Vertex {
    const used = { lastUsedAtMs: this.options.nowMs, usageCount: entry.usageCount + 1 };
    this.made[entry.key] = entry;
    return createVertex({
      name,
      state: 'cached',
      durationMs: STEP_MS.cached,
      title: `Use the cache: ${step.name}`,
      narration:
        'Nothing changed in this step or above it, so Docker takes the layer from its cache.',
      events: [traceOf(step, entry.layer, true)],
      results: [{ type: 'build-cache.stored', entry: { ...entry, ...used } }],
    });
  }

  private makeFolder(path: string, files: StageFiles): EntryContent {
    const changes = makeFolders(path, files, this.options.nowMs);
    return contentOf(changes, layerSizeBytes(changes));
  }

  private copy(step: CopyStep, selection: CopySelection | null, files: StageFiles): EntryContent {
    if (selection?.kind !== 'selected') {
      throw new BuildProblem('unsupported', step.name);
    }
    const { all, changes } = placeFiles(step, selection, files, this.options.nowMs);
    // The cache keeps every copied file, also one that the image already had.
    return { ...contentOf(changes, layerSizeBytes(changes)), sizeBytes: layerSizeBytes(all) };
  }

  private runCommand(step: RunStep, name: string, key: string, stage: StageState): StepOutcome {
    const { files, layersBelow, done } = stage;
    if (files.baseImageId === '') {
      throw new BuildProblem('unsupported', `${step.name} in a stage FROM scratch`);
    }
    const result = runStep(step, files, this.machine, {
      key,
      nowMs: this.options.nowMs,
      stepsAbove: [...layersBelow, ...done].map(({ createdBy }) => createdBy),
    });
    if (result.kind === 'endless') {
      throw new BuildProblem('unsupported', step.name);
    }
    const base = {
      name,
      log: result.log,
      durationMs: result.runsForMs,
      canBeShortened: true,
      title: `Run ${step.name.replace(/^RUN /, '')}`,
      narration:
        'Docker starts a temporary container, runs the command in it, and keeps what it changed as a new layer.',
    };
    if (result.kind === 'failed') {
      const error = `process "${step.words.join(' ')}" did not complete successfully: ${result.reason}`;
      const events = [traceOf(step, null, false)];
      return {
        vertex: createVertex({ ...base, state: 'error', error, events }),
        entry: null,
        error,
      };
    }
    const unknownBytes = result.sizeBytes - layerSizeBytes(result.files);
    const content = contentOf(result.files, result.sizeBytes);
    const entry = this.createEntry(step, key, {
      ...content,
      sizeBytes: result.sizeBytes + RUN_LEFTOVER_BYTES,
      packages: result.packages,
      downloadBytes: Math.round(content.downloadBytes + unknownBytes * COMPRESSED_PACKAGE_PART),
    });
    const note = result.isReal ? null : SIMULATED_NOTE;
    return { vertex: this.describeMade(step, entry, { ...base, note }), entry, error: null };
  }

  private finish(step: FileStep, name: string, key: string, content: EntryContent): StepOutcome {
    const entry = this.createEntry(step, key, content);
    const isFolder = step.kind === 'workdir';
    const vertex = this.describeMade(step, entry, {
      name,
      durationMs: STEP_MS.file,
      title: step.name,
      narration: isFolder
        ? 'The next steps, and the container later, work in this folder.'
        : 'The files become a new layer on top of the ones before.',
    });
    return { vertex, entry, error: null };
  }

  private describeMade(
    step: FileStep,
    entry: BuildCacheEntry,
    input: Parameters<typeof createVertex>[0],
  ): Vertex {
    return createVertex({
      ...input,
      events: [traceOf(step, entry.layer, false)],
      results: [{ type: 'build-cache.stored', entry }],
    });
  }

  private createEntry(step: FileStep, key: string, content: EntryContent): BuildCacheEntry {
    const { seed, eventCount } = this.machine;
    const { nowMs } = this.options;
    const { files, packages, sizeBytes, layerBytes, downloadBytes } = content;
    const entry: BuildCacheEntry = {
      key,
      id: createBuildId(seed, eventCount, key),
      kind: 'step',
      description: step.createdBy,
      layer: {
        digest: `sha256:${createId(seed, eventCount, `layer:${key}`)}`,
        createdBy: step.createdBy,
        sizeBytes: layerBytes,
        downloadSizeBytes: downloadBytes,
        isMetadataOnly: false,
        createdAtMs: nowMs,
        comment: BUILDKIT_COMMENT,
      },
      files,
      packages,
      sizeBytes,
      isExported: false,
      createdAtMs: nowMs,
      lastUsedAtMs: nowMs,
      usageCount: 1,
    };
    this.made[key] = entry;
    return entry;
  }
}

function describeBlocked(step: FileStep, name: string, error: string): StepOutcome {
  const vertex = createVertex({
    name,
    state: 'error',
    error,
    durationMs: STEP_MS.file,
    title: step.name,
    narration: 'A file stands where a folder is needed, so the build stops.',
    events: [traceOf(step, null, false)],
  });
  return { vertex, entry: null, error };
}

/** Puts the finished step on top of its stage. */
export function addToStage(stage: StageState, entry: BuildCacheEntry, wasCached: boolean): void {
  stage.key = entry.key;
  stage.files = addLayer(stage.files, entry.files, entry.packages);
  stage.done.push({ createdBy: entry.description, layer: entry.layer });
  stage.isCachedSoFar &&= wasCached;
}

function describeInputs(step: FileStep, selection: CopySelection | null): string[] {
  switch (step.kind) {
    case 'workdir':
      return [];
    case 'copy': {
      const files = selection?.kind === 'selected' ? selection.files : {};
      return [step.destination, step.chown ?? '', ...describeFiles(Object.entries(files))];
    }
    case 'run': {
      const env = Object.entries(step.env).map(([name, value]) => `${name}=${value}`);
      return [...step.words, step.user, step.workingDir, ...env];
    }
  }
}

function contentOf(files: BuildCacheEntry['files'], layerBytes: number): EntryContent {
  return {
    files,
    packages: NO_PACKAGES,
    sizeBytes: layerBytes,
    layerBytes,
    downloadBytes: compressedSizeBytes(files),
  };
}

function traceOf(step: FileStep, layer: ImageLayer | null, isCached: boolean): MachineEvent {
  return {
    type: 'trace.build-step',
    instruction: step.name,
    line: step.instruction.startLine,
    layerDigest: layer?.digest ?? null,
    sizeBytes: layer?.sizeBytes ?? 0,
    isCached,
  };
}
