import { useProgressStore } from '@/stores/progress-store';

/**
 * A lesson without a lab has no tasks to finish, so it is complete once the student has
 * come to the end of the text.
 */
export function finishByReading(lessonId: string, endOfText: Element): void {
  function finish(): void {
    observer.disconnect();
    endOfText.removeEventListener('click', finish);
    useProgressStore.getState().markTasksDone(lessonId, [], []);
  }

  const observer = new IntersectionObserver((entries) => {
    if (entries.some(({ isIntersecting }) => isIntersecting)) {
      finish();
    }
  });
  observer.observe(endOfText);
  // The browser reports what is in view a moment later. A quick press on "Next" leaves before that.
  endOfText.addEventListener('click', finish);
}
