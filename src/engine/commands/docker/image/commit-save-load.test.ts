import { describe, expect, it } from 'vitest';
import { readRecordedFiles, withHostFiles } from '../../../../../tests/build-output';
import { readRecordedBlocks } from '../../../../../tests/real-output';
import { assertMachineIsValid } from '../../../testing/assert-machine-is-valid';
import { LineSession } from '../../../testing/line-session';

/** "docker commit", "save" and "load". Recorded in docs/real-output/26-built-images.md. */

const RECORDING = '26-built-images.md';

function createSession(...setup: string[]): LineSession {
  const session = new LineSession({ terminalColumns: 160 });
  session.machine = withHostFiles(session.machine, readRecordedFiles(RECORDING, ['last/One']));
  for (const line of ['cd last', ...setup]) {
    expect(session.run(line).exitCode).toBe(0);
  }
  return session;
}

/** Times, IDs and the last digits of sizes differ in every run. */
function normalise(lines: readonly string[]): string[] {
  return lines.map((line) =>
    line
      .replace(/\b[0-9a-f]{64}\b/g, 'DIGEST')
      .replace(/\b[0-9a-f]{12}\b/g, 'ID')
      .replace(/^[a-z0-9]{12} (?= +(?:regular|source))/, 'CACHE ')
      .replace(/(?:\d+|About a|Less than a) (?:second|minute)s? ago/g, 'AGO')
      .replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/, 'TIME')
      .replace(/("[Ss]ize": )\d+/, '$1SIZE')
      .replace(/[A-Z][a-z]{2} +\d+ \d\d:\d\d/, 'DATE')
      .replace(/ {2,}/g, '  ')
      .trimEnd(),
  );
}

/** What the simulator leaves out of "inspect": docs/real-output/README.md, oddity 6. */
function withoutMetadata(lines: readonly string[]): string[] {
  const start = lines.findIndex((line) => line.includes('"Metadata": {'));
  return start === -1 ? [...lines] : [...lines.slice(0, start), ...lines.slice(start + 3)];
}

/** Lines the simulator does not know, and what keeps the machine the same as the real one. */
const PLAYED_INSTEAD = new Map([
  [`docker commit --change 'CMD ["ls"]' c2 three`, 'docker commit c2 three'],
  ['docker save -o /work alpine', 'docker save -o /home alpine'],
  ['docker save one alpine | docker load', 'docker load -i both.tar'],
]);

/** Compared further down, because a few numbers are near and not exact. */
const COMPARED_ELSEWHERE = ['docker system df -v', 'docker image prune -f', 'ls -l'];

describe('commit, save and load', () => {
  const session = createSession('docker pull alpine', 'docker build -t one -f One .');
  const blocks = readRecordedBlocks(RECORDING);
  const start = blocks.findIndex(({ command }) => command.includes('rm /etc/motd'));
  const played = blocks.slice(start).map((block) => {
    const line = PLAYED_INSTEAD.get(block.command) ?? block.command.replace('pull -q', 'pull');
    const run = session.run(line);
    assertMachineIsValid(session.machine);
    session.wait(2000);
    return { ...block, run };
  });

  it('plays the whole recording', () => {
    expect(played.length).toBeGreaterThan(50);
  });

  const compared = played.filter(
    ({ command }) =>
      !command.startsWith('docker pull') &&
      !COMPARED_ELSEWHERE.some((start) => command.startsWith(start)),
  );

  it.each(compared)('$command', ({ lines, exitCode, run }) => {
    expect(normalise(run.lines)).toEqual(normalise(withoutMetadata(lines)));
    expect(run.exitCode).toBe(exitCode);
  });

  const archives = played
    .filter(({ command }) => command.startsWith('ls -l'))
    .flatMap(({ lines, run }) =>
      lines.map((line, index) => ({ recorded: line, simulated: run.lines[index] ?? '' })),
    );

  it.each(archives)('writes a file as large as the real one: $recorded', (row) => {
    const [recorded, simulated] = [row.recorded, row.simulated].map((line) => line.split(/ +/));
    expect(simulated?.[0]).toBe(recorded?.[0]);
    expect(simulated?.at(-1)).toBe(recorded?.at(-1));
    const sizes = [recorded, simulated].map((words) => Number(words?.[4]));
    expect(Math.abs((sizes[0] ?? 0) - (sizes[1] ?? 0))).toBeLessThan(6000);
  });

  const prunes = played.filter(({ command }) => command === 'docker image prune -f');

  it.each(prunes)('removes unnamed images: $lines', ({ lines, run }) => {
    const withoutTotal = (all: readonly string[]) => normalise(all).slice(0, -1).sort();
    expect(withoutTotal(run.lines)).toEqual(withoutTotal(lines));
  });
});

