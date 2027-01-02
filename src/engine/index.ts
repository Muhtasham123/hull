/*
 * The only entry point to the simulator for the rest of the site
 * (08-simulator-spec.md, section 13). Everything else in src/engine is private.
 */

export { createMachine } from './state/create-machine';
export { applyEvent, applyEvents } from './state/apply-event';
export { planLine } from './plan/plan-line';
export { planInterrupt } from './plan/plan-interrupt';
export { planAnswer } from './plan/plan-answer';
export { planKeyPress } from './plan/plan-key-press';
export { planWhileAttached } from './plan/plan-while-attached';
export { planElapsedTime } from './plan/plan-elapsed-time';
export { suggestCompletions } from './suggest/suggest-completions';
export { getPrompt, getPromptParts } from './shell/prompt';
export { readUnfinishedLine } from './shell/unfinished-line';
export { rememberLines } from './commands/host/history';
export { listListeningPorts } from './behaviours/listening-ports';
export { HOST_KERNEL } from './behaviours/host-kernel';
export { hostPidOf, listLastingProcesses } from './behaviours/processes';
export {
  findEditorTarget,
  listEditableFiles,
  planFileSave,
  readEditedFile,
} from './files/edit-files';
export { listExpressFiles } from './app-programs/express-files';
export { findImageOf } from './state/selectors';
export { listChanges } from './commands/docker/container/diff';
export { measureUsage } from './behaviours/resource-usage';
export { listCommands } from './commands/command-list';
export { formatBinarySize, formatDecimalSize } from './format/size';
export { assertMachineIsValid } from './testing/assert-machine-is-valid';
export { collectAskedData, MissingEngineData, provideEngineData } from './data/engine-data';
export { findDataOfMachine } from './data/data-of-machine';

export type { EngineData, EngineDataName } from './data/engine-data';
export type { Completion } from './suggest/suggest-completions';
export type { CommandList, DockerCommandReference, OptionReference } from './commands/command-list';
export type { ContainerProcess } from './behaviours/processes';
export type { PromptPart } from './shell/prompt';
export type {
  Attachment,
  CommandPlan,
  ExecutionStep,
  FollowingLogs,
  ForegroundContainer,
  InterruptTarget,
  LiveView,
  OutputLine,
  OutputTone,
  Question,
} from './types/plan';
export type { PassedTime } from './plan/plan-while-attached';
export type {
  BuildOutlineLine,
  BuildOutlineStage,
  MachineEvent,
  PacketEnd,
  StateEvent,
  TraceEvent,
} from './types/events';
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
