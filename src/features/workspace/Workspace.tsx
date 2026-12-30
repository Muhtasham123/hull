import { useEffect } from 'react';
import { createMachine } from '@/engine';
import { playPlans, runClock } from '@/features/playback/play-plans';
import { TerminalPanel } from '@/features/terminal/TerminalPanel';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { WorkspaceProblem } from './WorkspaceProblem';

export interface WorkspaceProps {
  /** Decides which IDs the machine makes up, so that two labs never look the same. */
  seed: string;
}

/** Puts the panels together and keeps the simulated machine running. */
export function Workspace({ seed }: WorkspaceProps) {
  const hasCrashed = useWorkspaceStore((state) => state.hasCrashed);

  useEffect(() => {
    useWorkspaceStore.getState().openMachine(createMachine(seed, Date.now()));
    const stopPlaying = playPlans();
    const stopClock = runClock();
    return () => {
      stopPlaying();
      stopClock();
    };
  }, [seed]);

  function handleReset(): void {
    useWorkspaceStore.getState().openMachine(createMachine(seed, Date.now()));
  }

  return hasCrashed ? <WorkspaceProblem onReset={handleReset} /> : <TerminalPanel />;
}
