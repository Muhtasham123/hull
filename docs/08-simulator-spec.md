# 08. Simulator specification

The contract for `src/engine`. The code blocks with a file path are complete and have been compiled and tested together; copy them as they are, then extend them.

**Target versions:** Docker Engine 29.10 and Docker Compose 5.8, on Linux. Exact output samples are in [real-output](real-output/README.md).

## 1. Machine

```ts title="src/engine/types/machine.ts"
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
```

### Rules the machine always obeys

These are checked by `assertMachineIsValid(machine)` in tests, after every step of every plan.

1. Every container's `imageId` exists in `images` or `detachedImages`, never in both. Every image in `detachedImages` has a container and no tags.
2. Container names are unique, and so are network and volume names.
3. No two running containers publish the same host IP, port and protocol.
4. An IP address is used once per network and lies inside its subnet.
5. `bridge`, `host` and `none` networks always exist.
6. A running container has `startedAtMs`. An exited one also has `finishedAtMs` and an `exitCode`. A container that starts again keeps the `finishedAtMs` of its last exit, as `docker inspect` shows in `State.FinishedAt` (recorded in `docs/real-output/10-inspect.md`).
7. An image tag belongs to one image.
8. Every named volume in a mount exists.

## 2. Events

Events say **what happened**, in the past tense. There are two kinds:

- **State events** change the machine.
- **Trace events** start with `trace.` and change nothing. They describe activity that students should see but that leaves no mark, such as a request to the daemon or a DNS lookup.

```ts title="src/engine/types/events.ts"
import type {
  BuildCacheEntry,
  Container,
  FileEntry,
  HealthStatus,
  Image,
  LogLine,
  Network,
  NetworkEndpoint,
  PlannedExit,
  ShellSession,
  Volume,
} from './machine';

export type MachineEvent = StateEvent | TraceEvent;

export type StateEvent =
  // Images
  | { type: 'image.added'; image: Image }
  | { type: 'image.tagged'; imageId: string; tag: string }
  | { type: 'image.untagged'; imageId: string; tag: string }
  | { type: 'image.removed'; imageId: string }
  | { type: 'build-cache.stored'; entry: BuildCacheEntry }
  | { type: 'build-cache.removed'; keys: string[] }
  // Registries
  | { type: 'registry.logged-in'; host: string }
  | { type: 'registry.logged-out'; host: string }
  | { type: 'registry.image-pushed'; host: string; repository: string; tag: string; image: Image }
  // Containers
  | { type: 'container.created'; container: Container }
  | {
      type: 'container.started';
      containerId: string;
      atMs: number;
      plannedExit: PlannedExit | null;
      /** A start by hand sets the restart count back to 0. */
      startedBy: 'student' | 'restart-policy';
    }
  | { type: 'container.paused'; containerId: string }
  | { type: 'container.unpaused'; containerId: string }
  /** A program wanted more memory than the container may use, so the kernel ended it. */
  | { type: 'container.memory-exhausted'; containerId: string }
  | { type: 'container.exited'; containerId: string; atMs: number; exitCode: number }
  /**
   * Docker could not start the main process, so the container never ran and its status stays
   * as it was. "error" is the daemon's message, which "docker inspect" shows.
   */
  | { type: 'container.start-failed'; containerId: string; exitCode: number; error: string }
  /** The main process ended, and the restart policy starts it again after a wait. */
  | {
      type: 'container.restarting';
      containerId: string;
      atMs: number;
      exitCode: number;
      waitMs: number;
      nextStartAtMs: number;
    }
  /** An endless loop, the main process, has planned its round from atMs up to nextRoundAtMs. */
  | {
      type: 'container.round-planned';
      containerId: string;
      atMs: number;
      nextRoundAtMs: number;
    }
  /** Programs took process IDs up to lastPid. "programs" are the ones that keep running. */
  | {
      type: 'container.programs-started';
      containerId: string;
      lastPid: number;
      programs: StartedProgram[];
    }
  /** A web server of the student now waits for requests. It ends with the container. */
  | { type: 'container.server-started'; containerId: string; server: AppServer }
  /** "apt-get" or "apk" fetched its lists or installed something. */
  | { type: 'container.packages-changed'; containerId: string; packages: PackageState }
  | { type: 'container.renamed'; containerId: string; name: string }
  /** "docker update": new limits or a new restart policy. */
  | {
      type: 'container.updated';
      containerId: string;
      limits: ResourceLimits;
      restartPolicy: RestartPolicy;
    }
  | { type: 'container.removed'; containerId: string }
  | { type: 'container.health-changed'; containerId: string; health: HealthStatus }
  | {
      type: 'container.health-checked';
      containerId: string;
      /** Null when checks were left out after a long absence, or none can follow. */
      probe: HealthProbe | null;
      failingStreak: number;
      nextAtMs: number | null;
    }
  | { type: 'container.logged'; containerId: string; lines: LogLine[] }
  | { type: 'container.file-written'; containerId: string; path: string; entry: FileEntry }
  | { type: 'container.file-deleted'; containerId: string; path: string }
  // Networks
  | { type: 'network.created'; network: Network }
  | { type: 'network.removed'; networkId: string }
  | { type: 'network.connected'; containerId: string; endpoint: NetworkEndpoint }
  | { type: 'network.disconnected'; containerId: string; networkId: string }
  // Volumes
  | { type: 'volume.created'; volume: Volume }
  | { type: 'volume.removed'; volumeName: string }
  | { type: 'volume.file-written'; volumeName: string; path: string; entry: FileEntry }
  | { type: 'volume.file-deleted'; volumeName: string; path: string }
  // Student's computer and shell
  | { type: 'host.file-written'; path: string; entry: FileEntry }
  | { type: 'host.file-deleted'; path: string }
  | { type: 'session.opened'; session: ShellSession }
  | { type: 'session.closed' }
  | { type: 'session.directory-changed'; path: string }
  /** Sets an exported variable of the active shell, as "export NAME=value" does. */
  | { type: 'session.variable-set'; name: string; value: string }
  /** Sets a variable of the active shell that programs do not see, as "NAME=value" does. */
  | { type: 'session.shell-variable-set'; name: string; value: string }
  /** Remembers the exit code of a line in the active shell, for "$?". */
  | { type: 'session.exit-code-set'; exitCode: number };

export type SignalName = 'SIGTERM' | 'SIGQUIT' | 'SIGINT' | 'SIGKILL';

export type TraceEvent =
  | { type: 'trace.api-request'; method: string; path: string }
  | { type: 'trace.registry-request'; host: string; purpose: 'manifest' | 'login' | 'search' }
  | { type: 'trace.layer-download'; host: string; digest: string; sizeBytes: number }
  | { type: 'trace.layer-extract'; digest: string }
  | { type: 'trace.layer-upload'; host: string; digest: string; alreadyExists: boolean }
  | { type: 'trace.build-context-sent'; fileCount: number; sizeBytes: number }
  /** The Dockerfile was read: the Build scene shows its lines from now on. */
  | { type: 'trace.build-planned'; stages: readonly BuildOutlineStage[] }
  | {
      type: 'trace.build-step';
      instruction: string;
      /** Where the instruction starts in the Dockerfile. The first line is 1. */
      line: number;
      layerDigest: string | null;
      /** The size of that layer. 0 without one. */
      sizeBytes: number;
      isCached: boolean;
    }
  /** The build stops. The line is null when the mistake is not in one line. */
  | { type: 'trace.build-failed'; line: number | null }
  | { type: 'trace.namespaces-created'; containerId: string; namespaces: string[] }
  | { type: 'trace.cgroup-created'; containerId: string }
  | { type: 'trace.filesystem-mounted'; containerId: string; layerCount: number }
  | { type: 'trace.process-signal'; containerId: string; signal: SignalName }
  | { type: 'trace.port-conflict'; hostPort: number; holderContainerId: string }
  | { type: 'trace.dns-lookup'; containerId: string; name: string; answer: string | null }
  /** "nano" and the like: the page opens this file of the student's computer. */
  | { type: 'trace.editor-opened'; path: string }
  | {
      type: 'trace.packet';
      from: PacketEnd;
      to: PacketEnd;
      label: string;
      isDelivered: boolean;
      /** The published port of the student's computer that it goes through, if any. */
      throughPort: number | null;
    };

/** One stage of a Dockerfile, for the machine view. */
export interface BuildOutlineStage {
  /** Null for a stage without "AS name". */
  name: string | null;
  /** False when the result does not use the stage, so the build leaves it out. */
  isNeeded: boolean;
  lines: readonly BuildOutlineLine[];
}

export interface BuildOutlineLine {
  line: number;
  text: string;
  /** What the line adds: the layers of a base image, one layer, or only a setting. */
  makes: 'base' | 'layer' | 'nothing';
}

export type PacketEnd =
  { kind: 'host' } | { kind: 'internet' } | { kind: 'container'; containerId: string };
```

**Adding an event:** first check whether an existing one fits. If not, add it to the union. TypeScript then fails in the reducer and in `cuesForEvent` until both handle it.

## 3. Plans

