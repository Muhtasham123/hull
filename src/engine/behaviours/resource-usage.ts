import { findBaseImage } from '../catalogue/catalogue';
import { isBusyLoop } from '../commands/in-container/endless-loop';
import type { AppServer, Container, Image } from '../types/machine';
import { mainWordsOf } from './main-words';

/*
 * What "docker stats" measures for a running container. Real numbers change all the
 * time, so the simulator shows the ones the first "docker stats --no-stream" of
 * docs/real-output/11-container-tools.md measured for each catalogue image, a few
 * seconds after it started. The network numbers of that engine grew with IPv6 traffic
 * the simulated host does not have, so they come from file 01, which measured a new
 * nginx container on a host without it. The busy loop comes from
 * docs/real-output/22-memory-settings-and-paths.md.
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
  // From 27-language-images.md, with "sleep" as the main process.
  'node:24-alpine': usage(0, 344 * KIB, 0, 0),
  'node:24-slim': usage(0, 444 * KIB, 45.1 * KB, 0),
  'python:3.14-slim': usage(0, 476 * KIB, 45.1 * KB, 0),
  'golang:1.27-alpine': usage(0, 344 * KIB, 0, 0),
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

/** A loop without a pause keeps one CPU busy, or as much of it as "--cpus" allows. */
const BUSY_LOOP = usage(99.82, 356 * KIB, 0, 0);

/**
 * What a running container uses now. Null when that was not measured: for an image outside the
 * recording, and for a program that is filling the memory.
 */
export function measureUsage(container: Container, image: Image): ResourceUsage | null {
  if (container.plannedExit?.isOutOfMemory === true) {
    return null;
  }
  const recorded = findUsage(container, image);
  if (recorded === null) {
    return null;
  }
  const { cpus, memoryBytes } = container.limits;
  // A paused container's processes are frozen, so they use no CPU.
  const cpuShare = container.status === 'paused' ? 0 : Math.min(1, cpus ?? 1);
  return {
    ...recorded,
    // The servers need so little CPU that a limit does not slow them.
    cpuPercent:
      recorded === BUSY_LOOP
        ? recorded.cpuPercent * cpuShare
        : Math.min(recorded.cpuPercent, cpuShare * 100),
    memoryBytes: Math.min(recorded.memoryBytes, memoryBytes ?? recorded.memoryBytes),
  };
}

function findUsage(container: Container, image: Image): ResourceUsage | null {
  if (isBusyLoop(mainWordsOf(container))) {
    return BUSY_LOOP;
  }
  return container.server === null
    ? recordedUsageOf(image)
    : serverUsageOf(container.server, mainWordsOf(container));
}

/** The small web servers of docs/real-output/28-small-web-servers.md. */
const SERVER_USAGE = {
  node: usage(0, 15.04 * MIB, 3.93 * MB, 0),
  express: usage(0, 19.98 * MIB, 3.93 * MB, 0),
  python: usage(0.04, 11.57 * MIB, 840 * KB, 0),
};
/** Node.js starts with these threads beside its first one, and "docker stats" counts them. */
const NODE_EXTRA_THREADS = 6;

/** Null for a server that npm or a shell started, which was not measured. */
function serverUsageOf(server: AppServer, [program]: readonly string[]): ResourceUsage | null {
  if (program !== 'node' && program?.startsWith('python') !== true) {
    return null;
  }
  return SERVER_USAGE[server.packages.includes('express') ? 'express' : server.program];
}

/** What "docker stats" counts as processes besides the ones "ps" lists. */
export function extraThreadsOf({ server }: Container): number {
  return server?.program === 'node' ? NODE_EXTRA_THREADS : 0;
}

/** The recorded usage of the image's containers, or null for an image that was not measured. */
function recordedUsageOf(image: Image): ResourceUsage | null {
  const entry = findBaseImage(image);
  if (entry === null) {
    return null;
  }
  return RECORDED_USAGE[`${entry.repository}:${entry.tag}`] ?? null;
}
