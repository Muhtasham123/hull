import type { ProgramResult, ProgramSurroundings } from './app-program';
import { runNodeProgram } from './node-runtime';
import { runPythonProgram } from './python-runtime';

const SURROUNDINGS: ProgramSurroundings = {
  env: { NODE_VERSION: '24.24.0', PORT: '8080' },
  hostname: '4f1c2d3e4a5b',
  packages: ['express'],
};

function runNode(source: string, packages: string[] = ['express']): ProgramResult {
  return runNodeProgram(source, { ...SURROUNDINGS, packages });
}

function runPython(source: string, isUnbuffered = false): ProgramResult {
  return runPythonProgram(source, SURROUNDINGS, isUnbuffered);
}

/** The printed lines, or what stopped the simulator. */
function printed(result: ProgramResult): unknown {
  return result.kind === 'ran' ? result.printed.map(({ text }) => text) : result;
}

function ask(result: ProgramResult, path: string, method = 'GET') {
  if (result.kind !== 'ran' || result.server === null) {
    throw new Error(`No server was started: ${JSON.stringify(result)}`);
  }
  return result.server.answer({
    method,
    path,
    clientAddress: '172.17.0.1',
    atMs: Date.UTC(2027, 0, 2, 1, 15, 30),
  });
}

describe('a small Node.js program', () => {
  it('prints simple values', () => {
    const source = [
      "const name = 'web'; // a comment",
      'const port = process.env.PORT || 3000',
      "console.log('one', 2, true, null, undefined, 1.5);",
      'console.log(`${name} on ${port}`);',
      "console.error('bad: ' + port);",
      "console.log(process.env.NOPE ?? 'none', process.version);",
    ].join('\n');
    expect(runNode(source)).toEqual({
      kind: 'ran',
      printed: [
        { stream: 'stdout', text: 'one 2 true null undefined 1.5' },
        { stream: 'stdout', text: 'web on 8080' },
        { stream: 'stderr', text: 'bad: 8080' },
        { stream: 'stdout', text: 'none v24.24.0' },
      ],
      exitCode: 0,
      server: null,
    });
  });

  it('ends with the code of process.exit', () => {
    expect(runNode("console.log('a');\nprocess.exit(3);\nconsole.log('b');")).toMatchObject({
      printed: [{ text: 'a' }],
      exitCode: 3,
    });
  });

  it.each([
    [
      'require and function',
      "const http = require('http');\nconst server = http.createServer(function (req, res) {\n  res.end('hi');\n});\nserver.listen(3000, () => { console.log('ready'); });",
    ],
    [
      'import and arrow functions',
      "import { createServer } from 'node:http';\ncreateServer((req, res) => res.end('hi')).listen(3000, '0.0.0.0', () => console.log('ready'));",
    ],
  ])('starts a web server, written with %s', (_name, source) => {
    const result = runNode(source);
    expect(result).toMatchObject({ printed: [{ text: 'ready' }], server: { port: 3000 } });
    expect(ask(result, '/')).toMatchObject({ status: 200, headers: [], body: 'hi', printed: [] });
  });

  it('answers each path as the program says', () => {
    const result = runNode(`
      const http = require('node:http');
      function page(title) { return '<h1>' + title + '</h1>'; }
      http.createServer((req, res) => {
        console.log(req.method, req.url);
        if (req.url === '/json') {
          res.writeHead(201, { 'Content-Type': 'application/json' });
          return res.end(JSON.stringify({ ok: true, items: [1, 'two'], none: null }));
        } else if (req.url === '/gone') {
          res.statusCode = 404;
          res.setHeader('Content-Type', 'text/plain');
          res.write('not ');
          res.end('here');
          return;
        }
        res.end(page(require('os').hostname()));
      }).listen(process.env.PORT);
    `);
    expect(ask(result, '/json')).toMatchObject({
      status: 201,
      headers: [['Content-Type', 'application/json']],
      body: '{"ok":true,"items":[1,"two"],"none":null}',
      printed: [{ stream: 'stdout', text: 'GET /json' }],
    });
    expect(ask(result, '/gone')).toMatchObject({ status: 404, body: 'not here' });
    expect(ask(result, '/')).toMatchObject({ body: '<h1>4f1c2d3e4a5b</h1>' });
  });

  it('notices a server that listens only inside the container', () => {
    const source = "require('http').createServer((a, b) => b.end('x')).listen(80, '127.0.0.1');";
    expect(runNode(source)).toMatchObject({ server: { isOnlyLocal: true } });
  });

  it('runs a small Express app', () => {
    const source = `
      const express = require('express');
      const app = express();
      app.get('/', (req, res) => { res.send('Hello'); });
      app.get('/api', (req, res) => res.status(202).json({ ok: true }));
      app.listen(3000, () => console.log('ready'));
    `;
    const result = runNode(source);
    expect(ask(result, '/')).toMatchObject({ status: 200, body: 'Hello' });
    expect(ask(result, '/api')).toMatchObject({ status: 202, body: '{"ok":true}' });
    expect(ask(result, '/nope')).toMatchObject({ status: 404 });
    expect(runNode(source, [])).toMatchObject({ kind: 'missing-module', name: 'express' });
  });

  it.each([
    ['a loop', 'let x = 1;\nfor (const a of [1]) { }', 2],
    ['a class', "console.log('a');\n\nclass A {}", 3],
    ['another module', "const fs = require('fs');", 1],
    ['an unknown name', "console.log('a');\nsetInterval(() => 1, 5);", 2],
    ['a broken line', "console.log('a'", 1],
    ['a sign it does not know', 'const a = 1 % 2;', 1],
  ])('names the line with %s', (_what, source, line) => {
    expect(runNode(source)).toEqual({ kind: 'not-understood', line });
  });

  it('does not pretend to remember something between two requests', () => {
    const result = runNode(
      "let visits = 0;\nrequire('http').createServer((req, res) => {\n  visits = visits + 1;\n  res.end('x');\n}).listen(80);",
    );
    expect(() => ask(result, '/')).toThrow('does not understand');
  });
});

