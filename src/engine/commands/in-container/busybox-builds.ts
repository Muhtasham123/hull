import { findCatalogueImageById } from '../../catalogue/catalogue';
import type { Container } from '../../types/machine';

/*
 * Each image was built with its own BusyBox, and their answers differ a little. Copied
 * from docs/real-output/15-processes-and-addresses.md.
 */

export interface BusyBoxBuild {
  /** The first line of a usage text. Null where no usage text was recorded. */
  versionLine: string | null;
  /** The memory column of "top": memory in use, or memory reserved. */
  topMemory: 'RSS' | 'VSZ';
  /** The busybox image itself shows shares as "0.0" instead of "0%", and no link state. */
  isPlainBusyBox: boolean;
}

const BUILDS: Readonly<Record<string, BusyBoxBuild>> = {
  'alpine:latest': {
    versionLine: 'BusyBox v1.38.0 (2026-12-01 09:52:13 UTC) multi-call binary.',
    topMemory: 'RSS',
    isPlainBusyBox: false,
  },
  'alpine:3.24': { versionLine: null, topMemory: 'VSZ', isPlainBusyBox: false },
  'busybox:latest': {
    versionLine: 'BusyBox v1.38.0 (2026-05-13 02:21:49 UTC) multi-call binary.',
    topMemory: 'RSS',
    isPlainBusyBox: true,
  },
  'nginx:alpine': {
    versionLine: 'BusyBox v1.37.0 (2026-01-10 15:38:28 UTC) multi-call binary.',
    topMemory: 'VSZ',
    isPlainBusyBox: false,
  },
  'redis:alpine': { versionLine: null, topMemory: 'VSZ', isPlainBusyBox: false },
  'postgres:17-alpine': { versionLine: null, topMemory: 'RSS', isPlainBusyBox: false },
};

/** "nginx:alpine", or an empty text for an image the catalogue does not have. */
export function catalogueNameOf(container: Container): string {
  const entry = findCatalogueImageById(container.imageId);
  return entry === null ? '' : `${entry.repository}:${entry.tag}`;
}

export function busyBoxBuildOf(container: Container): BusyBoxBuild | null {
  return BUILDS[catalogueNameOf(container)] ?? null;
}
