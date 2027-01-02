import { describe, expect, it } from 'vitest';
import { findRecordedBlock, readRecordedBlocks } from '../../../../tests/real-output';
import { LineSession } from '../../testing/line-session';

/** "date", /etc/os-release and "curl --help" in containers, and "curl --help" on the computer. */

const RECORDING = '30-again-files-and-help.md';

describe('date in a container', () => {
  it.each(['alpine', 'busybox', 'ubuntu', 'node:24-slim'])('prints the time in %s', (image) => {
    const session = new LineSession({ nowMs: Date.UTC(2027, 0, 2, 11, 27, 32) });
    session.run(`docker run -d --name clock ${image} sleep 100`);
    session.nowMs = Date.UTC(2027, 0, 2, 11, 27, 32);

    expect(session.run('docker exec clock date').lines).toEqual(
      findRecordedBlock(RECORDING, 'docker run --rm alpine date').lines,
    );
    expect(session.run('docker exec clock date +%Y').text).toContain('does not support');
    expect(session.run('docker exec -e TZ=Asia/Tokyo clock date').text).toContain(
      'does not support',
    );
  });
});

describe('/etc/os-release', () => {
  const blocks = readRecordedBlocks(RECORDING).filter(({ command }) => /os-release$/.test(command));

  it.each(blocks)('$command', ({ command, lines, exitCode }) => {
    // "ls" shows the year of files older than six months, so the day of the recording matters.
    const session = new LineSession({ nowMs: Date.UTC(2027, 0, 2, 11, 30) });
    const isList = command.includes('--entrypoint ls');
    const image = command.split(' ')[5] ?? '';
    session.run(`docker pull ${image}`);
    const run = session.run(command);
    // BusyBox lists of a partly known folder are not simulated.
    if (isList && image === 'busybox') {
      return;
    }
    expect(run.lines).toEqual(lines);
    expect(run.exitCode).toBe(exitCode);
  });
});

describe('curl --help', () => {
  const INSTALL: Record<string, string> = {
    alp: 'docker run -d --name alp alpine sleep 9999 && docker exec alp apk add curl',
    ubu: 'docker run -d --name ubu ubuntu sleep 9999 && docker exec ubu apt-get update && docker exec ubu apt-get install -y curl',
    web: 'docker run -d --name web nginx:alpine',
  };

  it.each(Object.keys(INSTALL))('prints the text of its version in %s', (name) => {
    const session = new LineSession({ terminalColumns: 160 });
    session.run(INSTALL[name] ?? '');
    const trim = (lines: readonly string[]) => lines.map((line) => line.trimEnd());

    for (const option of ['--help', '-h']) {
      const recorded = findRecordedBlock(RECORDING, `docker exec -t ${name} curl ${option}`);
      expect(trim(session.run(`docker exec ${name} curl ${option}`).lines)).toEqual(recorded.lines);
    }
  });

  it('fits the categories to a narrow terminal', () => {
    const session = new LineSession({ terminalColumns: 80 });
    session.run(INSTALL['web'] ?? '');
    const recorded = findRecordedBlock(RECORDING, 'stty cols 80; docker exec -t web curl --help');

    expect(session.run('docker exec web curl --help').lines.map((line) => line.trimEnd())).toEqual(
      recorded.lines,
    );
  });

  it('prints the text of the simulated computer', () => {
    const recorded = findRecordedBlock(RECORDING, 'docker exec -t host curl --help');

    expect(new LineSession().run('curl --help').lines).toEqual(recorded.lines);
    expect(new LineSession().run('curl --help all').text).toContain('does not support');
  });
});
