import { describe, expect, it } from 'vitest';
import {
  normaliseBuild,
  normalisePlainBuild,
  readRecordedFiles,
  withHostFiles,
} from '../../../tests/build-output';
import { findRecordedBlock, readRecordedBlocks } from '../../../tests/real-output';
import type { LineRun } from '../testing/line-session';
import { LineSession } from '../testing/line-session';

/*
 * Whole recordings, typed into the simulator one command after the other, so that each build
 * finds in the cache what the builds before it left there.
 */

const BUILDS = '23-builds.md';
const FILES = [
  'notes/.dockerignore',
  'notes/Dockerfile',
  'notes/package.json',
  'first/Dockerfile',
  'first/package.json',
  'first/server.js',
  'goapp/Dockerfile',
  'goapp/go.mod',
  'goapp/main.go',
  'args/Dockerfile',
];

/** What npm writes for a package without dependencies. */
const LOCK_FILE = `{
  "name": "hello",
  "version": "1.0.0",
  "lockfileVersion": 3,
  "requires": true,
  "packages": {
    "": {
      "name": "hello",
      "version": "1.0.0"
    }
  }
}
`;

/** The folder of each build, in the order of the recording. */
const FOLDERS: Record<string, string> = {
  notes: 'notes',
  hello: 'first',
  gohello: 'goapp',
  gobuild: 'goapp',
  nope: 'goapp',
  tools: 'goapp',
  args: 'args',
};

interface PlayedCommand {
  command: string;
  recorded: string[];
  exitCode: number;
  run: LineRun;
}

function playRecording(): PlayedCommand[] {
  const session = new LineSession({ terminalColumns: 160 });
  session.machine = withHostFiles(session.machine, {
    ...readRecordedFiles(BUILDS, FILES),
    'first/package-lock.json': LOCK_FILE,
    'notes/src/index.js': "console.log('notes');\n",
  });
  for (const image of ['alpine', 'alpine:3.24', 'node:24-alpine', 'golang:1.27-alpine']) {
    session.run(`docker pull ${image}`);
  }
  let helloBuilds = 0;
  return readRecordedBlocks(BUILDS).map(({ command, lines, exitCode }) => {
    const name = /(?:-t|--target) (\w+)/.exec(command)?.[1] ?? '';
    if (command.startsWith('docker build') && FOLDERS[name] !== undefined) {
      session.run(`cd ~/${FOLDERS[name] ?? ''}`);
      helloBuilds += name === 'hello' ? 1 : 0;
      // The fourth build of this app comes after a change in its source file.
      if (name === 'hello' && helloBuilds === 4) {
        session.run("echo '// changed' >> server.js");
      }
    }
    const run = session.run(command);
    return { command, recorded: lines, exitCode, run };
  });
}

/** The simulator has two versions of Alpine, and says so. */
const NOT_HERE = 'VERSION=3.23';

const played = playRecording();
const builds = played.filter(({ command }) => command.startsWith('docker build'));

describe('the builds of 23-builds.md', () => {
  it.each(builds.filter(({ command }) => !command.includes(NOT_HERE)))(
    '$command',
    ({ command, recorded, exitCode, run }) => {
      const normalise = command.includes('plain') ? normalisePlainBuild : normaliseBuild;
      expect(normalise(run.lines)).toEqual(normalise(recorded));
      expect(run.exitCode).toBe(exitCode);
    },
  );
});

/**
 * Without IDs, times and the images that only the recording computer had. Real Docker removes
 * an image when its tag moves to a new one, and here it stays without a name.
 */
function normaliseTable(lines: readonly string[]): string[] {
  return lines
    .map((line) =>
      line
        .replace(/\b[0-9a-f]{12}\b/g, 'ID')
        .replace(/(?:\bAbout an? |\S+ )(?:seconds?|minutes?|hours?|days|weeks|months) ago/, 'AGO')
        .replace(/ +/g, ' ')
        .trimEnd(),
    )
    .filter((line) => !/^(?:<untagged>|nginx|node:24-slim|python|alpine)/.test(line));
}

const tables = played.filter(({ command }) => /^docker (?:images|history)/.test(command));

describe('the built images of 23-builds.md', () => {
  it.each(tables)('$command', ({ recorded, run }) => {
    expect(normaliseTable(run.lines)).toEqual(normaliseTable(recorded));
  });

  const programs = played.filter(({ command }) => /^docker run --rm|\.Config/.test(command));
  it.each(programs.filter(({ command }) => !command.endsWith('args:old')))(
    '$command',
    ({ recorded, run }) => {
      const hideId = (line: string) => line.replace(/"(?:Hostname|Image)":"[^"]*"/g, '');
      expect(run.lines.map(hideId)).toEqual(recorded.map(hideId));
    },
  );
});

