import { findRecordedBlock, readRecordedBlocks } from '../../../../../tests/real-output';
import type { RecordedBlock } from '../../../../../tests/real-output';
import { DockerSession, wrapAt } from '../../../testing/docker-session';
import { RecordedIds } from '../../../testing/recorded-ids';

const FIRST = '01-images-containers-volumes-networks.md';
const IMAGES = '07-images.md';
const COLUMNS = 160;
/** File 07 was recorded on this day: "alpine:latest", made on 16 December, is "11 days ago". */
const IMAGES_RECORDING_MS = Date.UTC(2026, 11, 27, 18, 0, 0);
/** The images of file 07, pulled in the recorded order before the lists. */
const CATALOGUE_PULLS = [
  'hello-world',
  'alpine',
  'nginx:alpine',
  'alpine:3.24',
  'nginx',
  'redis:alpine',
  'redis',
  'busybox',
  'ubuntu',
  'ubuntu:24.04',
  'postgres',
  'postgres:17-alpine',
];
/** A recorded line runs "$(cat /home/student/alpine-id)", which held the ID of alpine. */
const ALPINE_ID = 'sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e';

function sessionWithEveryImage(): DockerSession {
  const session = new DockerSession({ nowMs: IMAGES_RECORDING_MS, terminalColumns: COLUMNS });
  for (const name of CATALOGUE_PULLS) {
    session.run(`docker pull ${name}`);
  }
  return session;
}

/**
 * Pulls finish their layers in a different order on each real run, so their lines are
 * compared as a set. Every other block must match line by line.
 */
function expectBlock(session: DockerSession, block: RecordedBlock, isTerminal = true): void {
  const command = block.command.replace('$(cat /home/student/alpine-id)', ALPINE_ID);
  const result = session.run(command, { isTerminal });
  const isPull = command.startsWith('docker pull');
  const arrange = (lines: readonly string[]) => (isPull ? [...lines].sort() : [...lines]);
  expect({ command, lines: arrange(result.lines), exitCode: result.exitCode }).toEqual({
    command,
    lines: arrange(block.lines),
    exitCode: block.exitCode,
  });
}

function blocksBetween(firstCommand: string, endCommand: string, from = 0): RecordedBlock[] {
  const blocks = readRecordedBlocks(IMAGES);
  const start = blocks.findIndex((block, index) => index >= from && block.command === firstCommand);
  const end = blocks.findIndex((block, index) => index > start && block.command === endCommand);
  if (start === -1 || end === -1) {
    throw new Error(`No recording from "${firstCommand}" to "${endCommand}".`);
  }
  return blocks.slice(start, end);
}

