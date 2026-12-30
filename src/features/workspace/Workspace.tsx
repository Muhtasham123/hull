import { useEffect, useRef } from 'react';
import { createMachine } from '@/engine';
import { playPlans, runClock } from '@/features/playback/play-plans';
import { TerminalPanel } from '@/features/terminal/TerminalPanel';
import { followPlayback } from '@/features/visualizer/follow-playback';
import type { PlaybackFollower } from '@/features/visualizer/follow-playback';
import { prefersReducedMotion } from '@/features/visualizer/reduced-motion';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { MachinePanel } from './MachinePanel';
import { WorkspaceProblem } from './WorkspaceProblem';

export interface WorkspaceProps {
  /** Decides which IDs the machine makes up, so that two labs never look the same. */
  seed: string;
}

/** Puts the panels together and keeps the simulated machine running. */
export function Workspace({ seed }: WorkspaceProps) {
  const hasCrashed = useWorkspaceStore((state) => state.hasCrashed);
  const followerRef = useRef<PlaybackFollower | null>(null);

  useEffect(() => {
    useWorkspaceStore.getState().openMachine(createMachine(seed, Date.now()));
    const follower = followPlayback({ prefersReducedMotion });
    followerRef.current = follower;
    const stopPlaying = playPlans({ measureStepMs: follower.measureStepMs });
    const stopClock = runClock();
    return () => {
      stopPlaying();
      stopClock();
      follower.stop();
    };
  }, [seed]);

  function handleReset(): void {
    useWorkspaceStore.getState().openMachine(createMachine(seed, Date.now()));
  }

  if (hasCrashed) {
    return <WorkspaceProblem onReset={handleReset} />;
  }
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-y-4 lg:grid-cols-[minmax(37.25rem,1fr)_minmax(0,1fr)]">
      <MachinePanel
        openScene={(sceneId) => followerRef.current?.openScene(sceneId)}
        selectObject={(id) => followerRef.current?.selectObject(id)}
      />
      {/* The shell measures the room it has, so it must not decide about it. */}
      <div className="relative h-110 lg:h-auto">
        <div className="absolute inset-0">
          <TerminalPanel />
        </div>
      </div>
    </div>
  );
}
