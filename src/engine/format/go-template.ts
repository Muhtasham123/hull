/*
 * The part of Go's text/template that Docker's --format options need in the lessons:
 * {{.Field}}, {{.Field.Inner}}, {{json .Field}}, {{range .List}}...{{end}} with {{.}}
 * and {{println .}}. Anything else says it is not supported, instead of guessing.
 */

/** Data shaped like JSON: text, numbers, true or false, null, lists and records. */
export type TemplateValue = unknown;

export type TemplateResult = { kind: 'text'; text: string } | { kind: 'unsupported' };

/** What "docker inspect" can also get: Go's error for a field the object does not have. */
export type InspectTemplateResult = TemplateResult | { kind: 'missing-key'; message: string };

/**
 * A value whose Go type matters. Go prints an empty list as [], an empty map as map[]
 * and a missing pointer as <nil>, though JSON shows all three as null. Docker also
 * leaves some empty fields out of its JSON, yet a template can still read them.
 */
export class GoValue {
  constructor(
    /** What JSON shows. Undefined leaves the field out. */
    readonly shown: TemplateValue,
    /** What {{.Field}} prints. */
    readonly printed: string,
    /** What {{json .Field}} prints. */
    readonly asJson: string,
  ) {}

  toJSON(): TemplateValue {
    return this.shown;
  }
}

/** A value the simulator does not know. A template that asks for it is not supported. */
export class UnknownValue {
  toJSON(): never {
    throw new TemplateStop();
  }
}

export const GO_NIL_LIST = new GoValue(null, '[]', 'null');
export const GO_NIL_MAP = new GoValue(null, 'map[]', 'null');
export const GO_NIL_POINTER = new GoValue(null, '<nil>', 'null');
/** Such as the {} after "80/tcp" in ExposedPorts. */
export const GO_EMPTY_STRUCT = new GoValue({}, '{}', '{}');
export const OMITTED_TEXT = new GoValue(undefined, '', '""');
export const OMITTED_LIST = new GoValue(undefined, '[]', 'null');
export const OMITTED_MAP = new GoValue(undefined, 'map[]', 'null');
export const OMITTED_POINTER = new GoValue(undefined, '<nil>', 'null');

/** What a template reads from a map that does not have the name. */
const NO_VALUE = new GoValue(null, '<no value>', 'null');

/**
 * A Go map, which {{.Field}} prints as map[key:value] with the keys sorted, and JSON
 * writes with sorted keys. Any other record is a Go struct, which this does not print.
 */
export class GoMap {
  [key: string]: TemplateValue;
}

export function goMap(entries: Readonly<Record<string, TemplateValue>>): GoMap {
  const map = new GoMap();
  for (const key of Object.keys(entries).sort()) {
    map[key] = entries[key];
  }
  return map;
}

/**
 * A Go struct whose every field is here, in Go's order, so {{.Field}} can print it as
 * Go does: {value value ...}. Any other record is a struct with fields that JSON leaves
 * out, which this does not print.
 */
export class GoStruct {
  [key: string]: TemplateValue;
}

export function goStruct(fields: Readonly<Record<string, TemplateValue>>): GoStruct {
  return Object.assign(new GoStruct(), fields);
}

/** A Go set, such as ExposedPorts: each key maps to an empty struct, {}. */
export function goSet(keys: readonly string[]): GoMap {
  return goMap(Object.fromEntries(keys.map((key) => [key, GO_EMPTY_STRUCT])));
}

type Node =
  | { kind: 'text'; text: string }
  | { kind: 'action'; expression: string; position: number }
  | { kind: 'range'; expression: string; position: number; body: Node[] };

class TemplateStop extends Error {}

/** A key the data does not have, at "position" in the template, as Go reports it. */
class MissingKey extends Error {
  constructor(
    readonly field: string,
    readonly key: string,
    readonly position: number,
  ) {
    super(`map has no entry for key "${key}"`);
  }
}

export function renderTemplate(template: string, data: TemplateValue): TemplateResult {
  const result = renderInspectTemplate(template, data);
  return result.kind === 'missing-key' ? { kind: 'unsupported' } : result;
}

export function renderInspectTemplate(
  template: string,
  data: TemplateValue,
): InspectTemplateResult {
  try {
    const nodes = parseNodes(tokenize(template), { position: 0 }, false);
    return { kind: 'text', text: renderNodes(nodes, data) };
  } catch (error) {
    if (error instanceof TemplateStop) {
      return { kind: 'unsupported' };
    }
    if (error instanceof MissingKey) {
      return { kind: 'missing-key', message: missingKeyMessage(template, error) };
    }
    throw error;
  }
}

/** Go counts the line from 1 and the column in bytes from 0, as Docker prints them. */
function missingKeyMessage(template: string, problem: MissingKey): string {
  const before = template.slice(0, problem.position);
  const line = before.split('\n').length;
  const lastNewline = before.lastIndexOf('\n');
  const column = lastNewline === -1 ? problem.position : problem.position - lastNewline - 1;
  return (
    `template parsing error: template: :${String(line)}:${String(column)}: ` +
    `executing "" at <${problem.field}>: ${problem.message}`
  );
}

/** Docker turns the two characters \t and \n in a format into a tab and a newline. */
export function readEscapes(format: string): string {
  return format.replaceAll('\\t', '\t').replaceAll('\\n', '\n');
}

type Token =
  | { kind: 'text'; text: string }
  /** "position" is where the expression starts in the whole template. */
  | { kind: 'action'; expression: string; position: number };

