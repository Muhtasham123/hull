import { findCatalogueImageById } from '../../../catalogue/catalogue';
import type { CatalogueImage } from '../../../catalogue/catalogue-image';
import { isSameOrInside, parentDirectory, ROOT_DIRECTORY } from '../../../files/paths';
import { createLine, PlanBuilder } from '../../../plan/plan-builder';
import { lookUpContainer } from '../../../state/selectors';
import type { CommandContext, CommandDefinition, ParsedCommand } from '../../../types/command';
import type { Container } from '../../../types/machine';
import type { CommandPlan } from '../../../types/plan';
import { planUnsupported } from '../errors';
import { noSuchContainer } from './each-container';

/*
 * "docker diff": what the container changed in its writable layer, compared with its
 * image. "A" is added, "C" changed and "D" deleted. A folder that holds a change is
 * itself changed. Docker ignores a folder's own time, because so much changes it: a
 * folder of the image counts only when its mode or owner changed, or when it holds a
 * change, as "docker diff ng" after "docker stop ng" shows. Texts from docs/real-output/11-container-tools.md and
 * 03-build-and-advanced.md.
 *
 * Real Docker prints the lines in no fixed order: "docker diff web" twice in a row gave
 * two orders. The simulator prints them sorted by path, as real-output/README.md says.
 */

export const diffCommand: CommandDefinition = {
  path: ['docker', 'container', 'diff'],
  completes: 'containers',
  aliases: [['docker', 'diff']],
  summary: "Inspect changes to files or directories on a container's filesystem",
  usage: 'docker container diff CONTAINER',
  options: [],
  minArguments: 1,
  maxArguments: 1,
  plan: planDiff,
};

type ChangeKind = 'A' | 'C' | 'D';

/** Whether the image has a path: known yes, known no, or not recorded. */
type ImageKnowledge = 'has' | 'lacks' | 'unknown';

function planDiff(parsed: ParsedCommand, context: CommandContext): CommandPlan {
  const [typed = ''] = parsed.arguments;
  const builder = new PlanBuilder(context.machine);
  const found = lookUpContainer(context.machine, typed);
  if (found.kind === 'ambiguous') {
    return planUnsupported(
      context.machine,
      `a container ID prefix that fits more than one: ${typed}`,
    );
  }
  if (found.kind === 'missing') {
    return builder.fail(noSuchContainer(typed), 1);
  }
  const container = found.value;
  const changes = listChanges(container);
  if (changes === null) {
    return planUnsupported(
      context.machine,
      `docker diff of a file the simulator does not know ${container.imageReference} has`,
    );
  }
  builder.addStep({
    title: 'Compare with the image',
    narration:
      changes.length === 0
        ? `${container.name} has changed nothing: its writable layer is empty.`
        : "Each line is a path in the container's writable layer: A added, C changed, D deleted.",
    events: [
      {
        type: 'trace.api-request',
        method: 'GET',
        path: `/containers/${container.name}/changes`,
      },
    ],
    output: changes.map((change) => createLine(`${change.kind} ${change.path}`)),
    durationMs: 100,
  });
  return builder.succeed();
}

/** The changes in path order, or null when one of them cannot be told apart. */
export function listChanges(container: Container): { kind: ChangeKind; path: string }[] | null {
  const image = findCatalogueImageById(container.imageId);
  const changes = new Map<string, ChangeKind>();
  for (const [path, entry] of Object.entries(container.writableLayer)) {
    if (entry.kind === 'deleted') {
      changes.set(path, 'D');
      continue;
    }
    const knowledge = describeImagePath(image, container, path);
    if (knowledge === 'unknown') {
      return null;
    }
    if (knowledge === 'lacks') {
      changes.set(path, 'A');
    } else if (entry.kind !== 'directory' || hasNewMetadata(image, path, entry)) {
      changes.set(path, 'C');
    }
  }
  for (const path of [...changes.keys()]) {
    for (const folder of foldersAbove(path)) {
      // A folder outside the writable layer holds a change, so it came from the image.
      if (!changes.has(folder)) {
        changes.set(folder, 'C');
      }
    }
  }
  return [...changes.entries()]
    .sort(([first], [second]) => comparePaths(first, second))
    .map(([path, kind]) => ({ kind, path }));
}

/** True when a folder of the image got another mode or owner in the writable layer. */
function hasNewMetadata(
  image: CatalogueImage | null,
  path: string,
  entry: { mode: string; owner: string; group: string },
): boolean {
  const original = image?.files[path];
  if (original?.kind !== 'directory') {
    return false;
  }
  return (
    original.mode !== entry.mode || original.owner !== entry.owner || original.group !== entry.group
  );
}

function describeImagePath(
  image: CatalogueImage | null,
  container: Container,
  path: string,
): ImageKnowledge {
  const files = image?.files ?? {};
  const hasPathOrBelow = Object.keys(files).some((imagePath) => isSameOrInside(imagePath, path));
  if (hasPathOrBelow) {
    return 'has';
  }
  const folder = parentDirectory(path);
  if (image?.listedDirectories.includes(folder) === true) {
    return 'lacks';
  }
  // A path inside a folder the container added cannot be in the image either.
  const folderEntry = container.writableLayer[folder];
  if (folderEntry !== undefined && folderEntry.kind !== 'deleted') {
    return describeImagePath(image, container, folder) === 'lacks' ? 'lacks' : 'unknown';
  }
  return 'unknown';
}

/** The folders that hold a path, from the top, without "/" itself. */
function foldersAbove(path: string): string[] {
  const folders: string[] = [];
  let folder = parentDirectory(path);
  while (folder !== ROOT_DIRECTORY) {
    folders.unshift(folder);
    folder = parentDirectory(folder);
  }
  return folders;
}

/** Folder by folder, so "/a/b" stays right after "/a" and before "/a-c". */
function comparePaths(first: string, second: string): number {
  const firstParts = first.split('/');
  const secondParts = second.split('/');
  const length = Math.min(firstParts.length, secondParts.length);
  for (let index = 0; index < length; index += 1) {
    const firstPart = firstParts[index] ?? '';
    const secondPart = secondParts[index] ?? '';
    if (firstPart !== secondPart) {
      return firstPart < secondPart ? -1 : 1;
    }
  }
  return firstParts.length - secondParts.length;
}
