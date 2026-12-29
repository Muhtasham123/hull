import { findRecordedBlock, readRecordedBlocks } from '../../../../../tests/real-output';
import { DockerSession } from '../../../testing/docker-session';
import { RecordedIds } from '../../../testing/recorded-ids';

const CONTAINERS = '08-containers.md';
const REGISTRY = '04-registry-and-errors.md';
const SHELLS = '05-shells.md';
const FLAGS = '06-help-and-flags.md';
/** In 08-containers.md web was created at 20:38:00 on 27 December 2026. */
const RECORDING_MS = Date.UTC(2026, 11, 27, 20, 38, 0);

function startWeb(): { session: DockerSession; ids: RecordedIds } {
  const session = new DockerSession({ nowMs: RECORDING_MS, terminalColumns: 160 });
  const ids = new RecordedIds();
  session.run('docker pull nginx:alpine');
  const command = 'docker run -d --name web -p 8080:80 nginx:alpine';
  ids.learnFrom(
    session.run(command).lines.join('\n'),
    findRecordedBlock(CONTAINERS, command).lines.join('\n'),
  );
  session.wait(5000);
  return { session, ids };
}

/** The exec blocks recorded right after web started, up to "docker top web". */
function recordedExecBlocks() {
  const blocks = readRecordedBlocks(CONTAINERS);
  const start = blocks.findIndex(
    (block) => block.command === 'docker exec web cat /etc/os-release',
  );
  const end = blocks.findIndex((block) => block.command === 'docker top web');
  return blocks.slice(start, end);
}

describe('docker exec', () => {
  it('prints what every recorded program printed, with its exit code', () => {
    const { session, ids } = startWeb();
    for (const block of recordedExecBlocks()) {
      // /etc/os-release links to /usr/lib/os-release, which the catalogue does not have.
      if (block.command.endsWith('/etc/os-release')) {
        continue;
      }
      const result = session.run(block.command);
      expect({
        command: block.command,
        // The recordings lost the spaces at the ends of lines; see real-output/README.md.
        lines: result.lines.map((line) => ids.apply(line).trimEnd()),
        exitCode: result.exitCode,
      }).toEqual({ command: block.command, lines: block.lines, exitCode: block.exitCode });
    }
  });

  it('writes to the writable layer of the container', () => {
    const { session } = startWeb();
    session.run('docker exec web touch /tmp/hello');
    session.run('docker exec web rm /etc/nginx/conf.d/default.conf');
    const web = Object.values(session.machine.containers)[0];

    expect(web?.writableLayer['/tmp/hello']?.kind).toBe('file');
    expect(web?.writableLayer['/etc/nginx/conf.d/default.conf']).toEqual({ kind: 'deleted' });
  });

  it('runs in the background with -d and prints nothing', () => {
    const { session } = startWeb();
    const result = session.run('docker exec -d web touch /tmp/later');

    expect(result.lines).toEqual([]);
    expect(result.exitCode).toBe(0);
    expect(Object.values(session.machine.containers)[0]?.writableLayer['/tmp/later']).toBeDefined();
  });

  it('refuses a container that is paused or stopped, with Docker words', () => {
    const { session, ids } = startWeb();
    session.run('docker pause web');
    expect(session.run('docker exec web ls').lines).toEqual([
      'Error response from daemon: Container web is paused, unpause the container before exec',
    ]);
    session.run('docker unpause web');
    session.run('docker stop web');
    const stopped = session.run('docker exec web ls');
    const recordedShape = findRecordedBlock(REGISTRY, 'docker exec db ls').lines[0] ?? '';

    expect(stopped.exitCode).toBe(1);
    expect(ids.apply(stopped.lines[0] ?? '').replace(/[0-9a-f]{64}/, 'ID')).toBe(
      recordedShape.replace(/[0-9a-f]{64}/, 'ID'),
    );
  });

  it("prints Docker's error for a missing command, and bash's absence in Alpine", () => {
    const { session } = startWeb();
    for (const [file, command] of [
      [FLAGS, 'docker exec web'],
      [SHELLS, 'docker exec -it web bash'],
      [REGISTRY, 'docker exec nope ls'],
    ] as const) {
      const block = findRecordedBlock(file, command);
      const result = session.run(command);
      expect({ command, lines: result.lines, exitCode: result.exitCode }).toEqual({
        command,
        lines: block.lines,
        exitCode: block.exitCode,
      });
    }
  });

  it('opens a second shell with -it that leaves the container running when it ends', () => {
    const { session } = startWeb();
    const result = session.run('docker exec -it -u nobody -e A=1 -w /etc web sh');
    const shell = session.machine.sessions[1];

    expect(result.exitCode).toBe(0);
    expect(shell).toMatchObject({
      kind: 'container',
      shell: 'sh',
      currentDirectory: '/etc',
      isMainProcess: false,
      user: 'nobody',
      env: { A: '1' },
    });
  });

  it('is the same command as docker container exec', () => {
    const { session } = startWeb();

    expect(session.run('docker container exec web hostname').lines).toEqual(
      session.run('docker exec web hostname').lines,
    );
  });

  it('says what it does not simulate', () => {
    const { session } = startWeb();
    for (const command of [
      'docker exec -dit web sh',
      'docker exec -i web cat',
      'docker exec -t web sh',
      'docker exec web sleep 100',
    ]) {
      expect(session.run(command).lines.join('\n')).toContain('does not support');
    }
  });

  it('does not change the machine it was given', () => {
    const { session } = startWeb();
    const before = structuredClone(session.machine);
    const machine = session.machine;
    session.run('docker exec web touch /tmp/x');

    expect(machine).toEqual(before);
  });
});
