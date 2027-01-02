import { formatDecimalSize } from '@/engine';
import type { Machine } from '@/engine';
import type { MoreMarker, SceneGraph, SceneNode } from '../visualizer-types';
import type { BuildProgress, LineState, ProgressLine, ProgressStage } from './build-progress';
import type { FullFocus, Scene } from './draw-scene';
import { fitText, measureText } from './fit-text';
import { baseNodeId, instructionNodeId, layerNodeId, stageNodeId } from './object-ids';
import { blankNode, SCENE_HEIGHT, SCENE_WIDTH } from './scene-parts';
import { countOf } from './summary';

/*
 * A build: the lines of the Dockerfile at the left, and beside each one the layer it makes.
 * Every stage has a column of its own (09-animation-spec.md, section 5).
 */

const MARGIN = 24;
const COLUMN_GAP = 24;
const MOST_COLUMNS = 3;
const TITLE = { y: 10, height: 48 };
const ROWS = { y: 70, height: 640, gap: 8, highest: 64 };
/** With more rows, a line would be too low for its text and for a finger. */
const MOST_ROWS = 15;
const PLATE_GAP = 8;
/** How wide the plates are in one, two or three columns. The lines have the rest. */
const PLATE_WIDTHS = [340, 206, 134];
const TEXT_PADDING = 18;
const MORE_HEIGHT = 32;

interface Column {
  x: number;
  width: number;
  plateWidth: number;
  /** Few letters fit in a narrow column, so it says less. */
  isNarrow: boolean;
}

export const BUILD_SCENE: Scene = { id: 'build', build: drawBuild };

function drawBuild(_machine: Machine, { build }: FullFocus): SceneGraph {
  if (build === null || build.stages.length === 0) {
    return createGraph([], [], 'No build yet');
  }
  const { stages } = build;
  const shown = chooseStages(stages);
  const columns = shown.map((_stage, index) => placeColumn(index, shown.length));
  const parts = shown.map((stage, index) =>
    drawStage(stage, stages.indexOf(stage), columns[index] ?? placeColumn(index, 1), build),
  );
  return createGraph(
    parts.flatMap(({ nodes }) => nodes),
    [...parts.flatMap(({ markers }) => markers), ...moreStages(stages, shown)],
    summarize(build),
  );
}

/** The last stages are the ones nearest to the image. One that is left out goes first. */
function chooseStages(stages: readonly ProgressStage[]): ProgressStage[] {
  const byImportance = [...stages]
    .reverse()
    .sort((a, b) => Number(b.isNeeded) - Number(a.isNeeded));
  const chosen = byImportance.slice(0, MOST_COLUMNS);
  return stages.filter((stage) => chosen.includes(stage));
}

function placeColumn(index: number, count: number): Column {
  const width = (SCENE_WIDTH - 2 * MARGIN - (count - 1) * COLUMN_GAP) / count;
  return {
    x: MARGIN + index * (width + COLUMN_GAP),
    width,
    plateWidth: PLATE_WIDTHS[count - 1] ?? 0,
    isNarrow: count > 1,
  };
}

function drawStage(
  stage: ProgressStage,
  stageIndex: number,
  column: Column,
  build: BuildProgress,
): { nodes: SceneNode[]; markers: MoreMarker[] } {
  const rowCount = Math.min(stage.lines.length, MOST_ROWS);
  const first = findFirstRow(stage.lines);
  const drawn = stage.lines.slice(first, first + rowCount);
  const hidden = stage.lines.filter((line) => !drawn.includes(line));
  const hasMarker = hidden.length > 0;
  const room = ROWS.height - (hasMarker ? MORE_HEIGHT : 0);
  const step = Math.min(ROWS.highest, room / rowCount);
  const title = drawTitle(stage, stageIndex, column, build);
  const nodes = drawn.flatMap((line, row) =>
    drawLine(line, stage, title, column, { y: ROWS.y + row * step, height: step - ROWS.gap }),
  );
  const markers = hasMarker
    ? [
        {
          id: `more:lines:${String(stageIndex)}`,
          label: `+${countOf(hidden.length, 'line')}`,
          hiddenNodes: hidden.map((line) => ({
            id: instructionNodeId(line.line),
            label: line.text,
            status: describeState(line, stage),
          })),
          x: column.x,
          y: ROWS.y + ROWS.height - MORE_HEIGHT,
          width: 180,
          height: MORE_HEIGHT,
        },
      ]
    : [];
  return { nodes: [title, ...nodes], markers };
}

/** In a very long file, the line that is worked on or that failed has to be in the picture. */
function findFirstRow(lines: readonly ProgressLine[]): number {
  const failed = lines.findIndex(({ state }) => state === 'failed');
  const reached = lines.findLastIndex(({ state }) => state !== 'waiting' && state !== 'stopped');
  const important = failed === -1 ? reached : failed;
  return Math.max(0, important - MOST_ROWS + 1);
}

