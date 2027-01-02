import { containerFileView, listNames, lookUp } from '../files/file-view';
import type { FileView } from '../files/file-view';
import { NGINX_DIRECTIVES } from '../catalogue/nginx-directives';
import type { Container } from '../types/machine';
import { ConfigProblem, NginxFileReader, UnknownToSimulator } from './nginx-config-reader';
import type { Directive } from './nginx-config-reader';

/*
 * nginx reads its configuration each time it starts, and ends at the first mistake. The
 * messages come from docs/real-output/22-memory-settings-and-paths.md. Only settings that
 * give the site of the stock files are simulated. Any other valid file says so.
 */

export const NGINX_CONFIG_FILE = '/etc/nginx/nginx.conf';
export const NGINX_SITE_FOLDER = '/etc/nginx/conf.d';
export const NGINX_PAGES_FOLDER = '/usr/share/nginx/html';

export type NginxConfigResult =
  | { kind: 'valid' }
  /** The text after the time in nginx's log, in its two parts. */
  | { kind: 'broken'; level: 'emerg' | 'crit'; message: string }
  | { kind: 'unsupported'; what: string };

type Context = 'main' | 'events' | 'http' | 'server' | 'location';

interface DirectiveRule {
  contexts: readonly Context[];
  /** The fewest and the most values. */
  values: readonly [number, number];
  /** The context inside its braces. */
  opens?: Context;
  canRepeat?: boolean;
}

const ANY_NUMBER = Number.POSITIVE_INFINITY;
const IN_SITE = ['http', 'server', 'location'] as const;

/** The directives of the stock files, and those a small site needs. */
const RULES: Readonly<Record<string, DirectiveRule>> = {
  user: { contexts: ['main'], values: [1, 2] },
  worker_processes: { contexts: ['main'], values: [1, 1] },
  pid: { contexts: ['main'], values: [1, 1] },
  events: { contexts: ['main'], values: [0, 0], opens: 'events' },
  worker_connections: { contexts: ['events'], values: [1, 1] },
  http: { contexts: ['main'], values: [0, 0], opens: 'http' },
  include: {
    contexts: ['main', 'events', ...IN_SITE],
    values: [1, 1],
    canRepeat: true,
  },
  error_log: { contexts: ['main', ...IN_SITE], values: [1, ANY_NUMBER], canRepeat: true },
  default_type: { contexts: IN_SITE, values: [1, 1] },
  log_format: { contexts: ['http'], values: [2, ANY_NUMBER], canRepeat: true },
  access_log: { contexts: IN_SITE, values: [1, ANY_NUMBER], canRepeat: true },
  sendfile: { contexts: IN_SITE, values: [1, 1] },
  keepalive_timeout: { contexts: IN_SITE, values: [1, 2] },
  server: { contexts: ['http'], values: [0, 0], opens: 'server', canRepeat: true },
  listen: { contexts: ['server'], values: [1, ANY_NUMBER], canRepeat: true },
  server_name: { contexts: ['server'], values: [1, ANY_NUMBER], canRepeat: true },
  location: {
    contexts: ['server', 'location'],
    values: [1, 2],
    opens: 'location',
    canRepeat: true,
  },
  root: { contexts: IN_SITE, values: [1, 1] },
  index: { contexts: IN_SITE, values: [1, ANY_NUMBER], canRepeat: true },
  error_page: { contexts: IN_SITE, values: [2, ANY_NUMBER], canRepeat: true },
};

/** What stands outside the sites in the stock nginx.conf. */
const STOCK_SETTINGS: ReadonlySet<string> = new Set([
  'main user nginx',
  'main worker_processes auto',
  'main error_log /var/log/nginx/error.log notice',
  'main pid /run/nginx.pid',
  'events worker_connections 1024',
  'http default_type application/octet-stream',
  'http log_format main $remote_addr - $remote_user [$time_local] "$request"  ' +
    '$status $body_bytes_sent "$http_referer"  "$http_user_agent" "$http_x_forwarded_for"',
  'http access_log /var/log/nginx/access.log main',
  'http sendfile on',
  'http keepalive_timeout 65',
]);
const LOG_LEVELS = new Set(['debug', 'info', 'notice', 'warn', 'error', 'crit', 'alert', 'emerg']);
const LISTEN_OPTION =
  /^(default_server|default|ssl|http2|quic|proxy_protocol|deferred|bind|multipath|reuseport|(setfib|fastopen|backlog|rcvbuf|sndbuf|accept_filter|ipv6only|so_keepalive)=.*)$/;
const ACCESS_LOG_OPTION = /^(buffer=|flush=|gzip|if=)/;

