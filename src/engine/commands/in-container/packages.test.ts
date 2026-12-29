import { readRecordedBlocks } from '../../../../tests/real-output';
import type { RecordedBlock } from '../../../../tests/real-output';
import { applyEvents } from '../../state/apply-event';
import { LineSession } from '../../testing/line-session';
import type { LineRun } from '../../testing/line-session';
import type { MachineEvent } from '../../types/events';

const PACKAGES = '16-packages.md';
const FILES = '17-package-files.md';
/** The recordings with a terminal had this many columns. */
const RECORDED_COLUMNS = 160;
const REPLAY_TIMEOUT_MS = 60_000;

/** The recorded containers, by image. Those in "updated" started after "apt-get update". */
const RECORDED: Record<string, { fresh: string[]; updated: string[] }> = {
  alpine: { fresh: ['k1', 'k2', 'k3', 'k4', 'k5', 'ya', 'yb', 'sbr'], updated: [] },
  'alpine:3.24': { fresh: ['a324'], updated: [] },
  'redis:alpine': { fresh: ['ared7'], updated: [] },
  'postgres:17-alpine': { fresh: ['apgsql'], updated: [] },
  'nginx:alpine': { fresh: ['angx', 'sng'], updated: [] },
  ubuntu: { fresh: ['aub', 'tubu', 'zb'], updated: ['aubb', 'tuba', 'tubb', 'tubc', 'tubd'] },
  'ubuntu:24.04': {
    fresh: ['aubo', 'tuou', 'za'],
    updated: ['aubob', 'tuoa', 'tuob', 'tuoc', 'tuod'],
  },
  nginx: { fresh: ['angd', 'tngu'], updated: ['angdb', 'tnga', 'tngb', 'tngc', 'tngd'] },
  redis: { fresh: ['ared', 'trdu'], updated: ['aredb', 'trda', 'trdb', 'trdc', 'trdd'] },
  postgres: {
    fresh: ['apgd', 'tpgu', 'zc'],
    updated: ['apgdb', 'tpga', 'tpgb', 'tpgc', 'tpgd'],
  },
};

const UPDATE_LISTS = /^(Get|Hit|Ign):\d+ (.*?)( \[.*\])?$/;

/** The progress of curl: sizes, which are compared, then speeds and times, which change. */
const METER = /^((?: *\d+){6}) [ \d:.k-]*(.*)$/;

/** The page and curl's progress are two streams, which reach the screen in either order. */
function withMeterFirst(lines: readonly string[]): string[] {
  const page = lines.findIndex((line) => line.includes('<!DOCTYPE html>'));
  const isMeter = (line: string) => /^ +(% Total|Dload)/.test(line) || METER.test(line);
  if (page === -1 || !lines.some(isMeter)) {
    return [...lines];
  }
  // The progress can be drawn once before the page starts, on the same line.
  const separate = lines.map((line) => line.replace(/^.*(?=<!DOCTYPE html>)/, ''));
  return [...separate.filter(isMeter), ...separate.filter((line) => !isMeter(line))];
}

/** Everything that changes on each run, and nothing else. */
function withoutChangingValues(lines: readonly string[]): string[] {
  const fixed = withMeterFirst(lines).map((line) =>
    line
      .trimEnd()
      .replace(/^Fetched (\S+ \S+) in .*$/, 'Fetched $1')
      .replace(/after \d+ ms/, 'after N ms')
      .replace(METER, (_, sizes: string, rest: string) => `${sizes} … ${rest}`)
      .replace(/time=[\d.]+ ms/, 'time=T ms')
      .replace(/time \d+ms$/, 'time Tms')
      .replace(/= [\d./]+ ms$/, '= T ms')
      // The recording engine had IPv6, which the simulated host does not have.
      .replace('(::1) 56 data bytes', '(127.0.0.1) 56(84) bytes of data.')
      .replace('(::1)', '(127.0.0.1)'),
  );
  // "apt-get update" asks several servers at once, so the order and numbers differ.
  const isUpdate = fixed.some((line) => /^(Get|Hit):\d+ .* InRelease/.test(line));
  if (!isUpdate) {
    return fixed;
  }
  const isListed = (line: string) => UPDATE_LISTS.test(line);
  const sources = fixed.filter(isListed).map((line) => line.replace(UPDATE_LISTS, '$1 $2'));
  return [...sources.sort(), ...fixed.filter((line) => !isListed(line))];
}

function isUnsupported(run: LineRun): boolean {
  return run.text.includes('This simulator does not support');
}

function startContainer(image: string, name: string, columns = RECORDED_COLUMNS): LineSession {
  const session = new LineSession({ terminalColumns: columns });
  session.run(`docker pull ${image}`);
  const shell = image.includes('alpine') ? 'sh' : 'bash';
  const started = session.run(`docker run -dit --name ${name} ${image} ${shell}`);
  expect(started.exitCode).toBe(0);
  return session;
}

function containerOf(block: RecordedBlock): string | undefined {
  return /^docker (?:exec(?: -it)?(?: -u nobody)?|diff) (\S+)/.exec(block.command)?.[1];
}

