import { TEXT_SIZE } from '../scenes/fit-text';
import { ICON_SIZE, isFrame, listNodeTexts, ROW_ICON_SIZE, SIDE_WIDTH } from '../scenes/node-texts';
import type { NodeText } from '../scenes/node-texts';
import type { NodeKind, SceneNode } from '../visualizer-types';
import { NODE_ICONS } from './node-icons';
import {
  OUTLINE_CLASS,
  SOLID_CLASS,
  STATUS_TEXT_CLASS,
  STRIP_CLASS,
  STRIP_ICON_CLASS,
} from './node-style';
import { outlinePath } from './outline-path';
import { SceneText } from './SceneText';

/*
 * What stands inside the outline of an object. Nothing here moves: it is the picture as it
 * is when nothing plays, and it has to be readable on its own.
 */

const ICON_STROKE = 2;

/** Everything that stays the same while the status of the object changes. */
export function NodeContent({ node }: { node: SceneNode }) {
  return (
    <g>
      {node.kind !== 'layer' && (
        <path d={outlinePath(node)} className={isFrame(node) ? 'fill-base' : 'fill-raised'} />
      )}
      <NodeMark node={node} />
      {listNodeTexts(node)
        .filter((text) => !isStatusText(node, text))
        .map((text) => (
          <SceneText
            key={text.role}
            text={text.text}
            box={text}
            colorClass={text.role === 'label' ? labelColor(node) : factColor(node)}
          />
        ))}
    </g>
  );
}

/** The strip and the words that change together with the status of a container. */
export function StatusContent({ node }: { node: SceneNode }) {
  if (node.kind !== 'container' || node.tone === null) {
    return null;
  }
  const { tone } = node;
  const Icon = NODE_ICONS.container;
  return (
    <g>
      <rect
        x={node.x}
        y={node.y}
        width={SIDE_WIDTH}
        height={node.height}
        className={STRIP_CLASS[tone]}
      />
      <Icon
        aria-hidden="true"
        x={node.x + (SIDE_WIDTH - ROW_ICON_SIZE) / 2}
        y={node.y + (node.height - ROW_ICON_SIZE) / 2}
        size={ROW_ICON_SIZE}
        strokeWidth={ICON_STROKE}
        className={STRIP_ICON_CLASS[tone]}
      />
      {listNodeTexts(node)
        .filter((text) => isStatusText(node, text))
        .map((text) => (
          <SceneText
            key={text.role}
            text={text.text}
            box={text}
            colorClass={text.role === 'status' ? STATUS_TEXT_CLASS[tone] : 'fill-muted'}
          />
        ))}
    </g>
  );
}

function isStatusText(node: SceneNode, text: NodeText): boolean {
  return node.kind === 'container' && text.role !== 'label';
}

function labelColor(node: SceneNode): string {
  return node.kind === 'internet' ? 'fill-muted' : 'fill-text';
}

/** A failed line says so in words too. */
function factColor(node: SceneNode): string {
  return node.kind === 'instruction' && node.tone === 'error' ? 'fill-error' : 'fill-muted';
}

type MarkKind = 'none' | 'plate' | 'row-icon' | 'top-icon' | 'image';

const MARK_BY_KIND: Readonly<Record<NodeKind, MarkKind>> = {
  container: 'none',
  layer: 'plate',
  image: 'image',
  network: 'row-icon',
  door: 'row-icon',
  port: 'none',
  volume: 'row-icon',
  'host-folder': 'row-icon',
  client: 'top-icon',
  daemon: 'top-icon',
  registry: 'top-icon',
  internet: 'top-icon',
  process: 'row-icon',
  // Its words need the whole row.
  memory: 'none',
  kernel: 'row-icon',
  'cluster-node': 'top-icon',
  // A line needs its room for the words.
  instruction: 'none',
  stage: 'row-icon',
};

