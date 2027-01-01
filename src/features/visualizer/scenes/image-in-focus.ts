import type { Machine, MachineEvent } from '@/engine';
import { containerNodeId, imageNodeId, writableLayerNodeId } from './object-ids';

/** The image an object belongs to: itself, or the one a container was made from. */
export function findImageOfObject(nodeId: string, machine: Machine): string | null {
  const image = Object.values(machine.images).find((each) => imageNodeId(each.id) === nodeId);
  const container = Object.values(machine.containers).find(
    ({ id }) => containerNodeId(id) === nodeId || writableLayerNodeId(id) === nodeId,
  );
  return image?.id ?? container?.imageId ?? null;
}

/** The image that the last of these events is about, so the Layers scene can show it. */
export function findImageOfEvents(
  events: readonly MachineEvent[],
  machine: Machine,
): string | null {
  const imageIds = events.flatMap((event) => {
    if (event.type === 'image.added') {
      return [event.image.id];
    }
    if (event.type === 'image.tagged' || event.type === 'image.untagged') {
      return [event.imageId];
    }
    if (event.type === 'container.created') {
      return [event.container.imageId];
    }
    const containerId = 'containerId' in event ? event.containerId : '';
    return machine.containers[containerId]?.imageId ?? [];
  });
  return imageIds.at(-1) ?? null;
}
