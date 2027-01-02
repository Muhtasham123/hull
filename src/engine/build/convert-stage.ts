import type { CommandForm, Instruction } from '../dockerfile/instruction';
import { fillVariables } from '../dockerfile/variables';
import { normalisePath } from '../files/paths';
import { BuildProblem } from './build-problem';
import {
  quoteWords,
  readPorts,
  readStopSignal,
  toHealthcheck,
  toHealthcheckText,
} from './setting-texts';
import type { ConvertedStage, StageStep } from './stage-step';
import type { Stage } from './stages';
import { DEFAULT_SHELL } from './stage-config';
import type { StageConfig } from './stage-config';
import type { Warnings } from './warnings';

/*
 * Turns the instructions of one stage into steps, with every variable filled in. Nothing runs
 * yet: a mistake in the last line ends a real build before its first step, too.
 */

/** What only changes a setting, in a way of its own. */
type SettingInstruction = Exclude<Instruction, { kind: OtherKind }>;

type OtherKind =
  'from' | 'run' | 'copy' | 'add' | 'workdir' | 'env' | 'label' | 'arg' | 'cmd' | 'entrypoint';

function isSetting(instruction: Instruction): instruction is SettingInstruction {
  return ['user', 'expose', 'volume', 'stopsignal', 'shell', 'healthcheck'].includes(
    instruction.kind,
  );
}

export interface ConvertOptions {
  config: StageConfig;
  buildArgs: Readonly<Record<string, string>>;
  globalArgs: Readonly<Record<string, string>>;
  warnings: Warnings;
}

export function convertStage(stage: Stage, options: ConvertOptions): ConvertedStage {
  return new StageConverter(stage, options).convert();
}

class StageConverter {
  private config: StageConfig;
  private readonly args: Record<string, string> = {};
  private readonly steps: StageStep[] = [];
  /** Every ARG of the stage, also those that never got a value. */
  private readonly argNames = new Set<string>();
  /** WORKDIR with an empty path makes no step, but Docker still counts it. */
  private emptySteps = 0;
  private hasAbsoluteWorkdir = false;
  private hasOwnCommand = false;

  constructor(
    private readonly stage: Stage,
    private readonly options: ConvertOptions,
  ) {
    this.config = options.config;
  }

  convert(): ConvertedStage {
    const { stage, options } = this;
    options.warnings.checkRepeated(stage.instructions);
    for (const instruction of stage.instructions) {
      this.convertOne(instruction);
    }
    const fromCount = stage.base.kind === 'image' ? 1 : 0;
    const fileSteps = this.steps.filter(({ kind }) => kind !== 'setting').length;
    return {
      stage,
      steps: this.steps,
      config: this.config,
      stepCount: fromCount + fileSteps + this.emptySteps,
    };
  }

  private convertOne(instruction: Instruction): void {
    if (isSetting(instruction)) {
      this.changeSetting(instruction);
      return;
    }
    switch (instruction.kind) {
      case 'from':
        return;
      case 'run':
        this.addRun(instruction);
        return;
      case 'copy':
      case 'add':
        this.addCopy(instruction);
        return;
      case 'workdir':
        this.addWorkdir(instruction);
        return;
      case 'env':
      case 'label':
      case 'arg':
        this.setPairs(instruction);
        return;
      case 'cmd':
      case 'entrypoint':
        this.setCommand(instruction);
    }
  }

  private changeSetting(instruction: SettingInstruction): void {
    switch (instruction.kind) {
      case 'user': {
        const user = this.fill(instruction.value, instruction);
        this.set({ user }, `USER ${user}`);
        return;
      }
      case 'expose': {
        const ports = this.fillAll(instruction.values, instruction).flatMap((port) =>
          readPorts(port, instruction),
        );
        const exposedPorts = [...new Set([...this.config.exposedPorts, ...ports])].sort();
        this.set({ exposedPorts }, `EXPOSE ${[...ports].sort().join(' ')}`);
        return;
      }
      case 'volume': {
        const paths = this.fillAll(instruction.values, instruction);
        const volumePaths = [...new Set([...this.config.volumePaths, ...paths])];
        this.set({ volumePaths }, `VOLUME [${paths.join(' ')}]`);
        return;
      }
      case 'stopsignal': {
        const stopSignal = readStopSignal(this.fill(instruction.value, instruction), instruction);
        this.set({ stopSignal }, `STOPSIGNAL ${stopSignal}`);
        return;
      }
      case 'shell':
        this.set({ shell: instruction.words }, `SHELL [${instruction.words.join(' ')}]`);
        return;
      case 'healthcheck': {
        const healthcheck = toHealthcheck(instruction);
        this.set({ healthcheck }, toHealthcheckText(healthcheck));
      }
    }
  }

  private set(change: Partial<StageConfig>, createdBy: string): void {
    this.config = { ...this.config, ...change };
    this.steps.push({ kind: 'setting', createdBy });
  }

  /** ENV wins over an ARG with the same name. */
  private readVariable = (name: string): string | undefined =>
    this.config.env[name] ?? this.args[name];

  private fill(text: string, instruction: Instruction): string {
    const filled = fillVariables(text, this.readVariable);
    switch (filled.kind) {
      case 'wrong':
        throw new BuildProblem('wrong', filled.message, instruction);
      case 'unsupported':
        throw new BuildProblem('unsupported', filled.what);
      case 'filled': {
        const names = [...Object.keys(this.config.env), ...Object.keys(this.args)];
        this.options.warnings.checkUndefined(instruction, filled.undefinedNames, names);
        return filled.text;
      }
    }
  }

