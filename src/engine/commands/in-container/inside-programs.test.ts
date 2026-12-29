import { findRecordedBlock, readRecordedBlocks } from '../../../../tests/real-output';
import { imageLacks } from '../../behaviours/program-presence';
import { LineSession } from '../../testing/line-session';
import { applyEvents } from '../../state/apply-event';
import { assertMachineIsValid } from '../../testing/assert-machine-is-valid';
import type { MachineEvent } from '../../types/events';
import type { Container, Network } from '../../types/machine';

const INSIDE = '13-inside-containers.md';
const SHELLS = '05-shells.md';
const CONTAINERS = '08-containers.md';
/** The network recordings started webn at 21:22:10 on 28 December 2026. */
const NETWORK_MS = Date.UTC(2026, 11, 28, 21, 22, 10);
const PROGRAMS = [
  'ps',
  'top',
  'ping',
  'wget',
  'curl',
  'nslookup',
  'ip',
  'apk',
  'apt-get',
  'psql',
  'redis-cli',
  'node',
  'python',
  'python3',
  'bash',
];

function containerNamed(session: LineSession, name: string): Container {
  const container = Object.values(session.machine.containers).find((each) => each.name === name);
  if (container === undefined) {
    throw new Error(`No container ${name}`);
  }
  return container;
}

/**
 * webn and client on the user network appnet, with the recorded addresses. Network
 * commands come in phase 6, so the test puts them there with the network events.
 */
function startNetwork() {
  const session = new LineSession({ nowMs: NETWORK_MS - 60_000 });
  session.run('docker pull nginx:alpine');
  session.run('docker pull alpine');
  session.nowMs = NETWORK_MS;
  session.run('docker run -d --name webn nginx:alpine');
  session.run('docker run -dit --name client alpine');
  const network: Network = {
    id: 'a'.repeat(64),
    name: 'appnet',
    driver: 'bridge',
    subnet: '172.19.0.0/16',
    gateway: '172.19.0.1',
    isInternal: false,
    createdAtMs: NETWORK_MS,
    labels: {},
  };
  const events: MachineEvent[] = [{ type: 'network.created', network }];
  for (const [name, ipAddress] of [
    ['webn', '172.19.0.2'],
    ['client', '172.19.0.3'],
  ] as const) {
    const container = containerNamed(session, name);
    const bridgeId = container.endpoints[0]?.networkId ?? '';
    events.push(
      { type: 'network.disconnected', containerId: container.id, networkId: bridgeId },
      {
        type: 'network.connected',
        containerId: container.id,
        endpoint: { networkId: network.id, ipAddress, aliases: [] },
      },
    );
  }
  session.machine = applyEvents(session.machine, events);
  assertMachineIsValid(session.machine);
  session.wait(5000);
  return { session, asSimulated: (line: string) => line };
}

function recorded(command: string, asSimulated: (line: string) => string = (line) => line) {
  const block = findRecordedBlock(INSIDE, command);
  return { lines: block.lines.map(asSimulated), exitCode: block.exitCode };
}

describe('which programs an image has', () => {
  it('matches the "command -v" loop of every recorded image', () => {
    const blocks = readRecordedBlocks(INSIDE).filter((block) =>
      block.command.includes('--entrypoint sh'),
    );
    expect(blocks).toHaveLength(11);
    for (const block of blocks) {
      const image = /--entrypoint sh (\S+)/.exec(block.command)?.[1] ?? '';
      const session = new LineSession();
      session.run(`docker pull ${image}`);
      session.run(`docker create --name probe ${image}`);
      const container = containerNamed(session, 'probe');
      const missing = block.lines.map((line) => line.replace('missing ', ''));
      for (const program of PROGRAMS) {
        expect({ image, program, lacks: imageLacks(container, program) }).toEqual({
          image,
          program,
          lacks: missing.includes(program),
        });
      }
    }
  });
});

