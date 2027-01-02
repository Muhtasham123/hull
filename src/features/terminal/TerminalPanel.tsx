import '@xterm/xterm/css/xterm.css';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Kbd } from '@/components/ui/Kbd';
import { Panel } from '@/components/ui/Panel';
import { loadTerminalFont, openTerminal } from './open-terminal';
import type { OpenedTerminal } from './open-terminal';

export interface TerminalPanelProps {
  /** A command that is typed already, waiting for Enter. */
  firstLine?: string | undefined;
  /** Called before a command from the lesson text arrives, so that the shell can be shown. */
  onInsert?: () => void;
  /** Opens the file editor. */
  onEdit: () => void;
  /** True while the editor is in front of the shell. */
  isCovered: boolean;
}

/** The shell: a real terminal screen, with the simulator behind it. */
export function TerminalPanel({ firstLine, onInsert, onEdit, isCovered }: TerminalPanelProps) {
  const elementRef = useRef<HTMLDivElement>(null);
  const terminalRef = useRef<OpenedTerminal>(null);
  const onInsertRef = useRef(onInsert);
  const [isLeaving, setIsLeaving] = useState(false);

  useEffect(() => {
    onInsertRef.current = onInsert;
  }, [onInsert]);

  useEffect(() => {
    let isGone = false;
    // xterm measures one letter when it opens, so the font has to be there first.
    void loadTerminalFont().then(() => {
      if (elementRef.current !== null && !isGone) {
        terminalRef.current = openTerminal(elementRef.current, {
          onLeavingChange: setIsLeaving,
          onInsert: () => onInsertRef.current?.(),
          firstLine: firstLine ?? null,
        });
      }
    });
    return () => {
      isGone = true;
      terminalRef.current?.close();
      terminalRef.current = null;
    };
  }, [firstLine]);

  // The button that led back to the shell is gone, so the keyboard would be nowhere.
  const wasCoveredRef = useRef(isCovered);
  useEffect(() => {
    if (wasCoveredRef.current && !isCovered && document.activeElement === document.body) {
      terminalRef.current?.focus();
    }
    wasCoveredRef.current = isCovered;
  }, [isCovered]);

  return (
    <Panel
      title="Shell"
      aside={
        <div className="flex items-center gap-2">
          <Button label="Edit files" onPress={onEdit} />
          <SimulatedLink />
        </div>
      }
    >
      {/* The hidden text for screen readers takes its font from here. A terminal shows "->" as typed. */}
      <div className="min-h-0 flex-1 bg-void py-2 pl-4 font-mono [font-variant-ligatures:none]">
        <div ref={elementRef} className="h-full" />
      </div>
      <div className="flex items-center justify-between gap-4 border-t border-line py-1 pr-2 pl-4">
        <p className="text-small text-muted">
          <Kbd name="Tab" /> completes a command. To leave the shell, press <Kbd name="Esc" />, then{' '}
          <Kbd name="Tab" />.
          <span aria-live="polite" className="text-text">
            {isLeaving ? ' Now press Tab to leave the shell.' : ''}
          </span>
        </p>
        {/* The keyboard of a phone has no Ctrl. */}
        <Button label="Ctrl+C" onPress={() => terminalRef.current?.pressInterrupt()} />
      </div>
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
