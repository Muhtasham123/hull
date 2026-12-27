import { fileViewOf } from '../../files/file-target';
import { lookUp } from '../../files/file-view';
import { resolvePath } from '../../files/paths';
import { hasAccess } from '../../files/permissions';
import type { ShellCommand, ShellCommandContext } from '../../types/command';
import type { CommandPlan } from '../../types/plan';
import { planUnsupported } from '../docker/errors';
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
      return planCdError(context, `${typed}: No such file or directory`);
    }
    if (found.entry.kind !== 'directory') {
      return planCdError(context, `${typed}: Not a directory`);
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

function planCdError(context: ShellCommandContext, problem: string): CommandPlan {
  const output = new ShellOutput();
  output.error(`${context.shellName}: cd: ${problem}`);
  return planShellResult(context.machine, { output, exitCode: 1, title: 'Change directory' });
}
