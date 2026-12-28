import { readRecordedBlocks } from '../../../../../tests/real-output';
import type { RecordedBlock } from '../../../../../tests/real-output';
import { DockerSession } from '../../../testing/docker-session';
import { RecordedIds } from '../../../testing/recorded-ids';

const CONTAINERS = '08-containers.md';
const FLAGS = '06-help-and-flags.md';
/** In 08-containers.md web was created at 20:38:00 on 27 December 2026. */
const RECORDING_MS = Date.UTC(2026, 11, 27, 20, 38, 0);

/**
 * File 08's engine also published every port on IPv6, which the simulated host does
 * not have, and it typed each command a moment after the last. So cells are compared
 * one by one, with the "[::]" binding and the number of seconds taken out; the widths
 * of the columns are checked by the replays of file 01.
 */
function cellsOf(lines: readonly string[]): string[][] {
  return lines.map((line) =>
    line
      .replace(/, \[::\]:\d+->\d+\/tcp/g, '')
      .replace(/\d+ seconds/g, 'N seconds')
      .split(/ {2,}/),
  );
}

function recordedPsBlocks(): RecordedBlock[] {
  const blocks = readRecordedBlocks(CONTAINERS);
  const start = blocks.findIndex(
    (block) => block.command === 'docker run -d --name web -p 8080:80 nginx:alpine',
  );
  const end = blocks.findIndex((block) => block.command === 'docker logs web');
  return blocks.slice(start + 1, end);
}

function recorded(fileName: string, command: string): RecordedBlock {
  const block = readRecordedBlocks(fileName).find((candidate) => candidate.command === command);
  if (block === undefined) {
    throw new Error(`No recording of ${command} in ${fileName}.`);
  }
  return block;
}

function startWeb(): { session: DockerSession; ids: RecordedIds } {
  const session = new DockerSession({ nowMs: RECORDING_MS, terminalColumns: 160 });
  const ids = new RecordedIds();
  session.run('docker pull nginx:alpine');
  const run = session.run('docker run -d --name web -p 8080:80 nginx:alpine');
  const recordedRun = recorded(CONTAINERS, 'docker run -d --name web -p 8080:80 nginx:alpine');
  ids.learnFrom(run.lines.join('\n'), recordedRun.lines.join('\n'));
  session.wait(8000);
  return { session, ids };
}

describe('docker ps', () => {
  it('lists nothing on a fresh machine', () => {
    const session = new DockerSession();
    for (const command of ['docker ps', 'docker ps -a']) {
      const block = readRecordedBlocks(CONTAINERS).find(
        (candidate) => candidate.command === command,
      );
      expect(session.run(command).lines).toEqual(block?.lines);
    }
  });

  it("prints every recorded option's cells, in order", () => {
    const { session, ids } = startWeb();
    for (const block of recordedPsBlocks()) {
      if (block.command === 'docker ps -s' || block.command.includes('{{json .}}')) {
        continue;
      }
      const result = session.run(block.command);
      ids.learnFrom(result.lines.join('\n'), block.lines.join('\n'));
      expect({
        command: block.command,
        cells: cellsOf(result.lines.map((line) => ids.apply(line))),
        exitCode: result.exitCode,
      }).toEqual({ command: block.command, cells: cellsOf(block.lines), exitCode: block.exitCode });
    }
  });

  it("says what it does not simulate: sizes, {{json .}} and Go's template errors", () => {
    const { session } = startWeb();
    for (const command of [
      'docker ps -s',
      "docker ps --format '{{json .}}'",
      "docker ps --format '{{.Nope}}'",
      "docker ps --format '{{.Names'",
    ]) {
      expect(session.run(command).lines.join('\n')).toContain('does not support');
    }
  });

  it("prints Docker's errors for wrong options, filters and templates", () => {
    const { session } = startWeb();
    for (const command of [
      'docker ps -n abc',
      'docker ps --last',
      'docker ps extra',
      'docker ps --filter nope=1',
      'docker ps --filter abc',
    ]) {
      const block = recorded(FLAGS, command);
      const result = session.run(command);
      expect({ command, lines: result.lines, exitCode: result.exitCode }).toEqual({
        command,
        lines: block.lines,
        exitCode: block.exitCode,
      });
    }
  });

  it('filters by label and by image ID, and shows the newest containers first', () => {
    const { session } = startWeb();
    session.run('docker run -d --name tagged -l team=web nginx:alpine');

    expect(session.run("docker ps --filter label=team=web --format '{{.Names}}'").lines).toEqual([
      'tagged',
    ]);
    expect(session.run("docker ps --filter label=team --format '{{.Names}}'").lines).toEqual([
      'tagged',
    ]);
    expect(session.run("docker ps -n 2 --format '{{.Names}}'").lines).toEqual(['tagged', 'web']);
    const imageId = session.run('docker images -q nginx:alpine').lines[0] ?? '';
    expect(
      session.run(`docker ps --filter ancestor=${imageId} --format '{{.Names}}'`).lines,
    ).toEqual(['tagged', 'web']);
    expect(session.run("docker ps --format '{{.Labels}}'").lines[0]).toContain('team=web');
  });
});
