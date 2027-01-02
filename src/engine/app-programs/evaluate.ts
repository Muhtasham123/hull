import { NotUnderstood } from './program-tree';
import type { Expression, Operator, Statement } from './program-tree';

/*
 * Runs the tree of a small program. There are no loops in the tree and functions may call each
 * other only so deep, so a program always ends. What the program can use, such as "console",
 * comes from node-runtime.ts and python-runtime.ts.
 */

export type Value =
  string | number | boolean | null | undefined | ListValue | RecordValue | FunctionValue;

export interface ListValue {
  kind: 'list';
  items: readonly Value[];
}

export interface RecordValue {
  kind: 'record';
  members: Map<string, Value>;
}

export interface FunctionValue {
  kind: 'function';
  call: (values: readonly Value[], named: Readonly<Record<string, Value>>) => Value;
}

export function createRecord(members: Readonly<Record<string, Value>>): RecordValue {
  return { kind: 'record', members: new Map(Object.entries(members)) };
}

export function createFunction(call: FunctionValue['call']): FunctionValue {
  return { kind: 'function', call };
}

export function isRecord(value: Value): value is RecordValue {
  return typeof value === 'object' && value?.kind === 'record';
}

export function isFunction(value: Value): value is FunctionValue {
  return typeof value === 'object' && value?.kind === 'function';
}

/** A program that ends itself, with "process.exit(3)" or "sys.exit(3)". */
export class ProgramExit extends Error {
  constructor(readonly exitCode: number) {
    super('The program ended itself.');
  }
}

const DEEPEST_CALL = 20;

/** The variables of the program or of one call of a function. */
interface Scope {
  values: Map<string, Value>;
  outer: Scope | null;
  depth: number;
}

/** How one language differs from the other. */
export interface LanguageRules {
  /** How a value looks inside a text: "true" or "True". */
  toText: (value: Value) => string;
  /** In JavaScript, "a" + 1 is "a1". In Python it is an error. */
  joinsNumbersToTexts: boolean;
  /** Python makes a variable where it is first set. JavaScript needs "const" or "let". */
  setsInnermost: boolean;
}

export function runProgram(
  statements: readonly Statement[],
  globals: Readonly<Record<string, Value>>,
  rules: LanguageRules,
): void {
  const scope = { values: new Map(Object.entries(globals)), outer: null, depth: 0 };
  new Evaluator(rules).run(statements, scope);
}

type Returned = { value: Value } | null;

class Evaluator {
  private line: number | null = null;

  constructor(private readonly rules: LanguageRules) {}

  /** Gives what "return" said, or null when the statements ran to their end. */
  run(statements: readonly Statement[], scope: Scope): Returned {
    for (const statement of statements) {
      this.line = statement.line;
      const returned = this.runOne(statement, scope);
      if (returned !== null) {
        return returned;
      }
    }
    return null;
  }

  private giveUp(): never {
    throw new NotUnderstood(this.line);
  }

  private runOne(statement: Statement, scope: Scope): Returned {
    switch (statement.kind) {
      case 'set':
        this.setVariable(statement, this.evaluate(statement.value, scope), scope);
        return null;
      case 'set-member': {
        const object = this.evaluate(statement.object, scope);
        if (!isRecord(object) || this.changesSharedValue(statement.object, scope)) {
          this.giveUp();
        }
        object.members.set(statement.name, this.evaluate(statement.value, scope));
        return null;
      }
      case 'take': {
        const from = this.evaluate(statement.from, scope);
        for (const { name, as } of statement.names) {
          scope.values.set(as, this.readMember(from, name));
        }
        return null;
      }
      case 'do':
        this.evaluate(statement.expression, scope);
        return null;
      case 'if':
        return this.run(
          isTrue(this.evaluate(statement.condition, scope)) ? statement.yes : statement.no,
          scope,
        );
      case 'return':
        return {
          value: statement.value === null ? undefined : this.evaluate(statement.value, scope),
        };
    }
  }

  private setVariable(
    { name, isNew }: Extract<Statement, { kind: 'set' }>,
    value: Value,
    scope: Scope,
  ): void {
    if (isNew || this.rules.setsInnermost || scope.values.has(name)) {
      scope.values.set(name, value);
      return;
    }
    // A server would have to remember the change until the next request, which is not simulated.
    this.giveUp();
  }

  /** A function that changes a value of the whole program, such as "state.visits". */
  private changesSharedValue(object: Expression, scope: Scope): boolean {
    let root = object;
    while (root.kind === 'member' || root.kind === 'item') {
      root = root.object;
    }
    if (root.kind !== 'name' || scope.depth === 0) {
      return false;
    }
    let current: Scope | null = scope;
    while (current !== null && !current.values.has(root.name)) {
      current = current.outer;
    }
    return current?.depth === 0;
  }

  evaluate(expression: Expression, scope: Scope): Value {
    switch (expression.kind) {
      case 'constant':
        return expression.value;
      case 'name':
        return this.readVariable(expression.name, scope);
      case 'member':
        return this.readMember(this.evaluate(expression.object, scope), expression.name);
      case 'call':
        return this.call(expression, scope);
      case 'operation':
        return this.operate(expression.operator, expression, scope);
      case 'not':
        return !isTrue(this.evaluate(expression.value, scope));
      case 'choice':
        return this.evaluate(
          isTrue(this.evaluate(expression.condition, scope)) ? expression.yes : expression.no,
          scope,
        );
      default:
        return this.build(expression, scope);
    }
  }

