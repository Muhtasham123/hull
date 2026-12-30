import { cubicBezier } from 'motion/react';
import { TRAVEL_CURVE } from '../cues/motion-settings';
import { pointAlong } from '../scenes/routes';
import type { Point } from '../scenes/routes';

const SAMPLES = 48;
/** Something that is lost stops here, halfway. */
const LOST_AT = 0.5;

/**
 * Points along a way at even times. The curve covers the whole way: given to every straight
 * piece on its own, it would make the shape stop at each corner.
 */
export function sampleRoute(
  route: readonly Point[],
  arrives: boolean,
): { x: number[]; y: number[] } {
  const ease = cubicBezier(...TRAVEL_CURVE);
  const end = arrives ? 1 : LOST_AT;
  const points = Array.from({ length: SAMPLES + 1 }, (_, index) =>
    pointAlong(route, ease(index / SAMPLES) * end),
  );
  return { x: points.map(({ x }) => x), y: points.map(({ y }) => y) };
}