const MORE_BUILDS = '29-more-builds.md';
const MORE_FILES = [
  'a.txt',
  'Env',
  'FromImage',
  'Hist',
  'Middle',
  'Near',
  'OnStage',
  'Pull',
  'Slow',
];

/**
 * "Names" uses what the small shell of the simulator does not know, and says so. The Ctrl+C
 * of "Cancel" has a test of its own.
 */
const LEFT_OUT = / -$| nowhere|nodir|Names|Cancel|\| cut/;

const moreBuilds = (() => {
  const session = new LineSession({ terminalColumns: 160 });
  const paths = MORE_FILES.map((name) => `last/${name}`);
  session.machine = withHostFiles(session.machine, {
    ...readRecordedFiles(MORE_BUILDS, paths),
  });
  session.run('docker pull alpine');
  session.run('docker pull nginx:alpine');
  session.run('cd last');
  return readRecordedBlocks(MORE_BUILDS).flatMap(({ command, lines, exitCode }) => {
    const typed = command.replace(/^.*; (?=docker)/, '');
    if (!/^docker (?:build|history) /.test(typed) || LEFT_OUT.test(typed)) {
      return [];
    }
    return [{ command: typed, recorded: lines, exitCode, run: session.run(typed) }];
  });
})();

/** The layers of an image come in any order, and some were there from another image. */
function withoutLayers(lines: readonly string[]): string[] {
  return lines.filter((line) => !/^ => => (?:sha256:… |extracting )/.test(line));
}

describe('the builds of 29-more-builds.md', () => {
  it.each(moreBuilds)('$command', ({ command, recorded, exitCode, run }) => {
    // The commands before the build printed something as well.
    const start = recorded.findIndex((line) => /^\[\+\] Building|^#0/.test(line));
    const isTable = command.includes('history');
    const normalise = command.includes('plain') ? normalisePlainBuild : normaliseBuild;
    const expected = isTable
      ? normaliseTable(recorded)
      : normalise(recorded.slice(Math.max(start, 0)));
    const shown = isTable
      ? normaliseTable(run.lines)
      : normalise(run.lines.slice(recorded[start]?.startsWith('[+]') === true ? 1 : 0));

    expect(withoutLayers(shown)).toEqual(withoutLayers(expected));
    expect(run.exitCode).toBe(exitCode);
  });
});

describe('Ctrl+C during a build', () => {
  function createSession(): LineSession {
    const session = new LineSession({ terminalColumns: 160 });
    const files = readRecordedFiles(MORE_BUILDS, ['last/Cancel']);
    session.machine = withHostFiles(session.machine, files);
    session.run('docker pull alpine');
    session.run('cd last');
    return session;
  }

  it('says what real Docker says and keeps the finished steps', () => {
    const session = createSession();
    session.runUntil('docker build --progress=plain -f Cancel .', 'sleep 31');
    const stop = session.pressControlC();

    expect(stop).toMatchObject({
      printed: [
        '#6 CANCELED',
        'ERROR: failed to build: failed to solve: Canceled: context canceled',
      ],
      exitCode: 130,
    });
    expect(session.run('docker build -f Cancel .').text).toContain('CACHED [2/4] RUN echo first');
  });

  it('shows the list as it was when it stopped', () => {
    const session = createSession();
    session.run('docker build --target nope -f Cancel .');
    session.runUntil('docker build -f Cancel .', '[2/4]');
    session.pressControlC();
    session.runUntil('docker build -f Cancel .', 'sleep 31');
    const stop = session.pressControlC();
    const recorded = findRecordedBlock(MORE_BUILDS, 'docker build -f Cancel .').lines.slice(1);

    expect(normaliseBuild(stop.printed)).toEqual(
      normaliseBuild(recorded).map((line) => line.replace('CACHED [2/4]', '[2/4]')),
    );
  });

  it('prints only the error with -q', () => {
    const session = createSession();
    session.runUntil('docker build -q -f Cancel .', '');
    const recorded = findRecordedBlock(MORE_BUILDS, 'docker build -q -f Cancel .').lines;

    expect(session.pressControlC().printed.map((line) => `^C${line}`)).toEqual(recorded);
  });

  it('leaves a valid machine after every step', () => {
    const places = [
      'definition',
      'metadata',
      '.dockerignore',
      '[1/4]',
      '[2/4]',
      '[3/4]',
      '[4/4]',
      'to image',
    ];
    for (const place of places) {
      const session = createSession();
      session.runUntil('docker build -f Cancel .', place);
      session.pressControlC();
      expect(session.run('docker build -f Cancel .').exitCode, place).toBe(0);
    }
  });
});
