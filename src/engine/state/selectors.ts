import { readImageReference, shortName } from '../commands/docker/image-reference';
import type { Container, Image, Machine } from '../types/machine';

/*
 * Questions many commands ask about the machine. They only read it.
 */

export type Lookup<T> =
  | { kind: 'found'; value: T }
  | { kind: 'missing' }
  /** An ID prefix that fits more than one. Docker's message for it was not recorded. */
  | { kind: 'ambiguous' };

/**
 * Finds a container the way Docker does: by its full ID, then by its name, then by
 * the start of its ID.
 */
export function lookUpContainer(machine: Machine, text: string): Lookup<Container> {
  const containers = listContainers(machine);
  const name = text.startsWith('/') ? text.slice(1) : text;
  const exact =
    containers.find((container) => container.id === text) ??
    containers.find((container) => container.name === name);
  if (exact !== undefined) {
    return { kind: 'found', value: exact };
  }
  return byIdPrefix(containers, text, (container) => container.id);
}

/** A short ID can name an image when it has at least this many hexadecimal digits. */
const SHORTEST_IMAGE_ID_PREFIX = 4;

/** Finds an image by a name such as "nginx" or "nginx:alpine", or by the start of its ID. */
export function lookUpImage(machine: Machine, text: string): Lookup<Image> {
  const images = Object.values(machine.images);
  const reading = readImageReference(text);
  if (reading.kind === 'name') {
    const tag = shortName(reading.reference);
    const tagged = images.find((image) => image.tags.includes(tag));
    if (tagged !== undefined) {
      return { kind: 'found', value: tagged };
    }
  }
  const prefix = text.replace(/^sha256:/, '');
  if (!/^[0-9a-f]+$/.test(prefix) || prefix.length < SHORTEST_IMAGE_ID_PREFIX) {
    return { kind: 'missing' };
  }
  return byIdPrefix(images, prefix, (image) => image.id.replace(/^sha256:/, ''));
}

function byIdPrefix<T>(items: readonly T[], prefix: string, idOf: (item: T) => string): Lookup<T> {
  if (prefix === '') {
    return { kind: 'missing' };
  }
  const matches = items.filter((item) => idOf(item).startsWith(prefix));
  if (matches.length > 1) {
    return { kind: 'ambiguous' };
  }
  const [match] = matches;
  return match === undefined ? { kind: 'missing' } : { kind: 'found', value: match };
}

/** Containers, newest first, the order "docker ps" uses. */
export function listContainers(machine: Machine): Container[] {
  return Object.values(machine.containers).sort(
    (first, second) => second.createdAtMs - first.createdAtMs || compareIds(first, second),
  );
}

function compareIds(first: Container, second: Container): number {
  if (first.id === second.id) {
    return 0;
  }
  return first.id < second.id ? -1 : 1;
}

/** The image a container runs, also when no command finds that image any more. */
export function findImageOf(
  machine: Machine,
  { imageId }: Pick<Container, 'imageId'>,
): Image | undefined {
  return machine.images[imageId] ?? machine.detachedImages[imageId];
}

/** Every container made from the image, whatever its state. */
export function containersOfImage(machine: Machine, imageId: string): Container[] {
  return listContainers(machine).filter((container) => container.imageId === imageId);
}

/** True when the main process is alive, so the container holds its ports. */
export function isContainerUp(container: Container): boolean {
  return (
    container.status === 'running' ||
    container.status === 'paused' ||
    container.status === 'restarting'
  );
}

/** The container that holds a host port, if any. */
export function findPortHolder(
  machine: Machine,
  hostIp: string,
  hostPort: number,
  protocol: 'tcp' | 'udp',
): Container | null {
  const holder = listContainers(machine).find(
    (container) =>
      isContainerUp(container) &&
      container.ports.some(
        (port) =>
          port.hostPort === hostPort &&
          port.protocol === protocol &&
          (port.hostIp === hostIp || port.hostIp === '0.0.0.0' || hostIp === '0.0.0.0'),
      ),
  );
  return holder ?? null;
}
