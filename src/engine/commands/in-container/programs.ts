import { nextProcessId } from '../../behaviours/processes';
import { containerLacks } from '../../behaviours/program-presence';
import { PlanBuilder } from '../../plan/plan-builder';
import { expandWords } from '../../shell/expansion';
import { parseLine } from '../../shell/parser';
import type { ShellCommand, ShellCommandContext, ToolSet } from '../../types/command';
import type { MachineEvent } from '../../types/events';
import type { Container, Machine } from '../../types/machine';
import type { CommandPlan, OutputLine } from '../../types/plan';
import { catCommand } from '../host/cat';
import { cpCommand } from '../host/cp';
import { echoCommand } from '../host/echo';
import { hostnameCommand } from '../host/hostname';
import { lsCommand } from '../host/ls';
import { mkdirCommand } from '../host/mkdir';
import { mvCommand } from '../host/mv';
import { pwdCommand } from '../host/pwd';
import { rmCommand } from '../host/rm';
import { touchCommand } from '../host/touch';
import { whoamiCommand } from '../host/whoami';
import { applyEvents } from '../../state/apply-event';
import type { StartedProgram } from '../../types/machine';
import { unsupportedPartOf } from '../docker/errors';
import { planShellResult, ShellOutput } from '../shell-output';
import { grepCommand } from '../text-filters/grep';
import { headCommand } from '../text-filters/head';
import { sortCommand } from '../text-filters/sort';
import { tailCommand } from '../text-filters/tail';
import { uniqCommand } from '../text-filters/uniq';
import { wcCommand } from '../text-filters/wc';
import { processEnvironment, toolsOf } from './container-process';
import { planIp } from './ip';
import { planApk } from './apk';
import { planAptGet } from './apt-get';
import { planContainerCurl } from './container-curl';
import { planNslookup, planPing, planWget } from './network-programs';
import { planPs } from './ps';
import { planPsql, planRedisCli } from './service-clients';
import { planTopProgram } from './top';

/*
 * Programs a container runs, as its main process ("docker run alpine echo hi") or
 * through "docker exec". Texts come from docs/real-output/08-containers.md.
 */

export type ProgramPlan =
  /** The plan's exit code is the program's. runsForMs is null when it never ends by itself. */
  | { kind: 'ran'; plan: CommandPlan; runsForMs: number | null; waitingShell?: WaitingShell }
  | { kind: 'not-found'; program: string }
  | { kind: 'unsupported'; what: string };

/** "sh -c '...'": the shell waits for the commands of the steps before "untilStep". */
export interface WaitingShell {
  shell: 'sh' | 'bash';
  untilStep: number;
}

/** The program's place among the processes of its container. */
export interface ProgramProcess {
  pid: number;
  /** 0 for the main process and for "docker exec". */
  parentPid: number;
  /** "pts/0", or "?" without a terminal. */
  terminal: string;
  /** True when the student can look at the container while the program runs. */
  isRemembered: boolean;
  /** Processes next to it that the machine does not know: its shell, or the rest of its pipe. */
  listBeside: () => readonly NeighbourProcess[];
}

export interface NeighbourProcess {
  pid: number;
  parentPid: number;
  command: string;
}

export interface ProgramContext {
  machine: Machine;
  container: Container;
  nowMs: number;
  isTerminal: boolean;
  terminalColumns: number;
  /** "docker exec -u", or the container's own user. */
  user: string;
  /** "docker exec -w", or the container's own working directory. */
  workingDir: string;
  /** "docker exec -e", added to the container's variables. */
  extraEnv: Record<string, string>;
  /** Text piped in from the command on the left. Null when the program reads the keyboard. */
  stdin?: string | null;
  /** The shell the student types into, which names itself in messages: "sh" or "bash". */
  shellName?: string;
  process: ProgramProcess;
}

const SHARED_PROGRAMS: readonly ShellCommand[] = [
  catCommand,
  cpCommand,
  echoCommand,
  grepCommand,
  headCommand,
  hostnameCommand,
  lsCommand,
  mkdirCommand,
  mvCommand,
  pwdCommand,
  rmCommand,
  sortCommand,
  tailCommand,
  touchCommand,
  uniqCommand,
  wcCommand,
  whoamiCommand,
];

/**
 * Real programs of these images that the simulator does not run yet. They say so,
 * instead of claiming they are missing.
 */
