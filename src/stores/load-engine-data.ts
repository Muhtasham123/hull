import { MissingEngineData, provideEngineData } from '@/engine';
import type { EngineDataName } from '@/engine';

/*
 * Brings the large parts of the engine's data into the page when they are needed. The engine
 * itself cannot wait for anything: it throws MissingEngineData, this file loads the part, and
 * then the same question is asked again (03-architecture.md, section 10).
 */

/** Each part is a file of its own. This is the one place that reads inside src/engine. */
const LOADERS: Readonly<Record<EngineDataName, () => Promise<void>>> = {
  'app-programs': async () => {
    const { APP_PROGRAMS_DATA } = await import('@/engine/data/app-programs.data');
    provideEngineData('app-programs', APP_PROGRAMS_DATA);
  },
  build: async () => {
    const { BUILD_DATA } = await import('@/engine/data/build.data');
    provideEngineData('build', BUILD_DATA);
  },
  'disk-commands': async () => {
    const { DISK_COMMANDS } = await import('@/engine/data/disk-commands.data');
    provideEngineData('disk-commands', DISK_COMMANDS);
  },
  history: async () => {
    const { HISTORY_DATA } = await import('@/engine/data/history.data');
    provideEngineData('history', HISTORY_DATA);
  },
  inspect: async () => {
    const { INSPECT_DATA } = await import('@/engine/data/inspect.data');
    provideEngineData('inspect', INSPECT_DATA);
  },
  'live-screens': async () => {
    const { LIVE_SCREENS } = await import('@/engine/data/live-screens.data');
    provideEngineData('live-screens', LIVE_SCREENS);
  },
  'network-tools': async () => {
    const { NETWORK_TOOLS } = await import('@/engine/data/network-tools.data');
    provideEngineData('network-tools', NETWORK_TOOLS);
  },
  'other-commands': async () => {
    const { OTHER_COMMANDS } = await import('@/engine/data/other-commands.data');
    provideEngineData('other-commands', OTHER_COMMANDS);
  },
  'help-texts': async () => {
    const { HELP_TEXTS } = await import('@/engine/data/help-texts.data');
    provideEngineData('help-texts', HELP_TEXTS);
  },
  'nginx-config': async () => {
    const { NGINX_CONFIG_DATA } = await import('@/engine/data/nginx-config.data');
    provideEngineData('nginx-config', NGINX_CONFIG_DATA);
  },
  packages: async () => {
    const { PACKAGE_DATA } = await import('@/engine/data/packages.data');
    provideEngineData('packages', PACKAGE_DATA);
  },
  // Images
  'node-24-alpine': async () => {
    provideEngineData(
      'node-24-alpine',
      (await import('@/engine/data/node-24-alpine.data')).IMAGE_DATA,
    );
  },
  'node-24-slim': async () => {
    provideEngineData('node-24-slim', (await import('@/engine/data/node-24-slim.data')).IMAGE_DATA);
  },
  'python-3-14-slim': async () => {
    provideEngineData(
      'python-3-14-slim',
      (await import('@/engine/data/python-3-14-slim.data')).IMAGE_DATA,
    );
  },
  'golang-1-27-alpine': async () => {
    provideEngineData(
      'golang-1-27-alpine',
      (await import('@/engine/data/golang-1-27-alpine.data')).IMAGE_DATA,
    );
  },
  'nginx-alpine': async () => {
    provideEngineData('nginx-alpine', (await import('@/engine/data/nginx-alpine.data')).IMAGE_DATA);
  },
  'nginx-latest': async () => {
    provideEngineData('nginx-latest', (await import('@/engine/data/nginx-latest.data')).IMAGE_DATA);
  },
  'postgres-17-alpine': async () => {
    provideEngineData(
      'postgres-17-alpine',
      (await import('@/engine/data/postgres-17-alpine.data')).IMAGE_DATA,
    );
  },
  'postgres-latest': async () => {
    provideEngineData(
      'postgres-latest',
      (await import('@/engine/data/postgres-latest.data')).IMAGE_DATA,
    );
  },
  'redis-alpine': async () => {
    provideEngineData('redis-alpine', (await import('@/engine/data/redis-alpine.data')).IMAGE_DATA);
  },
  'redis-latest': async () => {
    provideEngineData('redis-latest', (await import('@/engine/data/redis-latest.data')).IMAGE_DATA);
  },
  'ubuntu-latest': async () => {
    provideEngineData(
      'ubuntu-latest',
      (await import('@/engine/data/ubuntu-latest.data')).IMAGE_DATA,
    );
  },
};

export async function loadEngineData(names: readonly EngineDataName[]): Promise<void> {
  await Promise.all(names.map((name) => LOADERS[name]()));
}

/** Gives the answer of the engine, after loading whatever the engine misses on the way. */
export async function askWithData<Answer>(ask: () => Answer): Promise<Answer> {
  for (;;) {
    try {
      return ask();
    } catch (error) {
      if (!(error instanceof MissingEngineData)) {
        throw error;
      }
      await loadEngineData([error.dataName]);
    }
  }
}
