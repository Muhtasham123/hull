import { findDoneTasks } from '@/labs/find-done-tasks';
import type { LabDefinition } from '@/labs/lab-types';
import type { Machine } from '@/engine';
import { useProgressStore } from '@/stores/progress-store';
import { useWorkspaceStore } from '@/stores/workspace-store';

/*
 * Watches the machine and ticks off the tasks of a lab. A task that was done once stays
 * done, so every step counts, also one that the next step undoes.
 */

export interface FollowedLab {
  lab: LabDefinition;
  lessonId: string;
  /** The machine when the lab began. */
  startingMachine: Machine;
}

/** Follows the lab until the returned function is called. */
export function followLab({ lab, lessonId, startingMachine }: FollowedLab): () => void {
  let seen = useWorkspaceStore.getState();

  function check(): void {
    const state = useWorkspaceStore.getState();
    const isSamePlan = state.planNumber === seen.planNumber;
    // At instant speed several steps come at once, and each of them may finish a task.
    const newSnapshots = state.snapshots.slice(isSamePlan ? seen.snapshots.length : 0);
    const isUnchanged =
      state.machine === seen.machine && state.commandRecords === seen.commandRecords;
    seen = state;
    if (isUnchanged && newSnapshots.length === 0) {
      return;
    }
    const history = state.commandRecords;
    const doneTaskIds = [...newSnapshots, state.machine].flatMap((machine) =>
      findDoneTasks(lab, { machine, startingMachine, history }),
    );
    const known = useProgressStore.getState().lessons[lessonId]?.doneTaskIds ?? [];
    const newlyDone = [...new Set(doneTaskIds)].filter((taskId) => !known.includes(taskId));
    if (newlyDone.length > 0) {
      const allTaskIds = lab.tasks.map(({ id }) => id);
      useProgressStore.getState().markTasksDone(lessonId, newlyDone, allTaskIds);
    }
  }

  return useWorkspaceStore.subscribe(check);
}
