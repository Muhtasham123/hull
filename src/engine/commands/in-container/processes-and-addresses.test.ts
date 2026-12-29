import { findRecordedBlock, readRecordedBlocks } from '../../../../tests/real-output';
import { DockerSession } from '../../testing/docker-session';
import { LineSession } from '../../testing/line-session';

const PROCESSES = '15-processes-and-addresses.md';
const SHELLS = '05-shells.md';

/** The recordings ran in a terminal of 160 columns. */
const COLUMNS = 160;

function sessionWith(...commands: string[]): LineSession {
  const session = new LineSession({ terminalColumns: COLUMNS });
  for (const command of commands) {
    const result = session.run(command);
    if (result.exitCode !== 0) {
      throw new Error(`${command}: ${result.text}`);
    }
  }
  return session;
}

/**
 * Hides what changes on every run: process IDs, numbers, times and shares. The words,
 * the order and the width of each column stay.
 */
function maskNumbers(lines: readonly string[]): string[] {
  return lines.map((line) => line.replace(/[\d.]+/g, (text) => '9'.repeat(text.length)));
}

/** The same with every run of spaces and digits as one, for columns of other widths. */
function maskColumns(lines: readonly string[]): string[] {
  return lines.map((line) => line.replace(/[\s\d.%K]+/g, ' ').replace(/ (in|if)? /g, ' '));
}

/** Recorded lines without IPv6, which the simulated host does not have. */
function withoutIpv6(lines: readonly string[]): string[] {
  return lines.filter(
    (line, index) =>
      !line.includes('inet6 ') &&
      !((lines[index - 1] ?? '').includes('inet6 ') && line.startsWith('       valid_lft')),
  );
}

function recorded(command: string): string[] {
  return findRecordedBlock(PROCESSES, command).lines;
}

describe('process IDs inside a container', () => {
  it('gives the first program 7 and moves on by 6 with each docker exec', () => {
    const session = sessionWith('docker run -dit --name box alpine');

    const pids = ['ps', 'ps aux', 'ps -ef'].map((command) => {
      const last = session.run(`docker exec box ${command}`).lines.at(-1) ?? '';
      return Number(last.trim().split(' ')[0]);
    });

    expect(pids).toEqual([7, 13, 19]);
  });

  it('counts on by 1 in the main shell, for both sides of a pipe but not for cd', () => {
    const session = sessionWith('docker run -it --name p3 alpine');

    expect(session.run('ps').lines.at(-1)).toBe('    7 root      0:00 ps');
    expect(session.run('ps | cat').lines.slice(-2)).toEqual([
      '    8 root      0:00 ps',
      '    9 root      0:00 cat',
    ]);
    session.run('cd /tmp');
    session.run('echo hi | cat');
    expect(session.run('ps').lines.at(-1)).toBe('   12 root      0:00 ps');
  });

  it('starts again at 1 when the container starts again', () => {
    const session = sessionWith(
      'docker run -dit --name box alpine',
      'docker exec box ps',
      'docker exec box ps',
      'docker restart box',
    );

    expect(session.run('docker exec box ps').lines.at(-1)).toBe('    7 root      0:00 ps');
  });

  it('keeps a counter for each container', () => {
    const session = sessionWith(
      'docker run -dit --name one alpine',
      'docker run -dit --name two alpine',
      'docker exec one ps',
    );

    expect(session.run('docker exec two ps').lines.at(-1)).toBe('    7 root      0:00 ps');
  });

  it('prints the same for the same machine and command', () => {
    const run = () =>
      sessionWith('docker run -d --name web nginx:alpine').run('docker exec web top -b -n 1').text;

    expect(run()).toBe(run());
  });
});

