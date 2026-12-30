import { useProgressStore } from '@/stores/progress-store';
import { showContinue, showLessonMarks, showSaveProblem } from './show-progress';

function find<Kind extends HTMLElement>(selector: string): Kind {
  const element = document.querySelector<Kind>(selector);
  if (element === null) {
    throw new Error(`There is no ${selector}.`);
  }
  return element;
}

beforeEach(() => {
  localStorage.clear();
  useProgressStore.setState({ lessons: {}, lastLessonId: null, saveProblem: null });
});

describe('showSaveProblem', () => {
  beforeEach(() => {
    document.body.innerHTML =
      '<div data-save-problem hidden><p></p><button>Start again</button></div>';
  });

  it('says nothing while progress is saved', () => {
    showSaveProblem(document);
    expect(find('[data-save-problem]')).not.toBeVisible();
  });

  it('says that nothing is saved when storage is blocked', () => {
    useProgressStore.setState({ saveProblem: 'blocked' });
    showSaveProblem(document);
    expect(find('[data-save-problem]')).toHaveTextContent('your progress will not be saved');
    expect(find('button')).not.toBeVisible();
  });

  it('offers to start again when the saved data is damaged', () => {
    localStorage.setItem('hull:progress', 'nonsense');
    useProgressStore.setState({ saveProblem: 'damaged' });
    showSaveProblem(document);
    expect(find('p')).toHaveTextContent('will not be saved');
    find('button').click();
    expect(find('[data-save-problem]')).not.toBeVisible();
    expect(localStorage.getItem('hull:progress')).toContain('"version":1');
  });
});

describe('showContinue', () => {
  beforeEach(() => {
    document.body.innerHTML = `<a href="/learn/a/first" data-lessons='{"a/first":"First","a/next":"Next"}'>Start</a>`;
  });

  it('leaves the link alone for a new student and for a lesson that is gone', () => {
    showContinue(find('a'));
    useProgressStore.setState({ lastLessonId: 'a/gone' });
    showContinue(find('a'));
    expect(find('a')).toHaveTextContent('Start');
  });

  it('leads a returning student to the last lesson', () => {
    useProgressStore.setState({ lastLessonId: 'a/next' });
    showContinue(find('a'));
    expect(find('a')).toHaveTextContent('Continue: Next');
    expect(find('a')).toHaveAttribute('href', '/learn/a/next');
  });
});

describe('showLessonMarks', () => {
  it('marks what is done and what is begun', () => {
    document.body.innerHTML = ['a', 'b', 'c']
      .map((id) => `<span data-lesson-mark="${id}">New</span>`)
      .join('');
    useProgressStore.setState({
      lessons: {
        a: { completedAtMs: 1, doneTaskIds: [] },
        b: { completedAtMs: null, doneTaskIds: ['one'] },
      },
    });
    showLessonMarks(document);
    expect(document.body).toHaveTextContent('DoneStartedNew');
  });
});