```ts title="src/engine/types/plan.ts"
import type { MachineEvent } from './events';

export type OutputTone = 'normal' | 'error' | 'dim' | 'success' | 'warning' | 'info' | 'hint';

export interface OutputLine {
  stream: 'stdout' | 'stderr';
  text: string;
  tone: OutputTone;
  /**
   * Lines with the same key replace each other on screen, the way "docker pull"
   * updates its progress. Null for ordinary lines.
   */
  replaceKey: string | null;
  /**
   * False when the text does not end its line, as after "echo -n": the next output or
   * the prompt follows on the same line, and a pipe or a file gets no newline.
   */
  hasNewline: boolean;
  /**
   * True when the text moves the cursor or clears the screen, as "clear" and "top" do. In
   * every other line the shell shows control codes to nobody and leaves them out.
   */
  controlsScreen?: true;
}

export interface ExecutionStep {
  /** Short name for the step list, such as "Pull layer 2 of 3". */
  title: string;
  /** One plain sentence for the student. Null hides the step from step mode. */
  narration: string | null;
  events: MachineEvent[];
  output: OutputLine[];
  /** Duration at 1x speed. */
  durationMs: number;
  /** What Ctrl+C reaches while this step plays. Null: it only drops the steps that are left. */
  attachment: Attachment | null;
}

export type Attachment = ForegroundContainer | FollowingLogs | Question | LiveView | RunningBuild;

/** "docker logs -f": new lines of the container's log are printed as they come. */
export interface FollowingLogs {
  kind: 'following-logs';
  containerId: string;
  /** "-t": Docker's own time stands in front of each line. */
  hasTimestamps: boolean;
  /** Lines written up to this time are on the screen already. */
  shownUntilMs: number;
}

/** "docker build". Ctrl+C stops it, and the steps that are finished stay in the build cache. */
export interface RunningBuild {
  kind: 'build';
  /** How the list of steps looks when it is stopped here, with the error below it. */
  canceledOutput: OutputLine[];
}

/** "Are you sure you want to continue? [y/N]". The next typed line is the answer. */
export interface Question {
  kind: 'question';
  /** The words of the command that does the work after a yes. */
  wordsWhenYes: string[];
}

/** A program that draws its screen again and again, until a key or Ctrl+C ends it. */
export type LiveView = StatsView | TopView;

interface LiveViewBase {
  kind: 'live-view';
  nextFrameAtMs: number;
}

/** "docker stats" without --no-stream. Only Ctrl+C ends it. */
export interface StatsView extends LiveViewBase {
  program: 'stats';
  /** The containers as typed. Empty for every running one. */
  typedNames: string[];
  isAll: boolean;
  format: string | null;
}

/** "top" inside a container. "q" ends it too. */
export interface TopView extends LiveViewBase {
  program: 'top';
  containerId: string;
  user: string;
  pid: number;
  parentPid: number;
  terminal: string;
  /** How many screens it has drawn. */
  frameCount: number;
}

export interface ForegroundContainer {
  kind: 'foreground-container';
  containerIds: string[];
  /** How often Ctrl+C was already pressed and ignored. */
  ignoredInterrupts: number;
  /**
   * The shell of "sh -c '...'" while it waits for one of its commands. Null when what runs
   * now is the main process itself.
   */
  waitingShell: 'sh' | 'bash' | null;
  /**
   * For an endless loop: lines it wrote up to this time are on the screen already, and newer
   * ones are printed as they come. Null for a program whose steps print its lines.
   */
  shownUntilMs: number | null;
}

/** What Ctrl+C can reach: something attached, a command that is playing, or the prompt. */
export type InterruptTarget = Attachment | { kind: 'command' } | { kind: 'prompt' };

export interface CommandPlan {
  steps: ExecutionStep[];
  exitCode: number;
  /** Set when the command keeps running after its last step. */
  attachment: Attachment | null;
}
```

**Durations.** A whole command should feel lively, not realistic: normally 0.6 to 4 seconds at 1x, and never more than 8. A pull that takes 30 seconds in real life takes about 3 here. Steps that only print text take 0. The steps of a pull share a fixed time, so an image with many layers takes no longer than one with a few. The machine view can make a step last longer, until everything that travels has arrived.

**Narration.** Every step that changes what the machine view shows has a sentence that explains it.

## 4. Applying events

```ts title="src/engine/state/apply-event.ts"
import { produce } from 'immer';
import type { MachineEvent } from '../types/events';
import type { Container, Machine } from '../types/machine';

/** Returns the machine as it is after one event. The machine passed in is not changed. */
export function applyEvent(machine: Machine, event: MachineEvent): Machine {
  return produce(machine, (draft) => {
    draft.eventCount += 1;
    changeMachine(draft, event);
  });
}

export function applyEvents(machine: Machine, events: readonly MachineEvent[]): Machine {
  return events.reduce(applyEvent, machine);
}

/*
 * This switch is long on purpose: it lists every change that can happen, in one place.
 * When a case grows past a few lines, move its body to the matching "*-events.ts" file.
 */
// eslint-disable-next-line complexity
function changeMachine(draft: Machine, event: MachineEvent): void {
  switch (event.type) {
    // Images
    case 'image.added':
      draft.images[event.image.id] = event.image;
      // A build that gives the same image again brings it back into sight.
      removeEntry(draft.detachedImages, event.image.id);
      return;
    case 'image.tagged':
      moveTag(draft, event.imageId, event.tag);
      return;
    case 'image.untagged': {
      const image = requireEntry(draft.images, event.imageId, 'image');
      image.tags = image.tags.filter((tag) => tag !== event.tag);
      return;
    }
    case 'image.removed':
      removeImage(draft, event.imageId);
      return;
    case 'build-cache.stored':
      draft.buildCache[event.entry.key] = event.entry;
      return;
    case 'build-cache.removed':
      for (const key of event.keys) {
        delete draft.buildCache[key];
      }
      return;

    // Registries
    case 'registry.logged-in':
      requireEntry(draft.registries, event.host, 'registry').isLoggedIn = true;
      return;
    case 'registry.logged-out':
      requireEntry(draft.registries, event.host, 'registry').isLoggedIn = false;
      return;
    case 'registry.image-pushed': {
      const registry = requireEntry(draft.registries, event.host, 'registry');
      const tags = (registry.repositories[event.repository] ??= {});
      tags[event.tag] = event.image;
      return;
    }

    // Containers
    case 'container.created':
      draft.containers[event.container.id] = event.container;
      return;
    case 'container.started': {
      const container = requireContainer(draft, event.containerId);
      container.status = 'running';
      container.startedAtMs = event.atMs;
      container.exitCode = null;
      container.startError = '';
      container.plannedExit = event.plannedExit;
      container.programs = { lastPid: LAST_PID_OF_START, started: [] };
      container.restarts.nextStartAtMs = null;
      if (event.startedBy === 'student') {
        container.restarts = { count: 0, waitMs: 0, nextStartAtMs: null };
      }
      startHealthChecks(container, event.atMs);
      return;
    }
    case 'container.paused':
      requireContainer(draft, event.containerId).status = 'paused';
      return;
    case 'container.unpaused':
      requireContainer(draft, event.containerId).status = 'running';
      return;
    case 'container.exited': {
      const container = requireContainer(draft, event.containerId);
      container.status = 'exited';
      container.restarts.nextStartAtMs = null;
      endMainProcess(container, event);
      return;
    }
    case 'container.start-failed':
      failToStart(requireContainer(draft, event.containerId), event);
      return;
    case 'container.restarting': {
      const container = requireContainer(draft, event.containerId);
      container.status = 'restarting';
      container.restarts = {
        count: container.restarts.count + 1,
        waitMs: event.waitMs,
        nextStartAtMs: event.nextStartAtMs,
      };
      endMainProcess(container, event);
      return;
    }
    case 'container.round-planned':
      goOnWithLoop(requireContainer(draft, event.containerId), event);
      return;
    case 'container.programs-started': {
      const { programs } = requireContainer(draft, event.containerId);
      programs.lastPid = event.lastPid;
      programs.started.push(...event.programs);
      return;
    }
    case 'container.packages-changed':
      requireContainer(draft, event.containerId).packages = event.packages;
      return;
    case 'container.renamed':
      requireContainer(draft, event.containerId).name = event.name;
      return;
    case 'container.updated': {
      const container = requireContainer(draft, event.containerId);
      container.limits = event.limits;
      container.restartPolicy = event.restartPolicy;
      return;
    }
    case 'container.removed':
      removeContainer(draft, event.containerId);
      return;
    case 'container.health-changed':
      requireContainer(draft, event.containerId).health = event.health;
      return;
    case 'container.health-checked':
      noteHealthCheck(requireContainer(draft, event.containerId), event);
      return;
    case 'container.logged':
      requireContainer(draft, event.containerId).logs.push(...event.lines);
      return;
    case 'container.file-written':
      requireContainer(draft, event.containerId).writableLayer[event.path] = event.entry;
      return;
    case 'container.file-deleted':
      removeEntry(requireContainer(draft, event.containerId).writableLayer, event.path);
      return;

    // Networks
    case 'network.created':
      draft.networks[event.network.id] = event.network;
      return;
    case 'network.removed':
      removeEntry(draft.networks, event.networkId);
      return;
    case 'network.connected': {
      // Starting again reconnects a network the container is already on.
      const container = requireContainer(draft, event.containerId);
      container.endpoints = [
        ...container.endpoints.filter((endpoint) => endpoint.networkId !== event.endpoint.networkId),
        event.endpoint,
      ];
      return;
    }
    case 'network.disconnected': {
      const container = requireContainer(draft, event.containerId);
      container.endpoints = container.endpoints.filter(
        (endpoint) => endpoint.networkId !== event.networkId,
      );
      return;
    }

    // Volumes
    case 'volume.created':
      draft.volumes[event.volume.name] = event.volume;
      return;
    case 'volume.removed':
      removeEntry(draft.volumes, event.volumeName);
      return;
    case 'volume.file-written':
      requireEntry(draft.volumes, event.volumeName, 'volume').files[event.path] = event.entry;
      return;
    case 'volume.file-deleted':
      removeEntry(requireEntry(draft.volumes, event.volumeName, 'volume').files, event.path);
      return;

    // Student's computer and shell
    case 'host.file-written':
      draft.hostFiles[event.path] = event.entry;
      return;
    case 'host.file-deleted':
      removeEntry(draft.hostFiles, event.path);
      return;
    case 'session.opened':
      draft.sessions.push(event.session);
      return;
    case 'session.closed':
      if (draft.sessions.length === 1) {
        throw new Error('The host shell cannot be closed.');
      }
      draft.sessions.pop();
      return;
    case 'session.directory-changed': {
      const session = activeSession(draft);
      // bash keeps PWD and OLDPWD in step with "cd".
      if (session.kind === 'host') {
        session.env['OLDPWD'] = session.currentDirectory;
        session.env['PWD'] = event.path;
      } else {
        session.previousDirectory = session.currentDirectory;
      }
      session.currentDirectory = event.path;
      return;
    }
    case 'session.variable-set': {
      const session = activeSession(draft);
      session.env[event.name] = event.value;
      removeEntry(session.shellVariables, event.name);
      return;
    }
    case 'session.shell-variable-set':
      activeSession(draft).shellVariables[event.name] = event.value;
      return;
    case 'session.exit-code-set':
      activeSession(draft).lastExitCode = event.exitCode;
      return;

    // Trace events describe activity that leaves no mark on the machine.
    case 'trace.api-request':
    case 'trace.registry-request':
    case 'trace.layer-download':
    case 'trace.layer-extract':
    case 'trace.layer-upload':
    case 'trace.build-context-sent':
    case 'trace.build-planned':
    case 'trace.build-step':
    case 'trace.build-failed':
    case 'trace.namespaces-created':
    case 'trace.cgroup-created':
    case 'trace.filesystem-mounted':
    case 'trace.process-signal':
    case 'trace.port-conflict':
    case 'trace.dns-lookup':
    case 'trace.editor-opened':
    case 'trace.packet':
      return;
  }
}

/** A container keeps what it needs of its image, so the image only goes out of sight. */
function removeImage(draft: Machine, imageId: string): void {
  const image = draft.images[imageId];
  if (image !== undefined && isUsed(draft, imageId)) {
    image.tags = [];
    draft.detachedImages[imageId] = image;
  }
  removeEntry(draft.images, imageId);
}

function removeContainer(draft: Machine, containerId: string): void {
  const imageId = draft.containers[containerId]?.imageId ?? '';
  removeEntry(draft.containers, containerId);
  if (!isUsed(draft, imageId)) {
    removeEntry(draft.detachedImages, imageId);
  }
}

function isUsed(draft: Machine, imageId: string): boolean {
  return Object.values(draft.containers).some((container) => container.imageId === imageId);
}

/** A tag points to one image, so giving it to a new image takes it from the old one. */
function moveTag(draft: Machine, imageId: string, tag: string): void {
  for (const image of Object.values(draft.images)) {
    image.tags = image.tags.filter((existingTag) => existingTag !== tag);
  }
  requireEntry(draft.images, imageId, 'image').tags.push(tag);
}

function activeSession(draft: Machine): Machine['sessions'][number] {
  return draft.sessions.at(-1) ?? draft.sessions[0];
}

function requireContainer(draft: Machine, containerId: string): Container {
  return requireEntry(draft.containers, containerId, 'container');
}

/** Finds an entry or stops. A missing entry here is a bug in a handler, not a student mistake. */
function requireEntry<Entry>(entries: Record<string, Entry>, key: string, label: string): Entry {
  const entry = entries[key];
  if (entry === undefined) {
    throw new Error(`Event refers to a ${label} that does not exist: ${key}`);
  }
  return entry;
}

function removeEntry(entries: Record<string, unknown>, key: string): void {
  // The keys are data created at run time, so a computed delete is the right tool.
  // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
  delete entries[key];
}
```

