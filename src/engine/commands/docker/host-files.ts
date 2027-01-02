import type { CommandContext } from '../../types/command';
import type { FileChangesContext } from '../host/file-changes';

/** Where the student is on their own computer, for the docker commands that use its files. */
export function hostChangesContext({ machine, nowMs }: CommandContext): FileChangesContext {
  const session = machine.sessions[0];
  return {
    machine,
    files: { kind: 'host' },
    currentDirectory: session.currentDirectory,
    homeDirectory: session.env['HOME'] ?? '/',
    user: session.user,
    nowMs,
  };
}