/** The icon of an object, and for an image one plate for each of its layers. */
function NodeMark({ node }: { node: SceneNode }) {
  switch (MARK_BY_KIND[node.kind]) {
    case 'none':
      return null;
    case 'plate':
      return <LayerPlate node={node} />;
    case 'row-icon':
      return <RowIcon node={node} y={node.y + (node.height - ROW_ICON_SIZE) / 2} />;
    case 'top-icon':
      return <TopIcon node={node} />;
    case 'image':
      return isFrame(node) ? <RowIcon node={node} y={node.y + 14} /> : <ImagePlates node={node} />;
  }
}

function RowIcon({ node, y }: { node: SceneNode; y: number }) {
  const Icon = NODE_ICONS[node.kind];
  return (
    <Icon
      aria-hidden="true"
      x={node.x + 18}
      y={y}
      size={ROW_ICON_SIZE}
      strokeWidth={ICON_STROKE}
      className={node.kind === 'process' ? 'stroke-muted' : OUTLINE_CLASS[node.kind]}
    />
  );
}

function TopIcon({ node }: { node: SceneNode }) {
  const Icon = NODE_ICONS[node.kind];
  return (
    <Icon
      aria-hidden="true"
      x={node.x + (node.width - ICON_SIZE) / 2}
      y={node.y + 14}
      size={ICON_SIZE}
      strokeWidth={ICON_STROKE}
      className={node.kind === 'registry' ? 'stroke-registry' : 'stroke-muted'}
    />
  );
}

const PLATES = { mostHeight: 9, top: 34, bottomGap: 8 };

function ImagePlates({ node }: { node: SceneNode }) {
  const count = node.layerCount ?? 0;
  const Icon = NODE_ICONS.image;
  const room = node.height - PLATES.top - PLATES.bottomGap;
  const step = Math.min(PLATES.mostHeight, room / Math.max(1, count));
  return (
    <g>
      <Icon
        aria-hidden="true"
        x={node.x + 8}
        y={node.y + 8}
        size={ROW_ICON_SIZE}
        strokeWidth={ICON_STROKE}
        className="stroke-image"
      />
      {Array.from({ length: count }, (_, index) => (
        <rect
          key={index}
          x={node.x + 7}
          y={node.y + node.height - PLATES.bottomGap - (index + 1) * step}
          width={SIDE_WIDTH - 4}
          height={step * 0.65}
          className="fill-image"
        />
      ))}
    </g>
  );
}

/**
 * How strong the color of a layer is: weak while it was only downloaded, strong once it is
 * unpacked. A layer from the build cache is weak too: nothing was done for it. A plate with
 * words on it stays dark enough to read them.
 */
export function layerFillOpacity(node: SceneNode): number {
  const isWeak = node.status === 'downloaded' || node.status === 'cached';
  if (isThinPlate(node)) {
    return isWeak ? 0.45 : 1;
  }
  return isWeak ? 0.1 : 0.26;
}

export function isThinPlate(node: SceneNode): boolean {
  return node.kind === 'layer' && node.height < TEXT_SIZE;
}

function LayerPlate({ node }: { node: SceneNode }) {
  return (
    <rect x={node.x} y={node.y} width={node.width} height={node.height} className="fill-raised" />
  );
}

/** The used part of the memory. Words on the bar say the same, also when it is full. */
export function MemoryColor({ node }: { node: SceneNode }) {
  return (
    <rect
      x={node.x}
      y={node.y}
      width={node.width * (node.fullShare ?? 0)}
      height={node.height}
      opacity={0.35}
      className={node.tone === 'error' ? 'fill-error' : SOLID_CLASS.memory}
    />
  );
}

/** The color of a layer, which a download fills from left to right. */
export function LayerColor({ node }: { node: SceneNode }) {
  return (
    <rect
      x={node.x}
      y={node.y}
      width={node.width}
      height={node.height}
      opacity={layerFillOpacity(node)}
      className={SOLID_CLASS.layer}
    />
  );
}
