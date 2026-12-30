import { TerminalPanel } from '@/features/terminal/TerminalPanel';
import { MachinePanel } from './MachinePanel';
import type { MachinePanelProps } from './MachinePanel';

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
        <div className="absolute inset-0">
          <TerminalPanel firstLine={firstLine} />
        </div>
      </div>
    </div>
  );
}
