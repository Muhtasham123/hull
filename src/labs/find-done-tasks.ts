import type { LabDefinition, LabProgress } from './lab-types';

/** The IDs of the tasks whose goal the machine has reached, by whatever route. */
export function findDoneTasks(lab: LabDefinition, progress: LabProgress): string[] {
  return lab.tasks.filter((task) => task.isDone(progress)).map((task) => task.id);
}
