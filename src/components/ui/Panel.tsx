import type { ReactNode } from 'react';

export interface PanelProps {
  title: string;
  /** Small things at the right end of the title bar, such as a badge. */
  aside?: ReactNode;
  children: ReactNode;
}

/**
 * A main panel of the workspace: a flat plate with a title bar and one cut corner. The edge is
 * the plate behind it, one pixel larger, because the cut would leave a gap in a border.
 */
export function Panel({ title, aside, children }: PanelProps) {
  return (
    <section aria-label={title} className="h-full bg-line p-px notched focus-within:bg-line-strong">
      <div className="flex h-full min-h-0 flex-col bg-base notched">
        <header className="flex h-10 shrink-0 items-center justify-between border-b border-line pr-6 pl-4">
          <h2 className="font-mono text-label font-medium">{title}</h2>
          {aside}
        </header>
        {children}
      </div>
    </section>
  );
}
