import { readRecordedBlocks, readRecordedFile } from '../../../tests/real-output';
import { applyEvents } from '../state/apply-event';
import { LineSession } from '../testing/line-session';
import type { FileEntry } from '../types/machine';

const DOCUMENT = '28-small-web-servers.md';
const FILES = ['plain.js', 'local.js', 'needs.js', 'exits.js', 'needs.py', 'exits.py', 'srv.py'];

/** What the recording printed for the first command that holds this text. */
function recorded(part: string): string[] {
  const block = readRecordedBlocks(DOCUMENT).find(({ command }) => command.includes(part));
  if (block === undefined) {
    throw new Error(`No recording with ${part}.`);
  }
  return block.lines;
}

/** Dates, IDs and the times of npm's log are new in every run. */
function withoutTimes(lines: readonly string[]): string[] {
  return lines.map((line) =>
    line
      .replace(/^Date: .*/, 'Date: NOW')
      .replace(/\[\d\d\/\w{3}\/\d{4} [\d:]+\]/, '[NOW]')
      .replace(/_logs\/\S+-debug/, '_logs/NOW-debug')
      // The recorded container was in a network of its own.
      .replace(/^172\.\d+\.0\.1 /, 'GATEWAY ')
      .replace(/Hello from [0-9a-f]{12}/, 'Hello from ID'),
  );
}

function file(content: string): FileEntry {
  return {
    kind: 'file',
    mode: '-rw-r--r--',
    owner: 'root',
    group: 'root',
    modifiedAtMs: 0,
    content,
    sizeBytes: content.length,
  };
}

const FOLDER: FileEntry = {
  kind: 'directory',
  mode: 'drwxr-xr-x',
  owner: 'root',
  group: 'root',
  modifiedAtMs: 0,
};

/** Starts a container that has the recorded files in /app, as an image with them would. */
class AppSession extends LineSession {
  start(options: string, words: string, files: Record<string, string> = {}) {
    this.run(`docker create --name app -w /app ${options} ${words}`);
    const all = { ...files };
    for (const name of FILES) {
      all[name] ??= readRecordedFile(DOCUMENT, `serve/${name}`);
    }
    const containerId = Object.keys(this.machine.containers)[0] ?? '';
    const entries = Object.entries(all).map(
      ([name, content]) => [`/app/${name}`, file(content)] as const,
    );
    this.machine = applyEvents(
      this.machine,
      [['/app', FOLDER] as const, ...entries].map(([path, entry]) => ({
        type: 'container.file-written' as const,
        containerId,
        path,
        entry,
      })),
    );
    return this.run('docker start app');
  }
}

const NODE = 'node:24-alpine';
const PYTHON = 'python:3.14-slim';

