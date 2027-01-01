import type { Box, SceneNode } from '../visualizer-types';
import { fitText, measureText } from './fit-text';
import { bottom, middleX, middleY, right } from './geometry';
import type { Point } from './geometry';
import { COMPUTER_FRAME, PACKET_CAPTION_BOX } from './host-frame';

/*
 * The ways in the Network scene. Everything that goes from this computer to a container goes
 * through a door, and a request that finds no door gets as far as the wall.
 */

/** Between the shell and the doors. */
const GUTTER_X = 236;
/** Between the doors and the containers. */
const DOOR_GAP_X = 436;
/** From the port inside a container to the line that reaches it from below. */
const GAP_BELOW = 6;

export type NetworkRoute = (from: SceneNode, to: SceneNode, through: SceneNode[]) => Point[] | null;

/** From the shell through the door to the port inside. Unknown when the door is not drawn. */
export const routeThroughDoor: NetworkRoute = (shell, _container, [door, insidePort]) => {
  if (door === undefined || insidePort === undefined) {
    return null;
  }
  return [
    { x: right(shell), y: middleY(shell) },
    { x: GUTTER_X, y: middleY(shell) },
    { x: GUTTER_X, y: middleY(door) },
    ...routeDoorLine(door, insidePort),
  ];
};

/** From a door to its port. The first door is level with the first port. Others need a corner. */
export function routeDoorLine(door: SceneNode, insidePort: SceneNode): Point[] {
  const start = { x: right(door), y: middleY(door) };
  if (middleY(door) === middleY(insidePort)) {
    return [start, { x: insidePort.x, y: middleY(insidePort) }];
  }
  const corner = { x: DOOR_GAP_X, y: middleY(door) };
  const isFirstInside = insidePort.x - DOOR_GAP_X < insidePort.width / 2;
  if (isFirstInside) {
    const y = middleY(insidePort);
    return [start, corner, { x: DOOR_GAP_X, y }, { x: insidePort.x, y }];
  }
  // The first port is in the way, so the line comes from below.
  const y = bottom(insidePort) + GAP_BELOW;
  return [
    start,
    corner,
    { x: DOOR_GAP_X, y },
    { x: middleX(insidePort), y },
    { x: middleX(insidePort), y: bottom(insidePort) },
  ];
}

/**
 * From the shell straight on, as far behind the wall as the shell is in front of it. What is
 * lost stops halfway, so that is at the wall.
 */
export const routeToWall: NetworkRoute = (shell) => {
  const start = { x: right(shell), y: middleY(shell) };
  return [start, { x: 2 * COMPUTER_FRAME.wallX - start.x, y: start.y }];
};

export const routeToBridge: NetworkRoute = (container, network) => [
  { x: right(container), y: middleY(container) },
  { x: network.x, y: middleY(container) },
];

/** The port at the end of "GET / (port 8080)". Here the door says it. */
const PORT_IN_WORDS = / \(port \d+\)$/;

/** The words of a packet, cut to the free place over the shell. */
export function placePacketLabel(label: string): { text: string; box: Box } {
  const text = fitText(label.replace(PORT_IN_WORDS, ''), PACKET_CAPTION_BOX.width);
  return { text, box: { ...PACKET_CAPTION_BOX, width: measureText(text) } };
}
