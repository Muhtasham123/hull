import { compareInCLocale } from '../../files/file-view';
import type { ShellCommand, ShellCommandContext } from '../../types/command';
import type { MachineEvent } from '../../types/events';
import type { CommandPlan } from '../../types/plan';
import { planUnsupported } from '../docker/errors';
import { planShellResult, ShellOutput } from '../shell-output';
import { shellMessage } from '../shell-message';

const ASSIGNMENT = /^([^=]*)=(.*)$/s;
const VARIABLE_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;
const BASH_ERROR_EXIT_CODE = 1;
const SH_ERROR_EXIT_CODE = 2;

export const exportCommand: ShellCommand = {
  name: 'export',
  plan: (words, context) => {
    if (words.length === 0) {
      return planListExports(context);
    }
    const events: MachineEvent[] = [];
    for (const word of words) {
      const { name, value } = readExport(word, context);
      const isValidName = VARIABLE_NAME.test(name);
      if (!isValidName && words.length === 1) {
        return planBadName(name, word, context);
      }
      if (!isValidName || value === undefined || !context.canSet(name, value)) {
        return planUnsupported(context.machine, ['export', ...words].join(' '));
      }
      events.push({ type: 'session.variable-set', name, value });
    }
    return planShellResult(context.machine, {
      output: new ShellOutput(),
      exitCode: 0,
      events,
      title: 'Export variables',
    });
  },
};

/** "NAME=value", or "NAME" for a variable that the shell already has. */
function readExport(word: string, context: ShellCommandContext) {
  const [, name, value] = ASSIGNMENT.exec(word) ?? [];
  if (name !== undefined) {
    return { name, value };
  }
  return { name: word, value: context.env[word] ?? context.shellVariables[word] };
}

function planBadName(name: string, word: string, context: ShellCommandContext): CommandPlan {
  const isBash = context.shellKind === 'bash';
  if (name.startsWith('-')) {
    return planUnsupported(context.machine, `export ${word}`);
  }
  const text = isBash ? `\`${word}': not a valid identifier` : `${name}: bad variable name`;
  const message = shellMessage(context, 'export', text);
  if (message === null) {
    return planUnsupported(context.machine, `export ${word}`);
  }
  const output = new ShellOutput();
  output.error(message);
  const exitCode = isBash ? BASH_ERROR_EXIT_CODE : SH_ERROR_EXIT_CODE;
  return planShellResult(context.machine, { output, exitCode, title: 'Export variables' });
}

/**
 * "export" alone lists exported variables by name, quoted. bash exports OLDPWD from the
 * start but gives it a value only after the first "cd", so until then it has none.
 */
function planListExports(context: ShellCommandContext): CommandPlan {
  const isBash = context.shellKind === 'bash';
  const names = new Set([...Object.keys(context.env), ...(isBash ? ['OLDPWD'] : [])]);
  const lines: string[] = [];
  for (const name of [...names].sort(compareInCLocale)) {
    const value = context.env[name];
    if (!isBash && value?.includes("'") === true) {
      // How sh writes a quote inside quotes was not recorded.
      return planUnsupported(context.machine, `export with a ' in ${name}`);
    }
    lines.push(isBash ? declareLine(name, value) : `export ${name}='${value ?? ''}'`);
  }
  const output = new ShellOutput();
  output.out(lines.join('\n') + '\n');
  return planShellResult(context.machine, {
    output,
    exitCode: 0,
    title: 'List exported variables',
  });
}

function declareLine(name: string, value: string | undefined): string {
  if (value === undefined) {
    return `declare -x ${name}`;
  }
  // bash writes a value with a tab as $'...', as it did for an image of postgres.
  return value.includes('\t')
    ? `declare -x ${name}=$'${value.replace(/[\\']/g, (character) => `\\${character}`).replaceAll('\t', '\\t')}'`
    : `declare -x ${name}="${escapeForDeclare(value)}"`;
}

/** bash shows a value inside double quotes, so these characters get a backslash. */
function escapeForDeclare(value: string): string {
  return value.replace(/[\\"$`]/g, (character) => `\\${character}`);
}
