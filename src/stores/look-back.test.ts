import { createMachine } from '@/engine';
import { findStepPosition } from './look-back';
import { selectShownMachine, useWorkspaceStore } from './workspace-store';

const NOW_MS = Date.UTC(2027, 0, 1);

function store() {
  return useWorkspaceStore.getState();
}

function run(line: string): void {
  store().submitLine(line);
  store().applyAllSteps();
}

function shownNumber(): string {
  const position = findStepPosition(store());
  return position === null ? 'none' : `${String(position.number)} of ${String(position.total)}`;
}

beforeEach(() => {
  store().openMachine(createMachine('test', NOW_MS));
});

describe('the step that is shown', () => {
  it('is none before the first command', () => {
    expect(shownNumber()).toBe('none');
  });

  it('counts only steps that explain something', () => {
    run('docker run -d alpine');
    const explained = store().currentPlan?.steps.filter(({ narration }) => narration !== null);
    const total = String(explained?.length);

    expect(shownNumber()).toBe(`${total} of ${total}`);
  });
});

describe('looking back', () => {
  it('goes back and forward one explained step at a time, and never changes the machine', () => {
    run('docker pull alpine');
    const { machine, outputBatches } = store();
    expect(shownNumber()).toBe('7 of 7');

    store().showPreviousStep();
    expect(shownNumber()).toBe('6 of 7');
    expect(selectShownMachine(store()).images).toEqual({});
    store().showPreviousStep();
    expect(shownNumber()).toBe('5 of 7');

    store().showNextStep();
    store().showNextStep();
    expect(shownNumber()).toBe('7 of 7');
    expect(store().viewedStepIndex).toBeNull();
    expect(store().machine).toBe(machine);
    expect(store().outputBatches).toBe(outputBatches);
  });

  it('stops at the first step', () => {
    run('docker pull alpine');
    for (let presses = 0; presses < 20; presses += 1) {
      store().showPreviousStep();
    }
    expect(shownNumber()).toBe('1 of 7');
  });

  it('pauses a command that plays', () => {
    store().submitLine('docker pull alpine');
    store().applyNextStep();
    store().applyNextStep();
    store().showPreviousStep();

    expect(store().playbackStatus).toBe('paused');
    expect(shownNumber()).toBe('1 of 7');
    store().resume();
    expect(store()).toMatchObject({ playbackStatus: 'playing', viewedStepIndex: null });
  });

  it('ends with a new command', () => {
    run('docker pull alpine');
    store().showPreviousStep();
    run('docker images');
    expect(selectShownMachine(store())).toBe(store().machine);
  });

  it('comes back to the present', () => {
    run('docker pull alpine');
    store().showPreviousStep();
    store().returnToNow();
    expect(store().viewedStepIndex).toBeNull();
  });
});

describe('the next step of a paused command', () => {
  it('plays up to the next one that explains something', () => {
    store().submitLine('docker run -d alpine');
    store().applyNextStep();
    store().pause();
    const { appliedStepCount } = store();
    store().showNextStep();

    expect(store().appliedStepCount).toBeGreaterThan(appliedStepCount);
    expect(store().playbackStatus).toBe('paused');
    expect(findStepPosition(store())?.number).toBe(2);
  });

  it('ends the command after its last step', () => {
    store().submitLine('docker run -d alpine');
    store().pause();
    for (let presses = 0; presses < 40; presses += 1) {
      store().showNextStep();
    }
    expect(store().playbackStatus).toBe('idle');
  });
});

describe('a replay', () => {
  it('shows every step again from the machine before the command', () => {
    run('docker pull alpine');
    const { machine, currentPlan, outputBatches } = store();
    store().startReplay();
    expect(selectShownMachine(store()).images).toEqual({});

    const shown = [];
    while (store().isReplaying) {
      store().showNextReplayStep();
      shown.push(store().viewedStepIndex);
    }
    expect(shown).toHaveLength(currentPlan?.steps.length ?? 0);
    expect(store().viewedStepIndex).toBeNull();
    expect(store().machine).toBe(machine);
    expect(store().outputBatches).toBe(outputBatches);
  });

  it('can be stopped and go on', () => {
    run('docker pull alpine');
    store().startReplay();
    store().showNextReplayStep();
    store().stopReplay();
    store().showNextReplayStep();
    expect(store()).toMatchObject({ isReplaying: false, viewedStepIndex: 1 });

    store().continueReplay();
    store().showNextReplayStep();
    expect(store()).toMatchObject({ isReplaying: true, viewedStepIndex: 2 });
  });

  it('needs a command that has ended', () => {
    store().startReplay();
    expect(store().isReplaying).toBe(false);
    store().submitLine('docker pull alpine');
    store().applyNextStep();
    store().startReplay();
    expect(store().isReplaying).toBe(false);
  });
});

describe('time that passes', () => {
  it('is noted, so that the picture can show what happened by itself', () => {
    vi.useFakeTimers({ now: NOW_MS });
    store().openMachine(createMachine('test', NOW_MS));
    run('docker run -d alpine sleep 5');
    expect(store().passedTime).toBeNull();
    vi.setSystemTime(NOW_MS + 60_000);
    store().passTime();

    expect(store().passedTime?.events.map(({ type }) => type)).toContain('container.exited');
    vi.useRealTimers();
  });
});
