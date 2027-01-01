// @vitest-environment node
import type { ExecutionStep } from '@/engine';
import { buildScene, NO_FOCUS } from '../scenes/build-scene';
import { OVERVIEW_SCENE } from '../scenes/overview-scene';
import { findIncomingImage } from '../scenes/incoming-image';
import { NO_SLOTS, updateSlots } from '../scenes/slots';
import { LinePlayer } from '../testing/play-lines';
import type { PlayedLine } from '../testing/play-lines';
import { resolveMotions } from './resolve-motions';
import { reduceMotion, scheduleStep } from './schedule-cues';
import type { ScheduledCue, StepPicture, StepSchedule } from './schedule-cues';

/** Builds the pictures before and after a step, as the view does. */
function pictureOfStep({ plan, snapshots }: PlayedLine, index: number): StepPicture {
  const [before, after] = [snapshots[index], snapshots[index + 1]];
  if (before === undefined || after === undefined) {
    throw new Error(`There is no step ${String(index)}.`);
  }
  const slots = updateSlots(NO_SLOTS, before);
  const slotsAfter = updateSlots(slots, after);
  const incoming = findIncomingImage(plan.steps, index);
  const incomingAfter = findIncomingImage(plan.steps, index + 1);
  return {
    machine: after,
    before: buildScene(before, OVERVIEW_SCENE, { ...NO_FOCUS, slots, incoming }),
    after: buildScene(after, OVERVIEW_SCENE, {
      ...NO_FOCUS,
      slots: slotsAfter,
      incoming: incomingAfter,
    }),
  };
}

function scheduleOf(played: PlayedLine, title: string): StepSchedule & { step: ExecutionStep } {
  const index = played.plan.steps.findIndex((step) => step.title === title);
  const step = played.plan.steps[index];
  if (step === undefined) {
    throw new Error(`There is no step "${title}".`);
  }
  return { ...scheduleStep(step, pictureOfStep(played, index)), step };
}

function countAtOnce(cues: readonly ScheduledCue[]): number {
  const counts = cues.map(
    ({ startMs }) =>
      cues.filter((cue) => cue.startMs <= startMs && startMs < cue.startMs + cue.durationMs).length,
  );
  return Math.max(0, ...counts);
}

const nginxRun = new LinePlayer().play('docker run -d -p 8080:80 nginx');

describe('scheduleStep', () => {
  it('downloads up to three layers side by side, each arriving before its bar fills', () => {
    const { cues, holdMs } = scheduleOf(nginxRun, 'Download layers');
    const travels = cues.filter(({ cue }) => cue.kind === 'travel');
    const fills = cues.filter(({ cue }) => cue.kind === 'fill');

    expect(travels).toHaveLength(3);
    expect(travels.map(({ startMs }) => startMs)).toEqual([0, 0, 0]);
    fills.forEach((fill, index) => {
      const travel = travels[index];
      expect(fill.startMs).toBe((travel?.startMs ?? 0) + (travel?.durationMs ?? 0));
    });
    expect(holdMs).toBeGreaterThanOrEqual(
      Math.max(...fills.map((fill) => fill.startMs + fill.durationMs)),
    );
  });

  it('never moves more than three things at once', () => {
    const player = new LinePlayer();
    const lines = [
      'docker run -d --name web-a nginx',
      'docker run -d --name web-b nginx',
      'docker run -d --name web-c nginx',
      'docker run -d --name web-d nginx',
      'docker stop a b c d',
      'docker container prune -f',
    ];
    for (const line of lines) {
      const played = player.play(line);
      played.plan.steps.forEach((step, index) => {
        expect(
          countAtOnce(scheduleStep(step, pictureOfStep(played, index)).cues),
        ).toBeLessThanOrEqual(3);
      });
    }
  });

  it('waits until what travels has arrived, even in a step that takes no time', () => {
    const player = new LinePlayer();
    player.play('docker run -d -p 8080:80 nginx');
    const { cues, holdMs, step } = scheduleOf(player.play('curl localhost:8080'), 'GET /');
    const [there, back] = cues;

    expect(step.durationMs).toBe(0);
    expect(back?.startMs).toBe(there?.durationMs);
    expect(holdMs).toBe((there?.durationMs ?? 0) + (back?.durationMs ?? 0));
  });

  it('lasts at least as long as the step', () => {
    const { holdMs, step } = scheduleOf(nginxRun, 'Create the container');
    expect(holdMs).toBe(step.durationMs);
  });

  it('gives a travel between 450 and 800 ms', () => {
    nginxRun.plan.steps.forEach((step, index) => {
      const { cues } = scheduleStep(step, pictureOfStep(nginxRun, index));
      for (const { cue, durationMs } of cues.filter((each) => each.cue.kind === 'travel')) {
        expect([cue.kind, durationMs >= 450 && durationMs <= 800]).toEqual(['travel', true]);
      }
    });
  });
});

describe('reduceMotion', () => {
  it('outlines the sender and then the receiver, in the same time', () => {
    const { cues } = scheduleOf(nginxRun, 'Read the manifest');
    const [travel] = cues;
    const reduced = reduceMotion(cues);

    expect(reduced.map(({ cue }) => cue)).toEqual([
      { kind: 'highlight', nodeId: 'daemon', tone: 'accent' },
      { kind: 'highlight', nodeId: 'registry:docker.io', tone: 'accent' },
    ]);
    expect(reduced[1]?.startMs).toBe((travel?.durationMs ?? 0) / 2);
    expect(reduced[1]?.durationMs).toBe((travel?.durationMs ?? 0) / 2);
  });

  it('leaves nothing that moves', () => {
    nginxRun.plan.steps.forEach((step, index) => {
      const { cues } = scheduleStep(step, pictureOfStep(nginxRun, index));
      expect(reduceMotion(cues).every(({ cue }) => cue.kind === 'highlight')).toBe(true);
    });
  });
});

describe('resolveMotions', () => {
  let count = 0;
  const options = {
    speed: 2,
    isReduced: false,
    makeId: () => {
      count += 1;
      return `motion-${String(count)}`;
    },
  };

  it('divides all times by the speed and gives every motion its own ID', () => {
    const index = nginxRun.plan.steps.findIndex(({ title }) => title === 'Download layers');
    const step = nginxRun.plan.steps[index];
    if (step === undefined) {
      throw new Error('There is no download.');
    }
    const picture = pictureOfStep(nginxRun, index);
    const { cues } = scheduleStep(step, picture);
    const motions = resolveMotions(cues, picture, options);

    expect(motions.map(({ durationMs }) => durationMs)).toEqual(
      cues.map(({ durationMs }) => durationMs / 2),
    );
    expect(new Set(motions.map(({ id }) => id)).size).toBe(motions.length);
  });

  it('remembers what a removed container looked like', () => {
    const player = new LinePlayer();
    player.play('docker run --name old alpine');
    const played = player.play('docker rm old');
    const index = played.plan.steps.findIndex((step) =>
      step.events.some(({ type }) => type === 'container.removed'),
    );
    const step = played.plan.steps[index];
    if (step === undefined) {
      throw new Error('Nothing was removed.');
    }
    const picture = pictureOfStep(played, index);
    const motions = resolveMotions(scheduleStep(step, picture).cues, picture, options);

    expect(motions).toMatchObject([{ kind: 'disappear-node', node: { label: 'old' } }]);
  });
});
