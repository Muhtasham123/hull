import type { Container } from '../types/machine';

/** nginx, redis, postgres and Node.js all call their start script this. */
const START_SCRIPT = 'docker-entrypoint.sh';

/** True when the image's start script runs first and then turns into the program. */
export function runsStartScript({ command }: Pick<Container, 'command'>): boolean {
  return command[0]?.split('/').pop() === START_SCRIPT;
}

/** The program that is the main process, with its words and without the start script. */
export function mainWordsOf(container: Pick<Container, 'command'>): string[] {
  return runsStartScript(container) ? container.command.slice(1) : container.command;
}