```ts title="src/engine/state/create-machine.ts"
import { createId } from '../format/id';
import type { Machine, Network } from '../types/machine';
import { HOST_ENVIRONMENT } from './host-environment';
import { createStudentHome } from './student-home';

/** Creates a computer with Docker freshly installed and nothing pulled yet. */
export function createMachine(seed: string, nowMs: number): Machine {
  const builtInNetworks = [
    createBuiltInNetwork(seed, 'bridge', 'bridge', nowMs),
    createBuiltInNetwork(seed, 'host', 'host', nowMs),
    createBuiltInNetwork(seed, 'none', 'null', nowMs),
  ];

  return {
    seed,
    eventCount: 0,
    images: {},
    detachedImages: {},
    containers: {},
    networks: Object.fromEntries(builtInNetworks.map((network) => [network.id, network])),
    volumes: {},
    buildCache: {},
    registries: {
      'docker.io': {
        host: 'docker.io',
        requiresLogin: false,
        isLoggedIn: false,
        repositories: {},
      },
    },
    hostFiles: createStudentHome(nowMs),
    sessions: [
      {
        kind: 'host',
        user: 'student',
        hostname: 'hull',
        currentDirectory: '/home/student',
        env: { ...HOST_ENVIRONMENT },
      },
    ],
  };
}

function createBuiltInNetwork(
  seed: string,
  name: string,
  driver: Network['driver'],
  nowMs: number,
): Network {
  const hasSubnet = driver === 'bridge';
  return {
    id: createId(seed, 0, `network:${name}`),
    name,
    driver,
    subnet: hasSubnet ? '172.17.0.0/16' : null,
    gateway: hasSubnet ? '172.17.0.1' : null,
    isInternal: false,
    createdAtMs: nowMs,
    labels: {},
  };
}
```

```ts title="src/engine/format/id.ts"
const ID_LENGTH = 64;
const SHORT_ID_LENGTH = 12;
const HEX_DIGITS_PER_ROUND = 8;

/**
 * Creates a 64-character hexadecimal ID, like the ones Docker prints.
 * The same inputs always give the same ID, which keeps tests and saved labs stable.
 * This is for display only and is not cryptographically secure.
 */
export function createId(seed: string, eventCount: number, purpose: string): string {
  let id = '';
  for (let round = 0; id.length < ID_LENGTH; round += 1) {
    const hash = hashText(`${seed}|${String(eventCount)}|${purpose}|${String(round)}`);
    id += hash.toString(16).padStart(HEX_DIGITS_PER_ROUND, '0');
  }
  return id;
}

export function shortenId(id: string): string {
  return id.replace(/^sha256:/, '').slice(0, SHORT_ID_LENGTH);
}

/** FNV-1a followed by a final mix, so that similar inputs give very different results. */
function hashText(text: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x85ebca6b);
  hash ^= hash >>> 13;
  hash = Math.imul(hash, 0xc2b2ae35);
  hash ^= hash >>> 16;
  return hash >>> 0;
}
```

## 5. Building a plan

```ts title="src/engine/plan/plan-builder.ts"
import { applyEvents } from '../state/apply-event';
import type { MachineEvent } from '../types/events';
import type { Machine } from '../types/machine';
import type { Attachment, CommandPlan, ExecutionStep, OutputLine, OutputTone } from '../types/plan';

export interface StepInput {
  title: string;
  narration?: string | null;
  events?: MachineEvent[];
  output?: OutputLine[];
  durationMs?: number;
}

/**
 * Collects the steps of one command.
 *
 * After each step, "machine" is the machine as it will be at that point, so a handler
 * can create a network in one step and read it back in the next.
 */
export class PlanBuilder {
  private readonly steps: ExecutionStep[] = [];
  private workingMachine: Machine;

  constructor(machine: Machine) {
    this.workingMachine = machine;
  }

  get machine(): Machine {
    return this.workingMachine;
  }

  addStep(input: StepInput): void {
    const events = input.events ?? [];
    this.workingMachine = applyEvents(this.workingMachine, events);
    this.steps.push({
      title: input.title,
      narration: input.narration ?? null,
      events,
      output: input.output ?? [],
      durationMs: input.durationMs ?? 0,
    });
  }

  succeed(attachment: Attachment | null = null): CommandPlan {
    return { steps: this.steps, exitCode: 0, attachment };
  }

  /** Ends the command with an error message, and an optional hint in our own words. */
  fail(message: string, exitCode: number, hint?: string): CommandPlan {
    const output = message.split('\n').map((text) => createLine(text, 'error', 'stderr'));
    if (hint !== undefined) {
      output.push(createLine(`hint: ${hint}`, 'hint', 'stderr'));
    }
    this.addStep({ title: 'Error', narration: hint ?? ERROR_NARRATION, output });
    return { steps: this.steps, exitCode, attachment: null };
  }
}

export function createLine(
  text: string,
  tone: OutputTone = 'normal',
  stream: OutputLine['stream'] = 'stdout',
): OutputLine {
  return { stream, text, tone, replaceKey: null, hasNewline: true };
}
```

## 6. Commands

