import { collectAskedData } from '@/engine';
import type { EngineDataName } from '@/engine';
import { loadLab } from '@/labs/load-lab';
import { solveLab } from '@/labs/solve-lab';
import { Student } from './student';

/*
 * Which parts of the engine's data a lesson needs, such as the nginx image. The build finds it
 * by running every command of the lesson and the solution of its lab, so no list is kept by
 * hand. The page loads these parts ahead, and the size check counts them.
 */

const COMMAND = /<CommandBlock command="([^"]+)" \/>/g;

/** The commands a lesson asks the student to type, in order. */
export function readLessonCommands(mdx: string): string[] {
  return [...mdx.matchAll(COMMAND)].map((match) => match[1] ?? '');
}

export async function findLessonData(labId: string | null, mdx: string): Promise<EngineDataName[]> {
  if (labId === null) {
    return [];
  }
  const lab = await loadLab(labId);
  return collectAskedData(() => {
    const student = new Student(lab);
    for (const command of readLessonCommands(mdx)) {
      student.run(command);
    }
    solveLab(lab, Date.UTC(2027, 0, 1));
  });
}