describe('ping, nslookup, wget and curl between containers', () => {
  it('pings a container by name and by address, and not a name Docker does not know', () => {
    const { session, asSimulated } = startNetwork();
    const byName = session.run('docker exec client ping -c 2 webn');
    expect({ lines: byName.lines, exitCode: byName.exitCode }).toEqual(
      recorded('docker exec client ping -c 2 webn', asSimulated),
    );
    const address = containerNamed(session, 'webn').endpoints[0]?.ipAddress ?? '';
    const byAddress = session.run(`docker exec client ping -c 1 ${address}`);
    // Only the first packet's time differs: this recording's ARP lookup was already done.
    const recordedByAddress = recorded(
      `docker exec client sh -c 'ping -c 1 $(getent hosts webn | cut -d" " -f1)'`,
      (line) => asSimulated(line).replaceAll('0.199', '10.422'),
    );
    expect(byAddress.lines).toEqual(recordedByAddress.lines);
    const unknown = session.run('docker exec client ping -c 1 nosuchhost');
    expect({ lines: unknown.lines, exitCode: unknown.exitCode }).toEqual(
      recorded('docker exec client ping -c 1 nosuchhost'),
    );
  });

  it('pings localhost, and Docker DNS does not answer on the default bridge', () => {
    const session = new LineSession();
    session.run('docker pull alpine');
    const local = session.run('docker run --rm alpine ping -c 2 localhost');
    const recordedLocal = findRecordedBlock(
      SHELLS,
      'docker run --rm --sysctl net.ipv6.conf.all.disable_ipv6=1 alpine ping -c 2 localhost',
    );
    expect(local.lines).toEqual(recordedLocal.lines);
    session.run('docker run -dit --name cache alpine');
    const onBridge = session.run('docker run --rm alpine ping -c 1 cache');
    const recordedBridge = readRecordedBlocks('01-images-containers-volumes-networks.md').find(
      (block) => block.command === 'docker run --rm alpine ping -c 1 cache',
    );
    expect({ lines: onBridge.lines, exitCode: onBridge.exitCode }).toEqual({
      lines: recordedBridge?.lines,
      exitCode: recordedBridge?.exitCode,
    });
  });

  it('looks names up with Docker DNS', () => {
    const { session, asSimulated } = startNetwork();
    for (const command of [
      'docker exec client nslookup webn',
      'docker exec client nslookup nosuchhost',
    ]) {
      const run = session.run(command);
      // The recording lost the empty line nslookup prints last, which "od -c" shows.
      const expected = recorded(command, asSimulated);
      expect({ text: run.text, exitCode: run.exitCode }).toEqual({
        text: `${expected.lines.join('\n')}\n\n`,
        exitCode: expected.exitCode,
      });
    }
  });

  it('fetches pages with wget and curl, and nginx logs them', () => {
    const { session, asSimulated } = startNetwork();
    session.nowMs = Date.UTC(2026, 11, 28, 21, 22, 28);
    const page = session.run('docker exec client wget -qO- http://webn');
    expect(page.lines.map((line) => line.trimEnd())).toEqual(
      recorded('docker exec client wget -qO- http://webn').lines,
    );
    session.nowMs = Date.UTC(2026, 11, 28, 21, 22, 30);
    for (const command of [
      'docker exec client wget http://webn/nope',
      'docker exec client wget -qO- http://webn/nope',
      'docker exec client wget -qO- http://client',
    ]) {
      const run = session.run(command);
      const block = findRecordedBlock(INSIDE, command);
      expect({ command, lines: run.lines, exitCode: run.exitCode }).toEqual({
        command,
        lines: block.lines.map(asSimulated),
        exitCode: block.exitCode,
      });
    }
    const logs = session.run('docker logs webn').lines.filter((line) => line.includes('Wget'));
    const recordedLogs = recorded('docker logs webn', asSimulated).lines.filter((line) =>
      line.includes('Wget'),
    );
    expect(logs[0]).toBe(recordedLogs[0]);
    expect(logs.at(-1)).toMatch(/"GET \/nope HTTP\/1.1" 404 154 "-" "Wget" "-"$/);
    const own = session.run('docker exec webn curl -s localhost/nope');
    expect(own.lines).toEqual(recorded('docker exec webn curl -s localhost/nope').lines);
    // The recording's engine had IPv6, so curl came from ::1; the simulated host has none.
    expect(session.run('docker logs --tail 1 webn').lines).toEqual(
      recorded('docker logs --tail 3 webn')
        .lines.slice(-1)
        .map((line) => line.replace('::1', '127.0.0.1').replace('21:26:16', '21:22:30')),
    );
    const refused = session.run('docker exec webn curl -s http://client');
    expect(refused.exitCode).toBe(recorded('docker exec webn curl -s http://client').exitCode);
  });

  it('says so for what it does not simulate', () => {
    const { session } = startNetwork();
    for (const command of [
      'docker exec client ping webn',
      'docker exec client ping -c 3 webn',
      'docker exec client wget http://webn',
      'docker exec client wget -qO- http://example.com',
      'docker exec client ip addr',
      'docker exec client ps',
      'docker exec client top -b -n 1',
      'docker exec client apk add curl',
      'docker exec webn curl localhost',
    ]) {
      expect(session.run(command).text, command).toContain('does not support');
    }
  });
});

