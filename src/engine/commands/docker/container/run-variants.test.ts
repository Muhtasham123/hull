import { readRecordedBlocks } from '../../../../../tests/real-output';
import type { RecordedBlock } from '../../../../../tests/real-output';
import { DockerSession } from '../../../testing/docker-session';
import { RecordedIds } from '../../../testing/recorded-ids';

const CONTAINERS = '08-containers.md';

/**
 * The second half of 08-containers.md runs many small containers. These lines are
 * left out of the replay, each for its reason.
 */
const SKIPPED: readonly { pattern: RegExp; reason: string }[] = [
  { pattern: /^docker ps/, reason: 'the engine also printed IPv6 bindings; ps.test.ts covers ps' },
  {
    pattern: /^docker (top|stats|port|system|container prune)/,
    reason: 'these commands are not simulated yet',
  },
  {
    pattern: /hostname$| env$|--env-file/,
    reason: "the container's random host name, or a file the recording host had",
  },
  {
    pattern: /os-release|tail \/dev\/zero|lim$|psql|redis-cli/,
    reason: 'programs the simulator says it does not support',
  },
  { pattern: /uname/, reason: "the recording host's kernel; uname.test.ts covers it" },
  {
    pattern:
      /^docker run --rm (busybox (ls|echo)|hello-world)|^docker run -d --name (pglatest|cache|cachelatest|ng) |^docker logs (pglatest|cache|cachelatest|ng)$|^docker rm -f pg pg2/,
    reason: 'the recording host already had these images, or printed them at its own time',
  },
  { pattern: /^docker images$/, reason: 'images.test.ts covers docker images' },
];

function isSkipped(block: RecordedBlock): boolean {
  return SKIPPED.some((skip) => skip.pattern.test(block.command));
}

describe('the small containers of 08-containers.md', () => {
  it('prints every recorded line, in order', () => {
    const session = new DockerSession({ terminalColumns: 160 });
    const ids = new RecordedIds();
    for (const image of [
      'nginx:alpine',
      'alpine',
      'ubuntu',
      'busybox',
      'hello-world',
      'postgres:17-alpine',
    ]) {
      session.run(`docker pull ${image}`);
    }
    const blocks = readRecordedBlocks(CONTAINERS);
    const start = blocks.findIndex((block) => block.command === 'docker run alpine sh -c "exit 3"');
    for (const block of blocks.slice(start).filter((candidate) => !isSkipped(candidate))) {
      if (block.command === 'docker logs pg2') {
        // The recording read the logs in the middle of the setup, before its warning.
        session.wait(3000);
      }
      const result = session.run(block.command);
      ids.learnFrom(result.lines.join('\n'), block.lines.join('\n'));
      expect({
        command: block.command,
        lines: result.lines.map((line) => ids.apply(line)),
        exitCode: result.exitCode,
      }).toEqual({ command: block.command, lines: block.lines, exitCode: block.exitCode });
    }
  });
});

describe('docker run with -i in the background', () => {
  it('keeps a shell waiting with -dit or -di, so the container stays up', () => {
    const session = new DockerSession({ terminalColumns: 160 });
    session.run('docker pull alpine');
    const withTerminal = session.run('docker run -dit --name box alpine');
    const withoutTerminal = session.run('docker run -di --name quiet alpine');

    expect(withTerminal.lines).toEqual([expect.stringMatching(/^[0-9a-f]{64}$/)]);
    expect(withoutTerminal.exitCode).toBe(0);
    expect(Object.values(session.machine.containers).map((container) => container.status)).toEqual([
      'running',
      'running',
    ]);
    expect(session.run('docker exec box echo hi').lines).toEqual(['hi']);
  });

  it('says what it does not support about -i and -t', () => {
    const session = new DockerSession({ terminalColumns: 160 });
    session.run('docker pull alpine');
    for (const line of [
      'docker run -di alpine cat',
      'docker run -i alpine',
      'docker run -t alpine',
      'docker run -dt alpine',
    ]) {
      expect(session.run(line).lines[0]).toMatch(/^This simulator does not support/);
    }
  });
});