function drawTitle(
  { name, isNeeded }: ProgressStage,
  stageIndex: number,
  { x, width }: Column,
  { stages, imageNames }: BuildProgress,
): SceneNode {
  const isAlone = stages.length === 1;
  const ownName = name ?? `stage ${String(stageIndex)}`;
  const isResult = stages.findLastIndex((stage) => stage.isNeeded) === stageIndex;
  const [imageName] = imageNames;
  const result = isResult && imageName !== undefined ? fitText(imageName, width / 2) : null;
  return {
    ...blankNode(
      stageNodeId(stageIndex),
      'stage',
      isAlone && name === null ? 'Dockerfile' : ownName,
    ),
    ...{ x, y: TITLE.y, width, height: TITLE.height },
    detail: isNeeded ? result : 'not used',
  };
}

function drawLine(
  line: ProgressLine,
  stage: ProgressStage,
  title: SceneNode,
  column: Column,
  { y, height }: { y: number; height: number },
): SceneNode[] {
  const lineWidth = column.width - column.plateWidth - PLATE_GAP;
  const instruction: SceneNode = {
    ...blankNode(instructionNodeId(line.line), 'instruction', line.text),
    ...{ x: column.x, y, width: lineWidth, height },
    status: describeState(line, stage),
    tone: line.state === 'failed' ? 'error' : null,
    parentId: title.id,
    ownerName: title.label,
  };
  const plate = describePlate(line, column);
  if (plate === null) {
    return [instruction];
  }
  return [
    instruction,
    {
      ...blankNode(plate.id, 'layer', plate.label),
      ...{ x: column.x + lineWidth + PLATE_GAP, y, width: column.plateWidth, height },
      detail: plate.detail,
      status: plate.status,
      parentId: instruction.id,
      ownerName: line.text,
    },
  ];
}

interface PlateText {
  id: string;
  label: string;
  detail: string | null;
  status: string | null;
}

/**
 * The words say whether the cache was used, and so does the strength of the color: a plate
 * from the cache is nearly empty. Nobody has to tell two colors apart.
 */
function describePlate(line: ProgressLine, { isNarrow, plateWidth }: Column): PlateText | null {
  const { state, layerDigest, sizeBytes } = line;
  if (line.makes === 'base' && state === 'done') {
    const label = isNarrow ? 'base' : 'base image';
    return { id: baseNodeId(line.line), label, detail: null, status: null };
  }
  if (layerDigest === null) {
    return null;
  }
  const id = layerNodeId(layerDigest);
  if (state === 'working') {
    return { id, label: isNarrow ? 'making' : 'making a layer', detail: null, status: null };
  }
  const isCached = state === 'cached';
  const newLabel = isNarrow ? 'new' : 'new layer';
  const label = isCached ? 'CACHED' : newLabel;
  const size = formatDecimalSize(sizeBytes);
  const sizeFits = measureText(label) + measureText(size) + 3 * TEXT_PADDING <= plateWidth;
  return { id, label, detail: sizeFits ? size : null, status: isCached ? 'cached' : null };
}

const STATE_WORDS: Readonly<Record<LineState, string>> = {
  waiting: 'waiting',
  working: 'working',
  made: 'done',
  cached: 'from the cache',
  done: 'done',
  failed: 'FAILED',
  stopped: 'not done',
};

function describeState(line: ProgressLine, stage: ProgressStage): string {
  if (!stage.isNeeded) {
    return 'not used';
  }
  const isOnlySetting = line.makes === 'nothing' && line.state === 'done';
  return isOnlySetting ? 'no layer' : STATE_WORDS[line.state];
}

function moreStages(
  stages: readonly ProgressStage[],
  shown: readonly ProgressStage[],
): MoreMarker[] {
  const hidden = stages.filter((stage) => !shown.includes(stage));
  if (hidden.length === 0) {
    return [];
  }
  return [
    {
      id: 'more:stages',
      label: `+${countOf(hidden.length, 'stage')}`,
      hiddenNodes: hidden.map((stage) => ({
        id: stageNodeId(stages.indexOf(stage)),
        label: stage.name ?? `stage ${String(stages.indexOf(stage))}`,
        status: stage.isNeeded ? null : 'not used',
      })),
      x: SCENE_WIDTH - MARGIN - 200,
      y: ROWS.y + ROWS.height - MORE_HEIGHT,
      width: 200,
      height: MORE_HEIGHT,
    },
  ];
}

function summarize({ stages, imageNames }: BuildProgress): string {
  const lines = stages.flatMap((stage) => stage.lines);
  const countState = (state: LineState) => lines.filter((line) => line.state === state).length;
  const failed = lines.find(({ state }) => state === 'failed');
  const made = `${countOf(countState('cached'), 'step')} from the cache, ${countOf(countState('made'), 'new layer')}`;
  const parts = [`Build with ${countOf(stages.length, 'stage')}: ${made}`];
  if (failed !== undefined) {
    parts.push(`failed at ${failed.text}`);
  }
  if (imageNames.length > 0) {
    parts.push(`image ${imageNames.join(' and ')}`);
  }
  return parts.join(', ');
}

function createGraph(
  nodes: readonly SceneNode[],
  markers: readonly MoreMarker[],
  summary: string,
): SceneGraph {
  const size = { width: SCENE_WIDTH, height: SCENE_HEIGHT };
  return { sceneId: 'build', ...size, nodes, edges: [], markers, summary };
}
