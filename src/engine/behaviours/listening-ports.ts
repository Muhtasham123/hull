import type { Container, Image, Machine } from '../types/machine';
import { runsDefaultCommand } from './main-process';

/*
 * Who waits for connections inside a container. Only the images' own servers do: nginx on
 * port 80, redis on 6379 and postgres on 5432.
 */

const HTTP_PORT = 80;

/** What answers on a port of the container. Without a server, the connection is refused. */
export function findListener(
  container: Container,
  image: Image,
  port: number,
): 'web-server' | 'other-server' | 'nothing' {
  if (image.behaviourId === 'interactive-shell' || runsShellOrWaits(container, image)) {
    return 'nothing';
  }
  if (!runsDefaultCommand(container, image)) {
    return 'other-server';
  }
  if (image.behaviourId === 'web-server') {
    return port === HTTP_PORT ? 'web-server' : 'nothing';
  }
  return image.config.exposedPorts.includes(`${String(port)}/tcp`) ? 'other-server' : 'nothing';
}

/** "docker run -dit nginx bash" runs a shell instead of the image's server. */
function runsShellOrWaits(container: Container, image: Image): boolean {
  const [program = ''] = container.command.slice(image.config.entrypoint.length);
  return ['sh', 'bash', 'sleep', 'tail'].includes(program.split('/').pop() ?? '');
}

/** The ports the main process waits on, for the machine view. None when it does not run. */
export function listListeningPorts(machine: Machine, container: Container): number[] {
  const image = machine.images[container.imageId];
  const isUp = container.status === 'running' || container.status === 'paused';
  if (!isUp || image === undefined || !runsDefaultCommand(container, image)) {
    return [];
  }
  return image.config.exposedPorts
    .map((exposed) => Number.parseInt(exposed, 10))
    .filter((port) => findListener(container, image, port) !== 'nothing');
}
