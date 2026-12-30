import { useProgressStore } from '@/stores/progress-store';
import type { SaveProblem } from '@/stores/progress-store';

/*
 * Adds the student's progress to pages that were built without knowing it. Without
 * JavaScript, or without progress, the pages stay as they are.
 */

const PROBLEM_TEXTS: Readonly<Record<SaveProblem, string>> = {
  blocked:
    'Your browser does not let this site store anything, so your progress will not be saved. Everything else works.',
  damaged:
    'Your saved progress cannot be read, so new progress will not be saved. Everything else works.',
};

/** Shows a note while progress is not being saved, and takes it away when it is again. */
export function showSaveProblem(root: ParentNode): void {
  const notice = root.querySelector<HTMLElement>('[data-save-problem]');
  const text = notice?.querySelector('p');
  const startAgain = notice?.querySelector('button');
  if (!notice || !text || !startAgain) {
    return;
  }
  const update = (): void => {
    const { saveProblem } = useProgressStore.getState();
    notice.hidden = saveProblem === null;
    startAgain.hidden = saveProblem !== 'damaged';
    text.textContent = saveProblem === null ? '' : PROBLEM_TEXTS[saveProblem];
  };
  startAgain.addEventListener('click', () => {
    useProgressStore.getState().startAgain();
  });
  update();
  useProgressStore.subscribe(update);
}

/** Turns the link to the first lesson into "Continue" for someone who was here before. */
export function showContinue(link: HTMLAnchorElement): void {
  const { lastLessonId } = useProgressStore.getState();
  // The page wrote this attribute itself, from the list of lessons.
  const titles = JSON.parse(link.dataset['lessons'] ?? '{}') as Record<string, string>;
  const title = lastLessonId === null ? undefined : titles[lastLessonId];
  if (lastLessonId !== null && title !== undefined) {
    link.href = `/learn/${lastLessonId}`;
    link.textContent = `Continue: ${title}`;
  }
}

/** Marks the lessons that are finished or begun, in words. */
export function showLessonMarks(root: ParentNode): void {
  const { lessons } = useProgressStore.getState();
  for (const mark of root.querySelectorAll<HTMLElement>('[data-lesson-mark]')) {
    const lesson = lessons[mark.dataset['lessonMark'] ?? ''];
    const isBegun = lesson !== undefined && lesson.doneTaskIds.length > 0;
    if (lesson !== undefined && lesson.completedAtMs !== null) {
      mark.textContent = 'Done';
      mark.setAttribute('data-done', '');
    } else if (isBegun) {
      mark.textContent = 'Started';
    }
  }
}
