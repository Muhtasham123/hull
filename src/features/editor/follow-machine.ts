import type { ExecutionStep } from '@/engine';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { isUnsaved, useEditorStore } from './editor-store';

/*
 * Connects the editor with the machine: "nano notes.txt" in the shell opens a file, and a
 * command that changes an open file changes what the editor shows.
 */

type WorkspaceState = ReturnType<typeof useWorkspaceStore.getState>;

/** Works until the returned function is called. */
export function followMachine(): () => void {
  const stopListening = useWorkspaceStore.subscribe((state, previous) => {
    const editor = useEditorStore.getState();
    if (state.machineNumber !== previous.machineNumber) {
      editor.closeEverything();
      return;
    }
    if (state.failedSave !== null && state.failedSave !== previous.failedSave) {
      editor.keepFailedFile(state.failedSave.path);
    }
    if (state.machine !== previous.machine) {
      editor.readMachine(state.machine);
    }
    for (const path of listOpenedPaths(listNewSteps(state, previous))) {
      editor.openFile(path);
    }
  });
  const askBeforeLeaving = (event: BeforeUnloadEvent): void => {
    if (useEditorStore.getState().files.some(isUnsaved)) {
      // The browser then asks in its own words.
      event.preventDefault();
    }
  };
  window.addEventListener('beforeunload', askBeforeLeaving);
  return () => {
    stopListening();
    window.removeEventListener('beforeunload', askBeforeLeaving);
    useEditorStore.getState().closeEverything();
  };
}

/** The steps that were applied by this change of the store. Looking back applies none. */
function listNewSteps(state: WorkspaceState, previous: WorkspaceState): readonly ExecutionStep[] {
  const isSamePlan = state.planNumber === previous.planNumber;
  const seenCount = isSamePlan ? previous.appliedStepCount : 0;
  return state.currentPlan?.steps.slice(seenCount, state.appliedStepCount) ?? [];
}

function listOpenedPaths(steps: readonly ExecutionStep[]): string[] {
  return steps
    .flatMap((step) => step.events)
    .flatMap((event) => (event.type === 'trace.editor-opened' ? [event.path] : []));
}
