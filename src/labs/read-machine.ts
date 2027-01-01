import type { Container, Machine } from '@/engine';

/* What many labs ask about a machine. */

export function findContainer(machine: Machine, wantedName: string): Container | undefined {
  return Object.values(machine.containers).find(({ name }) => name === wantedName);
}

/** "nginx:alpine" asks for one tag, and "ubuntu:" for any tag of that image. */
export function isFrom(machine: Machine, { imageId }: Container, tagStart: string): boolean {
  return machine.images[imageId]?.tags.some((tag) => tag.startsWith(tagStart)) === true;
}

/** A page of nginx was asked for and sent. nginx writes a line for each request into its log. */
export function wasPageSent(container: Container | undefined, sinceMs = 0): boolean {
  return (
    container?.logs.some(
      ({ atMs, text }) => atMs >= sinceMs && text.includes('"GET / HTTP/1.1" 200'),
    ) === true
  );
}