/** Reads the files as they are in the container now. */
export function readNginxConfig(container: Container): NginxConfigResult {
  const reading = new ConfigReading(containerFileView(container));
  try {
    reading.readMain();
  } catch (stop) {
    if (stop instanceof ConfigProblem) {
      return { kind: 'broken', level: stop.level, message: stop.message };
    }
    if (stop instanceof UnknownToSimulator) {
      return { kind: 'unsupported', what: stop.message };
    }
    throw stop;
  }
  return { kind: 'valid' };
}

class ConfigReading {
  private readonly settings = new Set<string>();
  private readonly seen = new Set<string>();
  private siteCount = 0;
  private hasPort = false;
  private blockNumber = 0;
  /** The first valid setting that is not simulated. A mistake after it still ends nginx. */
  private notSimulated: string | null = null;

  constructor(private readonly view: FileView) {}

  readMain(): void {
    this.readFile(NGINX_CONFIG_FILE, '', 'main', 'main');
    if (!this.seen.has('main events')) {
      throw new ConfigProblem('no "events" section in configuration');
    }
    if (this.notSimulated !== null) {
      throw new UnknownToSimulator(this.notSimulated);
    }
    const isStock = [...STOCK_SETTINGS].every((setting) => this.settings.has(setting));
    if (!isStock || this.siteCount !== 1 || !this.hasPort) {
      throw new UnknownToSimulator(
        'these nginx settings: it knows one site on port 80 with the other settings left as they were',
      );
    }
  }

  /** "place" is where an include stands, such as " in /etc/nginx/nginx.conf:15". */
  private readFile(path: string, place: string, context: Context, block: string): void {
    const found = lookUp(this.view, path);
    if (found.kind === 'unknown') {
      throw new UnknownToSimulator(`${path} in the nginx settings`);
    }
    if (found.kind === 'missing') {
      throw new ConfigProblem(`open() "${path}" failed (2: No such file or directory)${place}`);
    }
    if (found.entry.kind === 'directory') {
      throw new ConfigProblem(`pread() "${path}" failed (21: Is a directory)`, 'crit');
    }
    if (found.entry.kind !== 'file' || found.entry.content === null) {
      throw new UnknownToSimulator(`${path} in the nginx settings`);
    }
    const reader = new NginxFileReader(path, found.entry.content);
    this.readBlock(reader, context, block, false);
  }

  private readBlock(
    reader: NginxFileReader,
    context: Context,
    block: string,
    hasBrace: boolean,
  ): void {
    for (;;) {
      const next = reader.readNext(hasBrace);
      if (next === 'end') {
        return;
      }
      this.readDirective(reader, next, context, block);
    }
  }

  private readDirective(
    reader: NginxFileReader,
    directive: Directive,
    context: Context,
    block: string,
  ): void {
    const { name, values } = directive;
    const place = ` in ${reader.path}:${String(reader.line)}`;
    const rule = findRule(name, place);
    checkForm(rule, directive, context, place);
    const key = `${block} ${name}`;
    if (rule.canRepeat !== true && this.seen.has(key)) {
      throw new ConfigProblem(`"${name}" directive is duplicate${place}`);
    }
    this.seen.add(key);
    if (name === 'include') {
      this.readIncluded(values[0] ?? '', place, context, block);
      return;
    }
    this.checkValues(name, values, context, place);
    if (rule.opens !== undefined) {
      this.openBlock(reader, rule.opens, name);
    }
  }

  private openBlock(reader: NginxFileReader, opens: Context, name: string): void {
    this.blockNumber += 1;
    this.siteCount += opens === 'server' ? 1 : 0;
    const isSingle = opens === 'events' || opens === 'http';
    this.readBlock(reader, opens, isSingle ? name : `${name}-${String(this.blockNumber)}`, true);
  }

