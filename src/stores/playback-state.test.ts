import { createMachine, planLine } from '@/engine';
import type { Attachment, CommandPlan, ExecutionStep } from '@/engine';
import {
  applyAllSteps,
  applyNextStep,
  createPlaybackState,
  startInterruptPlan,
  startPlan,
} from './playback-state';
import type { PlaybackState } from './playback-state';

const NOW_MS = Date.UTC(2027, 0, 1);

function startLine(line: string): PlaybackState {
  const state = createPlaybackState(createMachine('test', NOW_MS));
  return startPlan(state, planLine(line, state.machine, NOW_MS), NOW_MS);
}

function readText(state: PlaybackState): string[] {
  return state.outputBatches.flatMap((batch) => batch.lines.map((line) => line.text));
}

function createStep(step: Partial<ExecutionStep>): ExecutionStep {
  const empty = { title: 'Step', narration: null, events: [], output: [] };
  return { ...empty, durationMs: 0, attachment: null, ...step };
}

function foreground(ignoredInterrupts: number, waitingShell: 'sh' | null = null): Attachment {
  return {
    kind: 'foreground-container',
    containerIds: ['a'],
    ignoredInterrupts,
    waitingShell,
    shownUntilMs: null,
  };
}

describe('playing a plan', () => {
  it('applies one step at a time and keeps the machine after each', () => {
    const start = startLine('docker pull alpine');
    const once = applyNextStep(start, NOW_MS);

    expect(once.appliedStepCount).toBe(1);
    expect(once.snapshots).toHaveLength(2);
    expect(Object.keys(once.machine.images)).toHaveLength(0);
    expect(start.appliedStepCount).toBe(0);
  });

  it('is idle again after the last step', () => {
    const end = applyAllSteps(startLine('docker pull alpine'), NOW_MS);

    expect(end.playbackStatus).toBe('idle');
    expect(Object.values(end.machine.images)[0]?.tags).toEqual(['alpine:latest']);
    expect(readText(end).at(-1)).toBe('docker.io/library/alpine:latest');
  });

  it('is attached when the command keeps running', () => {
    expect(applyAllSteps(startLine('docker run nginx'), NOW_MS).playbackStatus).toBe('attached');
  });

  it('never lets the clock fall behind the events that already happened', () => {
    const start = startLine('docker run -d nginx');
    const plannedMs = start.currentPlan?.steps.reduce((sum, step) => sum + step.durationMs, 0);

    expect(applyAllSteps(start, NOW_MS).clockAheadMs).toBe(plannedMs);
    expect(applyAllSteps(start, NOW_MS + 60_000).clockAheadMs).toBe(0);
  });
});

describe('a Ctrl+C that the command ignores', () => {
  const plan: CommandPlan = {
    steps: [
      createStep({ title: 'Sleep', durationMs: 5000, attachment: foreground(0, 'sh') }),
      createStep({ title: 'Print', attachment: foreground(0) }),
    ],
    exitCode: 3,
    attachment: null,
  };
  const ignored: CommandPlan = {
    steps: [createStep({ title: 'Send SIGINT', durationMs: 300 })],
    exitCode: 0,
    attachment: foreground(1),
  };

  it('goes on with what is left, for as long as it still takes', () => {
    const idle = createPlaybackState(createMachine('test', NOW_MS));
    const playing = applyNextStep(startPlan(idle, plan, NOW_MS), NOW_MS);
    const next = startInterruptPlan(playing, ignored, NOW_MS + 1000);

    expect(next.currentPlan?.exitCode).toBe(3);
    expect(next.currentPlan?.steps.map((step) => [step.title, step.durationMs])).toEqual([
      ['Send SIGINT', 300],
      ['Sleep', 3700],
      ['Print', 0],
    ]);
  });

  it('counts the press in every step, and keeps what each step says of its shell', () => {
    const idle = createPlaybackState(createMachine('test', NOW_MS));
    const playing = applyNextStep(startPlan(idle, plan, NOW_MS), NOW_MS);
    const next = startInterruptPlan(playing, ignored, NOW_MS + 1000);

    expect(next.currentPlan?.steps.slice(1).map((step) => step.attachment)).toEqual([
      foreground(1, 'sh'),
      foreground(1),
    ]);
  });
});
