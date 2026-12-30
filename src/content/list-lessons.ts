import { PLANNED_LESSONS } from '@/config/curriculum';
import { MODULES } from '@/config/modules';
import type { ModuleInfo } from '@/config/modules';

/*
 * The curriculum as the pages show it: every planned lesson, with a link once it is written.
 */

export interface ListedLesson {
  id: string;
  title: string;
  /** Null while the lesson is not written yet. */
  href: string | null;
}

export interface ListedModule extends ModuleInfo {
  /** With two digits, as in the lesson folders. */
  number: string;
  lessons: readonly ListedLesson[];
}

export function listModules(writtenIds: readonly string[]): ListedModule[] {
  return MODULES.map((module, index) => ({
    ...module,
    number: String(index + 1).padStart(2, '0'),
    lessons: PLANNED_LESSONS[module.id].map(({ id, title }) => ({
      id,
      title,
      href: writtenIds.includes(id) ? `/learn/${id}` : null,
    })),
  }));
}

/** The lessons before and after one, also when they are in another module. */
export function findNeighbours(
  lessonId: string,
  writtenIds: readonly string[],
): { previous: ListedLesson | null; next: ListedLesson | null } {
  const lessons = listModules(writtenIds).flatMap((module) => module.lessons);
  const index = lessons.findIndex(({ id }) => id === lessonId);
  if (index === -1) {
    throw new Error(`"${lessonId}" is not a planned lesson.`);
  }
  return { previous: lessons[index - 1] ?? null, next: lessons[index + 1] ?? null };
}
