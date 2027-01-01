import { HOST_KERNEL, listLastingProcesses } from '@/engine';
import type { Container, Machine } from '@/engine';
import type { Box, MoreMarker, SceneGraph, SceneNode } from '../visualizer-types';
import type { FullFocus, Scene } from './build-scene';
import { describeStatus } from './describe-container';
import { buildMemoryBar, hasMemoryLimit } from './memory-bar';
import {
  containerNodeId,
  DAEMON_PROCESS_ID,
  KERNEL_ID,
  processNodeId,
  SHELL_PROCESS_ID,
} from './object-ids';
import { blankNode, SCENE_HEIGHT, SCENE_WIDTH } from './scene-parts';
import type { SlotMap } from './slots';
import { countOf } from './summary';

/*
 * One Linux kernel at the bottom, and above it every process that runs on it. The processes
 * of a container are like those of the computer, only with a box around them. This is the
 * simple version: of the limits, only the memory has a bar. Namespaces and the CPU get their
 * own drawing in phase 9 (09-animation-spec.md, section 5).
 */

const KERNEL_BOX: Box = { x: 8, y: 616, width: 1184, height: 92 };

const OWN_PROCESS_COLUMN = { x: 8, y: 54, width: 262, height: 48, stepY: 57 };
const MORE_CONTAINERS_BOX: Box = { x: 8, y: 560, width: 136, height: 38 };

const COLUMNS = 2;
const CONTAINER_CAPACITY = 4;
const CONTAINER_GRID = { x: 290, y: 8, width: 442, height: 292, stepX: 460, stepY: 304 };

/** Inside the box of a container, beside its strip and under its title. */
const PROCESS_ROWS = { left: 33, right: 7, top: 56, height: 48, stepY: 57 };
const MOST_ROWS = 4;

export const KERNEL_SCENE: Scene = { id: 'kernel', build: buildKernel };

function buildKernel(machine: Machine, { slots }: FullFocus): SceneGraph {
  const containers = Object.values(machine.containers);
  const boxes = containers.flatMap((container) => {
    const slot = slotOf(container, slots.containers);
    return slot === null ? [] : [buildContainer(machine, container, slot)];
  });
  return {
    sceneId: 'kernel',
    width: SCENE_WIDTH,
    height: SCENE_HEIGHT,
    nodes: [
      ...ownProcesses(),
      ...boxes.flatMap(({ nodes }) => nodes),
      {
        ...blankNode(KERNEL_ID, 'kernel', 'Linux kernel'),
        ...KERNEL_BOX,
        detail: HOST_KERNEL.release,
      },
    ],
    edges: [],
    markers: [
      ...boxes.flatMap(({ markers }) => markers),
      ...moreContainers(containers, slots.containers),
    ],
    summary: summarize(machine),
  };
}

/** A real computer has many more. These are the two that a student already knows. */
function ownProcesses(): SceneNode[] {
  const { stepY, ...first } = OWN_PROCESS_COLUMN;
  return [
    { ...blankNode(SHELL_PROCESS_ID, 'process', 'bash'), ...first },
    { ...blankNode(DAEMON_PROCESS_ID, 'process', 'dockerd'), ...first, y: first.y + stepY },
  ];
}

function buildContainer(
  machine: Machine,
  container: Container,
  slot: number,
): { nodes: SceneNode[]; markers: MoreMarker[] } {
  const id = containerNodeId(container.id);
  const box: Box = {
    x: CONTAINER_GRID.x + (slot % COLUMNS) * CONTAINER_GRID.stepX,
    y: CONTAINER_GRID.y + Math.floor(slot / COLUMNS) * CONTAINER_GRID.stepY,
    width: CONTAINER_GRID.width,
    height: CONTAINER_GRID.height,
  };
  const processes = listLastingProcesses(machine, container);
  const rowCount = hasMemoryLimit(container) ? MOST_ROWS - 1 : MOST_ROWS;
  const drawnCount = processes.length > rowCount ? rowCount - 1 : processes.length;
  const nodes = processes.slice(0, drawnCount).map(({ pid, command }, row) => ({
    ...blankNode(processNodeId(container.id, pid), 'process', command),
    ...placeRow(box, row),
    parentId: id,
  }));
  const hiddenNodes = processes.slice(drawnCount).map(({ pid, command }) => ({
    id: processNodeId(container.id, pid),
    label: command,
    status: null,
  }));
  return {
    nodes: [
      {
        ...blankNode(id, 'container', container.name),
        ...describeStatus(container),
        ...box,
        detail: processes.length === 0 ? 'no process' : null,
      },
      ...nodes,
      // The last row, so the processes above it can come and go.
      ...(hasMemoryLimit(container)
        ? [{ ...buildMemoryBar(machine, container), ...placeRow(box, MOST_ROWS - 1) }]
        : []),
    ],
    markers:
      hiddenNodes.length === 0
        ? []
        : [
            {
              id: `more:processes:${container.id}`,
              label: `+${String(hiddenNodes.length)} more`,
              hiddenNodes,
              ...placeRow(box, drawnCount),
            },
          ],
  };
}

function placeRow(box: Box, row: number): Box {
  const { left, right, top, height, stepY } = PROCESS_ROWS;
  return {
    x: box.x + left,
    y: box.y + top + row * stepY,
    width: box.width - left - right,
    height,
  };
}

function moreContainers(containers: readonly Container[], slots: SlotMap): MoreMarker[] {
  const hiddenNodes = containers
    .filter((container) => slotOf(container, slots) === null)
    .map((container) => ({
      id: containerNodeId(container.id),
      label: container.name,
      status: describeStatus(container).status,
    }));
  if (hiddenNodes.length === 0) {
    return [];
  }
  const label = `+${String(hiddenNodes.length)} more`;
  return [{ id: 'more:containers', label, hiddenNodes, ...MORE_CONTAINERS_BOX }];
}

function slotOf(container: Container, slots: SlotMap): number | null {
  const slot = slots[container.id];
  return slot === undefined || slot >= CONTAINER_CAPACITY ? null : slot;
}

function summarize(machine: Machine): string {
  const counts = Object.values(machine.containers)
    .map((container) => listLastingProcesses(machine, container).length)
    .filter((count) => count > 0);
  if (counts.length === 0) {
    return 'One Linux kernel, no running container';
  }
  const total = counts.reduce((sum, count) => sum + count, 0);
  const processes = `${String(total)} ${total === 1 ? 'process' : 'processes'}`;
  return `One Linux kernel, ${countOf(counts.length, 'running container')} with ${processes}`;
}
