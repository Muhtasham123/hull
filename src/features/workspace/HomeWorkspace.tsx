import { MachinePanel } from './MachinePanel';
import type { MachinePanelProps } from './MachinePanel';
import { ShellTile } from './ShellTile';

export interface HomeWorkspaceProps extends Omit<MachinePanelProps, 'inspector'> {
  firstLine: string;
}

/** The machine view over the shell, as part of the home page that scrolls with it. */
export function HomeWorkspace({ firstLine, openScene, selectObject }: HomeWorkspaceProps) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)]">
      <div className="h-140">
        <MachinePanel inspector="over" openScene={openScene} selectObject={selectObject} />
      </div>
      <div className="relative -mt-px h-90">
        <ShellTile firstLine={firstLine} />
      </div>
    </div>
  );
}
