import type { Point } from '../scenes/routes';
import type { SceneNode } from '../visualizer-types';

/*
 * The shape of each kind of object as an SVG path (05-theme.md, section 3). The drawing, the
 * outline of a highlight and the outline that draws itself all use the same one.
 */

/** The cut corner of a container. */
const NOTCH = 18;
const HEXAGON = { width: 110, height: 56, top: 2 };
/** Half the height of the round top of a cylinder. */
const CYLINDER_CURVE = 4;

type Shape = Pick<SceneNode, 'kind' | 'x' | 'y' | 'width' | 'height'>;

export function outlinePath(shape: Shape): string {
  switch (shape.kind) {
    case 'container':
      return notchedBox(shape);
    case 'registry':
      return hexagon(shape);
    case 'volume':
      return cylinder(shape);
    case 'client':
    case 'daemon':
    case 'image':
    case 'layer':
    case 'network':
    case 'host-folder':
    case 'internet':
    case 'cluster-node':
      return box(shape);
  }
}

/** The line along the corners of a way. */
export function routePath(route: readonly Point[]): string {
  return route.map(({ x, y }, index) => joinPath(index === 0 ? 'M' : 'L', x, y)).join(' ');
}

function box({ x, y, width, height }: Shape): string {
  return joinPath('M', x, y, 'h', width, 'v', height, 'h', -width, 'Z');
}

function notchedBox({ x, y, width, height }: Shape): string {
  return joinPath(
    ...['M', x, y, 'h', width - NOTCH, 'l', NOTCH, NOTCH],
    ...['v', height - NOTCH, 'h', -width, 'Z'],
  );
}

/** Smaller than its box, because the name stands under it. */
function hexagon({ x, y, width }: Shape): string {
  const left = x + (width - HEXAGON.width) / 2;
  const top = y + HEXAGON.top;
  const side = HEXAGON.height / 2;
  const edge = HEXAGON.width - 2 * side;
  return joinPath(
    ...['M', left, top + side, 'l', side, -side, 'h', edge, 'l', side, side],
    ...['l', -side, side, 'h', -edge, 'Z'],
  );
}

function cylinder({ x, y, width, height }: Shape): string {
  const curve = CYLINDER_CURVE;
  const side = height - 2 * curve;
  const arc = ['a', width / 2, curve, 0, 0];
  return joinPath(
    ...['M', x, y + curve, ...arc, 1, width, 0, 'v', side, ...arc, 1, -width, 0, 'Z'],
    // The front edge of the top.
    ...['M', x, y + curve, ...arc, 0, width, 0],
  );
}

function joinPath(...parts: (string | number)[]): string {
  return parts.map(String).join(' ');
}