const KNOWN_UNSIMULATED = new Set([
  'apt',
  'awk',
  'base64',
  'basename',
  'chmod',
  'chown',
  'cut',
  'date',
  'df',
  'dirname',
  'du',
  'find',
  'free',
  'gzip',
  'kill',
  'less',
  'ln',
  'more',
  'mount',
  'nginx',
  'nproc',
  'od',
  'postgres',
  'printf',
  'readlink',
  'redis-server',
  'sed',
  'seq',
  'stat',
  'tar',
  'tee',
  'test',
  'tr',
  'uname',
  'vi',
  'which',
  'xargs',
  'yes',
]);

/** The output of "id", copied for each user and kind of image that was recorded. */
const ID_OUTPUTS: Readonly<Record<string, string>> = {
  'busybox root':
    'uid=0(root) gid=0(root) groups=0(root),0(root),1(bin),2(daemon),3(sys),4(adm),6(disk),10(wheel),11(floppy),20(dialout),26(tape),27(video)',
  'busybox nobody': 'uid=65534(nobody) gid=65534(nobody) groups=65534(nobody)',
  'gnu root': 'uid=0(root) gid=0(root) groups=0(root)',
};

/** The programs a shell in the container can run, for Tab completion. */
export function listProgramNames(machine: Machine, container: Container): string[] {
  const names = [
    ...SHARED_PROGRAMS.map((command) => command.name),
    'env',
    'false',
    'id',
    'sh',
    'sleep',
    'true',
  ];
  if (toolsOf(machine, container) === 'gnu') {
    names.push('bash');
  }
  return names;
}

/** "sh" or "/bin/bash" with nothing after it: a shell that waits for typed commands. */
export function isInteractiveShell(words: readonly string[]): boolean {
  const program = words[0]?.split('/').pop();
  return words.length === 1 && (program === 'sh' || program === 'bash');
}

export function planProgram(words: readonly string[], context: ProgramContext): ProgramPlan {
  const [program = '', ...argumentsAfter] = words;
  const shellContext = createShellContext(context);
  const name = program.split('/').pop() ?? program;
  const shared = SHARED_PROGRAMS.find((command) => command.name === name);
  if (shared !== undefined) {
    return planShared(shared, argumentsAfter, shellContext);
  }
  switch (name) {
    case 'env':
      return planEnv(argumentsAfter, shellContext);
    case 'id':
      return planId(argumentsAfter, shellContext);
    case 'sleep':
      return planSleep(argumentsAfter, shellContext);
    case 'true':
    case 'false':
      return ranWith(shellContext, new ShellOutput(), name === 'true' ? 0 : 1);
    case 'sh':
    case 'bash':
      return planShellIfPresent(name, argumentsAfter, context);
    default:
      return planOther(name, argumentsAfter, context);
  }
}

function planShared(
  command: ShellCommand,
  words: readonly string[],
  context: ShellCommandContext,
): ProgramPlan {
  if (command.name === 'tail' && words.join(' ') === '-f /dev/null') {
    return planEndlessTail(context);
  }
  const plan = command.plan(words, context);
  const unsupported = unsupportedPartOf(plan);
  return unsupported === null
    ? { kind: 'ran', plan, runsForMs: 0 }
    : { kind: 'unsupported', what: unsupported };
}

/** "tail -f /dev/null" waits for lines that never come: a way to keep a container running. */
function planEndlessTail(context: ShellCommandContext): ProgramPlan {
  const builder = new PlanBuilder(context.machine);
  builder.addStep({ title: 'Wait for new lines' });
  return { kind: 'ran', plan: builder.succeed(), runsForMs: null };
}

/** Commands that are part of the shell, so they run without a process of their own. */
const SHELL_BUILTINS = new Set(['cd', 'echo', 'exit', 'false', 'pwd', 'true']);

export function isShellBuiltin(name: string): boolean {
  return SHELL_BUILTINS.has(name);
}

export interface NewProcess extends Omit<ProgramProcess, 'pid' | 'listBeside'> {
  listBeside?: (pid: number) => readonly NeighbourProcess[];
  /** Process IDs that Docker itself takes after the program's. */
  idsUsedAfterwards?: number;
}

