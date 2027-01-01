import { readRecordedBlocks } from '../../../../tests/real-output';
import type { RecordedBlock } from '../../../../tests/real-output';
import { LineSession } from '../../testing/line-session';

/*
 * Programs given with a path, and printenv, compared with
 * docs/real-output/22-memory-settings-and-paths.md.
 */

const BLOCKS = readRecordedBlocks('22-memory-settings-and-paths.md');
const IMAGES = [
  'alpine',
  'nginx',
  'nginx:alpine',
  'ubuntu',
  'postgres',
  'postgres:17-alpine',
  'redis',
  'redis:alpine',
];
/** A folder that is known only in part, and a path through a file. Both say so. */
const NOT_SIMULATED = /etc\/nosuch$|passwd\/x$/;

function sessionWithImages(): LineSession {
  const session = new LineSession({ terminalColumns: 200 });
  for (const image of IMAGES) {
    session.run(`docker pull ${image}`);
  }
  return session;
}

/** Container IDs differ from run to run, and without -h they are also the host name. */
function withoutIds(lines: readonly string[]): string[] {
  return lines.map((line) => line.replace(/\b[0-9a-f]{64}\b|(?<=HOSTNAME=)[0-9a-f]{12}$/, 'ID'));
}

function expectAsRecorded(session: LineSession, block: RecordedBlock): void {
  const { lines, exitCode } = session.run(block.command);
  expect({ lines: withoutIds(lines), exitCode }).toEqual({
    lines: withoutIds(block.lines),
    exitCode: block.exitCode,
  });
}

function recordedFor(pattern: RegExp): RecordedBlock[] {
  return BLOCKS.filter(({ command }) => pattern.test(command));
}

describe('a path that leads to no program', () => {
  const runs = recordedFor(
    /^docker run (-d )?--name (path|entry) |^docker run (-w \/etc |--rm )?\S+ \S+$/,
  );

  it.each(runs.filter(({ command }) => !NOT_SIMULATED.test(command)))(
    'says what Docker says: $command',
    (block) => {
      expectAsRecorded(sessionWithImages(), block);
    },
  );

  it('leaves a container that never ran, with the reason and the exit code', () => {
    const session = sessionWithImages();
    session.run('docker run -d --name path alpine /etc');
    for (const command of ['docker start path', 'docker start -a path']) {
      recordedFor(new RegExp(`^${command}$`)).forEach((block) => {
        expectAsRecorded(session, block);
      });
    }
    const state = session.run(
      "docker inspect path --format '{{.State.Status}} {{.State.ExitCode}}'",
    );
    expect(state.lines).toEqual(['created 126']);
  });

  it.each(recordedFor(/^docker exec up /))('fails in docker exec: $command', (block) => {
    const session = sessionWithImages();
    session.run('docker run -d --name up alpine sleep 600');
    expectAsRecorded(session, block);
  });

  it.each(recordedFor(/^docker run \S+ (sh|bash) -c '\/\S+'$/))(
    'is refused by the shell: $command',
    (block) => {
      expectAsRecorded(sessionWithImages(), block);
    },
  );

  it.each(
    recordedFor(/^docker run .*-e \w+=\w+$/).filter(({ command }) => !command.includes('redis')),
  )('reads options after the image name as a program: $command', (block) => {
    const session = sessionWithImages();
    expectAsRecorded(session, block);
    expect(session.run('echo $?').lines).toEqual([String(block.exitCode)]);
  });

  it('says when it does not know the options of a server', () => {
    const session = sessionWithImages();
    for (const line of [
      'docker run redis -e COLOR=blue',
      'docker run -e POSTGRES_PASSWORD=x postgres -c fsync=off',
      'docker run nginx:alpine --name web',
    ]) {
      expect(session.run(line).text).toContain('This simulator does not support');
    }
  });

  it('says that a path through a file is not simulated', () => {
    const result = sessionWithImages().run('docker run alpine /etc/passwd/x');
    expect(result.text).toContain('This simulator does not support `running /etc/passwd/x` yet.');
  });

  it('finds no bash in an alpine image, also with a terminal', () => {
    const session = sessionWithImages();
    const result = session.run('docker run -it alpine bash');
    expect(result.text).toContain('exec: "bash": executable file not found in $PATH');
    expect(result.exitCode).toBe(127);
    expect(session.run('docker run -it alpine /bin/bash').text).toContain(
      'exec: "/bin/bash": stat /bin/bash: no such file or directory',
    );
  });
});

describe('printenv in a container', () => {
  // The recording cannot show the empty line of an empty variable.
  const runs = recordedFor(/^docker run .*(printenv|(?<!alpine) env$)/).filter(
    ({ command }) => !/printenv EMPTY|--env-file/.test(command),
  );

  it.each(runs)('prints what was recorded: $command', (block) => {
    expectAsRecorded(sessionWithImages(), block);
  });

  it('prints an empty line for an empty variable', () => {
    const result = sessionWithImages().run('docker run -e EMPTY= alpine printenv EMPTY');
    expect(result.text).toBe('\n');
    expect(result.exitCode).toBe(0);
  });

  it('works in a shell that the student types in, also after export', () => {
    const session = sessionWithImages();
    session.run('docker run -it -e COLOR=blue alpine');
    expect(session.run('printenv COLOR').lines).toEqual(['blue']);
    expect(session.run('printenv SIZE').exitCode).toBe(1);
    session.run('export SIZE=big');
    expect(session.run('printenv SIZE').lines).toEqual(['big']);
  });
});
