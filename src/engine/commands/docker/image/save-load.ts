import { needEngineData } from '../../../data/engine-data';
import type { CommandDefinition } from '../../../types/command';

/*
 * "docker save" and "docker load". The plans are in src/engine/build/image-archive.ts, loaded
 * when one of them is typed.
 */

export const saveCommand: CommandDefinition = {
  path: ['docker', 'image', 'save'],
  aliases: [['docker', 'save']],
  completes: 'images',
  summary: 'Save one or more images to a tar archive (streamed to STDOUT by default)',
  usage: 'docker image save [OPTIONS] IMAGE [IMAGE...]',
  options: [
    {
      name: 'output',
      shortName: 'o',
      kind: 'text',
      description: 'Write to a file, instead of STDOUT',
      completes: 'files',
    },
  ],
  minArguments: 1,
  maxArguments: null,
  plan: (parsed, context) => needEngineData('build').save(parsed, context),
};

export const loadCommand: CommandDefinition = {
  path: ['docker', 'image', 'load'],
  aliases: [['docker', 'load']],
  summary: 'Load an image from a tar archive or STDIN',
  usage: 'docker image load [OPTIONS]',
  options: [
    {
      name: 'input',
      shortName: 'i',
      kind: 'text',
      description: 'Read from tar archive file, instead of STDIN',
      completes: 'files',
    },
    { name: 'quiet', shortName: 'q', kind: 'flag', description: 'Suppress the load output' },
  ],
  minArguments: 0,
  maxArguments: 0,
  plan: (parsed, context) => needEngineData('build').load(parsed, context),
};