  /** Expressions that are put together from several parts. */
  private build(
    expression: Extract<Expression, { kind: 'item' | 'text' | 'function' | 'record' | 'list' }>,
    scope: Scope,
  ): Value {
    switch (expression.kind) {
      case 'item': {
        const key = this.evaluate(expression.key, scope);
        return typeof key === 'string'
          ? this.readMember(this.evaluate(expression.object, scope), key)
          : this.giveUp();
      }
      case 'text':
        return expression.parts.map((part) => this.toText(this.evaluate(part, scope))).join('');
      case 'function':
        return this.createFunction(expression, scope);
      case 'record': {
        const members = expression.entries.map(([name, value]): [string, Value] => [
          name,
          this.evaluate(value, scope),
        ]);
        return { kind: 'record', members: new Map(members) };
      }
      case 'list':
        return { kind: 'list', items: expression.items.map((item) => this.evaluate(item, scope)) };
    }
  }

  private toText(value: Value): string {
    return typeof value === 'object' && value !== null ? this.giveUp() : this.rules.toText(value);
  }

  private readVariable(name: string, scope: Scope): Value {
    let current: Scope | null = scope;
    while (current !== null) {
      if (current.values.has(name)) {
        return current.values.get(name);
      }
      current = current.outer;
    }
    return this.giveUp();
  }

  private readMember(object: Value, name: string): Value {
    if (typeof object === 'string') {
      return readTextMember(object, name) ?? this.giveUp();
    }
    if (!isRecord(object)) {
      return this.giveUp();
    }
    // A program that asks for something unknown would get a real value, so this must not guess.
    return object.members.has(name) || object.members.has(MAY_LACK_MEMBERS)
      ? object.members.get(name)
      : this.giveUp();
  }

  private call(expression: Extract<Expression, { kind: 'call' }>, scope: Scope): Value {
    const callee = this.evaluate(expression.callee, scope);
    if (!isFunction(callee) || scope.depth > DEEPEST_CALL) {
      return this.giveUp();
    }
    const { line } = this;
    const values = expression.arguments.map((argument) => this.evaluate(argument, scope));
    const named = Object.fromEntries(
      Object.entries(expression.named).map(([name, value]) => [name, this.evaluate(value, scope)]),
    );
    const result = this.callAt(line, () => callee.call(values, named));
    this.line = line;
    return result;
  }

  /** What Node.js or Python brings along does not know the line it is called from. */
  private callAt(line: number | null, call: () => Value): Value {
    try {
      return call();
    } catch (error) {
      throw error instanceof NotUnderstood && error.line === null ? new NotUnderstood(line) : error;
    }
  }

  private createFunction(
    { parameters, body }: Extract<Expression, { kind: 'function' }>,
    scope: Scope,
  ): FunctionValue {
    return createFunction((values) => {
      const inner = new Map(parameters.map((name, index) => [name, values[index]]));
      return this.run(body, { values: inner, outer: scope, depth: scope.depth + 1 })?.value;
    });
  }

  private operate(
    operator: Operator,
    sides: { left: Expression; right: Expression },
    scope: Scope,
  ): Value {
    const left = this.evaluate(sides.left, scope);
    switch (operator) {
      case 'or':
        return isTrue(left) ? left : this.evaluate(sides.right, scope);
      case 'and':
        return isTrue(left) ? this.evaluate(sides.right, scope) : left;
      case '??':
        return left ?? this.evaluate(sides.right, scope);
      case '===':
        return left === this.evaluate(sides.right, scope);
      case '!==':
        return left !== this.evaluate(sides.right, scope);
      case '+':
        return this.add(left, this.evaluate(sides.right, scope));
      default:
        return this.calculate(operator, left, this.evaluate(sides.right, scope));
    }
  }

  private add(left: Value, right: Value): Value {
    if (typeof left === 'number' && typeof right === 'number') {
      return left + right;
    }
    const areTexts = typeof left === 'string' && typeof right === 'string';
    const isJoined = typeof left === 'string' || typeof right === 'string';
    return areTexts || (isJoined && this.rules.joinsNumbersToTexts)
      ? this.toText(left) + this.toText(right)
      : this.giveUp();
  }

  private calculate(
    operator: '-' | '*' | '<' | '>' | '<=' | '>=',
    left: Value,
    right: Value,
  ): Value {
    if (typeof left !== 'number' || typeof right !== 'number') {
      return this.giveUp();
    }
    switch (operator) {
      case '-':
        return left - right;
      case '*':
        return left * right;
      case '<':
        return left < right;
      case '>':
        return left > right;
      case '<=':
        return left <= right;
      case '>=':
        return left >= right;
    }
  }
}

/** With this member, a record gives nothing for a name it lacks, as "process.env" does. */
export const MAY_LACK_MEMBERS = '__may_lack_members__';

/** Empty texts, 0, false and nothing count as false in both languages. */
export function isTrue(value: Value): boolean {
  return Boolean(value);
}

/** The few things both languages can do with a text. */
function readTextMember(text: string, name: string): FunctionValue | number | null {
  const changes: Readonly<Record<string, (values: readonly Value[]) => Value>> = {
    toUpperCase: () => text.toUpperCase(),
    upper: () => text.toUpperCase(),
    toLowerCase: () => text.toLowerCase(),
    lower: () => text.toLowerCase(),
    trim: () => text.trim(),
    strip: () => text.trim(),
    // The bytes of a text are the text itself here.
    encode: () => text,
    startsWith: ([start]) => typeof start === 'string' && text.startsWith(start),
    startswith: ([start]) => typeof start === 'string' && text.startsWith(start),
    includes: ([part]) => typeof part === 'string' && text.includes(part),
  };
  const change = Object.hasOwn(changes, name) ? changes[name] : undefined;
  return change === undefined ? null : createFunction((values) => change(values));
}
