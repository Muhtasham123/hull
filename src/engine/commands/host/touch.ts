import type { ShellCommand } from '../../types/command';
import { planUnsupported } from '../docker/errors';
import { planShellResult, ShellOutput } from '../shell-output';
import { FileChanges, newFile } from './file-changes';
import { parentDirectory } from '../../files/paths';

/** Creates empty files, or gives existing ones the current time. */
export const touchCommand: ShellCommand = {
  name: 'touch',
  plan: (words, context) => {
    if (words.length === 0 || words.some((word) => word.startsWith('-'))) {
      return planUnsupported(context.machine, ['touch', ...words].join(' '));
    }
    const changes = new FileChanges(context);
    for (const typed of words) {
      const path = changes.resolve(typed);
      const existing = changes.find(path);
      if (existing !== null && existing.kind !== 'symlink') {
        changes.write(path, { ...existing, modifiedAtMs: context.nowMs });
        continue;
      }
      const isNewFileAllowed =
        existing === null &&
        changes.canChange(path) &&
        changes.find(parentDirectory(path))?.kind === 'directory';
      if (!isNewFileAllowed) {
        return planUnsupported(context.machine, `touch ${typed}`);
      }
      changes.write(path, newFile(context, ''));
    }
    return planShellResult(context.machine, {
      output: new ShellOutput(),
      exitCode: 0,
      events: changes.events,
      title: 'Touch files',
    });
  },
};
