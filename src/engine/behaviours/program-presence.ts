import { findBaseImage } from '../catalogue/catalogue';
import { commandsOfImage } from '../catalogue/image-commands';
import { hasInstalled } from '../catalogue/packages/packages';
import type { Container, SimulatedPackage } from '../types/machine';

/*
 * Which programs each catalogue image has. Copied from the "command -v" loop in
 * docs/real-output/13-inside-containers.md and 27-language-images.md, which asked every image for these programs.
 * A program missing there fails as "not found", which is a lesson in itself.
 */

const CHECKED_PROGRAMS = new Set([
  'ps',
  'top',
  'ping',
  'wget',
  'curl',
  'nslookup',
  'ip',
  'apk',
  'apt-get',
  'psql',
  'redis-cli',
  'node',
  'python',
  'python3',
  'bash',
]);

/** The checked programs each image lacks, by repository, with "-alpine" for Alpine tags. */
const MISSING_PROGRAMS: Readonly<Record<string, readonly string[]>> = {
  alpine: ['curl', 'apt-get', 'psql', 'redis-cli', 'node', 'python', 'python3', 'bash'],
  busybox: ['curl', 'apk', 'apt-get', 'psql', 'redis-cli', 'node', 'python', 'python3', 'bash'],
  'golang-alpine': ['curl', 'apt-get', 'psql', 'redis-cli', 'node', 'python', 'python3', 'bash'],
  'nginx-alpine': ['apt-get', 'psql', 'redis-cli', 'node', 'python', 'python3', 'bash'],
  nginx: [
    'ps',
    'top',
    'ping',
    'wget',
    'nslookup',
    'ip',
    'apk',
    'psql',
    'redis-cli',
    'node',
    'python',
    'python3',
  ],
  'node-alpine': ['curl', 'apt-get', 'psql', 'redis-cli', 'python', 'python3', 'bash'],
  node: [
    'ps',
    'top',
    'ping',
    'wget',
    'curl',
    'nslookup',
    'ip',
    'apk',
    'psql',
    'redis-cli',
    'python',
    'python3',
  ],
  python: [
    'ps',
    'top',
    'ping',
    'wget',
    'curl',
    'nslookup',
    'ip',
    'apk',
    'psql',
    'redis-cli',
    'node',
  ],
  postgres: [
    'ping',
    'wget',
    'curl',
    'nslookup',
    'ip',
    'apk',
    'redis-cli',
    'node',
    'python',
    'python3',
  ],
  'postgres-alpine': ['curl', 'apt-get', 'redis-cli', 'node', 'python', 'python3'],
  'redis-alpine': ['curl', 'apt-get', 'psql', 'node', 'python', 'python3', 'bash'],
  redis: [
    'ps',
    'top',
    'ping',
    'wget',
    'curl',
    'nslookup',
    'ip',
    'apk',
    'psql',
    'node',
    'python',
    'python3',
  ],
  ubuntu: [
    'ping',
    'wget',
    'curl',
    'nslookup',
    'ip',
    'apk',
    'psql',
    'redis-cli',
    'node',
    'python',
    'python3',
  ],
};

/** The programs an installed package adds. */
const PROGRAMS_OF_PACKAGES: Readonly<Record<string, SimulatedPackage>> = {
  curl: 'curl',
  ping: 'iputils-ping',
};

/** True for a command the image really has, whether or not the simulator runs it. */
export function isInImage(container: Container, program: string): boolean {
  const entry = findBaseImage(container);
  const commands = entry === null ? null : commandsOfImage(entry.repository, entry.tag);
  return commands?.has(program) === true;
}

/** True or false for a program the recordings checked; null for any other program or image. */
export function containerLacks(container: Container, program: string): boolean | null {
  if (!CHECKED_PROGRAMS.has(program)) {
    return null;
  }
  const addedBy = PROGRAMS_OF_PACKAGES[program];
  if (addedBy !== undefined && hasInstalled(container, addedBy)) {
    return false;
  }
  const entry = findBaseImage(container);
  if (entry === null) {
    return null;
  }
  // Every tag of alpine and ubuntu in the catalogue has the same programs.
  const isAlpineTag = entry.tag.includes('alpine') && entry.repository !== 'alpine';
  const missing = MISSING_PROGRAMS[isAlpineTag ? `${entry.repository}-alpine` : entry.repository];
  return missing === undefined ? null : missing.includes(program);
}
