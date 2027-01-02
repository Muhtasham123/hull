/*
 * What the simulator understands of a small program in JavaScript or Python. Both languages
 * are read into the same tree, and evaluate.ts runs it. Nothing of the student's program is
 * ever given to the browser to run.
 */

export type Operator =
  '+' | '-' | '*' | '===' | '!==' | '<' | '>' | '<=' | '>=' | 'or' | 'and' | '??';

export type Expression =
  /** "undefined" is for JavaScript, "null" also for None of Python. */
  | { kind: 'constant'; value: string | number | boolean | null | undefined }
  | { kind: 'name'; name: string }
  | { kind: 'member'; object: Expression; name: string }
  | { kind: 'item'; object: Expression; key: Expression }
  | {
      kind: 'call';
      callee: Expression;
      arguments: Expression[];
      /** "flush=True" of Python. */
      named: Record<string, Expression>;
    }
  /** A text with values in it: a template of JavaScript or an f-string of Python. */
  | { kind: 'text'; parts: Expression[] }
  | { kind: 'operation'; operator: Operator; left: Expression; right: Expression }
  | { kind: 'not'; value: Expression }
  | { kind: 'choice'; condition: Expression; yes: Expression; no: Expression }
  | { kind: 'function'; parameters: string[]; body: Statement[] }
  | { kind: 'record'; entries: [string, Expression][] }
  | { kind: 'list'; items: Expression[] };

export type Statement = { line: number } & (
  | { kind: 'set'; name: string; value: Expression; isNew: boolean }
  | { kind: 'set-member'; object: Expression; name: string; value: Expression }
  /** "const { createServer } = require('http')" and "from os import environ". */
  | { kind: 'take'; names: { name: string; as: string }[]; from: Expression }
  | { kind: 'do'; expression: Expression }
  | { kind: 'if'; condition: Expression; yes: Statement[]; no: Statement[] }
  | { kind: 'return'; value: Expression | null }
);

/** The simulator does not understand a part of the program. It is caught where a program starts. */
export class NotUnderstood extends Error {
  constructor(readonly line: number | null) {
    super('The simulator does not understand this program.');
  }
}
