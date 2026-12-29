import { findRecordedBlock, readRecordedBlocks } from '../../../../../tests/real-output';
import type { RecordedBlock } from '../../../../../tests/real-output';
import { DockerSession } from '../../../testing/docker-session';
import { LineSession } from '../../../testing/line-session';
import { planElapsedTime } from '../../../plan/plan-elapsed-time';
import { applyEvents } from '../../../state/apply-event';
import { RecordedIds } from '../../../testing/recorded-ids';

const TOOLS = '11-container-tools.md';
const CONTAINERS = '08-containers.md';

/** The cells of a row, which tabwriter separates by at least three spaces. */
function cellsOf(line: string): string[] {
  return line.split(/ {3,}/);
}

function startSession(): DockerSession {
  const session = new DockerSession({ nowMs: Date.UTC(2026, 11, 28, 18, 5, 53) });
  for (const image of [
    'nginx:alpine',
    'nginx',
    'redis:alpine',
    'redis',
    'postgres:17-alpine',
    'postgres',
    'alpine',
    'alpine:3.24',
    'busybox',
    'ubuntu',
    'ubuntu:24.04',
    'hello-world',
  ]) {
    session.run(`docker pull ${image}`);
  }
  return session;
}

function expectSame(
  session: DockerSession | LineSession,
  ids: RecordedIds,
  block: RecordedBlock,
): void {
  const result = session.run(block.command);
  expect({
    command: block.command,
    lines: result.lines.map((line) => ids.apply(line)),
    exitCode: result.exitCode,
  }).toEqual({ command: block.command, lines: block.lines, exitCode: block.exitCode });
}

describe('docker stats --no-stream', () => {
  it('measures each catalogue image as file 11 did, against the 8 GiB of the simulated host', () => {
    const session = startSession();
    for (const command of [
      'docker run -d --name web -p 8080:80 nginx:alpine',
      'docker run -d --name ng nginx',
      'docker run -d --name rd redis:alpine',
      'docker run -d --name rdl redis',
      'docker run -d --name pg -e POSTGRES_PASSWORD=secret postgres:17-alpine',
      'docker run -d --name pgl -e POSTGRES_PASSWORD=secret postgres',
      'docker run -d --name al alpine sleep 1000',
      'docker run -d --name al324 alpine:3.24 sleep 1000',
      'docker run -d --name bb busybox sleep 1000',
      'docker run -d --name ub ubuntu sleep 1000',
      'docker run -d --name ub24 ubuntu:24.04 sleep 1000',
    ]) {
      session.run(command);
      session.wait(1000);
    }
    const [recordedHeading, ...recordedRows] = findRecordedBlock(
      TOOLS,
      'docker stats --no-stream',
    ).lines;
    const [heading, ...rows] = session.run('docker stats --no-stream').lines;

    expect(cellsOf(heading ?? '')).toEqual(cellsOf(recordedHeading ?? ''));
    expect(rows.map((row) => cellsOf(row)[1])).toEqual(recordedRows.map((row) => cellsOf(row)[1]));
    rows.forEach((row, index) => {
      const [, name = '', cpu, memory = '', , network, block, pids] = cellsOf(row);
      const recorded = cellsOf(recordedRows[index] ?? '');
      const topRows = session.run(`docker top ${name}`).lines.length - 1;
      expect({ name, cpu, memory: memory.split(' / ')[0], block }).toEqual({
        name,
        cpu: recorded[2],
        memory: recorded[3]?.split(' / ')[0],
        block: recorded[6],
      });
      expect(memory.endsWith(' / 8GiB')).toBe(true);
      // Without the engine's IPv6 traffic, as file 01 measured it.
      expect(network).toBe('0B / 84B');
      expect(pids).toBe(String(topRows));
    });
  });

  it('works out the memory share from the limit', () => {
    const session = startSession();
    session.run('docker run -d --name web nginx:alpine');
    session.run('docker run -d --name lim -m 64m --cpus 0.5 alpine sleep 1000');

    expect(cellsOf(session.run('docker stats --no-stream web').lines[1] ?? '').slice(3, 5)).toEqual(
      ['3.293MiB / 8GiB', '0.04%'],
    );
    expect(cellsOf(session.run('docker stats --no-stream lim').lines[1] ?? '').slice(3, 5)).toEqual(
      ['640KiB / 64MiB', '0.98%'],
    );
    session.run('docker update --memory 32m --memory-swap -1 web');
    expect(cellsOf(session.run('docker stats --no-stream web').lines[1] ?? '')[3]).toBe(
      '3.293MiB / 32MiB',
    );
  });

  it('shows zeros for containers that do not run, and every recorded error and format', () => {
    const session = new LineSession({ nowMs: Date.UTC(2026, 11, 28, 18, 5, 53) });
    for (const image of ['alpine', 'hello-world']) {
      session.run(`docker pull ${image}`);
    }
    const ids = new RecordedIds();
    for (const command of [
      'docker run -d --name al alpine sleep 1000',
      'docker create --name made alpine',
    ]) {
      ids.learnFrom(
        session.run(command).lines.join('\n'),
        findRecordedBlock(TOOLS, command).lines.join('\n'),
      );
    }
    session.run('docker run --name hw hello-world');
    const hw = Object.values(session.machine.containers).find(
      (container) => container.name === 'hw',
    );
    ids.learnFrom(hw?.id ?? '', 'b566c6e3c0ed937d0977534da6f16dcd0fa665301e700d5b5ec5d2701d97008c');
    const lim = 'docker run -d --name lim -m 64m --cpus 0.5 alpine sleep 1000';
    ids.learnFrom(
      session.run(lim).lines.join('\n'),
      findRecordedBlock(TOOLS, lim).lines.join('\n'),
    );

    expectSame(session, ids, findRecordedBlock(TOOLS, 'docker stats --no-stream made hw'));
    // The site lets the time pass between two lines with planElapsedTime, as here.
    session.wait(1_001_000);
    session.machine = applyEvents(session.machine, planElapsedTime(session.machine, session.nowMs));
    const laterBlocks = readRecordedBlocks(TOOLS);
    const start = laterBlocks.findIndex((block) => block.command === 'docker pause lim');
    for (const block of laterBlocks.slice(start, start + 7)) {
      expectSame(session, ids, block);
    }
    expectSame(session, ids, findRecordedBlock(CONTAINERS, 'docker stats --no-stream nope'));
  });

  it('prints nothing at all when nothing runs', () => {
    const session = startSession();
    session.run('docker create --name made alpine');

    expect(session.run('docker stats --no-stream')).toMatchObject({ lines: [], exitCode: 0 });
  });

  it('shows a paused container without CPU use', () => {
    const session = startSession();
    session.run('docker run -d --name p1 alpine sleep 600');
    session.run('docker pause p1');
    const cells = cellsOf(session.run('docker stats --no-stream p1').lines[1] ?? '');

    expect(cells[2]).toBe('0.00%');
    expect(cells[3]).toBe('640KiB / 8GiB');
  });

  it('says so for the live view without --no-stream', () => {
    const session = startSession();
    const result = session.run('docker stats');

    expect(result.exitCode).toBe(1);
    expect(result.lines[0]).toContain('does not support');
  });
});
