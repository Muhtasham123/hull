import { readRecordedBlocks } from '../../../../../tests/real-output';
import type { RecordedBlock } from '../../../../../tests/real-output';
import { DockerSession, withoutHints } from '../../../testing/docker-session';
import { RecordedIds } from '../../../testing/recorded-ids';

const CONTAINERS = '08-containers.md';

/** File 08 keeps long lines whole, unlike file 01, which wrapped them at 160 columns. */
function expectBlock(session: DockerSession, ids: RecordedIds, block: RecordedBlock): void {
  const result = session.run(block.command);
  ids.learnFrom(result.lines.join('\n'), block.lines.join('\n'));
  expect({
    command: block.command,
    lines: withoutHints(result.lines).map((line) => ids.apply(line)),
    exitCode: result.exitCode,
  }).toEqual({ command: block.command, lines: block.lines, exitCode: block.exitCode });
}

/**
 * Lists of containers carry the IPv6 bindings the simulated host does not have, logs
 * come from a host with 2 CPUs instead of 4, and exec has its own tests.
 */
const SKIPPED = /^docker (ps|logs web2|exec|kill -s HUP|logs --tail)/;

describe('the life cycle of containers in 08-containers.md', () => {
  it('prints every recorded line, in order', () => {
    const session = new DockerSession();
    const ids = new RecordedIds();
    session.run('docker pull nginx:alpine');
    session.run('docker pull alpine');
    const blocks = readRecordedBlocks(CONTAINERS);
    const first = blocks.find(
      (block) => block.command === 'docker run -d --name web -p 8080:80 nginx:alpine',
    );
    if (first === undefined) {
      throw new Error('The first run of web is not recorded.');
    }
    expectBlock(session, ids, first);
    const start = blocks.findIndex(
      (block) => block.command === 'docker run -d --name web nginx:alpine',
    );
    const end = blocks.findIndex((block) => block.command === 'docker logs --tail 12 web');
    for (const block of blocks.slice(start, end)) {
      if (!SKIPPED.test(block.command)) {
        expectBlock(session, ids, block);
      }
    }
  });
});