/** Plans a program that gets the next process ID of its container. */
export function planAsNewProcess(
  words: readonly string[],
  context: Omit<ProgramContext, 'process'>,
  options: NewProcess,
): ProgramPlan {
  const container = context.machine.containers[context.container.id] ?? context.container;
  const image = context.machine.images[container.imageId];
  if (image === undefined) {
    throw new Error(`Container ${container.name} has no image.`);
  }
  const { parentPid, terminal, isRemembered, listBeside } = options;
  const pid = nextProcessId(context.machine, container, image, context.nowMs);
  const lastPid = pid + (options.idsUsedAfterwards ?? 0);
  const started = {
    type: 'container.programs-started' as const,
    containerId: container.id,
    lastPid,
  };
  const machine = applyEvents(context.machine, [{ ...started, programs: [] }]);
  const process = {
    pid,
    parentPid,
    terminal,
    isRemembered,
    listBeside: () => listBeside?.(pid) ?? [],
  };
  const result = planProgram(words, { ...context, machine, process });
  return startWith({ ...started, programs: [] }, result, words, { ...context, process });
}

/** Puts the event that the program started in front of all it does. */
function startWith(
  event: Extract<MachineEvent, { type: 'container.programs-started' }>,
  result: ProgramPlan,
  words: readonly string[],
  context: ProgramContext,
): ProgramPlan {
  if (result.kind !== 'ran') {
    return result;
  }
  const started: StartedProgram = {
    pid: context.process.pid,
    parentPid: context.process.parentPid,
    user: context.user,
    command: words.join(' '),
    terminal: context.process.terminal,
    startsAtMs: context.nowMs,
    endsAtMs: result.runsForMs === null ? null : context.nowMs + result.runsForMs,
  };
  const isSeen = context.process.isRemembered && result.runsForMs !== 0;
  const events = [{ ...event, programs: isSeen ? [started] : [] }];
  const [first, ...others] = result.plan.steps;
  if (first === undefined) {
    return result;
  }
  const steps = [{ ...first, events: [...events, ...first.events] }, ...others];
  return { ...result, plan: { ...result.plan, steps } };
}

/** Programs that answer only in images that have them. */
const IMAGE_PROGRAMS: Readonly<
  Record<string, (words: readonly string[], context: ProgramContext) => ProgramPlan>
> = {
  apk: planApk,
  'apt-get': planAptGet,
  curl: planContainerCurl,
  ip: planIp,
  nslookup: planNslookup,
  ping: planPing,
  ps: planPs,
  psql: planPsql,
  'redis-cli': planRedisCli,
  top: planTopProgram,
  wget: planWget,
};

// bash is missing from BusyBox images, even when it is only asked to run one command.
function planShellIfPresent(
  name: 'sh' | 'bash',
  argumentsAfter: readonly string[],
  context: ProgramContext,
): ProgramPlan {
  if (isMissingFromImage(name, context)) {
    return { kind: 'not-found', program: name };
  }
  return planShell(name, argumentsAfter, context);
}

function planOther(
  name: string,
  argumentsAfter: readonly string[],
  context: ProgramContext,
): ProgramPlan {
  if (isMissingFromImage(name, context)) {
    return { kind: 'not-found', program: name };
  }
  const planImageProgram = IMAGE_PROGRAMS[name];
  if (planImageProgram !== undefined) {
    return planImageProgram(argumentsAfter, context);
  }
  if (KNOWN_UNSIMULATED.has(name)) {
    return { kind: 'unsupported', what: `${name} inside a container` };
  }
  return { kind: 'not-found', program: name };
}

/** What each image lacks, as recorded, until it is installed; bash is missing from any other BusyBox image. */
function isMissingFromImage(name: string, context: ProgramContext): boolean {
  const lacks = containerLacks(context.container, name);
  if (lacks !== null) {
    return lacks;
  }
  return name === 'bash' && toolsOf(context.machine, context.container) === 'busybox';
}

export function createShellContext(context: ProgramContext): ShellCommandContext {
  const { container, machine } = context;
  const tools = toolsOf(machine, container);
  const env = processEnvironment(container, context.extraEnv, context.user);
  return {
    machine,
    nowMs: context.nowMs,
    stdin: context.stdin ?? null,
    files: { kind: 'container', containerId: container.id },
    tools,
    shellName: context.shellName ?? 'sh',
    currentDirectory: context.workingDir === '' ? '/' : context.workingDir,
    homeDirectory: env['HOME'] ?? '/root',
    user: context.user === '' ? 'root' : context.user,
    hostname: container.hostname,
    env,
    terminalColumns: context.terminalColumns,
    isTerminal: context.isTerminal,
    history: [],
    planWords: (words, _stdin, nextMachine) => {
      const container = nextMachine.containers[context.container.id] ?? context.container;
      const result = planProgram(words, { ...context, machine: nextMachine, container });
      return result.kind === 'ran' ? result.plan : new PlanBuilder(nextMachine).fail('', 127);
    },
  };
}

