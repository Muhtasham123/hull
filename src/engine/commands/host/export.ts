import { compareInCLocale } from '../../files/file-view';
import type { ShellCommand, ShellCommandContext } from '../../types/command';
import type { MachineEvent } from '../../types/events';
import type { CommandPlan } from '../../types/plan';
import { planUnsupported } from '../docker/errors';
import { planShellResult, ShellOutput } from '../shell-output';

const ASSIGNMENT = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/s;

export const exportCommand: ShellCommand = {
  name: 'export',
  plan: (words, context) => {
    if (words.length === 0) {
      return planListExports(context);
    }
    const events: MachineEvent[] = [];
    for (const word of words) {
      const match = ASSIGNMENT.exec(word);
      if (match === null) {
        return planUnsupported(context.machine, ['export', ...words].join(' '));
      }
      events.push({ type: 'session.variable-set', name: match[1] ?? '', value: match[2] ?? '' });
    }
    return planShellResult(context.machine, {
      output: new ShellOutput(),
      exitCode: 0,
      events,
      title: 'Export variables',
    });
  },
};

/**
 * "export" alone lists exported variables by name, quoted. bash exports OLDPWD from the
 * start but gives it a value only after the first "cd", so until then it has none.
 */
function planListExports(context: ShellCommandContext): CommandPlan {
  const names = new Set([...Object.keys(context.env), 'OLDPWD']);
  const lines = [...names].sort(compareInCLocale).map((name) => {
    const value = context.env[name];
    return value === undefined
      ? `declare -x ${name}`
      : `declare -x ${name}="${escapeForDeclare(value)}"`;
  });
  const output = new ShellOutput();
  output.out(lines.join('\n') + '\n');
  return planShellResult(context.machine, {
    output,
    exitCode: 0,
    title: 'List exported variables',
  });
}

/** bash shows a value inside double quotes, so these characters get a backslash. */
function escapeForDeclare(value: string): string {
  return value.replace(/[\\"$`]/g, (character) => `\\${character}`);
}
