import * as m from 'motion/react-m';
import { memo } from 'react';
import type { ReactNode } from 'react';
import type { Motion } from '../cues/resolve-motions';
import { DrawnPath } from '../motions/DrawnPath';
import { Fade } from '../motions/Fade';
import { timing } from '../motions/timing';
import type { SceneNode } from '../visualizer-types';
import { isThinPlate, LayerColor, MemoryColor, NodeContent, StatusContent } from './NodeContent';
import { OUTLINE_CLASS } from './node-style';
import { outlinePath } from './outline-path';

const OUTLINE_WIDTH = 3;
const THIN_OUTLINE_WIDTH = 1.5;
/** The content of a new object follows once most of its outline is there. */
const CONTENT_PART = { from: 0.5, to: 1 };

export interface NodeViewProps {
  node: SceneNode;
  appear: Extract<Motion, { kind: 'appear' }> | undefined;
  fill: Extract<Motion, { kind: 'fill' }> | undefined;
  statusChange: Extract<Motion, { kind: 'change-status' }> | undefined;
}

/** One object. Without a motion it is only the still picture. */
export const NodeView = memo(function NodeView({
  node,
  appear,
  fill,
  statusChange,
}: NodeViewProps) {
  const content = (
    <>
      {/* Under the words, which stay easy to read. */}
      {node.kind === 'memory' && (
        <Filled fill={fill}>
          <MemoryColor node={node} />
        </Filled>
      )}
      <NodeContent node={node} />
      {node.kind === 'layer' && (
        <Filled fill={fill}>
          <LayerColor node={node} />
        </Filled>
      )}
      <ChangingStatus node={node} change={statusChange} />
    </>
  );
  return (
    <g data-node={node.id}>
      {appear === undefined ? (
        content
      ) : (
        <Fade motion={appear} direction="in" part={CONTENT_PART}>
          {content}
        </Fade>
      )}
      <DrawnPath
        path={outlinePath(node)}
        strokeWidth={isThinPlate(node) ? THIN_OUTLINE_WIDTH : OUTLINE_WIDTH}
        className={
          node.kind === 'instruction' && node.tone === 'error'
            ? 'stroke-error'
            : OUTLINE_CLASS[node.kind]
        }
        appear={appear}
      />
    </g>
  );
});

function ChangingStatus({
  node,
  change,
}: {
  node: SceneNode;
  change: NodeViewProps['statusChange'];
}) {
  if (change === undefined) {
    return <StatusContent node={node} />;
  }
  return (
    <>
      <Fade motion={change} direction="out">
        <StatusContent node={change.previous} />
      </Fade>
      <Fade motion={change} direction="in">
        <StatusContent node={node} />
      </Fade>
    </>
  );
}

/** A download or a full memory fills its bar from left to right. */
function Filled({ children, fill }: { children: ReactNode; fill: NodeViewProps['fill'] }) {
  if (fill === undefined) {
    return children;
  }
  if (fill.isWaiting) {
    return null;
  }
  return (
    <m.g
      style={{ originX: 0 }}
      initial={{ scaleX: 0 }}
      animate={{ scaleX: 1 }}
      transition={timing(fill, 'linear')}
    >
      {children}
    </m.g>
  );
}
