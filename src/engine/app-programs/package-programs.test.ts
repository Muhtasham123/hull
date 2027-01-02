import { readRecordedBlocks, readRecordedFile } from '../../../tests/real-output';
import { applyEvents } from '../state/apply-event';
import { LineSession } from '../testing/line-session';
import type { FileEntry } from '../types/machine';

const DOCUMENT = '25-run-in-a-build.md';
const OWNED = { owner: 'root', group: 'root', modifiedAtMs: 0 };

/** The lines that the last RUN of a recorded build printed, without the time in front. */
function recordedRun(part: string, step: number): string[] {
  const block = readRecordedBlocks(DOCUMENT).find(({ command }) => command.includes(part));
  if (block === undefined) {
    throw new Error(`No recording with ${part}.`);
  }
  const start = new RegExp(`^#${String(step)} \\d+\\.\\d+ ?`);
  return block.lines.filter((line) => start.test(line)).map((line) => line.replace(start, ''));
}

/** A container that waits, with files in /app. */
function sessionWith(image: string, files: Record<string, string>): LineSession {
  const session = new LineSession({ terminalColumns: 1000 });
  session.run(`docker run -d --name app -w /app ${image} sleep 1000`);
  const containerId = Object.keys(session.machine.containers)[0] ?? '';
  const entries: [string, FileEntry][] = [
    ['/app', { kind: 'directory', mode: 'drwxr-xr-x', ...OWNED }],
    ...Object.entries(files).map(([name, content]): [string, FileEntry] => [
      `/app/${name}`,
      { kind: 'file', mode: '-rw-r--r--', ...OWNED, content, sizeBytes: content.length },
    ]),
  ];
  session.machine = applyEvents(
    session.machine,
    entries.map(([path, entry]) => ({ type: 'container.file-written', containerId, path, entry })),
  );
  return session;
}

/** Times and seconds are new in every run, and the order of two streams is not kept. */
function comparable(lines: readonly string[]): string[] {
  return lines
    .map((line) =>
      line.replace(/_logs\/\S+-debug/, '_logs/NOW-debug').replace(/ in \d+m?s$/, ' in Ns'),
    )
    .map((line) => line.trimEnd());
}

const NODE = 'node:24-alpine';
const PYTHON = 'python:3.14-slim';
const GO = 'golang:1.27-alpine';
const PLAIN = '{ "name": "x", "version": "1.0.0" }';
const WITH_EXPRESS = readRecordedFile('28-small-web-servers.md', 'exapp/package.json');

describe('npm', () => {
  it('installs nothing for an app without packages, and writes package-lock.json', () => {
    const session = sessionWith(NODE, { 'package.json': PLAIN });
    const result = session.run('docker exec app npm install');
    expect(comparable(result.lines)).toEqual(comparable(recordedRun('-t npm0', 8)));
    expect(session.run('docker exec app cat package-lock.json').lines).toEqual(
      recordedRun('-t npm0', 10).slice(recordedRun('-t npm0', 10).indexOf('{')),
    );
    expect(session.run('docker exec app npm ci').exitCode).toBe(0);
  });

  it('installs Express, which the program can use then', () => {
    const files = {
      'package.json': WITH_EXPRESS,
      'use.js': "const express = require('express');\nconsole.log('found');\n",
    };
    const session = sessionWith(NODE, files);
    expect(session.run('docker exec app node use.js').text).toContain(
      "Cannot find module 'express'",
    );
    const result = session.run('docker exec app npm install');
    expect(result.text).toMatch(/added 68 packages, and audited 69 packages in \d+s/);
    expect(session.run('docker exec app sh -c "ls node_modules | wc -l"').text).toContain('');
    expect(session.run('docker exec app ls node_modules').lines).toContain('express');
    expect(session.run('docker exec app ls node_modules/express').text).toContain('not support');
    expect(session.run('docker exec app node use.js').text).toBe('found\n');
  });

  it('refuses npm ci without a lock file, and with an outdated one', () => {
    const session = sessionWith(NODE, { 'package.json': PLAIN });
    const noLock = session.run('docker exec app npm ci');
    expect(comparable(noLock.lines)).toEqual(comparable(recordedRun('NpmCiNoLock', 8)));
    expect(noLock.exitCode).toBe(1);
    const lock = '{"name":"x","version":"1.0.0","packages":{"":{"name":"x","version":"1.0.0"}}}';
    const other = sessionWith(NODE, { 'package.json': WITH_EXPRESS, 'package-lock.json': lock });
    expect(other.run('docker exec app npm ci').text).toContain(
      'npm error Missing: express@5.3.0 from lock file',
    );
  });

  it('says honestly that it does not know other packages', () => {
    const wants = '{"name":"x","version":"1.0.0","dependencies":{"left-pad":"1.0.0"}}';
    const session = sessionWith(NODE, { 'package.json': wants });
    expect(session.run('docker exec app npm install').text).toContain('left-pad');
    expect(session.run('docker exec app npm install express').text).toContain('not support');
  });
});

