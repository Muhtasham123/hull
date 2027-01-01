import { formatDecimalSize } from '@/engine';
import type { Container, Image, ImageLayer, Machine } from '@/engine';
import type { Box, MoreMarker, SceneEdge, SceneGraph, SceneNode } from '../visualizer-types';
import type { FullFocus, Scene } from './build-scene';
import { describeStatus } from './describe-container';
import { imageTile, NO_NAME } from './image-tile';
import type { IncomingImage, IncomingLayer } from './incoming-image';
import { containerNodeId, imageNodeId, layerNodeId, writableLayerNodeId } from './object-ids';
import { blankNode, SCENE_HEIGHT, SCENE_WIDTH } from './scene-parts';
import { CONTAINERS_OF_IMAGE_CAPACITY, IMAGE_CAPACITY } from './slots';
import type { SlotMap } from './slots';
import { countOf } from './summary';

/*
 * One image as a stack of layers, the oldest at the bottom. Its containers stand on the
 * same stack, each with only a thin writable layer of its own: that is why the layers are
 * drawn once. The other images are at the right, and a line leads to those that share
 * layers with this one (09-animation-spec.md, section 5).
 */

const CONTAINER_ROW = { x: 24, y: 6, width: 280, height: 100, stepX: 300 };
const WRITABLE_LAYER = { y: 110, height: 38 };
const IMAGE_BOX: Box = { x: 24, y: 188, width: 880, height: 522 };
const PLATES_BOX: Box = { x: 40, y: 238, width: 848, height: 460 };
const OTHER_IMAGES = { x: 944, y: 188, width: 232, height: 84, stepY: 110 };
/** Wide enough for "+99 more". */
const MORE_WIDTH = 130;
const MORE_CONTAINERS_BOX: Box = { x: 944, y: 38, width: MORE_WIDTH, height: 36 };
const MORE_IMAGES_BOX: Box = { x: 944, y: 634, width: MORE_WIDTH, height: 36 };
const PLATE_GAP = 6;
const HIGHEST_STEP = 64;
/** With more rows, a plate would be too low for its text and for a finger. */
const MOST_ROWS = 9;

/** A plate before it has its place in the stack. */
interface Plate {
  digest: string;
  row: number;
  label: string;
  detail: string;
  status: string | null;
}

export const LAYERS_SCENE: Scene = { id: 'layers', build: buildLayers };

function buildLayers(machine: Machine, { slots, imageId, incoming }: FullFocus): SceneGraph {
  if (incoming !== null) {
    return buildIncoming(machine, incoming, slots.images);
  }
  const image = machine.images[imageId ?? ''] ?? Object.values(machine.images).at(-1);
  if (image === undefined) {
    return createGraph([], [], [], 'No image yet');
  }
  return joinGraphs(
    buildImage(machine, image, slots.containersOfImage),
    buildOtherImages(machine, image, slots.images),
  );
}

/** A pull: no image yet, but each layer lies where it will stay. */
function buildIncoming(
  machine: Machine,
  { layers, totalLayers }: IncomingImage,
  imageSlots: SlotMap,
): SceneGraph {
  const plates = layers.map((layer) => ({
    digest: layer.digest,
    row: layer.row,
    label: layer.digest.replace(/^sha256:/, '').slice(0, 12),
    ...describeIncoming(layer),
  }));
  const stack = stackPlates(plates, totalLayers, null);
  const reused = layers.filter(({ state }) => state === 'reused');
  const downloaded = `${countOf(layers.length - reused.length, 'layer')} of ${String(totalLayers)} downloaded`;
  const summary =
    reused.length === 0 ? downloaded : `${downloaded}, ${String(reused.length)} already here`;
  return joinGraphs(
    createGraph(stack.nodes, [], stack.markers, summary),
    drawOtherImages(
      Object.values(machine.images),
      reused.map(({ digest }) => digest),
      imageSlots,
    ),
  );
}

function describeIncoming({ state, sizeBytes }: IncomingLayer): Pick<Plate, 'detail' | 'status'> {
  return state === 'reused'
    ? { detail: 'already here', status: 'already here' }
    : { detail: formatDecimalSize(sizeBytes), status: state };
}

