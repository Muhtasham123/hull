import { planUnsupported } from '../commands/docker/errors';
import { hostChangesContext } from '../commands/docker/host-files';
import { readImageReference, shortName } from '../commands/docker/image-reference';
import { FileChanges } from '../commands/host/file-changes';
import { parentDirectory } from '../files/paths';
import { createLine, PlanBuilder } from '../plan/plan-builder';
import { lookUpImage } from '../state/selectors';
import type { CommandContext, ParsedCommand } from '../types/command';
import type { MachineEvent } from '../types/events';
import type { Image, Machine } from '../types/machine';
import type { CommandPlan } from '../types/plan';

/*
 * "docker save" and "docker load": images in one file, to carry them to another computer
 * without a registry. Recorded in docs/real-output/26-built-images.md. The file holds the
 * images themselves, so loading it brings back exactly what was saved.
 */

const SAVE_MS = 800;
const LOAD_MS = 800;
/** A tar archive has blocks of this size, and a header of one block in front of each file. */
const TAR_BLOCK_BYTES = 512;
/** What the archive of one image needs besides its layers, worked out from the recordings. */
const TAR_EXTRA_BYTES = { pulled: 21_504, built: 12_800 };

export function planSave(parsed: ParsedCommand, context: CommandContext): CommandPlan {
  const { machine } = context;
  const builder = new PlanBuilder(machine);
  const typedPath = parsed.options['output'];
  if (typeof typedPath !== 'string') {
    return context.isTerminal
      ? builder.fail('cowardly refusing to save to a terminal. Use the -o flag or redirect', 1)
      : planUnsupported(machine, `${context.commandPath} into a pipe or with ">"; use -o`);
  }
  const changes = new FileChanges(hostChangesContext(context));
  const path = changes.resolve(typedPath);
  const problem = findPathProblem(changes, typedPath, path);
  if (problem !== null) {
    return builder.fail(`failed to save image: ${problem}`, 1);
  }
  if (!changes.canChange(path)) {
    return planUnsupported(machine, `${context.commandPath} -o ${typedPath}`);
  }
  const collected = collectImages(machine, parsed.arguments);
  if (collected.kind === 'missing') {
    return builder.fail(`Error response from daemon: No such image: ${collected.name}`, 1);
  }
  if (collected.kind === 'unsupported') {
    return planUnsupported(machine, `${context.commandPath} ${collected.what}`);
  }
  const { images } = collected;
  const { user, nowMs } = hostChangesContext(context);
  changes.write(path, {
    kind: 'file',
    mode: '-rw-------',
    owner: user,
    group: user,
    content: null,
    sizeBytes: archiveBytes(images),
    savedImages: images,
    modifiedAtMs: nowMs,
  });
  const names = parsed.arguments.map((name) => `names=${name}`).join('&');
  builder.addStep({
    title: `Save to ${typedPath}`,
    narration:
      'All layers and settings go into one file. You can copy it to another computer and load it there, without a registry.',
    events: [
      { type: 'trace.api-request', method: 'GET', path: `/images/get?${names}` },
      ...changes.events,
    ],
    durationMs: SAVE_MS,
  });
  return builder.succeed();
}

function findPathProblem(changes: FileChanges, typedPath: string, path: string): string | null {
  if (changes.find(path)?.kind === 'directory') {
    return 'cannot write to a directory';
  }
  if (changes.find(parentDirectory(path)) !== null) {
    return null;
  }
  const folder = typedPath.slice(0, typedPath.lastIndexOf('/'));
  return `invalid output path: stat ${folder}: no such file or directory`;
}

type Collected =
  | { kind: 'collected'; images: Image[] }
  | { kind: 'missing'; name: string }
  | { kind: 'unsupported'; what: string };

/** The images, each with only the names that were typed. An ID gives an image without one. */
function collectImages(machine: Machine, names: readonly string[]): Collected {
  const images = new Map<string, Image>();
  for (const typed of names) {
    const found = lookUpImage(machine, typed);
    const reading = readImageReference(typed);
    if (found.kind === 'missing' && reading.kind === 'name') {
      return { kind: 'missing', name: shortName(reading.reference) };
    }
    if (found.kind !== 'found') {
      return { kind: 'unsupported', what: typed };
    }
    const image = found.value;
    const name = reading.kind === 'name' ? shortName(reading.reference) : '';
    const tags = images.get(image.id)?.tags ?? [];
    const isNew = image.tags.includes(name) && !tags.includes(name);
    images.set(image.id, { ...image, tags: isNew ? [...tags, name] : tags });
  }
  return { kind: 'collected', images: [...images.values()] };
}

/** Layers that two images share are in the archive once. */
function archiveBytes(images: readonly Image[]): number {
  const layers = new Map(
    images.flatMap((image) =>
      image.layers.map(({ digest, downloadSizeBytes }) => [digest, downloadSizeBytes] as const),
    ),
  );
  const extras = images.map((image) => {
    const own = image.layers.reduce((total, layer) => total + layer.downloadSizeBytes, 0);
    const notes = image.built === null ? TAR_EXTRA_BYTES.pulled : TAR_EXTRA_BYTES.built;
    return image.contentSizeBytes - own + notes;
  });
  const total = [...layers.values(), ...extras].reduce((sum, bytes) => sum + bytes, 0);
  return Math.ceil(total / TAR_BLOCK_BYTES) * TAR_BLOCK_BYTES;
}

export function planLoad(parsed: ParsedCommand, context: CommandContext): CommandPlan {
  const { machine } = context;
  const builder = new PlanBuilder(machine);
  const typedPath = parsed.options['input'];
  if (typeof typedPath !== 'string') {
    return context.stdin === null
      ? builder.fail('requested load from stdin, but stdin is empty', 1)
      : planUnsupported(machine, `${context.commandPath} from a pipe; use -i`);
  }
  const changes = new FileChanges(hostChangesContext(context));
  const file = changes.find(changes.resolve(typedPath));
  if (file === null) {
    return builder.fail(`open ${typedPath}: no such file or directory`, 1);
  }
  if (file.kind !== 'file') {
    return planUnsupported(machine, `${context.commandPath} -i ${typedPath}`);
  }
  if (file.savedImages === undefined) {
    // A file that is shorter than one block of an archive. Longer ones were not recorded.
    return file.sizeBytes < TAR_BLOCK_BYTES
      ? builder.fail('unexpected EOF', 1)
      : planUnsupported(machine, `${context.commandPath} of a file that docker save did not write`);
  }
  builder.addStep({
    title: `Load ${typedPath}`,
    narration:
      'The daemon unpacks the layers it does not have yet, and the images get the names they were saved with.',
    events: [
      { type: 'trace.api-request', method: 'POST', path: '/images/load' },
      ...file.savedImages.flatMap((image) => loadEvents(machine, image)),
    ],
    output: file.savedImages.flatMap(describeLoaded).map((line) => createLine(line)),
    durationMs: LOAD_MS,
  });
  return builder.succeed();
}

function loadEvents(machine: Machine, image: Image): MachineEvent[] {
  const { id, tags } = image;
  const loaded: Image = { ...image, tags: [], loadedAs: tags[0] ?? '' };
  return [
    ...(machine.images[id] === undefined ? [{ type: 'image.added' as const, image: loaded }] : []),
    ...tags.map((tag) => ({ type: 'image.tagged' as const, imageId: id, tag })),
  ];
}

function describeLoaded({ id, tags }: Image): string[] {
  return tags.length === 0 ? [`Loaded image ID: ${id}`] : tags.map((tag) => `Loaded image: ${tag}`);
}
