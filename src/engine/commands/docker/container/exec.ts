import { execTerminalOf, nextProcessId } from '../../../behaviours/processes';
import { PlanBuilder } from '../../../plan/plan-builder';
import { lookUpContainer } from '../../../state/selectors';
import type { CommandContext, CommandDefinition, ParsedCommand } from '../../../types/command';
import type { Container, ContainerSession } from '../../../types/machine';
import type { CommandPlan, OutputLine } from '../../../types/plan';
import { hasBash } from '../../in-container/container-process';
import {
  describePathProblem,
  exitCodeOfProblem,
  findPathProblem,
} from '../../in-container/program-path';
import type { PathProblem } from '../../in-container/program-path';
import { isInteractiveShell, planAsNewProcess } from '../../in-container/programs';
import type { ProgramPlan } from '../../in-container/programs';
import { planUnsupported } from '../errors';
import { readEnvironmentList } from './container-options';
import { requireImage } from './container-lifecycle';
import { isRestartingMessage, noSuchContainer } from './each-container';

/*
 * "docker exec": run one more program in a container that is already running. Texts
 * from docs/real-output/08-containers.md, 04-registry-and-errors.md and 05-shells.md.
 */

export const execCommand: CommandDefinition = {
  path: ['docker', 'container', 'exec'],
  aliases: [['docker', 'exec']],
  completes: 'containers',
  summary: 'Execute a command in a running container',
  usage: 'docker container exec [OPTIONS] CONTAINER COMMAND [ARG...]',
  options: [
    { name: 'detach', shortName: 'd', kind: 'flag', description: 'Run command in the background' },
    { name: 'env', shortName: 'e', kind: 'list', description: 'Set environment variables' },
    { name: 'interactive', shortName: 'i', kind: 'flag', description: 'Keep STDIN open' },
    { name: 'tty', shortName: 't', kind: 'flag', description: 'Allocate a pseudo-TTY' },
    { name: 'user', shortName: 'u', kind: 'text', description: 'Username or UID' },
    { name: 'workdir', shortName: 'w', kind: 'text', description: 'Working directory' },
  ],
  minArguments: 2,
  maxArguments: null,
  stopsAtFirstArgument: true,
  plan: planExec,
};

/** A command longer than this would hold the prompt for longer than a lesson should. */
const LONGEST_FOREGROUND_MS = 8000;
const NOT_FOUND_EXIT_CODE = 127;
/** Docker's own work for an exec uses about this many process IDs after the program's. */
const IDS_USED_BY_EXEC = 5;

interface ExecRequest {
  words: readonly string[];
  isDetached: boolean;
  isInteractive: boolean;
  hasTty: boolean;
  user: string;
  workingDir: string;
  extraEnv: Record<string, string>;
}

function planExec(parsed: ParsedCommand, context: CommandContext): CommandPlan {
  const [typed = '', ...words] = parsed.arguments;
  const builder = new PlanBuilder(context.machine);
  const found = lookUpContainer(context.machine, typed);
  if (found.kind === 'ambiguous') {
    return planUnsupported(
      context.machine,
      `a container ID prefix that fits more than one: ${typed}`,
    );
  }
  if (found.kind === 'missing') {
    return builder.fail(noSuchContainer(typed), 1);
  }
  const container = found.value;
  const stateProblem = describeStateProblem(container, typed);
  if (stateProblem !== null) {
    return builder.fail(stateProblem, 1);
  }
  const request = readRequest(parsed, words, container, context);
  const unsupported = findUnsupportedCombination(request, context);
  if (unsupported !== null) {
    return planUnsupported(context.machine, unsupported);
  }
  builder.addStep({
    title: 'Ask the daemon',
    narration: `The docker command asks the daemon to start one more process inside ${container.name}.`,
    events: [
      { type: 'trace.api-request', method: 'POST', path: `/containers/${container.name}/exec` },
    ],
    durationMs: 200,
  });
  if (request.isInteractive && request.hasTty && isInteractiveShell(request.words)) {
    return planOpenShell(builder, container, request, context.nowMs);
  }
  return planRun(builder, container, request, context);
}

/** exec needs a running process to join. These messages are Docker's. */
function describeStateProblem(container: Container, typed: string): string | null {
  switch (container.status) {
    case 'running':
      return null;
    case 'paused':
      return `Error response from daemon: Container ${typed} is paused, unpause the container before exec`;
    case 'created':
    case 'exited':
    case 'dead':
      return `Error response from daemon: container ${container.id} is not running`;
    case 'restarting':
      return isRestartingMessage(container);
  }
}

function readRequest(
  parsed: ParsedCommand,
  words: readonly string[],
  container: Container,
  context: CommandContext,
): ExecRequest {
  const { options } = parsed;
  const user = typeof options['user'] === 'string' ? options['user'] : container.user;
  const workingDir =
    typeof options['workdir'] === 'string' ? options['workdir'] : container.workingDir;
  const envEntries = Array.isArray(options['env']) ? options['env'] : [];
  return {
    words,
    isDetached: options['detach'] === true,
    isInteractive: options['interactive'] === true,
    hasTty: options['tty'] === true,
    user,
    workingDir: workingDir === '' ? '/' : workingDir,
    extraEnv: readEnvironmentList(envEntries, context.machine),
  };
}

