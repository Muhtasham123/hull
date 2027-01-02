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

export interface MachinePanelProps extends Pick<PlaybackFollower, 'openScene' | 'selectObject'> {
  /**
   * Where the details of the selected object are: always below the controls, or, where there
   * is little room, over the lower part of the picture while something is selected.
   */
  inspector: 'below' | 'over';
}

/** The machine view with its controls. Its shortcuts work only while the focus is in it. */
export function MachinePanel({ inspector, openScene, selectObject }: MachinePanelProps) {
  const viewRef = useRef<HTMLDivElement>(null);
  const machine = useWorkspaceStore(selectShownMachine);
  const selectedId = useMachineViewStore((state) => state.selectedId);
  const { nodes, markers } = useMachineViewStore((state) => state.graph);
  useViewKeys(viewRef);
  useKeptFocus(viewRef);

  const details = (
    <Inspector
      machine={machine}
      selectedId={selectedId}
      nodes={nodes}
      markers={markers}
      onSelect={selectObject}
    />
  );
  return (
    <Panel title="Machine" hidesTitleOnPhone aside={<SceneTabs onOpen={openScene} />}>
      {/* A click anywhere in the view gives it the focus, and with it the shortcuts. */}
      <div
        ref={viewRef}
        tabIndex={-1}
        className="flex min-h-0 flex-1 flex-col overflow-x-clip -outline-offset-2"
      >
        {inspector === 'below' ? (
          <div className="min-h-0 flex-1">
            <MachineView onSelect={selectObject} />
          </div>
        ) : (
          <div className="relative min-h-0 flex-1">
            <MachineView onSelect={selectObject} />
            {selectedId !== null && (
              <div className="absolute inset-x-0 bottom-0 max-h-3/5 overflow-y-auto border-t border-line-strong bg-raised">
                {details}
              </div>
            )}
          </div>
        )}
        <NarrationLine />
        <ControlBar />
        {inspector === 'below' && (
          <div className="h-1/5 min-h-28 shrink-0 overflow-y-auto border-t border-line">
            {details}
          </div>
        )}
      </div>
    </Panel>
  );
}
