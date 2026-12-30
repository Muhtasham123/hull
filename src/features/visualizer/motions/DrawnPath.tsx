import * as m from 'motion/react-m';
import type { Motion } from '../cues/resolve-motions';
import { APPEAR_CURVE } from '../cues/motion-settings';
import { timing } from './timing';

export interface DrawnPathProps {
  path: string;
  strokeWidth: number;
  className: string;
  /** Set while the outline or line draws itself. */
  appear: Motion | undefined;
}

/** An outline or a line between two objects. A new one draws itself. */
export function DrawnPath({ path, strokeWidth, className, appear }: DrawnPathProps) {
  if (appear === undefined) {
    return <path d={path} fill="none" strokeWidth={strokeWidth} className={className} />;
  }
  if (appear.isWaiting) {
    return null;
  }
  return (
    <m.path
      d={path}
      fill="none"
      strokeWidth={strokeWidth}
      className={className}
      initial={{ pathLength: 0 }}
      animate={{ pathLength: 1 }}
      transition={timing(appear, APPEAR_CURVE)}
    />
  );
}
