import { fileViewOf } from '../../files/file-target';
import { lookUp } from '../../files/file-view';
import { resolvePath } from '../../files/paths';
import { hasAccess } from '../../files/permissions';
import type { ShellCommand, ShellCommandContext } from '../../types/command';
import type { CommandPlan } from '../../types/plan';
import { planUnsupported } from '../docker/errors';
import { shellMessage } from '../shell-message';
import { planShellResult, ShellOutput } from '../shell-output';

/** "cd" is part of the shell, so its messages start with the shell's name. */
export const cdCommand: ShellCommand = {
  name: 'cd',
  plan: (words, context) => {
    if (words.length > 1 || words[0] === '-') {
      return planUnsupported(context.machine, ['cd', ...words].join(' '));
    }
    const typed = words[0] ?? context.homeDirectory;
    const path = resolvePath(typed, context.currentDirectory, context.homeDirectory);
    const found = lookUp(fileViewOf(context.machine, context.files), path);
    if (found.kind === 'unknown') {
      return planUnsupported(context.machine, `cd ${typed}`);
    }
    if (found.kind === 'missing') {
      return planCdError(context, typed, 'No such file or directory');
    }
    if (found.entry.kind !== 'directory') {
      if (context.shellKind !== 'bash') {
        // sh's wording for a file was not recorded.
        return planUnsupported(context.machine, `cd ${typed}`);
      }
      return planCdError(context, typed, 'Not a directory');
    }
    if (!hasAccess(found.entry, context.user, 'enter')) {
      // bash says "Permission denied" here, which was not recorded.
      return planUnsupported(context.machine, `cd ${typed}`);
    }
    return planShellResult(context.machine, {
      output: new ShellOutput(),
      exitCode: 0,
      events: [{ type: 'session.directory-changed', path }],
      title: 'Change directory',
    });
  },
};

const BASH_ERROR_EXIT_CODE = 1;
const SH_ERROR_EXIT_CODE = 2;

/** bash: "cd: nope: No such file...". BusyBox: "cd: can't cd to nope: No such...". dash gives no reason. */
function planCdError(context: ShellCommandContext, typed: string, reason: string): CommandPlan {
  const texts = {
    bash: `${typed}: ${reason}`,
    ash: `can't cd to ${typed}: ${reason}`,
    dash: `can't cd to ${typed}`,
  };
  const message = shellMessage(context, 'cd', texts[context.shellKind]);
  if (message === null) {
    return planUnsupported(context.machine, `cd ${typed}`);
  }
  const output = new ShellOutput();
  output.error(message);
  const exitCode = context.shellKind === 'bash' ? BASH_ERROR_EXIT_CODE : SH_ERROR_EXIT_CODE;
  return planShellResult(context.machine, { output, exitCode, title: 'Change directory' });
}
