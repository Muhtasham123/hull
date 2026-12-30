import { HOST_MEMORY_BYTES } from '../docker/container/container-options';
import { catalogueNameOf } from '../../catalogue/catalogue';
import { busyBoxBuildOf } from './busybox-builds';
import { toolsOf } from './container-process';
import { busyBoxMemoryOf, gnuMemoryOf } from './process-memory';
import type { ProgramContext } from './programs';
import type { VisibleProcess } from './visible-processes';

/*
 * What "top" shows. Layout from docs/real-output/15-processes-and-addresses.md, the screens
 * after the first from 19-live-screens.md. The load, the times and the memory in use are
 * recorded values, set against the simulated host's own memory.
 */

export type TopContext = Pick<
  ProgramContext,
  'machine' | 'container' | 'nowMs' | 'user' | 'process'
>;

const HOST_MEMORY_KIB = HOST_MEMORY_BYTES / 1024;
const KIB_PER_MIB = 1024;

const BUSYBOX_USED_KIB = 3_164_036;
const BUSYBOX_IDLE = 'CPU:   0% usr   0% sys   0% nic 100% idle   0% io   0% irq   0% sirq';
const PLAIN_BUSYBOX_IDLE =
  'CPU:  0.0% usr  5.0% sys  0.0% nic 95.0% idle  0.0% io  0.0% irq  0.0% sirq';

const GNU_FIRST_CPU =
  '%Cpu(s):  0.0 us,  9.1 sy,  0.0 ni, 86.4 id,  4.5 wa,  0.0 hi,  0.0 si,  0.0 st ';
const GNU_USED_MIB = 855.1;
const GNU_CACHE_MIB = 2347;
/** What the recorded computer had: its free and available memory grow with the host's. */
const RECORDED_TOTAL_MIB = 3371;
const RECORDED_FREE_MIB = 288.4;
const RECORDED_AVAILABLE_MIB = 2515.9;

/** What the computer was doing in one recorded screen. */
interface Activity {
  busyBoxCpu: string;
  gnuCpu: string;
  load: readonly string[];
}

/** The first screen, and the ones "top" goes on to. After the last comes the second again. */
const ACTIVITIES: readonly Activity[] = [
  {
    busyBoxCpu: BUSYBOX_IDLE,
    gnuCpu: GNU_FIRST_CPU,
    load: ['1.20', '0.67', '0.66'],
  },
  {
    busyBoxCpu: 'CPU:  11% usr   8% sys   0% nic  76% idle   2% io   0% irq   1% sirq',
    gnuCpu: '%Cpu(s):  9.8 us,  9.1 sy,  0.0 ni, 79.7 id,  0.0 wa,  0.0 hi,  1.4 si,  0.0 st ',
    load: ['2.71', '3.55', '2.48'],
  },
  {
    busyBoxCpu: 'CPU:   7% usr   5% sys   0% nic  85% idle   0% io   0% irq   0% sirq',
    gnuCpu: '%Cpu(s): 19.0 us, 10.0 sy,  0.0 ni, 68.5 id,  1.2 wa,  0.0 hi,  1.2 si,  0.0 st ',
    load: ['3.03', '3.63', '2.50'],
  },
  {
    busyBoxCpu: 'CPU:   7% usr   7% sys   0% nic  84% idle   0% io   0% irq   1% sirq',
    gnuCpu: '%Cpu(s):  7.8 us,  4.5 sy,  0.0 ni, 87.0 id,  0.0 wa,  0.0 hi,  0.7 si,  0.0 st ',
    load: ['1.81', '3.22', '2.42'],
  },
];

function activityOf(frame: number): Activity {
  const index = frame === 0 ? 0 : ((frame - 1) % (ACTIVITIES.length - 1)) + 1;
  return requireActivity(ACTIVITIES[index]);
}

function requireActivity(activity: Activity | undefined): Activity {
  if (activity === undefined) {
    throw new Error('top has no recorded screen for this moment.');
  }
  return activity;
}

/** The rows of a screen, counted from 0 for the first one the program draws. */
export function topScreen(
  processes: readonly VisibleProcess[],
  context: TopContext,
  frame: number,
): string[] {
  const isGnu = toolsOf(context.machine, context.container) === 'gnu';
  const draw = isGnu ? gnuScreen : busyBoxScreen;
  return draw(processes, context, activityOf(frame));
}

