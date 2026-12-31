import type { SimulatedPackage } from '../../types/machine';
import type { FileTreeText } from './package-files';

/** What "apk" prints and writes in one Alpine image. */
export interface ApkImage {
  updateLines: readonly string[];
  /** Files of "apk update". An install writes them too, except with --no-cache. */
  listFiles: FileTreeText;
  /** The lines of the first "apk add curl". Empty when the image already has curl. */
  installLines: readonly string[];
  /** The last line of every "apk add" once curl is there. */
  summary: string;
  installFiles: FileTreeText;
  curlVersion: readonly string[];
}

/** What "apt-get" prints and writes in one Debian or Ubuntu image. */
export interface AptImage {
  updateLines: readonly string[];
  /** The next "apt-get update" finds nothing new. */
  repeatedUpdateLines: readonly string[];
  listFiles: FileTreeText;
  /** Newer versions of apt have one more line of progress. */
  saysSolving: boolean;
  /** "0 upgraded, 0 newly installed, 0 to remove and 6 not upgraded." has this number. */
  notUpgraded: number;
  debconf: DebconfLines;
  /** What "Get:1" shows for each Debian package, without the number. */
  archives: Readonly<Record<string, string>>;
  /** Packages that dpkg names with their processor, as "libpsl5t64:amd64". */
  namedWithProcessor: string;
  /** Extra lines after "Setting up" a package. DEBCONF_MARK stands for debconf's own. */
  setUpNotes: Readonly<Record<string, readonly string[]>>;
  triggers: Readonly<Record<string, readonly string[]>>;
  installs: Readonly<Partial<Record<AptInstallName, AptInstall>>>;
  /** Several trees for a package that writes the same files in other images too. */
  installFiles: Readonly<Partial<Record<SimulatedPackage, readonly FileTreeText[]>>>;
  /** The version "already the newest version" names. */
  versions: Readonly<Record<SimulatedPackage, string>>;
  curlVersion: readonly string[];
  pingVersion: readonly string[];
}

/** What is installed, and after which other simulated package. */
export type AptInstallName =
  'curl' | 'iputils-ping' | 'curl after iputils-ping' | 'iputils-ping after curl' | 'both';

/** Lists of names are kept as one text with spaces between them. */
export interface AptInstall {
  suggested: string;
  recommended: string;
  downloadSize: string;
  diskSpace: string;
  fetched: string;
  /** "Reading database ... 4381 files". */
  knownFiles: number;
  /** In the order apt fetches and unpacks them. */
  packages: string;
  /** In the order dpkg sets them up. */
  setUp: string;
  triggers: string;
}

/** debconf, which asks questions for packages, looks for a way to ask and says what fails. */
export interface DebconfLines {
  /** Without apt-utils, debconf only says that it waits. */
  runsBeforeUnpacking: boolean;
  /** Why the "Readline" way fails: without a terminal, and with one, where it may work. */
  readlineProblem: string;
  readlineProblemInTerminal: string | null;
  /** Older versions do not notice that the "Teletype" way has no terminal either. */
  teletypeNeedsTerminal: boolean;
}

export const DEBCONF_MARK = '<debconf>';