function findUnsupportedCombination(request: ExecRequest, context: CommandContext): string | null {
  if (request.isDetached && (request.isInteractive || request.hasTty)) {
    return 'docker exec with -d and -i or -t together';
  }
  if (request.isInteractive && !request.hasTty && context.stdin === null) {
    return 'docker exec -i that reads the keyboard without a terminal';
  }
  if (request.hasTty && !request.isInteractive && isInteractiveShell(request.words)) {
    return 'docker exec -t with a shell but without -i';
  }
  return null;
}

/** "docker exec -it web sh": the terminal now talks to a second shell in the container. */
function planOpenShell(
  builder: PlanBuilder,
  container: Container,
  request: ExecRequest,
  nowMs: number,
): CommandPlan {
  const [path = ''] = request.words;
  const problem = findPathProblem(path, container, request.workingDir);
  if (problem === 'goes-through-file') {
    return planUnsupported(builder.machine, `running ${path}`);
  }
  if (problem !== null && problem !== 'unknown') {
    return failBadPath(builder, path, problem);
  }
  const program = path.split('/').pop();
  if (program === 'bash' && !hasBash(builder.machine, container)) {
    return path.includes('/')
      ? failBadPath(builder, path, 'no-such-file')
      : failNotFound(builder, 'bash');
  }
  const image = requireImage(builder.machine, container);
  const pid = nextProcessId(builder.machine, container, image, nowMs);
  const session: ContainerSession = {
    kind: 'container',
    containerId: container.id,
    shell: program === 'bash' ? 'bash' : 'sh',
    currentDirectory: request.workingDir,
    isMainProcess: false,
    pid,
    command: request.words.join(' '),
    openedAtMs: nowMs,
    lastExitCode: 0,
    user: request.user,
    env: request.extraEnv,
    shellVariables: {},
    previousDirectory: null,
  };
  builder.addStep({
    title: 'Attach the terminal',
    narration:
      'A second shell starts next to the main process. Leaving it leaves the container running.',
    events: [
      {
        type: 'container.programs-started',
        containerId: container.id,
        lastPid: pid + IDS_USED_BY_EXEC,
        programs: [],
      },
      { type: 'session.opened', session },
    ],
    durationMs: 300,
  });
  return builder.succeed();
}

function planRun(
  builder: PlanBuilder,
  container: Container,
  request: ExecRequest,
  context: CommandContext,
): CommandPlan {
  const programContext = {
    machine: builder.machine,
    container,
    nowMs: context.nowMs,
    isTerminal: request.hasTty,
    terminalColumns: context.terminalColumns,
    user: request.user,
    workingDir: request.workingDir,
    extraEnv: request.extraEnv,
    // Without -i the program's input is closed, so it reads nothing.
    stdin: request.isInteractive ? context.stdin : '',
  };
  const result = planAsNewProcess(request.words, programContext, {
    parentPid: 0,
    terminal: execTerminalOf(container, request.hasTty),
    idsUsedAfterwards: IDS_USED_BY_EXEC,
    // The student waits for any other program, so nobody can see it later.
    isRemembered: request.isDetached,
  });
  return finishRun(builder, result, request);
}

function finishRun(builder: PlanBuilder, result: ProgramPlan, request: ExecRequest): CommandPlan {
  if (result.kind === 'not-found') {
    return failNotFound(builder, result.program);
  }
  if (result.kind === 'bad-path') {
    return failBadPath(builder, result.path, result.problem);
  }
  if (result.kind === 'unsupported') {
    return planUnsupported(builder.machine, result.what);
  }
  const { plan, runsForMs } = result;
  if (!request.isDetached && runsTooLong(runsForMs)) {
    return planUnsupported(
      builder.machine,
      `docker exec ${request.words.join(' ')} in the foreground`,
    );
  }
  return addRunStep(builder, plan, runsForMs ?? 0, request);
}

// A program that never ends, or runs for long, would need Ctrl+C on an exec, which is not built.
function runsTooLong(runsForMs: number | null): boolean {
  return runsForMs === null || runsForMs > LONGEST_FOREGROUND_MS;
}

function addRunStep(
  builder: PlanBuilder,
  plan: CommandPlan,
  runsForMs: number,
  request: ExecRequest,
): CommandPlan {
  const events = plan.steps.flatMap((step) => step.events);
  const output = request.isDetached ? [] : plan.steps.flatMap((step) => step.output);
  builder.addStep({
    title: request.isDetached ? 'Run in the background' : 'Run the program',
    narration: request.isDetached
      ? 'The program runs inside the container, and the prompt comes back at once.'
      : 'The program runs inside the container, next to its main process.',
    events,
    // With a terminal, the program's errors reach the screen through the same stream.
    output: request.hasTty ? output.map(toStdout) : output,
    durationMs: request.isDetached ? 0 : runsForMs,
  });
  // "top" goes on until the student ends it.
  const finished = builder.succeed(plan.attachment);
  return { ...finished, exitCode: request.isDetached ? 0 : plan.exitCode };
}

function failNotFound(builder: PlanBuilder, program: string): CommandPlan {
  return builder.fail(
    `OCI runtime exec failed: exec failed: unable to start container process: exec: "${program}": executable file not found in $PATH`,
    NOT_FOUND_EXIT_CODE,
  );
}

function failBadPath(builder: PlanBuilder, path: string, problem: PathProblem): CommandPlan {
  return builder.fail(
    `OCI runtime exec failed: exec failed: unable to start container process: ${describePathProblem(path, problem)}`,
    exitCodeOfProblem(problem),
  );
}

function toStdout(line: OutputLine): OutputLine {
  return { ...line, stream: 'stdout' };
}
