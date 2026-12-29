import type { ShellCommandContext } from '../types/command';

/**
 * A message of a command that is part of the shell, such as "cd". Each shell names itself
 * and the line it runs in another way: docs/real-output/18-container-shells.md. Null for a
 * line typed into dash, whose message counts the lines typed so far.
 */
export function shellMessage(
  context: Pick<ShellCommandContext, 'shellKind' | 'runsShellLine'>,
  command: string,
  text: string,
): string | null {
  const isLine = context.runsShellLine;
  switch (context.shellKind) {
    case 'bash':
      return `bash: ${isLine ? 'line 1: ' : ''}${command}: ${text}`;
    case 'ash':
      return `sh: ${command}: ${isLine ? 'line 0: ' : ''}${text}`;
    case 'dash':
      return isLine ? `sh: 1: ${command}: ${text}` : null;
  }
}

/** "bash: ping: command not found". Null for a line typed into dash. */
export function notFoundMessage(
  context: Pick<ShellCommandContext, 'shellKind' | 'runsShellLine'>,
  program: string,
): string | null {
  const isLine = context.runsShellLine;
  switch (context.shellKind) {
    case 'bash':
      return `bash: ${isLine ? 'line 1: ' : ''}${program}: command not found`;
    case 'ash':
      return `sh: ${isLine ? 'line 0: ' : ''}${program}: not found`;
    case 'dash':
      return isLine ? `sh: 1: ${program}: not found` : null;
  }
}
