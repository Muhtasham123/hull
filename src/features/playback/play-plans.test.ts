import { createMachine } from '@/engine';
import { countShownSteps } from '@/stores/look-back';
import { useSettingsStore } from '@/stores/settings-store';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { playPlans, runClock } from './play-plans';

const NOW_MS = Date.UTC(2027, 0, 1);
const LONGER_THAN_ANY_PULL_MS = 20_000;

let stopPlaying: () => void;

function store() {
  return useWorkspaceStore.getState();
}

/** As long as the step says, as when nothing travels. */
function measureStepMs(): number {
  const { currentPlan } = store();
  return currentPlan?.steps[countShownSteps(store()) - 1]?.durationMs ?? 0;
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
  stopPlaying = playPlans({ measureStepMs });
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

  it('goes on by itself after the last explained step in step mode', () => {
    useSettingsStore.getState().setStepMode(true);
    store().submitLine('docker pull alpine');
    for (let presses = 0; presses < 20 && store().playbackStatus !== 'idle'; presses += 1) {
      vi.advanceTimersByTime(LONGER_THAN_ANY_PULL_MS);
      store().showNextStep();
    }
    expect(store().playbackStatus).toBe('idle');
    expect(store().viewedStepIndex).toBeNull();
  });

  it('gives a step as long as the machine view needs for it', () => {
    stopPlaying();
    stopPlaying = playPlans({ measureStepMs: () => measureStepMs() + 100 });
    const takenMs = submitAndMeasure('docker pull alpine');
    const steps = store().currentPlan?.steps ?? [];
    const plannedMs = steps.reduce((sum, step) => sum + step.durationMs + 100, 0);
    expect(takenMs).toBe(plannedMs);
  });

  it('pauses when the page is hidden', () => {
    store().submitLine('docker pull alpine');
    vi.advanceTimersByTime(1);
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(store().playbackStatus).toBe('paused');
    vi.restoreAllMocks();
  });

  it('plays nothing after it was stopped', () => {
    store().submitLine('docker pull alpine');
    stopPlaying();
    vi.advanceTimersByTime(LONGER_THAN_ANY_PULL_MS);
    expect(store().appliedStepCount).toBe(0);
  });
});

describe('a replay', () => {
  it('takes as long as the command did, and ends in the present', () => {
    const takenMs = submitAndMeasure('docker pull alpine');
    const { machine } = store();
    store().startReplay();
    const startMs = Date.now();
    while (store().isReplaying) {
      vi.advanceTimersToNextTimer();
    }
    const lastStepMs = store().currentPlan?.steps.at(-1)?.durationMs ?? 0;
    expect(Date.now() - startMs).toBe(takenMs + 500 - lastStepMs);
    expect(store()).toMatchObject({ viewedStepIndex: null, playbackStatus: 'idle', machine });
  });

  it('waits after each explained step in step mode', () => {
    submitAndMeasure('docker pull alpine');
    useSettingsStore.getState().setStepMode(true);
    store().startReplay();
    vi.advanceTimersByTime(LONGER_THAN_ANY_PULL_MS);
    expect(store()).toMatchObject({ isReplaying: false, viewedStepIndex: 1 });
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