```ts title="src/engine/types/command.ts"
import type { Machine } from './machine';
import type { CommandPlan } from './plan';

export interface OptionDefinition {
  /** Long name without dashes, such as "publish". */
  name: string;
  /** One letter, such as "p". */
  shortName?: string;
  /**
   * How the value is read. "size" takes memory sizes such as "512m", "decimal" takes
   * numbers such as "1.5" and "filter" takes "name=value". A "list", "key-value" or
   * "filter" option keeps every value it is given.
   */
  kind: 'flag' | 'text' | 'number' | 'list' | 'key-value' | 'size' | 'decimal' | 'filter';
  /** Shown in help, such as "string" or "list". */
  valueLabel?: string;
  /** Set when the value is a file on the student's computer, so that Tab offers those. */
  completes?: 'files';
  description: string;
}

export interface CommandDefinition {
  /** Full path, such as ["docker", "volume", "create"]. */
  path: readonly string[];
  /** Other paths that run the same command. */
  aliases?: readonly (readonly string[])[];
  /** True for "docker build", whose messages say "docker buildx build" whatever was typed. */
  printsMainPath?: true;
  summary: string;
  usage: string;
  options: readonly OptionDefinition[];
  minArguments: number;
  maxArguments: number | null;
  /** True for "docker run", "docker create" and "docker exec": options end at the first argument. */
  stopsAtFirstArgument?: boolean;
  /**
   * What Tab offers for the arguments: container names, local images, the images of the
   * simulated registry, or folders. Only the first argument when the command takes a fixed
   * number.
   */
  completes?: 'containers' | 'images' | 'catalogue' | 'directories';
  plan: (input: ParsedCommand, context: CommandContext) => CommandPlan;
}

export interface ParsedCommand {
  arguments: readonly string[];
  options: Readonly<Record<string, OptionValue>>;
}

export type OptionValue = boolean | string | number | readonly string[];

export interface CommandContext {
  machine: Machine;
  nowMs: number;
  /** Text piped in from the command on the left, or null. */
  stdin: string | null;
  /**
   * The command as Docker names it in messages, such as "docker container run" when
   * the student typed that instead of "docker run".
   */
  commandPath: string;
  /** Width of the terminal. "docker images" aligns its legend to it. */
  terminalColumns: number;
  /** False when the output goes into a pipe or a file. "docker images" then leaves out its legend. */
  isTerminal: boolean;
}

/** Whose files a shell command reads and changes. */
export type FileTarget = { kind: 'host' } | { kind: 'container'; containerId: string };

/**
 * The programs that answer a shell command, which decide its messages: GNU on the
 * host and in Debian or Ubuntu images, BusyBox in Alpine and BusyBox images.
 */
export type ToolSet = 'gnu' | 'busybox';

/** A command of the shell itself or a program on the computer, such as "ls" or "grep". */
export interface ShellCommand {
  name: string;
  /** "words" are the expanded words after the command name. */
  plan: (words: readonly string[], context: ShellCommandContext) => CommandPlan;
}

export interface ShellCommandContext {
  machine: Machine;
  nowMs: number;
  /** Text piped or redirected in, or null when the command reads the keyboard. */
  stdin: string | null;
  files: FileTarget;
  tools: ToolSet;
  /** How the shell names itself in its messages, such as "bash" or "sh". */
  shellName: string;
  currentDirectory: string;
  homeDirectory: string;
  user: string;
  hostname: string;
  env: Readonly<Record<string, string>>;
  terminalColumns: number;
  /** False when the output goes into a pipe or a file. "ls" prints columns only to a terminal. */
  isTerminal: boolean;
  /** The lines the host's bash remembers, oldest first, this one last. Empty in a container. */
  history: readonly string[];
  /** Plans another command, word by word, on a given machine, for "xargs". */
  planWords: (words: readonly string[], stdin: string | null, machine: Machine) => CommandPlan;
}
```

### Example: a complete command

Use this as the pattern for every handler.

```ts title="src/engine/commands/docker/volume/create.ts"
import { createId } from '../../../format/id';
import { createLine, PlanBuilder } from '../../../plan/plan-builder';
import type { CommandContext, CommandDefinition, ParsedCommand } from '../../../types/command';
import type { CommandPlan } from '../../../types/plan';

const VALID_NAME = /^[a-zA-Z0-9][a-zA-Z0-9_.-]+$/;

export const volumeCreateCommand: CommandDefinition = {
  path: ['docker', 'volume', 'create'],
  summary: 'Create a volume',
  usage: 'docker volume create [OPTIONS] [VOLUME]',
  options: [
    {
      name: 'label',
      kind: 'key-value',
      valueLabel: 'list',
      description: 'Set metadata for a volume',
    },
  ],
  minArguments: 0,
  maxArguments: 1,
  plan: planVolumeCreate,
};

function planVolumeCreate(input: ParsedCommand, context: CommandContext): CommandPlan {
  const builder = new PlanBuilder(context.machine);
  const { seed, eventCount } = context.machine;
  const name = input.arguments[0] ?? createId(seed, eventCount, 'volume');

  builder.addStep({
    title: 'Ask the daemon',
    narration: 'The docker command asks the Docker daemon to create a volume.',
    events: [{ type: 'trace.api-request', method: 'POST', path: '/volumes/create' }],
    durationMs: 400,
  });

  if (!VALID_NAME.test(name)) {
    return builder.fail(
      `Error response from daemon: create ${name}: "${name}" includes invalid characters for a local volume name, only "[a-zA-Z0-9][a-zA-Z0-9_.-]" are allowed. If you intended to pass a host directory, use absolute path`,
      1,
      'use letters, numbers, dots, dashes and underscores only.',
    );
  }

  // Docker accepts the name of an existing volume and simply prints it again.
  const alreadyExists = context.machine.volumes[name] !== undefined;

  builder.addStep({
    title: alreadyExists ? 'Volume already exists' : 'Create the volume',
    narration: alreadyExists
      ? `A volume named ${name} is already there, so Docker leaves it as it is.`
      : `Docker makes a folder for ${name} that outlives any container.`,
    events: alreadyExists
      ? []
      : [
          {
            type: 'volume.created',
            volume: {
              name,
              createdAtMs: context.nowMs,
              files: {},
              labels: readLabels(input.options['label']),
            },
          },
        ],
    output: [createLine(name)],
    durationMs: 500,
  });

  return builder.succeed();
}

function readLabels(value: ParsedCommand['options'][string] | undefined): Record<string, string> {
  if (!Array.isArray(value)) {
    return {};
  }
  return Object.fromEntries(
    value.map((label: string) => {
      const [key = '', ...rest] = label.split('=');
      return [key, rest.join('=')];
    }),
  );
}
```

```ts title="src/engine/commands/docker/volume/create.test.ts"
import { applyEvents } from '../../../state/apply-event';
import { createMachine } from '../../../state/create-machine';
import type { Machine } from '../../../types/machine';
import type { CommandPlan } from '../../../types/plan';
import { volumeCreateCommand } from './create';

const NOW_MS = Date.UTC(2027, 0, 1);

function planCreate(machine: Machine, ...names: string[]): CommandPlan {
  const input = { arguments: names, options: {} };
  return volumeCreateCommand.plan(input, {
    machine,
    nowMs: NOW_MS,
    stdin: null,
    commandPath: 'docker volume create',
  });
}

function finish(machine: Machine, plan: CommandPlan): Machine {
  return applyEvents(
    machine,
    plan.steps.flatMap((step) => step.events),
  );
}

function readOutput(plan: CommandPlan): string[] {
  return plan.steps.flatMap((step) => step.output.map((line) => line.text));
}

describe('docker volume create', () => {
  it('creates the volume and prints its name', () => {
    const machine = createMachine('test', NOW_MS);
    const plan = planCreate(machine, 'appdata');

    expect(readOutput(plan)).toEqual(['appdata']);
    expect(plan.exitCode).toBe(0);
    expect(finish(machine, plan).volumes['appdata']?.createdAtMs).toBe(NOW_MS);
  });

  it('keeps the files of a volume that already exists', () => {
    const machine = createMachine('test', NOW_MS);
    const first = finish(machine, planCreate(machine, 'appdata'));
    const second = planCreate(first, 'appdata');

    expect(readOutput(second)).toEqual(['appdata']);
    expect(finish(first, second).volumes).toEqual(first.volumes);
  });

  it('makes up a 64-character name when none is given', () => {
    const plan = planCreate(createMachine('test', NOW_MS));

    expect(readOutput(plan)[0]).toMatch(/^[0-9a-f]{64}$/);
  });

  it('rejects a name with a slash', () => {
    const machine = createMachine('test', NOW_MS);
    const plan = planCreate(machine, 'my/data');

    expect(plan.exitCode).toBe(1);
    expect(readOutput(plan)[0]).toContain('includes invalid characters');
    expect(finish(machine, plan).volumes).toEqual({});
  });

  it('does not change the machine it was given', () => {
    const machine = createMachine('test', NOW_MS);
    const before = structuredClone(machine);
    planCreate(machine, 'appdata');

    expect(machine).toEqual(before);
  });
});
```

## 7. Steps of the important commands

Handlers must produce these steps in this order. The right column is what the student should learn from watching.

### `docker run -d -p 8080:80 --name web nginx:alpine`

| # | Step | Events | Lesson |
|---|---|---|---|
| 1 | Ask the daemon | `trace.api-request` | The CLI only sends a request. The daemon does the work. |
| 2 | Look for the image | none | Local images come first |
| 3 | Pull, if missing | As for `docker pull` | Images come from a registry |
| 4 | Create the container | `container.created` | A container is an image plus a thin writable layer |
| 5 | Mount volumes, if any | `volume.created` when missing | |
| 6 | Prepare the filesystem | `trace.filesystem-mounted` | Layers are stacked, not copied |
| 7 | Isolate the process | `trace.namespaces-created`, `trace.cgroup-created` | It is a normal process with its own view |
| 8 | Connect the network | `network.connected` | It gets its own IP address |
| 9 | Start the process | `container.started`, `container.logged` | The container lives as long as this process |
| 10 | Print the ID, or attach | | `-d` returns the prompt |

Failure points: name in use before step 4 (exit 125); port in use after step 4, which **leaves the container in Created state** and shows `trace.port-conflict` (exit 125), and after Docker's error comes our hint with a port that is free; a program that the image does not have at step 9 (exit 127). In the last two cases `container.start-failed` comes instead of `container.started`: the container never runs, keeps the code 128 or 127 and the error for `docker inspect`, and gives its address back. A restart policy does not try again. Starting it once more fails in the same way, as recorded in [21-starts-loops-and-ports.md](real-output/21-starts-loops-and-ports.md).

### `docker pull nginx:alpine`

1. `trace.api-request`. 2. `trace.registry-request` for the manifest. 3. For each missing layer, `trace.layer-download`. Up to three run in the same step. Layers that already exist print `Already exists`. 4. For each layer, `trace.layer-extract`. 5. `image.added` and `image.tagged`, then digest and status lines.

### `docker build -t app .`

