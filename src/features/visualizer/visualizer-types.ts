/*
 * What the machine view draws and how it moves (09-animation-spec.md, section 2). Plain
 * data: pure functions make it, tests read it, and React only draws it.
 */

/** The scenes that are built. A later phase adds its scene here. */
export const BUILT_SCENES = ['overview', 'network', 'build', 'layers', 'kernel'] as const;
export type SceneId = (typeof BUILT_SCENES)[number];

export type NodeKind =
  | 'client'
  | 'daemon'
  | 'image'
  | 'layer'
  | 'container'
  | 'network'
  | 'door'
  | 'port'
  | 'volume'
  | 'host-folder'
  | 'registry'
  | 'internet'
  | 'process'
  | 'memory'
  | 'kernel'
  /** A line of a Dockerfile. */
  | 'instruction'
  | 'stage'
  | 'cluster-node';

/** The color of the status strip. The word next to it says the same. */
export type StatusTone = 'active' | 'idle' | 'error';

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SceneNode extends Box {
  /** Stays the same for the life of the object, for example "container:5e2c...". */
  id: string;
  kind: NodeKind;
  /** The full name. The drawing cuts it when it does not fit. */
  label: string;
  /** A second fact, such as the tag of an image or the size of a layer. */
  detail: string | null;
  /** Status in words, such as "running" or "exited (1)". Null when there is none. */
  status: string | null;
  tone: StatusTone | null;
  /** How many plates an image is drawn with, one per layer. Null for other kinds. */
  layerCount: number | null;
  /** How much of a bar is full, from 0 to 1. Null for other kinds. */
  fullShare: number | null;
  parentId: string | null;
  /**
   * The name of the object this one is a part of, for a screen reader. Eyes see it from the
   * place in the picture. Null when the label says enough.
   */
  ownerName: string | null;
}

export interface SceneEdge {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  kind: 'api' | 'network' | 'mount' | 'uses-image' | 'shares-layer' | 'depends-on';
  label: string | null;
}

/** "+4 more": the objects that have no place of their own. It opens a list of them. */
export interface MoreMarker extends Box {
  id: string;
  label: string;
  hiddenNodes: readonly HiddenNode[];
}

export interface HiddenNode {
  id: string;
  label: string;
  status: string | null;
}

export interface SceneGraph {
  sceneId: SceneId;
  width: number;
  height: number;
  nodes: readonly SceneNode[];
  edges: readonly SceneEdge[];
  markers: readonly MoreMarker[];
  /** Read by screen readers, for example "2 containers running, 3 images". */
  summary: string;
}

export type TravelPayload = 'request' | 'layer' | 'packet' | 'signal' | 'file';
export type HighlightTone = 'accent' | 'error' | 'success';

/** The six motions. A seventh needs a note in docs/14-decisions.md. */
export type AnimationCue =
  /** A new object, or a new line between two objects, is drawn in place. */
  | { kind: 'appear'; nodeId: string }
  /** An object or a line leaves. */
  | { kind: 'disappear'; nodeId: string }
  /** Something small moves along the line between two objects. */
  | {
      kind: 'travel';
      fromNodeId: string;
      toNodeId: string;
      /** What it passes on the way, for a scene that draws it: a door, then a port. */
      throughNodeIds?: readonly string[];
      payload: TravelPayload;
      label: string | null;
      /** False when it is lost on the way: it stops halfway and turns into a cross. */
      arrives: boolean;
    }
  /** An object is outlined to draw attention to it. */
  | { kind: 'highlight'; nodeId: string; tone: HighlightTone }
  /** A bar fills from left to right, such as a download. */
  | { kind: 'fill'; nodeId: string }
  /** The status word and strip change. */
  | { kind: 'change-status'; nodeId: string };