function tokenize(template: string): Token[] {
  const tokens: Token[] = [];
  let offset = 0;
  while (offset < template.length) {
    const start = template.indexOf('{{', offset);
    if (start === -1) {
      tokens.push({ kind: 'text', text: template.slice(offset) });
      break;
    }
    if (start > offset) {
      tokens.push({ kind: 'text', text: template.slice(offset, start) });
    }
    const end = template.indexOf('}}', start);
    if (end === -1) {
      throw new TemplateStop();
    }
    const inside = template.slice(start + 2, end);
    const leadingSpaces = inside.length - inside.trimStart().length;
    tokens.push({
      kind: 'action',
      expression: inside.trim(),
      position: start + 2 + leadingSpaces,
    });
    offset = end + 2;
  }
  return tokens;
}

function parseNodes(
  tokens: readonly Token[],
  cursor: { position: number },
  isInRange: boolean,
): Node[] {
  const nodes: Node[] = [];
  while (cursor.position < tokens.length) {
    const token = tokens[cursor.position];
    cursor.position += 1;
    if (token === undefined || token.kind === 'text') {
      nodes.push({ kind: 'text', text: token?.text ?? '' });
      continue;
    }
    if (token.expression === 'end') {
      if (!isInRange) {
        throw new TemplateStop();
      }
      return nodes;
    }
    if (token.expression.startsWith('range ')) {
      const body = parseNodes(tokens, cursor, true);
      const expression = token.expression.slice('range '.length).trim();
      nodes.push({
        kind: 'range',
        expression,
        position: token.position + token.expression.indexOf(expression),
        body,
      });
      continue;
    }
    nodes.push({ kind: 'action', expression: token.expression, position: token.position });
  }
  if (isInRange) {
    throw new TemplateStop();
  }
  return nodes;
}

function renderNodes(nodes: readonly Node[], data: TemplateValue): string {
  return nodes
    .map((node) => {
      switch (node.kind) {
        case 'text':
          return node.text;
        case 'action':
          return evaluateAction(node.expression, node.position, data);
        case 'range':
          return renderRange(node, data);
      }
    })
    .join('');
}

function renderRange(node: Extract<Node, { kind: 'range' }>, data: TemplateValue): string {
  const list = readPath(node.expression, node.position, data);
  if (list === null || (list instanceof GoValue && (list.shown ?? null) === null)) {
    return '';
  }
  if (!Array.isArray(list)) {
    throw new TemplateStop();
  }
  return list.map((item: TemplateValue) => renderNodes(node.body, item)).join('');
}

function evaluateAction(expression: string, position: number, data: TemplateValue): string {
  const [functionName, argument, ...extra] = expression.split(/\s+/);
  if (extra.length > 0) {
    throw new TemplateStop();
  }
  if (argument === undefined) {
    return printValue(readPath(functionName ?? '', position, data));
  }
  const argumentPosition = position + expression.indexOf(argument, functionName?.length ?? 0);
  if (functionName === 'json') {
    return toJson(readPath(argument, argumentPosition, data));
  }
  if (functionName === 'println') {
    return `${printValue(readPath(argument, argumentPosition, data))}\n`;
  }
  throw new TemplateStop();
}

/** Go's json escapes < and > so the text is safe in a web page. */
function toJson(value: TemplateValue): string {
  const text = value instanceof GoValue ? value.asJson : (JSON.stringify(value) ?? 'null');
  return text.replaceAll('<', '\\u003c').replaceAll('>', '\\u003e');
}

function readPath(path: string, position: number, data: TemplateValue): TemplateValue {
  if (path === '.') {
    return data;
  }
  if (!path.startsWith('.')) {
    throw new TemplateStop();
  }
  const keys = path.slice(1).split('.');
  let value: TemplateValue = data;
  for (const [index, key] of keys.entries()) {
    if (value === OMITTED_POINTER) {
      // JSON leaves the field before this one out, and Docker then looks in the JSON.
      throw missingKey(path, keys, index - 1, position);
    }
    if (!isRecord(value) || value instanceof GoValue || value instanceof UnknownValue) {
      throw new TemplateStop();
    }
    if (!(key in value) && value instanceof GoMap) {
      return NO_VALUE;
    }
    if (!(key in value)) {
      throw missingKey(path, keys, index, position);
    }
    value = value[key] ?? null;
  }
  return value;
}

/** Go names the place of the second field of the path, whichever is missing. */
function missingKey(path: string, keys: readonly string[], index: number, position: number): Error {
  const [first = ''] = keys;
  const offset = keys.length === 1 ? 0 : first.length + 1;
  return new MissingKey(path, keys[index] ?? '', position + offset);
}

/** How Go prints a value with {{.}}: lists as [a b], maps as map[k:v], nothing as <nil>. */
function printValue(value: TemplateValue): string {
  if (value instanceof GoValue) {
    return value.printed;
  }
  if (value === null) {
    return '<nil>';
  }
  if (Array.isArray(value)) {
    return `[${value.map((item: TemplateValue) => printValue(item)).join(' ')}]`;
  }
  if (value instanceof GoMap) {
    const entries = Object.keys(value)
      .sort()
      .map((key) => `${key}:${printValue(value[key] ?? null)}`);
    return `map[${entries.join(' ')}]`;
  }
  if (value instanceof GoStruct) {
    return `{${Object.values(value).map(printField).join(' ')}}`;
  }
  // Go prints a struct as {value value ...}, with pointers inside as addresses.
  if (isRecord(value)) {
    throw new TemplateStop();
  }
  return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
    ? String(value)
    : '';
}

/** Inside a struct, a struct field would print as an address, which is not simulated. */
function printField(value: TemplateValue): string {
  if (isRecord(value) && !(value instanceof GoMap) && !(value instanceof GoValue)) {
    throw new TemplateStop();
  }
  return printValue(value);
}

function isRecord(value: TemplateValue): value is Readonly<Record<string, TemplateValue>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
