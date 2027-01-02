import { followMachine } from '@/features/editor/follow-machine';
import { followLab } from '@/features/lab/follow-lab';
import { playPlans, runClock } from '@/features/playback/play-plans';
import { followPlayback } from '@/features/visualizer/follow-playback';
import type { PlaybackFollower } from '@/features/visualizer/follow-playback';
import { prefersReducedMotion } from '@/features/visualizer/reduced-motion';
import type { Scene } from '@/features/visualizer/scenes/build-scene';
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
  scene: Scene,
): RunningWorkspace {
  const follower = followPlayback({ scene, prefersReducedMotion });
  const stops = [
    playPlans({ measureStepMs: follower.measureStepMs }),
    runClock(),
    keepSaved(purpose),
    followMachine(),
    follower.stop,
  ];
  if (purpose.kind === 'lesson' && lab !== null) {
    const startingMachine = lab.createStartingMachine(Date.now());
    stops.push(followLab({ lab, lessonId: purpose.lessonId, startingMachine }));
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
