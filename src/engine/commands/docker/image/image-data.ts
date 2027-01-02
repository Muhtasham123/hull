import { findCatalogueImageById } from '../../../catalogue/catalogue';
import { createBuildId, createId } from '../../../format/id';
import { goTimeNano } from '../../../format/go-time';
import { OMITTED_TEXT } from '../../../format/go-template';
import type { TemplateValue } from '../../../format/go-template';
import { lookUpImage } from '../../../state/selectors';
import type { CommandDefinition } from '../../../types/command';
import type { BuiltImage, Image, ImageCommit, Machine } from '../../../types/machine';
import { fullName, readImageReference, shortName } from '../image-reference';
import { builtConfigData, committedConfigData, imageConfigData } from './image-config-data';
import { BUILT_INDEX_BYTES } from '../../../behaviours/disk-usage';
import { FORMAT_OPTION, planInspect } from '../inspect-output';
import type { InspectLookup } from '../inspect-output';

/*
 * "docker image inspect": what Docker knows about an image, as JSON. The keys and their
 * order come from docs/real-output/07-images.md. Docker leaves empty fields of Config
 * out. "Metadata", the time the image was last tagged, is left out, because the
 * simulator does not keep that time.
 */

/** The manifest of an image that "docker commit" made. */
const MANIFEST_BYTES = 744;
const OFFICIAL_REGISTRY = 'docker.io/library';

export const imageInspectCommand: CommandDefinition = {
  path: ['docker', 'image', 'inspect'],
  completes: 'images',
  summary: 'Display detailed information on one or more images',
  usage: 'docker image inspect [OPTIONS] IMAGE [IMAGE...]',
  options: [FORMAT_OPTION],
  minArguments: 1,
  maxArguments: null,
  plan: (parsed, context) =>
    planInspect(parsed, context, (machine, text) => findImageObject(machine, text, 'image')),
};

/**
 * Finds an image for "docker inspect". "wording" picks the error: "docker image inspect"
 * names the image as Docker reads it, plain "docker inspect" only says nothing fits.
 */
export function findImageObject(
  machine: Machine,
  text: string,
  wording: 'image' | 'any',
): InspectLookup {
  const found = lookUpImage(machine, text);
  const apiPath = `/images/${text}/json`;
  if (found.kind === 'ambiguous') {
    return { kind: 'unsupported', what: `an image ID prefix that fits more than one: ${text}` };
  }
  if (found.kind === 'found') {
    const data = imageInspectData(found.value);
    return data === null
      ? { kind: 'unsupported', what: `docker image inspect ${text}` }
      : { kind: 'found', data, apiPath };
  }
  if (wording === 'any') {
    return { kind: 'missing', message: `error: no such object: ${text}`, apiPath };
  }
  const reading = readImageReference(text);
  if (reading.kind !== 'name') {
    return { kind: 'unsupported', what: `docker image inspect ${text}` };
  }
  return {
    kind: 'missing',
    message: `Error response from daemon: No such image: ${shortName(reading.reference)}`,
    apiPath,
  };
}

/** Null for a pulled image without a name, whose details were never recorded. */
export function imageInspectData(image: Image): TemplateValue | null {
  // What Docker shows then was recorded only for an image that was saved by its name.
  if (image.loadedAs === '') {
    return null;
  }
  if (image.built !== null) {
    return image.built.commit === null
      ? builtInspectData(image, image.built)
      : committedInspectData(image, image.built, image.built.commit);
  }
  const entry = findCatalogueImageById(image.id);
  if (entry === null || image.tags.length === 0) {
    return null;
  }
  const { inspect } = entry;
  return {
    Id: image.id,
    ...namesData(image),
    Comment: inspect.comment === '' ? OMITTED_TEXT : inspect.comment,
    Created: inspect.createdText,
    Config: imageConfigData(image.config, inspect.stopSignal),
    Architecture: 'amd64',
    Os: 'linux',
    Size: inspect.sizeBytes,
    RootFS: { Type: 'layers', Layers: [...inspect.rootFsLayers] },
    Descriptor: indexData(image, inspect.descriptorSizeBytes),
    ...identityData(image, { Pull: [{ Repository: `${OFFICIAL_REGISTRY}/${entry.repository}` }] }),
  };
}

