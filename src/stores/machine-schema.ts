import { z } from 'astro/zod';
import type { Image, Machine } from '@/engine';

/*
 * The shape of a machine that was saved in the browser. TypeScript compares it with the
 * type of the engine, so a new field there is an error here until it is added.
 */

const texts = z.record(z.string(), z.string());
const owned = { owner: z.string(), group: z.string(), modifiedAtMs: z.number() };

const fileTree = z.record(
  z.string(),
  z.discriminatedUnion('kind', [
    z.object({
      kind: z.literal('directory'),
      mode: z.string(),
      ...owned,
      unknownBytes: z.number().optional(),
    }),
    z.object({
      kind: z.literal('file'),
      mode: z.string(),
      ...owned,
      content: z.string().nullable(),
      sizeBytes: z.number(),
      prints: z.array(z.string()).optional(),
      // An image holds files again, so this part is read only when it is needed.
      savedImages: z.lazy((): z.ZodType<Image[]> => z.array(image)).optional(),
    }),
    z.object({ kind: z.literal('symlink'), ...owned, target: z.string() }),
    z.object({ kind: z.literal('deleted') }),
  ]),
);

const layer = z.object({
  digest: z.string(),
  createdBy: z.string(),
  sizeBytes: z.number(),
  downloadSizeBytes: z.number(),
  isMetadataOnly: z.boolean(),
  createdAtMs: z.number(),
  comment: z.string(),
});

const packages = z.object({
  hasLists: z.boolean(),
  installed: z.array(z.enum(['curl', 'iputils-ping'])),
});

const builtFiles = { baseImageId: z.string(), files: fileTree, packages };

const healthcheck = z.object({
  test: z.array(z.string()),
  intervalMs: z.number(),
  timeoutMs: z.number(),
  retries: z.number(),
  startPeriodMs: z.number(),
});

const image = z.object({
  id: z.string(),
  tags: z.array(z.string()),
  layers: z.array(layer),
  contentSizeBytes: z.number(),
  diskUsageBytes: z.number(),
  createdAtMs: z.number(),
  config: z.object({
    env: texts,
    entrypoint: z.array(z.string()),
    cmd: z.array(z.string()),
    workingDir: z.string(),
    user: z.string(),
    exposedPorts: z.array(z.string()),
    volumePaths: z.array(z.string()),
    labels: texts,
    healthcheck: healthcheck.nullable(),
  }),
  behaviourId: z.enum([
    'one-shot',
    'interactive-shell',
    'web-server',
    'database',
    'cache',
    'node-app',
    'python-app',
    'crash-on-start',
  ]),
  reusedLayerDigests: z.array(z.string()),
  built: z
    .object({
      ...builtFiles,
      stopSignal: z.string(),
      shell: z.array(z.string()),
      manifestDigest: z.string(),
      attestationDigest: z.string(),
      commit: z
        .object({ author: z.string(), message: z.string(), parentId: z.string() })
        .nullable(),
    })
    .nullable(),
  loadedAs: z.string().optional(),
});

const mount = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('volume'),
    volumeName: z.string(),
    target: z.string(),
    isReadOnly: z.boolean(),
  }),
  z.object({
    kind: z.literal('bind'),
    hostPath: z.string(),
    target: z.string(),
    isReadOnly: z.boolean(),
  }),
  z.object({ kind: z.literal('tmpfs'), target: z.string(), sizeBytes: z.number().nullable() }),
]);

const restartPolicy = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('no') }),
  z.object({ kind: z.literal('always') }),
  z.object({ kind: z.literal('unless-stopped') }),
  z.object({ kind: z.literal('on-failure'), maxRetries: z.number().nullable() }),
]);

const startedProgram = z.object({
  pid: z.number(),
  parentPid: z.number(),
  user: z.string(),
  command: z.string(),
  terminal: z.string(),
  startsAtMs: z.number(),
  endsAtMs: z.number().nullable(),
});

