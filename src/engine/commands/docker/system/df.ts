import { containerSizeBytes, measureImages, totalImageBytes } from '../../../behaviours/disk-usage';
import type { ImageSpace } from '../../../behaviours/disk-usage';
import { formatAge } from '../../../format/age';
import { shortenId } from '../../../format/id';
import { formatDecimalSize, TOTAL_SIZE_DIGITS } from '../../../format/size';
import { formatTable } from '../../../format/table';
import { createLine, PlanBuilder } from '../../../plan/plan-builder';
import { listContainers } from '../../../state/selectors';
import type { CommandContext, CommandDefinition, ParsedCommand } from '../../../types/command';
import type { Container, Image, Machine } from '../../../types/machine';
import type { CommandPlan } from '../../../types/plan';
import { commandCell, imageCell, statusText } from '../container/container-format';
import { planUnsupported } from '../errors';
import { repositoryOf, tagOf } from '../image/image-rows';

/*
 * "docker system df": the disk space images, containers, volumes and build cache take.
 * Layout and numbers from docs/real-output/12-disk-usage.md, 01, 07 and 08; the rules
 * for the sizes are in behaviours/disk-usage.ts. Volumes and build cache are made in
 * later phases, so a machine with them is not measured yet.
 */

export const systemDfCommand: CommandDefinition = {
  path: ['docker', 'system', 'df'],
  summary: 'Show docker disk usage',
  usage: 'docker system df [OPTIONS]',
  options: [
    {
      name: 'verbose',
      shortName: 'v',
      kind: 'flag',
      description: 'Show detailed information on space usage',
    },
  ],
  minArguments: 0,
  maxArguments: 0,
  plan: planSystemDf,
};

interface Usage {
  images: Map<string, ImageSpace>;
  containerSizes: Map<string, number>;
}

function planSystemDf(parsed: ParsedCommand, context: CommandContext): CommandPlan {
  const { machine } = context;
  const usage = measure(machine);
  if (usage.kind === 'unsupported') {
    return planUnsupported(machine, `docker system df ${usage.what}`);
  }
  const lines =
    parsed.options['verbose'] === true
      ? verboseLines(machine, usage.usage, context.nowMs)
      : summaryLines(machine, usage.usage);
  if (lines === null) {
    return planUnsupported(
      machine,
      'docker system df -v with an image that has no name or several',
    );
  }
  const builder = new PlanBuilder(machine);
  builder.addStep({
    title: 'Measure the disk',
    narration:
      'Docker adds up what images and containers take. A layer two images share is counted once, and RECLAIMABLE is what removing the unused ones would free.',
    events: [{ type: 'trace.api-request', method: 'GET', path: '/system/df' }],
    output: lines.map((line) => createLine(line)),
  });
  return builder.succeed();
}

type Measured = { kind: 'measured'; usage: Usage } | { kind: 'unsupported'; what: string };

function measure(machine: Machine): Measured {
  if (Object.keys(machine.volumes).length > 0 || Object.keys(machine.buildCache).length > 0) {
    return { kind: 'unsupported', what: 'with volumes or build cache' };
  }
  const images = measureImages(machine);
  if (images === null) {
    return { kind: 'unsupported', what: 'with an image that was not pulled from the catalogue' };
  }
  const containerSizes = new Map<string, number>();
  for (const container of Object.values(machine.containers)) {
    const image = machine.images[container.imageId];
    // Such an image gives each container a volume, which the simulator does not make yet.
    if (image === undefined || image.config.volumePaths.length > 0) {
      return { kind: 'unsupported', what: `with ${container.name}, which has a volume` };
    }
    if (container.status === 'paused') {
      return { kind: 'unsupported', what: `with the paused container ${container.name}` };
    }
    const size = containerSizeBytes(container);
    if (size === null) {
      return { kind: 'unsupported', what: `with ${container.name}, whose files it cannot measure` };
    }
    containerSizes.set(container.id, size);
  }
  return { kind: 'measured', usage: { images, containerSizes } };
}

