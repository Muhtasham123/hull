import { findImageOf, formatBinarySize, measureUsage } from '@/engine';
import type { Container, Machine } from '@/engine';
import type { SceneNode } from '../visualizer-types';
import { containerNodeId, memoryNodeId } from './object-ids';
import { blankNode } from './scene-parts';

/*
 * How much memory a container uses of what it may use. Only a container with a limit has
 * this bar. A full one says so in words, so that the color is not the only sign.
 */

export function hasMemoryLimit({ limits }: Container): boolean {
  return (limits.memoryBytes ?? 0) > 0;
}

/** The bar without its place, which the scene gives it. */
export function buildMemoryBar(machine: Machine, container: Container): SceneNode {
  const limitBytes = container.limits.memoryBytes ?? 0;
  const { words, share } = describeUse(machine, container, limitBytes);
  return {
    ...blankNode(memoryNodeId(container.id), 'memory', 'memory'),
    detail: words,
    fullShare: share,
    tone: container.isOomKilled ? 'error' : 'active',
    parentId: containerNodeId(container.id),
    ownerName: container.name,
  };
}

function describeUse(
  machine: Machine,
  container: Container,
  limitBytes: number,
): { words: string; share: number } {
  const limit = formatBinarySize(limitBytes);
  if (container.isOomKilled) {
    return { words: `full / ${limit}`, share: 1 };
  }
  const isRunning = container.status === 'running' || container.status === 'paused';
  const image = findImageOf(machine, container);
  if (!isRunning || image === undefined) {
    return { words: `0B / ${limit}`, share: 0 };
  }
  const usage = measureUsage(container, image);
  if (usage === null) {
    return { words: 'filling up', share: 0 };
  }
  return {
    words: `${shortSize(usage.memoryBytes)} / ${limit}`,
    share: Math.min(1, usage.memoryBytes / limitBytes),
  };
}

/** "3.902MiB" becomes "3.9MiB": the bar has little room, and docker stats has the exact number. */
function shortSize(bytes: number): string {
  return formatBinarySize(bytes).replace(/\d+\.\d+/, (digits) => {
    const size = Number(digits);
    return size < 10 ? size.toFixed(1) : size.toFixed(0);
  });
}
