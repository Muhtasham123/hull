import { execTerminalOf, mainTerminalOf } from '../behaviours/processes';
import { addExitStep } from '../commands/docker/container/container-lifecycle';
import { planUnsupported } from '../commands/docker/errors';
import { planDockerCommand } from '../commands/docker/plan-docker-command';
import { cdCommand } from '../commands/host/cd';
import { HOST_COMMANDS, HOST_UNSIMULATED } from '../commands/host/host-commands';
import { toolsOf } from '../commands/in-container/container-process';
import {
  createShellContext,
  isInteractiveShell,
  isShellBuiltin,
  planAsNewProcess,
  planProgram,
} from '../commands/in-container/programs';
import type {
  NeighbourProcess,
  ProgramContext,
  ProgramPlan,
} from '../commands/in-container/programs';
import {
  canSetVariable,
  environmentOf,
  shellKindOf,
} from '../commands/in-container/shell-environment';
import type { ContainerShell } from '../commands/in-container/shell-environment';
import { notFoundMessage } from '../commands/shell-message';
import { exportCommand } from '../commands/host/export';
import { createLine, PlanBuilder } from '../plan/plan-builder';
import type { ShellCommandContext } from '../types/command';
import type { MachineEvent } from '../types/events';
import type { ContainerSession, HostSession, Machine, ShellSession } from '../types/machine';
import type { CommandPlan } from '../types/plan';

/*
 * The shell the student types into: bash on the host, or the shell of a container after
 * "docker run -it". Each finds the program for a command and names itself in errors.
 * Texts from docs/real-output/05-shells.md.
 */

export type CommandResult =
  { kind: 'planned'; plan: CommandPlan } | { kind: 'unsupported'; what: string };

export interface CommandInput {
  stdin: string | null;
  isTerminal: boolean;
  nowMs: number;
  /** The commands after this one in its pipe, which run at the same time. Null without a pipe. */
  listLaterCommands: (() => string[][]) | null;
}

const BASH_SYNTAX_EXIT_CODE = 2;
const NOT_FOUND_EXIT_CODE = 127;

/** The shell that gets the next typed line: the last one opened. */
export function activeSessionOf(machine: Machine): ShellSession {
  return machine.sessions.at(-1) ?? machine.sessions[0];
}

export class SessionShell {
  private readonly session: ShellSession;

  constructor(
    private readonly machine: Machine,
    private readonly terminalColumns: number,
    /** The lines the host's bash remembers, for "history". */
    private readonly history: readonly string[] = [],
  ) {
    this.session = activeSessionOf(machine);
  }

  planCommand(words: readonly string[], input: CommandInput): CommandResult {
    if (this.session.kind === 'host') {
      return this.planOnHost(this.session, words, input);
    }
    return this.planInContainer(this.session, words, input);
  }

  planSyntaxError(token: string): CommandPlan {
    if (this.shellName() !== 'bash') {
      return planUnsupported(this.machine, `a line sh cannot read, near "${token}"`);
    }
    return new PlanBuilder(this.machine).fail(
      `bash: syntax error near unexpected token \`${token}'`,
      BASH_SYNTAX_EXIT_CODE,
    );
  }

  /** "NAME=value" changes an exported variable, or else makes one only the shell sees. */
  assignmentEvents(name: string, value: string): MachineEvent[] | null {
    const isHost = this.session.kind === 'host';
    if (!isHost && !canSetVariable(name, value, this.readVariable('PATH') ?? '')) {
      return null;
    }
    const exported = isHost ? this.session.env : this.containerEnvironment(this.session);
    if (name in exported) {
      return [{ type: 'session.variable-set', name, value }];
    }
    return [{ type: 'session.shell-variable-set', name, value }];
  }

  readVariable(name: string): string | undefined {
    const { session } = this;
    const exported = session.kind === 'host' ? session.env : this.containerEnvironment(session);
    return exported[name] ?? session.shellVariables[name];
  }

