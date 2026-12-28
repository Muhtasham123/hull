import { findCatalogueImageById } from '../../../catalogue/catalogue';
import { goMap, goSet, OMITTED_LIST, OMITTED_MAP, OMITTED_TEXT } from '../../../format/go-template';
import type { TemplateValue } from '../../../format/go-template';
import { lookUpImage } from '../../../state/selectors';
import type { CommandDefinition } from '../../../types/command';
import type { Image, ImageConfig, Machine } from '../../../types/machine';
import { readImageReference, shortName } from '../image-reference';
import { FORMAT_OPTION, planInspect } from '../inspect-output';
import type { InspectLookup } from '../inspect-output';

/*
 * "docker image inspect": what Docker knows about an image, as JSON. The keys and their
 * order come from docs/real-output/07-images.md. Docker leaves empty fields of Config
 * out. "Metadata", the time the image was last tagged, is left out, because the
 * simulator does not keep that time.
 */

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

/** Null for an image that is not from the catalogue, whose details were never recorded. */
export function imageInspectData(image: Image): TemplateValue | null {
  const entry = findCatalogueImageById(image.id);
  if (entry === null || image.tags.length === 0) {
    return null;
  }
  const { inspect } = entry;
  const tags = [...image.tags].sort();
  return {
    Id: image.id,
    RepoTags: tags,
    RepoDigests: [...new Set(tags.map(repositoryOfTag))].map(
      (repository) => `${repository}@${image.id}`,
    ),
    Comment: inspect.comment === '' ? OMITTED_TEXT : inspect.comment,
    Created: inspect.createdText,
    Config: imageConfigData(image.config, inspect.stopSignal),
    Architecture: 'amd64',
    Os: 'linux',
    Size: inspect.sizeBytes,
    RootFS: { Type: 'layers', Layers: [...inspect.rootFsLayers] },
    Descriptor: {
      mediaType: 'application/vnd.oci.image.index.v1+json',
      digest: image.id,
      size: inspect.descriptorSizeBytes,
    },
    Identity: { Pull: [{ Repository: `${OFFICIAL_REGISTRY}/${entry.repository}` }] },
  };
}

/** Docker leaves out what the image does not set, though a template can still read it. */
function imageConfigData(config: ImageConfig, stopSignal: string): TemplateValue {
  const env = Object.entries(config.env).map(([name, value]) => `${name}=${value}`);
  return {
    User: config.user === '' ? OMITTED_TEXT : config.user,
    ExposedPorts: config.exposedPorts.length === 0 ? OMITTED_MAP : goSet(config.exposedPorts),
    Env: env.length === 0 ? OMITTED_LIST : env,
    Entrypoint: config.entrypoint.length === 0 ? OMITTED_LIST : [...config.entrypoint],
    Cmd: config.cmd.length === 0 ? OMITTED_LIST : [...config.cmd],
    Volumes: config.volumePaths.length === 0 ? OMITTED_MAP : goSet(config.volumePaths),
    WorkingDir: config.workingDir === '' ? OMITTED_TEXT : config.workingDir,
    Labels: Object.keys(config.labels).length === 0 ? OMITTED_MAP : goMap(config.labels),
    StopSignal: stopSignal === '' ? OMITTED_TEXT : stopSignal,
  };
}

/** "localhost:5000/app:v1" gives "localhost:5000/app": the tag is after the last colon. */
function repositoryOfTag(tag: string): string {
  const colon = tag.lastIndexOf(':');
  return colon > tag.lastIndexOf('/') ? tag.slice(0, colon) : tag;
}
