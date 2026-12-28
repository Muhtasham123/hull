import { FileChanges, newFile } from '../commands/host/file-changes';
import { parentDirectory } from '../files/paths';
import type { ShellCommandContext } from '../types/command';
import type { MachineEvent } from '../types/events';

/*
 * The file after ">" or ">>". bash creates or empties it before the command runs, then
 * the command's output is added to it. Cases whose messages were not recorded, such as
 * a missing folder or a file the user may not write, say the simulator lacks them.
 */

export interface RedirectedWrite {
  typedPath: string;
  text: string;
  /** False empties the file first, as ">" does. */
  isAppend: boolean;
}

export type WriteResult = { kind: 'written'; events: MachineEvent[] } | { kind: 'unsupported' };

export function writeRedirectedFile(
  context: ShellCommandContext,
  write: RedirectedWrite,
): WriteResult {
  const changes = new FileChanges(context);
  const path = changes.resolve(write.typedPath);
  const parent = changes.find(parentDirectory(path));
  if (parent?.kind !== 'directory' || !changes.canChange(path)) {
    return { kind: 'unsupported' };
  }
  const existing = changes.find(path);
  if (existing === null) {
    changes.write(path, newFile(context, write.text));
    return { kind: 'written', events: changes.events };
  }
  if (existing.kind !== 'file' || existing.content === null) {
    return { kind: 'unsupported' };
  }
  if (write.isAppend && write.text === '') {
    return { kind: 'written', events: [] };
  }
  const content = write.isAppend ? existing.content + write.text : write.text;
  changes.write(path, {
    ...existing,
    content,
    sizeBytes: new TextEncoder().encode(content).length,
    modifiedAtMs: context.nowMs,
  });
  return { kind: 'written', events: changes.events };
}