describe('ps and top', () => {
  const started: Record<string, string> = {
    boxp: 'docker run -dit --name boxp alpine',
    busyp: 'docker run -dit --name busyp busybox sh',
    ubp: 'docker run -dit --name ubp ubuntu',
    ubo: 'docker run -dit --name ubo ubuntu:24.04',
    slp: 'docker run -d --name slp alpine sleep 1000',
  };

  it.each([
    'docker exec busyp ps',
    'docker exec slp ps',
    'docker exec boxp ps aux',
    'docker exec boxp ps -ef',
    'docker exec boxp ps -e',
    'docker exec boxp ps nosuch',
    'docker exec boxp ps -o pid,comm',
    'docker exec boxp ps --help',
    'docker exec -u nobody boxp ps',
    'docker exec ubp ps',
    'docker exec ubp ps aux',
    'docker exec ubp ps -ef',
    'docker exec ubp ps -e',
    'docker exec ubp ps ax',
    'docker exec ubo ps aux',
    'docker exec ubo ps ax',
    'docker exec -it ubp ps aux',
  ])('prints the recorded lines of "%s"', (command) => {
    const name = Object.keys(started).find((each) => command.includes(` ${each} `)) ?? '';
    const session = sessionWith(started[name] ?? '');
    const result = session.run(command);
    const isHelp = command.includes('--help');
    const clean = isHelp ? (lines: readonly string[]) => lines : maskShares;

    expect(clean(result.lines)).toEqual(clean(recorded(command)));
    expect(result.exitCode).toBe(0);
  });

  /** Process IDs and shares have different lengths, but always end at the same column. */
  function maskShares(lines: readonly string[]): string[] {
    return lines.map((line) =>
      line.replace(/ +[\d.:]+(?= )/g, (text) => ` ${'.'.repeat(text.length)}`),
    );
  }

  it('shows nginx, redis and postgres with their helpers', () => {
    const session = sessionWith(
      'docker run -d --name webp nginx:alpine',
      'docker run -d --name c1 redis:alpine',
      'docker run -d --name pg2 -e POSTGRES_PASSWORD=x postgres:17-alpine',
      'docker run -d --name pg18 -e POSTGRES_PASSWORD=x postgres',
    );
    session.wait(60_000);

    for (const command of [
      'docker exec c1 ps',
      'docker exec pg2 ps',
      'docker exec pg18 ps',
      'docker exec pg18 ps -ef',
      'docker exec pg18 ps aux',
      'docker exec c1 top -b -n 1',
      'docker exec pg2 top -b -n 1',
    ]) {
      expect(maskShares(session.run(command).lines.slice(-9)).map(squeeze)).toEqual(
        maskShares(recorded(command).slice(-9)).map(squeeze),
      );
    }
    // The recording computer had 2 CPUs, so nginx started 2 workers instead of 4.
    const workers = session.run('docker exec webp ps').lines.slice(1);
    expect(workers.map((line) => line.slice(6))).toEqual([
      'root      0:00 nginx: master process nginx -g daemon off;',
      ...Array.from({ length: 4 }, () => 'nginx     0:00 nginx: worker process'),
      'root      0:00 ps',
    ]);
  });

  function squeeze(line: string): string {
    return line.replace(/[\d%K./]+/g, '').replace(/ +/g, ' ');
  }

  it.each([
    ['alpine', 'docker exec m1 top -b -n 1', 'm1'],
    ['alpine:3.24', 'docker exec m2 top -b -n 1', 'm2'],
    ['busybox', 'docker exec m3 top -b -n 1', 'm3'],
  ])('sorts and lays out top as recorded in %s', (image, command, name) => {
    const session = sessionWith(
      `docker run -dit --name ${name} ${image} sh`,
      `docker exec -d ${name} sleep 300`,
      `docker exec -d ${name} tail -f /dev/null`,
    );
    const lines = session.run(command).lines;

    expect(maskNumbers(lines.slice(3))).toEqual(maskNumbers(recorded(command).slice(3)));
    expect(maskColumns(lines.slice(0, 3))).toEqual(maskColumns(recorded(command).slice(0, 3)));
  });

  it.each([
    ['ubuntu sh -c "sleep 300"', 'n1'],
    ['ubuntu:24.04 sh -c "sleep 300"', 'n2'],
  ])('shows every program in %s', (run, name) => {
    const session = sessionWith(
      `docker run -d --name ${name} ${run}`,
      `docker exec -d ${name} sleep 300`,
      `docker exec -d ${name} bash -c 'sleep 300; true'`,
      `docker exec -d ${name} tail -f /dev/null`,
    );
    const top = `docker exec ${name} top -b -n 1`;
    const ps = `docker exec ${name} ps aux`;
    // The shares, the memory and the IDs are the recording computer's own.
    const words = (lines: readonly string[]) =>
      lines.map((line) => line.replace(/[\d.:]+/g, '').replace(/ +/g, ' '));

    expect(words(session.run(ps).lines)).toEqual(words(recorded(ps)));
    expect(words(session.run(top).lines)).toEqual(words(recorded(top)));
  });

  it('gives a command after -t its own terminal, and cuts lines at the width of the terminal', () => {
    const long = `sh -c 'sleep 300; echo ${'a'.repeat(200)}'`;
    const session = sessionWith(`docker run -d --name w1 alpine ${long}`);

    const lines = session.run('docker exec -it w1 ps aux').lines;
    expect(lines[1]).toHaveLength(COLUMNS);
    expect(session.run('docker exec w1 ps aux').lines[1]?.length).toBeGreaterThan(COLUMNS);
    expect(lines[2]).toBe('    7 root      0:00 sleep 300');
    expect(lines[3]).toBe('    8 root      0:00 ps aux');
  });

  it('shows what a program in the background does, until it ends', () => {
    const session = sessionWith('docker run -dit --name p1 alpine', 'docker exec -d p1 sleep 300');

    expect(session.run('docker exec p1 ps').lines[2]).toBe('    7 root      0:00 sleep 300');
    expect(session.run('docker top p1').lines).toHaveLength(3);
    session.wait(301_000);
    expect(session.run('docker exec p1 ps').lines).toHaveLength(3);
    expect(session.run('docker top p1').lines).toHaveLength(2);
  });

  it('shows the last command of sh -c in place of its shell', () => {
    const session = sessionWith("docker run -d --name m4 alpine sh -c 'echo a; sleep 300'");

    expect(session.run('docker exec m4 ps').lines).toEqual(recorded('docker exec m4 ps'));
  });

  it.each(["docker exec p1 sh -c 'ps; ps'", "docker exec p1 sh -c 'echo a; ps'"])(
    'runs %s as recorded',
    (command) => {
      const session = sessionWith(
        'docker run -dit --name p1 alpine',
        'docker exec -d p1 sleep 300',
      );

      expect(maskShares(session.run(command).lines)).toEqual(maskShares(recorded(command)));
    },
  );

  it.each(["docker exec p2 bash -c 'ps -ef; ps -ef'", "docker exec p2 sh -c 'ps -ef'"])(
    'runs %s as recorded',
    (command) => {
      const session = sessionWith(
        'docker run -dit --name p2 ubuntu',
        'docker exec -d p2 sleep 300',
      );

      expect(maskShares(session.run(command).lines)).toEqual(maskShares(recorded(command)));
    },
  );

  it.each([
    'docker run --rm alpine ps',
    'docker run --rm ubuntu ps',
    'docker run --rm ubuntu ps aux',
    'docker run --rm ubuntu ps -ef',
  ])('makes ps the main process in "%s"', (command) => {
    expect(
      maskShares(sessionWith('docker pull alpine', 'docker pull ubuntu').run(command).lines),
    ).toEqual(maskShares(recorded(command)));
  });

  it('lists the shell of the student, and grep beside ps', () => {
    const session = sessionWith(
      'docker run -d --name n3 alpine sleep 300',
      'docker exec -it n3 sh',
    );

    expect(session.run('ps').lines).toEqual([
      'PID   USER     TIME  COMMAND',
      '    1 root      0:00 sleep 300',
      '    7 root      0:00 sh',
      '   13 root      0:00 ps',
    ]);
    expect(session.run('ps aux | grep sleep').lines).toEqual([
      '    1 root      0:00 sleep 300',
      '   15 root      0:00 grep sleep',
    ]);
    expect(session.run('top -n 1').lines[3]).toBe(
      '  PID  PPID USER     STAT   RSS %RSS CPU %CPU COMMAND',
    );
  });

  it('marks the waiting shell and the running command in a bash session', () => {
    const session = sessionWith(
      'docker run -d --name n3 ubuntu sleep 300',
      'docker exec -it n3 bash',
    );
    const states = session.run('ps aux').lines.map((line) => line.slice(40, 53).trimEnd());

    expect(states).toEqual(['TTY      STAT', '?        Ss', 'pts/0    Ss', 'pts/0    R+']);
    expect(session.run('ps').lines.map((line) => line.slice(8))).toEqual([
      'TTY          TIME CMD',
      'pts/0    00:00:00 bash',
      'pts/0    00:00:00 ps',
    ]);
    expect(session.run('ps aux | grep sleep').lines.at(-1)).toContain('grep --color=auto sleep');
  });

  it('fails without output for GNU top without a terminal', () => {
    const session = sessionWith('docker run -dit --name ubp ubuntu');

    expect(session.run('docker exec ubp top')).toMatchObject({
      lines: [],
      exitCode: findRecordedBlock(PROCESSES, 'docker exec ubp top').exitCode,
    });
  });

  it('says so for what it does not simulate', () => {
    const session = sessionWith(
      'docker run -dit --name box alpine',
      'docker run -dit --name ub ubuntu',
    );

    for (const command of [
      'docker exec box top',
      'docker exec box top -b -n 3',
      'docker exec box ps -o pid,args',
      'docker exec ub ps -o pid,args',
      'docker exec ub ps -C bash',
      'docker run -it alpine top',
    ]) {
      expect(session.run(command).lines[0]).toContain('does not support');
    }
  });

  it('matches the ps and top of the first recorded shell session', () => {
    const block = readRecordedBlocks(SHELLS).find((each) =>
      each.lines.some((line) => line.includes('root      0:00 ps aux')),
    );
    const session = sessionWith('docker run -it --name sh alpine sh');

    expect(block?.lines.join('\n')).toContain(session.run('ps').lines[1]);
    expect(block?.lines).toContain(session.run('top -b -n 1').lines[3]);
  });
});

