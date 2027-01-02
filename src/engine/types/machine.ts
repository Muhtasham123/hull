/** Everything that exists on the simulated computer. Plain data, safe to save as JSON. */
export interface Machine {
  /** Makes generated IDs different between labs but the same between runs. */
  seed: string;
  /** Goes up by one for every applied event. Used to generate unique IDs. */
  eventCount: number;
  images: Record<string, Image>;
  /**
   * Images that were removed while a container still used them, as a build with the same tag
   * does. No command finds them any more, and they go with their last container.
   */
  detachedImages: Record<string, Image>;
  containers: Record<string, Container>;
  networks: Record<string, Network>;
  volumes: Record<string, Volume>;
  buildCache: Record<string, BuildCacheEntry>;
  /** Registries the simulated computer can reach, by host name. */
  registries: Record<string, Registry>;
  /** Files on the student's own computer, by absolute path. */
  hostFiles: FileTree;
  /** The shells that are open. The last one is active. The first is always the host. */
  sessions: [HostSession, ...ShellSession[]];
}

export type FileTree = Record<string, FileEntry>;

/** "mode" is the text "ls -l" prints, such as "drwxr-xr-x". */
export type FileEntry =
  | {
      kind: 'directory';
      mode: string;
      owner: string;
      group: string;
      modifiedAtMs: number;
      /** Set when it holds more than the simulator knows, such as an installed package. */
      unknownBytes?: number;
    }
  | {
      kind: 'file';
      mode: string;
      owner: string;
      group: string;
      /** Null when the recording did not keep the contents, such as for a program. */
      content: string | null;
      sizeBytes: number;
      /** Set for a program that "go build" made: the lines it prints. */
      prints?: string[];
      /** Set for an archive that "docker save" wrote: each image, with the names it was saved by. */
      savedImages?: Image[];
      modifiedAtMs: number;
    }
  /** A symbolic link, such as "/bin" pointing to "usr/bin" in Ubuntu. */
  | { kind: 'symlink'; owner: string; group: string; target: string; modifiedAtMs: number }
  /** Only in a container's writable layer: a file of the image that was deleted. */
  | { kind: 'deleted' };

export interface Image {
  /** Full digest, starting with "sha256:". */
  id: string;
  /** Full names such as "nginx:alpine". Empty when the image is dangling. */
  tags: string[];
  /** Oldest first, as they are stacked. "docker history" lists them newest first. */
  layers: ImageLayer[];
  /** Compressed size, as downloaded. */
  contentSizeBytes: number;
  /** Size on disk after unpacking, including the compressed copy. */
  diskUsageBytes: number;
  createdAtMs: number;
  config: ImageConfig;
  /** What the main process does when a container starts. */
  behaviourId: BehaviourId;
  /**
   * Layers this image found on the computer instead of downloading them. Docker keeps a
   * downloaded layer only while an image that downloaded it is here, so after that image
   * is removed the next pull downloads the layer again.
   */
  reusedLayerDigests: string[];
  /** Null for a pulled image, whose files are in the catalogue. */
  built: BuiltImage | null;
  /** Set when "docker load" brought it: the name in the archive, or '' without one. */
  loadedAs?: string;
}

/** What a build or "docker commit" put on top of an image of the catalogue. */
export interface BuiltFiles {
  /** The ID of the catalogue image below. Empty for an image made "FROM scratch". */
  baseImageId: string;
  /** Files added or changed since that image. */
  files: FileTree;
  packages: PackageState;
}

/** The files, and what Docker prints about an image that no registry knows. */
export interface BuiltImage extends BuiltFiles {
  /** Empty when neither the Dockerfile nor the image below sets one. */
  stopSignal: string;
  /** What runs the RUN, CMD and ENTRYPOINT lines. Empty when SHELL never set it. */
  shell: string[];
  /** What "docker image prune" deletes after the image's own ID. */
  manifestDigest: string;
  attestationDigest: string;
  /** Set when "docker commit" made the image, and not a build. */
  commit: ImageCommit | null;
}

export interface ImageCommit {
  author: string;
  message: string;
  /** The image that the container was made from. */
  parentId: string;
}

export interface ImageLayer {
  /** Digest of the compressed layer. Empty for a metadata-only step. */
  digest: string;
  /** The Dockerfile instruction, as shown by "docker history". */
  createdBy: string;
  /** Size of the unpacked files, as "docker history" shows it. */
  sizeBytes: number;
  /** Compressed size, as downloaded. Zero for a metadata-only step. */
  downloadSizeBytes: number;
  /** True for ENV, CMD and similar, which add settings but no files. */
  isMetadataOnly: boolean;
  createdAtMs: number;
  /** The COMMENT column of "docker history", such as "buildkit.dockerfile.v0". */
  comment: string;
}

