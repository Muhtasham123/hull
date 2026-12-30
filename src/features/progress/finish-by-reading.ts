import { useProgressStore } from '@/stores/progress-store';

/**
 * A lesson without a lab has no tasks to finish, so it is complete once the student has
 * come to the end of the text.
 */
export function finishByReading(lessonId: string, endOfText: Element): void {
  const observer = new IntersectionObserver((entries) => {
    if (entries.some(({ isIntersecting }) => isIntersecting)) {
      observer.disconnect();
      useProgressStore.getState().markTasksDone(lessonId, [], []);
    }
  });
  observer.observe(endOfText);
}
