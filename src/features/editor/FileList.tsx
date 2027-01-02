import { useState } from 'react';
import type { SubmitEvent } from 'react';
import { findEditorTarget, listEditableFiles } from '@/engine';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { useEditorStore } from './editor-store';
import { pathFromHome } from './file-names';

function describeProblem(target: ReturnType<typeof findEditorTarget>): string | null {
  switch (target.kind) {
    case 'text':
      return null;
    case 'folder':
      return 'This is a folder. Type the name of a file.';
    case 'no-folder':
      return `The folder ${pathFromHome(target.folder)} does not exist. Make it in the shell with mkdir.`;
    case 'not-editable':
      return 'The editor opens only text files in your home folder.';
  }
}

/** The files of the simulated computer, and a field for the name of a new one. */
export function FileList() {
  const machine = useWorkspaceStore((state) => state.machine);
  const openFile = useEditorStore((state) => state.openFile);
  const [newName, setNewName] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const paths = listEditableFiles(machine);

  function handleSubmit(event: SubmitEvent): void {
    event.preventDefault();
    const name = newName.trim();
    if (name !== '') {
      const target = findEditorTarget(machine, name);
      setProblem(describeProblem(target));
      if (target.kind === 'text') {
        openFile(target.path);
      }
    }
  }

  return (
    <div className="flex flex-col gap-4 p-4">
      <p className="text-small text-muted">
        {paths.length === 0
          ? 'There are no files yet. Type a name to make one.'
          : 'Choose a file of the simulated computer, or type a name to make one.'}
      </p>
      {paths.length > 0 && (
        <ul className="border-t border-line">
          {paths.map((path) => (
            <li key={path}>
              <button
                type="button"
                className="min-h-10 w-full border-b border-line px-3 text-left font-mono text-label font-medium hover:bg-hover"
                onClick={() => {
                  openFile(path);
                }}
              >
                {pathFromHome(path)}
              </button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-2">
        <label className="flex min-w-0 flex-1 flex-col gap-1 text-small">
          Name of a new file
          <input
            value={newName}
            onChange={(event) => {
              setNewName(event.target.value);
            }}
            placeholder="app/Dockerfile"
            autoCapitalize="off"
            autoComplete="off"
            spellCheck={false}
            className="h-10 border border-line-strong bg-base px-3 font-mono text-small placeholder:text-faint"
          />
        </label>
        <button
          type="submit"
          className="h-10 shrink-0 border border-line-strong px-3 font-mono text-label font-medium hover:bg-hover"
        >
          Open
        </button>
      </form>
      <p role="status" className="text-small text-error">
        {problem}
      </p>
    </div>
  );
}
