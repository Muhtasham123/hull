import { findBashStep, findRecordedBlock, readRecordedBlocks } from '../../../../tests/real-output';
import type { RecordedBlock } from '../../../../tests/real-output';
import { LineSession } from '../../testing/line-session';
import type { CommandPlan } from '../../types/plan';

const SHELLS = '05-shells.md';
/** The bash session asked for the page at 21:22:58 on 27 December 2026. */
const FIRST_SESSION_MS = Date.UTC(2026, 11, 27, 21, 22, 58);
/** nginx started at 20:48:02 on 28 December 2026 in the curl recordings. */
const SECOND_RECORDING_MS = Date.UTC(2026, 11, 28, 20, 48, 2);
/** Those recordings saw Docker's proxy connect from 172.18.0.1, their bridge's gateway. */
const RECORDED_GATEWAY = '172.18.0.1';
const SIMULATED_GATEWAY = '172.17.0.1';
/** The recorded nginx started worker 30 first, the simulated one starts worker 20. */
const RECORDED_WORKER = /\b(\d+)#\1\b/g;
const SIMULATED_WORKER = '20#20';

/** The lines curl ran in the 28 December recordings, each in hosttool2. */
function recordedCurl(command: string) {
  return findRecordedBlock(SHELLS, `docker exec hosttool2 ${command}`);
}

/** Recordings leave out spaces at the end of a line (README oddity 10). */
function withoutEndSpaces(text: string): string {
  return text
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n');
}

function startWeb(atMs: number, line = 'docker run -d --name web -p 8080:80 nginx:alpine') {
  const session = new LineSession({ nowMs: atMs - 60_000 });
  session.run('docker pull nginx:alpine');
  session.run('docker pull nginx');
  session.nowMs = atMs;
  session.run(line);
  return session;
}

/** The head of a recording made without -s, without the progress meter around it. */
function headOf(lines: readonly string[]): string[] {
  const first = lines.findIndex((line) => line.includes('HTTP/1.1 '));
  const last = lines.indexOf('Accept-Ranges: bytes');
  const head = lines.slice(first, last + 1);
  head[0] = head[0]?.slice(head[0].indexOf('HTTP/1.1 ')) ?? '';
  return [...head, ''];
}

function requestLines(logs: string): string[] {
  const lines = logs.split('\n');
  const start = lines.findLastIndex((line) => line.includes('start worker process'));
  return lines.slice(start + 1).filter((line) => line !== '');
}

function asSimulated(line: string): string {
  return line
    .replaceAll(RECORDED_GATEWAY, SIMULATED_GATEWAY)
    .replace(RECORDED_WORKER, SIMULATED_WORKER);
}

