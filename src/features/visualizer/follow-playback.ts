import type { ExecutionStep, Machine, MachineEvent } from '@/engine';
import { countShownSteps } from '@/stores/look-back';
import { useSettingsStore } from '@/stores/settings-store';
import { selectShownMachine, useWorkspaceStore } from '@/stores/workspace-store';
import { findSceneWithNews } from './cues/find-scene-with-news';
import { resolveMotions } from './cues/resolve-motions';
import type { Motion } from './cues/resolve-motions';
import { reduceMotion, scheduleStep } from './cues/schedule-cues';
import { useMachineViewStore } from './machine-view-store';
import { BuildHistory } from './scenes/build-history';
import { buildScene } from './scenes/draw-scene';
import type { Scene } from './scenes/draw-scene';
import { findImageOfEvents, findImageOfObject } from './scenes/image-in-focus';
import { findIncomingImage } from './scenes/incoming-image';
import { loadScene } from './scenes/load-scene';
import { SlotHistory } from './scenes/slot-history';
import type { SceneGraph, SceneId } from './visualizer-types';

/*
 * Keeps the picture in step with playback. The workspace store says which step is shown.
 * That one step gives the picture, and it already gave the shell its output, so the two
 * cannot disagree. Nothing here changes the machine.
 */

type WorkspaceState = ReturnType<typeof useWorkspaceStore.getState>;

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
  /** Shows another scene as soon as it is loaded. */
  openScene: (sceneId: SceneId) => void;
  selectObject: (id: string | null) => void;
  /** How long the shown step needs at 1x speed until everything has arrived. */
  measureStepMs: () => number;
}

export interface FollowOptions {
  /** The scene to start with. */
  scene: Scene;
  prefersReducedMotion: () => boolean;
}

export function followPlayback(options: FollowOptions): PlaybackFollower {
  const keeper = new PictureKeeper(options.scene, options.prefersReducedMotion);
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
      // Without a connection the picture stays as it is, and the tab can be pressed again.
      keeper.openScene(sceneId).catch(reportError);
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
  /** The scene that was asked for last, which may still be loading. */
  private wantedSceneId: SceneId;
  private seen: Seen | null = null;
  private readonly slots = new SlotHistory();
  private readonly builds = new BuildHistory();
  private imageInFocus: string | null = null;
  private motionCount = 0;
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();

  constructor(
    private scene: Scene,
    private readonly prefersReducedMotion: () => boolean,
  ) {
    this.wantedSceneId = scene.id;
  }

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
    this.builds.follow(state);
    const happening = findHappening(state, seen);
    // A jump to the end of a command has no motions, but the picture is about its image too.
    const newEvents = happening?.events ?? listNewSteps(state, seen).flatMap((step) => step.events);
    this.imageInFocus = findImageOfEvents(newEvents, now.machine) ?? this.imageInFocus;
    if (seen !== null && now.planNumber !== seen.planNumber) {
      useMachineViewStore.setState({ sceneWithNews: null });
    }
    this.show(happening);
  }

  async openScene(sceneId: SceneId): Promise<void> {
    this.wantedSceneId = sceneId;
    const scene = await loadScene(sceneId);
    if (this.wantedSceneId !== sceneId) {
      return;
    }
    this.scene = scene;
    this.endMotions();
    useMachineViewStore.setState({ graph: this.draw(), sceneWithNews: null });
  }

  selectObject(id: string | null): void {
    const machine = selectShownMachine(useWorkspaceStore.getState());
    const image = findImageOfObject(id ?? '', machine) ?? this.imageInFocus;
    useMachineViewStore.setState({ selectedId: id });
    if (image !== this.imageInFocus) {
      this.imageInFocus = image;
      this.endMotions();
      useMachineViewStore.setState({ graph: this.draw() });
    }
  }

  endMotions(): void {
    this.timers.forEach(clearTimeout);
    this.timers.clear();
    useMachineViewStore.setState({ motions: [] });
  }

  private startOver(): void {
    this.slots.clear();
    this.builds.clear();
    this.imageInFocus = null;
    useMachineViewStore.setState({ selectedId: null, sceneWithNews: null });
  }

  /** Draws the new picture, with the motions that lead to it. */
  private show(happening: Happening | null): void {
    const { graph: before } = useMachineViewStore.getState();
    const after = this.draw();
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
      this.pointToOtherScene(happening.events, machine);
    }
  }

  /** A step that only another scene can show puts a dot on that scene. */
  private pointToOtherScene(events: readonly MachineEvent[], machine: Machine): void {
    const other = findSceneWithNews(events, machine, this.scene.id);
    if (other !== null) {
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

  private draw(): SceneGraph {
    const state = useWorkspaceStore.getState();
    return buildScene(selectShownMachine(state), this.scene, {
      slots: this.slots.shownBy(state),
      imageId: this.imageInFocus,
      incoming: findIncomingImage(state.currentPlan?.steps ?? [], countShownSteps(state)),
      build: this.builds.shownAt(countShownSteps(state)),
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
  const steps = state.isShownByStep ? listNewSteps(state, seen) : [];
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

/** The steps since the last picture, also those that were jumped over. */
function listNewSteps(state: WorkspaceState, seen: Seen | null): ExecutionStep[] {
  if (state.currentPlan === null) {
    return [];
  }
  const seenCount = state.planNumber === seen?.planNumber ? seen.stepCount : 0;
  return state.currentPlan.steps.slice(seenCount, countShownSteps(state));
}
