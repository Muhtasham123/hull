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
    pattern: /^docker (exec|top|stats|inspect|port|system|container prune)/,
    reason: 'these commands are not simulated yet',
  },
  {
    pattern: /hostname$| env$|--env-file/,
    reason: "the container's random host name, or a file the recording host had",
  },
  {
    pattern: /os-release|uname|alpine ps$|tail \/dev\/zero|--restart|rm -f (lim|crash)$/,
    reason: 'programs and restart policies the simulator says it does not support',
  },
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
