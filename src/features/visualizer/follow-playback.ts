import type { ExecutionStep, Machine, MachineEvent } from '@/engine';
import { countShownSteps } from '@/stores/look-back';
import { useSettingsStore } from '@/stores/settings-store';
import { selectShownMachine, useWorkspaceStore } from '@/stores/workspace-store';
import { resolveMotions } from './cues/resolve-motions';
import type { Motion } from './cues/resolve-motions';
import { reduceMotion, scheduleStep } from './cues/schedule-cues';
import { useMachineViewStore } from './machine-view-store';
import { buildScene } from './scenes/build-scene';
import { findImageOfEvents, findImageOfObject } from './scenes/image-in-focus';
import { findIncomingImage } from './scenes/incoming-image';
import { SlotHistory } from './scenes/slot-history';
import type { SceneGraph, SceneId } from './visualizer-types';

/*
 * Keeps the picture in step with playback. The workspace store says which step is shown.
 * That one step gives the picture, and it already gave the shell its output, so the two
 * cannot disagree. Nothing here changes the machine.
 */

type WorkspaceState = ReturnType<typeof useWorkspaceStore.getState>;

const SCENES: readonly SceneId[] = ['overview', 'layers'];

/** What was drawn last, to find out what is new. */
interface Seen {
  planNumber: number;
  stepCount: number;
  machine: Machine;
  passedTime: WorkspaceState['passedTime'];
}

/** What happened between the last picture and this one. */
type Happening = Pick<ExecutionStep, 'events' | 'durationMs'>;

export interface PlaybackFollower {
  stop: () => void;
  openScene: (sceneId: SceneId) => void;
  selectObject: (id: string | null) => void;
  /** How long the shown step needs at 1x speed until everything has arrived. */
  measureStepMs: () => number;
}

export function followPlayback(options: { prefersReducedMotion: () => boolean }): PlaybackFollower {
  const keeper = new PictureKeeper(options.prefersReducedMotion);
  keeper.update();
  const stopListening = useWorkspaceStore.subscribe(() => {
    keeper.update();
  });
  // Nobody sees a hidden page, so its motions are over at once (section 8 of the spec).
  const handleVisibility = (): void => {
    if (document.visibilityState === 'hidden') {
      keeper.endMotions();
    }
  };
  document.addEventListener('visibilitychange', handleVisibility);
  return {
    stop: () => {
      stopListening();
      document.removeEventListener('visibilitychange', handleVisibility);
      keeper.endMotions();
    },
    openScene: (sceneId) => {
      keeper.openScene(sceneId);
    },
    selectObject: (id) => {
      keeper.selectObject(id);
    },
    measureStepMs: () => {
      // The store tells its listeners one after the other, and this may be asked first.
      keeper.update();
      return keeper.stepHoldMs;
    },
  };
}

class PictureKeeper {
  stepHoldMs = 0;
  private sceneId: SceneId = 'overview';
  private seen: Seen | null = null;
  private readonly slots = new SlotHistory();
  private imageInFocus: string | null = null;
  private motionCount = 0;
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();

  constructor(private readonly prefersReducedMotion: () => boolean) {}

  /** Draws what the store shows now. Does nothing when that is on the screen already. */
  update(): void {
    const state = useWorkspaceStore.getState();
    const { seen } = this;
    const now: Seen = {
      planNumber: state.planNumber,
      stepCount: countShownSteps(state),
      machine: selectShownMachine(state),
      passedTime: state.passedTime,
    };
    if (seen !== null && isSamePicture(seen, now)) {
      return;
    }
    this.seen = now;
    if (state.planNumber === 0) {
      this.startOver();
    }
    this.slots.follow(state);
    const happening = findHappening(state, seen);
    this.imageInFocus =
      findImageOfEvents(happening?.events ?? [], now.machine) ?? this.imageInFocus;
    if (seen !== null && now.planNumber !== seen.planNumber) {
      useMachineViewStore.setState({ sceneWithNews: null });
    }
    this.show(happening);
  }

  openScene(sceneId: SceneId): void {
    this.sceneId = sceneId;
    this.endMotions();
    useMachineViewStore.setState({ graph: this.draw(sceneId), sceneWithNews: null });
  }

  selectObject(id: string | null): void {
    const machine = selectShownMachine(useWorkspaceStore.getState());
    this.imageInFocus = findImageOfObject(id ?? '', machine) ?? this.imageInFocus;
    useMachineViewStore.setState({ selectedId: id });
  }

