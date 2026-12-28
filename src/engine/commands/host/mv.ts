import type { ShellCommand } from '../../types/command';
import { planUnsupported } from '../docker/errors';
import { readShortFlags } from '../short-flags';
import { planCopyOrMove } from './copy-or-move';

export const mvCommand: ShellCommand = {
  name: 'mv',
  plan: (words, context) => {
    const { operands, unknownOption } = readShortFlags(words, '');
    if (unknownOption !== null) {
      return planUnsupported(context.machine, `mv ${unknownOption}`);
    }
    return planCopyOrMove({ name: 'mv', takesDirectories: true }, operands, context);
  },
};
