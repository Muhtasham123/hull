import { memo } from 'react';
import type { Motion } from '../cues/resolve-motions';
import { DrawnPath } from '../motions/DrawnPath';
import type { Point } from '../scenes/routes';
import type { SceneEdge } from '../visualizer-types';
import { routePath } from './outline-path';

const EDGE_CLASS: Readonly<Record<SceneEdge['kind'], string>> = {
  api: 'stroke-line-strong',
  network: 'stroke-network',
  mount: 'stroke-volume',
  'uses-image': 'stroke-image',
  'shares-layer': 'stroke-image',
  'depends-on': 'stroke-line-strong',
};

export interface EdgeViewProps {
  edge: SceneEdge;
  route: readonly Point[];
  appear: Extract<Motion, { kind: 'appear' }> | undefined;
}

/** A line between two objects, such as the plug of a container in a network. */
export const EdgeView = memo(function EdgeView({ edge, route, appear }: EdgeViewProps) {
  return (
    <g data-edge={edge.id}>
      <DrawnPath
        path={routePath(route)}
        strokeWidth={3}
        className={EDGE_CLASS[edge.kind]}
        appear={appear}
      />
    </g>
  );
});
