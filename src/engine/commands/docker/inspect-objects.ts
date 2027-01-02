import { renderInspectTemplate } from '../../format/go-template';
import type { TemplateValue } from '../../format/go-template';
import { createLine, PlanBuilder } from '../../plan/plan-builder';
import type { CommandContext, OptionDefinition, ParsedCommand } from '../../types/command';
import type { Machine } from '../../types/machine';
import type { CommandPlan, OutputLine } from '../../types/plan';
import { planUnsupported } from './errors';

/*
 * What every "inspect" command shares: it looks up each name, prints what it found as
 * JSON or through a --format template, then prints an error for each name it did not
 * find. Shapes from docs/real-output/07-images.md, 08-containers.md and 10-inspect.md.
 */

/** "apiPath" is the daemon's address for the object, which the machine view shows. */
export type InspectLookup =
  | {
      kind: 'found';
      data: TemplateValue;
      apiPath: string;
      /** Why the whole object cannot be shown, though a template can read parts of it. */
      partlyUnknown?: string;
    }
  | { kind: 'missing'; message: string; apiPath: string }
  | { kind: 'unsupported'; what: string };

export type FindObject = (machine: Machine, text: string) => InspectLookup;

export const FORMAT_OPTION: OptionDefinition = {
  name: 'format',
  shortName: 'f',
  kind: 'text',
  description: 'Format output using a custom template',
};

/** The four spaces Go's json.MarshalIndent uses. */
const JSON_INDENT = 4;

export function planInspect(
  parsed: ParsedCommand,
  context: CommandContext,
  findObject: FindObject,
): CommandPlan {
  const format = typeof parsed.options['format'] === 'string' ? parsed.options['format'] : '';
  const showsAll = format === '' || format === 'json';
  const found: TemplateValue[] = [];
  const errors: string[] = [];
  const apiPaths: string[] = [];
  for (const text of parsed.arguments) {
    const lookup = findObject(context.machine, text);
    if (lookup.kind === 'unsupported') {
      return planUnsupported(context.machine, lookup.what);
    }
    if (showsAll && lookup.kind === 'found' && lookup.partlyUnknown !== undefined) {
      return planUnsupported(context.machine, lookup.partlyUnknown);
    }
    apiPaths.push(lookup.apiPath);
    if (lookup.kind === 'found') {
      found.push(lookup.data);
    } else {
      errors.push(lookup.message);
    }
  }
  const printed = printObjects(found, format);
  if (printed.kind === 'unsupported') {
    return planUnsupported(context.machine, `${context.commandPath} --format ${format}`);
  }
  if (printed.kind === 'template-error') {
    errors.unshift(printed.message);
  }
  return finish(context.machine, apiPaths, printed.lines, errors);
}

type Printed =
  | { kind: 'lines'; lines: string[] }
  | { kind: 'template-error'; lines: string[]; message: string }
  | { kind: 'unsupported' };

function printObjects(found: readonly TemplateValue[], format: string): Printed {
  if (format === '') {
    return { kind: 'lines', lines: JSON.stringify(found, null, JSON_INDENT).split('\n') };
  }
  if (format === 'json') {
    return { kind: 'lines', lines: [JSON.stringify(found)] };
  }
  // With nothing found, Docker still ends the empty output with a newline.
  if (found.length === 0) {
    return { kind: 'lines', lines: [''] };
  }
  return renderEach(found, format);
}

function renderEach(found: readonly TemplateValue[], format: string): Printed {
  const lines: string[] = [];
  for (const data of found) {
    const result = renderInspectTemplate(format, data);
    if (result.kind === 'unsupported') {
      return { kind: 'unsupported' };
    }
    if (result.kind === 'missing-key') {
      // Only a failure on the only object was recorded: an empty line, then the error.
      return found.length === 1
        ? { kind: 'template-error', lines: [''], message: result.message }
        : { kind: 'unsupported' };
    }
    lines.push(...result.text.split('\n'));
  }
  return { kind: 'lines', lines };
}

function finish(
  machine: Machine,
  apiPaths: readonly string[],
  lines: readonly string[],
  errors: readonly string[],
): CommandPlan {
  const builder = new PlanBuilder(machine);
  const output: OutputLine[] = lines.map((text) => createLine(text));
  builder.addStep({
    title: 'Ask the daemon',
    narration:
      'The daemon answers with everything it knows about each object, as JSON. ' +
      'The command prints it as it is, or picks fields with a template.',
    events: apiPaths.map((path) => ({ type: 'trace.api-request', method: 'GET', path })),
    output,
    durationMs: 200,
  });
  if (errors.length === 0) {
    return builder.succeed();
  }
  return builder.fail(errors.join('\n'), 1);
}
