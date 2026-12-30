import { readRecordedBlocks } from '../../../../../tests/real-output';
import type { RecordedBlock } from '../../../../../tests/real-output';
import { DockerSession, withoutHints, wrapAt } from '../../../testing/docker-session';
import { RecordedIds } from '../../../testing/recorded-ids';

const FIRST = '01-images-containers-volumes-networks.md';
const COLUMNS = 160;
/** The first recording printed its nginx logs at 16:32:35 on 27 December 2026. */
const RECORDING_MS = Date.UTC(2026, 11, 27, 16, 32, 34);

function blockAt(fileName: string, command: string, index = 0): RecordedBlock {
  const block = readRecordedBlocks(fileName).filter((candidate) => candidate.command === command)[
    index
  ];
  if (block === undefined) {
    throw new Error(`No recording ${String(index)} of ${command}`);
  }
  return block;
}

function expectBlock(session: DockerSession, ids: RecordedIds, block: RecordedBlock): void {
  const result = session.run(block.command);
  const printed = withoutHints(result.lines);
  // A wrapped line was one line on the real screen, so IDs are matched across them.
  const recordedText = block.lines
    .map((line) => (line.length === COLUMNS ? line : `${line}\n`))
    .join('');
  ids.learnFrom(printed.join('\n'), recordedText);
  const lines = wrapAt(
    printed.map((line) => ids.apply(line)),
    COLUMNS,
  );
  expect({ lines, exitCode: result.exitCode }).toEqual({
    lines: block.lines,
    exitCode: block.exitCode,
  });
}

describe('docker run', () => {
  it('starts nginx with a published port and refuses the same name and port', () => {
    const session = new DockerSession({ nowMs: RECORDING_MS });
    const ids = new RecordedIds();
    session.run('docker pull nginx:alpine');
    expectBlock(session, ids, blockAt(FIRST, 'docker run -d --name web -p 8080:80 nginx:alpine'));
    session.wait(1500);
    expectBlock(session, ids, blockAt(FIRST, 'docker ps'));
    expectBlock(session, ids, blockAt(FIRST, 'docker run -d --name web nginx:alpine'));
    expectBlock(session, ids, blockAt(FIRST, 'docker run -d --name web2 -p 8080:80 nginx:alpine'));
    session.wait(1200);
    expectBlock(session, ids, blockAt(FIRST, 'docker ps -a'));
  });

  it('says how to go on when a port is taken, with a port that is free', () => {
    const session = new DockerSession();
    session.run('docker run -d --name web -p 8080:80 nginx');
    session.run('docker run -d --name other -p 8081:80 nginx');
    const refused = session.run('docker run -d --name second -p 8080:80 nginx');
    expect(refused.stderr.slice(-2)).toEqual([
      "Run 'docker run --help' for more information",
      'hint: web uses port 8080. Choose another number before the colon, as in -p 8082:80, or remove web first.',
    ]);
    session.run('docker rm second');
    expect(session.run('docker run -d --name second -p 8082:80 nginx').exitCode).toBe(0);
  });
});
