import { imageLacks } from '../../behaviours/program-presence';
import { PlanBuilder } from '../../plan/plan-builder';
import { expandWords } from '../../shell/expansion';
import { parseLine } from '../../shell/parser';
import type { ShellCommand, ShellCommandContext, ToolSet } from '../../types/command';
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
import { planShellResult, ShellOutput } from '../shell-output';
import { grepCommand } from '../text-filters/grep';
import { headCommand } from '../text-filters/head';
import { sortCommand } from '../text-filters/sort';
import { tailCommand } from '../text-filters/tail';
import { uniqCommand } from '../text-filters/uniq';
import { wcCommand } from '../text-filters/wc';
import { processEnvironment, toolsOf } from './container-process';
import { planContainerCurl, planNslookup, planPing, planWget } from './network-programs';
import { planPsql, planRedisCli } from './service-clients';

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
  'apk',
  'apt',
  'apt-get',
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
  'ip',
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
  'ps',
  'readlink',
  'redis-server',
  'sed',
  'seq',
  'stat',
  'tar',
  'tee',
  'test',
  'top',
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
    return { kind: 'ran', plan: shared.plan(argumentsAfter, shellContext), runsForMs: 0 };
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

/** Programs that answer only in images that have them. */
const IMAGE_PROGRAMS: Readonly<
  Record<string, (words: readonly string[], context: ProgramContext) => ProgramPlan>
> = {
  curl: planContainerCurl,
  nslookup: planNslookup,
  ping: planPing,
  psql: planPsql,
  'redis-cli': planRedisCli,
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

/** What each image lacks, as recorded; bash is missing from any other BusyBox image. */
function isMissingFromImage(name: string, context: ProgramContext): boolean {
  const lacks = imageLacks(context.container, name);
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
      const result = planProgram(words, { ...context, machine: nextMachine });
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
    if (item === parsed.items.at(-1)) {
      run.lastCommandStep = run.stepCount;
    }
    const problem = runOneCommand(name, words, context, run);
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

/** Runs one command of the line. Returns a reason when the simulator cannot. */
function runOneCommand(
  name: string,
  words: readonly string[],
  context: ProgramContext,
  run: ShellRun,
): string | null {
  const result = planProgram(words, { ...context, machine: run.builder.machine });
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
  const isDash = shell === 'sh' && toolsOf(context.machine, context.container) === 'gnu';
  return {
    kind: 'ran',
    plan: { ...run.builder.succeed(), exitCode },
    runsForMs: run.runsForMs,
    waitingShell: {
      shell,
      untilStep: isDash ? Number.POSITIVE_INFINITY : run.lastCommandStep,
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