const byFolder = (first: string, second: string) =>
  first.slice(2).replaceAll('/', '\0') < second.slice(2).replaceAll('/', '\0') ? -1 : 1;

const allBlocks = [...readRecordedBlocks(PACKAGES), ...readRecordedBlocks(FILES)];

/** Runs what was recorded in one container, in the same order, and compares each answer. */
function replay(session: LineSession, name: string): { matched: number; unsupported: string[] } {
  const unsupported: string[] = [];
  let matched = 0;
  const blocks = readRecordedBlocks(PACKAGES).filter((block) => containerOf(block) === name);
  for (const block of blocks) {
    if (block.command.startsWith('docker diff')) {
      continue;
    }
    const run = session.run(block.command);
    if (block.lines.some((line) => line.startsWith('Ign:'))) {
      // The server failed once and was asked again.
      continue;
    }
    if (isUnsupported(run)) {
      const command = block.command.replace(/^docker exec (-it )?\S+ /, '');
      unsupported.push(command);
      if (/^apk (del|add .*git)/.test(command)) {
        // It changed what the next recordings show.
        break;
      }
      continue;
    }
    expect({
      command: block.command,
      lines: withoutChangingValues(run.lines),
      exitCode: run.exitCode,
    }).toEqual({
      command: block.command,
      lines: withoutChangingValues(block.lines),
      exitCode: block.exitCode,
    });
    matched += 1;
  }
  return { matched, unsupported };
}

describe('apt-get and apk print what was recorded', () => {
  for (const [image, { fresh, updated }] of Object.entries(RECORDED)) {
    it(
      `in ${image}`,
      () => {
        let matched = 0;
        const unsupported = new Set<string>();
        for (const name of [...fresh, ...updated]) {
          const session = startContainer(image, name);
          if (updated.includes(name)) {
            session.run(`docker exec ${name} apt-get update`);
          }
          const result = replay(session, name);
          matched += result.matched;
          result.unsupported.forEach((command) => unsupported.add(command));
        }
        expect(matched).toBeGreaterThan(2);
        expect([...unsupported].sort()).toMatchSnapshot();
      },
      REPLAY_TIMEOUT_MS,
    );
  }
});

/** Puts containers on a user network, whose commands come in phase 6. */
function joinNetwork(session: LineSession, network: string, names: readonly string[]): void {
  const networkId = 'a'.repeat(64);
  const events: MachineEvent[] = [
    {
      type: 'network.created',
      network: {
        id: networkId,
        name: network,
        driver: 'bridge',
        subnet: '172.19.0.0/16',
        gateway: '172.19.0.1',
        isInternal: false,
        createdAtMs: session.nowMs,
        labels: {},
      },
    },
  ];
  names.forEach((name, index) => {
    const container = Object.values(session.machine.containers).find((each) => each.name === name);
    const containerId = container?.id ?? '';
    const bridgeId = container?.endpoints[0]?.networkId ?? '';
    const ipAddress = `172.19.0.${String(index + 2)}`;
    events.push(
      { type: 'network.disconnected', containerId, networkId: bridgeId },
      {
        type: 'network.connected',
        containerId,
        endpoint: { networkId, ipAddress, aliases: [] },
      },
    );
  });
  session.machine = applyEvents(session.machine, events);
}

describe('curl and ping to another container print what was recorded', () => {
  const cases: [image: string, name: string][] = [
    ['alpine', 'qa'],
    ['alpine:3.24', 'q324'],
    ['redis:alpine', 'qrd'],
    ['postgres:17-alpine', 'qpg'],
    ['ubuntu', 'sub'],
    ['ubuntu:24.04', 'suo'],
    ['redis', 'srd'],
    ['nginx', 'sng2'],
    ['postgres', 'spg'],
  ];

  it.each(cases)(
    'in %s, container %s',
    (image, name) => {
      const session = startContainer(image, name);
      const isAlpine = image.includes('alpine');
      const web = isAlpine ? 'hcweb' : 'hdweb';
      session.run('docker pull nginx:alpine');
      session.run(`docker run -d --name ${web} nginx:alpine`);
      if (!isAlpine) {
        session.run(`docker exec ${name} apt-get update`);
        session.run(`docker exec ${name} apt-get install -y curl iputils-ping`);
      }
      joinNetwork(session, isAlpine ? 'hcnet' : 'hdnet', [web, name]);
      session.wait(5000);
      const { matched, unsupported } = replay(session, name);
      expect(matched).toBeGreaterThan(5);
      expect([...new Set(unsupported)].sort()).toMatchSnapshot();
    },
    REPLAY_TIMEOUT_MS,
  );
});

