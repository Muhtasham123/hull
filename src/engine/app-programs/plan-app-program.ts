import type { ProgramContext, ProgramPlan } from '../commands/in-container/programs';
import { planGo } from './go';
import { planNode } from './node-program';
import { planNpm } from './npm';
import { planPip } from './pip';
import { planChmod, planChown } from './ownership-programs';
import { planPython } from './python-program';
import { planAccount } from './user-programs';

const PROGRAMS: Readonly<
  Record<string, (words: readonly string[], context: ProgramContext) => ProgramPlan>
> = {
  addgroup: (words, context) => planAccount('addgroup', words, context),
  adduser: (words, context) => planAccount('adduser', words, context),
  chmod: planChmod,
  chown: planChown,
  go: planGo,
  groupadd: (words, context) => planAccount('groupadd', words, context),
  node: planNode,
  nodejs: planNode,
  npm: planNpm,
  pip: planPip,
  pip3: planPip,
  python: planPython,
  python3: planPython,
  useradd: (words, context) => planAccount('useradd', words, context),
};

/** Runs one of the programs that mostly builds need, so that only their pages load them. */
export function planAppProgram(
  name: string,
  words: readonly string[],
  context: ProgramContext,
): ProgramPlan {
  return (
    PROGRAMS[name]?.(words, context) ?? { kind: 'unsupported', what: `${name} inside a container` }
  );
}
