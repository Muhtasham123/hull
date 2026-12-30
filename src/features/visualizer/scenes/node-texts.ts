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
export const SIDE_WIDTH = 30;
const PADDING = 10;
const LINE_HEIGHT = 30;
/** The icon of the client, the daemon and the registry stands above their name. */
export const ICON_SIZE = 30;

/** Higher images are the frame around a stack of layers, and not a tile. */
const IMAGE_TILE_MOST_HEIGHT = 120;

const TEXTS_BY_KIND: Readonly<Record<NodeKind, (node: SceneNode) => NodeText[]>> = {
  container: (node) =>
    stackLines(node, [
      { role: 'label', text: node.label },
      { role: 'status', text: node.status },
      { role: 'detail', text: node.detail },
    ]),
  image: (node) => {
    if (node.height > IMAGE_TILE_MOST_HEIGHT) {
      return oneRow({ ...node, height: 50 }, node.detail);
    }
    return stackLines(node, [
      { role: 'label', text: node.label },
      { role: 'detail', text: node.detail },
    ]);
  },
  // A plate of the Overview is too thin for words. The Layers scene has them.
  layer: (node) => (node.height < TEXT_SIZE ? [] : oneRow(node, node.detail ?? node.status)),
  network: (node) => oneRow(node, node.detail),
  volume: (node) => oneRow(node, null),
  'host-folder': (node) => oneRow(node, null),
  client: nameAtBottom,
  daemon: nameAtBottom,
  registry: nameAtBottom,
  internet: nameAtBottom,
  'cluster-node': nameAtBottom,
};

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
  return shown.map((line, index) =>
    placeText(line.role, line.text ?? '', { x, y: top + index * LINE_HEIGHT, room }),
  );
}

/** The name at the left and one fact at the right, which keeps its whole length. */
function oneRow(node: SceneNode, fact: string | null): NodeText[] {
  const y = node.y + (node.height - LINE_HEIGHT) / 2;
  const padding = 2 * PADDING;
  const role = node.detail === null ? 'status' : 'detail';
  const factWidth = fact === null ? 0 : measureText(fact);
  const factRoom = fact === null ? 0 : factWidth + padding;
  const room = node.width - 2 * padding - factRoom;
  const label = placeText('label', node.label, { x: node.x + padding, y, room });
  if (fact === null) {
    return [label];
  }
  const factX = node.x + node.width - padding - factWidth;
  return [label, placeText(role, fact, { x: factX, y, room: factWidth })];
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
