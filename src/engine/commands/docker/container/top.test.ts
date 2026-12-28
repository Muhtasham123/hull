import { findRecordedBlock, readRecordedBlocks } from '../../../../../tests/real-output';
import { DockerSession } from '../../../testing/docker-session';
import { RecordedIds } from '../../../testing/recorded-ids';

const FIRST = '01-images-containers-volumes-networks.md';
const TOOLS = '11-container-tools.md';
const FLAGS = '06-help-and-flags.md';
const RECORDED_COLUMNS = 160;

/** File 01 wrapped lines longer than its 160 columns; the real output is one line. */
function unwrap(lines: readonly string[]): string[] {
  const whole: string[] = [];
  for (const line of lines) {
    const previous = whole.at(-1);
    if (previous !== undefined && [...previous].length === RECORDED_COLUMNS) {
      whole[whole.length - 1] = previous + line;
    } else {
      whole.push(line);
    }
  }
  return whole;
}

/** The cells of a row, which tabwriter separates by at least three spaces. */
function cellsOf(line: string): string[] {
  return line.split(/ {3,}/);
}

function startSession(): DockerSession {
  const session = new DockerSession({ nowMs: Date.UTC(2026, 11, 28, 16, 32, 0) });
  for (const image of [
    'nginx:alpine',
    'nginx',
    'redis:alpine',
    'redis',
    'postgres:17-alpine',
    'postgres',
    'alpine',
    'busybox',
    'ubuntu',
    'hello-world',
  ]) {
    session.run(`docker pull ${image}`);
  }
  return session;
}

/** The COMMAND and USER cells of a recorded BusyBox "docker top", one entry per kind of process. */
function recordedProcesses(name: string): string[] {
  const [, ...rows] = findRecordedBlock(TOOLS, `docker top ${name}`).lines;
  const kinds = rows.map((row) => {
    const [, user = '', , command = ''] = cellsOf(row);
    return `${user} ${command}`;
  });
  return [...new Set(kinds)];
}

function simulatedProcesses(session: DockerSession, name: string): string[] {
  const [, ...rows] = session.run(`docker top ${name}`).lines;
  const kinds = rows.map((row) => {
    const [user = '', , , , , , , command = ''] = cellsOf(row);
    return `${user} ${command}`;
  });
  return [...new Set(kinds)];
}

describe('docker top', () => {
  it('lays out nginx as GNU ps on the host does, as in file 01', () => {
    const session = startSession();
    session.run('docker run -d --name web -p 8080:80 nginx:alpine');
    session.wait(60_000);
    const recorded = unwrap(findRecordedBlock(FIRST, 'docker top web').lines);
    const result = session.run('docker top web');

    expect(result.exitCode).toBe(0);
    expect(result.lines[0]).toBe(recorded[0]);
    expect(result.lines).toHaveLength(recorded.length);
    result.lines.slice(1).forEach((line, index) => {
      const cells = cellsOf(line);
      const recordedCells = cellsOf(recorded[index + 1] ?? '');
      // The IDs, the CPU share and the start time are the recording computer's own.
      expect([cells[0], cells[5], cells[6], cells[7]]).toEqual([
        recordedCells[0],
        recordedCells[5],
        recordedCells[6],
        recordedCells[7],
      ]);
      expect(cells[4]).toBe('16:32');
    });
  });

  it('gives the workers the master as parent, and the master the shim', () => {
    const session = startSession();
    session.run('docker run -d --name web nginx:alpine');
    const [, master, ...workers] = session.run('docker top web').lines.map(cellsOf);

    for (const worker of workers) {
      expect(worker[2]).toBe(master?.[1]);
    }
    expect(Number(master?.[2])).toBeLessThan(Number(master?.[1]));
  });

  it('runs the processes and users that 11-container-tools.md shows for each image', () => {
    const session = startSession();
    for (const command of [
      'docker run -d --name web -p 8080:80 nginx:alpine',
      'docker run -d --name ng nginx',
      'docker run -d --name rd redis:alpine',
      'docker run -d --name rdl redis',
      'docker run -d --name pg -e POSTGRES_PASSWORD=secret postgres:17-alpine',
      'docker run -d --name pgl -e POSTGRES_PASSWORD=secret postgres',
      'docker run -d --name al alpine sleep 1000',
      'docker run -d --name bb busybox sleep 1000',
      'docker run -d --name ub ubuntu sleep 1000',
    ]) {
      session.run(command);
    }

    for (const name of ['web', 'ng', 'rd', 'rdl', 'pg', 'pgl', 'al', 'bb', 'ub']) {
      expect({ name, processes: simulatedProcesses(session, name) }).toEqual({
        name,
        processes: recordedProcesses(name),
      });
    }
  });

  it('prints the recorded errors', () => {
    const session = startSession();
    const ids = new RecordedIds();
    const made = session.run('docker create --name made alpine').lines.join('\n');
    ids.learnFrom(
      made,
      findRecordedBlock(TOOLS, 'docker create --name made alpine').lines.join('\n'),
    );
    session.run('docker run --name hw hello-world');
    const hw = Object.values(session.machine.containers).find(
      (container) => container.name === 'hw',
    );
    ids.learnFrom(hw?.id ?? '', 'b566c6e3c0ed937d0977534da6f16dcd0fa665301e700d5b5ec5d2701d97008c');

    for (const command of ['docker top made', 'docker top hw', 'docker top nope']) {
      const result = session.run(command);
      const block = findRecordedBlock(TOOLS, command);
      expect({
        lines: result.lines.map((line) => ids.apply(line)),
        exitCode: result.exitCode,
      }).toEqual({
        lines: block.lines,
        exitCode: block.exitCode,
      });
    }
    const missing = findRecordedBlock(FLAGS, 'docker top');
    expect(session.run('docker top')).toMatchObject({
      lines: missing.lines,
      exitCode: missing.exitCode,
    });
  });

  it('shows a terminal for a container with -t, and the day for a process started yesterday', () => {
    const session = startSession();
    session.run('docker run -dit --name box alpine');
    session.wait(2 * 24 * 60 * 60 * 1000);
    const [, row] = session.run('docker top box').lines.map(cellsOf);

    expect(row?.[4]).toBe('Dec28');
    expect(row?.[5]).toBe('pts/0');
    expect(row?.[7]).toBe('/bin/sh');
  });

  it('says so for options passed on to ps', () => {
    const session = startSession();
    session.run('docker run -d --name web nginx:alpine');
    const recordedOptions = readRecordedBlocks(TOOLS).some(
      (block) => block.command === 'docker top web -o pid,ppid,user,args',
    );
    const result = session.run('docker top web -o pid,ppid,user,args');

    expect(recordedOptions).toBe(true);
    expect(result.exitCode).toBe(1);
    expect(result.lines[0]).toContain('does not support');
  });
});