const container = z.object({
  id: z.string(),
  name: z.string(),
  imageId: z.string(),
  imageReference: z.string(),
  command: z.array(z.string()),
  entrypoint: z.array(z.string()),
  hostname: z.string(),
  status: z.enum(['created', 'running', 'paused', 'restarting', 'exited', 'dead']),
  health: z.enum(['none', 'starting', 'healthy', 'unhealthy']),
  healthChecks: z.object({
    failingStreak: z.number(),
    log: z.array(
      z.object({
        startMs: z.number(),
        endMs: z.number(),
        exitCode: z.number(),
        output: z.string(),
      }),
    ),
    nextAtMs: z.number().nullable(),
  }),
  healthcheck: healthcheck.nullable(),
  exitCode: z.number().nullable(),
  startError: z.string(),
  createdAtMs: z.number(),
  startedAtMs: z.number().nullable(),
  finishedAtMs: z.number().nullable(),
  isOomKilled: z.boolean(),
  plannedExit: z
    .object({ atMs: z.number(), exitCode: z.number(), isOutOfMemory: z.boolean().optional() })
    .nullable(),
  nextRoundAtMs: z.number().nullable(),
  server: z
    .object({
      program: z.enum(['node', 'python']),
      source: z.string(),
      path: z.string(),
      port: z.number(),
      isOnlyLocal: z.boolean(),
      env: texts,
      packages: z.array(z.string()),
    })
    .nullable(),
  env: texts,
  workingDir: z.string(),
  user: z.string(),
  ports: z.array(
    z.object({
      hostIp: z.string(),
      hostPort: z.number(),
      containerPort: z.number(),
      protocol: z.enum(['tcp', 'udp']),
      binding: z.object({ hostIp: z.string(), hostPort: z.string() }).nullable(),
    }),
  ),
  mounts: z.array(mount),
  endpoints: z.array(
    z.object({ networkId: z.string(), ipAddress: z.string(), aliases: z.array(z.string()) }),
  ),
  limits: z.object({
    memoryBytes: z.number().nullable(),
    memorySwapBytes: z.number().nullable(),
    cpus: z.number().nullable(),
    pids: z.number().nullable(),
  }),
  restartPolicy,
  restarts: z.object({
    count: z.number(),
    waitMs: z.number(),
    nextStartAtMs: z.number().nullable(),
  }),
  programs: z.object({ lastPid: z.number(), started: z.array(startedProgram) }),
  isAutoRemoved: z.boolean(),
  isDetached: z.boolean(),
  isInteractive: z.boolean(),
  hasTty: z.boolean(),
  publishesAllPorts: z.boolean(),
  labels: texts,
  packages,
  built: z.object(builtFiles).nullable(),
  writableLayer: fileTree,
  logs: z.array(
    z.object({ atMs: z.number(), stream: z.enum(['stdout', 'stderr']), text: z.string() }),
  ),
});

const network = z.object({
  id: z.string(),
  name: z.string(),
  driver: z.enum(['bridge', 'host', 'null', 'overlay']),
  subnet: z.string().nullable(),
  gateway: z.string().nullable(),
  isInternal: z.boolean(),
  createdAtMs: z.number(),
  labels: texts,
});

const hostSession = z.object({
  kind: z.literal('host'),
  user: z.string(),
  hostname: z.string(),
  currentDirectory: z.string(),
  env: texts,
  shellVariables: texts,
  lastExitCode: z.number(),
});

const containerSession = z.object({
  kind: z.literal('container'),
  containerId: z.string(),
  shell: z.enum(['sh', 'bash']),
  currentDirectory: z.string(),
  isMainProcess: z.boolean(),
  pid: z.number(),
  command: z.string(),
  openedAtMs: z.number(),
  lastExitCode: z.number(),
  user: z.string(),
  env: texts,
  shellVariables: texts,
  previousDirectory: z.string().nullable(),
});

const buildCacheEntry = z.object({
  key: z.string(),
  id: z.string(),
  kind: z.enum(['step', 'base', 'source']),
  description: z.string(),
  layer: layer.nullable(),
  files: fileTree,
  packages,
  sizeBytes: z.number(),
  isExported: z.boolean(),
  createdAtMs: z.number(),
  lastUsedAtMs: z.number(),
  usageCount: z.number(),
});

export const machineSchema: z.ZodType<Machine> = z.object({
  seed: z.string(),
  eventCount: z.number(),
  images: z.record(z.string(), image),
  detachedImages: z.record(z.string(), image),
  containers: z.record(z.string(), container),
  networks: z.record(z.string(), network),
  volumes: z.record(
    z.string(),
    z.object({ name: z.string(), createdAtMs: z.number(), files: fileTree, labels: texts }),
  ),
  buildCache: z.record(z.string(), buildCacheEntry),
  registries: z.record(
    z.string(),
    z.object({
      host: z.string(),
      requiresLogin: z.boolean(),
      isLoggedIn: z.boolean(),
      repositories: z.record(z.string(), z.record(z.string(), image)),
    }),
  ),
  hostFiles: fileTree,
  sessions: z.tuple([hostSession], z.discriminatedUnion('kind', [hostSession, containerSession])),
});
