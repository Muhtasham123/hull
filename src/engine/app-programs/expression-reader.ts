import { NotUnderstood } from './program-tree';
import type { Expression, Operator, Statement } from './program-tree';
import { readTokens } from './source-tokens';
import type { Language, SourceToken } from './source-tokens';

/*
 * Reads expressions, which look almost the same in JavaScript and Python. The two languages
 * read their statements in files of their own.
 */

/** From the weakest to the strongest: "a or b and c" is "a or (b and c)". */
const OPERATOR_LEVELS: readonly ReadonlyMap<string, Operator>[] = [
  new Map([
    ['||', 'or'],
    ['or', 'or'],
    ['??', '??'],
  ]),
  new Map([
    ['&&', 'and'],
    ['and', 'and'],
  ]),
  new Map([
    ['===', '==='],
    ['==', '==='],
    ['!==', '!=='],
    ['!=', '!=='],
    ['<', '<'],
    ['>', '>'],
    ['<=', '<='],
    ['>=', '>='],
  ]),
  new Map([
    ['+', '+'],
    ['-', '-'],
  ]),
  new Map([['*', '*']]),
];

const CONSTANTS: Readonly<Record<Language, ReadonlyMap<string, boolean | null | undefined>>> = {
  javascript: new Map([
    ['true', true],
    ['false', false],
    ['null', null],
    ['undefined', undefined],
  ]),
  python: new Map([
    ['True', true],
    ['False', false],
    ['None', null],
  ]),
};

export abstract class SourceReader {
  protected readonly tokens: readonly SourceToken[];
  protected position = 0;

  constructor(
    source: string,
    private readonly language: Language,
  ) {
    this.tokens = readTokens(source, language);
  }

  /** The functions of JavaScript: "(a) => ...", "a => ..." and "function (a) { ... }". */
  protected abstract readFunction(): Expression | null;

  protected peek(offset = 0): SourceToken {
    const token = this.tokens[this.position + offset] ?? this.tokens.at(-1);
    if (token === undefined) {
      throw new NotUnderstood(null);
    }
    return token;
  }

  protected isNext(text: string, offset = 0): boolean {
    const token = this.peek(offset);
    return token.text === text && (token.kind === 'mark' || token.kind === 'name');
  }

  /** Goes over the next token when it is this one. */
  protected skip(text: string): boolean {
    const isThere = this.isNext(text);
    this.position += isThere ? 1 : 0;
    return isThere;
  }

  protected expect(text: string): void {
    if (!this.skip(text)) {
      this.giveUp();
    }
  }

  protected takeName(): string {
    const token = this.peek();
    if (token.kind !== 'name') {
      this.giveUp();
    }
    this.position += 1;
    return token.text;
  }

  protected giveUp(): never {
    throw new NotUnderstood(this.peek().line);
  }

  readExpression(): Expression {
    const expression = this.readFunction() ?? this.readOperation(0);
    if (this.language === 'javascript' && this.skip('?')) {
      const yes = this.readExpression();
      this.expect(':');
      return { kind: 'choice', condition: expression, yes, no: this.readExpression() };
    }
    if (this.language === 'python' && this.peek().indent === null && this.skip('if')) {
      const condition = this.readOperation(0);
      this.expect('else');
      return { kind: 'choice', condition, yes: expression, no: this.readExpression() };
    }
    return expression;
  }

  private readOperation(level: number): Expression {
    const operators = OPERATOR_LEVELS[level];
    if (operators === undefined) {
      return this.readSingle();
    }
    let left = this.readOperation(level + 1);
    for (;;) {
      const token = this.peek();
      const operator = token.kind === 'text' ? undefined : operators.get(token.text);
      if (operator === undefined) {
        return left;
      }
      this.position += 1;
      left = { kind: 'operation', operator, left, right: this.readOperation(level + 1) };
    }
  }

