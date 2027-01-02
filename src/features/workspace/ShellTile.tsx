import { clsx } from 'clsx';
import { EditorPanel } from '@/features/editor/EditorPanel';
import { useEditorStore } from '@/features/editor/editor-store';
import { TerminalPanel } from '@/features/terminal/TerminalPanel';
import { useWorkspaceStore } from '@/stores/workspace-store';

export interface ShellTileProps {
  firstLine?: string | undefined;
  /** Called before a command from the lesson text arrives, so that the tile can be shown. */
  onInsert?: () => void;
}

/** The shell, and in front of it the file editor while that is open. Fills its parent. */
export function ShellTile({ firstLine, onInsert }: ShellTileProps) {
  const machineNumber = useWorkspaceStore((state) => state.machineNumber);
  const { isShown, show, hide } = useEditorStore();

  function handleInsert(): void {
    hide();
    onInsert?.();
  }

  return (
    <>
      {/* The shell keeps its screen behind the editor. Invisible parts take no focus. */}
      <div className={clsx('absolute inset-0', isShown && 'invisible')}>
        <TerminalPanel
          key={machineNumber}
          firstLine={firstLine}
          onInsert={handleInsert}
          onEdit={show}
          isCovered={isShown}
        />
      </div>
      {isShown && (
        <div className="absolute inset-0">
          <EditorPanel />
        </div>
      )}
    </>
  );
}