describe('the first recording of commit, save and load', () => {
  const session = createSession('docker pull alpine', 'docker run -d --name c1 alpine sleep 1000');
  const blocks = readRecordedBlocks(RECORDING);
  const start = blocks.findIndex(({ command }) => command.includes("'echo note > /note.txt'"));
  const end = blocks.findIndex(({ command }) => command === 'docker load -q -i a.tar');
  // The machine of the recording had many more images, and "<" and ">" are tested below.
  const isLeftOut = (command: string): boolean =>
    command === 'docker images' || command.startsWith('ls') || /(?:load <|alpine >)/.test(command);
  const played = blocks
    .slice(start, end + 1)
    .filter(({ command }) => !isLeftOut(command))
    .map((block) => ({ ...block, run: session.run(block.command) }));

  it.each(played)('$command', ({ lines, exitCode, run }) => {
    expect(normalise(run.lines)).toEqual(normalise(withoutMetadata(lines)));
    expect(run.exitCode).toBe(exitCode);
  });
});

describe('docker commit', () => {
  it('keeps the files of the container', () => {
    const session = createSession('docker pull alpine');
    session.run("docker run --name c1 alpine sh -c 'echo a > /a'");
    session.run('docker commit c1 copy');
    expect(session.run('docker run --rm copy cat /a').text).toBe('a\n');
  });

  it('keeps a program that was installed in the container', () => {
    const session = createSession('docker pull alpine');
    session.run('docker run --name c1 alpine apk add curl');
    session.run('docker commit c1 tools');
    expect(session.run('docker run --rm tools curl --version').exitCode).toBe(0);
  });

  it('keeps the web server of the image below', () => {
    const session = createSession('docker pull nginx:alpine');
    session.run('docker run -d --name web nginx:alpine');
    session.run("docker exec web sh -c 'echo Hello > /usr/share/nginx/html/index.html'");
    session.run('docker commit web site');
    session.run('docker run -d --name site -p 8080:80 site');
    session.wait(2000);
    expect(session.run('curl -s localhost:8080').text).toBe('Hello\n');
  });

  it('can be the base of a build', () => {
    const session = createSession('docker pull alpine');
    session.run("docker run --name c1 alpine sh -c 'echo a > /a'");
    session.run('docker commit c1 base');
    session.run("printf 'FROM base\\nRUN cat /a > /b\\n' > Two");
    expect(session.run('docker build -t two -f Two .').exitCode).toBe(0);
    expect(session.run('docker run --rm two cat /b').text).toBe('a\n');
  });

  it('says honestly which options it does not have', () => {
    const session = createSession('docker run --name c1 alpine');
    for (const option of ['--no-pause', "--change 'CMD ls'"]) {
      expect(session.run(`docker commit ${option} c1 x`).text).toContain('simulator');
    }
  });
});

describe('docker save and load', () => {
  it('says honestly that archives do not go through a pipe or ">"', () => {
    const session = createSession('docker pull alpine');
    for (const line of ['docker save alpine > a.tar', 'docker save alpine | docker load']) {
      expect(session.run(line).text).toContain('simulator');
    }
  });

  it('gives back an image that runs, after everything else of it is gone', () => {
    const session = createSession('docker build -t one -f One .', 'docker save -o one.tar one');
    session.run('docker rmi one');
    session.run('docker builder prune -af');
    session.run('docker load -i one.tar');
    assertMachineIsValid(session.machine);
    expect(session.run('docker run --rm one cat /one').text).toBe('one\n');
  });

  it('keeps the archive when it is copied', () => {
    const session = createSession('docker pull alpine', 'docker save -o a.tar alpine');
    session.run('cp a.tar b.tar');
    session.run('docker rmi alpine');
    expect(session.run('docker load -i b.tar').text).toBe('Loaded image: alpine:latest\n');
  });

  it('leaves a valid machine after Ctrl+C', () => {
    const session = createSession('docker pull alpine');
    session.runUntil('docker save -o a.tar alpine', '');
    session.pressControlC();
    assertMachineIsValid(session.machine);
  });
});
