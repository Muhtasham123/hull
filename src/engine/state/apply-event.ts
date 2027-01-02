import { produce } from 'immer';
import { endHealthChecks, noteHealthCheck, startHealthChecks } from './health-events';
import { LAST_PID_OF_START } from './process-ids';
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
        removeEntry(draft.buildCache, key);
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
      // Docker keeps the time of the last exit, which "docker inspect" still shows.
      container.exitCode = null;
      container.startError = '';
      container.isOomKilled = false;
      container.plannedExit = event.plannedExit;
      container.nextRoundAtMs = null;
      container.server = null;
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
    case 'container.memory-exhausted':
      requireContainer(draft, event.containerId).isOomKilled = true;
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
    case 'container.server-started':
      requireContainer(draft, event.containerId).server = event.server;
      return;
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
        ...container.endpoints.filter(
          (endpoint) => endpoint.networkId !== event.endpoint.networkId,
        ),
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

/** An endless loop writes for as long as it runs, so only its newest lines are kept. */
const KEPT_LOOP_LINES = 1000;

function goOnWithLoop(container: Container, round: { atMs: number; nextRoundAtMs: number }): void {
  container.nextRoundAtMs = round.nextRoundAtMs;
  container.logs.splice(0, container.logs.length - KEPT_LOOP_LINES);
  // The programs of earlier rounds ended. Nobody asks for them again.
  container.programs.started = container.programs.started.filter(
    ({ endsAtMs }) => endsAtMs === null || endsAtMs > round.atMs,
  );
}

function endMainProcess(container: Container, end: { atMs: number; exitCode: number }): void {
  endHealthChecks(container);
  container.exitCode = end.exitCode;
  container.finishedAtMs = end.atMs;
  container.plannedExit = null;
  container.nextRoundAtMs = null;
  container.server = null;
  // Lines a server would have written later are never written. They are the last ones, and
  // looking only at those keeps a long log quick.
  while ((container.logs.at(-1)?.atMs ?? 0) > end.atMs) {
    container.logs.pop();
  }
  // A stopped container keeps its networks but gives its addresses back.
  for (const endpoint of container.endpoints) {
    endpoint.ipAddress = '';
  }
}

/**
 * As recorded in docs/real-output/21-starts-loops-and-ports.md: a created container keeps
 * the code of its failed start, and one that ran before keeps the code of its last run,
 * unless that was 0.
 */
function failToStart(container: Container, failure: { exitCode: number; error: string }): void {
  container.startError = failure.error;
  if (container.startedAtMs === null) {
    container.exitCode = failure.exitCode;
    // It was never on its network, so "docker inspect" shows no network ID either.
    container.endpoints = [];
    return;
  }
  container.exitCode = container.exitCode === 0 ? failure.exitCode : container.exitCode;
  for (const endpoint of container.endpoints) {
    endpoint.ipAddress = '';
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