describe('docker images', () => {
  it('lists every image in each recorded way', () => {
    const session = sessionWithEveryImage();
    const blocks = blocksBetween('docker images', 'docker history hello-world');
    let plainListCount = 0;
    for (const block of blocks) {
      // A pipe needs the shell, which has its own tests.
      if (block.command.includes('|')) {
        continue;
      }
      if (block.command === 'docker images') {
        plainListCount += 1;
      }
      // The second plain "docker images" ran without a terminal, so it has no legend.
      expectBlock(session, block, !(block.command === 'docker images' && plainListCount === 2));
    }
  });

  it('marks an image a container uses', () => {
    const session = new DockerSession({ terminalColumns: COLUMNS });
    for (const name of ['alpine', 'hello-world', 'nginx:alpine', 'redis:alpine']) {
      session.run(`docker pull ${name}`);
    }
    session.run('docker run -d --name web -p 8080:80 nginx:alpine');
    const recorded = readRecordedBlocks(FIRST).filter((block) => block.command === 'docker images');
    const inUse = recorded.find((block) => block.lines.some((line) => line.endsWith(' U')));
    if (inUse === undefined) {
      throw new Error('No recorded list with an image in use.');
    }
    expectBlock(session, inUse);
  });

  it('prints the plain marker to a pipe and aligns the legend to a narrow terminal', () => {
    const session = new DockerSession();
    session.run('docker pull nginx:alpine');
    session.run('docker run -d --name web nginx:alpine');
    expect(session.run('docker images', { isTerminal: false }).lines).toEqual([
      'IMAGE          ID             DISK USAGE   CONTENT SIZE   EXTRA',
      'nginx:alpine   25a0ee122bb0        103MB         29.7MB   U',
    ]);
    const legend = session.run('docker images').lines[0] ?? '';
    expect(legend).toHaveLength(80);
    expect(legend.trimStart()).toBe('i Info →   U  In Use');
  });

  it('drops columns a narrow terminal has no room for', () => {
    const session = new DockerSession({ terminalColumns: 40 });
    session.run('docker pull alpine');
    // Docker keeps a name column of at least 12, so CONTENT SIZE and EXTRA go, and the
    // name, which is longer than 12, gets a line of its own.
    expect(session.run('docker images').lines.slice(1)).toEqual([
      'IMAGE          ID             DISK USAGE',
      'alpine:latest',
      '               deacde40308b       13.1MB',
    ]);
  });

  it('puts a name that is too long for the column on a line of its own', () => {
    const session = new DockerSession();
    session.run('docker pull alpine');
    session.run('docker tag alpine a-very-long-repository-name-for-lessons:v1');
    // At 80 columns the other columns leave 29 for the names.
    const values = '   deacde40308b       13.1MB         3.97MB';
    expect(session.run('docker images').lines.slice(2)).toEqual([
      'a-very-long-repository-name-for-lessons:v1',
      ' '.repeat(29) + values,
      'alpine:latest'.padEnd(29) + values,
    ]);
  });

  it('says what it cannot list yet', () => {
    const session = sessionWithEveryImage();
    expect(session.run('docker images --filter label=a=b').stderr[0]).toContain('does not support');
    expect(session.run('docker images --filter reference=[ab]*').stderr[0]).toContain(
      'does not support',
    );
    session.run('docker tag alpine mine:v1');
    expect(session.run('docker images --digests').stderr[0]).toContain('does not support');
  });

  it('puts every name of an image above its platforms', () => {
    const session = sessionWithEveryImage();
    session.run('docker tag busybox busybox:mine');
    expect(session.run('docker images --tree busybox').lines.slice(2, 4)).toEqual([
      'busybox:latest',
      expect.stringMatching(/^busybox:mine +[0-9a-f]{12}/),
    ]);
  });

  it('matches names with a pattern', () => {
    const session = sessionWithEveryImage();
    expect(session.run("docker images --format '{{.Repository}}:{{.Tag}}' 'redi?'").lines).toEqual([
      'redis:latest',
      'redis:alpine',
    ]);
    expect(session.run("docker images --format '{{.Repository}}:{{.Tag}}' 'post*'").lines).toEqual([
      'postgres:latest',
      'postgres:17-alpine',
    ]);
  });

  it('formats rows with a template and as JSON', () => {
    const session = sessionWithEveryImage();
    const block = findRecordedBlock(
      IMAGES,
      `for i in hello-world alpine alpine:3.24 nginx:alpine nginx redis:alpine redis busybox ubuntu ubuntu:24.04 postgres postgres:17-alpine; do echo "=== $i"; docker images --no-trunc --digests --format '{{json .}}' "$i"; done`,
    );
    const lines: string[] = [];
    for (const name of [
      'hello-world',
      'alpine',
      'alpine:3.24',
      'nginx:alpine',
      'nginx',
      'redis:alpine',
      'redis',
      'busybox',
      'ubuntu',
      'ubuntu:24.04',
      'postgres',
      'postgres:17-alpine',
    ]) {
      lines.push(`=== ${name}`);
      lines.push(
        ...session.run(`docker images --no-trunc --digests --format '{{json .}}' ${name}`).lines,
      );
    }
    expect(lines).toEqual(block.lines);
    expect(session.run('docker images --format json hello-world').lines).toEqual([
      block.lines[1]?.replace(
        '"ID":"sha256:8c1bdbe92e92a6c632bd8ece95b3547a40c7607df1e44fd91f649a030a4abdd1"',
        '"ID":"8c1bdbe92e92"',
      ),
    ]);
  });
});

describe('docker tag and docker rmi', () => {
  it('tags, untags and removes images as recorded', () => {
    const session = sessionWithEveryImage();
    // The prune that follows deletes digests the recordings do not explain, so it is not simulated.
    for (const block of blocksBetween(
      'docker tag alpine myuser/alpine:v1',
      'docker image prune -f',
    )) {
      expectBlock(session, block);
    }
  });

  it('removes an image once its container is gone', () => {
    const session = sessionWithEveryImage();
    // The last four blocks: "rmi" with no container, then "rm web", "rmi" and "rmi" again.
    const [removal, ...afterContainer] = readRecordedBlocks(IMAGES).slice(-4);
    if (removal === undefined) {
      throw new Error('The removal after the container is not recorded.');
    }
    expectBlock(session, removal);
    session.run('docker pull nginx:alpine');
    session.run('docker run -d --name web nginx:alpine');
    session.run('docker stop web');
    for (const block of afterContainer) {
      expectBlock(session, block);
    }
  });

  it('refuses to remove an image a container uses', () => {
    const session = new DockerSession({ terminalColumns: COLUMNS });
    const ids = new RecordedIds();
    session.run('docker pull nginx:alpine');
    const run = session.run('docker run -d --name web -p 8080:80 nginx:alpine');
    ids.learnFrom(
      run.lines.join('\n'),
      findRecordedBlock(FIRST, 'docker run -d --name web -p 8080:80 nginx:alpine').lines.join('\n'),
    );
    const block = findRecordedBlock(FIRST, 'docker rmi nginx:alpine');
    const result = session.run(block.command);
    expect({
      lines: wrapAt(result.lines, COLUMNS).map((line) => ids.apply(line)),
      exitCode: result.exitCode,
    }).toEqual({ lines: block.lines, exitCode: block.exitCode });
    expect(session.run('docker rmi -f nginx:alpine').lines).toEqual(['Untagged: nginx:alpine']);
    expect(session.run('docker ps').lines[1]).toMatch(/^[0-9a-f]{12} {3}[0-9a-f]{12} /);
  });

  it('checks both names before it tags', () => {
    const session = new DockerSession();
    expect(session.run('docker tag Alpine x').lines).toEqual([
      'error parsing reference: "Alpine" is not a valid repository/tag: invalid reference format: repository name (library/Alpine) must be lowercase',
    ]);
    expect(session.run('docker tag alpine x').lines).toEqual([
      'Error response from daemon: No such image: alpine:latest',
    ]);
  });
});
