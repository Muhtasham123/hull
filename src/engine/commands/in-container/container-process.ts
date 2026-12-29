import { findCatalogueImageById } from '../../catalogue/catalogue';
import type { ToolSet } from '../../types/command';
import type { Container, Machine } from '../../types/machine';

/*
 * Facts about the processes Docker starts in a container: their environment, their
 * user and which programs answer them.
 */

const DEFAULT_PATH = '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin';

/**
 * The environment Docker gives a process, in the order "env" printed it in
 * 08-containers.md: PATH, HOSTNAME, TERM when there is a terminal, the image's and
 * the student's variables, and HOME last when nothing set it. "user" is who the process
 * runs as, such as "docker exec -u nobody"; it decides HOME.
 */
export function processEnvironment(
  container: Container,
  hasTerminal: boolean,
  extra: Record<string, string> = {},
  user: string = container.user,
): Record<string, string> {
  const variables = { ...container.env, ...extra };
  const environment: Record<string, string> = {
    PATH: variables['PATH'] ?? DEFAULT_PATH,
    HOSTNAME: container.hostname,
  };
  if (hasTerminal) {
    environment['TERM'] = 'xterm';
  }
  for (const [name, value] of Object.entries(variables)) {
    if (name !== 'PATH' && name !== 'HOSTNAME') {
      environment[name] = value;
    }
  }
  environment['HOME'] ??= homeOf(user);
  return environment;
}

function homeOf(user: string): string {
  return user === '' || user === 'root' || user === '0' ? '/root' : '/';
}

/** BusyBox answers in Alpine and BusyBox images, GNU in Debian and Ubuntu ones. */
export function toolsOf(machine: Machine, container: Container): ToolSet {
  const entry = findCatalogueImageById(machine.images[container.imageId]?.id ?? '');
  if (entry === null) {
    return 'busybox';
  }
  const isBusyBox =
    entry.repository === 'alpine' || entry.repository === 'busybox' || entry.tag.includes('alpine');
  return isBusyBox ? 'busybox' : 'gnu';
}

/** The image's repository on Docker Hub, such as "nginx", or null when it was not pulled. */
export function repositoryOf(container: Container): string | null {
  return findCatalogueImageById(container.imageId)?.repository ?? null;
}

/** The shell the image has: Alpine and BusyBox images have no bash. */
export function hasBash(machine: Machine, container: Container): boolean {
  return toolsOf(machine, container) === 'gnu';
}