export interface ImageConfig {
  env: Record<string, string>;
  entrypoint: string[];
  cmd: string[];
  workingDir: string;
  user: string;
  /** For example "80/tcp". */
  exposedPorts: string[];
  volumePaths: string[];
  labels: Record<string, string>;
  healthcheck: Healthcheck | null;
}

/** A time or a number of 0 was not set, so Docker uses its own. */
export interface Healthcheck {
  /** "CMD-SHELL" and a line, "CMD" and words, or only "NONE". */
  test: string[];
  intervalMs: number;
  timeoutMs: number;
  retries: number;
  startPeriodMs: number;
}

export type BehaviourId =
  | 'one-shot'
  | 'interactive-shell'
  | 'web-server'
  | 'database'
  | 'cache'
  | 'node-app'
  | 'python-app'
  | 'crash-on-start';

/** What the health check of a container found so far. */
export interface HealthChecks {
  /** How many checks failed one after the other. */
  failingStreak: number;
  /** The newest results, oldest first. */
  log: HealthProbe[];
  /** Null while nothing is checked. */
  nextAtMs: number | null;
}

export interface HealthProbe {
  startMs: number;
  endMs: number;
  /** -1 when the command did not start or took too long. */
  exitCode: number;
  output: string;
}

export type ContainerStatus = 'created' | 'running' | 'paused' | 'restarting' | 'exited' | 'dead';
export type HealthStatus = 'none' | 'starting' | 'healthy' | 'unhealthy';

/** What Docker remembers to carry out the restart policy. */
export interface RestartState {
  /** How often the policy started the container again. A start by hand sets it back to 0. */
  count: number;
  /** The wait before the last of these starts. It doubles each time. */
  waitMs: number;
  /** When the next start comes. Null unless the status is "restarting". */
  nextStartAtMs: number | null;
}

/** Which process IDs are taken, and what runs next to the image's own processes. */
export interface ProgramState {
  /** The last process ID given out since the container started. The main process has 1. */
  lastPid: number;
  /** Programs of "docker exec -d", and those a shell of the main process waits for. */
  started: StartedProgram[];
}

export interface StartedProgram {
  /** 1 when a shell that is the main process became this program. */
  pid: number;
  /** The process that started it, 0 for "docker exec". */
  parentPid: number;
  user: string;
  command: string;
  /** "pts/0", or "?" without a terminal, as "ps" shows it. */
  terminal: string;
  startsAtMs: number;
  /** Null when it runs until the container ends. */
  endsAtMs: number | null;
}

/** What "apt-get" or "apk" changed. The files they wrote come from the recordings. */
export interface PackageState {
  /** The package lists of "apt-get update" or "apk update" are on the disk. */
  hasLists: boolean;
  installed: SimulatedPackage[];
}

export type SimulatedPackage = 'curl' | 'iputils-ping';

/** A small web server written by the student: src/engine/app-programs says which ones work. */
export interface AppServer {
  program: 'node' | 'python';
  /** The program as it was when it started. Changing the file later does not change it. */
  source: string;
  /** Where the program was read, such as "/app/server.js". */
  path: string;
  port: number;
  /** True for a server on 127.0.0.1, which nobody outside the container reaches. */
  isOnlyLocal: boolean;
  env: Record<string, string>;
  /** The installed packages that the program can use, such as "express". */
  packages: string[];
}

/** A main process that ends by itself, such as "sleep 5", ends at atMs with exitCode. */
export interface PlannedExit {
  atMs: number;
  exitCode: number;
  /** Set when the kernel ends it then, because the container's memory is full. */
  isOutOfMemory?: boolean;
}

export interface Container {
  id: string;
  name: string;
  imageId: string;
  /** The name the student typed, shown in the IMAGE column. */
  imageReference: string;
  /** The whole command line of the main process: the entrypoint, then the command. */
  command: string[];
  /** The first words of "command": the image's ENTRYPOINT, or what --entrypoint gave. */
  entrypoint: string[];
  /** The first 12 characters of the ID, unless --hostname gave another. */
  hostname: string;
  status: ContainerStatus;
  health: HealthStatus;
  healthChecks: HealthChecks;
  /** The image's HEALTHCHECK, unless --no-healthcheck turned it off. */
  healthcheck: Healthcheck | null;
  exitCode: number | null;
  /** Why Docker could not start the container the last time it tried. '' when it could. */
  startError: string;
  createdAtMs: number;
  startedAtMs: number | null;
  finishedAtMs: number | null;
  /** The kernel ended one of its programs for using too much memory, since its last start. */
  isOomKilled: boolean;
  /** When and how the main process will end by itself. Null when it runs until stopped. */
  plannedExit: PlannedExit | null;
  /** When an endless loop that is the main process starts its next round. Null without one. */
  nextRoundAtMs: number | null;
  /** The student's own web server that runs in it. Null without one. */
  server: AppServer | null;
  env: Record<string, string>;
  workingDir: string;
  user: string;
  ports: PublishedPort[];
  mounts: Mount[];
  endpoints: NetworkEndpoint[];
  limits: ResourceLimits;
  restartPolicy: RestartPolicy;
  restarts: RestartState;
  programs: ProgramState;
  isAutoRemoved: boolean;
  isDetached: boolean;
  /** "-i": the main process keeps its input open. */
  isInteractive: boolean;
  hasTty: boolean;
  /** "-P": every exposed port is published on a free host port. */
  publishesAllPorts: boolean;
  labels: Record<string, string>;
  packages: PackageState;
  /** What the image adds to one of the catalogue. Null for a container of a pulled image. */
  built: BuiltFiles | null;
  /** Files added or changed since the image: the writable layer, without those of "packages". */
  writableLayer: FileTree;
  logs: LogLine[];
}

