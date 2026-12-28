import { PlanBuilder } from '../../../plan/plan-builder';
import { lookUpImage } from '../../../state/selectors';
import type { CommandContext, CommandDefinition, ParsedCommand } from '../../../types/command';
import type { CommandPlan } from '../../../types/plan';
import { planUnsupported } from '../errors';
import { readImageReference, shortName } from '../image-reference';

/*
 * "docker tag" and "docker image tag". Texts from docs/real-output/07-images.md.
 * A tag is only a name: the new name points to the same image, and nothing is copied.
 */

export const tagCommand: CommandDefinition = {
  path: ['docker', 'image', 'tag'],
  completes: 'images',
  aliases: [['docker', 'tag']],
  summary: 'Create a tag TARGET_IMAGE that refers to SOURCE_IMAGE',
  usage: 'docker image tag SOURCE_IMAGE[:TAG] TARGET_IMAGE[:TAG]',
  options: [],
  minArguments: 2,
  maxArguments: 2,
  plan: planTag,
};

function planTag(parsed: ParsedCommand, context: CommandContext): CommandPlan {
  const [source = '', target = ''] = parsed.arguments;
  const builder = new PlanBuilder(context.machine);
  // The client checks both names before it asks the daemon anything.
  for (const name of [source, target]) {
    const reading = readImageReference(name);
    if (reading.kind === 'invalid') {
      return builder.fail(
        `error parsing reference: "${name}" is not a valid repository/tag: ${reading.message}`,
        1,
      );
    }
  }
  const sourceReading = readImageReference(source);
  const targetReading = readImageReference(target);
  if (targetReading.kind !== 'name' || sourceReading.kind === 'digest') {
    return planUnsupported(context.machine, `${context.commandPath} ${source} ${target}`);
  }
  const found = lookUpImage(context.machine, source);
  if (found.kind === 'ambiguous') {
    return planUnsupported(
      context.machine,
      `an image ID prefix that fits more than one: ${source}`,
    );
  }
  if (found.kind === 'missing') {
    if (sourceReading.kind !== 'name') {
      return planUnsupported(context.machine, `${context.commandPath} ${source} ${target}`);
    }
    return builder.fail(
      `Error response from daemon: No such image: ${shortName(sourceReading.reference)}`,
      1,
    );
  }
  const tag = shortName(targetReading.reference);
  builder.addStep({
    title: 'Add the tag',
    narration: `"${tag}" now points to the same image as "${source}". No files are copied: one image, two names.`,
    events: [
      { type: 'trace.api-request', method: 'POST', path: `/images/${source}/tag` },
      { type: 'image.tagged', imageId: found.value.id, tag },
    ],
  });
  return builder.succeed();
}
