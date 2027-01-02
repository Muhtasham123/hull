import { containerSizeBytes } from '../behaviours/disk-usage';
import { stopSignalTextOf } from '../behaviours/main-process';
import { noSuchContainer } from '../commands/docker/container/each-container';
import { planUnsupported } from '../commands/docker/errors';
import { readImageReference, shortName } from '../commands/docker/image-reference';
import { createId } from '../format/id';
import { createLine, PlanBuilder } from '../plan/plan-builder';
import { isContainerUp, lookUpContainer } from '../state/selectors';
import type { CommandContext, ParsedCommand } from '../types/command';
import type {
  Container,
  Image,
  ImageCommit,
  ImageConfig,
  ImageLayer,
  Machine,
} from '../types/machine';
import type { CommandPlan } from '../types/plan';
import { readBehaviour, sum } from './image-of-stage';
import { compressedSizeBytes, layerSizeBytes } from './layer-size';
import { packageBytes } from './run-step';
import { addLayer, filesOfImage } from './stage-files';

/*
 * "docker commit": what a container changed becomes one more layer, and its settings those of
 * a new image. Recorded in docs/real-output/26-built-images.md.
 */

/** The config and the manifest. A commit writes no note about how it was made. */
const COMMIT_METADATA_BYTES = 1866;
const COMMIT_MS = 400;

export function planCommit(parsed: ParsedCommand, context: CommandContext): CommandPlan {
  const { machine } = context;
  const [typed = '', name] = parsed.arguments;
  const builder = new PlanBuilder(machine);
  const reading = name === undefined ? null : readImageReference(name);
  if (reading?.kind === 'invalid') {
    return builder.fail(reading.message, 1);
  }
  if (reading !== null && reading.kind !== 'name') {
    return planUnsupported(machine, `${context.commandPath} ${typed} ${name ?? ''}`);
  }
  const found = lookUpContainer(machine, typed);
  if (found.kind === 'ambiguous') {
    return planUnsupported(machine, `a container ID prefix that fits more than one: ${typed}`);
  }
  if (found.kind === 'missing') {
    return builder.fail(noSuchContainer(typed), 1);
  }
  const tag = reading === null ? null : shortName(reading.reference);
  return planCommitOf(found.value, tag, parsed, context);
}

function planCommitOf(
  container: Container,
  tag: string | null,
  parsed: ParsedCommand,
  { machine, nowMs }: CommandContext,
): CommandPlan {
  const builder = new PlanBuilder(machine);
  const parent = machine.images[container.imageId];
  if (parent === undefined) {
    // Real Docker can do this only until it has cleaned up the files of the removed image.
    return planUnsupported(machine, 'docker commit of a container whose image was removed');
  }
  const image = createCommittedImage(machine, container, parent, {
    nowMs,
    author: textOf(parsed.options['author']),
    message: textOf(parsed.options['message']),
  });
  builder.addStep({
    title: 'Make an image of the container',
    narration: describeCommit(container, tag),
    events: [
      { type: 'trace.api-request', method: 'POST', path: `/commit?container=${container.name}` },
      { type: 'image.added', image },
      ...(tag === null ? [] : [{ type: 'image.tagged' as const, imageId: image.id, tag }]),
    ],
    output: [createLine(image.id)],
    durationMs: COMMIT_MS,
  });
  return builder.succeed();
}

function textOf(value: ParsedCommand['options'][string] | undefined): string {
  return typeof value === 'string' ? value : '';
}

function describeCommit(container: Container, tag: string | null): string {
  const name = tag === null ? 'an image without a name' : `the image ${tag}`;
  const pause = isContainerUp(container) ? ' Docker pauses the container while it copies.' : '';
  return `The writable layer of ${container.name} is copied and becomes the top layer of ${name}.${pause}`;
}

function createCommittedImage(
  machine: Machine,
  container: Container,
  parent: Image,
  { nowMs, author, message }: { nowMs: number; author: string; message: string },
): Image {
  const layers = [...parent.layers, createLayer(machine, container, message, nowMs)];
  const config = configOf(container, parent);
  const id = `sha256:${createId(machine.seed, machine.eventCount, `commit:${container.id}`)}`;
  const commit: ImageCommit = { author, message, parentId: parent.id };
  const contentSizeBytes =
    sum(layers.map(({ downloadSizeBytes }) => downloadSizeBytes)) + COMMIT_METADATA_BYTES;
  return {
    id,
    tags: [],
    layers,
    contentSizeBytes,
    diskUsageBytes: contentSizeBytes + sum(layers.map(({ sizeBytes }) => sizeBytes)),
    createdAtMs: nowMs,
    config,
    behaviourId: readBehaviour(config, parent),
    reusedLayerDigests: [],
    built: {
      ...addLayer(filesOfImage(parent), container.writableLayer, container.packages),
      stopSignal: stopSignalTextOf(parent),
      shell: parent.built?.shell ?? [],
      // There is one manifest, and the image is named after it.
      manifestDigest: id,
      attestationDigest: '',
      commit,
    },
  };
}

/** A container that changed nothing gives a layer without files, as a setting does. */
function createLayer(
  machine: Machine,
  container: Container,
  message: string,
  nowMs: number,
): ImageLayer {
  const { writableLayer, packages, command, entrypoint } = container;
  const installedBytes = packageBytes(packages);
  const isEmpty = Object.keys(writableLayer).length === 0 && installedBytes === 0;
  const fileBytes = containerSizeBytes(container) ?? layerSizeBytes(writableLayer);
  const digest = createId(machine.seed, machine.eventCount, `layer:${container.id}`);
  return {
    digest: isEmpty ? '' : `sha256:${digest}`,
    createdBy: command.slice(entrypoint.length).join(' '),
    sizeBytes: isEmpty ? 0 : fileBytes + installedBytes,
    downloadSizeBytes: isEmpty ? 0 : compressedSizeBytes(writableLayer, installedBytes),
    isMetadataOnly: isEmpty,
    createdAtMs: nowMs,
    comment: message,
  };
}

/** The image starts what the container ran, with its variables, folder, user and ports. */
function configOf(container: Container, parent: Image): ImageConfig {
  const { entrypoint, command } = container;
  const published = container.ports.map((port) => `${String(port.containerPort)}/${port.protocol}`);
  return {
    env: container.env,
    entrypoint,
    cmd: command.slice(entrypoint.length),
    workingDir: container.workingDir,
    user: container.user,
    exposedPorts: [...new Set([...parent.config.exposedPorts, ...published])],
    volumePaths: parent.config.volumePaths,
    labels: container.labels,
    healthcheck: container.healthcheck,
  };
}
