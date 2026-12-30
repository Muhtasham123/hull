import { useEffect, useRef, useState } from 'react';
import { loadScene } from '@/features/visualizer/scenes/load-scene';
import type { LabDefinition } from '@/labs/lab-types';
import { useProgressStore } from '@/stores/progress-store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { HomeWorkspace } from './HomeWorkspace';
import { openNewMachine, openWorkspace } from './open-workspace';
import type { WorkspacePurpose } from './open-workspace';
import { runWorkspace } from './run-workspace';
import type { RunningWorkspace } from './run-workspace';
import { TiledWorkspace } from './TiledWorkspace';
import { WorkspaceProblem } from './WorkspaceProblem';

export interface WorkspaceProps {
  purpose: WorkspacePurpose;
}

/** Undefined until the lab is loaded, and null when there is none. */
type LoadedLab = LabDefinition | null | undefined;

/** The one interactive part of a page: shell, machine view and tasks. */
export function Workspace({ purpose }: WorkspaceProps) {
  const [lab, setLab] = useState<LoadedLab>(undefined);
  const [hasLoadFailed, setHasLoadFailed] = useState(false);
  const hasCrashed = useWorkspaceStore((state) => state.hasCrashed);
  const runningRef = useRef<RunningWorkspace | null>(null);

  useEffect(() => {
    let isGone = false;
    const sceneId = purpose.kind === 'lesson' ? purpose.sceneId : 'overview';
    Promise.all([openWorkspace(purpose), loadScene(sceneId)])
      .then(([openedLab, scene]) => {
        if (!isGone) {
          runningRef.current = runWorkspace(purpose, openedLab, scene);
          setLab(openedLab);
        }
      })
      .catch((error: unknown) => {
        setHasLoadFailed(true);
        reportError(error);
      });
    return () => {
      isGone = true;
      runningRef.current?.stop();
    };
  }, [purpose]);

  function handleReset(): void {
    if (purpose.kind === 'lesson') {
      useProgressStore.getState().clearTasks(purpose.lessonId);
    }
    openNewMachine(purpose, lab ?? null);
  }

  if (hasLoadFailed) {
    return <LoadingNote text="The shell could not be loaded. Reload the page to try again." />;
  }
  if (lab === undefined) {
    return <LoadingNote text="Starting the simulated shell." />;
  }
  if (hasCrashed) {
    return <WorkspaceProblem onReset={handleReset} />;
  }
  const viewActions = {
    openScene: (...[sceneId]: Parameters<RunningWorkspace['follower']['openScene']>) =>
      runningRef.current?.follower.openScene(sceneId),
    selectObject: (id: string | null) => runningRef.current?.follower.selectObject(id),
  };
  return purpose.kind === 'home' ? (
    <HomeWorkspace {...viewActions} firstLine={purpose.firstLine} />
  ) : (
    <TiledWorkspace {...viewActions} purpose={purpose} lab={lab} onReset={handleReset} />
  );
}

function LoadingNote({ text }: { text: string }) {
  return <p className="h-full border border-line bg-void p-4 text-small text-muted">{text}</p>;
}
