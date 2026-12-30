import type { Box } from '../visualizer-types';

/*
 * What a scene shows besides objects. The drawing needs it, and for the Overview the lines
 * and words that travel too, so it is not in the scenes, which are loaded on demand.
 */

/** The outline of the Docker host. The registry stands in its cut-out corner. */
export const HOST_FRAME = {
  left: 160,
  right: 1192,
  top: 8,
  bottom: 712,
  cornerX: 966,
  cornerY: 142,
} as const;

/** The name of the frame, in the free strip over the daemon. */
export const HOST_LABEL = { text: 'Docker host', x: 176, y: 18, width: 176, height: 28 } as const;

/** Where a short text can always stand: under the line from the client to the daemon. */
export const CAPTION_BOX: Box = { x: 176, y: 96, width: 374, height: 30 };

/** Over the processes that are in no container, in the Kernel scene. */
export const OWN_PROCESSES_LABEL = {
  text: 'No container',
  x: 14,
  y: 14,
  width: 191,
  height: 28,
} as const;