  private readSingle(): Expression {
    if (this.skip('!') || this.skip('not')) {
      return { kind: 'not', value: this.readSingle() };
    }
    let expression = this.readStart();
    for (;;) {
      if (this.skip('.')) {
        expression = { kind: 'member', object: expression, name: this.takeName() };
      } else if (this.peek().indent === null && this.skip('(')) {
        expression = this.readCall(expression);
      } else if (this.peek().indent === null && this.skip('[')) {
        const key = this.readExpression();
        this.expect(']');
        expression = { kind: 'item', object: expression, key };
      } else {
        return expression;
      }
    }
  }

  private readStart(): Expression {
    const token = this.peek();
    if (this.skip('(')) {
      return this.readBrackets();
    }
    if (this.skip('[')) {
      return { kind: 'list', items: this.readList(']') };
    }
    if (this.skip('{')) {
      return this.readRecord();
    }
    this.position += 1;
    switch (token.kind) {
      case 'number':
        return { kind: 'constant', value: Number(token.text) };
      case 'text':
        return this.readText(token);
      case 'name': {
        const constants = CONSTANTS[this.language];
        return constants.has(token.text)
          ? { kind: 'constant', value: constants.get(token.text) }
          : { kind: 'name', name: token.text };
      }
      default:
        this.position -= 1;
        return this.giveUp();
    }
  }

  /** "(a + b)", and in Python also the pair ("", 8000). */
  private readBrackets(): Expression {
    const items = this.readList(')');
    const [only] = items;
    return items.length === 1 && only !== undefined ? only : { kind: 'list', items };
  }

  protected readList(end: string): Expression[] {
    const items: Expression[] = [];
    while (!this.skip(end)) {
      items.push(this.readExpression());
      if (!this.isNext(end)) {
        this.expect(',');
      }
    }
    return items;
  }

  private readCall(callee: Expression): Expression {
    const call = { kind: 'call' as const, callee, arguments: [] as Expression[] };
    const named: Record<string, Expression> = {};
    while (!this.skip(')')) {
      if (this.language === 'python' && this.peek().kind === 'name' && this.isNext('=', 1)) {
        const name = this.takeName();
        this.expect('=');
        named[name] = this.readExpression();
      } else {
        call.arguments.push(this.readExpression());
      }
      if (!this.isNext(')')) {
        this.expect(',');
      }
    }
    return { ...call, named };
  }

  private readRecord(): Expression {
    const entries: [string, Expression][] = [];
    while (!this.skip('}')) {
      const key = this.peek();
      if (key.kind !== 'name' && key.kind !== 'text') {
        this.giveUp();
      }
      this.position += 1;
      // "{ port }" is short for "{ port: port }".
      const value = this.skip(':')
        ? this.readExpression()
        : { kind: 'name' as const, name: key.text };
      entries.push([key.text, value]);
      if (!this.isNext('}')) {
        this.expect(',');
      }
    }
    return { kind: 'record', entries };
  }

  private readText(token: SourceToken): Expression {
    if (token.parts === null) {
      return { kind: 'constant', value: token.text };
    }
    return {
      kind: 'text',
      parts: token.parts.map((part) =>
        part.kind === 'plain'
          ? { kind: 'constant', value: part.text }
          : this.readInside(part.source),
      ),
    };
  }

  /** The value inside a text is a small source of its own. */
  protected abstract readInside(source: string): Expression;

  /** One expression and nothing after it. */
  readOnlyExpression(): Expression {
    const expression = this.readExpression();
    if (this.peek().kind !== 'end') {
      this.giveUp();
    }
    return expression;
  }
}

/** "a = value", "a.b = value" or only "value", after the left side was read. */
export function createAssignment(target: Expression, value: Expression, line: number): Statement {
  if (target.kind === 'name') {
    return { kind: 'set', name: target.name, value, isNew: false, line };
  }
  if (target.kind === 'member') {
    return { kind: 'set-member', object: target.object, name: target.name, value, line };
  }
  throw new NotUnderstood(line);
}
