import { containerFileView, findEntry } from '../files/file-view';
import type { FileView } from '../files/file-view';
import { isSameOrInside } from '../files/paths';
import type { BuiltFiles, Container, FileTree, Image, PackageState } from '../types/machine';
import type { StageConfig } from './stage-config';

/** The files of a stage so far: those of its base image, and what the steps changed. */
export type StageFiles = BuiltFiles;

export const NO_PACKAGES: PackageState = { hasLists: false, installed: [] };

export function filesOfImage(image: Image): StageFiles {
  const { built } = image;
  return built === null
    ? { baseImageId: image.id, files: {}, packages: NO_PACKAGES }
    : { baseImageId: built.baseImageId, files: built.files, packages: built.packages };
}

export const SCRATCH_FILES: StageFiles = { baseImageId: '', files: {}, packages: NO_PACKAGES };

/** Puts the layer of a step on top. */
export function addLayer(below: StageFiles, changes: FileTree, packages: PackageState): StageFiles {
  const files = { ...below.files };
  for (const [path, entry] of Object.entries(changes)) {
    if (entry.kind === 'deleted') {
      removeBelow(files, path);
    }
    // The mark stays, because the base image may have the path as well.
    files[path] = entry;
  }
  return {
    baseImageId: below.baseImageId,
    files,
    packages: {
      hasLists: below.packages.hasLists || packages.hasLists,
      installed: [...new Set([...below.packages.installed, ...packages.installed])],
    },
  };
}

function removeBelow(files: FileTree, deletedPath: string): void {
  for (const path of Object.keys(files)) {
    if (isSameOrInside(path, deletedPath)) {
      Reflect.deleteProperty(files, path);
    }
  }
}

export interface BuildContainerInput {
  id: string;
  imageId: string;
  files: StageFiles;
  config: Pick<StageConfig, 'env' | 'user' | 'workingDir'>;
  command: string[];
  nowMs: number;
}

/** The hostname that every RUN command sees. */
export const BUILD_HOSTNAME = 'buildkitsandbox';

/** The container in which a RUN command runs. The machine never keeps it. */
export function createBuildContainer(input: BuildContainerInput): Container {
  const { config, nowMs } = input;
  return {
    id: input.id,
    name: 'build',
    imageId: input.imageId,
    imageReference: '',
    command: input.command,
    entrypoint: [],
    hostname: BUILD_HOSTNAME,
    status: 'created',
    health: 'none',
    healthChecks: { failingStreak: 0, log: [], nextAtMs: null },
    healthcheck: null,
    exitCode: null,
    startError: '',
    createdAtMs: nowMs,
    startedAtMs: null,
    finishedAtMs: null,
    isOomKilled: false,
    plannedExit: null,
    nextRoundAtMs: null,
    server: null,
    env: config.env,
    workingDir: config.workingDir,
    user: config.user,
    ports: [],
    mounts: [],
    endpoints: [],
    limits: { memoryBytes: null, memorySwapBytes: null, cpus: null, pids: null },
    restartPolicy: { kind: 'no' },
    restarts: { count: 0, waitMs: 0, nextStartAtMs: null },
    programs: { lastPid: 0, started: [] },
    isAutoRemoved: false,
    isDetached: false,
    isInteractive: false,
    hasTty: false,
    publishesAllPorts: false,
    labels: {},
    packages: NO_PACKAGES,
    built: input.files,
    writableLayer: {},
    logs: [],
  };
}

const NO_CONFIG = { env: {}, user: '', workingDir: '/' };

/** What a COPY can see of a stage. */
export function viewOfStage(files: StageFiles): FileView {
  const input = { id: '', imageId: '', config: NO_CONFIG, command: [], nowMs: 0 };
  const view = containerFileView(createBuildContainer({ ...input, files }));
  // Docker writes its own files only into containers.
  const isOfDocker = (layer: FileTree) => layer['/.dockerenv'] !== undefined;
  const layers = view.layers.filter((layer) => !isOfDocker(layer));
  return files.baseImageId === '' ? { ...view, layers, knownTrees: ['/'] } : { ...view, layers };
}

export function hasDirectory(view: FileView, path: string): boolean {
  return path === '/' || findEntry(view, path)?.kind === 'directory';
}
