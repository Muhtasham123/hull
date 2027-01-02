import { createAssignment, SourceReader } from './expression-reader';
import type { Expression, Statement } from './program-tree';

/** Reads a small Python file. Throws NotUnderstood for anything outside the known subset. */
export function readPython(source: string): Statement[] {
  return new PythonReader(source).readProgram();
}

class PythonReader extends SourceReader {
  constructor(source: string) {
    super(source, 'python');
  }

  readProgram(): Statement[] {
    const statements = this.readBlockAt(0);
    if (this.peek().kind !== 'end') {
      this.giveUp();
    }
    return statements;
  }

  /** The statements that start at this distance from the left. */
  private readBlockAt(indent: number): Statement[] {
    const statements: Statement[] = [];
    while (this.peek().kind !== 'end' && this.peek().indent === indent) {
      statements.push(...this.readStatement(indent));
      if (this.peek().indent === null) {
        this.giveUp();
      }
    }
    return statements;
  }

  private readStatement(indent: number): Statement[] {
    const { line, kind } = this.peek();
    if (this.skip('pass')) {
      return [];
    }
    if (kind === 'text') {
      // A text on its own line explains the code: a docstring.
      this.position += 1;
      return [];
    }
    if (this.skip('import')) {
      return this.readImports(line);
    }
    return [this.readOneStatement(line, indent)];
  }

  private readOneStatement(line: number, indent: number): Statement {
    if (this.skip('from')) {
      return this.readFromImport(line);
    }
    if (this.skip('if')) {
      return this.readIf(line, indent);
    }
    if (this.skip('def')) {
      const name = this.takeName();
      return { kind: 'set', name, value: this.readDefinition(indent), isNew: true, line };
    }
    if (this.skip('class')) {
      return this.readClass(line, indent);
    }
    if (this.skip('return')) {
      const hasValue = this.peek().indent === null;
      return { kind: 'return', value: hasValue ? this.readExpression() : null, line };
    }
    const expression = this.readExpression();
    return this.skip('=')
      ? createAssignment(expression, this.readExpression(), line)
      : { kind: 'do', expression, line };
  }

  /** "import os, sys" and "import http.server", which makes the name "http". */
  private readImports(line: number): Statement[] {
    const statements: Statement[] = [];
    do {
      const path = this.readModulePath();
      const [firstName = ''] = path.split('.');
      const isRenamed = this.skip('as');
      const name = isRenamed ? this.takeName() : firstName;
      const value = importCall(isRenamed ? path : firstName);
      // The whole path is asked for too, so that a module that is missing is noticed.
      statements.push({ kind: 'do', expression: importCall(path), line });
      statements.push({ kind: 'set', name, value, isNew: true, line });
    } while (this.skip(','));
    return statements;
  }

  private readFromImport(line: number): Statement {
    const from = importCall(this.readModulePath());
    this.expect('import');
    const hasBrackets = this.skip('(');
    const names: { name: string; as: string }[] = [];
    do {
      const name = this.takeName();
      names.push({ name, as: this.skip('as') ? this.takeName() : name });
    } while (this.skip(',') && !this.isNext(')'));
    if (hasBrackets) {
      this.expect(')');
    }
    return { kind: 'take', names, from, line };
  }

  private readModulePath(): string {
    const names = [this.takeName()];
    while (this.skip('.')) {
      names.push(this.takeName());
    }
    return names.join('.');
  }

  private readIf(line: number, indent: number): Statement {
    const condition = this.readExpression();
    const yes = this.readBody(indent);
    return { kind: 'if', condition, yes, no: this.readElse(indent), line };
  }

  private readElse(indent: number): Statement[] {
    if (this.peek().indent !== indent) {
      return [];
    }
    const { line } = this.peek();
    if (this.skip('elif')) {
      return [this.readIf(line, indent)];
    }
    return this.skip('else') ? this.readBody(indent) : [];
  }

  /** The lines after ":" that stand further to the right, or the rest of this line. */
  private readBody(indent: number): Statement[] {
    this.expect(':');
    const bodyIndent = this.peek().indent;
    if (bodyIndent === null) {
      return this.readStatement(indent);
    }
    return bodyIndent > indent ? this.readBlockAt(bodyIndent) : this.giveUp();
  }

  private readDefinition(indent: number): Expression {
    this.expect('(');
    const parameters = this.readList(')').map((parameter) =>
      parameter.kind === 'name' ? parameter.name : this.giveUp(),
    );
    return { kind: 'function', parameters, body: this.readBody(indent) };
  }

  /** "class Handler(BaseHTTPRequestHandler):" becomes a record of its functions. */
  private readClass(line: number, indent: number): Statement {
    const name = this.takeName();
    const bases = this.skip('(') ? this.readList(')') : [];
    const [base] = bases;
    if (base === undefined || bases.length > 1) {
      this.giveUp();
    }
    const entries = this.readBody(indent).map((member): [string, Expression] =>
      member.kind === 'set' ? [member.name, member.value] : this.giveUp(),
    );
    entries.push(['__base__', base]);
    return { kind: 'set', name, value: { kind: 'record', entries }, isNew: true, line };
  }

  protected readFunction(): Expression | null {
    return null;
  }

  protected readInside(source: string): Expression {
    return new PythonReader(source).readOnlyExpression();
  }
}

function importCall(path: string): Expression {
  return {
    kind: 'call',
    callee: { kind: 'name', name: '__import__' },
    arguments: [{ kind: 'constant', value: path }],
    named: {},
  };
}
