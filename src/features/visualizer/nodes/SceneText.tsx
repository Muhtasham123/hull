import { clsx } from 'clsx';
import { TEXT_SIZE } from '../scenes/fit-text';
import type { Box } from '../visualizer-types';

/** From the middle of a line down to the foot of its letters, as a part of the text size. */
const FOOT_OF_LETTERS = 0.35;

export interface SceneTextProps {
  text: string;
  box: Box;
  /** A whole Tailwind class for the color, such as "fill-text". */
  colorClass: string;
}

/** One line of text, exactly where the scene planned room for it. */
export function SceneText({ text, box, colorClass }: SceneTextProps) {
  return (
    <text
      x={box.x}
      y={box.y + box.height / 2 + TEXT_SIZE * FOOT_OF_LETTERS}
      fontSize={TEXT_SIZE}
      className={clsx('font-mono font-medium [font-variant-ligatures:none]', colorClass)}
    >
      {text}
    </text>
  );
}
