import type * as ProgressStoreModule from './progress-store';

const LESSON = 'foundations/first-container';
const TASKS = ['one', 'two'];

/** The store reads the browser when it is loaded, so each visit loads it again. */
async function visitSite(): Promise<(typeof ProgressStoreModule)['useProgressStore']> {
  vi.resetModules();
  return (await import('./progress-store')).useProgressStore;
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('the progress store', () => {
  it('remembers tasks, finished lessons and the last lesson', async () => {
    const first = await visitSite();
    first.getState().openLesson(LESSON);
    first.getState().markTasksDone(LESSON, ['one'], TASKS);
    expect(first.getState().lessons[LESSON]).toEqual({ completedAtMs: null, doneTaskIds: ['one'] });
    first.getState().markTasksDone(LESSON, ['two', 'one'], TASKS);

    const second = await visitSite();
    expect(second.getState()).toMatchObject({ lastLessonId: LESSON, saveProblem: null });
    expect(second.getState().lessons[LESSON]).toEqual({
      completedAtMs: expect.any(Number) as number,
      doneTaskIds: TASKS,
    });
  });

  it('keeps a finished lesson finished when its tasks are cleared for another try', async () => {
    const store = await visitSite();
    store.getState().markTasksDone(LESSON, TASKS, TASKS);
    const completedAtMs = store.getState().lessons[LESSON]?.completedAtMs;
    store.getState().clearTasks(LESSON);
    expect(store.getState().lessons[LESSON]).toEqual({ completedAtMs, doneTaskIds: [] });
  });

  it('keeps what another tab saved meanwhile', async () => {
    const here = await visitSite();
    const other = await visitSite();
    other.getState().markTasksDone('images/layers', ['one'], TASKS);
    here.getState().markTasksDone(LESSON, ['one'], TASKS);
    expect(Object.keys((await visitSite()).getState().lessons).sort()).toEqual([
      LESSON,
      'images/layers',
    ]);
  });

  it('works without saving when storage is blocked', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const store = await visitSite();
    expect(store.getState().saveProblem).toBe('blocked');
    store.getState().markTasksDone(LESSON, ['one'], TASKS);
    expect(store.getState().lessons[LESSON]?.doneTaskIds).toEqual(['one']);
    store.getState().startAgain();
    expect(store.getState().saveProblem).toBe('blocked');
  });

  it('notices when the storage is full later', async () => {
    const store = await visitSite();
    expect(store.getState().saveProblem).toBeNull();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full');
    });
    store.getState().openLesson(LESSON);
    expect(store.getState()).toMatchObject({ saveProblem: 'blocked', lastLessonId: LESSON });
  });

  it('works with damaged data, and replaces it only when asked to', async () => {
    localStorage.setItem('hull:progress', '{"version":1,"data":{"lessons":[]}}');
    const store = await visitSite();
    expect(store.getState().saveProblem).toBe('damaged');
    store.getState().markTasksDone(LESSON, ['one'], TASKS);
    expect(localStorage.getItem('hull:progress')).toContain('"lessons":[]');

    store.getState().startAgain();
    expect(store.getState().saveProblem).toBeNull();
    expect((await visitSite()).getState().lessons[LESSON]?.doneTaskIds).toEqual(['one']);
  });
});
