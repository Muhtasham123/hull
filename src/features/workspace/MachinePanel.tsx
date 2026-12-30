import { useRef } from 'react';
import { Panel } from '@/components/ui/Panel';
import { ControlBar } from '@/features/playback/ControlBar';
import { NarrationLine } from '@/features/playback/NarrationLine';
import { useViewKeys } from '@/features/playback/use-view-keys';
import type { PlaybackFollower } from '@/features/visualizer/follow-playback';
import { Inspector } from '@/features/visualizer/inspector/Inspector';
import { useMachineViewStore } from '@/features/visualizer/machine-view-store';
import { MachineView, SceneTabs } from '@/features/visualizer/MachineView';
import { selectShownMachine, useWorkspaceStore } from '@/stores/workspace-store';
import { useKeptFocus } from './use-kept-focus';

export type MachinePanelProps = Pick<PlaybackFollower, 'openScene' | 'selectObject'>;

/** The machine view with its controls. Its shortcuts work only while the focus is in it. */
export function MachinePanel({ openScene, selectObject }: MachinePanelProps) {
  const viewRef = useRef<HTMLDivElement>(null);
  const machine = useWorkspaceStore(selectShownMachine);
  const selectedId = useMachineViewStore((state) => state.selectedId);
  const markers = useMachineViewStore((state) => state.graph.markers);
  useViewKeys(viewRef);
  useKeptFocus(viewRef);

  return (
    <Panel title="Machine" aside={<SceneTabs onOpen={openScene} />}>
      {/* A click anywhere in the view gives it the focus, and with it the shortcuts. */}
      <div
        ref={viewRef}
        tabIndex={-1}
        className="flex min-h-0 flex-1 flex-col overflow-x-clip -outline-offset-2"
      >
        <MachineView onSelect={selectObject} />
        <NarrationLine />
        <ControlBar />
        <div className="min-h-40 flex-1 basis-0 overflow-y-auto border-t border-line">
          <Inspector
            machine={machine}
            selectedId={selectedId}
            markers={markers}
            onSelect={selectObject}
          />
        </div>
      </div>
    </Panel>
  );
}
