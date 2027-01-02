import type { HiddenNode } from '../visualizer-types';
import type { ObjectDetails } from './describe-object';

/*
 * What the inspector says about the Build scene. The machine has no record of a build, so
 * here the facts come from the picture, whose labels are whole even where they are cut.
 */

const INSTRUCTION_TEXTS: Readonly<Record<string, string>> = {
  FROM: 'The image that this stage starts from. Its layers are the first ones of the new image.',
  RUN: 'Runs a command in a temporary container while the image is built. What it changes becomes a layer.',
  COPY: 'Copies files from the build folder into the image, as a new layer.',
  ADD: 'Copies files into the image, as a new layer. It can also unpack an archive.',
  WORKDIR: 'Makes this folder when it is missing, and works in it from here on.',
  ENV: 'Sets a variable for the steps below and for every container of the image.',
  ARG: 'A variable that exists only while the image is built.',
  EXPOSE: 'Notes which port the program uses. It opens nothing: only -p publishes a port.',
  CMD: 'The command of a container that gets no other one. It runs at docker run, not now.',
  ENTRYPOINT: 'The program of every container of this image. It runs at docker run, not now.',
  USER: 'The user for the steps below and for the container.',
  LABEL: 'A note on the image, for people and tools.',
  HEALTHCHECK: 'How Docker asks a running container whether it still works.',
};
const OTHER_INSTRUCTION = 'A line of the Dockerfile.';

type BuildPart = Pick<HiddenNode, 'id' | 'label' | 'status'> & { detail?: string | null };

/** The details of a line, a stage or a layer of a build. Null for anything else. */
export function describeBuildPart(part: BuildPart): ObjectDetails | null {
  const [kind] = part.id.split(':');
  switch (kind) {
    case 'instruction': {
      const keyword = part.label.split(/\s/)[0]?.toUpperCase() ?? '';
      return {
        kind: 'Instruction',
        name: part.label,
        explanation: INSTRUCTION_TEXTS[keyword] ?? OTHER_INSTRUCTION,
        facts: part.status === null ? [] : [{ name: 'In this build', value: part.status }],
      };
    }
    case 'stage':
      return {
        kind: 'Stage',
        name: part.label,
        explanation:
          'A part of the Dockerfile that starts with FROM. Only the last one becomes the image.',
        facts: [],
      };
    case 'base':
      return {
        kind: 'Layers',
        name: part.label,
        explanation:
          'The layers of the base image. The layers of the lines below go on top of them.',
        facts: [],
      };
    case 'layer':
      return {
        kind: 'Layer',
        name: part.label,
        explanation:
          part.status === 'cached'
            ? 'Made by an earlier build. Nothing it depends on has changed, so Docker uses it again.'
            : 'Made by this build, and kept in the build cache for the next one.',
        facts:
          part.detail === undefined || part.detail === null
            ? []
            : [{ name: 'Size', value: part.detail }],
      };
    default:
      return null;
  }
}
