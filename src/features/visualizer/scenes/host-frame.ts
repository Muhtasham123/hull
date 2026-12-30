import type { Box } from '../visualizer-types';

/*
 * The frame of the Overview. Lines and words that travel have to know it too, so it is not
 * in the scene itself, which is loaded only when it is shown.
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
