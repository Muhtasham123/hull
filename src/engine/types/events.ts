import type {
  AppServer,
  BuildCacheEntry,
  Container,
  FileEntry,
  HealthProbe,
  HealthStatus,
  Image,
  LogLine,
  Network,
  NetworkEndpoint,
  PackageState,
  PlannedExit,
  ResourceLimits,
  RestartPolicy,
  ShellSession,
  StartedProgram,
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

/** The signals the simulator sends to a main process. nginx's image asks for SIGQUIT. */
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
