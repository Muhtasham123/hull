import { findNode, findRoute, placeTravelLabel } from '../scenes/routes';
import type { Point } from '../scenes/routes';
import type { Box, HighlightTone, SceneGraph, SceneNode, TravelPayload } from '../visualizer-types';
import type { ScheduledCue, StepPicture } from './schedule-cues';

/*
 * Turns scheduled cues into motions that know where they are. After this, drawing a motion
 * needs nothing but the motion, also when its object is gone from the picture meanwhile.
 */

interface MotionBase {
  /** Different for every motion that ever plays. */
  id: string;
  delayMs: number;
  durationMs: number;
}

export type Motion = MotionBase &
  (
    | { kind: 'appear'; nodeId: string }
    | { kind: 'fill'; nodeId: string }
    | { kind: 'change-status'; nodeId: string; previous: SceneNode }
    | { kind: 'highlight'; node: SceneNode; tone: HighlightTone }
    | { kind: 'disappear-node'; node: SceneNode }
    | { kind: 'disappear-line'; route: readonly Point[] }
    | {
        kind: 'travel';
        route: readonly Point[];
        payload: TravelPayload;
        label: { text: string; box: Box } | null;
        arrives: boolean;
      }
  );

/** "makeId" gives every motion its own name. "speed" divides all times. */
export function resolveMotions(
  cues: readonly ScheduledCue[],
  picture: StepPicture,
  options: { speed: number; makeId: () => string },
): Motion[] {
  return cues.flatMap((scheduled) => {
    const base: MotionBase = {
      id: options.makeId(),
      delayMs: scheduled.startMs / options.speed,
      durationMs: scheduled.durationMs / options.speed,
    };
    const motion = resolveCue(scheduled, base, picture);
    return motion === null ? [] : [motion];
  });
}

function resolveCue(
  { cue }: ScheduledCue,
  base: MotionBase,
  { before, after }: StepPicture,
): Motion | null {
  switch (cue.kind) {
    case 'appear':
    case 'fill':
      return { ...base, kind: cue.kind, nodeId: cue.nodeId };
    case 'change-status': {
      const previous = findNode(before, cue.nodeId);
      return previous === null ? null : { ...base, kind: cue.kind, nodeId: cue.nodeId, previous };
    }
    case 'highlight': {
      const node = findNode(after, cue.nodeId);
      return node === null ? null : { ...base, kind: cue.kind, node, tone: cue.tone };
    }
    case 'disappear':
      return resolveDisappear(cue.nodeId, base, before);
    case 'travel': {
      const route = findRoute(after, cue.fromNodeId, cue.toNodeId);
      if (route === null) {
        return null;
      }
      const { payload, arrives } = cue;
      const label =
        cue.label === null ? null : { text: cue.label, box: placeTravelLabel(route, cue.label) };
      return { ...base, kind: 'travel', route, payload, label, arrives };
    }
  }
}

function resolveDisappear(id: string, base: MotionBase, before: SceneGraph): Motion | null {
  const node = findNode(before, id);
  if (node !== null) {
    return { ...base, kind: 'disappear-node', node };
  }
  const edge = before.edges.find((candidate) => candidate.id === id);
  const route = edge === undefined ? null : findRoute(before, edge.fromNodeId, edge.toNodeId);
  return route === null ? null : { ...base, kind: 'disappear-line', route };
}
