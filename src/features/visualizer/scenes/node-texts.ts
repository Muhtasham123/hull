import type { Box, NodeKind, SceneNode } from '../visualizer-types';
import { fitText, measureText, TEXT_SIZE } from './fit-text';

/*
 * Which texts an object shows and where. The drawing uses these places, and a test checks
 * that no two texts of a scene touch.
 */

export interface NodeText extends Box {
  role: 'label' | 'detail' | 'status';
  text: string;
}

/** Room at the left for the strip of a container and the plates of an image. */
export const SIDE_WIDTH = 28;
const PADDING = 9;
/** The icon at the left of a rail, of a volume and of the frame around an image. */
export const ROW_ICON_SIZE = 22;
const LINE_HEIGHT = 28;
/** The first line of a container ends before its cut corner. */
const CORNER_ROOM = 14;
/** The icon of the client, the daemon and the registry stands above their name. */
export const ICON_SIZE = 30;

/** A higher image or container is a frame around other objects, and not a tile. */
const TILE_MOST_HEIGHT = 120;
export const FRAME_TITLE_HEIGHT = 50;

export function isFrame(node: SceneNode): boolean {
  return (node.kind === 'image' || node.kind === 'container') && node.height > TILE_MOST_HEIGHT;
}

const TEXTS_BY_KIND: Readonly<Record<NodeKind, (node: SceneNode) => NodeText[]>> = {
  container: (node) =>
    isFrame(node)
      ? containerFrameTexts(node)
      : stackLines(node, [
          { role: 'label', text: node.label },
          { role: 'status', text: node.status },
          { role: 'detail', text: node.detail },
        ]),
  image: (node) => {
    if (isFrame(node)) {
      const titleBar = { ...node, height: FRAME_TITLE_HEIGHT };
      return oneRow(titleBar, node.detail, ROW_ICON_SIZE + PADDING);
    }
    return stackLines(node, [
      { role: 'label', text: node.label },
      { role: 'detail', text: node.detail },
    ]);
  },
  // A plate of the Overview is too thin for words. The Layers scene has them.
  layer: (node) => (node.height < TEXT_SIZE ? [] : oneRow(node, factOfLayer(node))),
  network: (node) => oneRow(node, node.detail, ROW_ICON_SIZE + PADDING),
  door: (node) => oneRow(node, null, ROW_ICON_SIZE + PADDING),
  port: (node) => oneRow(node, node.detail),
  volume: (node) => oneRow(node, null, ROW_ICON_SIZE + PADDING),
  'host-folder': (node) => oneRow(node, null, ROW_ICON_SIZE + PADDING),
  client: nameAtBottom,
  daemon: nameAtBottom,
  registry: nameAtBottom,
  internet: nameAtBottom,
  process: (node) => oneRow(node, null, ROW_ICON_SIZE + PADDING),
  memory: (node) => oneRow(node, node.detail),
  kernel: (node) => oneRow(node, node.detail, ROW_ICON_SIZE + PADDING),
  'cluster-node': nameAtBottom,
  instruction: (node) => oneRow(node, factOfInstruction(node)),
  stage: (node) => oneRow(node, node.detail, ROW_ICON_SIZE + PADDING),
};

/** A layer from the build cache has that as its name already. */
function factOfLayer({ detail, status }: SceneNode): string | null {
  return detail ?? (status === 'cached' ? null : status);
}

/** What has no layer beside it says why, when there is room. Everything else is seen. */
const WORDS_ON_A_LINE = new Set(['no layer', 'not done', 'working']);
const WIDE_LINE = 500;

function factOfInstruction({ status, tone, width }: SceneNode): string | null {
  const isShown = tone === 'error' || (width > WIDE_LINE && WORDS_ON_A_LINE.has(status ?? ''));
  return isShown ? status : null;
}

export function listNodeTexts(node: SceneNode): NodeText[] {
  return TEXTS_BY_KIND[node.kind](node);
}

interface Line {
  role: NodeText['role'];
  text: string | null;
}

/** Lines under each other, beside the strip or the plates at the left. */
function stackLines(node: SceneNode, lines: readonly Line[]): NodeText[] {
  const shown = lines.filter((line) => line.text !== null);
  const x = node.x + SIDE_WIDTH + PADDING;
  const room = node.width - SIDE_WIDTH - 2 * PADDING;
  const top = node.y + (node.height - shown.length * LINE_HEIGHT) / 2;
  return shown.map((line, index) => {
    const isAtCorner = node.kind === 'container' && index === 0;
    return placeText(line.role, line.text ?? '', {
      x,
      y: top + index * LINE_HEIGHT,
      room: isAtCorner ? room - CORNER_ROOM : room,
    });
  });
}

/** The name at the left and one fact at the right, which keeps its whole length. */
function oneRow(node: SceneNode, fact: string | null, iconRoom = 0): NodeText[] {
  const y = node.y + (node.height - LINE_HEIGHT) / 2;
  const padding = 2 * PADDING;
  const role = node.detail === null ? 'status' : 'detail';
  const factWidth = fact === null ? 0 : measureText(fact);
  const factRoom = fact === null ? 0 : factWidth + padding;
  const room = node.width - 2 * padding - iconRoom - factRoom;
  const label = placeText('label', node.label, { x: node.x + padding + iconRoom, y, room });
  if (fact === null) {
    return [label];
  }
  const factX = node.x + node.width - padding - factWidth;
  return [label, placeText(role, fact, { x: factX, y, room: factWidth })];
}

/** The name and the status in the title, and below it what there is to say instead of objects. */
function containerFrameTexts(node: SceneNode): NodeText[] {
  const inside = { ...node, x: node.x + SIDE_WIDTH, width: node.width - SIDE_WIDTH - CORNER_ROOM };
  const title = oneRow({ ...inside, detail: null, height: FRAME_TITLE_HEIGHT }, node.status);
  if (node.detail === null) {
    return title;
  }
  const place = { x: inside.x + 2 * PADDING, y: node.y + FRAME_TITLE_HEIGHT + PADDING };
  return [
    ...title,
    placeText('detail', node.detail, { ...place, room: inside.width - 2 * PADDING }),
  ];
}

/** The name in the middle, under the icon. */
function nameAtBottom(node: SceneNode): NodeText[] {
  const text = fitText(node.label, node.width);
  const width = measureText(text);
  return [
    {
      role: 'label',
      text,
      x: node.x + (node.width - width) / 2,
      y: node.y + node.height - LINE_HEIGHT - PADDING / 2,
      width,
      height: LINE_HEIGHT,
    },
  ];
}

function placeText(
  role: NodeText['role'],
  text: string,
  place: { x: number; y: number; room: number },
): NodeText {
  // A tiny error of the sum must not cost a letter of a text that has just enough room.
  const fitted = fitText(text, place.room + 0.01);
  return {
    role,
    text: fitted,
    x: place.x,
    y: place.y,
    width: measureText(fitted),
    height: LINE_HEIGHT,
  };
}
