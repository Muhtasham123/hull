import type { ProgramContext, ProgramPlan } from '../commands/in-container/programs';
import { planGo } from './go';
import { planNode } from './node-program';
import { planNpm } from './npm';
import { planPip } from './pip';
import { planPython } from './python-program';

const PROGRAMS: Readonly<
  Record<string, (words: readonly string[], context: ProgramContext) => ProgramPlan>
> = {
  go: planGo,
  node: planNode,
  nodejs: planNode,
  npm: planNpm,
  pip: planPip,
  pip3: planPip,
  python: planPython,
  python3: planPython,
};

/** Runs one of the programs of the language images. */
export function planAppProgram(
  name: string,
  words: readonly string[],
  context: ProgramContext,
): ProgramPlan {
  return (
    PROGRAMS[name]?.(words, context) ?? { kind: 'unsupported', what: `${name} inside a container` }
  );
}
