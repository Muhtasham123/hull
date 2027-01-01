import { createMachine } from '@/engine';
import type { ShellSession } from '@/engine';
import { selectRecallHistory, selectShownMachine, useWorkspaceStore } from './workspace-store';

const NOW_MS = Date.UTC(2027, 0, 1);

function store() {
  return useWorkspaceStore.getState();
}

/** Types a line and plays it to its end at once. */
function run(line: string): string[] {
  const lastNumber = store().outputBatches.at(-1)?.number ?? 0;
  store().submitLine(line);
  store().applyAllSteps();
  return textAfter(lastNumber);
}

function textAfter(batchNumber: number): string[] {
  return store()
    .outputBatches.filter((batch) => batch.number > batchNumber)
    .flatMap((batch) => batch.lines.map((line) => line.text));
}

function statusOf(name: string): string | undefined {
  return Object.values(store().machine.containers).find((container) => container.name === name)
    ?.status;
}

function lastExitCode(): string | undefined {
  return run('echo $?')[0];
}

beforeEach(() => {
  vi.useFakeTimers({ now: NOW_MS });
  store().openMachine(createMachine('test', NOW_MS));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('typing lines', () => {
  it('plays a line and keeps the machine it leaves', () => {
    run('docker run -d --name web nginx');
    expect(statusOf('web')).toBe('running');
    expect(run('docker ps --format "{{.Names}}"')).toEqual(['web']);
  });

  it('does not take a line while another one plays', () => {
    store().submitLine('docker pull alpine');
    store().submitLine('docker pull nginx');
    store().applyAllSteps();
    expect(Object.values(store().machine.images).flatMap((image) => image.tags)).toEqual([
      'alpine:latest',
    ]);
  });

  it('gives the typed lines to bash, and recalls them as bash remembers them', () => {
    run('docker ps');
    run('docker ps');
    run(' docker images');
    expect(run('history')).toEqual(['    1  docker ps', '    2  history']);
    expect(selectRecallHistory(store())).toEqual(['docker ps', 'history']);
  });

  it('starts a new history in the shell of a container, and goes back to the old one', () => {
    run('docker run -it --name box alpine');
    expect(selectRecallHistory(store())).toEqual([]);
    run('ls /etc');
    expect(selectRecallHistory(store())).toEqual(['ls /etc']);
    run('exit');
    expect(selectRecallHistory(store())).toEqual(['docker run -it --name box alpine']);
  });
});

describe('the exit code of a container in the foreground', () => {
  it('is the one of a program that ends by itself after a moment', () => {
    run('docker run --name db postgres');
    expect(store().playbackStatus).toBe('attached');
    vi.advanceTimersByTime(2000);
    store().passTime();
    store().applyAllSteps();
    expect(store().playbackStatus).toBe('idle');
    expect(lastExitCode()).toBe('1');
  });
});

describe('Ctrl+C', () => {
  it('drops the steps that are left and gives exit code 130', () => {
    store().submitLine('docker pull nginx');
    store().applyNextStep();
    store().interrupt();
    store().applyAllSteps();
    expect(store().playbackStatus).toBe('idle');
    expect(store().machine.images).toEqual({});
    expect(lastExitCode()).toBe('130');
  });

  it('stops a container in the foreground', () => {
    run('docker run --name web nginx');
    expect(store().playbackStatus).toBe('attached');
    store().interrupt();
    store().applyAllSteps();
    expect(store().playbackStatus).toBe('idle');
    expect(statusOf('web')).toBe('exited');
  });

  it('only stops following with docker logs -f', () => {
    run('docker run -d --name web nginx');
    run('docker logs -f web');
    store().interrupt();
    store().applyAllSteps();
    expect(store().playbackStatus).toBe('idle');
    expect(statusOf('web')).toBe('running');
  });
});

describe('passing time', () => {
  it('ends a container whose program is done', () => {
    run('docker run -d --name nap alpine sleep 5');
    vi.advanceTimersByTime(10_000);
    store().passTime();
    expect(statusOf('nap')).toBe('exited');
  });

  it('happens before the next command, without a tick', () => {
    run('docker run -d --name nap alpine sleep 5');
    vi.advanceTimersByTime(10_000);
    run('docker ps');
    expect(statusOf('nap')).toBe('exited');
  });

  it('changes nothing while a plan plays', () => {
    run('docker run -d --name nap alpine sleep 5');
    vi.advanceTimersByTime(10_000);
    store().submitLine('docker pull nginx');
    const { machine } = store();
    vi.advanceTimersByTime(10_000);
    store().passTime();
    expect(store().machine).toBe(machine);
  });
});

describe('the question of prune', () => {
  beforeEach(() => {
    run('docker create --name old alpine');
  });

  it('removes nothing before the answer, and everything after y', () => {
    expect(run('docker container prune').at(-1)).toBe('Are you sure you want to continue? [y/N] ');
    expect(store().playbackStatus).toBe('attached');
    expect(statusOf('old')).toBe('created');

    store().submitAnswer('y');
    store().applyAllSteps();
    expect(store().playbackStatus).toBe('idle');
    expect(statusOf('old')).toBeUndefined();
  });

  it('keeps everything after n', () => {
    run('docker container prune');
    store().submitAnswer('n');
    store().applyAllSteps();
    expect(store().playbackStatus).toBe('idle');
    expect(statusOf('old')).toBe('created');
  });
});

describe('a command that holds the terminal', () => {
  it('prints what the container writes later, and gives the prompt back at its end', () => {
    run('docker run -d --name talk alpine sh -c "sleep 3; echo two; sleep 3"');
    run('docker logs -f talk');
    const { number = 0 } = store().outputBatches.at(-1) ?? {};
    vi.advanceTimersByTime(4000);
    store().passTime();
    expect(textAfter(number)).toEqual(['two']);
    expect(store().playbackStatus).toBe('attached');

    vi.advanceTimersByTime(4000);
    store().passTime();
    store().applyAllSteps();
    expect(store().playbackStatus).toBe('idle');
    expect(lastExitCode()).toBe('0');
  });

  it('draws docker stats again, and ends top with q', () => {
    run('docker run -dit --name box alpine');
    run('docker stats');
    const { number = 0 } = store().outputBatches.at(-1) ?? {};
    vi.advanceTimersByTime(4000);
    store().passTime();
    expect(textAfter(number)[0]).toContain('box');
    store().pressKey('q');
    expect(store().playbackStatus).toBe('attached');
    store().interrupt();
    store().applyAllSteps();

    run('docker exec -it box top');
    store().pressKey('q');
    store().applyAllSteps();
    expect(store().playbackStatus).toBe('idle');
  });
});

describe('a bug of ours', () => {
  it('is noted, so that the page can offer to start again', () => {
    const report = vi.fn();
    vi.stubGlobal('reportError', report);
    const machine = createMachine('test', NOW_MS);
    const [host] = machine.sessions;
    const missing = { ...machine.sessions[0], kind: 'container', containerId: 'gone' };
    store().openMachine({ ...machine, sessions: [host, missing as unknown as ShellSession] });

    store().submitLine('docker ps');

    expect(store().hasCrashed).toBe(true);
    expect(report).toHaveBeenCalledOnce();
    store().openMachine(machine);
    expect(store().hasCrashed).toBe(false);
    vi.unstubAllGlobals();
  });
});

describe('looking back', () => {
  it('shows an earlier machine without changing the present one', () => {
    run('docker pull alpine');
    const { machine } = store();
    store().startReplay();
    expect(selectShownMachine(store()).images).toEqual({});
    expect(store().machine).toBe(machine);

    run('docker images');
    expect(selectShownMachine(store())).toBe(store().machine);
  });
});

describe('the finished lines', () => {
  it('are noted with their exit code when they end', () => {
    store().submitLine('docker ps');
    expect(store().commandRecords).toEqual([]);
    store().applyAllSteps();
    run('docker inspect nothing');
    expect(store().commandRecords).toEqual([
      { line: 'docker ps', exitCode: 0, isOnHost: true },
      { line: 'docker inspect nothing', exitCode: 1, isOnHost: true },
    ]);
  });

  it('say whether they were typed inside a container', () => {
    run('docker run -it alpine');
    run('uname -r');
    expect(store().commandRecords.map(({ isOnHost }) => isOnHost)).toEqual([true, false]);
  });

  it('get the exit code of Ctrl+C', () => {
    store().submitLine('docker pull nginx');
    store().applyNextStep();
    store().interrupt();
    store().applyAllSteps();
    expect(store().commandRecords).toEqual([
      { line: 'docker pull nginx', exitCode: 130, isOnHost: true },
    ]);
  });
});

describe('opening a machine', () => {
  it('starts clean, or with what an earlier visit left', () => {
    const { machineNumber } = store();
    run('docker ps');
    store().openMachine(createMachine('test', NOW_MS));
    expect(store()).toMatchObject({
      machineNumber: machineNumber + 1,
      isRestored: false,
      commandHistory: [],
      commandRecords: [],
      clockAheadMs: 0,
    });
    store().openMachine(createMachine('test', NOW_MS), {
      commandHistory: ['docker ps'],
      clockAheadMs: 5000,
    });
    expect(store()).toMatchObject({
      isRestored: true,
      commandHistory: ['docker ps'],
      clockAheadMs: 5000,
    });
  });
});
