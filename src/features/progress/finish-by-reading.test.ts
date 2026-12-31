import { useProgressStore } from '@/stores/progress-store';
import { finishByReading } from './finish-by-reading';

/** Stands in for the browser, which jsdom does not lay out. */
class FakeObserver {
  static latest: FakeObserver | null = null;
  readonly observe = vi.fn();
  readonly disconnect = vi.fn();

  constructor(readonly report: (entries: { isIntersecting: boolean }[]) => void) {
    FakeObserver.latest = this;
  }
}

beforeEach(() => {
  localStorage.clear();
  useProgressStore.setState({ lessons: {}, lastLessonId: null, saveProblem: null });
  vi.stubGlobal('IntersectionObserver', FakeObserver);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('finishByReading', () => {
  it('completes the lesson only when the end of the text comes into view', () => {
    const end = document.createElement('nav');
    finishByReading('a/reading', end);
    const observer = FakeObserver.latest;
    expect(observer?.observe).toHaveBeenCalledWith(end);

    observer?.report([{ isIntersecting: false }]);
    expect(useProgressStore.getState().lessons).toEqual({});

    observer?.report([{ isIntersecting: true }]);
    expect(useProgressStore.getState().lessons['a/reading']?.completedAtMs).toEqual(
      expect.any(Number),
    );
    expect(observer?.disconnect).toHaveBeenCalled();
  });

  it('completes the lesson when a link at the end is pressed before the browser reports it', () => {
    const end = document.createElement('nav');
    const next = end.appendChild(document.createElement('a'));
    finishByReading('a/reading', end);
    next.click();
    expect(localStorage.getItem('hull:progress')).toContain('"completedAtMs":1');
  });
});