function ranWith(context: ShellCommandContext, output: ShellOutput, exitCode: number) {
  const plan = planShellResult(context.machine, { output, exitCode, title: 'Run' });
  return { kind: 'ran' as const, plan, runsForMs: 0 };
}

/** A program run by Docker prints its environment in the order Docker made it. */
function planEnv(words: readonly string[], context: ShellCommandContext): ProgramPlan {
  if (words.length > 0) {
    return { kind: 'unsupported', what: ['env', ...words].join(' ') };
  }
  const output = new ShellOutput();
  const lines = Object.entries(context.env).map(([name, value]) => `${name}=${value}\n`);
  output.out(lines.join(''));
  return ranWith(context, output, 0);
}

function planId(words: readonly string[], shellContext: ShellCommandContext): ProgramPlan {
  const text = ID_OUTPUTS[`${shellContext.tools} ${shellContext.user}`];
  if (words.length > 0 || text === undefined) {
    return { kind: 'unsupported', what: ['id', ...words].join(' ') };
  }
  const output = new ShellOutput();
  output.out(`${text}\n`);
  return ranWith(shellContext, output, 0);
}

function planSleep(words: readonly string[], context: ShellCommandContext): ProgramPlan {
  const [duration] = words;
  if (words.length !== 1 || duration === undefined || !/^\d+$/.test(duration)) {
    return { kind: 'unsupported', what: ['sleep', ...words].join(' ') };
  }
  const runsForMs = Number(duration) * 1000;
  const builder = new PlanBuilder(context.machine);
  builder.addStep({ title: 'Sleep', durationMs: runsForMs });
  return { kind: 'ran', plan: builder.succeed(), runsForMs };
}

/**
 * "sh -c '...'" runs a short line of commands joined by &&, || and ;. Pipes and
 * redirection inside it come with the full shell in planLine.
 */
function planShell(
  name: 'sh' | 'bash',
  words: readonly string[],
  context: ProgramContext,
): ProgramPlan {
  const [flag, line, ...rest] = words;
  if (words.length === 0) {
    // With no terminal attached, the shell reads an empty input and ends at once.
    return ranWith(createShellContext(context), new ShellOutput(), 0);
  }
  if (flag !== '-c' || line === undefined || rest.length > 0) {
    return { kind: 'unsupported', what: [name, ...words].join(' ') };
  }
  return runShellLine(name, line, context);
}

interface ShellRun {
  builder: PlanBuilder;
  exitCode: number;
  runsForMs: number | null;
  stepCount: number;
  /** The step where the last command of the line starts. */
  lastCommandStep: number;
  /** The whole line, as "ps" shows the shell that runs it. */
  shellCommand: string;
}

function runShellLine(name: 'sh' | 'bash', line: string, context: ProgramContext): ProgramPlan {
  const parsed = parseLine(line);
  if (parsed.kind !== 'parsed') {
    return { kind: 'unsupported', what: `${name} -c '${line}'` };
  }
  const run: ShellRun = {
    builder: new PlanBuilder(context.machine),
    exitCode: 0,
    runsForMs: 0,
    stepCount: 0,
    lastCommandStep: Number.POSITIVE_INFINITY,
    shellCommand: `${name} -c ${line}`,
  };
  for (const item of parsed.items) {
    if (!shouldRun(item.runsWhen, run.exitCode)) {
      continue;
    }
    const [command, ...piped] = item.pipeline.commands;
    if (command === undefined || piped.length > 0 || command.redirections.length > 0) {
      return { kind: 'unsupported', what: `${name} -c '${line}'` };
    }
    const words = expandWords(command.words, shellExpansion(context, run));
    if (words[0] === 'exit') {
      return finishShell(name, run, Number(words[1] ?? run.exitCode), context);
    }
    const isLast = item === parsed.items.at(-1);
    if (isLast) {
      run.lastCommandStep = run.stepCount;
    }
    const problem = runOneCommand(name, words, context, run, isLast);
    if (problem !== null) {
      return { kind: 'unsupported', what: `${name} -c '${line}'` };
    }
  }
  return finishShell(name, run, run.exitCode, context);
}

function shouldRun(
  runsWhen: 'always' | 'previous-succeeded' | 'previous-failed',
  exitCode: number,
) {
  if (runsWhen === 'always') {
    return true;
  }
  return runsWhen === 'previous-succeeded' ? exitCode === 0 : exitCode !== 0;
}

