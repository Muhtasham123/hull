import '@xterm/xterm/css/xterm.css';
import { useEffect, useRef, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Kbd } from '@/components/ui/Kbd';
import { Panel } from '@/components/ui/Panel';
import { loadTerminalFont, openTerminal } from './open-terminal';

/** The shell: a real terminal screen, with the simulator behind it. */
export function TerminalPanel() {
  const elementRef = useRef<HTMLDivElement>(null);
  const [isLeaving, setIsLeaving] = useState(false);

  useEffect(() => {
    let close: (() => void) | null = null;
    let isGone = false;
    // xterm measures one letter when it opens, so the font has to be there first.
    void loadTerminalFont().then(() => {
      if (elementRef.current !== null && !isGone) {
        close = openTerminal(elementRef.current, { onLeavingChange: setIsLeaving });
      }
    });
    return () => {
      isGone = true;
      close?.();
    };
  }, []);

  return (
    <Panel title="Shell" aside={<Badge label="Simulated" />}>
      {/* The hidden text for screen readers takes its font from here. A terminal shows "->" as typed. */}
      <div className="min-h-0 flex-1 bg-void py-2 pl-4 font-mono [font-variant-ligatures:none]">
        <div ref={elementRef} className="h-full" />
      </div>
      <p className="border-t border-line px-4 py-2 text-small text-muted">
        <Kbd name="Tab" /> completes a command. To leave the shell, press <Kbd name="Esc" />, then{' '}
        <Kbd name="Tab" />.
        <span aria-live="polite" className="text-text">
          {isLeaving ? ' Now press Tab to leave the shell.' : ''}
        </span>
      </p>
    </Panel>
  );
}