  private containerEnvironment(session: ContainerSession): Record<string, string> {
    return environmentOf({
      container: this.containerOf(session),
      user: session.user,
      extraEnv: session.env,
      hasTerminal: true,
      directory: session.currentDirectory,
      shell: this.containerShell(session),
    });
  }

  private containerShell(session: ContainerSession): ContainerShell {
    const kind = shellKindOf(session.shell, toolsOf(this.machine, this.containerOf(session)));
    return {
      kind,
      runsLine: false,
      level: kind === 'dash' ? null : 1,
      unexported: session.shellVariables,
      previousDirectory: session.previousDirectory,
    };
  }

  homeDirectory(): string {
    return this.readVariable('HOME') ?? '/';
  }

  /** A context for writing the files a redirection names. */
  fileContext(nowMs: number): ShellCommandContext {
    const input = { stdin: null, isTerminal: false, nowMs, listLaterCommands: null };
    if (this.session.kind === 'host') {
      return this.hostContext(this.session, input);
    }
    return createShellContext(this.programContext(this.session, input));
  }

  private planOnHost(
    session: HostSession,
    words: readonly string[],
    input: CommandInput,
  ): CommandResult {
    const [name = '', ...rest] = words;
    if (name === 'docker') {
      const plan = planDockerCommand(words, {
        machine: this.machine,
        nowMs: input.nowMs,
        stdin: input.stdin,
        terminalColumns: this.terminalColumns,
        isTerminal: input.isTerminal,
      });
      return { kind: 'planned', plan };
    }
    const command = HOST_COMMANDS.find((candidate) => candidate.name === name);
    if (command !== undefined) {
      return { kind: 'planned', plan: command.plan(rest, this.hostContext(session, input)) };
    }
    if (HOST_UNSIMULATED.has(name) || name.includes('/')) {
      return { kind: 'unsupported', what: words.join(' ') };
    }
    const plan = new PlanBuilder(this.machine).fail(
      `bash: ${name}: command not found`,
      NOT_FOUND_EXIT_CODE,
    );
    return { kind: 'planned', plan };
  }

  private hostContext(session: HostSession, input: CommandInput): ShellCommandContext {
    return {
      machine: this.machine,
      nowMs: input.nowMs,
      stdin: input.stdin,
      files: { kind: 'host' },
      tools: 'gnu',
      shellKind: 'bash',
      runsShellLine: false,
      currentDirectory: session.currentDirectory,
      homeDirectory: session.env['HOME'] ?? '/home/student',
      user: session.user,
      hostname: session.hostname,
      env: session.env,
      shellVariables: session.shellVariables,
      canSet: () => true,
      terminalColumns: this.terminalColumns,
      isTerminal: input.isTerminal,
      history: this.history,
      planWords: (words, stdin, nextMachine) => {
        const shell = new SessionShell(nextMachine, this.terminalColumns, this.history);
        const result = shell.planCommand(words, {
          stdin,
          isTerminal: false,
          nowMs: input.nowMs,
          listLaterCommands: null,
        });
        return result.kind === 'planned' ? result.plan : planUnsupported(nextMachine, result.what);
      },
    };
  }

  private planInContainer(
    session: ContainerSession,
    words: readonly string[],
    input: CommandInput,
  ): CommandResult {
    const [name = '', ...rest] = words;
    if (name === 'exit') {
      return this.planExit(session, rest, input.nowMs);
    }
    if (isInteractiveShell(words)) {
      return { kind: 'unsupported', what: `a shell inside the shell of a container: ${name}` };
    }
    const context = this.programContext(session, input);
    const builtin = [cdCommand, exportCommand].find((command) => command.name === name);
    if (builtin !== undefined) {
      return { kind: 'planned', plan: builtin.plan(rest, createShellContext(context)) };
    }
    const result = this.planTypedProgram(session, words, context, input);
    switch (result.kind) {
      case 'ran':
        return { kind: 'planned', plan: result.plan };
      case 'unsupported':
        return result;
      case 'not-found':
        return this.planNotFound(session, name);
      case 'bad-path':
        return { kind: 'unsupported', what: `${words.join(' ')} in a typed shell` };
    }
  }

