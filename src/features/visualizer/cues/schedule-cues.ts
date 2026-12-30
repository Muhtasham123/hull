import type { ExecutionStep, Machine, MachineEvent } from '@/engine';
import { findRoute, measureRoute } from '../scenes/routes';
import type { AnimationCue, HighlightTone, SceneGraph } from '../visualizer-types';
import { cuesForEvent } from './cues-for-event';
import {
  APPEAR_MS,
  CHANGE_STATUS_MS,
  DISAPPEAR_MS,
  HIGHLIGHT_MS,
  SHORTEST_FILL_MS,
  travelTimeMs,
} from './motion-settings';

/*
 * When each motion of a step starts and how long it takes, at 1x speed. Motions follow each
 * other, except where things really happen at the same time, and then at most three.
 */

export interface ScheduledCue {
  cue: AnimationCue;
  startMs: number;
  durationMs: number;
}

export interface StepSchedule {
  cues: readonly ScheduledCue[];
  /**
   * How long the next step has to wait: until everything that travels has arrived. Other
   * motions may still end while the next step plays.
   */
  holdMs: number;
}

export interface StepPicture {
  machine: Machine;
  /** Before and after the step, because an object that left is only in the first. */
  before: SceneGraph;
  after: SceneGraph;
}

const MOST_AT_ONCE = 3;

/** Events that happen side by side when a step has several of them. */
const PARALLEL_EVENTS: ReadonlySet<MachineEvent['type']> = new Set([
  'trace.layer-download',
  'trace.layer-upload',
  'container.created',
  'container.started',
  'container.removed',
  'image.removed',
  'network.removed',
  'volume.removed',
] as const);

export function scheduleStep(
  step: Pick<ExecutionStep, 'events' | 'durationMs'>,
  picture: StepPicture,
): StepSchedule {
  const cues: ScheduledCue[] = [];
  let startMs = 0;
  for (const group of groupEvents(step.events)) {
    const lanes = group.map((event) =>
      scheduleLane(listVisibleCues(event, picture), startMs, step.durationMs, picture.after),
    );
    const scheduled = lanes.flat();
    cues.push(...scheduled);
    startMs = Math.max(startMs, ...scheduled.map(endOf));
  }
  const moving = cues.filter(({ cue }) => cue.kind === 'travel' || cue.kind === 'fill');
  return { cues, holdMs: Math.max(step.durationMs, ...moving.map(endOf)) };
}

/** Same-looking changes next to each other form a group of up to three. */
function groupEvents(events: readonly MachineEvent[]): MachineEvent[][] {
  const groups: MachineEvent[][] = [];
  for (const event of events) {
    const group = groups.at(-1);
    const fits =
      group?.[0]?.type === event.type &&
      group.length < MOST_AT_ONCE &&
      PARALLEL_EVENTS.has(event.type);
    if (group !== undefined && fits) {
      group.push(event);
    } else {
      groups.push([event]);
    }
  }
  return groups;
}

/** The motions of one event, one after the other. */
function scheduleLane(
  cues: readonly AnimationCue[],
  groupStartMs: number,
  stepDurationMs: number,
  graph: SceneGraph,
): ScheduledCue[] {
  let startMs = groupStartMs;
  return cues.map((cue) => {
    const durationMs = measureCue(cue, stepDurationMs - startMs, graph);
    const scheduled = { cue, startMs, durationMs };
    startMs += durationMs;
    return scheduled;
  });
}

function measureCue(cue: AnimationCue, msLeftInStep: number, graph: SceneGraph): number {
  switch (cue.kind) {
    case 'appear':
      return APPEAR_MS;
    case 'disappear':
      return DISAPPEAR_MS;
    case 'highlight':
      return HIGHLIGHT_MS;
    case 'change-status':
      return CHANGE_STATUS_MS;
    case 'fill':
      return Math.max(SHORTEST_FILL_MS, msLeftInStep);
    case 'travel':
      return travelTimeMs(measureRoute(findRoute(graph, cue.fromNodeId, cue.toNodeId) ?? []));
  }
}

/** Without the motions of what this scene does not draw. */
function listVisibleCues(event: MachineEvent, picture: StepPicture): AnimationCue[] {
  return cuesForEvent(event, picture.machine).filter((cue) => {
    if (cue.kind === 'travel') {
      return findRoute(picture.after, cue.fromNodeId, cue.toNodeId) !== null;
    }
    return hasTarget(cue.kind === 'disappear' ? picture.before : picture.after, cue.nodeId);
  });
}

function hasTarget({ nodes, edges }: SceneGraph, id: string): boolean {
  return nodes.some((node) => node.id === id) || edges.some((edge) => edge.id === id);
}

function endOf({ startMs, durationMs }: ScheduledCue): number {
  return startMs + durationMs;
}

/**
 * The same step for someone who asked for less motion. Nothing travels: the sender is
 * outlined, then the receiver. What appears, leaves, fills or changes does so at once. The
 * step keeps its time, so there is as much time to read.
 */
export function reduceMotion(cues: readonly ScheduledCue[]): ScheduledCue[] {
  return cues.flatMap(({ cue, startMs, durationMs }) => {
    if (cue.kind === 'highlight') {
      return [{ cue, startMs, durationMs }];
    }
    if (cue.kind !== 'travel') {
      return [];
    }
    const halfMs = durationMs / 2;
    const tone = cue.arrives ? 'accent' : 'error';
    return [
      { cue: outline(cue.fromNodeId, 'accent'), startMs, durationMs: halfMs },
      { cue: outline(cue.toNodeId, tone), startMs: startMs + halfMs, durationMs: halfMs },
    ];
  });
}

function outline(nodeId: string, tone: HighlightTone): AnimationCue {
  return { kind: 'highlight', nodeId, tone };
}
