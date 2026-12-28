/*
 * The part of Go's text/template that Docker's --format options need in the lessons:
 * {{.Field}}, {{.Field.Inner}}, {{json .Field}}, {{range .List}}...{{end}} with {{.}}
 * and {{println .}}. Anything else says it is not supported, instead of guessing.
 */

/** Data shaped like JSON: text, numbers, true or false, null, lists and records. */
export type TemplateValue = unknown;

export type TemplateResult = { kind: 'text'; text: string } | { kind: 'unsupported' };

type Node =
  | { kind: 'text'; text: string }
  | { kind: 'action'; expression: string }
  | { kind: 'range'; expression: string; body: Node[] };

class TemplateStop extends Error {}

export function renderTemplate(template: string, data: TemplateValue): TemplateResult {
  try {
    const nodes = parseNodes(tokenize(template), { position: 0 }, false);
    return { kind: 'text', text: renderNodes(nodes, data) };
  } catch (error) {
    if (error instanceof TemplateStop) {
      return { kind: 'unsupported' };
    }
    throw error;
  }
}

/** Docker turns the two characters \t and \n in a format into a tab and a newline. */
export function readEscapes(format: string): string {
  return format.replaceAll('\\t', '\t').replaceAll('\\n', '\n');
}

type Token = { kind: 'text'; text: string } | { kind: 'action'; expression: string };

function tokenize(template: string): Token[] {
  const tokens: Token[] = [];
  let rest = template;
  while (rest.length > 0) {
    const start = rest.indexOf('{{');
    if (start === -1) {
      tokens.push({ kind: 'text', text: rest });
      break;
    }
    if (start > 0) {
      tokens.push({ kind: 'text', text: rest.slice(0, start) });
    }
    const end = rest.indexOf('}}', start);
    if (end === -1) {
      throw new TemplateStop();
    }
    tokens.push({ kind: 'action', expression: rest.slice(start + 2, end).trim() });
    rest = rest.slice(end + 2);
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
      nodes.push({
        kind: 'range',
        expression: token.expression.slice('range '.length).trim(),
        body,
      });
      continue;
    }
    nodes.push({ kind: 'action', expression: token.expression });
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
          return evaluateAction(node.expression, data);
        case 'range':
          return renderRange(node, data);
      }
    })
    .join('');
}

function renderRange(node: Extract<Node, { kind: 'range' }>, data: TemplateValue): string {
  const list = readPath(node.expression, data);
  if (list === null) {
    return '';
  }
  if (!Array.isArray(list)) {
    throw new TemplateStop();
  }
  return list.map((item: TemplateValue) => renderNodes(node.body, item)).join('');
}

function evaluateAction(expression: string, data: TemplateValue): string {
  const [functionName, argument, ...extra] = expression.split(/\s+/);
  if (extra.length > 0) {
    throw new TemplateStop();
  }
  if (argument === undefined) {
    return printValue(readPath(functionName ?? '', data));
  }
  if (functionName === 'json') {
    return JSON.stringify(readPath(argument, data))
      .replaceAll('<', '\\u003c')
      .replaceAll('>', '\\u003e');
  }
  if (functionName === 'println') {
    return `${printValue(readPath(argument, data))}\n`;
  }
  throw new TemplateStop();
}

function readPath(path: string, data: TemplateValue): TemplateValue {
  if (path === '.') {
    return data;
  }
  if (!path.startsWith('.')) {
    throw new TemplateStop();
  }
  let value: TemplateValue = data;
  for (const key of path.slice(1).split('.')) {
    if (!isRecord(value) || !(key in value)) {
      throw new TemplateStop();
    }
    value = value[key] ?? null;
  }
  return value;
}

/** How Go prints a value with {{.}}: lists as [a b], maps as map[k:v], nothing as <nil>. */
function printValue(value: TemplateValue): string {
  if (value === null) {
    return '<nil>';
  }
  if (Array.isArray(value)) {
    return `[${value.map((item: TemplateValue) => printValue(item)).join(' ')}]`;
  }
  if (isRecord(value)) {
    const entries = Object.keys(value)
      .sort()
      .map((key) => `${key}:${printValue(value[key] ?? null)}`);
    return `map[${entries.join(' ')}]`;
  }
  return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
    ? String(value)
    : '';
}

function isRecord(value: TemplateValue): value is Readonly<Record<string, TemplateValue>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