describe('psql, redis-cli and the files of Ubuntu', () => {
  it('answers psql once postgres is ready, and names the socket before', () => {
    const session = new LineSession();
    session.run('docker pull postgres');
    session.run('docker pull postgres:17-alpine');
    session.run('docker run -d --name pgy -e POSTGRES_PASSWORD=secret postgres');
    session.run('docker run -d --name pgx -e POSTGRES_PASSWORD=secret postgres:17-alpine');
    // The simulated postgres is ready half a second after it starts, as its recorded log says.
    session.nowMs = containerNamed(session, 'pgy').startedAtMs ?? 0;
    const early = session.run("docker exec pgy psql -U postgres -c 'select 1'");
    expect({ lines: early.lines, exitCode: early.exitCode }).toEqual(
      readRecordedBlocks(INSIDE)
        .filter((block) => block.command === "docker exec pgy psql -U postgres -c 'select 1'")
        .map((block) => ({ lines: block.lines, exitCode: block.exitCode }))[0],
    );
    const alpine = session.run("docker exec pgx psql -U postgres -c 'select 1'");
    expect(alpine.lines).toEqual(
      findRecordedBlock(CONTAINERS, "docker exec pg2 psql -U postgres -c 'select 1'").lines,
    );
    session.wait(60_000);
    const ready = session.run("docker exec pgy psql -U postgres -c 'select 1'");
    const recordedReady = readRecordedBlocks(INSIDE).filter(
      (block) => block.command === "docker exec pgy psql -U postgres -c 'select 1'",
    )[1];
    // The recording lost the empty line after "(1 row)" and the space after the header.
    expect(ready.text).toBe(' ?column? \n----------\n        1\n(1 row)\n\n');
    expect(ready.lines.map((line) => line.trimEnd()).slice(0, -1)).toEqual(recordedReady?.lines);
    const stranger = session.run("docker exec pgy psql -U nobody -c 'select 1'");
    expect(stranger.lines).toEqual(
      recorded("docker exec pgx psql -U nobody -c 'select 1'").lines.map((line) =>
        line.replace('/run/postgresql', '/var/run/postgresql'),
      ),
    );
    expect(stranger.exitCode).toBe(2);
  });

  it('answers redis-cli ping', () => {
    const session = new LineSession();
    session.run('docker pull redis:alpine');
    session.run('docker run -d --name cache redis:alpine');
    session.wait(5000);
    expect(session.run('docker exec cache redis-cli ping').lines).toEqual(
      recorded('docker exec cache redis-cli ping').lines,
    );
    expect(session.run('docker exec cache redis-cli get nothing').text).toContain(
      'does not support',
    );
  });

  it('reads /etc/os-release of Ubuntu through its link', () => {
    const session = new LineSession();
    session.run('docker pull ubuntu');
    const run = session.run('docker run --rm ubuntu cat /etc/os-release');
    expect(run.lines).toEqual(
      recorded(
        'docker run --rm ubuntu sh -c \'ls -l /etc/os-release; stat -c "%s %Y %A %U %G" /usr/lib/os-release; cat /usr/lib/os-release\'',
      ).lines.slice(2),
    );
  });
});
