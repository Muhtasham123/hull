import * as m from 'motion/react-m';
import type { ReactNode } from 'react';
import type { Motion } from '../cues/resolve-motions';
import { timing } from './timing';

export interface FadeProps {
  motion: Motion;
  direction: 'in' | 'out';
  /** The part of the motion in which it fades, such as the second half. */
  part?: { from: number; to: number };
  children: ReactNode;
}

/** Fades a part of the picture in or out. Before its time it is as it was. */
export function Fade({ motion, direction, part, children }: FadeProps) {
  const [start, end] = direction === 'in' ? [0, 1] : [1, 0];
  if (motion.isWaiting) {
    return <g opacity={start}>{children}</g>;
  }
  return (
    <m.g
      initial={{ opacity: start }}
      animate={{ opacity: end }}
      transition={timing(motion, 'easeOut', part)}
    >
      {children}
    </m.g>
  );
}
