import { createMachine, findDataOfMachine } from '@/engine';
import type { EngineDataName, Machine } from '@/engine';
import { loadLab } from '@/labs/load-lab';
import type { LabDefinition } from '@/labs/lab-types';
import type { SceneId } from '@/features/visualizer/visualizer-types';
import { askWithData, loadEngineData } from '@/stores/load-engine-data';
import { loadSavedLab, saveLab } from '@/stores/saved-labs';
import { readNowMs, selectMachineToKeep, useWorkspaceStore } from '@/stores/workspace-store';

/*
 * Which machine a page opens, and where it is kept between visits.
 */

/** What the workspace is for. The page passes it as plain data. */
export type WorkspacePurpose =
  | {
      kind: 'lesson';
      lessonId: string;
      labId: string | null;
      sceneId: SceneId;
      /** What the commands of the lesson need. It is loaded ahead, so that none of them waits. */
      dataNames: readonly EngineDataName[];
    }
  | { kind: 'playground' }
  /** The home page shows what the site does. Its machine is new on every visit. */
  | { kind: 'home'; firstLine: string };

const SAVE_DELAY_MS = 500;

/** Opens the saved machine, or a new one. Returns the lab when the lesson has one. */
export async function openWorkspace(purpose: WorkspacePurpose): Promise<LabDefinition | null> {
  const hasLab = purpose.kind === 'lesson' && purpose.labId !== null;
  const lab = hasLab ? await loadLab(purpose.labId ?? '') : null;
  const saveName = findSaveName(purpose);
  const saved = saveName === null ? null : loadSavedLab(saveName);
  // A reset makes this machine again, and then nothing may have to be loaded.
  const newMachine = await askWithData(() => createNewMachine(purpose, lab));
  if (saved === null) {
    useWorkspaceStore.getState().openMachine(newMachine);
  } else {
    await loadEngineData(findDataOfMachine(saved.machine));
    useWorkspaceStore.getState().openMachine(saved.machine, {
      commandHistory: saved.commandHistory,
      clockAheadMs: Math.max(0, saved.savedAtMs - Date.now()),
    });
  }
  if (purpose.kind === 'lesson') {
    loadAhead(purpose.dataNames);
  }
  return lab;
}

/** A failure does not matter here: the command that needs the data tries again and says so. */
function loadAhead(dataNames: readonly EngineDataName[]): void {
  loadEngineData(dataNames).catch(() => undefined);
}

export function openNewMachine(purpose: WorkspacePurpose, lab: LabDefinition | null): void {
  useWorkspaceStore.getState().openMachine(createNewMachine(purpose, lab));
}

function createNewMachine(purpose: WorkspacePurpose, lab: LabDefinition | null): Machine {
  const nowMs = Date.now();
  const seed = findSaveName(purpose) ?? purpose.kind;
  return lab?.createStartingMachine(nowMs) ?? createMachine(seed, nowMs);
}

/** The name the machine is saved under. Null when it is not saved. */
function findSaveName(purpose: WorkspacePurpose): string | null {
  switch (purpose.kind) {
    case 'lesson':
      return purpose.labId ?? purpose.lessonId;
    case 'playground':
      return 'playground';
    case 'home':
      return null;
  }
}

/** Saves the machine a moment after each change, until the returned function is called. */
export function keepSaved(purpose: WorkspacePurpose): () => void {
  const name = findSaveName(purpose);
  if (name === null) {
    return () => undefined;
  }
  let timer: ReturnType<typeof setTimeout> | null = null;

  function saveNow(labName: string): void {
    if (timer === null) {
      return;
    }
    clearTimeout(timer);
    timer = null;
    const state = useWorkspaceStore.getState();
    // The machine may be the reason our code failed, so it must not come back.
    if (!state.hasCrashed) {
      saveLab(labName, {
        machine: selectMachineToKeep(state),
        commandHistory: [...state.commandHistory],
        savedAtMs: readNowMs(state),
      });
    }
  }

  const handleLeaving = (): void => {
    saveNow(name);
  };
  const stopListening = useWorkspaceStore.subscribe((state, previous) => {
    const isChanged =
      state.machine !== previous.machine ||
      state.waitingSaves !== previous.waitingSaves ||
      state.commandHistory !== previous.commandHistory;
    if (isChanged) {
      timer ??= setTimeout(handleLeaving, SAVE_DELAY_MS);
    }
  });
  window.addEventListener('pagehide', handleLeaving);
  return () => {
    stopListening();
    window.removeEventListener('pagehide', handleLeaving);
    handleLeaving();
  };
}
