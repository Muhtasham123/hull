import { findCatalogueImageById } from '../catalogue/catalogue';
import type { Image } from '../types/machine';

/*
 * What "docker stats" measures for a running container. Real numbers change all the
 * time, so the simulator shows the ones the first "docker stats --no-stream" of
 * docs/real-output/11-container-tools.md measured for each catalogue image, a few
 * seconds after it started. The network numbers of that engine grew with IPv6 traffic
 * the simulated host does not have, so they come from file 01, which measured a new
 * nginx container on a host without it.
 */

export interface ResourceUsage {
  /** The share of one CPU, in percent. */
  cpuPercent: number;
  memoryBytes: number;
  blockReadBytes: number;
  blockWrittenBytes: number;
}

const KIB = 1024;
const MIB = 1024 * KIB;
const KB = 1000;
const MB = 1000 * KB;

/** "0B / 84B" in file 01, for a container on the bridge network. */
export const NETWORK_RECEIVED_BYTES = 0;
export const NETWORK_SENT_BYTES = 84;

/** Keyed by "repository:tag", from the first "docker stats --no-stream" block of file 11. */
const RECORDED_USAGE: Readonly<Record<string, ResourceUsage>> = {
  'nginx:alpine': usage(0, 3.293 * MIB, 0, 12.3 * KB),
  'nginx:latest': usage(0, 3.395 * MIB, 0, 12.3 * KB),
  'redis:alpine': usage(0.55, 31.28 * MIB, 27.6 * MB, 0),
  'redis:latest': usage(0.54, 6.152 * MIB, 0, 0),
  'postgres:17-alpine': usage(0.1, 83.62 * MIB, 59.1 * MB, 54.5 * MB),
  'postgres:latest': usage(0.08, 46.97 * MIB, 10.3 * MB, 54.5 * MB),
  'alpine:latest': usage(0, 640 * KIB, 307 * KB, 0),
  'alpine:3.24': usage(0, 548 * KIB, 213 * KB, 0),
  'busybox:latest': usage(0, 4.309 * MIB, 4.1 * MB, 0),
  'ubuntu:latest': usage(0, 11.48 * MIB, 10.6 * MB, 0),
  'ubuntu:24.04': usage(0, 396 * KIB, 0, 0),
};

function usage(
  cpuPercent: number,
  memoryBytes: number,
  blockReadBytes: number,
  blockWrittenBytes: number,
): ResourceUsage {
  return {
    cpuPercent,
    memoryBytes: Math.round(memoryBytes),
    blockReadBytes: Math.round(blockReadBytes),
    blockWrittenBytes: Math.round(blockWrittenBytes),
  };
}

/** The recorded usage of the image's containers, or null for an image that was not measured. */
export function recordedUsageOf(image: Image): ResourceUsage | null {
  const entry = findCatalogueImageById(image.id);
  if (entry === null) {
    return null;
  }
  return RECORDED_USAGE[`${entry.repository}:${entry.tag}`] ?? null;
}
