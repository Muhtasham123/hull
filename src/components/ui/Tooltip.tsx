import type { ReactNode } from 'react';

export interface TooltipProps {
  text: string;
  children: ReactNode;
}

/**
 * Shows a few words over a control, a moment after the pointer or the focus reaches it. The
 * control has its own name, so the words are hidden from screen readers.
 */
export function Tooltip({ text, children }: TooltipProps) {
  return (
    <span className="group/tooltip relative inline-flex">
      {children}
      <span aria-hidden="true" className="tooltip-text">
        {text}
      </span>
    </span>
  );
}
