import { clsx } from 'clsx';
import type { KeyboardEvent, PointerEvent } from 'react';

export interface SplitterProps {
  /** What it changes, such as "Width of the lesson text". */
  name: string;
  /** The direction of the line itself. A vertical line has a left and a right side. */
  orientation: 'vertical' | 'horizontal';
  /** How much of the whole is before the line, in percent. */
  share: number;
  smallest: number;
  largest: number;
  /** Finds the element that is split in two, to turn a place on the screen into a share. */
  findWhole: () => Element | null;
  onMove: (share: number) => void;
}

const KEY_STEP = 2;

/** The line between two parts of the page. It moves with the pointer and the arrow keys. */
export function Splitter({
  name,
  orientation,
  share,
  smallest,
  largest,
  findWhole,
  onMove,
}: SplitterProps) {
  const isVertical = orientation === 'vertical';

  function moveTo(wanted: number): void {
    onMove(Math.min(largest, Math.max(smallest, wanted)));
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>): void {
    event.currentTarget.setPointerCapture(event.pointerId);
    // Without this the pointer would select the text it moves over.
    event.preventDefault();
    event.currentTarget.focus();
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>): void {
    const whole = findWhole()?.getBoundingClientRect();
    if (whole === undefined || !event.currentTarget.hasPointerCapture(event.pointerId)) {
      return;
    }
    const distance = isVertical ? event.clientX - whole.left : event.clientY - whole.top;
    const length = isVertical ? whole.width : whole.height;
    if (length > 0) {
      moveTo((distance / length) * 100);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    const targets: Readonly<Record<string, number>> = {
      [isVertical ? 'ArrowLeft' : 'ArrowUp']: share - KEY_STEP,
      [isVertical ? 'ArrowRight' : 'ArrowDown']: share + KEY_STEP,
      Home: smallest,
      End: largest,
    };
    const target = targets[event.key];
    if (target !== undefined) {
      event.preventDefault();
      moveTo(target);
    }
  }

  return (
    // A separator that can be focused is a control: https://www.w3.org/WAI/ARIA/apg/patterns/windowsplitter/
    // eslint-disable-next-line jsx-a11y-x/no-noninteractive-element-interactions
    <div
      role="separator"
      aria-label={name}
      aria-orientation={orientation}
      aria-valuenow={Math.round(share)}
      aria-valuemin={smallest}
      aria-valuemax={largest}
      // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex -- the arrow keys move it
      tabIndex={0}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onKeyDown={handleKeyDown}
      className={clsx(
        'group flex shrink-0 touch-none items-center justify-center bg-base select-none hover:bg-hover',
        isVertical ? 'w-2 cursor-col-resize' : 'h-2 w-full cursor-row-resize',
      )}
    >
      <div
        className={clsx(
          'bg-line-strong group-hover:bg-text',
          isVertical ? 'h-8 w-0.5' : 'h-0.5 w-8',
        )}
      />
    </div>
  );
}
