import { needEngineData } from '../../../data/engine-data';
import type { CommandDefinition } from '../../../types/command';

/*
 * "docker build". The build itself is in src/engine/build, which a page loads only when a
 * build is typed. Texts from docs/real-output/23-builds.md and 24-dockerfile-errors.md.
 */

export const buildCommand: CommandDefinition = {
  path: ['docker', 'buildx', 'build'],
  aliases: [
    ['docker', 'build'],
    ['docker', 'image', 'build'],
    ['docker', 'builder', 'build'],
  ],
  printsMainPath: true,
  completes: 'directories',
  summary: 'Build an image from a Dockerfile',
  usage: 'docker buildx build [OPTIONS] PATH | URL | -',
  options: [
    { name: 'tag', shortName: 't', kind: 'list', description: 'Name the image' },
    {
      name: 'file',
      shortName: 'f',
      kind: 'text',
      description: 'Name of the Dockerfile',
      completes: 'files',
    },
    { name: 'build-arg', kind: 'list', description: 'Set a value for an ARG' },
    { name: 'target', kind: 'text', description: 'Build only up to this stage' },
    { name: 'no-cache', kind: 'flag', description: 'Run every step again' },
    {
      name: 'progress',
      kind: 'text',
      description: 'How the steps are shown, such as "plain"',
    },
    { name: 'load', kind: 'flag', description: 'Store the image on this computer, as always' },
    { name: 'quiet', shortName: 'q', kind: 'flag', description: 'Print only the image ID' },
  ],
  minArguments: 1,
  maxArguments: 1,
  plan: (parsed, context) => needEngineData('build').plan(parsed, context),
};