function buildImage(machine: Machine, image: Image, containerSlots: SlotMap): SceneGraph {
  const layers = listFileLayers(image);
  const others = listOtherImages(machine, image);
  const plates = layers.map((layer, row) => {
    const size = formatDecimalSize(layer.sizeBytes);
    const isShared = others.some((other) => countSharedLayers(image, other) > row);
    return {
      digest: layer.digest,
      row,
      label: layer.createdBy,
      detail: isShared ? `shared, ${size}` : size,
      status: null,
    };
  });
  const imageId = imageNodeId(image.id);
  const names = image.tags.length === 0 ? NO_NAME : image.tags.join(', ');
  const stack = stackPlates(plates, plates.length, imageId);
  const containers = Object.values(machine.containers).filter(
    (container) => container.imageId === image.id,
  );
  const drawn = containers.filter((container) => slotOf(container, containerSlots) !== null);
  return createGraph(
    [
      {
        ...blankNode(imageId, 'image', names),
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
    `Image ${names}: ${countOf(plates.length, 'layer')}, used by ${countOf(containers.length, 'container')}`,
  );
}

function buildOtherImages(machine: Machine, image: Image, imageSlots: SlotMap): SceneGraph {
  const digests = listFileLayers(image).map(({ digest }) => digest);
  return drawOtherImages(listOtherImages(machine, image), digests, imageSlots);
}

/**
 * The images beside the stack, each in the place it has in the Overview. A line joins the
 * lowest layer to every image that has it too: images share their layers from the bottom up.
 */
function drawOtherImages(
  images: readonly Image[],
  digestsFromBottom: readonly string[],
  imageSlots: SlotMap,
): SceneGraph {
  const drawn = images.filter(({ id }) => (imageSlots[id] ?? IMAGE_CAPACITY) < IMAGE_CAPACITY);
  const hidden = images.filter((image) => !drawn.includes(image));
  const [lowest] = digestsFromBottom;
  const sharing = drawn.filter(
    (image) => lowest !== undefined && listFileLayers(image)[0]?.digest === lowest,
  );
  const { x, y, width, height, stepY } = OTHER_IMAGES;
  const summary =
    sharing.length === 0
      ? ''
      : `shares layers with ${sharing.map(({ tags }) => tags[0] ?? NO_NAME).join(' and ')}`;
  return createGraph(
    drawn.map((image) => ({
      ...imageTile(image),
      ...{ x, y: y + (imageSlots[image.id] ?? 0) * stepY, width, height },
    })),
    sharing.map((image) => ({
      id: `shares-layer:${image.id}`,
      fromNodeId: layerNodeId(lowest ?? ''),
      toNodeId: imageNodeId(image.id),
      kind: 'shares-layer',
      label: null,
    })),
    hidden.length === 0
      ? []
      : [
          {
            id: 'more:images',
            label: `+${String(hidden.length)} more`,
            hiddenNodes: hidden.map(({ id, tags }) => ({
              id: imageNodeId(id),
              label: tags[0] ?? NO_NAME,
              status: null,
            })),
            ...MORE_IMAGES_BOX,
          },
        ],
    summary,
  );
}

function listOtherImages(machine: Machine, image: Image): Image[] {
  return Object.values(machine.images).filter(({ id }) => id !== image.id);
}

function listFileLayers(image: Image): ImageLayer[] {
  return image.layers.filter(({ isMetadataOnly }) => !isMetadataOnly);
}

/** How many layers two images have in common, counted from the bottom. */
function countSharedLayers(first: Image, second: Image): number {
  const ofSecond = listFileLayers(second);
  const ofFirst = listFileLayers(first);
  const firstDifference = ofFirst.findIndex(({ digest }, row) => ofSecond[row]?.digest !== digest);
  return firstDifference === -1 ? ofFirst.length : firstDifference;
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
  const nodes = plates
    .filter(({ row }) => row < drawnCount)
    .map((plate) => ({
      ...blankNode(layerNodeId(plate.digest), 'layer', plate.label),
      ...placeRow(plate.row),
      detail: plate.detail,
      status: plate.status,
      parentId,
    }));
  const hiddenNodes = plates
    .filter(({ row }) => row >= drawnCount)
    .map((plate) => ({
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
  // The top directory changes with every file in it, and "docker diff" does not list it.
  const changedCount = Object.keys(container.writableLayer).filter((path) => path !== '/').length;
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

function joinGraphs(first: SceneGraph, second: SceneGraph): SceneGraph {
  return createGraph(
    [...first.nodes, ...second.nodes],
    [...first.edges, ...second.edges],
    [...first.markers, ...second.markers],
    [first.summary, second.summary].filter((text) => text !== '').join(', '),
  );
}

function createGraph(
  nodes: readonly SceneNode[],
  edges: readonly SceneEdge[],
  markers: readonly MoreMarker[],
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