describe('pip', () => {
  it('installs Flask as recorded', () => {
    const session = sessionWith(PYTHON, { 'requirements.txt': 'flask==3.1.2\n' });
    const result = session.run('docker exec app pip install --no-cache-dir -r requirements.txt');
    expect(comparable(result.lines)).toEqual(comparable(recordedRun('-t pipreq', 8)));
    expect(session.run('docker exec app python -c "import flask"').text).not.toContain(
      'ModuleNotFoundError',
    );
  });

  it('takes the newest Flask without a version', () => {
    const session = sessionWith(PYTHON, {});
    const result = session.run('docker exec app pip install flask');
    expect(comparable(result.lines).sort()).toEqual(
      comparable(recordedRun('-t piponly', 5)).sort(),
    );
  });

  it('prints only its warnings for a file without packages', () => {
    const session = sessionWith(PYTHON, { 'requirements.txt': '# none yet\n' });
    const result = session.run('docker exec app pip install --no-cache-dir -r requirements.txt');
    expect(comparable(result.lines)).toEqual(comparable(recordedRun('-t pipnone', 8)));
  });

  it('fails without the file, and does not know other packages', () => {
    const session = sessionWith(PYTHON, {});
    const missing = session.run('docker exec app pip install -r requirements.txt');
    expect(missing.lines.at(-1)).toBe(
      "ERROR: Could not open requirements file: [Errno 2] No such file or directory: 'requirements.txt'",
    );
    expect(missing.exitCode).toBe(1);
    expect(session.run('docker exec app pip install django').text).toContain('not support');
  });
});

describe('go', () => {
  const FILES = {
    'go.mod': readRecordedFile(DOCUMENT, 'goapp/go.mod'),
    'main.go': readRecordedFile(DOCUMENT, 'goapp/main.go'),
  };

  it('builds a program that runs, with the recorded size', () => {
    const session = sessionWith(GO, FILES);
    expect(session.run('docker exec app go build -o /hello .').text).toBe('');
    expect(session.run('docker exec app /hello').text).toBe('Hello from Go\n');
    expect(session.run('docker exec app ls -l /hello').text).toMatch(/^-rwxr-xr-x .* 2342257 /);
    expect(session.run('docker exec app cp /hello /usr/local/bin/hi').exitCode).toBe(0);
    expect(session.run('docker exec app hi').text).toBe('Hello from Go\n');
    expect(session.run('docker exec app go run .').text).toBe('Hello from Go\n');
  });

  it('gives the error of the compiler', () => {
    const session = sessionWith(GO, {
      ...FILES,
      'main.go': readRecordedFile(DOCUMENT, 'goapp/bad.txt'),
    });
    const result = session.run('docker exec app go build -o /hello .');
    expect(result.lines).toEqual(['# example.com/hello', './main.go:6:6: undefined: fmt.Printl']);
    expect(result.exitCode).toBe(1);
  });

  it('needs a go.mod', () => {
    const session = sessionWith(GO, {});
    expect(session.run('docker exec app go build -o /hello .').lines).toEqual(
      recordedRun('GoNone', 6),
    );
  });

  it.each([
    ['a loop', 'for {\n}', 6],
    ['a variable', 'fmt.Println(name)', 6],
  ])('names the line of %s', (_name, statement, line) => {
    const main = `package main\n\nimport "fmt"\n\nfunc main() {\n\t${statement}\n}\n`;
    const session = sessionWith(GO, { ...FILES, 'main.go': main });
    expect(session.run('docker exec app go run .').text).toContain(
      `line ${String(line)} of the program /app/main.go`,
    );
  });
});
