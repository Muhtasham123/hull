import { planUnsupported } from '../commands/docker/errors';
import { rememberLines } from '../commands/host/history';
import { joinLines } from '../commands/shell-output';
import { addExitCodeStep } from './exit-code-step';
import { createLine, PlanBuilder } from './plan-builder';
import type { Machine } from '../types/machine';
import type { Attachment, CommandPlan, OutputLine } from '../types/plan';
import { expandWords, expandWordToText } from '../shell/expansion';
import type { ExpansionContext } from '../shell/expansion';
import { fileDestinations, routeOutput } from '../shell/output-routing';
import type { FileDestination, Routing } from '../shell/output-routing';
import { usesKeywords } from '../shell/keywords';
import { parseLine } from '../shell/parser';
import type { ListItem, Pipeline, SimpleCommand } from '../shell/parser';
import { isAssignment, splitAssignment } from '../shell/assignment';
import { activeSessionOf, SessionShell } from '../shell/session-shell';
import { writeRedirectedFile } from '../shell/redirected-file';

/*
 * Turns a whole typed line into one plan, as docs/03-architecture.md, section 5,
 * describes: each command is planned on the machine as the commands before it left it,
 * and their steps are joined in order.
 */

/** The terminal of the site, until the shell passes its real width. */
const DEFAULT_TERMINAL_COLUMNS = 80;

export interface LineOptions {
  /** Width of the terminal. Lists such as "ls" and "docker images" fit their lines to it. */
  terminalColumns?: number;
  /**
   * The lines typed into the host's bash before this one, oldest first, as the workspace
   * keeps them. "history" lists them. Left out, bash remembers only this line.
   */
  history?: readonly string[];
}

/** Plans everything a typed line does, in the shell that is active. */
export function planLine(
  line: string,
  machine: Machine,
  nowMs: number,
  options: LineOptions = {},
): CommandPlan {
  const runner = new LineRunner(
    machine,
    nowMs,
    options.terminalColumns ?? DEFAULT_TERMINAL_COLUMNS,
    rememberLines([...(options.history ?? []), line]),
  );
  try {
    return runner.run(line);
  } catch (error) {
    if (error instanceof LineStop) {
      return error.plan;
    }
    throw error;
  }
}

/** Stops planning a line that the simulator cannot finish, with the plan to show instead. */
class LineStop extends Error {
  constructor(readonly plan: CommandPlan) {
    super('The line cannot be planned.');
  }
}

/** Collects what a pipe or a $(...) receives. */
interface TextSink {
  text: string;
}

class LineRunner {
  private readonly builder: PlanBuilder;
  private exitCode: number;
  private attachment: Attachment | null = null;
  /** Set once the line hands the keyboard to something else, such as a container's shell. */
  private endedBy: string | null = null;

  constructor(
    private readonly startMachine: Machine,
    private readonly nowMs: number,
    private readonly terminalColumns: number,
    private readonly history: readonly string[],
  ) {
    this.builder = new PlanBuilder(startMachine);
    this.exitCode = activeSessionOf(startMachine).lastExitCode;
  }

  run(line: string): CommandPlan {
    const shell = this.shell();
    const parsed = parseLine(line);
    switch (parsed.kind) {
      case 'syntax-error':
        return this.finish(shell.planSyntaxError(parsed.unexpectedToken));
      case 'incomplete':
        throw this.unsupported('a line that goes on in the next line');
      case 'unsupported':
        throw this.unsupported(parsed.feature);
      case 'parsed':
        if (usesKeywords(parsed.items)) {
          throw this.unsupported(line);
        }
        this.runList(parsed.items, null);
        return this.finish(null);
    }
  }

  private finish(lastPlan: CommandPlan | null): CommandPlan {
    if (lastPlan !== null) {
      this.addSteps(lastPlan, { stdout: { kind: 'terminal' }, stderr: { kind: 'terminal' } }, null);
      this.exitCode = lastPlan.exitCode;
    }
    addExitCodeStep(this.builder, this.exitCode);
    return { ...this.builder.succeed(this.attachment), exitCode: this.exitCode };
  }

