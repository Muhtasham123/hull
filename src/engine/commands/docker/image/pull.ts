import { createLine, PlanBuilder } from '../../../plan/plan-builder';
import type { CommandDefinition } from '../../../types/command';
import { planUnsupported } from '../errors';
import { fullName, readImageReference } from '../image-reference';
import { planImageNotSimulated } from './missing-image';
import { addPullSteps } from './pull-steps';

/*
 * "docker pull". Texts from docs/real-output/07-images.md.
 */

export const pullCommand: CommandDefinition = {
  path: ['docker', 'image', 'pull'],
  completes: 'catalogue',
  aliases: [['docker', 'pull']],
  summary: 'Download an image from a registry',
  usage: 'docker image pull [OPTIONS] NAME[:TAG|@DIGEST]',
  options: [],
  minArguments: 1,
  maxArguments: 1,
  plan: (parsed, context) => {
    const typed = parsed.arguments[0] ?? '';
    const builder = new PlanBuilder(context.machine);
    const reading = readImageReference(typed);
    if (reading.kind === 'invalid') {
      return builder.fail(reading.message, 1);
    }
    if (reading.kind !== 'name') {
      return planUnsupported(context.machine, `${context.commandPath} ${typed}`);
    }
    const { reference } = reading;
    if (!reference.hasTag) {
      builder.addStep({
        title: 'Choose the tag',
        narration: 'No tag was given, so Docker uses "latest".',
        output: [createLine('Using default tag: latest')],
      });
    }
    const result = addPullSteps(builder, reference, 'stdout');
    switch (result.kind) {
      case 'unsupported':
        return planUnsupported(context.machine, result.what);
      case 'not-simulated':
        return planImageNotSimulated(context.machine, reference);
      case 'failed':
        return builder.fail(`Error response from daemon: ${result.daemonMessage}`, 1);
      case 'pulled':
        builder.addStep({ title: 'Done', output: [createLine(fullName(reference))] });
        return builder.succeed();
    }
  },
};
