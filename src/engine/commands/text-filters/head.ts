import type { ShellCommand } from '../../types/command';
import { planLineFilter } from './line-filter';

export const headCommand: ShellCommand = {
  name: 'head',
  plan: (words, context) =>
    planLineFilter('head', words, context, (lines, count) => lines.slice(0, count)),
};
