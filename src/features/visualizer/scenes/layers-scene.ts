import { formatDecimalSize } from '@/engine';
import type { Container, Image, Machine } from '@/engine';
import type { Box, MoreMarker, SceneEdge, SceneGraph, SceneNode } from '../visualizer-types';
import type { FullFocus, Scene } from './build-scene';
import { describeStatus } from './describe-container';
import { containerNodeId, imageNodeId, layerNodeId, writableLayerNodeId } from './object-ids';
import { blankNode, SCENE_HEIGHT, SCENE_WIDTH } from './scene-parts';
import { CONTAINERS_OF_IMAGE_CAPACITY } from './slots';
import type { SlotMap } from './slots';
import { countOf } from './summary';

/*
 * One image as a stack of layers, the oldest at the bottom. Its containers stand on the
 * same stack, each with only a thin writable layer of its own: that is why the layers are
 * drawn once (09-animation-spec.md, section 5).
 */

const CONTAINER_ROW = { x: 24, y: 6, width: 270, height: 100, stepX: 294 };
const WRITABLE_LAYER = { y: 110, height: 38 };
const IMAGE_BOX: Box = { x: 24, y: 188, width: 1152, height: 522 };
const PLATES_BOX: Box = { x: 40, y: 238, width: 1120, height: 460 };
/** Wide enough for "+99 more". */
const MORE_WIDTH = 130;
const MORE_CONTAINERS_BOX: Box = { x: 1046, y: 150, width: MORE_WIDTH, height: 36 };
const PLATE_GAP = 6;
const HIGHEST_STEP = 64;
/** With more rows, a plate would be too low for its text and for a finger. */
const MOST_ROWS = 9;

/** A plate before it has its place in the stack. */
interface Plate {
  digest: string;
  label: string;
  detail: string;
  status: string | null;
}

export const LAYERS_SCENE: Scene = { id: 'layers', build: buildLayers };

function buildLayers(machine: Machine, { slots, imageId, incoming }: FullFocus): SceneGraph {
  if (incoming !== null) {
    const plates = incoming.layers.map((layer) => ({
      digest: layer.digest,
      label: layer.digest.replace(/^sha256:/, '').slice(0, 12),
      detail: formatDecimalSize(layer.sizeBytes),
      status: layer.isUnpacked ? 'unpacked' : 'downloaded',
    }));
    const stack = stackPlates(plates, incoming.totalLayers, null);
    const summary = `${countOf(plates.length, 'layer')} of ${String(incoming.totalLayers)} downloaded`;
    return createGraph(stack.nodes, [], stack.markers, summary);
  }
  const image = machine.images[imageId ?? ''] ?? Object.values(machine.images).at(-1);
  if (image === undefined) {
    return createGraph([], [], [], 'No image yet');
  }
  return buildImage(machine, image, slots.containersOfImage);
}

function buildImage(machine: Machine, image: Image, containerSlots: SlotMap): SceneGraph {
  const plates = image.layers
    .filter((layer) => !layer.isMetadataOnly)
    .map((layer) => ({
      digest: layer.digest,
      label: layer.createdBy,
      detail: formatDecimalSize(layer.sizeBytes),
      status: null,
    }));
  const imageId = imageNodeId(image.id);
  const name = image.tags[0] ?? '<none>';
  const stack = stackPlates(plates, plates.length, imageId);
  const containers = Object.values(machine.containers).filter(
    (container) => container.imageId === image.id,
  );
  const drawn = containers.filter((container) => slotOf(container, containerSlots) !== null);
  return createGraph(
    [
      {
        ...blankNode(imageId, 'image', name),
        ...IMAGE_BOX,
        detail: `${countOf(plates.length, 'layer')}, read-only`,
        layerCount: plates.length,
      },
      ...stack.nodes,
      ...drawn.flatMap((container) =>
        containerNodes(container, slotOf(container, containerSlots) ?? 0),
      ),
    ],
    drawn.map((container) => usesImageEdge(container, imageId)),
    [...stack.markers, ...moreContainers(containers, containerSlots)],
    `Image ${name}: ${countOf(plates.length, 'layer')}, used by ${countOf(containers.length, 'container')}`,
  );
}

/**
 * Lays the plates on each other from the bottom up. "rowCount" leaves room for those that
 * are still to come, so that no plate ever moves.
 */
function stackPlates(
  plates: readonly Plate[],
  rowCount: number,
  parentId: string | null,
): { nodes: SceneNode[]; markers: MoreMarker[] } {
  const hasTooMany = rowCount > MOST_ROWS;
  const drawnCount = hasTooMany ? MOST_ROWS - 1 : rowCount;
  const step = Math.min(HIGHEST_STEP, PLATES_BOX.height / (hasTooMany ? MOST_ROWS : rowCount));
  const placeRow = (row: number): Box => ({
    x: PLATES_BOX.x,
    y: PLATES_BOX.y + PLATES_BOX.height - (row + 1) * step + PLATE_GAP,
    width: PLATES_BOX.width,
    height: step - PLATE_GAP,
  });
  const nodes = plates.slice(0, drawnCount).map((plate, index) => ({
    ...blankNode(layerNodeId(plate.digest), 'layer', plate.label),
    ...placeRow(index),
    detail: plate.detail,
    status: plate.status,
    parentId,
  }));
  const hiddenNodes = plates.slice(drawnCount).map((plate) => ({
    id: layerNodeId(plate.digest),
    label: plate.label,
    status: plate.detail,
  }));
  if (hiddenNodes.length === 0) {
    return { nodes, markers: [] };
  }
  const label = `+${String(hiddenNodes.length)} more`;
  return {
    nodes,
    markers: [
      { id: 'more:layers', label, hiddenNodes, ...placeRow(drawnCount), width: MORE_WIDTH },
    ],
  };
}

function containerNodes(container: Container, slot: number): SceneNode[] {
  const x = CONTAINER_ROW.x + slot * CONTAINER_ROW.stepX;
  const { y, width, height } = CONTAINER_ROW;
  const id = containerNodeId(container.id);
  const changedCount = Object.keys(container.writableLayer).length;
  return [
    {
      ...blankNode(id, 'container', container.name),
      ...describeStatus(container),
      detail: changedCount === 0 ? 'no changes' : countOf(changedCount, 'change'),
      ...{ x, y, width, height },
    },
    {
      ...blankNode(writableLayerNodeId(container.id), 'layer', 'writable layer'),
      ...{ x, y: WRITABLE_LAYER.y, width, height: WRITABLE_LAYER.height },
    },
  ];
}

function usesImageEdge(container: Container, imageId: string): SceneEdge {
  return {
    id: `uses-image:${container.id}`,
    fromNodeId: writableLayerNodeId(container.id),
    toNodeId: imageId,
    kind: 'uses-image',
    label: null,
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

/** The place of a container above its image, or null when it has none that is drawn. */
function slotOf(container: Container, slots: SlotMap): number | null {
  const slot = slots[container.id];
  return slot === undefined || slot >= CONTAINERS_OF_IMAGE_CAPACITY ? null : slot;
}

function createGraph(
  nodes: SceneNode[],
  edges: SceneEdge[],
  markers: MoreMarker[],
  summary: string,
): SceneGraph {
  return {
    sceneId: 'layers',
    width: SCENE_WIDTH,
    height: SCENE_HEIGHT,
    nodes,
    edges,
    markers,
    summary,
  };
}
