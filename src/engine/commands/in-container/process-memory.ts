import type { Container } from '../../types/machine';
import { catalogueNameOf } from '../../catalogue/catalogue';
import { busyBoxBuildOf } from './busybox-builds';
import type { VisibleProcess } from './visible-processes';

/*
 * How much memory each program uses. Real figures change on every run, so these are fixed
 * examples from docs/real-output/15-processes-and-addresses.md, in KiB. A program that was
 * not measured shows the figures of "sleep", which is as small as a program gets.
 */

/** What the memory column of a BusyBox "top" shows. */
const BUSYBOX_IN_USE: Readonly<Record<string, number>> = {
  sh: 924,
  top: 932,
  sleep: 892,
  tail: 864,
  postgres: 27_440,
  'postgres: autovacuum launcher ': 7740,
  'postgres: logical replication launcher ': 6948,
  'postgres: checkpointer ': 5136,
  'postgres: background writer ': 5100,
  'postgres: walwriter ': 4700,
};
const BUSYBOX_RESERVED: Readonly<Record<string, number>> = {
  sh: 1748,
  top: 1648,
  sleep: 1636,
  tail: 1640,
  nginx: 10_472,
  'nginx: worker process': 10_936,
  'redis-server': 71_044,
};
const PLAIN_BUSYBOX: Readonly<Record<string, number>> = {
  sh: 2564,
  top: 2556,
  sleep: 2236,
  tail: 2000,
};

export function busyBoxMemoryOf(container: Container, process: VisibleProcess): number {
  const build = busyBoxBuildOf(container);
  const inUse = build?.isPlainBusyBox === true ? PLAIN_BUSYBOX : BUSYBOX_IN_USE;
  const figures = build?.topMemory === 'VSZ' ? BUSYBOX_RESERVED : inUse;
  return figures[process.command] ?? figures[process.programName] ?? figures['sleep'] ?? 0;
}

export interface GnuMemory {
  reservedKib: number;
  inUseKib: number;
  sharedKib: number;
  /** The program runs several threads, which "ps" marks with an l. */
  hasThreads: boolean;
}

function memory(
  reservedKib: number,
  inUseKib: number,
  sharedKib: number,
  hasThreads = false,
): GnuMemory {
  return { reservedKib, inUseKib, sharedKib, hasThreads };
}

// "ps" shows no shared memory, so that of ps itself and of grep is the one of sleep.
const UBUNTU_LATEST: Readonly<Record<string, GnuMemory>> = {
  bash: memory(4776, 4320, 3732),
  sh: memory(2888, 1936, 1824),
  sleep: memory(17_652, 8132, 6872),
  tail: memory(85_392, 8148, 6752, true),
  grep: memory(3692, 2080, 1568),
  ps: memory(6760, 4096, 3308),
  top: memory(7592, 5288, 3308),
};
const UBUNTU_24: Readonly<Record<string, GnuMemory>> = {
  bash: memory(4596, 3968, 3380),
  sh: memory(2808, 1940, 1840),
  sleep: memory(2704, 1668, 1568),
  tail: memory(2736, 1676, 1572),
  grep: memory(3692, 2080, 1568),
  ps: memory(7900, 4008, 3276),
  top: memory(8728, 5336, 3276),
};
const DEBIAN_POSTGRES: Readonly<Record<string, GnuMemory>> = {
  ...UBUNTU_24,
  postgres: memory(228_288, 36_112, 33_808),
  'postgres: io worker 0': memory(228_288, 7584, 5244),
  'postgres: io worker 1': memory(228_288, 7016, 4676),
  'postgres: checkpointer ': memory(228_420, 6452, 4108),
  'postgres: background writer ': memory(228_288, 6544, 4216),
  'postgres: walwriter ': memory(228_288, 6528, 4192),
  'postgres: autovacuum launcher ': memory(229_884, 10_092, 7488),
  'postgres: logical replication launcher ': memory(229_884, 9060, 6464),
  ps: memory(9404, 4252, 3416),
  top: memory(10_452, 5480, 3416),
};

const GNU_FIGURES: Readonly<Record<string, Readonly<Record<string, GnuMemory>>>> = {
  'ubuntu:latest': UBUNTU_LATEST,
  'ubuntu:24.04': UBUNTU_24,
  'postgres:latest': DEBIAN_POSTGRES,
};

export function gnuMemoryOf(container: Container, process: VisibleProcess): GnuMemory {
  const figures = GNU_FIGURES[catalogueNameOf(container)] ?? UBUNTU_24;
  return (
    figures[process.command] ?? figures[process.programName] ?? figures['sleep'] ?? memory(0, 0, 0)
  );
}