  private fillAll(texts: readonly string[], instruction: Instruction): string[] {
    return texts.map((text) => this.fill(text, instruction));
  }

  private nameOf(instruction: Instruction): string {
    const filled = fillVariables(instruction.text, this.readVariable, { removesQuotes: false });
    return filled.kind === 'filled' ? filled.text : instruction.text;
  }

  private setPairs(instruction: Extract<Instruction, { kind: 'env' | 'label' | 'arg' }>): void {
    const keyword = instruction.kind.toUpperCase();
    // "ENV A=1 B=$A" still reads the A from before this line, so all are filled in first.
    const pairs = instruction.pairs.map(({ name, value }) => ({
      name: this.fill(name, instruction),
      value: value === null ? null : this.fill(value, instruction),
    }));
    if (instruction.kind === 'arg') {
      this.declareArgs(pairs);
      return;
    }
    const values = Object.fromEntries(pairs.map(({ name, value }) => [name, value ?? '']));
    const texts = pairs.map(({ name, value }) => `${name}=${value ?? ''}`);
    const change =
      instruction.kind === 'env'
        ? { env: { ...this.config.env, ...values } }
        : { labels: { ...this.config.labels, ...values } };
    this.set(change, `${keyword} ${texts.join(' ')}`);
  }

  /** "--build-arg" wins over the value in the file. "ARG A" alone takes the one above FROM. */
  private declareArgs(pairs: readonly { name: string; value: string | null }[]): void {
    const texts: string[] = [];
    for (const { name, value } of pairs) {
      this.argNames.add(name);
      const given = this.options.buildArgs[name] ?? value ?? this.options.globalArgs[name];
      if (given !== undefined) {
        this.args[name] = given;
      }
      texts.push(given === undefined ? name : `${name}=${given}`);
    }
    this.set({}, `ARG ${texts.join(' ')}`);
  }

  private setCommand(instruction: Extract<Instruction, { kind: 'cmd' | 'entrypoint' | 'run' }>) {
    const { kind, command } = instruction;
    if (command.kind === 'shell' && this.config.shell.length === 0) {
      this.options.warnings.checkCommandForm(instruction);
    }
    const words = this.wordsOf(command);
    const text = `${kind.toUpperCase()} ${quoteWords(words)}`;
    if (kind === 'cmd') {
      this.hasOwnCommand = true;
      this.set({ cmd: words }, text);
      return;
    }
    // A new ENTRYPOINT does not get the CMD that was meant for the one of the base image.
    const cmd = this.hasOwnCommand ? this.config.cmd : [];
    this.set({ entrypoint: words, cmd }, text);
  }

  private wordsOf(command: CommandForm): string[] {
    if (command.kind === 'exec') {
      return command.words;
    }
    const shell = this.config.shell.length === 0 ? DEFAULT_SHELL : this.config.shell;
    return [...shell, command.line];
  }

  private addRun(instruction: Extract<Instruction, { kind: 'cmd' | 'entrypoint' | 'run' }>): void {
    const words = this.wordsOf(instruction.command);
    const args = [...this.argNames].map((name) => `${name}=${this.args[name] ?? ''}`);
    const usedArgs = args.length === 0 ? '' : `|${String(args.length)} ${args.join(' ')} `;
    this.steps.push({
      kind: 'run',
      name: this.nameOf(instruction),
      createdBy: `RUN ${usedArgs}${words.join(' ')} # buildkit`,
      instruction,
      words,
      env: { ...this.args, ...this.config.env },
      user: this.config.user,
      workingDir: this.config.workingDir,
    });
  }

  private addCopy(instruction: Extract<Instruction, { kind: 'copy' | 'add' }>): void {
    const sources = this.fillAll(instruction.sources, instruction);
    const typed = this.fill(instruction.destination, instruction);
    const chown = instruction.chown === null ? null : this.fill(instruction.chown, instruction);
    const isFolder = typed.endsWith('/') || /(?:^|\/)\.$/.test(typed);
    const path = this.resolve(typed);
    const owner = chown === null ? '' : `--chown=${chown} `;
    const keyword = instruction.kind.toUpperCase();
    this.steps.push({
      kind: 'copy',
      name: this.nameOf(instruction),
      createdBy: `${keyword} ${owner}${sources.join(' ')} ${typed} # buildkit`,
      instruction,
      sources,
      destination: isFolder && path !== '/' ? `${path}/` : path,
      from: instruction.from,
      chown,
    });
  }

  private addWorkdir(instruction: Extract<Instruction, { value: string }>): void {
    const typed = this.fill(instruction.value, instruction);
    const isAbsolute = typed.startsWith('/');
    if (!isAbsolute && !this.hasAbsoluteWorkdir) {
      this.options.warnings.checkWorkdir(instruction, typed);
    }
    this.hasAbsoluteWorkdir ||= isAbsolute;
    if (typed === '') {
      this.emptySteps += 1;
      this.set({}, `WORKDIR ${this.config.workingDir}`);
      return;
    }
    const path = this.resolve(typed);
    this.config = { ...this.config, workingDir: path };
    this.steps.push({
      kind: 'workdir',
      name: this.nameOf(instruction),
      createdBy: `WORKDIR ${path}`,
      instruction,
      path,
    });
  }

  private resolve(path: string): string {
    return normalisePath(path.startsWith('/') ? path : `${this.config.workingDir}/${path}`);
  }
}
