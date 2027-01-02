import { describe, expect, it } from 'vitest';
import { normalisePlainBuild, withHostFiles } from '../../../tests/build-output';
import { readRecordedBlocks } from '../../../tests/real-output';
import { LineSession } from '../testing/line-session';

/** A second build with the same tag, and a file where a folder should be. */

const RECORDING = '30-again-files-and-help.md';

function createSession(files: Readonly<Record<string, string>>): LineSession {
  const session = new LineSession({ terminalColumns: 160 });
  session.machine = withHostFiles(session.machine, files);
  session.run('docker pull alpine');
  return session;
}

/** Without IDs, times and the images that only the recording computer had. */
function normalise(lines: readonly string[]): string[] {
  return lines
    .filter(
      (line) =>
        line !== '' &&
        !/^(?:alpine|busybox|golang|nginx|node|postgres|python|redis|ubuntu):/.test(line),
    )
    .map((line) =>
      line
        .replace(/\b[0-9a-f]{64}\b/g, 'DIGEST')
        .replace(/\b[0-9a-f]{12}\b/g, 'ID')
        .replace(/\S+ seconds? ago|Less than .* ago/g, 'AGO')
        .replace(/Up (?:\d+|Less than a) \w+/, 'UP')
        .replace(/ {2,}/g, '  ')
        .trimEnd(),
    );
}

describe('building again while a container uses the image', () => {
  const session = createSession({
    Dockerfile: 'FROM alpine\nCOPY a.txt /a.txt\nCMD ["sleep", "1000"]\n',
    'a.txt': 'one\n',
  });
  /** The simulator has no "stty", and these depend on other images or were not built. */
  const LEFT_OUT = /prune -a|system df|ps -s|commit|snap:1|docker cp|docker logs/;
  const blocks = readRecordedBlocks(RECORDING);
  const end = blocks.findIndex(({ command }) => command.startsWith('cat FileThenWorkdir'));
  let builds = 0;
  const played = blocks.slice(0, end).flatMap((block) => {
    if (LEFT_OUT.test(block.command)) {
      return [];
    }
    if (block.command.startsWith('docker build')) {
      builds += 1;
      const text = { 2: 'two', 3: 'three' }[builds];
      session.run(text === undefined ? 'true' : `echo ${text} > a.txt`);
      const id = session.run("docker image inspect web:1 --format '{{.Id}}'").lines[0] ?? '';
      // The recording keeps the ID of the very first image.
      session.run(builds === 2 ? `echo ${id} > old.txt` : 'true');
    }
    return [{ ...block, run: session.run(block.command) }];
  });

  it.each(played)('$command', ({ lines, exitCode, run }) => {
    expect(normalise(run.lines)).toEqual(normalise(lines));
    expect(run.exitCode).toBe(exitCode);
  });

  it('keeps the image only as long as the container', () => {
    expect(session.machine.detachedImages).toEqual({});
  });

  it('says that it cannot commit such a container', () => {
    session.run('docker run -d --name late web:1');
    session.run('docker build -q -t web:1 .');

    expect(Object.keys(session.machine.detachedImages)).toHaveLength(1);
    expect(session.run('docker commit late snap:1').text).toContain('does not support');
  });

  it('keeps an image that has another name too', () => {
    session.run('docker tag web:1 web:old');
    session.run('docker build -q -t web:1 .');

    expect(session.run('docker run --rm web:old cat /a.txt').lines).toEqual(['three']);
  });
});

describe('a file where a folder should be', () => {
  const builds = readRecordedBlocks(RECORDING).filter(({ command }) => /^cat \w+;/.test(command));
  const files = Object.fromEntries(
    builds.map(({ command, lines }) => {
      const name = /^cat (\w+);/.exec(command)?.[1] ?? '';
      const length = lines.findIndex((line) => line.startsWith('#0 '));
      return [name, `${lines.slice(0, length).join('\n')}\n`];
    }),
  );
  const session = createSession({
    ...files,
    'a.txt': 'four\n',
    'server.js': 'console.log("hi")\n',
    'src/x.txt': 'x\n',
  });
  const played = builds
    .filter(({ command }) => !command.includes('FileThenTwo'))
    .map((block) => ({ ...block, run: session.run(block.command) }));

  /** The excerpt ends with an empty line of the file, and a mode differs by computer. */
  const compare = (lines: readonly string[]) =>
    normalisePlainBuild(lines).filter((line) => !line.includes('TIME -rw'));

  it.each(played)('$command', ({ lines, exitCode, run }) => {
    expect(compare(run.lines)).toEqual(compare(lines));
    expect(run.exitCode).toBe(exitCode);
  });

  it('says that it cannot copy two files onto a file', () => {
    expect(session.run('docker build -f FileThenTwo .').text).toContain('does not support');
  });
});
