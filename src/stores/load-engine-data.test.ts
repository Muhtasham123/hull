import {
  createMachine,
  findDataOfMachine,
  MissingEngineData,
  planLine,
  suggestCompletions,
} from '@/engine';
import type { EngineDataName } from '@/engine';
import { provideAllEngineData } from '@/engine/data/all-data';
import { forgetEngineData } from '@/engine/data/engine-data';
import { LineSession } from '@/engine/testing/line-session';
import { askWithData, loadEngineData } from './load-engine-data';
import { useWorkspaceStore } from './workspace-store';

/*
 * What a browser does that has loaded the page but none of the large data yet. Each test
 * decides itself when a part arrives, as on a slow connection.
 */

const NOW_MS = Date.UTC(2027, 0, 1);

function store() {
  return useWorkspaceStore.getState();
}

function printed(): string[] {
  return store().outputBatches.flatMap((batch) => batch.lines.map(({ text }) => text));
}

/** Waits until the command that is loading goes on, and plays it to its end. */
async function finishLoading(): Promise<void> {
  await vi.waitFor(() => {
    expect(store().isLoading).toBe(false);
  });
  store().applyAllSteps();
}

beforeEach(() => {
  forgetEngineData();
  store().openMachine(createMachine('test', NOW_MS));
});

afterEach(() => {
  vi.restoreAllMocks();
  provideAllEngineData();
});

describe('a command that needs data', () => {
  it('is planned only when the data is there', () => {
    const machine = createMachine('test', NOW_MS);
    expect(() => planLine('docker run -d nginx', machine, NOW_MS)).toThrow(MissingEngineData);
    expect(planLine('docker run hello-world', machine, NOW_MS).exitCode).toBe(0);
  });

  it('waits without printing anything, and then works', async () => {
    store().submitLine('docker run -d --name web nginx:alpine');
    expect(store()).toMatchObject({ isLoading: true, currentPlan: null, hasCrashed: false });
    expect(printed()).toEqual([]);

    await finishLoading();
    expect(Object.values(store().machine.containers).map(({ status }) => status)).toEqual([
      'running',
    ]);
    expect(store().commandRecords).toHaveLength(1);
    expect(store().commandHistory).toEqual(['docker run -d --name web nginx:alpine']);
  });

  it.each([
    ['docker run --help', 'Usage:  docker run'],
    ['docker run --nme web alpine', 'unknown flag: --nme'],
    ['docker container nope', 'docker: unknown command: docker container nope'],
    ['docker pull redis', 'Using default tag: latest'],
    ['docker run -e POSTGRES_PASSWORD=x -d postgres:17-alpine', "Unable to find image 'postgres"],
    ['docker run --rm ubuntu apt-get update', "Unable to find image 'ubuntu:latest' locally"],
  ])('gives the same first line as with everything loaded: %s', async (line, firstLine) => {
    store().submitLine(line);
    await finishLoading();
    const late = printed();
    expect(late[0]).toContain(firstLine);

    provideAllEngineData();
    store().openMachine(createMachine('test', NOW_MS));
    store().submitLine(line);
    store().applyAllSteps();
    expect(printed().map(withoutTimes)).toEqual(late.map(withoutTimes));
  });

  it('loads several parts one after the other', async () => {
    store().submitLine('docker pull nginx && docker pull redis');
    await finishLoading();
    const tags = Object.values(store().machine.images).flatMap((image) => image.tags);
    expect(tags).toEqual(['nginx:latest', 'redis:latest']);
  });
});

/** The two runs start at different moments. */
function withoutTimes(text: string): string {
  return text.replace(/\d+/g, '0').replace(/[0-9a-f]{64}/g, 'ID');
}

describe('a slow connection', () => {
  it('takes no other line, lets time pass and can be ended with Ctrl+C', async () => {
    store().submitLine('docker pull nginx');
    store().submitLine('docker pull alpine');
    store().passTime();
    expect(store()).toMatchObject({ isLoading: true, planNumber: 0 });

    store().interrupt();
    store().applyAllSteps();
    expect(store()).toMatchObject({ isLoading: false, playbackStatus: 'idle' });
    expect(store().currentPlan?.exitCode).toBe(130);

    // The data arrives after the command was given up, so nothing may start by itself.
    await loadEngineData(['nginx-latest']);
    await Promise.resolve();
    expect(store().machine.images).toEqual({});
    store().submitLine('docker pull nginx');
    store().applyAllSteps();
    expect(Object.keys(store().machine.images)).toHaveLength(1);
  });

  it('forgets the command when the machine is made new', async () => {
    store().submitLine('docker pull nginx');
    store().openMachine(createMachine('other', NOW_MS));
    await loadEngineData(['nginx-latest']);
    await Promise.resolve();
    expect(store()).toMatchObject({ isLoading: false, planNumber: 0 });
  });

  it('completes names of images that are not loaded', () => {
    const { candidates } = suggestCompletions('docker pull ng', createMachine('test', NOW_MS));
    expect(candidates).toEqual(['nginx', 'nginx:alpine', 'nginx:latest']);
  });
});

describe('askWithData', () => {
  it('passes every other error on', async () => {
    await expect(
      askWithData(() => {
        throw new Error('a bug');
      }),
    ).rejects.toThrow('a bug');
  });

  it('finds what a saved machine needs', () => {
    provideAllEngineData();
    const session = new LineSession();
    session.run('docker run -d --name web nginx:alpine');
    session.run('docker exec web apk update');
    session.run('docker pull alpine');
    const expected: EngineDataName[] = ['nginx-alpine', 'packages'];
    expect(findDataOfMachine(session.machine)).toEqual(expected);
  });
});