describe('the web server of Node.js', () => {
  const answers = recorded('--name sj -p 4000:3000');

  it('logs, and answers curl through a published port as recorded', () => {
    const session = new AppSession();
    session.start('-p 4000:3000', `${NODE} node plain.js`);
    const lines = [
      'curl -i localhost:4000',
      'curl -I localhost:4000',
      'curl -i localhost:4000/json',
      'curl -i localhost:4000/head',
      'docker logs app',
    ].flatMap((command) => session.run(command).lines);
    const end = answers.indexOf('GET /head') + 1;
    expect(withoutTimes(lines)).toEqual(withoutTimes(answers.slice(2, end)));
  });

  it('answers wget in its own container, which calls only errors a failure', () => {
    const session = new AppSession();
    session.start('', `${NODE} node plain.js`);
    expect(session.run('docker exec app wget -qO- localhost:3000/json').text).toBe(
      '{"ok":true,"items":[1,"two"],"none":null}',
    );
    expect(session.run('docker exec app wget -qO- localhost:3000/head').lines).toEqual([
      'wget: server returned error: HTTP/1.1 404 Not Found',
    ]);
  });

  it('is not reached from outside when it listens on 127.0.0.1', () => {
    const session = new AppSession();
    session.start('-p 4001:3000', `${NODE} node local.js`);
    expect(session.run('docker logs app').lines).toEqual(['local']);
    const result = session.run('curl localhost:4001');
    expect(result.lines[0]).toBe('curl: (56) Recv failure: Connection reset by peer');
    expect(result.plan.steps[0]?.narration).toContain('127.0.0.1');
    expect(session.run('docker exec app wget -qO- localhost:3000').text).toBe('hi\n');
  });

  it('uses the port of the environment', () => {
    const session = new AppSession();
    session.start('-e PORT=8080 -p 80:8080', `${NODE} node plain.js`);
    expect(session.run('docker logs app').lines[0]).toContain('Listening on port 8080');
    expect(session.run('curl localhost').lines[0]).toContain('Hello from ');
  });

  it('ignores docker stop and Ctrl+C, so Docker kills it', () => {
    const session = new AppSession();
    session.start('', `${NODE} node plain.js`);
    session.run('docker stop app');
    expect(session.run('docker ps -a').text).toContain('Exited (137)');
    expect(Object.values(session.machine.containers)[0]?.server).toBeNull();
    session.runUntil('docker start -a app', 'Listening');
    session.pressControlC();
    expect(session.run('docker ps').text).toContain('app');
  });

  it('shows its main thread in ps and seven processes in stats', () => {
    const session = new AppSession();
    session.start('', `${NODE} node plain.js`);
    expect(session.run('docker exec app ps').text).toContain('{MainThread} node plain.js');
    expect(session.run('docker top app').text).toContain(' node plain.js');
    expect(session.run('docker stats --no-stream app').lines[1]).toMatch(/15\.04MiB .* 7$/);
  });

  it('keeps answering with the program that it started with', () => {
    const session = new AppSession();
    session.start('-p 80:3000', `${NODE} node plain.js`);
    session.run(`docker exec app sh -c 'echo "console.log(1)" > plain.js'`);
    expect(session.run('curl localhost').text).toContain('Hello from');
    session.run('docker restart app');
    expect(session.run('docker logs app').lines.at(-1)).toBe('1');
  });
});

describe('a Node.js program', () => {
  it.each([
    ['needs.js', 'node needs.js', 1],
    ['exits.js', 'node exits.js', 3],
  ])('prints what was recorded for %s', (_name, command, exitCode) => {
    const session = new AppSession({ terminalColumns: 200 });
    session.start('', `${NODE} ${command}`);
    const expected = recorded(`servejs ${command}`);
    const lines = exitCode === 3 ? expected.slice(0, -1) : expected;
    expect(session.run('docker logs app').lines).toEqual(lines);
    expect(session.run('docker ps -a').text).toContain(`Exited (${String(exitCode)})`);
  });

  it('says which file is missing', () => {
    const session = new LineSession({ terminalColumns: 200 });
    const result = session.run(`docker run --rm ${NODE} node nope.js`);
    const start = result.lines.indexOf('node:internal/modules/cjs/loader:1580');
    expect(result.lines.slice(start)).toEqual(recorded(`${NODE} node nope.js`));
    expect(result.exitCode).toBe(1);
  });

  it('gets the words that are no program from the start script', () => {
    const session = new LineSession({ terminalColumns: 200 });
    expect(session.run(`docker run --rm ${NODE} --version`).lines.at(-1)).toBe('v24.24.0');
    expect(session.run(`docker run --rm ${NODE} nope`).lines.join('\n')).toContain(
      "Cannot find module '/nope'",
    );
  });

  it('names the line that the simulator does not understand', () => {
    const session = new AppSession({ terminalColumns: 200 });
    const files = { 'loop.js': 'const a = 1;\nfor (;;) {}\n' };
    expect(session.start('', `${NODE} node loop.js`, files).text).toContain(
      'This simulator does not support `line 2 of the program /app/loop.js` yet.',
    );
  });

  it('may not be a web server when docker exec starts it', () => {
    const session = new AppSession({ terminalColumns: 200 });
    session.start('', `${NODE} sleep 100`);
    expect(session.run('docker exec app node plain.js').text).toContain('does not support');
  });
});