  endMotions(): void {
    this.timers.forEach(clearTimeout);
    this.timers.clear();
    useMachineViewStore.setState({ motions: [] });
  }

  private startOver(): void {
    this.slots.clear();
    this.imageInFocus = null;
    useMachineViewStore.setState({ selectedId: null, sceneWithNews: null });
  }

  /** Draws the new picture, with the motions that lead to it. */
  private show(happening: Happening | null): void {
    const { graph: before } = useMachineViewStore.getState();
    const after = this.draw(this.sceneId);
    this.stepHoldMs = 0;
    if (happening === null) {
      this.endMotions();
      useMachineViewStore.setState({ graph: after });
      return;
    }
    const machine = this.seen?.machine ?? selectShownMachine(useWorkspaceStore.getState());
    const { cues, holdMs } = scheduleStep(happening, { machine, before, after });
    this.stepHoldMs = holdMs;
    const { speed } = useSettingsStore.getState();
    const isReduced = this.prefersReducedMotion();
    const motions =
      speed === 'instant'
        ? []
        : resolveMotions(
            isReduced ? reduceMotion(cues) : cues,
            { machine, before, after },
            { speed, isReduced, makeId: () => this.nextMotionId() },
          );
    useMachineViewStore.setState((state) => ({
      graph: after,
      motions: [...state.motions, ...motions],
    }));
    motions.forEach((motion) => {
      this.playMotion(motion);
    });
    if (cues.length === 0) {
      this.pointToOtherScene(happening, machine);
    }
  }

  /** A step that only another scene can show puts a dot on that scene. */
  private pointToOtherScene(happening: Happening, machine: Machine): void {
    const other = SCENES.find((sceneId) => {
      if (sceneId === this.sceneId) {
        return false;
      }
      const graph = this.draw(sceneId);
      return scheduleStep(happening, { machine, before: graph, after: graph }).cues.length > 0;
    });
    if (other !== undefined) {
      useMachineViewStore.setState({ sceneWithNews: other });
    }
  }

  private playMotion({ id, delayMs, durationMs, isWaiting }: Motion): void {
    const { startMotion, removeMotion } = useMachineViewStore.getState();
    if (isWaiting) {
      this.after(delayMs, () => {
        startMotion(id);
      });
    }
    this.after(delayMs + durationMs, () => {
      removeMotion(id);
    });
  }

  private after(waitMs: number, act: () => void): void {
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      act();
    }, waitMs);
    this.timers.add(timer);
  }

  private nextMotionId(): string {
    this.motionCount += 1;
    return `motion-${String(this.motionCount)}`;
  }

  private draw(sceneId: SceneId): SceneGraph {
    const state = useWorkspaceStore.getState();
    return buildScene(selectShownMachine(state), sceneId, {
      slots: this.slots.shownBy(state),
      imageId: this.imageInFocus,
      incoming: findIncomingImage(state.currentPlan?.steps ?? [], countShownSteps(state)),
    });
  }
}

function isSamePicture(seen: Seen, now: Seen): boolean {
  return (
    seen.planNumber === now.planNumber &&
    seen.stepCount === now.stepCount &&
    seen.machine === now.machine &&
    seen.passedTime === now.passedTime
  );
}

/** The steps, or the passed time, that led to the shown picture. Null after a jump. */
function findHappening(state: WorkspaceState, seen: Seen | null): Happening | null {
  if (seen === null) {
    return null;
  }
  const steps = listNewSteps(state, seen);
  const passed: readonly MachineEvent[] =
    state.passedTime !== null && state.passedTime !== seen.passedTime
      ? state.passedTime.events
      : [];
  if (steps.length === 0 && passed.length === 0) {
    // A plan that starts has not done anything yet, so what still moves may go on.
    return state.planNumber !== seen.planNumber && state.planNumber !== 0
      ? { events: [], durationMs: 0 }
      : null;
  }
  return {
    events: [...passed, ...steps.flatMap((step) => step.events)],
    durationMs: steps.reduce((total, step) => total + step.durationMs, 0),
  };
}

function listNewSteps(state: WorkspaceState, seen: Seen): ExecutionStep[] {
  if (!state.isShownByStep || state.currentPlan === null) {
    return [];
  }
  const seenCount = state.planNumber === seen.planNumber ? seen.stepCount : 0;
  return state.currentPlan.steps.slice(seenCount, countShownSteps(state));
}
