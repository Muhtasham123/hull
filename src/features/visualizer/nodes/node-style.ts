import type { HighlightTone, NodeKind, StatusTone } from '../visualizer-types';

/*
 * The colors of the objects (05-theme.md, section 3). Whole class names, because Tailwind
 * cannot see one that is put together from pieces.
 */

export const OUTLINE_CLASS: Readonly<Record<NodeKind, string>> = {
  image: 'stroke-image',
  layer: 'stroke-image',
  container: 'stroke-container',
  volume: 'stroke-volume',
  network: 'stroke-network',
  door: 'stroke-network',
  port: 'stroke-line-strong',
  registry: 'stroke-registry',
  client: 'stroke-line-strong',
  daemon: 'stroke-line-strong',
  internet: 'stroke-line-strong',
  process: 'stroke-line-strong',
  memory: 'stroke-line-strong',
  kernel: 'stroke-muted',
  'host-folder': 'stroke-line-strong',
  'cluster-node': 'stroke-line-strong',
  instruction: 'stroke-line-strong',
  stage: 'stroke-line',
};

/** The same colors for what is filled: plates, and the bar of a download. */
export const SOLID_CLASS: Readonly<Record<NodeKind, string>> = {
  image: 'fill-image',
  layer: 'fill-image',
  container: 'fill-container',
  volume: 'fill-volume',
  network: 'fill-network',
  door: 'fill-network',
  port: 'fill-line-strong',
  registry: 'fill-registry',
  client: 'fill-line-strong',
  daemon: 'fill-line-strong',
  internet: 'fill-line-strong',
  process: 'fill-line-strong',
  memory: 'fill-container',
  kernel: 'fill-muted',
  'host-folder': 'fill-line-strong',
  'cluster-node': 'fill-line-strong',
  instruction: 'fill-line-strong',
  stage: 'fill-line',
};

export const STRIP_CLASS: Readonly<Record<StatusTone, string>> = {
  active: 'fill-container',
  idle: 'fill-line',
  error: 'fill-error',
};

/** The icon on the strip: dark on a bright strip, and bright on a dark one. */
export const STRIP_ICON_CLASS: Readonly<Record<StatusTone, string>> = {
  active: 'stroke-base',
  idle: 'stroke-muted',
  error: 'stroke-base',
};

export const HIGHLIGHT_CLASS: Readonly<Record<HighlightTone, string>> = {
  accent: 'stroke-accent',
  error: 'stroke-error',
  success: 'stroke-success',
};

export const STATUS_TEXT_CLASS: Readonly<Record<StatusTone, string>> = {
  active: 'fill-container',
  idle: 'fill-muted',
  error: 'fill-error',
};
