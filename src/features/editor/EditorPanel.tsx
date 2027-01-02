import { useEffect, useRef, useState } from 'react';
import type { ComponentType, RefObject } from 'react';
import { Button } from '@/components/ui/Button';
import { ChoiceGroup } from '@/components/ui/ChoiceGroup';
import { Kbd } from '@/components/ui/Kbd';
import { Panel } from '@/components/ui/Panel';
import { useWorkspaceStore } from '@/stores/workspace-store';
import type { CodeEditorProps } from './CodeEditor';
import { CloseQuestion } from './CloseQuestion';
import { isUnsaved, useEditorStore } from './editor-store';
import type { OpenFile } from './editor-store';
import { FileList } from './FileList';
import { nameFiles } from './file-names';

/** The editor for files of the simulated computer. It stands in front of the shell. */
export function EditorPanel() {
  const { files, activePath, askingPath, openFile, showList, saveFile, askToClose, hide } =
    useEditorStore();
  const active = files.find(({ path }) => path === activePath) ?? null;
  const names = nameFiles(files.map(({ path }) => path));
  const openFiles = files.map((file) => ({
    value: file.path,
    label: names.get(file.path) ?? file.path,
    news: isUnsaved(file) ? 'not saved' : undefined,
  }));

  const panelRef = useRef<HTMLDivElement>(null);
  useSaveKey(panelRef);

  return (
    <div ref={panelRef} className="h-full">
      <Panel title="Editor" aside={<Button label="Back to the shell" onPress={hide} />}>
        {files.length > 0 && (
          <div className="flex shrink-0 items-center gap-2 overflow-x-auto border-b border-line pr-2">
            <ChoiceGroup
              name="Open files"
              choices={openFiles}
              value={activePath ?? ''}
              onChoose={openFile}
            />
            <Button label="Open another file" onPress={showList} />
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto bg-void">
          {active === null ? (
            <FileList />
          ) : (
            <LoadedEditor file={active} name={`Text of ${names.get(active.path) ?? active.path}`} />
          )}
        </div>
        {active !== null && askingPath === active.path && (
          <CloseQuestion name={names.get(active.path) ?? active.path} path={active.path} />
        )}
        {active !== null && askingPath !== active.path && (
          <div className="flex flex-wrap items-center gap-2 border-t border-line py-1 pr-2 pl-4">
            <SaveState file={active} />
            <Button
              label="Save"
              onPress={() => {
                saveFile(active.path);
              }}
            />
            <Button
              label="Close file"
              onPress={() => {
                askToClose(active.path);
              }}
            />
          </div>
        )}
      </Panel>
    </div>
  );
}

/** Ctrl+S saves the shown file, wherever in the editor the focus is. */
function useSaveKey(panelRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const panel = panelRef.current;
    const handleKey = (event: KeyboardEvent): void => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 's') {
        return;
      }
      // Otherwise the browser would save the page.
      event.preventDefault();
      const { activePath, saveFile } = useEditorStore.getState();
      if (activePath !== null) {
        saveFile(activePath);
      }
    };
    panel?.addEventListener('keydown', handleKey);
    return () => {
      panel?.removeEventListener('keydown', handleKey);
    };
  }, [panelRef]);
}

/** Says in words whether the machine has the text that is on the screen. */
function SaveState({ file }: { file: OpenFile }) {
  const isWaiting = useWorkspaceStore((state) => file.path in state.waitingSaves);
  const failedSave = useWorkspaceStore((state) => state.failedSave);
  const hasFailed = failedSave?.path === file.path && isUnsaved(file);
  return (
    <p className="min-w-0 flex-1 text-small text-muted">
      <span role="status" className={hasFailed ? 'text-error' : 'text-text'}>
        {hasFailed ? failedSave.message : describeState(file, isWaiting)}
      </span>{' '}
      <span className="max-sm:hidden">
        <Kbd name="Ctrl" /> + <Kbd name="S" /> saves. <Kbd name="Tab" /> leaves the text.
      </span>
    </p>
  );
}

function describeState(file: OpenFile, isWaiting: boolean): string {
  if (isWaiting) {
    return 'Will be saved when the command has ended.';
  }
  if (isUnsaved(file)) {
    return 'Not saved yet.';
  }
  return file.savedText === null ? 'A new file, not saved yet.' : 'Saved.';
}

/** CodeMirror comes with the first file that is opened. */
function LoadedEditor({ file, name }: { file: OpenFile; name: string }) {
  const [CodeEditor, setCodeEditor] = useState<ComponentType<CodeEditorProps> | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [attempt, setAttempt] = useState(1);
  const isGoneRef = useRef(false);
  const editText = useEditorStore((state) => state.editText);

  useEffect(() => {
    isGoneRef.current = false;
    import('./CodeEditor').then(
      (module) => {
        if (!isGoneRef.current) {
          setCodeEditor(() => module.default);
        }
      },
      () => {
        if (!isGoneRef.current) {
          setHasFailed(true);
        }
      },
    );
    return () => {
      isGoneRef.current = true;
    };
  }, [attempt]);

  if (CodeEditor !== null) {
    return <CodeEditor path={file.path} name={name} text={file.text} onChange={editText} />;
  }
  if (!hasFailed) {
    return <p className="p-4 text-small text-muted">Loading the editor.</p>;
  }
  return (
    <div className="flex flex-col items-start gap-3 p-4">
      <p className="text-small">
        The editor could not be loaded. Check your internet connection and try again.
      </p>
      <Button
        label="Try again"
        onPress={() => {
          setHasFailed(false);
          setAttempt(attempt + 1);
        }}
      />
    </div>
  );
}