  private runList(items: readonly ListItem[], sink: TextSink | null): void {
    for (const item of items) {
      if (!shouldRun(item.runsWhen, this.exitCode)) {
        continue;
      }
      if (this.endedBy !== null) {
        throw this.unsupported(`more commands on the same line after ${this.endedBy}`);
      }
      this.runPipeline(item.pipeline, sink);
    }
  }

  private runPipeline(pipeline: Pipeline, sink: TextSink | null): void {
    let stdin: string | null = null;
    pipeline.commands.forEach((command, index) => {
      const isLast = index === pipeline.commands.length - 1;
      const pipe: TextSink = { text: '' };
      const later = pipeline.commands.length > 1 ? pipeline.commands.slice(index + 1) : null;
      this.runCommand(command, stdin, isLast ? sink : pipe, later);
      stdin = pipe.text;
    });
  }

  private runCommand(
    command: SimpleCommand,
    stdin: string | null,
    sink: TextSink | null,
    laterInPipe: readonly SimpleCommand[] | null,
  ): void {
    if (this.endedBy !== null) {
      throw this.unsupported(`a pipe after ${this.endedBy}`);
    }
    if (this.runAssignments(command)) {
      return;
    }
    const words = expandWords(command.words, this.expansion());
    const routing = this.route(command, sink);
    for (const file of fileDestinations(routing)) {
      if (!this.writeFile(file, '', file.isAppend)) {
        this.exitCode = 1;
        return;
      }
    }
    if (words.length === 0) {
      this.exitCode = 0;
      return;
    }
    const plan = this.shell().planCommand(words, {
      stdin,
      isTerminal: routing.stdout.kind === 'terminal',
      nowMs: this.nowMs + this.builder.elapsedMs,
      listLaterCommands:
        laterInPipe === null ? null : () => laterInPipe.map((later) => this.readWords(later)),
    });
    if (plan.kind === 'unsupported') {
      throw this.unsupported(plan.what);
    }
    const sessionsBefore = this.builder.machine.sessions.length;
    const files = this.addSteps(plan.plan, routing, sink);
    for (const [file, text] of files) {
      this.writeFile(file, text, true);
    }
    this.exitCode = plan.plan.exitCode;
    this.noteHandOver(plan.plan, words, routing, sessionsBefore);
  }

  /** The words of a command that did not start yet, without running a $(...) in them. */
  private readWords(command: SimpleCommand): string[] {
    return expandWords(command.words, {
      ...this.expansion(),
      substitute: (source) => {
        throw this.unsupported(`$(${source}) after a pipe from this command`);
      },
    });
  }

  /** "NAME=value" alone sets a variable. Before a command it would set it for that command only. */
  private runAssignments(command: SimpleCommand): boolean {
    const leading = command.words.findIndex((word) => !isAssignment(word));
    if (command.words.length === 0 || leading === 0) {
      return false;
    }
    if (leading > 0 || command.redirections.length > 0) {
      throw this.unsupported('a variable set for one command only');
    }
    for (const word of command.words) {
      const text = expandWordToText(word, this.expansion());
      const { name, value } = splitAssignment(text);
      const events = this.shell().assignmentEvents(name, value);
      if (events === null) {
        throw this.unsupported(`setting a variable in this shell: ${text}`);
      }
      this.builder.addStep({ title: 'Set a variable', events });
    }
    this.exitCode = 0;
    return true;
  }

  private route(command: SimpleCommand, sink: TextSink | null): Routing {
    const initial: Routing = {
      stdout: sink === null ? { kind: 'terminal' } : { kind: 'capture' },
      stderr: { kind: 'terminal' },
    };
    const result = routeOutput(initial, command.redirections, (word) =>
      expandWordToText(word, this.expansion()),
    );
    if (result.kind === 'unsupported') {
      throw this.unsupported('a redirection to this place');
    }
    return result.routing;
  }