function shellExpansion(context: ProgramContext, run: ShellRun) {
  const env = processEnvironment(context.container, context.extraEnv, context.user);
  return {
    readVariable: (variable: string) => (variable === '?' ? String(run.exitCode) : env[variable]),
    homeDirectory: env['HOME'] ?? '/root',
    substitute: () => '',
  };
}

/**
 * The last command of a line runs in the shell's own process, except in dash. Any other
 * gets the next process ID, while the shell waits for it.
 */
function planShellCommand(
  shell: string,
  words: readonly string[],
  context: ProgramContext,
  run: ShellRun,
  isLast: boolean,
): ProgramPlan {
  const { process } = context;
  const { machine } = run.builder;
  const commandContext = {
    ...context,
    machine,
    // An earlier command of the line may have changed the container.
    container: machine.containers[context.container.id] ?? context.container,
    nowMs: context.nowMs + (run.runsForMs ?? 0),
  };
  if (isShellBuiltin(words[0] ?? '')) {
    return planProgram(words, commandContext);
  }
  if (isLast && !isDash(shell, context)) {
    const result = planProgram(words, commandContext);
    const lastPid = machine.containers[context.container.id]?.programs.lastPid ?? process.pid;
    const started = {
      type: 'container.programs-started' as const,
      containerId: context.container.id,
      lastPid,
      programs: [],
    };
    return startWith(started, result, words, commandContext);
  }
  const waitingShell = {
    pid: process.pid,
    parentPid: process.parentPid,
    command: run.shellCommand,
  };
  return planAsNewProcess(words, commandContext, {
    parentPid: process.pid,
    terminal: process.terminal,
    isRemembered: process.isRemembered,
    listBeside: () => [...process.listBeside(), waitingShell],
  });
}

/** dash is the sh of Debian and Ubuntu. */
function isDash(shell: string, context: ProgramContext): boolean {
  return shell === 'sh' && toolsOf(context.machine, context.container) === 'gnu';
}

/** Runs one command of the line. Returns a reason when the simulator cannot. */
function runOneCommand(
  name: string,
  words: readonly string[],
  context: ProgramContext,
  run: ShellRun,
  isLast: boolean,
): string | null {
  const result = planShellCommand(name, words, context, run, isLast);
  if (result.kind === 'unsupported') {
    return result.what;
  }
  if (result.kind === 'not-found') {
    const tools = toolsOf(context.machine, context.container);
    const notFound = notFoundLine(name, words[0] ?? '', tools);
    if (notFound === null) {
      return words.join(' ');
    }
    run.exitCode = 127;
    run.builder.addStep({ title: 'Not found', output: [notFound] });
    run.stepCount += 1;
    return null;
  }
  for (const step of result.plan.steps) {
    run.builder.addStep(step);
    run.stepCount += 1;
  }
  run.exitCode = result.plan.exitCode;
  run.runsForMs =
    result.runsForMs === null || run.runsForMs === null ? null : run.runsForMs + result.runsForMs;
  return null;
}

/**
 * bash and BusyBox sh become the last command of the line instead of waiting for it.
 * dash, the sh of Debian and Ubuntu, waits for that one too.
 */
function finishShell(
  shell: 'sh' | 'bash',
  run: ShellRun,
  exitCode: number,
  context: ProgramContext,
): ProgramPlan {
  return {
    kind: 'ran',
    plan: { ...run.builder.succeed(), exitCode },
    runsForMs: run.runsForMs,
    waitingShell: {
      shell,
      untilStep: isDash(shell, context) ? Number.POSITIVE_INFINITY : run.lastCommandStep,
    },
  };
}

/**
 * "bash: line 1: ping: command not found", as "docker run --rm ubuntu bash -c ping"
 * printed, and BusyBox's "sh: nosuchcmd: not found" from 05-shells.md. Ubuntu's sh is
 * dash, whose message was not recorded.
 */
function notFoundLine(shell: string, program: string, tools: ToolSet): OutputLine | null {
  if (shell === 'bash') {
    return errorLine(`bash: line 1: ${program}: command not found`);
  }
  return tools === 'busybox' ? errorLine(`sh: ${program}: not found`) : null;
}

function errorLine(text: string): OutputLine {
  return { stream: 'stderr', text, tone: 'error', replaceKey: null, hasNewline: true };
}
