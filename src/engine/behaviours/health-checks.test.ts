import { withHostFiles } from '../../../tests/build-output';
import { assertMachineIsValid } from '../testing/assert-machine-is-valid';
import { LineSession } from '../testing/line-session';
import type { Container } from '../types/machine';

/** What the recordings of run-built-images.test.ts do not cover. */

const MINUTE_MS = 60_000;

function sessionWithImage(healthcheck: string): LineSession {
  const session = new LineSession();
  session.machine = withHostFiles(session.machine, {
    'app/Dockerfile': `FROM alpine\nHEALTHCHECK ${healthcheck}\nCMD ["sleep", "100000"]\n`,
  });
  session.run('docker build -t checked app');
  return session;
}

function onlyContainer(session: LineSession): Container {
  const [container] = Object.values(session.machine.containers);
  if (container === undefined) {
    throw new Error('There is no container.');
  }
  return container;
}

describe('health checks', () => {
  it('goes from starting to healthy after the first interval', () => {
    const session = sessionWithImage('--interval=10s CMD true');
    session.run('docker run -d checked');
    expect(onlyContainer(session).health).toBe('starting');

    session.wait(11_000);

    expect(onlyContainer(session).health).toBe('healthy');
    expect(onlyContainer(session).healthChecks.log).toHaveLength(1);
    assertMachineIsValid(session.machine);
  });

  it('makes only the last checks after a long absence, and keeps five results', () => {
    const session = sessionWithImage('--interval=1s --retries=3 CMD false');
    session.run('docker run -d checked');

    session.wait(600 * MINUTE_MS);

    const { health, healthChecks } = onlyContainer(session);
    expect(health).toBe('unhealthy');
    expect(healthChecks.log).toHaveLength(5);
    expect(healthChecks.failingStreak).toBeLessThan(50);
    expect(healthChecks.nextAtMs).toBeGreaterThan(session.nowMs);
    assertMachineIsValid(session.machine);
  });

  it('refuses to start a container whose check it cannot make', () => {
    const session = sessionWithImage('CMD nc -z localhost 80');
    const result = session.run('docker run -d checked');
    expect(result.text).toContain('the health check "nc -z localhost 80"');
    expect(result.exitCode).not.toBe(0);
  });

  it('does not check a paused container', () => {
    const session = sessionWithImage('--interval=5s CMD true');
    session.run('docker run -d --name one checked');
    session.run('docker pause one');
    session.wait(MINUTE_MS);
    expect(onlyContainer(session).healthChecks.log).toHaveLength(0);
  });
});
