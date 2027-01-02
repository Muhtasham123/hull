import { findCatalogueImageById } from '../catalogue/catalogue';
import { containerFileView, findEntry } from '../files/file-view';
import { parentDirectory } from '../files/paths';
import type { MachineEvent } from '../types/events';
import type { Container, FileEntry, FileTree, Image, LogLine } from '../types/machine';

/*
 * The files a server image's main process writes into the container's writable layer
 * when it starts, and the ones it removes when it shuts down cleanly. They show in
 * "docker diff" and "ls". Recorded in docs/real-output/11-container-tools.md: nginx
 * adds an IPv6 line to default.conf and writes its pid file and five temp folders;
 * postgres opens its socket and writes a lock file next to it. redis keeps its data
 * in /data, a volume, so "docker diff" shows nothing for it.
 */

const NGINX_CONFIG = '/etc/nginx/conf.d/default.conf';
const NGINX_PID_FILE = '/run/nginx.pid';
const NGINX_CACHE = '/var/cache/nginx';
const NGINX_TEMP_FOLDERS = ['client_temp', 'fastcgi_temp', 'proxy_temp', 'scgi_temp', 'uwsgi_temp'];
/** The line nginx's 10-listen-on-ipv6-by-default.sh adds after "listen 80;". */
const IPV6_LISTEN_LINE = '    listen  [::]:80;\n';
const IPV4_LISTEN_LINE = '    listen       80;\n';

const POSTGRES_SOCKET_FOLDER = '/run/postgresql';
const POSTGRES_SOCKET = '/run/postgresql/.s.PGSQL.5432';
const POSTGRES_LOCK = '/run/postgresql/.s.PGSQL.5432.lock';

/** What nginx's start script finds in default.conf. */
export type SiteFileState = 'stock' | 'has-ipv6' | 'changed' | 'missing';

export function findSiteFileState(container: Container, image: Image): SiteFileState {
  const entry = findEntry(containerFileView(container), NGINX_CONFIG);
  if (entry?.kind !== 'file') {
    return 'missing';
  }
  if (entry.content?.includes(IPV6_LISTEN_LINE.trim()) === true) {
    return 'has-ipv6';
  }
  return entry.content === stockSiteText(image) ? 'stock' : 'changed';
}

/** True when default.conf is as the image brought it, with or without the line for IPv6. */
export function isStockSiteFile(container: Container, image: Image): boolean {
  const entry = findEntry(containerFileView(container), NGINX_CONFIG);
  const stock = stockSiteText(image);
  return (
    entry?.kind === 'file' &&
    stock !== null &&
    (entry.content === stock || entry.content === addIpv6Line(stock))
  );
}

function stockSiteText(image: Image): string | null {
  const stock = findCatalogueImageById(image.id)?.files[NGINX_CONFIG];
  return stock?.kind === 'file' ? stock.content : null;
}

function addIpv6Line(siteText: string): string {
  return siteText.replace(IPV4_LISTEN_LINE, IPV4_LISTEN_LINE + IPV6_LISTEN_LINE);
}

/**
 * The events that write the server's start files into the container. A server that gives up
 * at once writes none, except for what nginx's script does before nginx itself starts.
 */
export function serverStartEvents(
  container: Container,
  image: Image,
  logs: LogLine[],
  givesUp: boolean,
): MachineEvent[] {
  const all = serverStartFiles(container, image, logs);
  const files = givesUp
    ? Object.fromEntries(
        Object.entries(all).filter(([path]) => path.startsWith(parentDirectory(NGINX_CONFIG))),
      )
    : all;
  return Object.entries(files).map(([path, entry]) => ({
    type: 'container.file-written',
    containerId: container.id,
    path,
    entry,
  }));
}

/**
 * The events of a clean shutdown at atMs: the files go, and the folder that held them
 * changes. After "docker kill" the server has no time for this, so callers skip it.
 */
export function serverShutdownEvents(
  container: Container,
  image: Image,
  atMs: number,
): MachineEvent[] {
  const events: MachineEvent[] = [];
  for (const path of serverRemovedFilesOnStop(image)) {
    if (container.writableLayer[path] === undefined) {
      continue;
    }
    events.push({ type: 'container.file-deleted', containerId: container.id, path });
    const folder = container.writableLayer[parentDirectory(path)];
    if (folder?.kind === 'directory') {
      events.push({
        type: 'container.file-written',
        containerId: container.id,
        path: parentDirectory(path),
        entry: { ...folder, modifiedAtMs: atMs },
      });
    }
  }
  return events;
}

