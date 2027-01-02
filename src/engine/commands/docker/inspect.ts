import { needEngineData } from '../../data/engine-data';
import type { CommandDefinition, OptionDefinition } from '../../types/command';

/**
 * "docker inspect" and its forms for one kind of object. The plans are in plan-inspect.ts,
 * loaded when one of them is typed.
 */

const FORMAT_OPTION: OptionDefinition = {
  name: 'format',
  shortName: 'f',
  kind: 'text',
  description: 'Format output using a custom template',
};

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
  plan: (parsed, context) => needEngineData('inspect').planInspect(parsed, context),
};

export const containerInspectCommand: CommandDefinition = {
  path: ['docker', 'container', 'inspect'],
  completes: 'containers',
  summary: 'Display detailed information on one or more containers',
  usage: 'docker container inspect [OPTIONS] CONTAINER [CONTAINER...]',
  options: [FORMAT_OPTION],
  minArguments: 1,
  maxArguments: null,
  plan: (parsed, context) => needEngineData('inspect').planContainerInspect(parsed, context),
};

export const imageInspectCommand: CommandDefinition = {
  path: ['docker', 'image', 'inspect'],
  completes: 'images',
  summary: 'Display detailed information on one or more images',
  usage: 'docker image inspect [OPTIONS] IMAGE [IMAGE...]',
  options: [FORMAT_OPTION],
  minArguments: 1,
  maxArguments: null,
  plan: (parsed, context) => needEngineData('inspect').planImageInspect(parsed, context),
};
