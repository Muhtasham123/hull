import type { ShellCommand } from '../../types/command';
import { planUnsupported } from '../docker/errors';
import { readShortFlags } from '../short-flags';
import { planCopyOrMove } from './copy-or-move';

export const cpCommand: ShellCommand = {
  name: 'cp',
  plan: (words, context) => {
    const { flags, operands, unknownOption } = readShortFlags(words, 'rR');
    if (unknownOption !== null) {
      return planUnsupported(context.machine, `cp ${unknownOption}`);
    }
    const takesDirectories = flags.has('r') || flags.has('R');
    return planCopyOrMove({ name: 'cp', takesDirectories }, operands, context);
  },
};