  /** A program gets a process of its own. So does a command of the shell inside a pipe. */
  private planTypedProgram(
    session: ContainerSession,
    words: readonly string[],
    context: ProgramContext,
    input: CommandInput,
  ): ProgramPlan {
    if (isShellBuiltin(words[0] ?? '') && input.listLaterCommands === null) {
      return planProgram(words, context);
    }
    return planAsNewProcess(words, context, {
      parentPid: session.pid,
      terminal: context.process.terminal,
      isRemembered: false,
      listBeside: (pid) => listPipeNeighbours(session, pid, input),
    });
  }

  private planNotFound(session: ContainerSession, name: string): CommandResult {
    const { kind } = this.containerShell(session);
    const message = notFoundMessage({ shellKind: kind, runsShellLine: false }, name);
    if (message === null) {
      return { kind: 'unsupported', what: `${name} in sh` };
    }
    const plan = new PlanBuilder(this.machine).fail(message, NOT_FOUND_EXIT_CODE);
    return { kind: 'planned', plan };
  }

  /**
   * Leaving the shell. bash prints "exit", BusyBox sh prints nothing. When the shell is
   * the container's main process, the container stops with its exit code.
   */
  private planExit(
    session: ContainerSession,
    words: readonly string[],
    nowMs: number,
  ): CommandResult {
    if (words.length > 1 || (words[0] !== undefined && !/^\d+$/.test(words[0]))) {
      return { kind: 'unsupported', what: `exit ${words.join(' ')}` };
    }
    const exitCode = (words[0] === undefined ? session.lastExitCode : Number(words[0])) % 256;
    const builder = new PlanBuilder(this.machine);
    builder.addStep({
      title: 'Leave the shell',
      narration: session.isMainProcess
        ? 'The shell was the main process of the container, so leaving it stops the container.'
        : 'The shell ends. The container goes on running its main process.',
      events: [{ type: 'session.closed' }],
      output: session.shell === 'bash' ? [createLine('exit', 'normal', 'stderr')] : [],
    });
    if (session.isMainProcess) {
      addExitStep(builder, session.containerId, nowMs, exitCode);
    }
    return { kind: 'planned', plan: { ...builder.succeed(), exitCode } };
  }

  private programContext(session: ContainerSession, input: CommandInput): ProgramContext {
    const container = this.containerOf(session);
    return {
      machine: this.machine,
      container,
      nowMs: input.nowMs,
      isTerminal: input.isTerminal,
      terminalColumns: this.terminalColumns,
      user: session.user,
      workingDir: session.currentDirectory,
      extraEnv: session.env,
      stdin: input.stdin,
      shell: this.containerShell(session),
      process: {
        pid: session.pid,
        parentPid: 0,
        terminal: session.isMainProcess
          ? mainTerminalOf(container)
          : execTerminalOf(container, true),
        isRemembered: false,
        listBeside: () => [],
      },
    };
  }

  private containerOf(session: ContainerSession) {
    const container = this.machine.containers[session.containerId];
    if (container === undefined) {
      throw new Error(`The shell's container ${session.containerId} does not exist.`);
    }
    return container;
  }

  private shellName(): string {
    return this.session.kind === 'host' ? 'bash' : this.session.shell;
  }
}

/** The other side of a pipe starts at the same moment, with the next process IDs. */
function listPipeNeighbours(
  session: ContainerSession,
  pid: number,
  input: CommandInput,
): NeighbourProcess[] {
  const later = input.listLaterCommands?.() ?? [];
  return later.map((words, index) => ({
    pid: pid + index + 1,
    parentPid: session.pid,
    command: (session.shell === 'bash' ? withColour(words) : words).join(' '),
  }));
}

/** Ubuntu's bash turns "grep" and "ls" into "grep --color=auto" and "ls --color=auto". */
function withColour(words: readonly string[]): readonly string[] {
  const [name = '', ...rest] = words;
  return name === 'grep' || name === 'ls' ? [name, '--color=auto', ...rest] : words;
}
