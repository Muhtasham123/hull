import { followLab } from '@/features/lab/follow-lab';
import { playPlans, runClock } from '@/features/playback/play-plans';
import { followPlayback } from '@/features/visualizer/follow-playback';
import type { PlaybackFollower } from '@/features/visualizer/follow-playback';
import { prefersReducedMotion } from '@/features/visualizer/reduced-motion';
import type { LabDefinition } from '@/labs/lab-types';
import { keepSaved } from './open-workspace';
import type { WorkspacePurpose } from './open-workspace';

export interface RunningWorkspace {
  follower: PlaybackFollower;
  stop: () => void;
}

/** Starts everything that works in the background: playback, the clock, saving and the lab. */
export function runWorkspace(
  purpose: WorkspacePurpose,
  lab: LabDefinition | null,
): RunningWorkspace {
  const follower = followPlayback({ prefersReducedMotion });
  const stops = [
    playPlans({ measureStepMs: follower.measureStepMs }),
    runClock(),
    keepSaved(purpose),
    follower.stop,
  ];
  if (purpose.kind === 'lesson') {
    follower.openScene(purpose.sceneId);
    if (lab !== null) {
      const startingMachine = lab.createStartingMachine(Date.now());
      stops.push(followLab({ lab, lessonId: purpose.lessonId, startingMachine }));
    }
  }
  return {
    follower,
    stop: () => {
      for (const stop of stops) {
        stop();
      }
    },
  };
}
