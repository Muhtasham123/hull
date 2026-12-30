import '@xterm/xterm/css/xterm.css';
import { useEffect, useRef, useState } from 'react';
import { Kbd } from '@/components/ui/Kbd';
import { Panel } from '@/components/ui/Panel';
import { loadTerminalFont, openTerminal } from './open-terminal';

export interface TerminalPanelProps {
  /** A command that is typed already, waiting for Enter. */
  firstLine?: string | undefined;
  /** Called before a command from the lesson text arrives, so that the shell can be shown. */
  onInsert?: () => void;
}

/** The shell: a real terminal screen, with the simulator behind it. */
export function TerminalPanel({ firstLine, onInsert }: TerminalPanelProps) {
  const elementRef = useRef<HTMLDivElement>(null);
  const onInsertRef = useRef(onInsert);
  const [isLeaving, setIsLeaving] = useState(false);

  useEffect(() => {
    onInsertRef.current = onInsert;
  }, [onInsert]);

  useEffect(() => {
    let close: (() => void) | null = null;
    let isGone = false;
    // xterm measures one letter when it opens, so the font has to be there first.
    void loadTerminalFont().then(() => {
      if (elementRef.current !== null && !isGone) {
        close = openTerminal(elementRef.current, {
          onLeavingChange: setIsLeaving,
          onInsert: () => onInsertRef.current?.(),
          firstLine: firstLine ?? null,
        });
      }
    });
    return () => {
      isGone = true;
      close?.();
    };
  }, [firstLine]);

  return (
    <Panel title="Shell" aside={<SimulatedLink />}>
      {/* The hidden text for screen readers takes its font from here. A terminal shows "->" as typed. */}
      <div className="min-h-0 flex-1 bg-void py-2 pl-4 font-mono [font-variant-ligatures:none]">
        <div ref={elementRef} className="h-full" />
      </div>
      <p className="border-t border-line px-4 py-1 text-small text-muted tall:py-2">
        <Kbd name="Tab" /> completes a command. To leave the shell, press <Kbd name="Esc" />, then{' '}
        <Kbd name="Tab" />.
        <span aria-live="polite" className="text-text">
          {isLeaving ? ' Now press Tab to leave the shell.' : ''}
        </span>
      </p>
    </Panel>
  );
}

/** Says that this is not the real thing, and leads to what that means. */
function SimulatedLink() {
  return (
    <a
      href="/about#simulated"
      className="border border-line-strong px-2 font-mono text-label font-medium text-muted hover:bg-hover hover:text-text"
    >
      Simulated
    </a>
  );
}
