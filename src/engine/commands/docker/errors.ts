import { PlanBuilder } from '../../plan/plan-builder';
import type { Machine } from '../../types/machine';
import type { CommandPlan } from '../../types/plan';

/*
 * Error texts that many Docker commands share. Each one is copied from
 * docs/real-output/06-help-and-flags.md.
 */

/** Docker exits with this code when it cannot read the options of a command. */
export const FLAG_ERROR_EXIT_CODE = 125;

/**
 * What to try instead, in the shell that is open now. "docker --help" prints Docker's own
 * list, with commands we do not have, so the hint does not promise that all of them work.
 * Phase 4 links the command reference page here.
 */
const HOST_HINT = 'type docker --help to see the commands Docker has.';
const CONTAINER_HINT = 'simple commands such as ls, env and hostname work here.';

/**
 * A flag problem, such as "unknown flag: --nme", followed by the usage line.
 * Exit code 125.
 */
export function planFlagError(
  machine: Machine,
  message: string,
  commandPath: string,
  usage: string,
): CommandPlan {
  const text = [
    message,
    '',
    `Usage:  ${usage}`,
    '',
    `Run '${commandPath} --help' for more information`,
  ].join('\n');
  return new PlanBuilder(machine).fail(text, FLAG_ERROR_EXIT_CODE);
}

export interface ArgumentRule {
  minArguments: number;
  maxArguments: number | null;
}

/**
 * The error for a wrong number of arguments, such as
 * "docker: 'docker stop' requires at least 1 argument", or null when the count is fine.
 */
export function describeArgumentCountError(
  rule: ArgumentRule,
  argumentCount: number,
  commandPath: string,
  usage: string,
): string | null {
  const { minArguments, maxArguments } = rule;
  const isTooFew = argumentCount < minArguments;
  const isTooMany = maxArguments !== null && argumentCount > maxArguments;
  if (!isTooFew && !isTooMany) {
    return null;
  }
  // Docker says "See" only after "requires at least", and "Run" after every other rule.
  const verb = maxArguments === null ? 'See' : 'Run';
  return [
    `docker: '${commandPath}' ${describeRule(rule)}`,
    '',
    `Usage:  ${usage}`,
    '',
    `${verb} '${commandPath} --help' for more information`,
  ].join('\n');
}

function describeRule({ minArguments, maxArguments }: ArgumentRule): string {
  if (maxArguments === 0) {
    return 'accepts no arguments';
  }
  if (maxArguments === null) {
    return `requires at least ${countArguments(minArguments)}`;
  }
  if (minArguments === maxArguments) {
    return `requires ${countArguments(minArguments)}`;
  }
  if (minArguments === 0) {
    return `requires at most ${countArguments(maxArguments)}`;
  }
  return `requires at least ${minArguments} and at most ${countArguments(maxArguments)}`;
}

function countArguments(count: number): string {
  return count === 1 ? '1 argument' : `${count} arguments`;
}

/**
 * "docker: unknown command: docker foo". Inside a group such as "docker container",
 * Docker also prints the group's usage line.
 */
export function planUnknownCommand(
  machine: Machine,
  typedPath: string,
  groupPath: string,
): CommandPlan {
  const lines = [`docker: unknown command: ${typedPath}`, ''];
  if (groupPath !== 'docker') {
    lines.push(`Usage:  ${groupPath}`, '');
  }
  lines.push(`Run '${groupPath} --help' for more information`);
  return new PlanBuilder(machine).fail(lines.join('\n'), 1);
}

const UNSUPPORTED_START = 'This simulator does not support `';
const UNSUPPORTED_END = '` yet.';

/**
 * Our own message for a real Docker command or option that the simulator does not
 * have yet. It never pretends the command worked.
 */
export function planUnsupported(machine: Machine, what: string): CommandPlan {
  // There is no "docker" inside a container.
  const isInContainer = machine.sessions.at(-1)?.kind === 'container';
  return new PlanBuilder(machine).fail(
    `${UNSUPPORTED_START}${what}${UNSUPPORTED_END}`,
    1,
    isInContainer ? CONTAINER_HINT : HOST_HINT,
  );
}

/**
 * What a plan of planUnsupported could not do, or null for any other plan. A container must
 * not run such a program and end: the whole command says that it is not supported.
 */
export function unsupportedPartOf(plan: CommandPlan): string | null {
  const [line] = plan.steps.at(-1)?.output ?? [];
  if (line?.text.startsWith(UNSUPPORTED_START) !== true || !line.text.endsWith(UNSUPPORTED_END)) {
    return null;
  }
  return line.text.slice(UNSUPPORTED_START.length, -UNSUPPORTED_END.length);
}
