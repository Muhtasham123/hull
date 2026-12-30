import { z } from 'astro/zod';
import { create } from 'zustand';
import { loadSaved, removeSaved, save } from '@/lib/storage';
import type { SavedFormat } from '@/lib/storage';

/*
 * Which lessons and tasks the student finished. It is saved in this browser only
 * (08-simulator-spec.md, section 12).
 */

const KEY = 'progress';

const progressSchema = z.object({
  lessons: z.record(
    z.string(),
    z.object({ completedAtMs: z.number().nullable(), doneTaskIds: z.array(z.string()) }),
  ),
  lastLessonId: z.string().nullable(),
});

export type Progress = z.infer<typeof progressSchema>;
export type LessonProgress = Progress['lessons'][string];

const FORMAT: SavedFormat<Progress> = { version: 1, schema: progressSchema };
const NO_PROGRESS: Progress = { lessons: {}, lastLessonId: null };
const NOTHING_DONE: LessonProgress = { completedAtMs: null, doneTaskIds: [] };

/**
 * Why progress is not being saved. Damaged data is left alone until the student chooses to
 * start again, because it may be the only trace of their work.
 */
export type SaveProblem = 'blocked' | 'damaged';

interface ProgressState extends Progress {
  saveProblem: SaveProblem | null;
  /** Remembers the lesson for "Continue" on the home page. */
  openLesson: (lessonId: string) => void;
  /** Adds finished tasks. The lesson is complete once every task of its lab is done. */
  markTasksDone: (lessonId: string, taskIds: readonly string[], allTaskIds: string[]) => void;
  /** Takes the ticks away for another try. A lesson that was complete stays complete. */
  clearTasks: (lessonId: string) => void;
  /** Gives up saved data that cannot be read, and saves again from now on. */
  startAgain: () => void;
}

export const useProgressStore = create<ProgressState>()((set, get) => {
  /** Another tab may have saved something since, so each change starts from what is saved. */
  function change(makeNext: (progress: Progress) => Progress): void {
    const { saveProblem, lessons, lastLessonId } = get();
    if (saveProblem !== null) {
      set(makeNext({ lessons, lastLessonId }));
      return;
    }
    const saved = readProgress();
    if (saved.saveProblem === null) {
      const next = makeNext(saved.progress);
      set({ ...next, saveProblem: save(KEY, FORMAT, next) ? null : 'blocked' });
    } else {
      set({ ...makeNext({ lessons, lastLessonId }), saveProblem: saved.saveProblem });
    }
  }

  function changeLesson(
    lessonId: string,
    makeNext: (lesson: LessonProgress) => LessonProgress,
  ): void {
    change((progress) => ({
      ...progress,
      lessons: {
        ...progress.lessons,
        [lessonId]: makeNext(progress.lessons[lessonId] ?? NOTHING_DONE),
      },
    }));
  }

  const { progress, saveProblem } = readProgress();
  return {
    ...progress,
    saveProblem,
    openLesson: (lessonId) => {
      change((current) => ({ ...current, lastLessonId: lessonId }));
    },
    markTasksDone: (lessonId, taskIds, allTaskIds) => {
      changeLesson(lessonId, (lesson) => {
        const doneTaskIds = [...new Set([...lesson.doneTaskIds, ...taskIds])];
        const isComplete = allTaskIds.every((taskId) => doneTaskIds.includes(taskId));
        const completedAtMs = lesson.completedAtMs ?? (isComplete ? Date.now() : null);
        return { completedAtMs, doneTaskIds };
      });
    },
    clearTasks: (lessonId) => {
      changeLesson(lessonId, (lesson) => ({ ...lesson, doneTaskIds: [] }));
    },
    startAgain: () => {
      removeSaved(KEY);
      const { lessons, lastLessonId } = get();
      const isSaved = save(KEY, FORMAT, { lessons, lastLessonId });
      set({ saveProblem: isSaved ? null : 'blocked' });
    },
  };
});

function readProgress(): { progress: Progress; saveProblem: SaveProblem | null } {
  const result = loadSaved(KEY, FORMAT);
  switch (result.kind) {
    case 'loaded':
      return { progress: result.data, saveProblem: null };
    case 'missing':
      return { progress: NO_PROGRESS, saveProblem: null };
    case 'damaged':
    case 'blocked':
      return { progress: NO_PROGRESS, saveProblem: result.kind };
  }
}
