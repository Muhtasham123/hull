import { placePacketLabel } from '../scenes/network-routes';
import { findNode, findRoute, findTravelRoute, placeTravelLabel } from '../scenes/routes';
import type { Point } from '../scenes/routes';
import type {
  AnimationCue,
  Box,
  HighlightTone,
  SceneGraph,
  SceneNode,
  TravelPayload,
} from '../visualizer-types';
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
  /** True until its delay is over: the picture still shows what was before it. */
  isWaiting: boolean;
}

export type Motion = MotionBase &
  (
    | { kind: 'appear'; nodeId: string }
    | { kind: 'fill'; nodeId: string }
    | { kind: 'change-status'; nodeId: string; previous: SceneNode }
    | { kind: 'highlight'; node: SceneNode; tone: HighlightTone; isStill: boolean }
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

export interface MotionOptions {
  /** Divides all times. */
  speed: number;
  /** With reduced motion an outline does not fade in and out. */
  isReduced: boolean;
  /** Gives every motion its own name. */
  makeId: () => string;
}

export function resolveMotions(
  cues: readonly ScheduledCue[],
  picture: StepPicture,
  options: MotionOptions,
): Motion[] {
  return cues.flatMap((scheduled) => {
    const base: MotionBase = {
      id: options.makeId(),
      delayMs: scheduled.startMs / options.speed,
      durationMs: scheduled.durationMs / options.speed,
      isWaiting: scheduled.startMs > 0,
    };
    const motion = resolveCue(scheduled.cue, base, picture, options.isReduced);
    return motion === null ? [] : [motion];
  });
}

function resolveCue(
  cue: AnimationCue,
  base: MotionBase,
  { before, after }: StepPicture,
  isStill: boolean,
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
      return node === null ? null : { ...base, kind: cue.kind, node, tone: cue.tone, isStill };
    }
    case 'disappear':
      return resolveDisappear(cue.nodeId, base, before);
    case 'travel': {
      const route = findTravelRoute(after, cue);
      if (route === null) {
        return null;
      }
      const { payload, arrives } = cue;
      const label = cue.label === null ? null : placeLabel(after, route, cue.label);
      return { ...base, kind: 'travel', route, payload, label, arrives };
    }
  }
}

function placeLabel(
  { sceneId }: SceneGraph,
  route: readonly Point[],
  text: string,
): { text: string; box: Box } {
  return sceneId === 'network'
    ? placePacketLabel(text)
    : { text, box: placeTravelLabel(route, text) };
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