1. `trace.api-request`, and `trace.build-planned` with the lines of each stage. 2. The Dockerfile, the base images and `.dockerignore` are read. 3. `trace.build-context-sent`, minus files matched by `.dockerignore`. 4. Per instruction: `trace.build-step`, then `build-cache.stored`. A base image that is not here is downloaded for the build alone, with the events of a pull. 5. `image.added` and `image.tagged`. An older image that has no other name is removed (section 10). When the build stops, `trace.build-failed` names the line.

### `docker stop web`

1. `trace.api-request`. 2. `trace.process-signal` with SIGTERM. 3. If the behaviour ignores SIGTERM, wait, then SIGKILL (exit code 137). 4. `container.exited`. 5. With `--rm`, `container.removed`.

### `curl localhost:8080` on the host

1. `trace.packet` from host to container, with the published port in the label. 2. The behaviour decides the reply. 3. `trace.packet` back. 4. `container.logged` with an access log line. If nothing is published: `curl: (7) Failed to connect to localhost port 8080 after 0 ms: Couldn't connect to server`, exit code 7, and one `trace.packet` from host to host that is not delivered: the request never leaves the computer. If the port is published but no program waits behind it, as with `-p 8081:8080` on nginx, the packet goes in and comes back as `refused`, and curl prints `curl: (56) Recv failure: Connection reset by peer`, exit code 56. Real curl prints that or `curl: (52) Empty reply from server`, depending on which side is faster; the simulator always prints the first, which was recorded more often ([21-starts-loops-and-ports.md](real-output/21-starts-loops-and-ports.md)).

### `ping cache` or `curl http://cache` inside a container

1. `trace.dns-lookup`. The answer is null on the default `bridge` network, or when the two containers share no network. 2. Packets, or the error `ping: bad address 'cache'`.

### `docker compose up -d`

1. Read and validate the file. 2. Create the network. 3. Create the volumes. 4. Pull or build. 5. Create and start services in dependency order; services with no dependency between them share a step. 6. With `condition: service_healthy`, wait for `container.health-changed`. Running it again changes only what differs.

## 8. Command list

Everything the curriculum uses. **Phase** says when it is built. Anything not listed gives the "not supported" message.

**The "not supported" message** is one line, "This simulator does not support `docker plugin install` yet.", and a hint that names something that works in the open shell: `hint: the Commands page, in the menu at the top, lists everything that works here.` on the host, and `hint: simple commands such as ls, env and hostname work here.` inside a container, where there is no `docker`. The hint names the page in words and not as `/commands`, which a student would type as a command. The shell makes the words "Commands page" a link that opens it in a new tab.

### Docker

| Command | Options | Phase |
|---|---|---|
| `run` | `-d -i -t --name --rm -p -P -e --env-file -v --mount --tmpfs --network --network-alias -w -u --entrypoint -m --memory --cpus --pids-limit --restart --read-only --cap-add --cap-drop --security-opt --health-cmd --health-interval --no-healthcheck -l --hostname --init --pull` | 1, `--entrypoint` and `--no-healthcheck` 5, rest as lessons need |
| `create` | Same as `run`, without `-d` | 1 |
| `ps`, `container ls` | `-a -q -n -l -s --no-trunc --filter --format` | 1 |
| `start`, `stop`, `restart`, `kill` | `-a -i`, `-t`, `-s` | 1 |
| `rm`, `rename`, `pause`, `unpause`, `wait` | `-f -v` | 1 |
| `logs` | `-f --tail --since -t` | 1 |
| `exec` | `-d -i -t -e -u -w` | 1 |
| `inspect` | `--format --type` | 1, containers with a volume or on a user network 6 |
| `top`, `port`, `diff`, `cp`, `update` | `--memory --memory-swap --cpus --restart` | 1 |
| `stats` | `-a --format --no-stream` | 1 with `--no-stream`, live 2 |
| `pull`, `images`, `image ls` | `-a`, `-q --filter --format --digests --no-trunc --tree` | 1 |
| `rmi`, `image prune`, `history`, `tag` | `-f`, `-a -f`, `--no-trunc` | 1 |
| `container prune`, `system prune`, `system df` | `-f -a --volumes`, `-v` | 1, build cache 5, volumes, networks, redis and postgres 6 |
| The question every `prune` asks without `-f` | | 2 |
| `version`, `info`, `--help` on every command | | 1 |
| `build`, `buildx build` | `-t -f -q --build-arg --target --no-cache --progress --load`, and later `--secret --platform --push` | 5, `--push` 7, `--secret` and `--platform` 9 |
| `builder prune`, `save`, `load`, `commit` | `-f -a`, `-o`, `-i -q`, `-m -a` | 5 |
| `volume create`, `ls`, `inspect`, `rm`, `prune` | `-q --filter`, `-a -f` | 6 |
| `network create`, `ls`, `inspect`, `rm`, `prune`, `connect`, `disconnect` | `-d --subnet --internal`, `--alias` | 6 |
| `login`, `logout`, `push`, `search` | `-u --password-stdin`, `--limit` | 7 |
| `context ls`, `buildx ls`, `buildx imagetools inspect` | | 9 |
| `swarm init`, `swarm leave`, `node ls`, `service create`, `ls`, `ps`, `scale`, `rm`, `stack deploy`, `ls`, `rm` | `--replicas --name -p`, `-c` | 9 |

### Not supported

The commands above are built, but these parts of them are not. Each one gives the "not supported" message. They have no phase: a part is built when a lesson needs it.

| Command | Not supported |
|---|---|
| `run`, `create` | Options in the table above that no phase has built yet: `-v --mount --tmpfs --network --network-alias --read-only --cap-add --cap-drop --security-opt --health-cmd --health-interval --init`. Port ranges such as `-p 8000-8010:80`. In the foreground: `-t` without `-i`, `-i` without `-t`, and `-i` with a program other than a shell. An image whose `HEALTHCHECK` runs something that the simulator does not |
| `ps` | `-s`. Filters other than `name`, `status`, `health`, `label` and `ancestor` |
| `start` | `-i` |
| `kill` | Signals other than `KILL` |
| `wait` | A container that has not stopped |
| `logs` | `--until`. `--since` with anything other than a number of seconds, minutes or hours |
| `exec` | `-i` without `-t` when nothing is piped in, `-t` without `-i` for a shell, `-d` together with `-i` or `-t` |
| `inspect` | Of a container with a volume, as every postgres and redis has: all of it at once and `.Mounts`, which come in phase 6. A `--format` for any other field works |
| `top` | Options for `ps` |
| `stats` | Without `--no-stream` into a pipe or a file |
| The question of `prune` | More commands after it on the same line |
| `ps` inside a container | In Ubuntu and Debian: options other than `aux`, `ax`, `-ef`, `-e`, `-A` and `-o pid,comm`. In Alpine and BusyBox: `-o` with other columns |
| `top` inside a container | `-n` with more than 1, options other than `-b` and `-n`. As the main process, in `sh -c`, without a keyboard or with `-b`, only with `-n 1` |
| `ip` inside a container | Everything but showing addresses, links and routes |
| `apk` inside a container | Everything but `apk update` and `apk add` of `curl`, with or without `--no-cache` |
| `apt-get` inside a container | Everything but `apt-get update` and `apt-get install -y` of `curl` and `iputils-ping`. So also `apt`, other packages, and `install` without `-y`, which asks a question |
| `apk`, `apt-get` | A user other than root, and a container without a way out: `--network none` or an internal network |
| `cat` of a directory | In Alpine and BusyBox images. What it prints there was not recorded |
| Installed files | Listing or reading the files a package wrote. `docker diff` names them, and the installed programs work. The size of such a container in `ps -s`, `system df` and prune |
| `curl` inside a container | Addresses outside the machine, servers other than nginx on port 80, and options other than `-s`, `-I`, `-o`, `-w`, `--version`, `--help` and `-h` in their recorded forms |
| `curl --help` | A category behind it, such as `curl --help all` |
| `date` | Everything but plain `date`, and a `TZ` variable other than UTC |
| `ping` inside a container | A run without `-c`, a count other than 1 or 2, and addresses that no container has |
| `which` inside a container | All of it |
| `nano`, `vi`, `vim`, `code` | Options, no file name, a folder, files outside the home folder, and all of it inside a container |
| `uname` | `-p`, `-i`, long options such as `--all`, and wrong options |
| `test` and `[` | More than one question, and questions other than `-e -f -d -s -n -z = !=`, with `!` before them |
| `sh -c` and `bash -c` | Options other than `-ec`. `$0`, `$1` and the like, which the words after the line fill in. Pipes, `<` and `$(...)` inside the quotes, `>` after a command that prints and never ends, and a path through a file, as in `> /etc/passwd/x` |
| Any shell | The shell's own language: `for`, `while`, `until`, `if`, `case`, `time`, `{ }` and the like. The one exception is an endless loop as the main process of a container, described below |
| `>` and `>>` | A file the user may not write. A missing folder, or a folder in place of the file, gives the recorded error in bash and inside `sh -c`, and is not supported in a typed `sh` |
| A program given as a path | A path in a folder the simulator knows only in part, such as `/etc/nosuch`, and one through a file, such as `/etc/passwd/x`. In a typed shell, a path that leads to no program |
| Filling the memory with `tail /dev/zero` | Without `--memory`, with swap that has no limit, in `ubuntu:latest`, in a typed shell, and where a bash waits for it |
| Options after the image name | `redis` and, with a password, `postgres` hand them to their server. In `nginx:alpine`, anything but one letter |
| `nginx` as a program | Everything but `nginx -t`, `nginx -t -q` and `nginx -v` with `docker exec` or in a shell. Also `-t` as another user than root, and as the command of `docker run` |
| nginx settings | Valid settings that change the site, such as another port, another folder or `proxy_pass`. They are named, and nginx does not start |
| `export` inside a container | `-p`, `-n`, a name that has no value yet, `PWD`, `OLDPWD`, `SHLVL`, and a `PATH` that loses a folder |
| Any shell | A variable for one command only, such as `X=5 env`, and `unset` |
| `cd` | `cd -` |
| A shell of Ubuntu or Debian opened as `sh` | Messages for a missing command or folder, because they count the lines typed so far |
| Ctrl+C | While postgres still sets up its first database with a terminal, and on a program that ignores it when a restart policy is set and there is no terminal |
| `cp` | A tar archive on stdin or stdout, a copy between two containers, a container that is waiting to restart, a new path in a missing directory whose parent the simulator does not fully know |
| `update` | Options other than `--memory --memory-swap --cpus --restart`, and swap limits without a memory limit |
| `pull` | `-a`, `-q`, `--platform`, and registries other than Docker Hub |
| `images` | Filters other than `reference` and `dangling` |
| `rmi` | `-f` with an ID, when a stopped container needs the image |
| `build` | `--secret`, `--platform` and `--push`, which come in later phases, and every other option that is not in the table above. A build folder that is a web address, a Git repository or `-`. `-f -`, `--progress=rawjson`, a file named `Dockerfile.dockerignore`, a `RUN` that never ends, and `RUN` in a stage `FROM scratch` |
| `commit` | `--change` and `--no-pause`, and a container whose image was removed by a later build |
| `COPY` and `ADD` | Several files to a path that is a file. A file and a folder of the same name deep inside a copied folder |
| `save` | Into a pipe or with `>`. `--platform` |
| `load` | From a pipe or with `<`. `--platform`. A file longer than 512 bytes that `docker save` did not write |
| `image inspect` | All of it at once, for an image that was loaded from a file saved by its ID |
| `system df` | Paused containers |
| In a Dockerfile | `MAINTAINER`, `ONBUILD`, "here" documents (`<<EOF`), `# escape=`, `FROM --platform`, every option of `RUN`, options of `COPY` and `ADD` other than `--from` and `--chown`, `ADD` of a web address or an archive, `HEALTHCHECK --start-interval`, and variable forms such as `${NAME#word}` |
| Every command | An ID prefix that fits more than one container or image |

