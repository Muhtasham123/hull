import { findImageOf } from '../state/selectors';
import type { Container, Image, Machine } from '../types/machine';
import { runsDefaultCommand } from './main-process';
import { mainWordsOf } from './main-words';

/*
 * Who waits for connections inside a container: the images' own servers, nginx on port 80,
 * redis on 6379 and postgres on 5432, and a small web server that the student wrote.
 */

const HTTP_PORT = 80;

/**
 * What answers on a port of the container. Without a server, the connection is refused. A server
 * on 127.0.0.1 answers only programs in its own container.
 */
export function findListener(
  container: Container,
  image: Image,
  port: number,
  comesFrom: 'inside' | 'outside',
): 'web-server' | 'other-server' | 'nothing' {
  const { server } = container;
  if (server !== null) {
    const isReached = port === server.port && (!server.isOnlyLocal || comesFrom === 'inside');
    return isReached ? 'web-server' : 'nothing';
  }
  if (image.behaviourId === 'interactive-shell' || runsShellOrWaits(container)) {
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
function runsShellOrWaits(container: Container): boolean {
  const [program = ''] = mainWordsOf(container);
  return ['sh', 'bash', 'sleep', 'tail'].includes(program.split('/').pop() ?? '');
}

/** The ports the main process waits on, for the machine view. None when it does not run. */
export function listListeningPorts(machine: Machine, container: Container): number[] {
  const image = findImageOf(machine, container);
  const isUp = container.status === 'running' || container.status === 'paused';
  if (isUp && container.server !== null) {
    return [container.server.port];
  }
  if (!isUp || image === undefined || !runsDefaultCommand(container, image)) {
    return [];
  }
  return image.config.exposedPorts
    .map((exposed) => Number.parseInt(exposed, 10))
    .filter((port) => findListener(container, image, port, 'inside') !== 'nothing');
}
