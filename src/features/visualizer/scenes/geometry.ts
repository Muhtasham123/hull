import type { Box } from '../visualizer-types';

/** A place in the drawing, and the sides of a box that lines start from. */
export interface Point {
  x: number;
  y: number;
}

export function right({ x, width }: Box): number {
  return x + width;
}

export function bottom({ y, height }: Box): number {
  return y + height;
}

export function middleX({ x, width }: Box): number {
  return x + width / 2;
}

export function middleY({ y, height }: Box): number {
  return y + height / 2;
}
