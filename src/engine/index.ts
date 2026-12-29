/*
 * The only entry point to the simulator for the rest of the site
 * (08-simulator-spec.md, section 13). Everything else in src/engine is private.
 */

export { createMachine } from './state/create-machine';
export { applyEvent, applyEvents } from './state/apply-event';
export { planLine } from './plan/plan-line';
export { planInterrupt } from './plan/plan-interrupt';
export { planElapsedTime } from './plan/plan-elapsed-time';
export { suggestCompletions } from './suggest/suggest-completions';
export { getPrompt } from './shell/prompt';
export { listCommands } from './commands/command-list';

export type { Completion } from './suggest/suggest-completions';
export type { CommandList, DockerCommandReference, OptionReference } from './commands/command-list';
export type { Attachment, CommandPlan, ExecutionStep, OutputLine, OutputTone } from './types/plan';
export type { MachineEvent, PacketEnd, StateEvent, TraceEvent } from './types/events';
export type {
  BehaviourId,
  BuildCacheEntry,
  Container,
  ContainerSession,
  ContainerStatus,
  FileEntry,
  FileTree,
  HealthStatus,
  Healthcheck,
  HostSession,
  Image,
  ImageConfig,
  ImageLayer,
  LogLine,
  Machine,
  Mount,
  Network,
  NetworkEndpoint,
  PlannedExit,
  PublishedPort,
  Registry,
  ResourceLimits,
  RestartPolicy,
  RestartState,
  ShellSession,
  Volume,
} from './types/machine';