### Docker Compose (phase 8)

`up` (`-d --build --scale --wait --force-recreate`), `down` (`-v --rmi`), `ps`, `logs` (`-f --tail`), `exec`, `run --rm`, `build`, `pull`, `start`, `stop`, `restart`, `config`, `ls`, `images`, `top`, `watch`, `version`. Global options: `-f`, `-p`, `--profile`, `--env-file`.

Supported Compose file keys: `name`, `services` (`image build command entrypoint environment env_file ports expose volumes networks depends_on healthcheck restart deploy.replicas deploy.resources profiles secrets configs container_name working_dir user develop.watch`), `volumes`, `networks`, `secrets`, `configs`. A valid key we do not simulate prints a dim note and is ignored. An invalid key gives Compose's validation error.

### Host shell

`ls cd pwd cat echo mkdir touch rm cp mv clear history whoami hostname uname date env printenv export curl help exit`, plus `nano`, `vi`, `vim` and `code`, which open the file editor.

**`nano`, `vi`, `vim` and `code`** open one or more files in the editor of the site. They are none of these programs: they take no options, and the shell goes on at once. The step carries `trace.editor-opened`, and the page opens the file. Only text files in the home folder can be opened. A save is planned by `planFileSave`, which gives `host.file-written` events, so `cat` and `docker build` see the new text. While a command plays, the workspace store keeps a saved text in `waitingSaves` and writes it when the command has ended, because the steps were planned for the files as they were. The code is in `src/engine/files/edit-files.ts`. Inside a container these names get the usual answer of its image.

**`uname`** takes `-a -s -n -r -v -m -o`, alone or together, on the computer and in every image. Both report the release that `docker info` shows, `HOST_KERNEL` in `src/engine/behaviours/host-kernel.ts`, because a container uses the kernel of its computer. The texts are in `docs/real-output/20-uname.md`.

**`exit`** at the host prompt would close a real terminal. Here the shell belongs to the page and stays open, so it prints one line of our own, `hint: this is your main shell, so there is nothing to exit.`, with exit code 0. Inside a container `exit` leaves the shell as before.

### Inside a container

`ls cd pwd cat echo mkdir touch rm env printenv export whoami hostname uname date id ps top ping curl wget nslookup ip apt-get apk sleep test [ exit`, plus `nginx -t` (also with `-q`) and `nginx -v`, `psql` and `redis-cli` with a few fixed answers, `chown` and `chmod` (with `-R`), `adduser`, `addgroup`, `useradd` and `groupadd` for the root user with the options that Dockerfiles use, and `node`, `npm`, `python`, `pip` and `go` for the small programs of section 9, in images that have them. A command missing from the image fails, because `curl: not found` in a slim image is a lesson in itself.

**Variables.** A shell adds `PWD`, `SHLVL` and, after the first `cd`, `OLDPWD` to the variables Docker gave it, and prints them in the order of its own table. `NAME=value`, `export` and `cd` work in a typed shell and inside `sh -c`. They last as long as that shell. The texts are in `docs/real-output/18-container-shells.md`.

**Commands an image has.** `src/engine/catalogue/image-commands.ts` lists every command of each catalogue image. One that the simulator does not run gives the "not supported" message there. In an image that lacks it, the shell says `not found`.

**Process IDs.** Each container has its own counter, `Container.programs.lastPid`, which starts again when the container starts. The main process is always 1, and the first program after it gets 7, because Docker's own work takes the numbers between. `docker exec` takes the next number and 5 more behind it. A shell gives each program it starts, and each side of a pipe, the next number. A command built into the shell gets none. nginx and postgres keep the numbers their logs name, and the next program comes after them. Programs of `docker exec -d`, and those that a shell of the main process waits for, stay in `Container.programs.started` until they end, so `ps`, `docker top` and `docker stats` see them.

**`ps`, `top` and `ip`** print the layout recorded in `docs/real-output/15-processes-and-addresses.md` for each image. Process IDs, users, start times and addresses come from the machine. Memory, load and the up time are fixed recorded examples. `top` in a terminal goes on until `q` or Ctrl+C.

**An endless loop.** `docker run alpine sh -c "while true; do echo tick; sleep 1; done"` works, also with `while :` and with `bash -c`, so that `docker logs -f` has something to follow. The loop must be the whole line and the main process of its container. Its body is a list of plain commands that wait at least a second together, without `break`, `continue`, `exit`, pipes or anything that changes the shell, such as `cd`. The other loop that works is a busy one, `while true; do :; done`, which never waits. It writes nothing and keeps one CPU busy, so `docker stats` shows 99.82% for it, and that share of `--cpus` when the limit is below 1. Any other loop says that it is not supported. The engine plans one round at a time: `Container.nextRoundAtMs` says when the next one starts, and `planElapsedTime` plans it then. A round lasts as long as its `sleep` commands; the recorded ones took up to half a second longer. Only the newest 1000 log lines of a loop are kept, and after a long absence only the last 300 rounds are played. The recording is in `docs/real-output/21-starts-loops-and-ports.md`.

**A program given as a path.** Linux does not search for it, so the path must lead to a file that may be run. `docker run alpine /etc` gives exit code 126 and `docker run alpine /nosuch` gives 127, and the container stays `Created`. Images with a start script, which are nginx, redis and postgres, differ: the script runs first, so the container did start, and the script prints the message. `src/engine/commands/in-container/start-scripts.ts` holds the words of each script. The variables of a program in such an image also pass through the script, which adds `PWD` and changes their order.

**Health checks.** `Container.healthcheck` holds the `HEALTHCHECK` of the image, and `Container.healthChecks` its last five results. Docker runs the command like `docker exec` does: the first time one interval after the start, then again one interval after each check has ended. `planElapsedTime` plans each check when it is due, in `src/engine/behaviours/health-checks.ts`. Exit code 0 makes the container `healthy`. After `--retries` failures in a row it is `unhealthy`. During `--start-period` Docker looks every 5 seconds, and a failure does not count until one check has succeeded. A command that is not in the image, or takes longer than `--timeout`, gives the exit code -1. A time that the Dockerfile does not set is stored as 0, and then counts as 30 seconds, or 3 retries. Starting again sets the status back to `starting` and keeps the results, a stopped container is `unhealthy`, and a paused one is not checked. After a long absence only the last 20 checks are made. When the check runs something that the simulator cannot do, `docker run` and `docker start` say so before the container starts. The recording is in `docs/real-output/26-built-images.md`.

**An image made `FROM scratch`** has only the files its Dockerfile copied. There is no shell and no `ls` in it, so every other program gives Docker's `executable file not found in $PATH`.

**Redirection in `sh -c`.** `>`, `>>`, `2>` and `2>&1` work as in a typed line. The text is written when the command ends.

**Running out of memory.** `tail /dev/zero` keeps all it reads, so it fills the memory. With `--memory`, the kernel ends it after 2 seconds: the event `container.memory-exhausted` sets `Container.isOomKilled`, and the exit code is 137. The next start clears the mark. When only a helper of the main process is ended, the container goes on or ends with another code, and is marked all the same. `docker kill` and a forced `docker stop` never set it.

**nginx settings.** nginx reads its files at every start, in `src/engine/behaviours/nginx-config.ts`. A missing file, a directive that real nginx does not know and a mistake in the form give the recorded message in the log, and exit code 1. The files may be written in another way, as long as they give the same site: one server on port 80 with the pages of `/usr/share/nginx/html`. Every other valid setting is named in the "not supported" message.

All four were recorded in `docs/real-output/22-memory-settings-and-paths.md`.

**Screens that keep changing.** `docker stats` and `top` hold the terminal with a `live-view` attachment. The store calls `planWhileAttached` once a second, which returns the next screen when it is due: every 5 seconds for BusyBox `top`, every 3 for Ubuntu's, and every second for `docker stats`, which really draws twice a second. `top` goes through four recorded screens for the CPU and the load. The values of `docker stats` are fixed recorded examples, so only its list of containers changes. Texts, codes and exit codes are in `docs/real-output/19-live-screens.md`.

