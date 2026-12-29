import { HOST_MEMORY_BYTES } from '../docker/container/container-options';
import { planShellResult, ShellOutput } from '../shell-output';
import { catalogueNameOf } from '../../catalogue/catalogue';
import { busyBoxBuildOf } from './busybox-builds';
import { toolsOf } from './container-process';
import { busyBoxMemoryOf, gnuMemoryOf } from './process-memory';
import type { ProgramContext, ProgramPlan } from './programs';
import { listVisibleProcesses } from './visible-processes';
import type { VisibleProcess } from './visible-processes';

/*
 * "top" inside a container, copied from docs/real-output/15-processes-and-addresses.md.
 * It prints one screen and ends; the screen that keeps changing comes in phase 2. The
 * load, the times and the memory in use are the values of one recording, set against the
 * simulated host's own memory.
 */

const HOST_MEMORY_KIB = HOST_MEMORY_BYTES / 1024;
const KIB_PER_MIB = 1024;
const LOAD = ['1.20', '0.67', '0.66'];

const BUSYBOX_USED_KIB = 3_164_036;
const BUSYBOX_IDLE = 'CPU:   0% usr   0% sys   0% nic 100% idle   0% io   0% irq   0% sirq';
const PLAIN_BUSYBOX_IDLE =
  'CPU:  0.0% usr  5.0% sys  0.0% nic 95.0% idle  0.0% io  0.0% irq  0.0% sirq';

const GNU_USED_MIB = 855.1;
const GNU_CACHE_MIB = 2347;
/** What the recorded computer had: its free and available memory grow with the host's. */
const RECORDED_TOTAL_MIB = 3371;
const RECORDED_FREE_MIB = 288.4;
const RECORDED_AVAILABLE_MIB = 2515.9;

interface TopOptions {
  /** "-b" prints plain lines, also where there is no terminal. */
  isBatch: boolean;
  /** "-n": how many screens before it ends. Null goes on until "q" or Ctrl+C. */
  screenCount: number | null;
}

export function planTopProgram(words: readonly string[], context: ProgramContext): ProgramPlan {
  const typed = ['top', ...words];
  const options = readOptions(words);
  const isGnu = toolsOf(context.machine, context.container) === 'gnu';
  const processes = listVisibleProcesses(context, typed);
  const hasTerminal = context.process.terminal !== '?';
  if (isGnu && options?.isBatch === false && !hasTerminal) {
    return ran(context, [], 1);
  }
  if (options === null || processes === null || !endsAfterOneScreen(options, context)) {
    return { kind: 'unsupported', what: `${typed.join(' ')} that keeps running` };
  }
  const lines = isGnu ? gnuScreen(processes, context) : busyBoxScreen(processes, context);
  return ran(context, lines, 0);
}

/** Someone who watches a terminal gets one screen. Anything else needs "-n 1" to end. */
function endsAfterOneScreen(options: TopOptions, context: ProgramContext): boolean {
  if (options.screenCount !== null) {
    return options.screenCount === 1;
  }
  return context.isTerminal && !options.isBatch && context.process.pid !== 1;
}

/** "-b", "-n 1" and their short forms "-n1" and "-bn1". Null for anything else. */
function readOptions(words: readonly string[]): TopOptions | null {
  const typed = words.join(' ');
  const match = /^(-b)? ?(?:-?(b)?n ?(\d+))? ?(-b)?$/.exec(typed);
  if (match === null) {
    return null;
  }
  const isBatch = [match[1], match[2], match[4]].some((flag) => flag !== undefined);
  return { isBatch, screenCount: match[3] === undefined ? null : Number(match[3]) };
}

function ran(context: ProgramContext, lines: readonly string[], exitCode: number): ProgramPlan {
  const output = new ShellOutput();
  output.out(lines.map((line) => `${line}\n`).join(''));
  const plan = planShellResult(context.machine, {
    output,
    exitCode,
    title: 'Show the busiest processes',
    narration:
      "The list holds only the container's own processes, but the memory and the load are those of the whole computer.",
  });
  return { kind: 'ran', plan, runsForMs: 0 };
}

function busyBoxScreen(processes: readonly VisibleProcess[], context: ProgramContext): string[] {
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
    isPlain ? PLAIN_BUSYBOX_IDLE : BUSYBOX_IDLE,
    `Load average: ${LOAD.join(' ')} 1/375 ${String(lastPid)}`,
    `  PID  PPID USER     STAT   ${memoryName} %${memoryName} CPU %CPU COMMAND`,
    ...rows,
  ];
}

function gnuScreen(processes: readonly VisibleProcess[], context: ProgramContext): string[] {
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
    `top - ${clock} up 18:08,  ${users},  load average: ${LOAD.join(', ')}`,
    `Tasks: ${padLeft(count, 3)} total,   1 running, ${padLeft(count - 1, 3)} sleeping,   0 stopped,   0 zombie`,
    '%Cpu(s):  0.0 us,  9.1 sy,  0.0 ni, 86.4 id,  4.5 wa,  0.0 hi,  0.0 si,  0.0 st ',
    `MiB Mem : ${amounts[0] ?? ''} total, ${amounts[1] ?? ''} free, ${amounts[2] ?? ''} used, ${amounts[3] ?? ''} buff/cache     `,
    `MiB Swap:   1024.0 total,   1023.4 free,      0.6 used. ${available} avail Mem `,
    '',
    '    PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND',
    ...processes.map((process) => gnuRow(process, context)),
  ];
}

function gnuRow(process: VisibleProcess, context: ProgramContext): string {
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
