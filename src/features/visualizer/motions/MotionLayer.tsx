import * as m from 'motion/react-m';
import { memo } from 'react';
import { DISAPPEAR_CURVE } from '../cues/motion-settings';
import type { Motion } from '../cues/resolve-motions';
import { NodeContent, StatusContent } from '../nodes/NodeContent';
import { HIGHLIGHT_CLASS, OUTLINE_CLASS } from '../nodes/node-style';
import { outlinePath, routePath } from '../nodes/outline-path';
import { SceneText } from '../nodes/SceneText';
import { Fade } from './Fade';
import { LostMark, PayloadShape } from './PayloadShape';
import { sampleRoute } from './sample-route';
import { timing } from './timing';

/*
 * The top layer of the picture: what travels, what is outlined and what is leaving. Each of
 * them is here only while it plays (09-animation-spec.md, section 8).
 */

const OUTLINE_WIDTH = 3;
const HIGHLIGHT_WIDTH = 6;
/** The content goes first, then the outline folds up. */
const CONTENT_GOES = { from: 0, to: 0.45 };
const OUTLINE_GOES = { from: 0.45, to: 1 };

export function MotionLayer({ motions }: { motions: readonly Motion[] }) {
  return (
    <g data-testid="motions">
      {motions.map((motion) => (
        <MotionView key={motion.id} motion={motion} />
      ))}
    </g>
  );
}

const MotionView = memo(function MotionView({ motion }: { motion: Motion }) {
  switch (motion.kind) {
    // These three belong to an object or a line, which plays them itself.
    case 'appear':
    case 'fill':
    case 'change-status':
      return null;
    case 'highlight':
      return motion.isWaiting ? null : <Highlight motion={motion} />;
    case 'travel':
      return motion.isWaiting ? null : <Traveller motion={motion} />;
    case 'disappear-node':
      return <LeavingNode motion={motion} />;
    case 'disappear-line':
      return (
        <Fade motion={motion} direction="out">
          <path
            d={routePath(motion.route)}
            fill="none"
            strokeWidth={OUTLINE_WIDTH}
            className="stroke-network"
          />
        </Fade>
      );
  }
});

type MotionOf<Kind extends Motion['kind']> = Extract<Motion, { kind: Kind }>;

function Highlight({ motion }: { motion: MotionOf<'highlight'> }) {
  const shape = {
    d: outlinePath(motion.node),
    fill: 'none',
    strokeWidth: HIGHLIGHT_WIDTH,
    className: HIGHLIGHT_CLASS[motion.tone],
    'data-highlight': motion.node.id,
  };
  if (motion.isStill) {
    return <path {...shape} />;
  }
  return (
    <m.path
      {...shape}
      initial={{ opacity: 0 }}
      animate={{ opacity: [0, 1, 1, 0] }}
      transition={{ ...timing(motion, 'linear'), times: [0, 0.15, 0.7, 1] }}
    />
  );
}

function Traveller({ motion }: { motion: MotionOf<'travel'> }) {
  const { route, payload, label, arrives } = motion;
  const { x, y } = sampleRoute(route, arrives);
  const [start] = route;
  return (
    <g data-travel={payload}>
      {label !== null && <SceneText text={label.text} box={label.box} colorClass="fill-text" />}
      <m.g
        initial={{ x: start?.x ?? 0, y: start?.y ?? 0 }}
        animate={{ x, y }}
        transition={timing(motion, 'linear', { from: 0, to: arrives ? 1 : 0.6 })}
      >
        {arrives ? (
          <PayloadShape payload={payload} />
        ) : (
          <>
            <Fade motion={motion} direction="out" part={{ from: 0.6, to: 0.7 }}>
              <PayloadShape payload={payload} />
            </Fade>
            <Fade motion={motion} direction="in" part={{ from: 0.6, to: 0.7 }}>
              <LostMark />
            </Fade>
          </>
        )}
      </m.g>
    </g>
  );
}

function LeavingNode({ motion }: { motion: MotionOf<'disappear-node'> }) {
  const { node } = motion;
  const outline = (
    <path
      d={outlinePath(node)}
      fill="none"
      strokeWidth={OUTLINE_WIDTH}
      className={OUTLINE_CLASS[node.kind]}
    />
  );
  return (
    <g>
      <Fade motion={motion} direction="out" part={CONTENT_GOES}>
        <NodeContent node={node} />
        <StatusContent node={node} />
      </Fade>
      {motion.isWaiting ? (
        outline
      ) : (
        <m.g
          style={{ originY: 0 }}
          initial={{ scaleY: 1 }}
          animate={{ scaleY: 0 }}
          transition={timing(motion, DISAPPEAR_CURVE, OUTLINE_GOES)}
        >
          {outline}
        </m.g>
      )}
    </g>
  );
}