**`apk` and `apt-get`** install a small fixed list: `curl` with both, and `iputils-ping` with `apt-get`. `Container.packages` holds what one container has, so the program works there and nowhere else, and is gone with the container. As in real life, `apt-get install` finds nothing before `apt-get update`, because the image has no package lists. The output, the versions and the files that `docker diff` shows were recorded for every catalogue image that has a package manager: `docs/real-output/16-packages.md` and `17-package-files.md`, with the data in `src/engine/catalogue/packages/`. Speeds and times are fixed recorded examples. Any other package says it is not simulated.

### Text filters

`grep` (`-i -v -c`), `head -n`, `tail -n`, `wc -l`, `sort`, `uniq`, `xargs`.

## 9. Simulated images

| Image | Tags | Behaviour | Notes |
|---|---|---|---|
| `hello-world` | `latest` | one-shot | Prints the real message |
| `alpine` | `latest`, `3.24` | interactive-shell | Has `sh`, `ping`, `wget`. No `bash`, and no `curl` until installed. |
| `ubuntu` | `latest`, `24.04` | interactive-shell | Has `bash`. No `ping` or `curl` until installed. |
| `busybox` | `latest` | interactive-shell | |
| `nginx` | `latest`, `alpine` | web-server | Port 80, serves `/usr/share/nginx/html` |
| `httpd` | `latest`, `alpine` | web-server | Port 80 |
| `redis` | `latest`, `alpine` | cache | Port 6379, keeps data in `/data` |
| `postgres` | `latest`, `17-alpine` | database | Port 5432. **Exits with code 1 without `POSTGRES_PASSWORD`**, as in real life |
| `mysql` | `latest`, `8.4` | database | Port 3306. Needs `MYSQL_ROOT_PASSWORD` |
| `node` | `24-alpine`, `24-slim` | interactive-shell | Base for the build lessons. Runs the small programs below |
| `python` | `3.14-slim` | interactive-shell | Runs the small programs below |
| `golang` | `1.27-alpine` | interactive-shell | For builds with several stages |
| `registry` | `2`, `3` | web-server | Port 5000. Running it makes `localhost:5000` a usable registry. |

**Images and tags the simulator does not have.** Docker's error says that a name does not exist or needs a login. For `postgres:16` that would be false, so `src/engine/catalogue/well-known-images.ts` has a short fixed list of real images and tags, looked up on Docker Hub. A name on it gives our own message, ``This simulator does not have the image `postgres:16`.``, with a hint that names the tags it has of that image, or the images it has when it has none of them. Exit code 1. Every other name, such as `alpine:3.42` or `alpne`, gives Docker's real error. When an image joins the catalogue, move it from the list of other images to the list with tags.

**Small programs of the student.** The simulator has no JavaScript, Python or Go. `src/engine/app-programs` reads a small part of each language, so that the apps of the build lessons start, write their log and answer requests. Everything outside that part gives the "not supported" message with the line, such as ```line 2 of the program /app/loop.js```. It never guesses.

| Language | Understood |
|---|---|
| Node.js, with `node FILE` or `node -e` | `const`, `let`, `var`, comments, texts with `${...}`, numbers, objects, lists, `+`, comparisons, `&&`, `\|\|`, `??`, `? :`, `if` and `else`, functions and arrow functions, `require` and `import` of `http`, `os` and `express`, `process.env`, `process.exit`, `process.version`, `JSON.stringify`, and `console.log`, `info`, `warn` and `error` |
| A Node.js web server | `http.createServer(...).listen(port, host, callback)` with `req.url`, `req.method`, `res.writeHead`, `res.statusCode`, `res.setHeader`, `res.write` and `res.end`. With Express: `app.get`, `res.send`, `res.json`, `res.status` and `app.listen` |
| Python, with `python FILE` or `python -c` | Comments, `import` of `os`, `sys`, `socket` and `http.server`, texts and f-strings, numbers, `os.environ`, `os.getenv`, `int`, `str`, `print` with `file` and `flush`, `if`, `elif` and `else`, `def`, `sys.exit` |
| A Python web server | A class of `BaseHTTPRequestHandler` with `do_GET`, and `HTTPServer(...).serve_forever()` |
| Go | A `main.go` whose `main` only calls `fmt.Println` with texts and whole numbers, and a `go.mod` without other modules |

Not understood are loops, files, timers, `async`, classes other than that handler, and anything that a program would remember from one request to the next. The prompts of `node` and `python` and `python -m` are not there either.

- A web server must be the main process, also through `sh -c` or `npm start`. `Container.server` then holds the program as it was read at the start, so a changed file counts only after a restart, as in real life. The program runs again for every request.
- It is reached through a published port. One that listens on `127.0.0.1` is reached only inside its container.
- `docker stop` ends Node.js and Python with 137, because process 1 ignores a signal that it did not ask for. Python notices Ctrl+C. `npm start` ends with 1 and writes why.
- Without a terminal, Python keeps back what it prints until the program flushes it. Node.js does not.
- `npm ci` and `npm install` know an app without packages and one that needs only Express. `pip install` knows Flask, which a program can then not use yet, and a file without packages. `go build`, `go run` and `go version` work. Other packages are named in the message.
- A folder that such an installation filled has `unknownBytes`: its size is known, and listing it says that its files are not.

The recordings are `docs/real-output/28-small-web-servers.md` and `25-run-in-a-build.md`.

Copy real layer counts and sizes when adding an image, using `docker history` and `docker images` on a real computer. The `alpine`, `nginx:alpine` and `redis:alpine` values are in the captures. Before using a tag from this table, check that it exists on Docker Hub.

## 10. Builds

**Reading the Dockerfile.** `src/engine/dockerfile/parse-dockerfile.ts` turns the text into instructions, each with its lines. It knows `FROM` (with `AS`), `RUN`, `CMD`, `ENTRYPOINT`, `COPY` (with `--from` and `--chown`), `ADD` of local files (with `--chown`), `WORKDIR`, `ENV`, `ARG`, `EXPOSE`, `USER`, `LABEL`, `VOLUME`, `HEALTHCHECK`, `SHELL` and `STOPSIGNAL`, comments, lines continued with `\`, and both forms of a command. Wrong syntax gives the recorded error of [24-dockerfile-errors.md](real-output/24-dockerfile-errors.md) with its line and "did you mean". Valid syntax we do not simulate gives our own "not supported" message, never a made-up error: see the table in section 8. A `# syntax=` line is read as a comment.

**Variables.** `$NAME`, `${NAME}`, `${NAME:-word}`, `${NAME-word}`, `${NAME:+word}` and `${NAME+word}` are filled in from `ENV` and `ARG` in every instruction but `RUN`, `CMD` and `ENTRYPOINT`, where the shell does it.

**`.dockerignore`.** `readDockerignore` and `listContextPaths` decide which files are sent. `*` stays inside one folder, `**` crosses folders, `?` is one character, and a later line that starts with `!` brings files back.

**Cache rule.** The key for a step is a hash of: the parent step's key, the instruction text after variables are filled in, and, for `COPY` and `ADD`, the paths and contents of the copied files. One miss means every later step in that stage misses too.

**What the key of a step depends on.** For `COPY --from`, the files of the other stage. For `RUN`, its variables, user, folder and shell, and the build arguments declared above it with `ARG`. For a base image, its digest. The time of a file does not count. The keys are pure functions in `src/engine/build/cache-key.ts`.

**Order of a build.** `src/engine/build/build-run.ts`: the Dockerfile, the base images, `.dockerignore`, the files of the folder, then the steps stage by stage, then the image. A stage the result does not need is not built. The whole build is planned first and then told step by step by one of three screens: the list of a terminal, `--progress=plain`, or `-q`. Finished steps go into the build cache one by one, so the machine is valid after each step and Ctrl+C keeps them. What is printed then was recorded with a real terminal, in [29-more-builds.md](real-output/29-more-builds.md). A build takes at most 8 seconds at 1x, and the times in its output are those the steps take here.

**`RUN`** really runs in the simulator: `run-step.ts` starts a container of its own for the line, and what it changed becomes the layer. So a program that is missing in the image, a missing `package.json`, a user without permission and `exit 3` fail as they do with `docker run`, with the texts of [25-run-in-a-build.md](real-output/25-run-in-a-build.md). It works for the shell commands of section 8, `npm ci`, `npm install`, `pip install`, `apt-get`, `apk add`, `go build`, `adduser`, `useradd`, `chown`, `chmod` and the small programs of section 9. A command that the simulator cannot do gets a small layer and the line `simulated: this RUN command was not really executed`. That is also so for real packages it does not know, for names of packages that do not exist, and for `apt`. It never prints that they were installed. A user who is not root can run `npm install` in a folder of its own. In a folder of root it fails with `EACCES`, as recorded in [31-good-dockerfiles.md](real-output/31-good-dockerfiles.md).

**Installed packages in the build context.** `node_modules` on the student's computer holds folders with a size and without their files (`FileEntry.unknownBytes`). `build-context.ts` counts what they send, and a `COPY` writes them again even where the same packages are in the image already, as real Docker does.

**Warnings.** Docker checks the Dockerfile while it builds. The simulator knows `ConsistentInstructionCasing`, `NoEmptyContinuation`, `LegacyKeyValueFormat`, `SecretsUsedInArgOrEnv`, `FromAsCasing`, `StageNameCasing`, `DuplicateStageName`, `InvalidDefaultArgInFrom`, `UndefinedArgInFrom`, `UndefinedVar`, `WorkdirRelativePath`, `JSONArgsRecommended`, `MultipleInstructionsDisallowed` and `CopyIgnoredFile`. The last one also stands below the line that sends the Dockerfile.

