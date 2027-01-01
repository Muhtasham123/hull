import type { ShellCommand, ShellCommandContext } from '../../types/command';
import type { CommandPlan } from '../../types/plan';
import { planUnsupported } from '../docker/errors';
import { planShellResult, ShellOutput } from '../shell-output';
import { inBashExportOrder } from './bash-environment';

export const envCommand: ShellCommand = {
  name: 'env',
  plan: (words, context) =>
    words.length > 0 || context.tools !== 'gnu'
      ? planUnsupported(context.machine, ['env', ...words].join(' '))
      : listEnvironment('env', context),
};

export const printenvCommand: ShellCommand = {
  name: 'printenv',
  plan: (names, context) => {
    if (names.length === 0) {
      return listEnvironment('printenv', context);
    }
    return (
      planPrintValues(names, context) ??
      planUnsupported(context.machine, ['printenv', ...names].join(' '))
    );
  },
};

/** Only the values, and exit code 1 when a name is not set. Null for what is not simulated. */
export function planPrintValues(
  names: readonly string[],
  { env, machine }: ShellCommandContext,
): CommandPlan | null {
  if (names.some((name) => name.startsWith('-') || name === '_')) {
    return null;
  }
  const values = names.flatMap((name) => env[name] ?? []);
  const output = new ShellOutput();
  output.out(values.map((value) => `${value}\n`).join(''));
  const exitCode = values.length === names.length ? 0 : 1;
  return planShellResult(machine, { output, exitCode, title: 'Print variables' });
}

function listEnvironment(
  program: 'env' | 'printenv',
  { env, machine }: ShellCommandContext,
): CommandPlan {
  const lines = inBashExportOrder(Object.keys(env)).map((name) => `${name}=${env[name] ?? ''}`);
  const output = new ShellOutput();
  // bash sets "_" to the program it runs, after every exported variable.
  output.out(`${[...lines, `_=/usr/bin/${program}`].join('\n')}\n`);
  return planShellResult(machine, { output, exitCode: 0, title: 'Print environment' });
}
