import type { Transition } from 'motion/react';
import type { Motion } from '../cues/resolve-motions';

type Curve = readonly [number, number, number, number] | 'linear' | 'easeOut';

/** The time and curve of a part of a motion, in the seconds that Motion wants. */
export function timing(
  motion: Pick<Motion, 'durationMs'>,
  curve: Curve,
  part: { from: number; to: number } = { from: 0, to: 1 },
): Transition {
  const seconds = motion.durationMs / 1000;
  return {
    duration: seconds * (part.to - part.from),
    delay: seconds * part.from,
    ease: typeof curve === 'string' ? curve : [...curve],
  };
}
