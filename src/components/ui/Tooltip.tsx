import { clsx } from 'clsx';
import type { ReactNode } from 'react';

export interface TooltipProps {
  text: string;
  /** The side of the control where the words begin. At a right edge they must end there. */
  align?: 'left' | 'right';
  children: ReactNode;
}

/**
 * Shows a few words under a control, a moment after the pointer or the focus reaches it. The
 * control has its own name, so the words are hidden from screen readers.
 */
export function Tooltip({ text, align = 'left', children }: TooltipProps) {
  return (
    <span className="group/tooltip relative inline-flex">
      {children}
      <span
        aria-hidden="true"
        className={clsx('tooltip-text', align === 'right' && 'right-0 left-auto')}
      >
        {text}
      </span>
    </span>
  );
}
