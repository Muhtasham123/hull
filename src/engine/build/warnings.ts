import { findClosestWord } from '../dockerfile/closest-word';
import type { Instruction } from '../dockerfile/instruction';
import type { FromInstruction, Stage } from './stages';

/*
 * What Docker prints below a build about a Dockerfile that works but could be better. Texts
 * from docs/real-output/24-dockerfile-errors.md and 31-good-dockerfiles.md.
 */

interface Warning {
  text: string;
  line: number;
}

const SECRET_NAME =
  /(?:_|^)(?:apikey|auth|credentials?|key|password|pword|passwd|secret|token)(?:_|$)/i;
const PUBLIC_NAME = /(?:_|^)public(?:_|$)/i;

export class Warnings {
  private readonly found: Warning[] = [];

  /** The lines to print, with an empty line above them. */
  toLines(): string[] {
    const sorted = [...this.found].sort((first, second) => first.line - second.line);
    if (sorted.length === 0) {
      return [];
    }
    const count = sorted.length === 1 ? '1 warning' : `${String(sorted.length)} warnings`;
    return [
      '',
      ` ${count} found (use docker --debug to expand):`,
      ...sorted.map(({ text, line }) => ` - ${text} (line ${String(line)})`),
    ];
  }

  private add(rule: string, text: string, { startLine }: { startLine: number }): void {
    this.found.push({ text: `${rule}: ${text}`, line: startLine });
  }

  /** What can be seen without filling in any variable. */
  checkWriting(text: string, instructions: readonly Instruction[]): void {
    this.checkCasing(instructions);
    this.checkContinuations(text, instructions);
    for (const instruction of instructions) {
      if (instruction.kind === 'env' || instruction.kind === 'label') {
        this.checkOldForm(instruction);
      }
      if (instruction.kind === 'env' || instruction.kind === 'arg') {
        this.checkSecrets(instruction);
      }
    }
  }

  private checkCasing(instructions: readonly Instruction[]): void {
    const isSmall = (word: string) => word === word.toLowerCase();
    const small = instructions.filter(({ typedKeyword }) => isSmall(typedKeyword)).length;
    const majority = small > instructions.length / 2 ? 'lowercase' : 'uppercase';
    for (const instruction of instructions) {
      const { typedKeyword } = instruction;
      const wanted =
        majority === 'lowercase' ? typedKeyword.toLowerCase() : typedKeyword.toUpperCase();
      if (typedKeyword !== wanted) {
        const reason = `Command '${typedKeyword}' should match the case of the command majority (${majority})`;
        this.add('ConsistentInstructionCasing', reason, instruction);
      }
    }
  }

  /** An instruction that ends with a backslash at the end of the file, or before an empty line. */
  private checkContinuations(text: string, instructions: readonly Instruction[]): void {
    const lines = text.split('\n');
    for (const { startLine, endLine } of instructions) {
      const hasEmptyLine = lines.some(
        (line, index) =>
          index >= startLine &&
          index < endLine + 1 &&
          line.trim() === '' &&
          /\\\s*$/.test(lines[index - 1] ?? ''),
      );
      if (hasEmptyLine) {
        // Docker counts where the instruction ends, not where the empty line is.
        this.add('NoEmptyContinuation', 'Empty continuation line', { startLine: endLine });
      }
    }
  }

  private checkOldForm(instruction: Instruction): void {
    const keyword = instruction.kind.toUpperCase();
    const [, name = ''] = /^\S+\s+(\S+)/.exec(instruction.text) ?? [];
    if (!name.includes('=')) {
      const reason = `"${keyword} key=value" should be used instead of legacy "${keyword} key value" format`;
      this.add('LegacyKeyValueFormat', reason, instruction);
    }
  }

  private checkSecrets(instruction: Extract<Instruction, { kind: 'env' | 'arg' | 'label' }>): void {
    for (const { name } of instruction.pairs) {
      if (SECRET_NAME.test(name) && !PUBLIC_NAME.test(name)) {
        const reason = `Do not use ARG or ENV instructions for sensitive data (${instruction.kind.toUpperCase()} "${name}")`;
        this.add('SecretsUsedInArgOrEnv', reason, instruction);
      }
    }
  }

  checkStageName(from: FromInstruction, earlier: readonly Stage[]): void {
    const { stageName, typedKeyword, text } = from;
    if (stageName === null) {
      return;
    }
    const typedAs = /\s(as)\s/i.exec(text)?.[1] ?? '';
    const isSmall = typedKeyword === typedKeyword.toLowerCase();
    if (isSmall !== (typedAs === typedAs.toLowerCase())) {
      const reason = `'${typedAs}' and '${typedKeyword}' keywords' casing do not match`;
      this.add('FromAsCasing', reason, from);
    }
    if (stageName !== stageName.toLowerCase()) {
      this.add('StageNameCasing', `Stage name '${stageName}' should be lowercase`, from);
    }
    if (earlier.some(({ label }) => label === stageName.toLowerCase())) {
      const reason = `Duplicate stage name "${stageName}", stage names should be unique`;
      this.add('DuplicateStageName', reason, from);
    }
  }

  checkFrom(from: FromInstruction, undefinedNames: readonly string[], isWrong: boolean): void {
    if (isWrong) {
      const reason = `Default value for ARG ${from.image} results in empty or invalid base image name`;
      this.add('InvalidDefaultArgInFrom', reason, from);
    }
    for (const name of undefinedNames) {
      this.add('UndefinedArgInFrom', `FROM argument '${name}' is not declared`, from);
    }
  }

  checkUndefined(
    instruction: Instruction,
    undefinedNames: readonly string[],
    knownNames: readonly string[],
  ): void {
    for (const name of undefinedNames) {
      const closest = findClosestWord(name, knownNames);
      const suggestion = closest === null ? '' : ` (did you mean $${closest}?)`;
      const reason = `Usage of undefined variable '$${name}'${suggestion}`;
      this.add('UndefinedVar', reason, instruction);
    }
  }

  /** A folder such as "app", when no WORKDIR before it says inside what. */
  checkWorkdir(instruction: Instruction, path: string): void {
    const reason = `Relative workdir "${path}" can have unexpected results if the base image changes`;
    this.add('WorkdirRelativePath', reason, instruction);
  }

  /** A command in the shell form, without a SHELL line that shows it was meant so. */
  checkCommandForm(instruction: Instruction): void {
    const keyword = instruction.kind.toUpperCase();
    const reason = `JSON arguments recommended for ${keyword} to prevent unintended behavior related to OS signals`;
    this.add('JSONArgsRecommended', reason, instruction);
  }

  /** A file that is there, and that .dockerignore keeps away. Gives the text of the warning. */
  addIgnoredCopy(instruction: Instruction, path: string): string {
    const keyword = instruction.kind === 'add' ? 'Add' : 'Copy';
    const reason = `Attempting to ${keyword} file "${path}" that is excluded by .dockerignore`;
    this.add('CopyIgnoredFile', reason, instruction);
    return `WARN: CopyIgnoredFile: ${reason} (line ${String(instruction.startLine)})`;
  }

  checkRepeated(instructions: readonly Instruction[]): void {
    for (const kind of ['cmd', 'entrypoint', 'healthcheck'] as const) {
      const all = instructions.filter((instruction) => instruction.kind === kind);
      for (const instruction of all.slice(0, -1)) {
        const reason = `Multiple ${kind.toUpperCase()} instructions should not be used in the same stage because only the last one will be used`;
        this.add('MultipleInstructionsDisallowed', reason, instruction);
      }
    }
  }
}
