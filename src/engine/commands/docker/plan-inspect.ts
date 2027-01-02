import { PlanBuilder } from '../../plan/plan-builder';
import type { CommandDefinition } from '../../types/command';
import type { Machine } from '../../types/machine';
import { findContainerObject } from './container/inspect';
import { planUnsupported } from './errors';
import { findImageObject } from './image/inspect';
import { FORMAT_OPTION, planInspect } from './inspect-output';
import type { FindObject, InspectLookup } from './inspect-output';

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

export const inspectCommand: CommandDefinition = {
  path: ['docker', 'inspect'],
  completes: 'containers',
  summary: 'Return low-level information on Docker objects',
  usage: 'docker inspect [OPTIONS] NAME|ID [NAME|ID...]',
  options: [
    FORMAT_OPTION,
    { name: 'type', kind: 'text', description: 'Only inspect objects of the given type' },
  ],
  minArguments: 1,
  maxArguments: null,
  plan: (parsed, context) => {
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
    return planInspect(parsed, context, findObject);
  },
};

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
