import type { Machine } from '@/engine';

/** One line about the whole machine, such as "2 containers running, 1 not running, 3 images". */
export function summarizeMachine(machine: Machine): string {
  const containers = Object.values(machine.containers);
  const runningCount = containers.filter((container) => container.status === 'running').length;
  const otherCount = containers.length - runningCount;
  const volumeCount = Object.keys(machine.volumes).length;
  const parts = [`${countOf(runningCount, 'container')} running`];
  if (otherCount > 0) {
    parts.push(`${String(otherCount)} not running`);
  }
  parts.push(countOf(Object.keys(machine.images).length, 'image'));
  if (volumeCount > 0) {
    parts.push(countOf(volumeCount, 'volume'));
  }
  return parts.join(', ');
}

export function countOf(count: number, noun: string): string {
  return `${String(count)} ${noun}${count === 1 ? '' : 's'}`;
}
