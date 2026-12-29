import { createMachine } from '@/engine';
import { useSettingsStore } from '@/stores/settings-store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { playPlans, runClock } from './play-plans';

const NOW_MS = Date.UTC(2027, 0, 1);
const LONGER_THAN_ANY_PULL_MS = 20_000;

let stopPlaying: () => void;

function store() {
  return useWorkspaceStore.getState();
}

function submitAndMeasure(line: string): number {
  store().submitLine(line);
  const startMs = Date.now();
  while (store().playbackStatus === 'playing') {
    vi.advanceTimersToNextTimer();
  }
  return Date.now() - startMs;
}

beforeEach(() => {
  vi.useFakeTimers({ now: NOW_MS });
  useSettingsStore.setState({ speed: 1, isStepMode: false });
  store().openMachine(createMachine('test', NOW_MS));
  stopPlaying = playPlans();
});

afterEach(() => {
  stopPlaying();
  vi.useRealTimers();
});

describe('playPlans', () => {
  it('waits as long as each step says', () => {
    const takenMs = submitAndMeasure('docker pull alpine');
    const plannedMs = store().currentPlan?.steps.reduce((sum, step) => sum + step.durationMs, 0);
    expect(takenMs).toBe(plannedMs);
  });

  it('plays twice as fast at 2x', () => {
    const normalMs = submitAndMeasure('docker pull alpine');
    store().openMachine(createMachine('test', NOW_MS));
    useSettingsStore.getState().setSpeed(2);
    expect(submitAndMeasure('docker pull alpine')).toBe(normalMs / 2);
  });

  it('reaches the same machine at instant speed, without waiting', () => {
    submitAndMeasure('docker run -d --name web nginx');
    const { machine } = store();
    store().openMachine(createMachine('test', NOW_MS));
    vi.setSystemTime(NOW_MS);
    useSettingsStore.getState().setSpeed('instant');
    expect(submitAndMeasure('docker run -d --name web nginx')).toBe(0);
    expect(store().machine).toEqual(machine);
  });

  it('stops when paused and goes on when asked', () => {
    store().submitLine('docker pull alpine');
    vi.advanceTimersByTime(1);
    store().pause();
    const { appliedStepCount } = store();
    vi.advanceTimersByTime(LONGER_THAN_ANY_PULL_MS);
    expect(store().appliedStepCount).toBe(appliedStepCount);

    store().resume();
    vi.advanceTimersByTime(LONGER_THAN_ANY_PULL_MS);
    expect(store().playbackStatus).toBe('idle');
  });

  it('waits after each explained step in step mode', () => {
    useSettingsStore.getState().setStepMode(true);
    store().submitLine('docker pull alpine');
    vi.advanceTimersByTime(LONGER_THAN_ANY_PULL_MS);
    expect(store()).toMatchObject({ playbackStatus: 'paused', appliedStepCount: 1 });
  });

  it('plays nothing after it was stopped', () => {
    store().submitLine('docker pull alpine');
    stopPlaying();
    vi.advanceTimersByTime(LONGER_THAN_ANY_PULL_MS);
    expect(store().appliedStepCount).toBe(0);
  });
});

describe('runClock', () => {
  function showPage(visibilityState: DocumentVisibilityState): void {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(visibilityState);
    document.dispatchEvent(new Event('visibilitychange'));
  }

  function isNapOver(): boolean {
    return Object.values(store().machine.containers)[0]?.status === 'exited';
  }

  it('lets time pass once a second, but only while the page is visible', () => {
    submitAndMeasure('docker run -d alpine sleep 5');
    const stopClock = runClock();
    showPage('hidden');
    vi.advanceTimersByTime(10_000);
    expect(isNapOver()).toBe(false);

    showPage('visible');
    expect(isNapOver()).toBe(true);
    stopClock();
    vi.restoreAllMocks();
  });
});