**Sizes.** A layer takes whole blocks of 4 KiB for each file and folder. The size of its compressed copy is worked out from the recordings by kind of file, in `layer-size.ts`, so it is near the real one and not exact.

**Building again with the same tag.** The new image takes the name and the old one is removed at once, as Docker 29.10.2 does. An old image that has another tag stays. When a container still uses the old image, the image is gone from `docker images`, `docker image inspect`, `docker rmi` and `docker system df` all the same. The container goes on, can stop and start again, and `docker ps` shows the short ID of the image where its name was. The machine keeps such an image in `detachedImages` until its last container is removed. Only a build does this: `docker tag` leaves the old image without a name, `<untagged>`. Older versions of Docker left it after a build too. Recorded in [30-again-files-and-help.md](real-output/30-again-files-and-help.md).

**A file where a folder is needed.** `COPY server.js /app` without a slash at the end makes `/app` a file. A later `WORKDIR /app`, or a `COPY` to something below `/app`, then fails with the recorded message. `src/engine/build/file-in-the-way.ts` holds these messages.

**The build cache on the disk.** `src/engine/behaviours/build-cache.ts` says what `docker system df` and the prune commands count. An entry is `SHARED` when an image on the computer has its layer. `docker builder prune` and `docker system prune` remove only the others, and `-a` removes all. A step counts its files and, once it is in an image, its compressed copy. A `RUN` keeps one block of 4 KiB more than its layer. A base layer counts its compressed copy, and its files too when no image on the computer had unpacked them before the build. A pulled image that a build started from stays on the disk while the cache holds its layers, so pruning it prints only `untagged:` and frees nothing. Real Docker lists what it removes in no fixed order; the simulator prints the order of `docker system df -v`, where what was used last comes last.

**`docker commit`, `docker save` and `docker load`** are in `src/engine/build/commit-image.ts` and `image-archive.ts`. A commit adds one layer: the writable layer of the container and the programs installed in it. Without changes the layer is 0B, as a setting is. The image gets the command, variables, folder, user, labels and published ports of the container. `docker history` names the image below it by its ID, and `docker image inspect` sorts all keys, as Docker does for these images. `docker save -o` writes one file that holds the images (`FileEntry.savedImages`) with the names that were typed. Its size is near the real one, not exact. `docker load -i` adds the images that are missing and moves the names. A loaded image does not know where it came from, so its `inspect` has no `Identity`, and the name in the archive instead. Recorded in `real-output/26-built-images.md`.

**Images that were built** work in every command like pulled ones. `Image.built` holds what was put on top of an image of the catalogue: files, packages, shell and stop signal. `docker ps` shows the short ID of an image whose name is gone or belongs to another image now. Layers that two images share are counted once. `docker rmi -f` on an image that a container uses takes away only the name.

## 11. Output rules

1. **Table columns** are laid out as Go's tabwriter does: as wide as their longest value plus three spaces, but never narrower than 10 characters (20 in `docker top`). The last column is not padded. `docker images` has its own layout, fitted to the terminal width, from the Docker CLI's `tree.go`. Headings are upper case.
2. **Short IDs** are 12 characters. `docker run -d` prints all 64.
3. **COMMAND** is quoted and cut to 20 characters, ending with `…`.
4. **Ages:** "Less than a second ago", "5 seconds ago", "About a minute ago", "3 minutes ago", "About an hour ago", "2 hours ago", "3 days ago", "2 weeks ago".
5. **Image sizes** use decimal units with three significant digits: `103MB`, `9.49kB`. **Memory** in `stats` uses binary units: `5.121MiB / 15.71GiB`.
6. **Errors** go to stderr. `docker run` problems start with `docker: Error response from daemon:` and end with a blank line and `Run 'docker run --help' for more information`. Other commands start with `Error response from daemon:`.
7. **Exit codes:** 0 success, 1 general error, 2 shell syntax error, 125 Docker could not start the container, 126 command not executable, 127 command not found, 130 Ctrl+C (but 0 for `logs -f`, `stats`, `top` and the question of `prune`), 137 killed or out of memory, 143 stopped by SIGTERM. Otherwise the container's own code.
8. **Hints are ours, not Docker's.** They start with `hint:` and use the hint color, so students can tell them apart.
9. **Simulated host:** 4 CPUs, 8 GiB memory, user `student`, computer name `hull`, Linux x86_64, prompt `student@hull:~$`.
10. **A container that ends under an open shell** (`exec -it`) puts the host prompt on a new row. A real terminal continues on the row of the old prompt, which is hard to read. This is the one place where we differ on purpose.

### Values that change on every run

Process IDs, times, interface numbers, MAC addresses, download speeds and similar values are different each time real Docker runs. For these, and only these:

1. **Keep the recorded wording, columns and order exactly.** Only the value changes.
2. **Take the value from** the simulated machine, its simulated time, or a fixed recorded example, in that order of preference.
3. **The same machine and command always give the same output.** No clock and no randomness, as everywhere in the engine.

Everything else must match a real recording. If it does not, the recording wins and the document is corrected.

## 12. Saved data

All keys start with `hull:`. Every value is wrapped as `{ "version": 1, "data": ... }`.

| Key | Data |
|---|---|
| `hull:progress` | `{ lessons: Record<lessonId, { completedAtMs, doneTaskIds }>, lastLessonId }` |
| `hull:settings` | `{ speed: 0.5 \| 1 \| 2 \| "instant", isStepMode, terminalFontSize, motion: "system" \| "reduced" \| "full" }` |
| `hull:lab:<labId>` | `{ machine, commandHistory, savedAtMs }`. The five most recently used labs are kept. A lesson without a lab uses its lesson ID, the playground uses `playground`, and the home page saves nothing. `savedAtMs` is the time of the simulated computer, so that it never runs backwards. |

A lesson is complete once every task of its lab is done. A lesson without a lab is complete once the student has come to the end of its text.

If the version is older, run a migration. Settings and labs that do not match their schema, or a machine that breaks a rule of section 1, are ignored and replaced. Damaged progress is not replaced, because it may be the only trace of the student's work: the site works, says that progress will not be saved, and offers to start again with no progress. Changing the shape of `Machine` means raising the version of `hull:lab` and dropping old copies; labs are short, so no migration is needed.

## 13. Public functions

`src/engine/index.ts` exports these and the types. Nothing else is used from outside.

| Function | Purpose |
|---|---|
| `createMachine(seed, nowMs)` | A fresh computer |
| `planLine(line, machine, nowMs, options?)` | Plan for a shell line. `options.terminalColumns` is the width of the terminal, 80 when left out. `options.history` is the lines typed into the host's bash before this one, oldest first, for `history` |
| `planInterrupt(target, machine, nowMs)` | Plan for Ctrl+C. The target is the attachment of the running step or plan, `{ kind: 'command' }` or `{ kind: 'prompt' }` |
| `planElapsedTime(machine, nowMs)` | Events that are due by now |
| `planWhileAttached(attachment, passed)` | What a command that holds the terminal does after those events: new log lines, the next screen, or its end. Null when nothing is new. A plan that still has an attachment goes on, and only its output is new |
| `planAnswer(question, answer, machine, nowMs)` | Plan after the typed answer to a question, such as the one of `docker system prune` |
| `planKeyPress(view, key, machine)` | Plan for a key in a screen that keeps changing, such as `q` in `top`. Null when it does nothing |
| `readUnfinishedLine(line)` | For a line that goes on in the next one, what stands before the next line. Null for a complete line |
| `rememberLines(lines)` | The lines bash keeps in its history, for Up and Down |
| `applyEvent(machine, event)`, `applyEvents(machine, events)` | Next machine |
| `assertMachineIsValid(machine)` | Throws when a machine breaks one of the rules of section 1. Used in tests, and for a machine that comes out of the browser's storage |
| `provideEngineData(name, data)` | Hands over a part of the data that the site loaded, such as the files of an image (03-architecture.md, section 10) |
| `MissingEngineData` | Thrown by any function here when it needs a part that was not handed over yet. `dataName` says which. The caller loads it and asks again |
| `collectAskedData(action)` | The parts an action asks for, so that a lesson page can load them ahead |
| `findDataOfMachine(machine)` | The parts a saved machine needs |
| `findEditorTarget(machine, typedPath)` | What opening this path in the file editor leads to |
| `listEditableFiles(machine)`, `readEditedFile(machine, path)` | The text files of the student, and the text in one |
| `planFileSave(machine, path, text, nowMs)` | The events of a save in the editor, or why it does not work |
| `listExpressFiles(modulesPath, owner)` | The files of `node_modules` with Express in it, for a lab where the student has that folder |
| `findImageOf(machine, container)` | The image of a container, also when it was removed while the container uses it |
| `suggestCompletions(textBeforeCursor, machine)` | Tab completion |
| `getPrompt(machine)` | Prompt text for the active session |
| `getPromptParts(machine)` | The same text in parts, so the shell can color them |
| `listCommands()` | Data for the command reference page |
| `HOST_KERNEL` | Name, release and build of the kernel that the computer and all its containers use |
| `listLastingProcesses(machine, container)` | The processes of a running container, without those that end by themselves, for the machine view |
| `listListeningPorts(machine, container)` | The ports the main program of a running container waits on, for the Network scene |
| `hostPidOf(container, process)` | The number a process of a container has on the computer |
| `formatDecimalSize(sizeBytes)` | A size as Docker prints it, such as `103MB`, for the machine view |
| `formatBinarySize(sizeBytes)` | The same with the units of memory, such as `64MiB`, for the memory bar |
| `measureUsage(container, image)` | What `docker stats` measures for a running container. Null when it was not recorded, or while a program fills the memory |
| `listChanges(container)` | The lines of `docker diff`, which the Layers scene counts. Null when a file is not known well enough |