  private readIncluded(path: string, place: string, context: Context, block: string): void {
    if (path === '/etc/nginx/mime.types' && context === 'http') {
      const found = lookUp(this.view, path);
      // The stock list of file types, which the simulator keeps without its contents.
      if (found.kind === 'unknown' || (found.kind === 'found' && hasNoContent(found.entry))) {
        return;
      }
    }
    if (path === `${NGINX_SITE_FOLDER}/*.conf`) {
      const names = listNames(this.view, NGINX_SITE_FOLDER).filter(
        (name) => name.endsWith('.conf') && !name.startsWith('.'),
      );
      for (const name of names) {
        this.readFile(`${NGINX_SITE_FOLDER}/${name}`, place, context, block);
      }
      return;
    }
    if (!path.startsWith('/') || /[*?[]/.test(path)) {
      throw new UnknownToSimulator(`include ${path} in the nginx settings`);
    }
    this.readFile(path, place, context, block);
  }

  /** Mistakes in a value, and values that would change what nginx does. */
  private checkValues(
    name: string,
    values: readonly string[],
    context: Context,
    place: string,
  ): void {
    const mistake = findWrongValue(name, values);
    if (mistake !== null) {
      throw new ConfigProblem(`${mistake}${place}`);
    }
    if (name === 'listen') {
      this.checkListen(values, place);
      return;
    }
    if (isPartOfSite(name, values, context)) {
      return;
    }
    const setting = [context, name, ...values].join(' ');
    if (!STOCK_SETTINGS.has(setting)) {
      this.notSimulated ??= `the nginx setting "${[name, ...values].join(' ')}"`;
    }
    this.settings.add(setting);
  }

  private checkListen(values: readonly string[], place: string): void {
    const [address = '', ...options] = values;
    const mistake = findWrongListen(address, options);
    if (mistake !== null) {
      throw new ConfigProblem(`${mistake}${place}`);
    }
    const isPlain = options.every((option) => option.startsWith('default'));
    if (!isPlain || (address !== '80' && address !== '[::]:80')) {
      this.notSimulated ??= `the nginx setting "listen ${values.join(' ')}"`;
    }
    const key = `port ${address}`;
    if (this.seen.has(key)) {
      this.notSimulated ??= 'two nginx settings that ask for the same port';
    }
    this.seen.add(key);
    this.hasPort ||= address === '80';
  }
}

function findRule(name: string, place: string): DirectiveRule {
  const rule = Object.hasOwn(RULES, name) ? RULES[name] : undefined;
  if (rule !== undefined) {
    return rule;
  }
  throw NGINX_DIRECTIVES.has(name)
    ? new UnknownToSimulator(`the nginx setting "${name}"`)
    : new ConfigProblem(`unknown directive "${name}"${place}`);
}

/** nginx checks these in this order: the place, the sign at the end, the number of values. */
function checkForm(
  rule: DirectiveRule,
  { name, values, opensBlock }: Directive,
  context: Context,
  place: string,
): void {
  if (!rule.contexts.includes(context)) {
    throw new ConfigProblem(`"${name}" directive is not allowed here${place}`);
  }
  if (rule.opens === undefined && opensBlock) {
    throw new ConfigProblem(`directive "${name}" is not terminated by ";"${place}`);
  }
  if (rule.opens !== undefined && !opensBlock) {
    throw new ConfigProblem(`directive "${name}" has no opening "{"${place}`);
  }
  const [fewest, most] = rule.values;
  if (values.length < fewest || values.length > most) {
    throw new ConfigProblem(`invalid number of arguments in "${name}" directive${place}`);
  }
}

/** What nginx says about a value it cannot read, without the place. Null when all are fine. */
function findWrongValue(name: string, values: readonly string[]): string | null {
  switch (name) {
    case 'worker_processes':
      return /^(auto|\d+)$/.test(values[0] ?? '')
        ? null
        : '"worker_processes" directive invalid value';
    case 'error_log': {
      const wrong = values.slice(1).find((level) => !LOG_LEVELS.has(level));
      return wrong === undefined ? null : `invalid log level "${wrong}"`;
    }
    case 'access_log': {
      const wrong = values.slice(2).find((option) => !ACCESS_LOG_OPTION.test(option));
      return wrong === undefined ? null : `invalid parameter "${wrong}"`;
    }
    default:
      return null;
  }
}

function findWrongListen(address: string, options: readonly string[]): string | null {
  if (/^\d+$/.test(address) && (Number(address) < 1 || Number(address) > 65535)) {
    return `invalid port in "${address}" of the "listen" directive`;
  }
  if (/^[a-z]+$/.test(address)) {
    return `host not found in "${address}" of the "listen" directive`;
  }
  const wrong = options.find((option) => !LISTEN_OPTION.test(option));
  return wrong === undefined ? null : `invalid parameter "${wrong}"`;
}

function hasNoContent(entry: { kind: string; content?: string | null }): boolean {
  return entry.kind === 'file' && entry.content === null;
}

/** Settings of a site that leave the answers as they are. */
function isPartOfSite(name: string, values: readonly string[], context: Context): boolean {
  switch (name) {
    case 'events':
    case 'http':
    case 'server':
    case 'server_name':
      return true;
    case 'location':
      return values.join(' ') === '/' || values.join(' ') === '= /50x.html';
    case 'root':
      return values[0] === NGINX_PAGES_FOLDER;
    case 'index':
      return values[0] === 'index.html';
    case 'error_page':
      // The simulated site never fails with these numbers.
      return context === 'server' && values.slice(0, -1).every((code) => /^50[0234]$/.test(code));
    default:
      return false;
  }
}
