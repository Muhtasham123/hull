/*
 * How long each motion takes at 1x speed and how it speeds up and slows down
 * (09-animation-spec.md, section 3). No bouncing, no springs, no spinning.
 */

export const APPEAR_MS = 320;
export const DISAPPEAR_MS = 220;
export const HIGHLIGHT_MS = 600;
export const CHANGE_STATUS_MS = 160;
/** A bar fills for the rest of its step, but never faster than the eye can follow. */
export const SHORTEST_FILL_MS = 150;

const SHORTEST_TRAVEL_MS = 450;
const LONGEST_TRAVEL_MS = 800;
/** From this distance on, in drawing units, a travel takes the longest time. */
const FAR_DISTANCE = 1000;

export function travelTimeMs(distance: number): number {
  const part = Math.min(1, distance / FAR_DISTANCE);
  return Math.round(SHORTEST_TRAVEL_MS + (LONGEST_TRAVEL_MS - SHORTEST_TRAVEL_MS) * part);
}

type Curve = readonly [number, number, number, number];

export const APPEAR_CURVE: Curve = [0.2, 0, 0, 1];
export const DISAPPEAR_CURVE: Curve = [0.4, 0, 1, 1];
export const TRAVEL_CURVE: Curve = [0.4, 0, 0.2, 1];
