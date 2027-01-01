import { findRecordedBlock, readRecordedBlocks } from '../../../../../tests/real-output';
import type { RecordedBlock } from '../../../../../tests/real-output';
import { LineSession } from '../../../testing/line-session';
import type { Container } from '../../../types/machine';

const TOOLS = '11-container-tools.md';
const FLAGS = '06-help-and-flags.md';
const SETTINGS = '22-memory-settings-and-paths.md';
/** When web started in 11-container-tools.md. */
const RECORDING_MS = Date.UTC(2026, 11, 28, 18, 5, 53);

/** The files the recording made in /home/student/notes before its "docker cp" blocks. */
function makeRecordedFiles(session: LineSession): void {
  session.run('mkdir notes');
  session.run('cd notes');
  session.run("printf 'a' > one");
  for (const size of [511, 512, 513, 3000]) {
    session.run(`printf '${'0'.repeat(size)}' > f${String(size)}`);
  }
  session.run('mkdir -p d/sub');
  session.run("printf 'hello\\n' > d/a.txt");
  session.run(`printf '${'0'.repeat(700)}' > d/sub/b.bin`);
}

function startSession(): LineSession {
  const session = new LineSession({ nowMs: RECORDING_MS, terminalColumns: 160 });
  session.run('docker pull nginx:alpine');
  session.run('docker pull alpine');
  session.run('docker run -d --name web -p 8080:80 nginx:alpine');
  session.wait(4000);
  makeRecordedFiles(session);
  return session;
}

function findContainer(session: LineSession, name: string): Container {
  const container = Object.values(session.machine.containers).find(
    (candidate) => candidate.name === name,
  );
  if (container === undefined) {
    throw new Error(`No container ${name}`);
  }
  return container;
}

/** The blocks of one part of the recording, from one command up to another. */
function blocksBetween(firstCommand: string, endCommand: string | null): RecordedBlock[] {
  const blocks = readRecordedBlocks(TOOLS);
  const start = blocks.findIndex((block) => block.command === firstCommand);
  const end =
    endCommand === null
      ? blocks.length
      : blocks.findIndex((block, index) => index > start && block.command === endCommand);
  return blocks.slice(start, end);
}

function expectRecorded(session: LineSession, block: RecordedBlock): void {
  const result = session.run(block.command);
  expect({ command: block.command, lines: result.lines, exitCode: result.exitCode }).toEqual({
    command: block.command,
    lines: block.lines,
    exitCode: block.exitCode,
  });
}

/** The first copies of the recording ran without a terminal; in a terminal they also print. */
function copyAsTheRecordingDid(session: LineSession): void {
  for (const block of blocksBetween(
    'docker cp one web:/tmp/',
    'docker exec web ls -la /tmp /tmp/d /tmp/d2',
  )) {
    session.run(`${block.command} -q`);
  }
}

describe('docker cp', () => {
  it('prints the sizes and errors recorded in a terminal', () => {
    const session = startSession();
    copyAsTheRecordingDid(session);
    for (const command of [
      'docker cp web:/tmp/one ./back1',
      'docker cp web:/tmp/f3000 ./back3000',
      'docker cp web:/tmp/d ./dback',
    ]) {
      session.run(`${command} -q`);
    }

    const terminalBlocks = [
      ...blocksBetween(
        'docker cp one web:/tmp/t1',
        'ls -la /home/student/notes/tos /home/student/notes/th',
      ),
      ...blocksBetween(
        'docker cp one web:/tmp/s1 2>/dev/null',
        'docker exec web ls -la /tmp/td /tmp/dc',
      ),
    ];
    expect(terminalBlocks).toHaveLength(32);
    for (const block of terminalBlocks) {
      expectRecorded(session, block);
    }
  });

  it('prints the recorded errors for paths that cannot be used', () => {
    const session = startSession();
    for (const block of blocksBetween(
      'docker cp one web:/nope/dir/',
      'docker cp one al:/tmp/one',
    )) {
      expectRecorded(session, block);
    }
  });

  it('keeps modes and times, and gives the files to root in a container', () => {
    const session = startSession();
    session.wait(60_000);
    session.run('docker cp -q d web:/tmp/td');
    const web = findContainer(session, 'web');
    const hostFile = session.machine.hostFiles['/home/student/notes/d/a.txt'];

    expect(web.writableLayer['/tmp/td/a.txt']).toEqual({
      ...hostFile,
      owner: 'root',
      group: 'root',
    });
    const hostFolder = session.machine.hostFiles['/home/student/notes/d'];
    expect(hostFolder?.kind).toBe('directory');
    expect(web.writableLayer['/tmp/td']).toEqual({ ...hostFolder, owner: 'root', group: 'root' });
  });

  it('gives the files to the student on the host, and copies a link as a link', () => {
    const session = startSession();
    session.run('docker cp -q web:/etc/nginx/conf.d ./confd');
    session.run('docker cp -q web:/etc/os-release ./os');

    expect(session.machine.hostFiles['/home/student/notes/confd/default.conf']).toMatchObject({
      owner: 'student',
      group: 'student',
      sizeBytes: 1093,
    });
    expect(session.machine.hostFiles['/home/student/notes/os']).toMatchObject({
      kind: 'symlink',
      target: '../usr/lib/os-release',
    });
  });

  it('copies into a stopped and a created container, which docker diff then shows', () => {
    const session = startSession();
    session.run('docker run -d --name al alpine sleep 1000');
    session.run('docker create --name made alpine');
    for (const block of blocksBetween('docker cp one al:/tmp/one', 'docker update --cpus 2 web')) {
      if (block.command.startsWith('docker cp')) {
        session.run(`${block.command} -q`);
        continue;
      }
      expectRecorded(session, block);
    }
  });

  it('prints nothing when its output does not go to a terminal', () => {
    const session = startSession();

    expect(session.run('docker cp one web:/tmp/piped | cat').lines).toEqual([]);
    expect(findContainer(session, 'web').writableLayer['/tmp/piped']?.kind).toBe('file');
  });

  it('prints the recorded errors for a wrong number of arguments and two host paths', () => {
    const session = startSession();

    for (const command of ['docker cp a', 'docker cp a b']) {
      expectRecorded(session, findRecordedBlock(FLAGS, command));
    }
  });

  it('makes no folder on the way to a new file, and says which one is missing', () => {
    const session = startSession();
    session.run('echo hi > index.html');

    for (const command of [
      'docker cp index.html web:/usr/share/nginx/htlm/index.html',
      'docker cp index.html web:/usr/share/ngnix/html/',
      'docker cp index.html web:/nosuch/index.html',
    ]) {
      expectRecorded(session, findRecordedBlock(SETTINGS, command));
    }
  });

  it('says so for a tar stream and for a copy between containers', () => {
    const session = startSession();

    for (const command of [
      'docker cp web:/etc/hostname -',
      'docker cp web:/etc/hostname web:/tmp/x',
    ]) {
      const result = session.run(command);
      expect(result.exitCode).toBe(1);
      expect(result.lines[0]).toContain('does not support');
    }
  });
});