function busyBoxScreen(
  processes: readonly VisibleProcess[],
  context: TopContext,
  activity: Activity,
): string[] {
  const build = busyBoxBuildOf(context.container);
  const isPlain = build?.isPlainBusyBox === true;
  const memoryName = build?.topMemory ?? 'RSS';
  const lastPid = context.machine.containers[context.container.id]?.programs.lastPid ?? 1;
  const share = (part: number) =>
    isPlain
      ? ((part / HOST_MEMORY_KIB) * 100).toFixed(1)
      : `${String(Math.round((part / HOST_MEMORY_KIB) * 100))}%`;
  const rows = processes
    .map((process) => ({ process, memory: busyBoxMemoryOf(context.container, process) }))
    // The largest first. Of two equal ones, the younger.
    .sort((first, second) => second.memory - first.memory || second.process.pid - first.process.pid)
    .map(({ process, memory }) =>
      [
        padLeft(process.pid, 5),
        padLeft(process.parentPid, 5),
        process.userName.padEnd(8),
        `${process.isLooking ? 'R' : 'S'}   ${padLeft(memory, 6)}`,
        padLeft(share(memory), 4),
        padLeft(0, 3),
        padLeft(share(0), 4),
        process.command,
      ].join(' '),
    );
  const free = HOST_MEMORY_KIB - BUSYBOX_USED_KIB;
  return [
    `Mem: ${String(BUSYBOX_USED_KIB)}K used, ${String(free)}K free, 32052K shrd, 204896K buff, 2041756K cached`,
    isPlain ? PLAIN_BUSYBOX_IDLE : activity.busyBoxCpu,
    `Load average: ${activity.load.join(' ')} 1/375 ${String(lastPid)}`,
    `  PID  PPID USER     STAT   ${memoryName} %${memoryName} CPU %CPU COMMAND`,
    ...rows,
  ];
}

function gnuScreen(
  processes: readonly VisibleProcess[],
  context: TopContext,
  activity: Activity,
): string[] {
  const { container, nowMs } = context;
  const clock = new Date(nowMs).toISOString().slice(11, 19);
  // Ubuntu 24.04 has an older version, which counts "0 user".
  const users = catalogueNameOf(container) === 'ubuntu:24.04' ? '0 user' : '0 users';
  const totalMib = HOST_MEMORY_KIB / KIB_PER_MIB;
  const extraMib = totalMib - RECORDED_TOTAL_MIB;
  const amounts = [totalMib, RECORDED_FREE_MIB + extraMib, GNU_USED_MIB, GNU_CACHE_MIB].map((mib) =>
    padLeft(mib.toFixed(1), 8),
  );
  const available = padLeft((RECORDED_AVAILABLE_MIB + extraMib).toFixed(1), 8);
  const count = processes.length;
  return [
    `top - ${clock} up 18:08,  ${users},  load average: ${activity.load.join(', ')}`,
    `Tasks: ${padLeft(count, 3)} total,   1 running, ${padLeft(count - 1, 3)} sleeping,   0 stopped,   0 zombie`,
    activity.gnuCpu,
    `MiB Mem : ${amounts[0] ?? ''} total, ${amounts[1] ?? ''} free, ${amounts[2] ?? ''} used, ${amounts[3] ?? ''} buff/cache     `,
    `MiB Swap:   1024.0 total,   1023.4 free,      0.6 used. ${available} avail Mem `,
    '',
    '    PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND',
    ...processes.map((process) => gnuRow(process, context)),
  ];
}

function gnuRow(process: VisibleProcess, context: TopContext): string {
  const memory = gnuMemoryOf(context.container, process);
  const share = ((memory.inUseKib / HOST_MEMORY_KIB) * 100).toFixed(1);
  return [
    padLeft(process.pid, 7),
    process.userName.padEnd(8),
    ' 20   0',
    padLeft(memory.reservedKib, 7),
    padLeft(memory.inUseKib, 6),
    padLeft(memory.sharedKib, 6),
    process.isLooking ? 'R' : 'S',
    '  0.0',
    padLeft(share, 5),
    '  0:00.00',
    process.programName,
  ].join(' ');
}

function padLeft(value: number | string, width: number): string {
  return String(value).padStart(width);
}
