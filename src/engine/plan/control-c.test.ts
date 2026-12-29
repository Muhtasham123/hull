import { findRecordedBlock } from '../../../tests/real-output';
import { LineSession } from '../testing/line-session';

/*
 * Ctrl+C on every image of the catalogue, with and without a terminal, against
 * docs/real-output/14-starting-and-stopping.md.
 */

const RECORDING = '14-starting-and-stopping.md';

function sessionWith(image: string): LineSession {
  const session = new LineSession();
  session.run(`docker pull ${image}`);
  return session;
}

/** "Exited (0)", without the time that follows it. */
function statusOf(session: LineSession): string | undefined {
  const [line] = session.run("docker ps -a --format '{{.Status}}'").lines;
  return line?.split(/ (?:Less|About|\d)/)[0];
}

/** Times, process IDs and nginx's worker numbers change; the words and their order do not. */
function wordsOf(lines: readonly string[]): string[] {
  return lines.map((line) =>
    line
      .replace(/^(?:\^C)+/, '')
      .replace(/^\d{4}[-/]\d\d[-/]\d\d \d\d:\d\d:\d\d(?:\.\d+)?(?: UTC)?/, 'TIME')
      .replace(/\d\d \w{3} \d{4} \d\d:\d\d:\d\d\.\d+/, 'TIME')
      .replace(/\(\d{10}\)/, '(TIME)')
      .replace(/\b(?!1#1\b)\d+#\d+\b/g, 'W#W')
      .replace(/(received from|worker process|PID) \d+/, '$1 N')
      .replace(/\[(?!1\])\d+\]/, '[N]')
      .replace(/\d+\.\d+ s|\d+ kB|\d+ bytes|[0-9A-F]+\/[0-9A-F]+/g, 'N')
      .replace(/wrote \d+ buffers \(\d+\.\d+%\)|sync files=\d+/g, 'N'),
  );
}

/** Each server's first line of its shutdown, where the recording and the simulator are cut. */
const SERVERS = [
  { image: 'nginx:alpine', options: '', asked: 'SIGINT' },
  { image: 'nginx', options: '', asked: 'SIGINT' },
  { image: 'redis:alpine', options: '', asked: 'signal-handler' },
  { image: 'redis', options: '', asked: 'signal-handler' },
  {
    image: 'postgres:17-alpine',
    options: ' -e POSTGRES_PASSWORD=secret',
    asked: 'received fast shutdown request',
  },
  {
    image: 'postgres',
    options: ' -e POSTGRES_PASSWORD=secret',
    asked: 'received fast shutdown request',
  },
];
const RECORDED_NAMES: Readonly<Record<string, string>> = {
  'nginx:alpine': 'nginx',
  nginx: 'nginxlatest',
  'redis:alpine': 'redis',
  redis: 'redislatest',
  'postgres:17-alpine': 'pg',
  postgres: 'pglatest',
};

describe('Ctrl+C on a server in the foreground', () => {
  for (const { image, options, asked } of SERVERS) {
    for (const terminal of [false, true]) {
      it(`ends ${image} ${terminal ? 'with -it' : 'without a terminal'}`, () => {
        const session = sessionWith(image);
        const name = `${terminal ? 'it' : 'fg'}${RECORDED_NAMES[image] ?? ''}`;
        const line = `docker run ${terminal ? '-it ' : ''}--name ${name}${options} ${image}`;
        session.run(line);
        const attachedTo = sessionWith(image);
        attachedTo.runUntil(line, 'no such text');
        attachedTo.wait(1000);

        const result = attachedTo.pressControlC();

        const recorded = findRecordedBlock(RECORDING, line).lines;
        // postgres' temporary server of the setup stops with the same words.
        const from = recorded.findLastIndex((text) => text.includes(asked));
        const firstAsked = recorded.findIndex((text) => text.includes(asked));
        const start = image.startsWith('nginx') ? firstAsked : from;
        const printed = new Set(wordsOf(result.printed));
        const expected = wordsOf(recorded.slice(start)).filter(
          // nginx's master sometimes logs one more signal as its workers end.
          (text) => !/SIGIO|SIGALRM/.test(text),
        );
        expect(printed).toEqual(new Set(expected));
        expect(result).toMatchObject({ exitCode: 0, goesOn: false });
        expect(statusOf(attachedTo)).toBe('Exited (0)');
      });
    }
  }
});

describe('Ctrl+C while postgres sets itself up', () => {
  for (const [name, image] of [
    ['c4', 'postgres:17-alpine'],
    ['c6', 'postgres'],
  ] as const) {
    it(`removes the unfinished files of ${image} and starts again from nothing`, () => {
      const session = sessionWith(image);
      const line = `docker run -it --name ${name} -e POSTGRES_PASSWORD=secret ${image}`;
      const before = session.runUntil(line, 'creating configuration files');

      const result = session.pressControlC();

      const recorded = findRecordedBlock(RECORDING, line);
      const recordedLines = recorded.lines.map((text) => text.replace(/^running .*\^C/, ''));
      expect([...before, ...result.printed].filter((text) => !text.startsWith('running'))).toEqual(
        recordedLines,
      );
      expect(result.exitCode).toBe(recorded.exitCode);
      expect(statusOf(session)).toBe('Exited (1)');

      session.run(`docker start ${name}`);
      session.wait(20_000);
      expect(session.run(`docker logs ${name}`).lines.at(-1)).toContain('ready to accept');
    });
  }

  it('is ignored without a terminal, and the setup goes on', () => {
    const session = sessionWith('postgres:17-alpine');
    session.runUntil(
      'docker run --name c5 -e POSTGRES_PASSWORD=secret postgres:17-alpine',
      'creating configuration files',
    );

    expect(session.pressControlC()).toMatchObject({ printed: [], goesOn: true });
    expect(session.finishLine().printed.at(-1)).toContain('ready to accept connections');
  });

  it('says so in the moment that was not recorded', () => {
    const session = sessionWith('postgres:17-alpine');
    session.runUntil(
      'docker run -it -e POSTGRES_PASSWORD=secret postgres:17-alpine',
      'syncing data to disk ... ok',
    );

    const result = session.pressControlC();

    expect(result.printed.join('\n')).toContain('does not support');
    expect(result.goesOn).toBe(true);
  });
});

describe('Ctrl+C on a program in the foreground', () => {
  const lines = [
    "docker run --name fgslalpine alpine sh -c 'echo begin; sleep 5'",
    "docker run -it --name itslalpine alpine sh -c 'echo begin; sleep 5'",
    "docker run --name fgslbusybox busybox sh -c 'echo begin; sleep 5'",
    "docker run -it --name itslbusybox busybox sh -c 'echo begin; sleep 5'",
    "docker run --name fgslubuntu ubuntu sh -c 'echo begin; sleep 5'",
    "docker run -it --name itslubuntu ubuntu sh -c 'echo begin; sleep 5'",
    "docker run --name s3 ubuntu bash -c 'echo begin; sleep 6; echo end'",
    'docker run --name s3 ubuntu sleep 6',
    "docker run --name xash1 alpine sh -c 'echo begin; sleep 4; echo end'",
    "docker run -it --name xash1t alpine sh -c 'echo begin; sleep 4; echo end'",
    "docker run --name xbb1 busybox sh -c 'echo begin; sleep 4; echo end'",
    "docker run -it --name xbb1t busybox sh -c 'echo begin; sleep 4; echo end'",
    "docker run --name xush1 ubuntu sh -c 'echo begin; sleep 4; echo end'",
    "docker run -it --name xush1t ubuntu sh -c 'echo begin; sleep 4; echo end'",
    "docker run --name xubash1 ubuntu bash -c 'echo begin; sleep 4; echo end'",
    "docker run -it --name xubash1t ubuntu bash -c 'echo begin; sleep 4; echo end'",
    "docker run --name yash alpine sh -c 'sleep 6'",
    "docker run -it --name yasht alpine sh -c 'sleep 6'",
    "docker run --name ybsh busybox sh -c 'sleep 6'",
    "docker run -it --name ybsht busybox sh -c 'sleep 6'",
    "docker run --name yush ubuntu sh -c 'sleep 6'",
    "docker run -it --name yusht ubuntu sh -c 'sleep 6'",
    "docker run --name yubash ubuntu bash -c 'sleep 6'",
    "docker run -it --name yubasht ubuntu bash -c 'sleep 6'",
  ];
  for (const line of lines) {
    it(line, () => {
      const image = / (alpine|busybox|ubuntu) /.exec(line)?.[1] ?? '';
      const session = sessionWith(image);
      const before = session.runUntil(line, line.includes('begin') ? 'begin' : '');

      const pressed = session.pressControlC();
      const ended = pressed.goesOn
        ? session.finishLine()
        : { printed: [], exitCode: pressed.exitCode };

      const recorded = findRecordedBlock(RECORDING, line);
      const recordedLines = recorded.lines.filter((text) => !/^(\^C|\(no output\)|)$/.test(text));
      expect([...before, ...pressed.printed, ...ended.printed]).toEqual(recordedLines);
      expect(ended.exitCode).toBe(recorded.exitCode);
      expect(statusOf(session)).toBe(`Exited (${String(recorded.exitCode)})`);
    });
  }

  it('gives up at the third Ctrl+C without a terminal, and the container goes on', () => {
    const session = sessionWith('alpine');
    session.runUntil("docker run --name s1 alpine sh -c 'echo begin; sleep 30'", 'begin');

    expect(session.pressControlC().goesOn).toBe(true);
    expect(session.pressControlC().goesOn).toBe(true);
    const last = session.pressControlC();

    const recorded = findRecordedBlock(
      RECORDING,
      "docker run --name s1 alpine sh -c 'echo begin; exec sleep 30'",
    );
    expect(['begin', ...last.printed]).toEqual(recorded.lines);
    expect(last).toMatchObject({ exitCode: recorded.exitCode, goesOn: false });
    expect(statusOf(session)).toMatch(/^Up/);
  });

  it('goes on however often it is pressed in a terminal', () => {
    const session = sessionWith('alpine');
    session.runUntil("docker run -it --name s2 alpine sh -c 'echo begin; sleep 9'", 'begin');
    for (let press = 0; press < 4; press += 1) {
      expect(session.pressControlC()).toMatchObject({ printed: [], goesOn: true });
    }
    expect(session.finishLine().exitCode).toBe(0);
  });
});

describe('Ctrl+C in a shell', () => {
  for (const [image, shell, blankLines] of [
    ['alpine', '', ['']],
    ['busybox', '', ['']],
    ['ubuntu', '', []],
    ['ubuntu', ' sh', []],
  ] as const) {
    it(`gives a new prompt and 130 in ${image}${shell}`, () => {
      const session = sessionWith(image);
      session.run(`docker run -it --name box ${image}${shell}`);

      expect(session.pressControlC()).toEqual({
        printed: blankLines,
        exitCode: 130,
        goesOn: false,
      });
      expect(session.run('echo $?').lines).toEqual(['130']);

      session.runUntil('sleep 20', '');
      expect(session.pressControlC()).toEqual({ printed: [], exitCode: 130, goesOn: false });
      expect(session.run('echo $?').lines).toEqual(['130']);
      session.run('exit');
      expect(statusOf(session)).toBe('Exited (0)');
    });
  }
});
