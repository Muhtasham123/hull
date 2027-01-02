import type { CatalogueImage } from '../catalogue/catalogue-image';
import type { ApkImage, AptImage } from '../catalogue/packages/package-image';
import type { RecordedLog } from '../behaviours/log-times';
import type { NginxConfigResult } from '../behaviours/nginx-config';
import type { PostgresLogs } from '../behaviours/postgres-logs';
import type { AskedEnd, SignalToServer } from '../app-programs/server-end';
import type { Answer, HttpRequest } from '../behaviours/web-server';
import type { ProgramContext, ProgramPlan } from '../commands/in-container/programs';
import type { CommandContext, ParsedCommand } from '../types/command';
import type { CommandPlan } from '../types/plan';
import type { AppServer, Container } from '../types/machine';

/*
 * Large recorded data that only some lessons need, such as the files of the nginx image.
 * It is not part of the engine's own file, so that a page loads only what its commands use.
 *
 * The engine cannot load anything: it has no async and knows no browser. When it needs a
 * part that is not here yet, it throws MissingEngineData with the name of that part. Code
 * outside the engine (src/stores/load-engine-data.ts) loads the part, hands it over with
 * provideEngineData, and asks the same question again. Planning changes nothing, so asking
 * twice is safe, and a student never sees an answer that was made without the data.
 */

/** One image with what its programs print. */
export interface ImageData {
  image: CatalogueImage;
  /** Every command of the image, besides those of its BusyBox or Debian base. */
  commands: ImageCommands;
  /** What its server logs when it starts for the first time. */
  startLog?: RecordedLog;
  postgresLogs?: PostgresLogs;
}

export interface ImageCommands {
  base: 'busybox' | 'gnu';
  others: string;
}

export type ImageDataName =
  | 'golang-1-27-alpine'
  | 'nginx-alpine'
  | 'nginx-latest'
  | 'node-24-alpine'
  | 'node-24-slim'
  | 'postgres-17-alpine'
  | 'postgres-latest'
  | 'python-3-14-slim'
  | 'redis-alpine'
  | 'redis-latest'
  | 'ubuntu-latest';

export interface EngineData extends Record<ImageDataName, ImageData> {
  /** Reads settings of nginx that the student changed. */
  'nginx-config': { readNginxConfig: (container: Container) => NginxConfigResult };
  /** What apk and apt-get print and write, by image name. */
  packages: {
    apk: Readonly<Record<string, ApkImage>>;
    apt: Readonly<Record<string, AptImage>>;
  };
  /** Runs the small programs of the student, and their web servers. */
  'app-programs': {
    plan: (name: string, words: readonly string[], context: ProgramContext) => ProgramPlan;
    answer: (container: Container, server: AppServer, request: HttpRequest) => Answer;
    end: (container: Container, signal: SignalToServer, atMs: number) => AskedEnd;
  };
  /** Reads Dockerfiles and builds images, and the other commands that make images. */
  build: Readonly<
    Record<
      'plan' | 'commit' | 'save' | 'load',
      (parsed: ParsedCommand, context: CommandContext) => CommandPlan
    >
  >;
  /** What "--help" prints for each command, by its path. */
  'help-texts': Readonly<Record<string, string>>;
}

export type EngineDataName = keyof EngineData;

/** Not a mistake of the student or of ours: the data has to be loaded first. */
export class MissingEngineData extends Error {
  constructor(readonly dataName: EngineDataName) {
    super(`The engine data "${dataName}" is not loaded.`);
  }
}

/*
 * The one thing in the engine that is kept between calls. It only ever goes from missing to
 * complete, so it cannot change an answer.
 */
const provided: Partial<EngineData> = {};
let asked = new Set<EngineDataName>();

export function provideEngineData<Name extends EngineDataName>(
  name: Name,
  data: EngineData[Name],
): void {
  provided[name] = data;
}

/** Gives the data, or throws MissingEngineData. */
export function needEngineData<Name extends EngineDataName>(name: Name): EngineData[Name] {
  asked.add(name);
  const data: EngineData[Name] | undefined = provided[name];
  if (data === undefined) {
    throw new MissingEngineData(name);
  }
  return data;
}

/** Which data an action needs. The build uses it to tell a lesson page what to load ahead. */
export function collectAskedData(action: () => void): EngineDataName[] {
  const before = asked;
  asked = new Set();
  try {
    action();
    return [...asked].sort();
  } finally {
    asked = before;
  }
}

/** Only for tests: what the browser has before anything is loaded. */
export function forgetEngineData(): void {
  for (const name of Object.keys(provided) as EngineDataName[]) {
    Reflect.deleteProperty(provided, name);
  }
}
