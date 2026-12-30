import type { Container, Machine, Network } from '@/engine';

/*
 * Which place each object has. An object keeps its place while others come and go, a new
 * one takes the first free place, and a freed place stays empty until then. The machine
 * alone does not know who stood where, so the places so far are passed in.
 */

/** Object ID to the number of its place. Places from the capacity on are not drawn. */
export type SlotMap = Readonly<Record<string, number>>;

export interface Slots {
  containers: SlotMap;
  images: SlotMap;
  networks: SlotMap;
  volumes: SlotMap;
  /** The places above an image in the Layers scene, counted for each image on its own. */
  containersOfImage: SlotMap;
}

export const NO_SLOTS: Slots = {
  containers: {},
  images: {},
  networks: {},
  volumes: {},
  containersOfImage: {},
};

export const CONTAINER_CAPACITY = 12;
export const IMAGE_CAPACITY = 4;
export const NETWORK_CAPACITY = 2;
export const VOLUME_CAPACITY = 2;
export const CONTAINERS_OF_IMAGE_CAPACITY = 4;

/** The places after the machine changed. Without places so far, creation time decides. */
export function updateSlots(previous: Slots, machine: Machine): Slots {
  const containers = listByCreation(machine);
  return {
    containers: assignSlots(previous.containers, idsOf(containers), CONTAINER_CAPACITY),
    // Images are kept in the order in which they came to this computer.
    images: assignSlots(previous.images, Object.keys(machine.images), IMAGE_CAPACITY),
    networks: assignSlots(previous.networks, idsOf(listDrawnNetworks(machine)), NETWORK_CAPACITY),
    volumes: assignSlots(previous.volumes, listVolumeNames(machine), VOLUME_CAPACITY),
    containersOfImage: assignPerImage(previous.containersOfImage, containers),
  };
}

/** Gives every ID a place: the one it has, or else the first that is free. */
export function assignSlots(previous: SlotMap, ids: readonly string[], capacity: number): SlotMap {
  const slots: Record<string, number> = {};
  const takenSlots = new Set<number>();
  for (const id of ids) {
    const slot = previous[id];
    // An object that was not drawn has no place to keep, so it may take a free one.
    if (slot !== undefined && slot < capacity) {
      slots[id] = slot;
      takenSlots.add(slot);
    }
  }
  let nextSlot = 0;
  for (const id of ids) {
    if (slots[id] !== undefined) {
      continue;
    }
    while (takenSlots.has(nextSlot)) {
      nextSlot += 1;
    }
    slots[id] = nextSlot;
    takenSlots.add(nextSlot);
  }
  return slots;
}

/**
 * The networks that are worth drawing: every one a student made, the default bridge, and
 * "host" and "none" only while a container uses them.
 */
export function listDrawnNetworks(machine: Machine): Network[] {
  const usedIds = new Set(
    Object.values(machine.containers).flatMap((container) =>
      container.endpoints.map((endpoint) => endpoint.networkId),
    ),
  );
  return Object.values(machine.networks).filter((network) => {
    const isRarelyUsed = network.name === 'host' || network.name === 'none';
    return !isRarelyUsed || usedIds.has(network.id);
  });
}

function assignPerImage(previous: SlotMap, containers: readonly Container[]): SlotMap {
  const imageIds = new Set(containers.map((container) => container.imageId));
  const maps = [...imageIds].map((imageId) => {
    const ofImage = containers.filter((container) => container.imageId === imageId);
    return assignSlots(previous, idsOf(ofImage), CONTAINERS_OF_IMAGE_CAPACITY);
  });
  return Object.assign({}, ...maps) as SlotMap;
}

function listByCreation(machine: Machine): Container[] {
  return Object.values(machine.containers).sort(
    (first, second) => first.createdAtMs - second.createdAtMs,
  );
}

function listVolumeNames(machine: Machine): string[] {
  return Object.values(machine.volumes)
    .sort((first, second) => first.createdAtMs - second.createdAtMs)
    .map((volume) => volume.name);
}

function idsOf(objects: readonly { id: string }[]): string[] {
  return objects.map((object) => object.id);
}
