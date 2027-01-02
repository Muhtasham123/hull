import type { BuildOutlineLine, ExecutionStep } from '@/engine';

/*
 * How far a build is, line by line. The machine has no record of it, so it comes from the
 * steps that were played, like the layers of an image that is still coming in.
 */

export type LineState =
  /** Not reached yet. */
  | 'waiting'
  | 'working'
  | 'made'
  | 'cached'
  /** Done for another stage of the same build, or the base image of a stage. */
  | 'done'
  | 'failed'
  /** Ctrl+C, or a mistake in another line, came first. */
  | 'stopped';

export interface ProgressLine extends BuildOutlineLine {
  state: LineState;
  layerDigest: string | null;
  sizeBytes: number;
}

export interface ProgressStage {
  name: string | null;
  isNeeded: boolean;
  lines: readonly ProgressLine[];
}

export interface BuildProgress {
  stages: readonly ProgressStage[];
  /** The names of the new image, once it is there. */
  imageNames: readonly string[];
  isFinished: boolean;
}

/** The build in the first "stepCount" steps. Null when there is none. */
export function findBuildProgress(
  steps: readonly ExecutionStep[],
  stepCount: number,
): BuildProgress | null {
  let progress: BuildProgress | null = null;
  for (const step of steps.slice(0, stepCount)) {
    // A step plays while its line is worked on, so the next step means that it is done.
    progress = progress === null ? null : changeLines(progress, finishWork);
    for (const event of step.events) {
      progress = followEvent(progress, event);
    }
  }
  return progress;
}

/** What is left of a build when the next command starts. Ctrl+C can end one in the middle. */
export function endBuild(progress: BuildProgress): BuildProgress {
  return progress.isFinished ? progress : stop(progress);
}

function followEvent(
  progress: BuildProgress | null,
  event: ExecutionStep['events'][number],
): BuildProgress | null {
  if (event.type === 'trace.build-planned') {
    return {
      stages: event.stages.map((stage) => ({
        ...stage,
        lines: stage.lines.map((line) => ({
          ...line,
          state: 'waiting' as const,
          layerDigest: null,
          sizeBytes: 0,
        })),
      })),
      imageNames: [],
      isFinished: false,
    };
  }
  if (progress === null) {
    return null;
  }
  switch (event.type) {
    case 'trace.build-step': {
      const { line, isCached, layerDigest, sizeBytes } = event;
      const state = isCached ? 'cached' : 'working';
      return changeLines(passLinesAbove(progress, line), (shown) =>
        shown.line === line ? { ...shown, state, layerDigest, sizeBytes } : shown,
      );
    }
    case 'trace.build-failed': {
      const marked = changeLines(progress, (line) =>
        line.line === event.line ? { ...line, state: 'failed', layerDigest: null } : line,
      );
      return stop(marked);
    }
    case 'image.added':
      return { ...changeLines(progress, finishLine), isFinished: true };
    case 'image.tagged':
      return { ...progress, imageNames: [...progress.imageNames, event.tag] };
    default:
      return progress;
  }
}

function stop(progress: BuildProgress): BuildProgress {
  const stopped = changeLines(progress, (line) =>
    line.state === 'waiting' || line.state === 'working'
      ? { ...line, state: 'stopped', layerDigest: null }
      : line,
  );
  return { ...stopped, isFinished: true };
}

/** When a step starts, its base image and the settings above it are done: they are no steps. */
function passLinesAbove(progress: BuildProgress, startedLine: number): BuildProgress {
  const pass = (line: ProgressLine): ProgressLine =>
    line.makes !== 'layer' && line.line < startedLine ? finishLine(line) : line;
  return {
    ...progress,
    stages: progress.stages.map((stage) =>
      stage.lines.some(({ line }) => line === startedLine)
        ? { ...stage, lines: stage.lines.map(pass) }
        : stage,
    ),
  };
}

function finishWork(line: ProgressLine): ProgressLine {
  return line.state === 'working' ? { ...line, state: 'made' } : line;
}

function finishLine(line: ProgressLine): ProgressLine {
  return line.state === 'waiting' ? { ...line, state: 'done' } : line;
}

function changeLines(
  progress: BuildProgress,
  change: (line: ProgressLine) => ProgressLine,
): BuildProgress {
  return {
    ...progress,
    stages: progress.stages.map((stage) =>
      stage.isNeeded ? { ...stage, lines: stage.lines.map(change) } : stage,
    ),
  };
}