describe('docker diff after installing packages', () => {
  const cases: [image: string, name: string, commands: string[]][] = [
    ['alpine', 'k2', ['apk update', 'apk add curl']],
    ['alpine', 'k3', ['apk add --no-cache curl']],
    ['alpine', 'ya', ['apk add --no-cache curl', 'apk add curl']],
    ['alpine', 'yb', ['apk update', 'apk add --no-cache curl']],
    ['alpine:3.24', 'a324', ['apk add curl']],
    ['redis:alpine', 'ared7', ['apk add curl']],
    ['postgres:17-alpine', 'apgsql', ['apk add curl']],
    ['nginx:alpine', 'sng', ['apk add curl']],
    ['ubuntu', 'aub', ['apt-get update', 'apt-get install -y curl']],
    ['ubuntu:24.04', 'aubo', ['apt-get update', 'apt-get install -y curl']],
    ['redis', 'ared', ['apt-get update', 'apt-get install -y curl']],
    ['postgres', 'apgd', ['apt-get update', 'apt-get install -y curl']],
  ];

  it.each(cases)('lists the files in %s, container %s', (image, name, commands) => {
    const session = startContainer(image, name);
    for (const command of commands) {
      session.run(`docker exec ${name} ${command}`);
    }
    const recorded = allBlocks.filter((block) => block.command === `docker diff ${name}`).at(-1);
    expect(session.run(`docker diff ${name}`).lines).toEqual(
      [...(recorded?.lines ?? [])].sort(byFolder),
    );
  });

  it.each([
    ['ubuntu', 'aub'],
    ['ubuntu:24.04', 'aubo'],
    ['redis', 'ared'],
    ['postgres', 'apgd'],
    ['nginx', 'angd'],
  ])('adds the files of iputils-ping to the package lists in %s', (image, name) => {
    const session = startContainer(image, name);
    session.run(`docker exec ${name} apt-get update`);
    const lists = session.run(`docker diff ${name}`).lines;
    const recordedLists = allBlocks.find((block) => block.command === `docker diff ${name}`);
    expect(lists).toEqual([...(recordedLists?.lines ?? [])].sort(byFolder));
    session.run(`docker exec ${name} apt-get install -y iputils-ping`);
    const recorded = allBlocks.find((block) => block.command === `docker diff ${name}b`);
    const expected = [...new Set([...lists, ...(recorded?.lines ?? [])])].sort(byFolder);
    expect(session.run(`docker diff ${name}`).lines).toEqual(expected);
  });
});

describe('an installed program', () => {
  it('works in its own container only, and stays there after a restart', () => {
    const session = startContainer('alpine', 'one');
    session.run('docker run -dit --name two alpine');
    expect(session.run('docker exec one curl --version').exitCode).toBe(127);
    session.run('docker exec one apk add curl');
    expect(session.run('docker exec one curl --version').lines[0]).toMatch(/^curl 8\.24\.0 /);
    expect(session.run('docker exec two curl --version').exitCode).toBe(127);
    expect(session.run('docker run --rm alpine curl --version').exitCode).toBe(127);
    session.run('docker restart -t 0 one');
    expect(session.run('docker exec one curl --version').exitCode).toBe(0);
    expect(session.run('docker diff two').lines).toEqual([]);
  });

  it('is there for the rest of the same line', () => {
    const session = startContainer('alpine', 'one');
    const chained = session.run(
      "docker run --rm alpine sh -c 'apk add --no-cache curl && curl --version'",
    );
    const recorded = allBlocks.find((block) => block.command.includes('--no-cache curl && curl'));
    expect(chained.lines).toEqual(recorded?.lines);
    session.run('docker run -dit --name deb ubuntu:24.04');
    session.run('docker exec -it deb bash');
    const typed = session.run(
      'apt-get update && apt-get install -y iputils-ping && ping -c 1 localhost',
    );
    expect(typed.lines).toContain('1 packets transmitted, 1 received, 0% packet loss, time 0ms');
    expect(typed.exitCode).toBe(0);
  });
});

describe('what the package managers do not simulate', () => {
  it('says so for other packages, and changes nothing', () => {
    const session = startContainer('alpine', 'one');
    session.run('docker run -dit --name deb ubuntu');
    session.run('docker exec deb apt-get update');
    for (const command of [
      'docker exec one apk add git',
      'docker exec one apk add curl git',
      'docker exec deb apt-get install -y nano',
      'docker exec deb apt-get install -y curl nano',
      'docker exec -it deb apt-get install curl',
      'docker exec deb apt install -y curl',
      'docker exec -u nobody deb apt-get update',
    ]) {
      const before = session.machine.containers;
      const run = session.run(command);
      expect({ command, isUnsupported: isUnsupported(run) }).toEqual({
        command,
        isUnsupported: true,
      });
      expect(session.machine.containers).toEqual(before);
    }
    expect(session.run('docker exec one apk add git').text).toContain(
      'curl is the only package simulated for apk',
    );
  });

  it('does not guess about files a package wrote', () => {
    const session = startContainer('alpine', 'one');
    session.run('docker exec one apk add curl');
    expect(isUnsupported(session.run('docker exec one ls /usr/bin'))).toBe(true);
    expect(isUnsupported(session.run('docker exec one cat /etc/apk/world'))).toBe(true);
    expect(session.run('docker exec one ls /').lines).toContain('usr');
    expect(isUnsupported(session.run('docker system df'))).toBe(true);
  });
});