  /**
   * Adds a command's steps. Lines for the screen stay in their step; lines for a pipe,
   * a $(...) or a file are taken out and returned, by file.
   */
  private addSteps(
    plan: CommandPlan,
    routing: Routing,
    sink: TextSink | null,
  ): Map<FileDestination, string> {
    const files = new Map<FileDestination, string>();
    for (const step of plan.steps) {
      const shown: OutputLine[] = [];
      for (const line of step.output) {
        const destination = line.stream === 'stdout' ? routing.stdout : routing.stderr;
        if (destination.kind === 'terminal') {
          shown.push(line);
        } else if (destination.kind === 'capture' && sink !== null) {
          sink.text += joinLines([line]);
        } else if (destination.kind === 'file') {
          files.set(destination, (files.get(destination) ?? '') + joinLines([line]));
        }
      }
      this.builder.addStep({ ...step, output: shown });
    }
    return files;
  }

  /** A command that keeps running, or opens or closes a shell, must be the last one. */
  private noteHandOver(
    plan: CommandPlan,
    words: readonly string[],
    routing: Routing,
    sessionsBefore: number,
  ): void {
    const typed = words.join(' ');
    if (plan.attachment !== null) {
      if (routing.stdout.kind !== 'terminal') {
        throw this.unsupported(`the output of "${typed}" going anywhere but the screen`);
      }
      this.attachment = plan.attachment;
      this.endedBy = `"${typed}", which keeps running`;
      return;
    }
    if (this.builder.machine.sessions.length !== sessionsBefore) {
      this.endedBy = `"${typed}", which changes the shell`;
    }
  }

  /** False when the shell cannot open the file. It has said so, and the command must not run. */
  private writeFile(file: FileDestination, text: string, isAppend: boolean): boolean {
    const result = writeRedirectedFile(
      this.shell().fileContext(this.nowMs + this.builder.elapsedMs),
      {
        typedPath: file.typedPath,
        text,
        isAppend,
      },
    );
    if (result.kind === 'unsupported') {
      throw this.unsupported(`writing to ${file.typedPath}`);
    }
    if (result.kind === 'refused') {
      this.builder.addStep({
        title: 'Error',
        narration: 'The shell cannot open that file, so it does not run the command.',
        output: [createLine(result.message, 'error', 'stderr')],
      });
      return false;
    }
    if (result.events.length > 0) {
      this.builder.addStep({
        title: `Write ${file.typedPath}`,
        narration: null,
        events: result.events,
      });
    }
    return true;
  }

  private expansion(): ExpansionContext {
    const shell = this.shell();
    return {
      readVariable: (name) => (name === '?' ? String(this.exitCode) : shell.readVariable(name)),
      homeDirectory: shell.homeDirectory(),
      substitute: (source) => this.substitute(source),
    };
  }

  /** Runs the line inside $(...) with its stdout kept as text. Its steps stay in the plan. */
  private substitute(source: string): string {
    const parsed = parseLine(source);
    if (parsed.kind !== 'parsed') {
      throw this.unsupported(`$(${source})`);
    }
    const sink: TextSink = { text: '' };
    this.runList(parsed.items, sink);
    return sink.text;
  }

  private shell(): SessionShell {
    return new SessionShell(this.builder.machine, this.terminalColumns, this.history);
  }

  private unsupported(what: string): LineStop {
    return new LineStop(planUnsupported(this.startMachine, what));
  }
}

function shouldRun(runsWhen: ListItem['runsWhen'], exitCode: number): boolean {
  switch (runsWhen) {
    case 'always':
      return true;
    case 'previous-succeeded':
      return exitCode === 0;
    case 'previous-failed':
      return exitCode !== 0;
  }
}
