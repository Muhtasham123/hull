import { fileViewOf } from '../../files/file-target';
import { lookUp } from '../../files/file-view';
import { resolvePath } from '../../files/paths';
import { hasAccess } from '../../files/permissions';
import type { ShellCommand } from '../../types/command';
import { planUnsupported } from '../docker/errors';
import { planShellResult, ShellOutput } from '../shell-output';

export const catCommand: ShellCommand = {
  name: 'cat',
  plan: (words, context) => {
    const option = words.find((word) => word.startsWith('-') && word !== '-');
    if (option !== undefined) {
      return planUnsupported(context.machine, `cat ${option}`);
    }
    const output = new ShellOutput();
    if (words.length === 0) {
      return planStdin(context.stdin, output, context.machine);
    }
    const view = fileViewOf(context.machine, context.files);
    let exitCode = 0;
    for (const typed of words) {
      const path = resolvePath(typed, context.currentDirectory, context.homeDirectory);
      const found = lookUp(view, path);
      if (found.kind === 'unknown') {
        return planUnsupported(context.machine, `cat ${typed}`);
      }
      if (found.kind === 'missing') {
        const name = context.tools === 'busybox' ? `can't open '${typed}'` : typed;
        output.error(`cat: ${name}: No such file or directory`);
        exitCode = 1;
        continue;
      }
      if (found.entry.kind === 'directory') {
        if (context.tools === 'busybox') {
          // What it prints there was not recorded.
          return planUnsupported(context.machine, `cat ${typed}`);
        }
        output.error(`cat: ${typed}: Is a directory`);
        exitCode = 1;
        continue;
      }
      const isReadable = hasAccess(found.entry, context.user, 'read');
      if (found.entry.kind !== 'file' || found.entry.content === null || !isReadable) {
        return planUnsupported(context.machine, `cat ${typed}`);
      }
      output.out(found.entry.content);
    }
    return planShellResult(context.machine, { output, exitCode, title: 'Print files' });
  },
};

function planStdin(
  stdin: string | null,
  output: ShellOutput,
  machine: Parameters<typeof planUnsupported>[0],
) {
  if (stdin === null) {
    // Without a pipe, cat waits for the keyboard, which the simulated terminal cannot give it.
    return planUnsupported(machine, 'cat without a file');
  }
  output.out(stdin);
  return planShellResult(machine, { output, exitCode: 0, title: 'Print input' });
}
