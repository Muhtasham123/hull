import { createAssignment, SourceReader } from './expression-reader';
import type { Expression, Statement } from './program-tree';

/** Reads a small JavaScript file. Throws NotUnderstood for anything outside the known subset. */
export function readJavaScript(source: string): Statement[] {
  return new JavaScriptReader(source).readProgram();
}

const DECLARATIONS = ['const', 'let', 'var'];

class JavaScriptReader extends SourceReader {
  constructor(source: string) {
    super(source, 'javascript');
  }

  readProgram(): Statement[] {
    const statements: Statement[] = [];
    while (this.peek().kind !== 'end') {
      statements.push(...this.readStatement());
    }
    return statements;
  }

  private readStatement(): Statement[] {
    const { line } = this.peek();
    if (this.skip(';')) {
      return [];
    }
    const statement = this.readOneStatement(line);
    this.skip(';');
    return [statement];
  }

  private readOneStatement(line: number): Statement {
    if (DECLARATIONS.some((word) => this.skip(word))) {
      return this.readDeclaration(line);
    }
    if (this.isNext('import') && !this.isNext('(', 1)) {
      return this.readImport(line);
    }
    if (this.skip('if')) {
      return this.readIf(line);
    }
    if (this.skip('return')) {
      const hasValue = !this.isNext(';') && !this.isNext('}');
      return { kind: 'return', value: hasValue ? this.readExpression() : null, line };
    }
    if (this.isNext('function') && this.peek(1).kind === 'name') {
      this.position += 1;
      const name = this.takeName();
      return { kind: 'set', name, value: this.readFunctionRest(), isNew: true, line };
    }
    const expression = this.readExpression();
    return this.skip('=')
      ? createAssignment(expression, this.readExpression(), line)
      : { kind: 'do', expression, line };
  }

  private readDeclaration(line: number): Statement {
    if (this.skip('{')) {
      const names = this.readNames(':');
      this.expect('=');
      return { kind: 'take', names, from: this.readExpression(), line };
    }
    const name = this.takeName();
    this.expect('=');
    return { kind: 'set', name, value: this.readExpression(), isNew: true, line };
  }

  /** "import http from 'node:http'" and "import { createServer } from 'node:http'". */
  private readImport(line: number): Statement {
    this.expect('import');
    const names = this.skip('{') ? this.readNames('as') : null;
    if (names === null && this.skip('*')) {
      this.expect('as');
    }
    const name = names === null ? this.takeName() : '';
    this.expect('from');
    const required: Expression = {
      kind: 'call',
      callee: { kind: 'name', name: 'require' },
      arguments: [this.readExpression()],
      named: {},
    };
    return names === null
      ? { kind: 'set', name, value: required, isNew: true, line }
      : { kind: 'take', names, from: required, line };
  }

  /** "createServer, request: ask }" after the opening bracket. */
  private readNames(beforeNewName: string): { name: string; as: string }[] {
    const names: { name: string; as: string }[] = [];
    while (!this.skip('}')) {
      const name = this.takeName();
      names.push({ name, as: this.skip(beforeNewName) ? this.takeName() : name });
      if (!this.isNext('}')) {
        this.expect(',');
      }
    }
    return names;
  }

  private readIf(line: number): Statement {
    this.expect('(');
    const condition = this.readExpression();
    this.expect(')');
    const yes = this.readBody();
    const no = this.skip('else') ? this.readBody() : [];
    return { kind: 'if', condition, yes, no, line };
  }

  /** "{ ... }", or one statement without brackets. */
  private readBody(): Statement[] {
    return this.isNext('{') ? this.readBlock() : this.readStatement();
  }

  private readBlock(): Statement[] {
    this.expect('{');
    const statements: Statement[] = [];
    while (!this.skip('}')) {
      statements.push(...this.readStatement());
    }
    return statements;
  }

  protected readFunction(): Expression | null {
    if (this.skip('function')) {
      return this.readFunctionRest();
    }
    if (this.peek().kind === 'name' && this.isNext('=>', 1)) {
      const name = this.takeName();
      return this.readArrow([name]);
    }
    return this.isNext('(') && this.isArrowAhead() ? this.readArrow(this.readParameters()) : null;
  }

  /** True when "=>" follows the bracket that closes the one here. */
  private isArrowAhead(): boolean {
    let depth = 0;
    for (let offset = 0; this.peek(offset).kind !== 'end'; offset += 1) {
      depth += this.isNext('(', offset) ? 1 : 0;
      depth -= this.isNext(')', offset) ? 1 : 0;
      if (depth === 0) {
        return this.isNext('=>', offset + 1);
      }
    }
    return false;
  }

  private readParameters(): string[] {
    this.expect('(');
    const parameters: string[] = [];
    while (!this.skip(')')) {
      parameters.push(this.takeName());
      if (!this.isNext(')')) {
        this.expect(',');
      }
    }
    return parameters;
  }

  private readArrow(parameters: string[]): Expression {
    const { line } = this.peek();
    this.expect('=>');
    const body: Statement[] = this.isNext('{')
      ? this.readBlock()
      : [{ kind: 'return', value: this.readExpression(), line }];
    return { kind: 'function', parameters, body };
  }

  private readFunctionRest(): Expression {
    const parameters = this.readParameters();
    return { kind: 'function', parameters, body: this.readBlock() };
  }

  protected readInside(source: string): Expression {
    return new JavaScriptReader(source).readOnlyExpression();
  }
}