describe('curl on the host', () => {
  it('prints the page, the head and the 404 page as the bash session did', () => {
    const session = startWeb(FIRST_SESSION_MS - 30_000);
    session.nowMs = FIRST_SESSION_MS;
    const page = session.run('curl localhost:8080');
    // The recording shows the next typed line too early (see "Typed too early" in 05).
    const recordedPage = findBashStep(SHELLS, 'curl localhost:8080').output.replace(
      'curl -s localhost:8080\n',
      '',
    );
    expect(withoutEndSpaces(page.text)).toBe(recordedPage);
    expect(page.exitCode).toBe(0);
    expect(withoutEndSpaces(session.run('curl -s localhost:8080').text)).toBe(
      findBashStep(SHELLS, 'curl -s localhost:8080').output,
    );
    session.nowMs = FIRST_SESSION_MS;
    expect(session.run('curl -I localhost:8080').text).toBe(
      findBashStep(SHELLS, 'curl -I localhost:8080').output,
    );
    session.nowMs = FIRST_SESSION_MS + 1000;
    expect(session.run('curl -i localhost:8080/nope').text).toBe(
      findBashStep(SHELLS, 'curl -i localhost:8080/nope').output,
    );
  });

  it('says why it could not connect, and -s keeps it quiet', () => {
    const session = new LineSession();
    for (const command of ['curl localhost:9999', 'curl -s localhost:9999', 'curl']) {
      const recorded = findBashStep(SHELLS, command);
      const run = session.run(command);
      expect(run.text).toBe(recorded.output);
      expect(run.exitCode).toBe(recorded.exitCode);
    }
    const unknown = session.run('curl nosuchhost');
    // The recording shows "curl" and "exit", typed too early, before the error.
    expect(unknown.text).toBe(
      findBashStep(SHELLS, 'curl nosuchhost').output.replace('curl\nexit\n', ''),
    );
    expect(unknown.exitCode).toBe(6);
  });

  it('serves the files of the container and logs every request', () => {
    const session = startWeb(SECOND_RECORDING_MS);
    // The recorded lines and the second of each; the ones with -s printed what curl prints.
    const requests: [string, number][] = [
      ['curl localhost:8080', 5],
      ['curl -s localhost:8080', 5],
      ['curl -I localhost:8080', 6],
      ['curl -i localhost:8080/nope', 7],
      ['curl -s http://localhost:8080/index.html', 8],
      ['curl -s 127.0.0.1:8080/50x.html', 12],
      ['curl -sI localhost:8080/nope', 14],
    ];
    for (const [line, second] of requests) {
      session.nowMs = SECOND_RECORDING_MS + (second - 2) * 1000;
      const run = session.run(line);
      expect(run.exitCode, line).toBe(0);
      if (line.includes(' -s')) {
        expect(withoutEndSpaces(run.lines.join('\n')), line).toBe(
          recordedCurl(line).lines.join('\n'),
        );
      }
    }
    const logged = requestLines(session.run('docker logs web').text);
    const recordedLogs = requestLines(
      findRecordedBlock(SHELLS, 'docker logs web').lines.join('\n'),
    );
    // The last recorded request came from "curl -o /dev/null -w", which is not simulated.
    expect(logged).toEqual(recordedLogs.slice(0, -1).map(asSimulated));
  });

  it('serves the page of the Debian nginx image with its own dates', () => {
    const session = startWeb(
      Date.UTC(2026, 11, 28, 20, 48, 17),
      'docker run -d --name web2 -p 8081:80 nginx',
    );
    session.nowMs = Date.UTC(2026, 11, 28, 20, 48, 20);
    expect(session.run('curl -sI localhost:8081').lines).toEqual(
      headOf(recordedCurl('curl -I localhost:8081').lines),
    );
    session.nowMs = Date.UTC(2026, 11, 28, 20, 48, 21);
    expect(session.run('curl -s localhost:8081/nope').lines).toEqual(
      recordedCurl('curl -s localhost:8081/nope').lines,
    );
    expect(session.run('docker logs --tail 2 web2').lines).toEqual(
      findRecordedBlock(SHELLS, 'docker logs --tail 2 web2').lines.map(asSimulated),
    );
  });

  it('serves a page changed in the container', () => {
    const session = startWeb(SECOND_RECORDING_MS);
    session.run("echo '<h1>Hello from my container</h1>' > page.html");
    session.run('docker cp page.html web:/usr/share/nginx/html/index.html');
    const recorded = readRecordedBlocks(SHELLS).filter(
      (block) => block.command === 'docker exec hosttool curl -s localhost:8080',
    );
    expect(session.run('curl -s localhost:8080').lines).toEqual(recorded[0]?.lines);
  });

  it('fails to connect once the container stops', () => {
    const session = startWeb(SECOND_RECORDING_MS);
    session.run('docker stop web');
    const run = session.run('curl localhost:8080');
    // The recording took 3 ms; the bash session's refused connection took 0 ms.
    expect(run.lines).toEqual([
      "curl: (7) Failed to connect to localhost port 8080 after 0 ms: Couldn't connect to server",
    ]);
    expect(run.exitCode).toBe(7);
  });

  it('says so for what it does not simulate', () => {
    const session = startWeb(SECOND_RECORDING_MS);
    session.run('docker run -d --name cache -p 6379:6379 redis:alpine');
    for (const line of [
      'curl localhost:6379',
      'curl https://localhost:8080',
      'curl -s -X POST localhost:8080',
      'curl -v localhost:8080',
      "curl -s -o /dev/null -w '%{http_code}' localhost:8080",
      'curl -s localhost:8080/50x.html localhost:8080',
      'curl -s example.com',
      'curl -s localhost:8080/%20',
    ]) {
      const run = session.run(line);
      expect(run.text, line).toMatch(/^This simulator does not support `curl/);
      expect(run.exitCode, line).toBe(1);
    }
    // Without a terminal curl would draw its progress meter, whose speeds change every run.
    const piped = session.run('curl localhost:8080 | head -n 1');
    expect(piped.text).toMatch(/^This simulator does not support `curl localhost:8080`/);
  });
});

describe('curl to a published port', () => {
  const RECORDED = readRecordedBlocks('21-starts-loops-and-ports.md');

  /** "-sS" in the recording only hides the progress meter, which a terminal does not show. */
  function recordedRuns(start: string, command: string): RecordedBlock[] {
    const first = RECORDED.findLastIndex((block) => block.command === start);
    const after = RECORDED.slice(first + 1);
    const end = after.findIndex((block) => block.command.startsWith('docker run'));
    return after
      .slice(0, end)
      .filter((block) => block.command === `docker exec hosttool ${command}`);
  }

  it.each([
    ['docker run -d --name wrong -p 8081:8080 nginx:alpine', 'localhost:8081'],
    ['docker run -d --name idle -p 8083:80 alpine sleep 1000', 'localhost:8083'],
  ])('prints what real curl printed when nothing waits inside: %s', (start, address) => {
    const session = new LineSession();
    session.run(start);
    const { text, exitCode } = session.run(`curl ${address}`);
    const recorded = recordedRuns(start, `curl -sS ${address}`);
    expect(recorded.map(({ lines }) => `${lines.join('\n')}\n`)).toContain(text);
    expect(exitCode).toBe(56);
    expect(session.run(`curl -s ${address}`).text).toBe('');
    expect(session.run(`curl -I ${address}`).text).toBe(text);
  });

  it('shows the way of the request: in through the port, and back refused', () => {
    const session = new LineSession();
    session.run('docker run -d --name wrong -p 8081:8080 nginx:alpine');
    const { plan } = session.run('curl localhost:8081');
    expect(packetsOf(plan)).toEqual([
      { from: 'host', to: 'container', label: 'port 8081', isDelivered: true, throughPort: 8081 },
      { from: 'container', to: 'host', label: 'refused', isDelivered: true, throughPort: 8081 },
    ]);
  });

  it('shows that a request to a port nobody published stays on the computer', () => {
    const session = new LineSession();
    session.run('docker run -d --name web nginx:alpine');
    const { plan, exitCode } = session.run('curl localhost:80');
    expect(exitCode).toBe(7);
    expect(packetsOf(plan)).toEqual([
      { from: 'host', to: 'host', label: 'port 80', isDelivered: false, throughPort: null },
    ]);
  });

  it('works when the two numbers are right', () => {
    const session = new LineSession();
    session.run('docker run -d --name web -p 8081:80 nginx:alpine');
    session.wait(1000);
    const { plan, text } = session.run('curl localhost:8081');
    expect(text).toContain('Welcome to nginx!');
    expect(packetsOf(plan).map(({ throughPort }) => throughPort)).toEqual([8081, 8081]);
  });
});

function packetsOf(plan: CommandPlan) {
  return plan.steps
    .flatMap((step) => step.events)
    .filter((event) => event.type === 'trace.packet')
    .map(({ from, to, label, isDelivered, throughPort }) => ({
      from: from.kind,
      to: to.kind,
      label,
      isDelivered,
      throughPort,
    }));
}
