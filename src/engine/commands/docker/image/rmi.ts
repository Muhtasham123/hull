import { shortenId } from '../../../format/id';
import { createLine, PlanBuilder } from '../../../plan/plan-builder';
import { containersOfImage, isContainerUp } from '../../../state/selectors';
import type { CommandContext, CommandDefinition, ParsedCommand } from '../../../types/command';
import type { Image } from '../../../types/machine';
import type { CommandPlan } from '../../../types/plan';
import { planUnsupported } from '../errors';
import { readImageReference, shortName } from '../image-reference';

/*
 * "docker rmi" and "docker image rm". Texts from docs/real-output/07-images.md and
 * 01-images-containers-volumes-networks.md, and for built images from 26-built-images.md. Each name is handled in turn: a failure
 * prints its message and the next name is still tried.
 */

export const rmiCommand: CommandDefinition = {
  path: ['docker', 'image', 'rm'],
  completes: 'images',
  aliases: [
    ['docker', 'image', 'remove'],
    ['docker', 'rmi'],
  ],
  summary: 'Remove one or more images',
  usage: 'docker image rm [OPTIONS] IMAGE [IMAGE...]',
  options: [
    { name: 'force', shortName: 'f', kind: 'flag', description: 'Force removal of the image' },
  ],
  minArguments: 1,
  maxArguments: null,
  plan: planRmi,
};

type Removal =
  { kind: 'done' } | { kind: 'failed'; message: string } | { kind: 'unsupported'; what: string };

function planRmi(parsed: ParsedCommand, context: CommandContext): CommandPlan {
  const isForced = parsed.options['force'] === true;
  const builder = new PlanBuilder(context.machine);
  builder.addStep({
    title: 'Ask the daemon',
    narration: 'The docker command asks the Docker daemon to remove the image.',
    events: [{ type: 'trace.api-request', method: 'DELETE', path: '/images' }],
  });
  let hasFailed = false;
  for (const typed of parsed.arguments) {
    const removal = removeOne(builder, typed, isForced);
    if (removal.kind === 'unsupported') {
      return planUnsupported(context.machine, removal.what);
    }
    if (removal.kind === 'failed') {
      hasFailed = true;
      builder.addStep({
        title: 'Error',
        output: [createLine(`Error response from daemon: ${removal.message}`, 'error', 'stderr')],
      });
    }
  }
  return hasFailed ? { ...builder.succeed(), exitCode: 1 } : builder.succeed();
}

function removeOne(builder: PlanBuilder, typed: string, isForced: boolean): Removal {
  const reading = readImageReference(typed);
  const images = Object.values(builder.machine.images);
  if (reading.kind === 'name') {
    const tag = shortName(reading.reference);
    const tagged = images.find((image) => image.tags.includes(tag));
    if (tagged !== undefined) {
      return removeByTag(builder, tagged, tag, isForced);
    }
  }
  const prefix = typed.replace(/^sha256:/, '');
  const byId = /^[0-9a-f]+$/.test(prefix)
    ? images.filter((image) => image.id.replace(/^sha256:/, '').startsWith(prefix))
    : [];
  const [first, ...others] = byId;
  if (first !== undefined && others.length === 0) {
    return removeById(builder, first, isForced);
  }
  if (first !== undefined || reading.kind !== 'name') {
    return { kind: 'unsupported', what: `docker rmi ${typed}` };
  }
  return { kind: 'failed', message: `No such image: ${shortName(reading.reference)}` };
}

/** Removing a name only untags, unless it was the last name and no container needs the image. */
function removeByTag(builder: PlanBuilder, image: Image, tag: string, isForced: boolean): Removal {
  if (image.tags.length > 1) {
    addUntagStep(builder, image, [tag]);
    return { kind: 'done' };
  }
  const [user] = containersOfImage(builder.machine, image.id).sort(
    (first, second) => first.createdAtMs - second.createdAtMs,
  );
  if (user !== undefined) {
    if (isForced) {
      // The container keeps the image, which has no name from now on.
      addUntagStep(builder, image, [tag]);
      return { kind: 'done' };
    }
    return {
      kind: 'failed',
      message: `conflict: unable to delete ${tag} (must be forced) - container ${shortenId(user.id)} is using its referenced image ${shortenId(image.id)}`,
    };
  }
  addUntagStep(builder, image, [tag]);
  addDeleteStep(builder, image);
  return { kind: 'done' };
}

/** Removing an image by its ID takes every name it has, but only with -f if it has several. */
function removeById(builder: PlanBuilder, image: Image, isForced: boolean): Removal {
  const shortId = shortenId(image.id);
  const users = containersOfImage(builder.machine, image.id);
  const running = users.find(isContainerUp);
  if (running !== undefined) {
    return {
      kind: 'failed',
      message: `conflict: unable to delete ${shortId} (cannot be forced) - image is being used by running container ${shortenId(running.id)}`,
    };
  }
  // Docker says this also when all names are tags of one repository.
  if (image.tags.length > 1 && !isForced) {
    return {
      kind: 'failed',
      message: `conflict: unable to delete ${shortId} (must be forced) - image is referenced in multiple repositories`,
    };
  }
  const [stopped] = users;
  if (stopped !== undefined) {
    return isForced
      ? // Docker leaves the container without an image, which the simulator cannot show.
        { kind: 'unsupported', what: `docker rmi -f of an image that a stopped container needs` }
      : {
          kind: 'failed',
          message: `conflict: unable to delete ${shortId} (must be forced) - image is being used by stopped container ${shortenId(stopped.id)}`,
        };
  }
  if (image.tags.length > 0) {
    addUntagStep(builder, image, [...image.tags].sort());
  }
  addDeleteStep(builder, image);
  return { kind: 'done' };
}

function addUntagStep(builder: PlanBuilder, image: Image, tags: readonly string[]): void {
  builder.addStep({
    title: 'Remove the name',
    narration:
      image.tags.length > tags.length
        ? 'Only the name goes. The image keeps its other names, so its layers stay.'
        : 'The name is removed from the image.',
    events: tags.map((tag) => ({ type: 'image.untagged' as const, imageId: image.id, tag })),
    output: tags.map((tag) => createLine(`Untagged: ${tag}`)),
  });
}

function addDeleteStep(builder: PlanBuilder, image: Image): void {
  builder.addStep({
    title: 'Delete the image',
    narration:
      'No name and no container point to the image any more, so its layers are deleted from the disk.',
    events: [{ type: 'image.removed', imageId: image.id }],
    output: [createLine(`Deleted: ${image.id}`)],
  });
}