/** Recorded in docs/real-output/23-builds.md and 26-built-images.md. */
function builtInspectData(image: Image, built: BuiltImage): TemplateValue {
  const createdText = goTimeNano(image.createdAtMs);
  return {
    Id: image.id,
    ...namesData(image),
    Comment: image.layers.at(-1)?.comment ?? '',
    Created: createdText,
    Config: builtConfigData(image.config, built),
    Architecture: 'amd64',
    Os: 'linux',
    Size: image.diskUsageBytes,
    RootFS: { Type: 'layers', Layers: unpackedDigests(image, built) },
    Descriptor: indexData(image, BUILT_INDEX_BYTES),
    ...identityData(image, {
      Build: [{ Ref: createBuildId(image.id, 0, 'build'), CreatedAt: createdText }],
    }),
  };
}

/** Where an image came from. An archive does not tell. */
function identityData({ loadedAs }: Image, identity: TemplateValue) {
  return loadedAs === undefined ? { Identity: identity } : {};
}

/** Docker prints an image of "docker commit" from another source, which sorts its keys. */
function committedInspectData(
  image: Image,
  built: BuiltImage,
  { author, message, parentId }: ImageCommit,
): TemplateValue {
  return sortKeys({
    Id: image.id,
    ...namesData(image),
    Parent: parentId,
    Author: author === '' ? OMITTED_TEXT : author,
    Comment: message === '' ? OMITTED_TEXT : message,
    Created: goTimeNano(image.createdAtMs),
    Config: committedConfigData(image.config, built),
    Architecture: 'amd64',
    Os: 'linux',
    Size: image.diskUsageBytes,
    RootFS: { Type: 'layers', Layers: unpackedDigests(image, built) },
    Descriptor: {
      ...descriptorData(image, MANIFEST_BYTES),
      mediaType: 'application/vnd.oci.image.manifest.v1+json',
    },
  });
}

/** Values that know how Go prints them keep their own order. */
function sortKeys(value: TemplateValue): TemplateValue {
  const isPlain =
    typeof value === 'object' &&
    value !== null &&
    Object.getPrototypeOf(value) === Object.prototype;
  if (!isPlain) {
    return value;
  }
  const entries = Object.entries(value as Record<string, TemplateValue>);
  entries.sort(([first], [second]) => (first < second ? -1 : 1));
  return Object.fromEntries(entries.map(([key, inner]) => [key, sortKeys(inner)]));
}

function namesData(image: Image) {
  const tags = [...image.tags].sort();
  return {
    RepoTags: tags,
    RepoDigests: [...new Set(tags.map(repositoryOfTag))].map(
      (repository) => `${repository}@${image.id}`,
    ),
  };
}

function indexData(image: Image, sizeBytes: number): TemplateValue {
  const { loadedAs } = image;
  const annotations = loadedAs === undefined ? {} : { annotations: archiveNotes(loadedAs) };
  return { ...descriptorData(image, sizeBytes), ...annotations };
}

function descriptorData(image: Image, sizeBytes: number) {
  return {
    mediaType: 'application/vnd.oci.image.index.v1+json',
    digest: image.id,
    size: sizeBytes,
  };
}

/** "docker save" writes the name of the image into the archive. */
function archiveNotes(name: string): TemplateValue {
  const reading = readImageReference(name);
  if (reading.kind !== 'name') {
    throw new Error(`The archive holds an image with the name ${name}.`);
  }
  return {
    'io.containerd.image.name': fullName(reading.reference),
    'org.opencontainers.image.ref.name': reading.reference.tag,
  };
}

/** The digests here are those of the unpacked layers, which differ from the downloaded ones. */
function unpackedDigests(image: Image, built: BuiltImage): string[] {
  const base = findCatalogueImageById(built.baseImageId);
  const ownLayers = image.layers.slice(base?.image.layers.length ?? 0);
  return [
    ...(base?.inspect.rootFsLayers ?? []),
    ...ownLayers
      .filter((layer) => !layer.isMetadataOnly)
      .map((layer) => `sha256:${createId('unpacked', 0, layer.digest)}`),
  ];
}

/** "localhost:5000/app:v1" gives "localhost:5000/app": the tag is after the last colon. */
function repositoryOfTag(tag: string): string {
  const colon = tag.lastIndexOf(':');
  return colon > tag.lastIndexOf('/') ? tag.slice(0, colon) : tag;
}