describe('npm start', () => {
  const PACKAGE = JSON.stringify({
    name: 'hello',
    version: '1.0.0',
    scripts: { start: 'node plain.js' },
  });

  it('prints the script, runs it, and passes the stop signal on', () => {
    const session = new AppSession({ terminalColumns: 200 });
    session.start('-p 80:3000', `${NODE} npm start`, { 'package.json': PACKAGE });
    expect(session.run('curl localhost').text).toContain('Hello from');
    session.run('docker stop app');
    expect(session.run('docker ps -a').text).toContain('Exited (1)');
    const logs = session.run('docker logs app').lines;
    expect(logs.slice(0, 4)).toEqual(['', '> hello@1.0.0 start', '> node plain.js', '']);
    const expected = recorded('--name k6').filter((line) => line.startsWith('npm error'));
    expect(withoutTimes(logs.slice(-5))).toEqual(
      withoutTimes(expected).map((line) => line.replace('server.js', 'plain.js')),
    );
  });

  it.each([
    ['npm start', `${NODE} npm start`, 254],
    ['npm run nope', 'exapp npm run nope', 1],
  ])('fails for %s as recorded', (command, part, exitCode) => {
    const session = new AppSession({ terminalColumns: 200 });
    const files: Record<string, string> =
      command === 'npm start' ? {} : { 'package.json': PACKAGE };
    session.start('', `${NODE} ${command}`, files);
    const expected = recorded(part).map((line) =>
      line.replaceAll('/package.json', '/app/package.json'),
    );
    expect(withoutTimes(session.run('docker logs app').lines)).toEqual(withoutTimes(expected));
    expect(session.run('docker ps -a').text).toContain(`Exited (${String(exitCode)})`);
  });
});

describe('the web server of Python', () => {
  const answers = recorded('--name sp -p 4002:8000');

  it('answers curl as recorded and keeps its own lines until it is flushed', () => {
    const session = new AppSession();
    session.start('-p 4002:8000', `${PYTHON} python srv.py`);
    const lines = [
      'curl -i localhost:4002/a',
      'curl -I localhost:4002',
      'curl -i localhost:4002/missing',
      'docker logs app',
    ].flatMap((command) => session.run(command).lines);
    expect(withoutTimes(lines)).toEqual(withoutTimes(answers.slice(2, answers.indexOf('sp'))));
    session.run('docker stop app');
    expect(session.run('docker ps -a').text).toContain('Exited (137)');
  });

  it('ends at Ctrl+C with the recorded error', () => {
    const session = new AppSession();
    session.start('', `${PYTHON} python srv.py`);
    session.run('docker stop app');
    session.runUntil('docker start -a app', 'Listening');
    const printed = session.pressControlC();
    const expected = recorded('--name k1 servejs');
    expect(JSON.stringify(printed)).toContain('KeyboardInterrupt');
    expect(session.run('docker logs app').lines.slice(-9)).toEqual(
      expected.slice(expected.indexOf('Traceback (most recent call last):')),
    );
    expect(session.run('docker ps -a').text).toContain('Exited (130)');
  });

  it.each([
    ['exits.py', 3],
    ['needs.py', 1],
  ])('prints what was recorded for %s', (name, exitCode) => {
    const session = new AppSession();
    session.start('', `${PYTHON} python ${name}`);
    expect(session.run('docker logs app').lines).toEqual(
      recorded(`servepy python ${name}`).slice(0, -1),
    );
    expect(session.run('docker ps -a').text).toContain(`Exited (${String(exitCode)})`);
  });

  it('says which file is missing', () => {
    const result = new LineSession({ terminalColumns: 200 }).run(
      `docker run --rm ${PYTHON} python nope.py`,
    );
    expect(result.lines.at(-1)).toBe(recorded(`${PYTHON} python nope.py`)[0]);
    expect(result.exitCode).toBe(2);
  });
});
