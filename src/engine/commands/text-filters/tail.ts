import type { ShellCommand } from '../../types/command';
import { planLineFilter } from './line-filter';

export const tailCommand: ShellCommand = {
  name: 'tail',
  plan: (words, context) =>
    planLineFilter('tail', words, context, (lines, count) =>
      count === 0 ? [] : lines.slice(-count),
    ),
};
