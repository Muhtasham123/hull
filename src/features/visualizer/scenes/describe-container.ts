import { listChanges } from '@/engine';
import type { Container, PublishedPort } from '@/engine';
import type { StatusTone } from '../visualizer-types';
import { countOf } from './summary';

/** The status of a container in words, and the color of its strip. */
export function describeStatus(container: Container): { status: string; tone: StatusTone } {
  switch (container.status) {
    case 'running':
      return describeRunning(container);
    case 'exited': {
      const exitCode = container.exitCode ?? 0;
      return { status: `exited (${String(exitCode)})`, tone: exitCode === 0 ? 'idle' : 'error' };
    }
    case 'dead':
      return { status: 'dead', tone: 'error' };
    case 'created':
    case 'paused':
    case 'restarting':
      return { status: container.status, tone: 'idle' };
  }
}

/** With a health check, its result says more than "running". */
function describeRunning(container: Container): { status: string; tone: StatusTone } {
  switch (container.health) {
    case 'none':
      return { status: 'running', tone: 'active' };
    case 'starting':
    case 'healthy':
      return { status: container.health, tone: 'active' };
    case 'unhealthy':
      return { status: 'unhealthy', tone: 'error' };
  }
}

/** The ports that are open now. A container holds its ports only while it is up. */
export function listOpenPorts(container: Container): readonly PublishedPort[] {
  const isUp =
    container.status === 'running' ||
    container.status === 'paused' ||
    container.status === 'restarting';
  return isUp ? container.ports : [];
}

/** "8080:80": the port of this computer, then the port inside, as "-p" takes them. */
export function formatPort(port: PublishedPort): string {
  return `${String(port.hostPort)}:${String(port.containerPort)}`;
}

/** As many as "docker diff" lists, with the directories that hold a change. */
export function describeChanges(container: Container): string {
  const paths = Object.keys(container.writableLayer).filter((path) => path !== '/');
  // Null when the recordings do not say whether the image has one of the files.
  const count = listChanges(container)?.length ?? paths.length;
  return count === 0 ? 'no changes' : countOf(count, 'change');
}
