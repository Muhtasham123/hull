import { readFileSync } from 'node:fs';
import { containerFileView, findEntry } from '../files/file-view';
import { LineSession } from '../testing/line-session';
import type { Container } from '../types/machine';
import { readNginxConfig } from './nginx-config';

/*
 * nginx with broken settings, compared with docs/real-output/22-memory-settings-and-paths.md.
 */

const MAIN = '/etc/nginx/nginx.conf';
const SITE = '/etc/nginx/conf.d/default.conf';

const RECORDING = readFileSync(
  new URL('../../../docs/real-output/22-memory-settings-and-paths.md', import.meta.url),
  'utf8',
);
/** The parts of the "nginx -t" section: the change, and the first line that nginx gave. */
const CASES = [...RECORDING.matchAll(/^@@ (.+)\n([\s\S]*?)^exit (\d)$/gm)].map((match) => ({
  change: match[1] ?? '',
  mistake: /^nginx: \[(.*)$/m.exec(match[2] ?? '')?.[1] ?? null,
}));

function startedSession(): LineSession {
  const session = new LineSession({ terminalColumns: 200 });
  session.run('docker pull nginx');
  session.run('docker create --name web nginx');
  return session;
}

const STOCK = containerNamed(startedSession(), 'web');

function containerNamed(session: LineSession, name: string): Container {
  const found = Object.values(session.machine.containers).find((one) => one.name === name);
  if (found === undefined) {
    throw new Error(`No container ${name}.`);
  }
  return found;
}

function textOf(container: Container, path: string): string {
  const entry = findEntry(containerFileView(container), path);
  return entry?.kind === 'file' ? (entry.content ?? '') : '';
}

function withFile(path: string, content: string | null): Container {
  const stock = findEntry(containerFileView(STOCK), path);
  const entry =
    content === null || stock?.kind !== 'file'
      ? { kind: 'deleted' as const }
      : { ...stock, content, sizeBytes: content.length };
  return { ...STOCK, writableLayer: { ...STOCK.writableLayer, [path]: entry } };
}

/** Makes the change that the recording names, or null for one this test does not make. */
function applyChange(change: string): Container | null {
  const line = /^(\S+) line (\d+) without (.)$/.exec(change);
  const whole = /^(\S+) (?:is: (.+)|(empty)|ends with: (.+))$/.exec(change);
  const pathOf = (name = '') => `/etc/nginx/${name}`;
  if (line !== null) {
    const path = pathOf(line[1]);
    const lines = textOf(STOCK, path).split('\n');
    const index = Number(line[2]) - 1;
    lines[index] = (lines[index] ?? '').replace(line[3] ?? '', '');
    return withFile(path, lines.join('\n'));
  }
  if (whole !== null) {
    const path = pathOf(whole[1]);
    const added = whole[4] === undefined ? '' : `${whole[4]}\n`;
    const all = whole[3] === 'empty' ? '' : `${whole[2] ?? ''}\n`;
    return withFile(path, whole[4] === undefined ? all : textOf(STOCK, path) + added);
  }
  const replacements: Record<string, [string, string, string]> = {
    'worker_processes many': [MAIN, 'auto', 'many'],
    'listen eighty': [SITE, '80;', 'eighty;'],
    'listen 99999': [SITE, '80;', '99999;'],
    listne: [SITE, 'listen ', 'listne '],
  };
  const replacement = replacements[change];
  if (replacement !== undefined) {
    const [path, from, to] = replacement;
    return withFile(path, textOf(STOCK, path).replace(from, to));
  }
  if (change === 'mime.types missing') {
    return withFile('/etc/nginx/mime.types', null);
  }
  return change === 'default.conf missing' ? withFile(SITE, null) : null;
}

describe('reading the nginx settings', () => {
  it('has a recording for each kind of mistake', () => {
    expect(CASES.length).toBeGreaterThan(50);
    expect(CASES.filter(({ change }) => applyChange(change) === null)).toHaveLength(2);
  });

  it.each(CASES.filter(({ change }) => applyChange(change) !== null))(
    'agrees with nginx: $change',
    ({ change, mistake }) => {
      const result = readNginxConfig(applyChange(change) ?? STOCK);
      if (mistake === null) {
        // nginx accepts it, but it is no longer the site the simulator shows.
        expect(result.kind).toBe('unsupported');
      } else {
        const found = result.kind === 'broken' ? `${result.level}] ${result.message}` : result.kind;
        expect(found).toBe(mistake);
      }
    },
  );

  it('accepts the stock files and other ways to write the same site', () => {
    expect(readNginxConfig(STOCK)).toEqual({ kind: 'valid' });
    const site = 'server { listen 80; root /usr/share/nginx/html; }\n';
    expect(readNginxConfig(withFile(SITE, site))).toEqual({ kind: 'valid' });
    const main = textOf(STOCK, MAIN).replace(
      'worker_processes  auto',
      '# note\nworker_processes auto ',
    );
    expect(readNginxConfig(withFile(MAIN, main))).toEqual({ kind: 'valid' });
  });

  it.each([
    [SITE, 'server { listen 8080; root /usr/share/nginx/html; }'],
    [SITE, 'server { listen 80; location / { proxy_pass http://app; } }'],
    [SITE, 'server { listen 80; root /site; }'],
    [SITE, 'server { listen 80; } server { listen 80; }'],
    [SITE, 'server { listen 80; server_name "a; }'],
  ])('names settings that it does not simulate: %s %s', (path, content) => {
    expect(readNginxConfig(withFile(path, content)).kind).toBe('unsupported');
  });
});

describe('a container with broken nginx settings', () => {
  it('stops with exit code 1 when nginx.conf is missing, at every start', () => {
    const session = startedSession();
    session.run('docker start web');
    session.run('docker exec web rm /etc/nginx/nginx.conf');
    session.run('docker restart web');
    session.wait(3000);
    const log = session.run('docker logs web').lines;
    expect(log.slice(-2)).toEqual([
      expect.stringMatching(
        /^\d{4}\/\d\d\/\d\d \d\d:\d\d:\d\d \[emerg\] 1#1: open\(\) "\/etc\/nginx\/nginx\.conf" failed \(2: No such file or directory\)$/,
      ),
      'nginx: [emerg] open() "/etc/nginx/nginx.conf" failed (2: No such file or directory)',
    ]);
    expect(log.slice(-9)).toContain(
      '10-listen-on-ipv6-by-default.sh: info: IPv6 listen already enabled',
    );
    expect(log.filter((line) => line.includes('ready for start up'))).toHaveLength(2);
    const again = session.run('docker start -a web');
    expect(again.exitCode).toBe(1);
    expect(again.lines.at(-1)).toBe(log.at(-1));
    expect(session.run("docker inspect web --format '{{.State.ExitCode}}'").lines).toEqual(['1']);
  });

  it('keeps a changed default.conf as it is, and says that it differs', () => {
    const session = startedSession();
    session.run('echo "colour blue;" > default.conf');
    session.run(`docker cp default.conf web:${SITE}`);
    expect(session.run('docker start web').exitCode).toBe(0);
    session.wait(3000);
    const log = session.run('docker logs web').lines;
    expect(log).toContain(
      '10-listen-on-ipv6-by-default.sh: info: /etc/nginx/conf.d/default.conf differs from the packaged version',
    );
    expect(log.at(-1)).toBe(
      'nginx: [emerg] unknown directive "colour" in /etc/nginx/conf.d/default.conf:1',
    );
    session.run(`docker cp web:${SITE} back.conf`);
    expect(session.run('cat back.conf').lines).toEqual(['colour blue;']);
  });

  it('shows the mistake at once in the foreground', () => {
    const session = startedSession();
    session.run('echo "colour blue;" > nginx.conf');
    session.run(`docker cp nginx.conf web:${MAIN}`);
    const result = session.run('docker start -a web');
    expect(result.exitCode).toBe(1);
    expect(result.lines.at(-1)).toBe(
      'nginx: [emerg] unknown directive "colour" in /etc/nginx/nginx.conf:1',
    );
  });

  it('starts again after the file is put right', () => {
    const session = startedSession();
    session.run(`docker cp web:${MAIN} good.conf`);
    session.run('echo "colour blue;" > bad.conf');
    session.run(`docker cp bad.conf web:${MAIN}`);
    session.run('docker start web');
    session.wait(3000);
    session.run(`docker cp good.conf web:${MAIN}`);
    session.run('docker start web');
    session.wait(3000);
    expect(session.run('docker exec web curl -s localhost').text).toContain('Welcome to nginx!');
  });

  it('says so for valid settings that it does not simulate, and does not start', () => {
    const session = startedSession();
    session.run('echo "server { listen 8080; }" > default.conf');
    session.run(`docker cp default.conf web:${SITE}`);
    const result = session.run('docker start web');
    expect(result.text).toContain(
      'This simulator does not support `the nginx setting "listen 8080"` yet.',
    );
    expect(containerNamed(session, 'web').status).toBe('created');
  });

  it('is started again and again by a restart policy', () => {
    const session = startedSession();
    session.run('docker run -d --name keep --restart always nginx');
    session.run(`docker exec keep rm ${MAIN}`);
    session.run('docker restart keep');
    session.wait(20_000);
    const count = session.run("docker inspect keep --format '{{.RestartCount}}'").lines[0];
    expect(Number(count)).toBeGreaterThan(2);
  });
});