function summaryLines(machine: Machine, usage: Usage): string[] {
  const images = Object.values(machine.images);
  const usedImageIds = new Set(
    Object.values(machine.containers).map((container) => container.imageId),
  );
  const unusedImageBytes = images
    .filter((image) => !usedImageIds.has(image.id))
    .reduce((total, image) => {
      const space = usage.images.get(image.id);
      return total + (space === undefined ? 0 : space.sizeBytes - space.sharedBytes);
    }, 0);
  const containers = Object.values(machine.containers);
  const containerBytes = sumOf(
    containers.map((container) => usage.containerSizes.get(container.id) ?? 0),
  );
  const stoppedBytes = sumOf(
    containers
      .filter((container) => container.status !== 'running')
      .map((container) => usage.containerSizes.get(container.id) ?? 0),
  );
  const imageBytes = totalImageBytes(machine);
  return formatTable(
    ['TYPE', 'TOTAL', 'ACTIVE', 'SIZE', 'RECLAIMABLE'],
    [
      [
        'Images',
        String(images.length),
        String(images.filter((image) => usedImageIds.has(image.id)).length),
        formatTotal(imageBytes),
        formatReclaimable(unusedImageBytes, imageBytes),
      ],
      [
        'Containers',
        String(containers.length),
        String(containers.filter((container) => container.status === 'running').length),
        formatTotal(containerBytes),
        formatReclaimable(stoppedBytes, containerBytes),
      ],
      ['Local Volumes', '0', '0', '0B', '0B'],
      ['Build Cache', '0', '0', '0B', '0B'],
    ],
  );
}

function sumOf(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

function formatTotal(bytes: number): string {
  return formatDecimalSize(bytes, TOTAL_SIZE_DIGITS);
}

/** "110.1MB (89%)": the share is cut to a whole number. Nothing at all prints only "0B". */
function formatReclaimable(bytes: number, totalBytes: number): string {
  if (totalBytes === 0) {
    return formatTotal(bytes);
  }
  return `${formatTotal(bytes)} (${String(Math.floor((bytes * 100) / totalBytes))}%)`;
}

/** The four lists of "-v"; null for an image without one name, which was not recorded. */
function verboseLines(machine: Machine, usage: Usage, nowMs: number): string[] | null {
  const imageRows = imageTable(machine, usage, nowMs);
  if (imageRows === null) {
    return null;
  }
  return [
    'Images space usage:',
    '',
    ...imageRows,
    '',
    'Containers space usage:',
    '',
    ...containerTable(machine, usage, nowMs),
    '',
    'Local Volumes space usage:',
    '',
    'VOLUME NAME   LINKS     SIZE',
    '',
    'Build cache usage: 0B',
    '',
    'CACHE ID   CACHE TYPE   SIZE      CREATED   LAST USED   USAGE     SHARED',
  ];
}

/** Newest image first. */
function imageTable(machine: Machine, usage: Usage, nowMs: number): string[] | null {
  const images = Object.values(machine.images).sort(
    (first, second) => second.createdAtMs - first.createdAtMs,
  );
  const rows: string[][] = [];
  for (const image of images) {
    const [tag] = image.tags;
    const space = usage.images.get(image.id);
    if (image.tags.length !== 1 || tag === undefined || space === undefined) {
      return null;
    }
    rows.push([
      repositoryOf(tag),
      tagOf(tag),
      shortenId(image.id),
      formatAge(image.createdAtMs, nowMs),
      formatDecimalSize(space.sizeBytes),
      formatTotal(space.sharedBytes),
      formatTotal(space.sizeBytes - space.sharedBytes),
      String(countContainers(machine, image)),
    ]);
  }
  return formatTable(
    [
      'REPOSITORY',
      'TAG',
      'IMAGE ID',
      'CREATED',
      'SIZE',
      'SHARED SIZE',
      'UNIQUE SIZE',
      'CONTAINERS',
    ],
    rows,
  );
}

function countContainers(machine: Machine, image: Image): number {
  return Object.values(machine.containers).filter((container) => container.imageId === image.id)
    .length;
}

/** Newest container first, as "docker ps -a" lists them. */
function containerTable(machine: Machine, usage: Usage, nowMs: number): string[] {
  const rows = listContainers(machine).map((container: Container) => [
    shortenId(container.id),
    imageCell(container, machine, true),
    commandCell(container, true),
    '0',
    formatDecimalSize(usage.containerSizes.get(container.id) ?? 0),
    formatAge(container.createdAtMs, nowMs),
    statusText(container, nowMs),
    container.name,
  ]);
  return formatTable(
    ['CONTAINER ID', 'IMAGE', 'COMMAND', 'LOCAL VOLUMES', 'SIZE', 'CREATED', 'STATUS', 'NAMES'],
    rows,
  );
}