describe('a small Python program', () => {
  it('prints simple values', () => {
    const source = [
      '"""What this does."""',
      'import os, sys',
      '',
      'name = os.environ.get("NOPE", "web")  # a comment',
      'port = int(os.environ["PORT"]) + 1',
      'print("one", 2, True, None, 1.5)',
      "print(f'{name} on {port}')",
      'print("bad", file=sys.stderr)',
      'if __name__ == "__main__":',
      '    print("main")',
      'else:',
      '    print("other")',
      'sys.exit(3)',
    ].join('\n');
    expect(runPython(source)).toMatchObject({ exitCode: 3 });
    expect(printed(runPython(source))).toEqual([
      // The error is not kept back, so it comes first, as it does without a terminal.
      'bad',
      'one 2 True None 1.5',
      'web on 8081',
      'main',
    ]);
  });

  const SERVER = `
from http.server import BaseHTTPRequestHandler, HTTPServer


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/missing":
            self.send_response(404)
        else:
            self.send_response(200)
        self.send_header("Content-Type", "text/plain")
        self.end_headers()
        self.wfile.write(f"Hello {self.path}\\n".encode())


print("first")
print("second", flush=True)
print("kept back")
server = HTTPServer(("", 8000), Handler)
server.serve_forever()
`;

  it('starts a web server', () => {
    const result = runPython(SERVER);
    expect(result).toMatchObject({ server: { port: 8000, isOnlyLocal: false } });
    expect(ask(result, '/a')).toMatchObject({
      status: 200,
      headers: [['Content-Type', 'text/plain']],
      body: 'Hello /a\n',
      printed: [{ text: '172.17.0.1 - - [02/Jan/2027 01:15:30] "GET /a HTTP/1.1" 200 -' }],
    });
    expect(ask(result, '/missing')).toMatchObject({ status: 404 });
    expect(ask(result, '/', 'HEAD')).toMatchObject({ status: 501 });
  });

  it('keeps lines back that were not flushed, as Python does without a terminal', () => {
    expect(printed(runPython(SERVER))).toEqual(['first', 'second']);
    expect(printed(runPython(SERVER, true))).toEqual(['first', 'second', 'kept back']);
  });

  it('notices a package that is not installed', () => {
    expect(runPython('from flask import Flask')).toMatchObject({
      kind: 'missing-module',
      name: 'flask',
    });
  });

  it.each([
    ['a loop', 'x = 1\nfor a in [1]:\n    print(a)', 2],
    ['another module', 'import time', 1],
    ['a text and a number together', 'print("a" + 1)', 1],
    ['a wrong indent', 'x = 1\n  y = 2', 2],
  ])('names the line with %s', (_what, source, line) => {
    expect(runPython(source)).toEqual({ kind: 'not-understood', line });
  });
});