describe('ip', () => {
  it.each([
    'ip addr',
    'ip a',
    'ip a s',
    'ip addr show eth0',
    'ip addr show dev eth0',
    'ip -4 addr',
    'ip -o addr',
    'ip link',
    'ip link show eth0',
    'ip route',
    'ip r',
    'ip route show',
    'ip addr show nosuch',
    'ip',
    'ip nosuch',
    'ip --help',
  ])('prints the recorded lines of "%s"', (command) => {
    const session = sessionWith('docker run -dit --name boxp alpine');
    const block = findRecordedBlock(PROCESSES, `docker exec boxp ${command}`);
    const result = session.run(`docker exec boxp ${command}`);

    expect(result.lines.map(maskAddress)).toEqual(withoutIpv6(block.lines).map(maskAddress));
    expect(result.exitCode).toBe(block.exitCode);
  });

  /** The recording engine's bridge was 172.18.0.0/16, and MAC addresses are made up. */
  function maskAddress(line: string): string {
    return line.replace(/172\.1[78]\./g, '172.x.').replace(/link\/ether \S+/, 'link/ether MAC');
  }

  it.each([
    ['busybox sh', 'busyp'],
    ['nginx:alpine sh', 'webp'],
  ])('has the words of %s', (image, name) => {
    const session = sessionWith(`docker run -dit --name ${name} ${image}`);

    for (const command of ['ip addr', 'ip link', 'ip']) {
      const block = findRecordedBlock(PROCESSES, `docker exec ${name} ${command}`);
      const hide = (line: string) =>
        maskAddress(line)
          .replace(/@if\d+/, '@if')
          .replace(/x\.0\.\d+/, 'x');
      expect(session.run(`docker exec ${name} ${command}`).lines.map(hide)).toEqual(
        withoutIpv6(block.lines).map(hide),
      );
    }
  });

  it('shows the address and the MAC address that docker inspect shows', () => {
    const session = sessionWith('docker run -d --name web nginx:alpine');
    const [address = '', mac = ''] = session
      .run(
        "docker inspect --format '{{.NetworkSettings.Networks.bridge.IPAddress}} {{.NetworkSettings.Networks.bridge.MacAddress}}' web",
      )
      .text.trim()
      .split(' ');
    const { text } = session.run('docker exec web ip addr');

    expect(text).toContain(`inet ${address}/16`);
    expect(text).toContain(`link/ether ${mac} brd`);
  });

  it('is missing from Ubuntu', () => {
    const session = sessionWith('docker run -dit --name ubp ubuntu');

    expect(session.run('docker exec ubp ip addr').lines).toEqual(
      recorded('docker exec ubp ip addr'),
    );
  });

  it('says so for changing the network, and for tables it does not keep', () => {
    const session = new DockerSession();
    session.run('docker run -dit --name box alpine');

    for (const command of ['ip link set eth0 down', 'ip neigh', 'ip rule']) {
      expect(session.run(`docker exec box ${command}`).lines[0]).toContain('does not support');
    }
  });
});
