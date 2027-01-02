import { create } from 'zustand';
import { readEditedFile } from '@/engine';
import type { Machine } from '@/engine';
import { useWorkspaceStore } from '@/stores/workspace-store';

/*
 * The files that are open in the editor. The saved text lives in the machine, as everything
 * the shell can see does. Here is only what the student typed since.
 */

export interface OpenFile {
  path: string;
  text: string;
  /** The text in the file when it was last read or saved. Null when there is no such file. */
  savedText: string | null;
  /** "Save and close" waits for a playing command, because only then it is saved. */
  closesWhenSaved: boolean;
}

interface EditorState {
  files: readonly OpenFile[];
  /** The file that is shown. Null shows the list from which a file is opened. */
  activePath: string | null;
  /** True while the editor is in front of the shell. */
  isShown: boolean;
  /** The file with unsaved text that the student wants to close. */
  askingPath: string | null;

  show: () => void;
  hide: () => void;
  openFile: (path: string) => void;
  /** Shows the list of files, from which another one is opened. */
  showList: () => void;
  editText: (path: string, text: string) => void;
  saveFile: (path: string) => void;
  /** Closes the file, after a question when its text is not saved. */
  askToClose: (path: string) => void;
  keepOpen: () => void;
  closeFile: (path: string) => void;
  saveAndClose: (path: string) => void;
  closeEverything: () => void;
  /** Compares the open files with the machine, after something changed there. */
  readMachine: (machine: Machine) => void;
  /** A save did not work, so the file stays open. */
  keepFailedFile: (path: string) => void;
}

const NOTHING_OPEN = { files: [], activePath: null, isShown: false, askingPath: null };

export function isUnsaved({ text, savedText }: OpenFile): boolean {
  return text !== (savedText ?? '');
}

export const useEditorStore = create<EditorState>()((set, get) => {
  function changeFile(path: string, change: Partial<OpenFile>): void {
    set(({ files }) => ({
      files: files.map((file) => (file.path === path ? { ...file, ...change } : file)),
    }));
  }

  return {
    ...NOTHING_OPEN,
    show: () => {
      set({ isShown: true });
    },
    hide: () => {
      set({ isShown: false });
    },
    openFile: (path) => {
      const isOpen = get().files.some((file) => file.path === path);
      const savedText = readEditedFile(useWorkspaceStore.getState().machine, path);
      const file: OpenFile = { path, text: savedText ?? '', savedText, closesWhenSaved: false };
      set(({ files }) => ({
        files: isOpen ? files : [...files, file],
        activePath: path,
        isShown: true,
        askingPath: null,
      }));
    },
    showList: () => {
      set({ activePath: null, askingPath: null });
    },
    editText: (path, text) => {
      changeFile(path, { text, closesWhenSaved: false });
    },
    saveFile: (path) => {
      const file = get().files.find((candidate) => candidate.path === path);
      if (file === undefined) {
        return;
      }
      const text = withLastNewline(file.text);
      changeFile(path, { text });
      useWorkspaceStore.getState().saveFile(path, text);
    },
    askToClose: (path) => {
      const file = get().files.find((candidate) => candidate.path === path);
      if (file !== undefined && isUnsaved(file)) {
        set({ askingPath: path });
      } else {
        get().closeFile(path);
      }
    },
    keepOpen: () => {
      set({ askingPath: null });
    },
    closeFile: (path) => {
      set((state) => withoutFiles(state, [path]));
    },
    saveAndClose: (path) => {
      changeFile(path, { closesWhenSaved: true });
      set({ askingPath: null });
      get().saveFile(path);
    },
    closeEverything: () => {
      set(NOTHING_OPEN);
    },
    readMachine: (machine) => {
      const files = get().files.map((file) => compareWithMachine(file, machine));
      const isChanged = files.some((file, index) => file !== get().files[index]);
      if (isChanged) {
        const done = files.filter((file) => file.closesWhenSaved && !isUnsaved(file));
        set((state) =>
          withoutFiles(
            { ...state, files },
            done.map(({ path }) => path),
          ),
        );
      }
    },
    keepFailedFile: (path) => {
      changeFile(path, { closesWhenSaved: false });
    },
  };
});

/** As nano and vim do. Without it, the prompt would follow the last line of "cat". */
function withLastNewline(text: string): string {
  return text === '' || text.endsWith('\n') ? text : `${text}\n`;
}

/** A command may have changed the file too. What the student typed since is never replaced. */
function compareWithMachine(file: OpenFile, machine: Machine): OpenFile {
  const savedText = readEditedFile(machine, file.path);
  if (savedText === file.savedText) {
    return file;
  }
  const text = isUnsaved(file) || savedText === null ? file.text : savedText;
  return { ...file, savedText, text };
}

function withoutFiles(
  state: Pick<EditorState, 'files' | 'activePath' | 'isShown' | 'askingPath'>,
  closedPaths: readonly string[],
): Partial<EditorState> {
  const files = state.files.filter(({ path }) => !closedPaths.includes(path));
  const isActiveClosed = state.activePath !== null && closedPaths.includes(state.activePath);
  return {
    files,
    activePath: isActiveClosed ? (files.at(-1)?.path ?? null) : state.activePath,
    // After the last file there is nothing to edit, so the shell is back.
    isShown: state.isShown && !(isActiveClosed && files.length === 0),
    askingPath:
      state.askingPath !== null && closedPaths.includes(state.askingPath) ? null : state.askingPath,
  };
}
