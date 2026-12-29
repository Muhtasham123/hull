import { toolsOf } from '../commands/in-container/container-process';
import { displayPath } from '../files/paths';
import type { Machine } from '../types/machine';
import { activeSessionOf, SessionShell } from './session-shell';

/*
 * The prompt of the active shell. docs/real-output/05-shells.md recorded three:
 * "student@hull:~$ " on the host, "/etc # " in Alpine's BusyBox sh and
 * "root@6f8c76f9a47b:/# " in Ubuntu's bash. Each shows the directory with the home
 * directory as "~", and ends in "#" for root and "$" for anyone else.
 */

export function getPrompt(machine: Machine): string {
  const session = activeSessionOf(machine);
  const homeDirectory = new SessionShell(machine, 0).homeDirectory();
  const directory = displayPath(session.currentDirectory, homeDirectory);
  if (session.kind === 'host') {
    return `${session.user}@${session.hostname}:${directory}$ `;
  }
  const container = machine.containers[session.containerId];
  if (container === undefined) {
    throw new Error(`The shell's container ${session.containerId} is missing.`);
  }
  const user = session.user === '' ? 'root' : session.user;
  const sign = user === 'root' || user === '0' ? '#' : '$';
  const isBusyBox = toolsOf(machine, container) === 'busybox';
  if (session.shell === 'bash') {
    // Alpine's bash, which postgres:17-alpine has, leaves the user out.
    return isBusyBox
      ? `${container.hostname}:${directory}${sign} `
      : `${user}@${container.hostname}:${directory}${sign} `;
  }
  if (isBusyBox) {
    return `${directory} ${sign} `;
  }
  // Ubuntu's sh is dash, whose prompt is only "# " or "$ ", as its manual says.
  return `${sign} `;
}
