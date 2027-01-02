import { PlanBuilder } from '../../plan/plan-builder';
import type { CommandContext, ParsedCommand } from '../../types/command';
import type { Machine } from '../../types/machine';
import type { CommandPlan } from '../../types/plan';
import { findContainerObject } from './container/container-data';
import { planUnsupported } from './errors';
import { findImageObject } from './image/image-data';
import { planInspectOf } from './inspect-objects';
import type { FindObject, InspectLookup } from './inspect-objects';

/*
 * "docker inspect": finds each name among containers first, then images. Texts from
 * docs/real-output/07-images.md, 08-containers.md, 10-inspect.md and
 * 06-help-and-flags.md.
 */

/** In the order Docker's message lists them. */
const KNOWN_TYPES = [
  'config',
  'container',
  'image',
  'network',
  'node',
  'plugin',
  'secret',
  'service',
  'task',
  'volume',
];

export function planInspect(parsed: ParsedCommand, context: CommandContext): CommandPlan {
  const type = typeof parsed.options['type'] === 'string' ? parsed.options['type'] : '';
  if (type !== '' && !KNOWN_TYPES.includes(type)) {
    const choices = KNOWN_TYPES.map((known) => `"${known}"`).join(', ');
    return new PlanBuilder(context.machine).fail(
      `unknown type: "${type}": must be one of ${choices}`,
      1,
    );
  }
  const findObject = finderFor(type);
  if (findObject === null) {
    return planUnsupported(context.machine, `docker inspect --type ${type}`);
  }
  return planInspectOf(parsed, context, findObject);
}

export function planContainerInspect(parsed: ParsedCommand, context: CommandContext): CommandPlan {
  return planInspectOf(parsed, context, (machine, text) =>
    findContainerObject(machine, text, 'container'),
  );
}

export function planImageInspect(parsed: ParsedCommand, context: CommandContext): CommandPlan {
  return planInspectOf(parsed, context, (machine, text) => findImageObject(machine, text, 'image'));
}

function finderFor(type: string): FindObject | null {
  switch (type) {
    case '':
      return findAnyObject;
    case 'container':
      return (machine, text) => findContainerObject(machine, text, 'container');
    case 'image':
      return (machine, text) => findImageObject(machine, text, 'image');
    default:
      return null;
  }
}

function findAnyObject(machine: Machine, text: string): InspectLookup {
  const container = findContainerObject(machine, text, 'any');
  if (container.kind !== 'missing') {
    return container;
  }
  const image = findImageObject(machine, text, 'any');
  if (image.kind !== 'missing') {
    return image;
  }
  // Networks and volumes come in later lessons, so their JSON was not built yet.
  if (isNetworkOrVolume(machine, text)) {
    return { kind: 'unsupported', what: `docker inspect of a network or a volume: ${text}` };
  }
  return image;
}

function isNetworkOrVolume(machine: Machine, text: string): boolean {
  const isNetwork = Object.values(machine.networks).some(
    (network) => network.name === text || network.id.startsWith(text),
  );
  return isNetwork || machine.volumes[text] !== undefined;
}
