import type { MachineEvent } from '../types/events';
import type { BuildCacheEntry, Image } from '../types/machine';
import type { BuildTag } from './build-request';
import { createVertex } from './vertex';
import type { Vertex, VertexDetail } from './vertex';

/** The last line of a build: the layers and settings become an image with its names. */

const DURATION_MS = { newLayers: 400, unpack: 100, rest: 100 };

export interface ExportInput {
  image: Image;
  configDigest: string;
  tags: readonly BuildTag[];
  /** Images that lose their last name to the new one. Docker removes them at once. */
  replacedImageIds: readonly string[];
  /** The steps of the image, whose compressed copies are made now. */
  entries: readonly BuildCacheEntry[];
}

export function createExportVertex(input: ExportInput): Vertex {
  const { image, tags, entries, replacedImageIds } = input;
  const names = tags.map(({ name }) => name).join(' and ');
  const layersMs = entries.some(({ isExported }) => !isExported) ? DURATION_MS.newLayers : 0;
  return createVertex({
    name: 'exporting to image',
    durationMs: layersMs + DURATION_MS.unpack + DURATION_MS.rest,
    details: describeExport(input, layersMs),
    title: 'Store the image',
    narration:
      tags.length === 0
        ? 'The layers and settings become an image. Without -t it has no name, only an ID.'
        : `The layers and settings become the image ${names}.${describeReplaced(replacedImageIds)}`,
    results: [
      ...entries.map((entry): MachineEvent => ({
        type: 'build-cache.stored',
        entry: { ...entry, isExported: true },
      })),
      { type: 'image.added', image },
      ...tags.map(({ name }): MachineEvent => ({
        type: 'image.tagged',
        imageId: image.id,
        tag: name,
      })),
      ...replacedImageIds.map((imageId): MachineEvent => ({ type: 'image.removed', imageId })),
    ],
  });
}

function describeReplaced({ length }: readonly string[]): string {
  return length === 0 ? '' : ' The older image with this name is removed.';
}

function describeExport({ image, configDigest, tags }: ExportInput, layersMs: number) {
  const { built } = image;
  // An image without a name gets this one from Docker, which no command shows later.
  const names =
    tags.length === 0 ? [`moby-dangling@${image.id}`] : tags.map(({ fullName }) => fullName);
  const details: VertexDetail[] = [
    { text: 'exporting layers', durationMs: layersMs },
    { text: `exporting manifest ${built?.manifestDigest ?? ''}`, durationMs: 0 },
    { text: `exporting config ${configDigest}`, durationMs: 0 },
    { text: `exporting attestation manifest ${built?.attestationDigest ?? ''}`, durationMs: 0 },
    { text: `exporting manifest list ${image.id}`, durationMs: 0 },
  ];
  for (const name of names) {
    details.push({ text: `naming to ${name}`, durationMs: 0 });
    details.push({ text: `unpacking to ${name}`, durationMs: DURATION_MS.unpack });
  }
  return details;
}
