import { findEditorTarget } from '../../files/edit-files';
import { displayPath, resolvePath } from '../../files/paths';
import { PlanBuilder } from '../../plan/plan-builder';
import type { ShellCommand, ShellCommandContext } from '../../types/command';
import type { MachineEvent } from '../../types/events';
import type { CommandPlan } from '../../types/plan';
import { planUnsupported } from '../docker/errors';

/**
 * "nano", "vi", "vim" and "code" open the file editor of the site, which is none of these
 * programs. The shell goes on at once, so nothing has to be closed before the next command.
 */
function openEditorWith(name: string): ShellCommand {
  return { name, plan: (words, context) => planOpening(name, words, context) };
}

export const EDITOR_COMMANDS: readonly ShellCommand[] = ['nano', 'vi', 'vim', 'code'].map(
  openEditorWith,
);

function planOpening(
  name: string,
  words: readonly string[],
  context: ShellCommandContext,
): CommandPlan {
  const { machine, homeDirectory } = context;
  const hasOption = words.some((word) => word.startsWith('-') || word.startsWith('+'));
  if (words.length === 0) {
    return planUnsupported(machine, `${name} without a file name`);
  }
  if (hasOption || !context.isTerminal || context.stdin !== null) {
    return planUnsupported(machine, [name, ...words].join(' '));
  }
  const events: MachineEvent[] = [];
  for (const typed of words) {
    const path = resolvePath(typed, context.currentDirectory, homeDirectory);
    const target = findEditorTarget(machine, path);
    if (target.kind === 'no-folder') {
      const folder = displayPath(target.folder, homeDirectory);
      return new PlanBuilder(machine).fail(
        `The editor cannot open ${typed}, because the folder ${folder} does not exist.`,
        1,
        `make the folder first: mkdir -p ${folder}`,
      );
    }
    if (target.kind !== 'text') {
      return planUnsupported(machine, `${name} ${typed}`);
    }
    events.push({ type: 'trace.editor-opened', path: target.path });
  }
  const builder = new PlanBuilder(machine);
  builder.addStep({
    title: 'Open the editor',
    narration: 'The file opens in the editor. Save it there, and the shell sees the new text.',
    events,
  });
  return builder.succeed();
}
