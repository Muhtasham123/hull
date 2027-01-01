import { LineSession } from '../testing/line-session';
import type { Attachment, CommandPlan, LiveView } from '../types/plan';
import { planInterrupt } from './plan-interrupt';
import { planKeyPress } from './plan-key-press';

/*
 * The screens and exit codes were recorded in docs/real-output/19-live-screens.md. The
 * numbers in them are the simulated host's.
 */

const STATS_HEADINGS =
  'CONTAINER ID   NAME      CPU %     MEM USAGE / LIMIT   MEM %     NET I/O   BLOCK I/O   PIDS';

function attachmentOf(plan: CommandPlan | null): Attachment {
  if (plan === null || plan.attachment === null) {
    throw new Error('The command does not hold the terminal.');
  }
  return plan.attachment;
}

function viewOf(plan: CommandPlan | null): LiveView {
  const attachment = attachmentOf(plan);
  if (attachment.kind !== 'live-view') {
    throw new Error('The command draws no screen.');
  }
  return attachment;
}

function textOf(plan: CommandPlan | null): string {
  return plan?.steps.flatMap((step) => step.output.map((line) => line.text)).join('\n') ?? '';
}

/** The rows of the last screen a plan drew. */
function rowsOf(plan: CommandPlan | null): string[] {
  const frame = plan?.steps.flatMap((step) => step.output).findLast((line) => line.controlsScreen);
  // eslint-disable-next-line no-control-regex -- the codes that move the cursor
  return (frame?.text ?? '').replace(/\u001b\[\d*[A-Za-z]/g, '').split('\r\n');
}

function sessionWith(...lines: string[]): LineSession {
  const session = new LineSession({ terminalColumns: 160 });
  for (const line of lines) {
    session.run(line);
  }
  return session;
}

describe('docker logs -f', () => {
  it('prints the lines that come later, once, and ends with the container', () => {
    const session = sessionWith(
      'docker run -d --name talk alpine sh -c "echo one; sleep 3; echo two; sleep 3; exit 3"',
    );
    const { plan, lines } = session.run('docker logs -f talk');
    expect(lines).toEqual(['one']);

    expect(session.waitAttached(attachmentOf(plan), 1000)).toBeNull();
    const second = session.waitAttached(attachmentOf(plan), 2500);
    expect(textOf(second)).toBe('two');
    expect(session.waitAttached(attachmentOf(second), 500)).toBeNull();

    const last = session.waitAttached(attachmentOf(second), 5000);
    expect(last).toMatchObject({ exitCode: 0, attachment: null });
    expect(textOf(last)).toBe('');
  });

  it('keeps the times of -t', () => {
    const session = sessionWith(
      'docker run -d --name talk alpine sh -c "sleep 3; echo two; sleep 9"',
    );
    const { plan } = session.run('docker logs -f -t talk');

    expect(textOf(session.waitAttached(attachmentOf(plan), 4000))).toMatch(/^\d{4}-.*Z two$/);
  });
});

describe('docker stats', () => {
  it('draws the table from the top left corner and again every second', () => {
    const session = sessionWith('docker run -d --name web nginx:alpine');
    const { plan } = session.run('docker stats');

    expect(rowsOf(plan)[0]).toMatch(/^CONTAINER ID {3}NAME {6}CPU % /);
    expect(rowsOf(plan)[1]).toContain('web');
    expect(textOf(plan).startsWith('\u001b[HCONTAINER ID')).toBe(true);
    expect(textOf(plan).endsWith('\u001b[K\r\n\u001b[K\r\n\u001b[K\u001b[J')).toBe(true);

    const next = session.waitAttached(attachmentOf(plan), 1000);
    expect(rowsOf(next)).toEqual(rowsOf(plan));
  });

  it('drops a container that ended, and shows zeros for one that was named', () => {
    const session = sessionWith('docker run -d --name short alpine sleep 5');
    const all = session.run('docker stats');
    const named = session.run('docker stats short');

    const after = session.waitAttached(attachmentOf(all.plan), 9000);
    expect(rowsOf(after)).toEqual([STATS_HEADINGS, '', '']);
    const zeros = rowsOf(session.waitAttached(attachmentOf(named.plan), 1000))[1] ?? '';
    expect(zeros.slice(15)).toBe(
      'short     0.00%     0B / 0B             0.00%     0B / 0B   0B / 0B     0',
    );
  });

  it('shows only the headings when nothing runs, and nothing with --no-stream', () => {
    const session = new LineSession();

    expect(rowsOf(session.run('docker stats').plan)).toEqual([STATS_HEADINGS, '', '']);
    expect(session.run('docker stats --no-stream').lines).toEqual([]);
  });

  it('fails for a missing container and does not go into a pipe', () => {
    const session = new LineSession();

    expect(session.run('docker stats nope')).toMatchObject({
      lines: ['Error response from daemon: No such container: nope'],
      exitCode: 1,
    });
    expect(session.run('docker stats | cat').lines[0]).toContain('does not support');
  });

  it('ends with 0 after Ctrl+C, and ignores q', () => {
    const session = new LineSession();
    const view = viewOf(session.run('docker stats').plan);

    expect(planKeyPress(view, 'q', session.machine)).toBeNull();
    expect(planInterrupt(view, session.machine, session.nowMs)).toEqual({
      steps: [],
      exitCode: 0,
      attachment: null,
    });
  });
});

describe('top in a terminal', () => {
  it('draws again every five seconds in alpine', () => {
    const session = sessionWith('docker run -dit --name box alpine');
    const { plan } = session.run('docker exec -it box top');
    const rows = rowsOf(plan);

    expect(rows[3]).toBe('  PID  PPID USER     STAT   RSS %RSS CPU %CPU COMMAND');
    expect(rows.slice(4).map((row) => row.trim().split(/ +/).at(-1))).toEqual(['top', '/bin/sh']);
    expect(session.waitAttached(attachmentOf(plan), 4000)).toBeNull();

    const second = session.waitAttached(attachmentOf(plan), 1000);
    expect(rowsOf(second).slice(1, 3)).toEqual([
      'CPU:  11% usr   8% sys   0% nic  76% idle   2% io   0% irq   1% sirq',
      expect.stringContaining('Load average: 2.71 3.55 2.48') as string,
    ]);
    // Its own process keeps its number.
    expect(rowsOf(second).slice(4)).toEqual(rows.slice(4));
  });

  it('draws again every three seconds in ubuntu, with the time of now', () => {
    const session = sessionWith('docker run -dit --name ub ubuntu', 'docker exec -it ub bash');
    const { plan } = session.run('top');
    expect(rowsOf(plan).slice(7)).toHaveLength(3);

    const second = session.waitAttached(attachmentOf(plan), 3000);
    const clock = new Date(session.nowMs).toISOString().slice(11, 19);
    expect(rowsOf(second)[0]).toContain(`top - ${clock} up`);
  });

  it('cuts its rows at the edge of the terminal', () => {
    const session = sessionWith('docker run -dit --name ub ubuntu');
    session.terminalColumns = 40;

    const rows = rowsOf(session.run('docker exec -it ub top').plan);

    expect(Math.max(...rows.map((row) => row.length))).toBe(40);
  });

  it('goes on through every recorded screen', () => {
    const session = sessionWith('docker run -dit --name box alpine');
    let { plan }: { plan: CommandPlan | null } = session.run('docker exec -it box top');
    const seen: (string | undefined)[] = [];
    for (let frame = 0; frame < 5; frame += 1) {
      seen.push(rowsOf(plan)[1]);
      plan = session.waitAttached(attachmentOf(plan), 5000);
    }

    expect(new Set(seen).size).toBe(4);
    expect(seen[4]).toBe(seen[1]);
  });

  it.each(['q', 'Ctrl+C'])('ends with 0 after %s, below the screen', (key) => {
    const session = sessionWith('docker run -dit --name box alpine', 'docker exec -it box sh');
    const view = viewOf(session.run('top').plan);

    const end =
      key === 'q'
        ? planKeyPress(view, key, session.machine)
        : planInterrupt(view, session.machine, session.nowMs);

    expect(end).toMatchObject({ exitCode: 0, attachment: null });
    expect(end?.steps.flatMap((step) => step.output)).toMatchObject([
      { text: '', hasNewline: true },
    ]);
    expect(planKeyPress(view, 'x', session.machine)).toBeNull();
  });

  it('ends with 137 when its container ends', () => {
    const session = sessionWith('docker run -d --name short alpine sleep 7');
    const { plan } = session.run('docker exec -it short top');

    const end = session.waitAttached(attachmentOf(plan), 9000);

    expect(end).toMatchObject({ exitCode: 137, attachment: null });
    session.playPlan(end as CommandPlan);
    expect(session.run('echo $?').lines).toEqual(['137']);
  });

  it('is not simulated where ending it would do more', () => {
    const session = sessionWith('docker run -dit --name box alpine');

    for (const command of [
      'docker exec -t box top',
      'docker exec -it box sh -c top',
      'docker exec -it box top -b',
    ]) {
      expect(session.run(command).lines[0]).toContain('does not support');
    }
  });
});

describe('a container that ends by itself', () => {
  it('closes the shell opened in it, and $? is 137', () => {
    const session = sessionWith(
      'docker run -d --name short alpine sleep 7',
      'docker exec -it short sh',
    );

    session.wait(9000);

    expect(session.machine.sessions).toHaveLength(1);
    expect(session.run('echo $?').lines).toEqual(['137']);
  });

  it('gives the terminal back with its exit code', () => {
    const session = sessionWith('docker run -d --name short alpine sh -c "sleep 5; exit 4"');
    const [containerId = ''] = Object.keys(session.machine.containers);
    const attachment: Attachment = {
      kind: 'foreground-container',
      containerIds: [containerId],
      ignoredInterrupts: 0,
      waitingShell: null,
      shownUntilMs: null,
    };

    expect(session.waitAttached(attachment, 1000)).toBeNull();
    expect(session.waitAttached(attachment, 9000)).toMatchObject({
      exitCode: 4,
      attachment: null,
    });
  });

  it('changes nothing for an open question', () => {
    const session = new LineSession();
    const { plan } = session.run('docker container prune');

    expect(session.waitAttached(attachmentOf(plan), 9000)).toBeNull();
  });
});
