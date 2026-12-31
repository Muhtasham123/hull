import type { ShellCommand } from '../../types/command';
import { planUnsupported } from '../docker/errors';
import { planShellResult, ShellOutput } from '../shell-output';
import { readShortFlags } from '../short-flags';
import { FileChanges } from './file-changes';

export const rmCommand: ShellCommand = {
  name: 'rm',
  plan: (words, context) => {
    const { flags, operands, unknownOption } = readShortFlags(words, 'rRf');
    if (unknownOption !== null || operands.length === 0) {
      return planUnsupported(context.machine, ['rm', ...words].join(' '));
    }
    const isRecursive = flags.has('r') || flags.has('R');
    const isForced = flags.has('f');
    const changes = new FileChanges(context);
    const output = new ShellOutput();
    const isBusyBox = context.tools === 'busybox';
    let exitCode = 0;
    for (const typed of operands) {
      const path = changes.resolve(typed);
      if (!changes.canChange(path)) {
        return planUnsupported(context.machine, `rm ${typed}`);
      }
      const entry = changes.find(path);
      if (entry === null) {
        if (!isForced) {
          const cannot = isBusyBox ? "can't" : 'cannot';
          output.error(`rm: ${cannot} remove '${typed}': No such file or directory`);
          exitCode = 1;
        }
        continue;
      }
      if (entry.kind === 'directory' && !isRecursive) {
        output.error(
          isBusyBox
            ? `rm: '${typed}' is a directory`
            : `rm: cannot remove '${typed}': Is a directory`,
        );
        exitCode = 1;
        continue;
      }
      changes.remove(path);
    }
    return planShellResult(context.machine, {
      output,
      exitCode,
      events: changes.events,
      title: 'Remove files',
    });
  },
};
