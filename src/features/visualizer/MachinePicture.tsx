import { domAnimation, LazyMotion } from 'motion/react';
import type { Motion } from './cues/resolve-motions';
import { MotionLayer } from './motions/MotionLayer';
import { EdgeView } from './nodes/EdgeView';
import { NodeView } from './nodes/NodeView';
import { SceneText } from './nodes/SceneText';
import { measureText } from './scenes/fit-text';
import {
  COMPUTER_FRAME,
  COMPUTER_LABEL,
  HOST_FRAME,
  HOST_LABEL,
  OWN_PROCESSES_LABEL,
} from './scenes/host-frame';
import { isFrame } from './scenes/node-texts';
import { findRoute } from './scenes/routes';
import type { MoreMarker, SceneGraph, SceneNode } from './visualizer-types';

export interface MachinePictureProps {
  graph: SceneGraph;
  motions: readonly Motion[];
}

/** Draws a scene. All it knows about Docker is what the scene says. */
export function MachinePicture({ graph, motions }: MachinePictureProps) {
  const drawNode = (node: SceneNode) => (
    <NodeView
      key={node.id}
      node={node}
      appear={findMotion(motions, 'appear', node.id)}
      fill={findMotion(motions, 'fill', node.id)}
      statusChange={findMotion(motions, 'change-status', node.id)}
    />
  );
  return (
    <LazyMotion features={domAnimation} strict>
      <svg
        role="img"
        aria-label={graph.summary}
        viewBox={`0 0 ${String(graph.width)} ${String(graph.height)}`}
        className="block w-full"
      >
        {graph.sceneId === 'overview' && <HostFrame />}
        {graph.sceneId === 'network' && <ComputerFrame />}
        {graph.sceneId === 'kernel' && (
          <SceneText
            text={OWN_PROCESSES_LABEL.text}
            box={OWN_PROCESSES_LABEL}
            colorClass="fill-muted"
          />
        )}
        {/* A frame is under the lines, because a line can lead to an object inside it. */}
        {graph.nodes.filter(isFrame).map(drawNode)}
        {graph.edges.map((edge) => (
          <EdgeView
            key={edge.id}
            edge={edge}
            route={findRoute(graph, edge.fromNodeId, edge.toNodeId) ?? []}
            appear={findMotion(motions, 'appear', edge.id)}
          />
        ))}
        {graph.nodes.filter((node) => !isFrame(node)).map(drawNode)}
        {graph.markers.map((marker) => (
          <Marker key={marker.id} marker={marker} />
        ))}
        <MotionLayer motions={motions} />
      </svg>
    </LazyMotion>
  );
}

type NodeMotionKind = 'appear' | 'fill' | 'change-status';

function findMotion<Kind extends NodeMotionKind>(
  motions: readonly Motion[],
  kind: Kind,
  id: string,
): Extract<Motion, { kind: Kind }> | undefined {
  return motions.find(
    (motion): motion is Extract<Motion, { kind: Kind }> =>
      motion.kind === kind && 'nodeId' in motion && motion.nodeId === id,
  );
}

/** The outline of the computer that runs Docker. The registry is outside of it. */
function HostFrame() {
  const { left, right, top, bottom, cornerX, cornerY } = HOST_FRAME;
  const corners = [
    [left, top],
    [cornerX, top],
    [cornerX, cornerY],
    [right, cornerY],
    [right, bottom],
    [left, bottom],
  ];
  return (
    <g>
      <polygon
        points={corners.map((corner) => corner.join(',')).join(' ')}
        strokeWidth={2}
        className="fill-void stroke-line-strong"
      />
      <SceneText text={HOST_LABEL.text} box={HOST_LABEL} colorClass="fill-muted" />
    </g>
  );
}

/** The student's computer. The doors in its right side are the published ports. */
function ComputerFrame() {
  const { left, wallX, top, bottom } = COMPUTER_FRAME;
  return (
    <g>
      <rect
        x={left}
        y={top}
        width={wallX - left}
        height={bottom - top}
        strokeWidth={2}
        className="fill-void stroke-line-strong"
      />
      <SceneText text={COMPUTER_LABEL.text} box={COMPUTER_LABEL} colorClass="fill-muted" />
    </g>
  );
}

function Marker({ marker }: { marker: MoreMarker }) {
  const x = marker.x + (marker.width - measureText(marker.label)) / 2;
  return <SceneText text={marker.label} box={{ ...marker, x }} colorClass="fill-text" />;
}
