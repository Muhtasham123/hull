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
    const output = new ShellOutput();
    let exitCode = 0;
    for (const typed of words) {
      const path = changes.resolve(typed);
      const existing = changes.find(path);
      if (existing === null ? changes.isForbidden(path) : changes.isReadOnly(path)) {
        const what = context.tools === 'busybox' ? typed : `cannot touch '${typed}'`;
        output.error(`touch: ${what}: Permission denied`);
        exitCode = 1;
        continue;
      }
      if (existing !== null && existing.kind !== 'symlink') {
        changes.write(path, { ...existing, modifiedAtMs: context.nowMs });
        continue;
      }
      if (existing !== null || !canCreate(changes, path)) {
        return planUnsupported(context.machine, `touch ${typed}`);
      }
      changes.write(path, newFile(context, ''));
    }
    return planShellResult(context.machine, {
      output,
      exitCode,
      events: changes.events,
      title: 'Touch files',
    });
  },
};

function canCreate(changes: FileChanges, path: string): boolean {
  return changes.canChange(path) && changes.find(parentDirectory(path))?.kind === 'directory';
}