export interface PublishedPort {
  hostIp: string;
  hostPort: number;
  containerPort: number;
  protocol: 'tcp' | 'udp';
  /** What "-p" asked for, as "docker inspect" shows it in PortBindings. Null for "-P". */
  binding: PortBinding | null;
}

/** Empty text where "-p" left the address or the host port out, as in "-p 80". */
export interface PortBinding {
  hostIp: string;
  hostPort: string;
}

export type Mount =
  | { kind: 'volume'; volumeName: string; target: string; isReadOnly: boolean }
  | { kind: 'bind'; hostPath: string; target: string; isReadOnly: boolean }
  | { kind: 'tmpfs'; target: string; sizeBytes: number | null };

export interface NetworkEndpoint {
  networkId: string;
  ipAddress: string;
  aliases: string[];
}

export interface ResourceLimits {
  memoryBytes: number | null;
  /** Memory plus swap. Null for Docker's default, twice the memory; -1 for no limit. */
  memorySwapBytes: number | null;
  cpus: number | null;
  pids: number | null;
}

export type RestartPolicy =
  | { kind: 'no' }
  | { kind: 'always' }
  | { kind: 'unless-stopped' }
  | { kind: 'on-failure'; maxRetries: number | null };

export interface LogLine {
  atMs: number;
  stream: 'stdout' | 'stderr';
  text: string;
}

export interface Network {
  id: string;
  name: string;
  driver: 'bridge' | 'host' | 'null' | 'overlay';
  subnet: string | null;
  gateway: string | null;
  isInternal: boolean;
  createdAtMs: number;
  labels: Record<string, string>;
}

export interface Volume {
  name: string;
  createdAtMs: number;
  files: FileTree;
  labels: Record<string, string>;
}

/** One thing a build keeps, so that the next one does not have to do it again. */
export interface BuildCacheEntry {
  key: string;
  /** 25 letters and digits, as "docker builder prune" prints it. */
  id: string;
  /** A step of a Dockerfile, a layer of a base image, or files sent by the docker command. */
  kind: 'step' | 'base' | 'source';
  description: string;
  /** Null for sent files, which are not part of any image. */
  layer: ImageLayer | null;
  /** What the step added or changed, or the files that were sent. */
  files: FileTree;
  packages: PackageState;
  sizeBytes: number;
  /** An image was made from it, so its compressed copy is here too. */
  isExported: boolean;
  createdAtMs: number;
  lastUsedAtMs: number;
  usageCount: number;
}

export interface Registry {
  host: string;
  requiresLogin: boolean;
  isLoggedIn: boolean;
  /** Repository name to the images it holds, by tag. */
  repositories: Record<string, Record<string, Image>>;
}

export interface HostSession {
  kind: 'host';
  user: string;
  hostname: string;
  currentDirectory: string;
  /** Exported variables, which programs such as "env" see. */
  env: Record<string, string>;
  /** Variables set without "export", such as "NAME=web". Only the shell sees them. */
  shellVariables: Record<string, string>;
  /** What "$?" gives: the exit code of the last command. */
  lastExitCode: number;
}

export interface ContainerSession {
  kind: 'container';
  containerId: string;
  shell: 'sh' | 'bash';
  currentDirectory: string;
  /** True when leaving this shell also stops the container. */
  isMainProcess: boolean;
  /** The shell's process ID inside the container. */
  pid: number;
  /** The shell as it was typed, such as "sh" or "/bin/sh", which "ps" shows. */
  command: string;
  openedAtMs: number;
  /** What "$?" gives: the exit code of the last command. */
  lastExitCode: number;
  /** Who the shell runs as: "docker exec -u", or else the container's own user. */
  user: string;
  /** Exported here or given by "docker exec -e", on top of the container's own. */
  env: Record<string, string>;
  /** Variables set without "export", such as "NAME=web". Only the shell sees them. */
  shellVariables: Record<string, string>;
  /** Where the shell was before the last "cd". Null until then. */
  previousDirectory: string | null;
}

export type ShellSession = HostSession | ContainerSession;