/**
 * What the server writes as it starts, keyed by path. "logs" are the lines it logs on
 * this start, whose times say when each file was written.
 */
function serverStartFiles(container: Container, image: Image, logs: LogLine[]): FileTree {
  switch (image.behaviourId) {
    case 'web-server':
      return nginxStartFiles(container, image, logs);
    case 'database':
      return postgresStartFiles(image, logs);
    default:
      return {};
  }
}

/**
 * The paths a server removes when it shuts down after "docker stop" or Ctrl+C. After
 * "docker kill" it has no time to, so they stay, as the recordings show.
 */
function serverRemovedFilesOnStop(image: Image): string[] {
  switch (image.behaviourId) {
    case 'web-server':
      return [NGINX_PID_FILE];
    case 'database':
      return [POSTGRES_SOCKET, POSTGRES_LOCK];
    default:
      return [];
  }
}

function nginxStartFiles(container: Container, image: Image, logs: LogLine[]): FileTree {
  const startMs = logs[0]?.atMs ?? 0;
  const files: FileTree = {};
  const config = findEntry(containerFileView(container), NGINX_CONFIG);
  const state = findSiteFileState(container, image);
  if (config?.kind === 'file' && config.content !== null && state === 'stock') {
    const content = addIpv6Line(config.content);
    files[NGINX_CONFIG] = { ...config, content, sizeBytes: content.length, modifiedAtMs: startMs };
    files[parentDirectory(NGINX_CONFIG)] = rootDirectory(startMs);
  } else if (config?.kind === 'file' && state === 'has-ipv6') {
    // The script writes the file again, also when the line is there.
    files[NGINX_CONFIG] = { ...config, modifiedAtMs: startMs };
  }
  const isFirstStart = container.writableLayer[NGINX_CACHE] === undefined;
  if (isFirstStart) {
    files[NGINX_CACHE] = rootDirectory(startMs);
    for (const name of NGINX_TEMP_FOLDERS) {
      files[`${NGINX_CACHE}/${name}`] = {
        kind: 'directory',
        mode: 'drwx------',
        owner: 'nginx',
        group: 'root',
        modifiedAtMs: startMs,
      };
    }
  }
  files[parentDirectory(NGINX_PID_FILE)] = rootDirectory(startMs);
  files[NGINX_PID_FILE] = textFile('-rw-r--r--', 'root', '1\n', startMs);
  return files;
}

/**
 * The socket and its lock file appear when the final server listens, the last
 * "listening on Unix socket" line of the logs. The lock file holds the process ID, the
 * data folder, the start time in seconds, the port and the socket folder.
 */
function postgresStartFiles(image: Image, logs: LogLine[]): FileTree {
  const listening = logs.filter((line) => line.text.includes('listening on Unix socket')).at(-1);
  const atMs = listening?.atMs ?? logs[0]?.atMs ?? 0;
  const isAlpine = findCatalogueImageById(image.id)?.tag.includes('alpine') === true;
  const dataFolder = isAlpine ? '/var/lib/postgresql/data' : '/var/lib/postgresql/19/docker';
  const socketFolder = isAlpine ? '/run/postgresql' : '/var/run/postgresql';
  const seconds = String(Math.floor(atMs / 1000));
  const lock = `1\n${dataFolder}\n${seconds}\n5432\n${socketFolder}\n`;
  return {
    [POSTGRES_SOCKET_FOLDER]: {
      kind: 'directory',
      mode: 'drwxrwsr-t',
      owner: 'postgres',
      group: 'postgres',
      modifiedAtMs: atMs,
    },
    // A socket has no contents to read; "ls -l" shows it with an "s".
    [POSTGRES_SOCKET]: {
      kind: 'file',
      mode: 'srwxrwxrwx',
      owner: 'postgres',
      group: 'postgres',
      content: null,
      sizeBytes: 0,
      modifiedAtMs: atMs,
    },
    [POSTGRES_LOCK]: textFile('-rw-------', 'postgres', lock, atMs, 'postgres'),
  };
}

function rootDirectory(modifiedAtMs: number): FileEntry {
  return { kind: 'directory', mode: 'drwxr-xr-x', owner: 'root', group: 'root', modifiedAtMs };
}

function textFile(
  mode: string,
  owner: string,
  content: string,
  modifiedAtMs: number,
  group = 'root',
): FileEntry {
  return { kind: 'file', mode, owner, group, content, sizeBytes: content.length, modifiedAtMs };
}
