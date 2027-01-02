/*
 * Real images on Docker Hub that the simulator does not have. Without this list, a student
 * who types "docker pull postgres:16" would read that the tag does not exist, which is not
 * true. It is short on purpose. Every name and version was looked up on Docker Hub in
 * January 2027.
 */

/** Real versions and named tags of images that the simulator has with other tags. */
interface KnownTags {
  /** "16" also stands for "16.4" and, with a variant, for "16-alpine". */
  versions: readonly string[];
  /** Tags that are not a version, and versions that stand for themselves only. */
  names: readonly string[];
}

const VARIANTS = 'alpine|slim|bookworm|trixie|bookworm-slim|trixie-slim|slim-bookworm|slim-trixie';
const VARIANT_END = new RegExp(`-(?:${VARIANTS}|alpine-slim|perl|musl|glibc|uclibc)$`);

const KNOWN_TAGS: Readonly<Record<string, KnownTags>> = {
  alpine: {
    versions: ['3.18', '3.19', '3.20', '3.21', '3.22', '3.23', '3.24', '3.25'],
    names: ['3', 'edge'],
  },
  ubuntu: {
    versions: [],
    names: ['20.04', '22.04', '24.04', '25.10', '26.04', 'focal', 'jammy', 'noble', 'rolling'],
  },
  busybox: { versions: ['1.35', '1.36', '1.37'], names: ['1', 'musl', 'glibc', 'stable'] },
  nginx: {
    versions: ['1.25', '1.26', '1.27', '1.28', '1.29', '1.30', '1.31'],
    names: ['1', 'stable', 'mainline', 'stable-alpine', 'alpine-slim', 'perl', 'trixie'],
  },
  redis: { versions: ['6', '7', '8'], names: ['bookworm', 'trixie'] },
  node: {
    versions: ['18', '20', '22', '23', '24', '25', '26'],
    names: [
      'latest',
      'lts',
      'current',
      'slim',
      'alpine',
      'bookworm',
      'trixie',
      'lts-alpine',
      'lts-slim',
    ],
  },
  python: {
    versions: ['3.9', '3.10', '3.11', '3.12', '3.13', '3.14', '3.15'],
    names: ['latest', '3', '3-slim', '3-alpine', 'slim', 'alpine', 'bookworm', 'trixie'],
  },
  golang: {
    versions: ['1.22', '1.23', '1.24', '1.25', '1.26', '1.27'],
    names: ['latest', '1', '1-alpine', 'alpine', 'bookworm', 'trixie'],
  },
  postgres: {
    versions: ['13', '14', '15', '16', '17', '18'],
    names: ['alpine', 'bookworm', 'trixie'],
  },
};

/** Images that the simulator does not have with any tag. */
const OTHER_REPOSITORIES: readonly string[] = [
  'adminer',
  'amazonlinux',
  'caddy',
  'debian',
  'docker',
  'eclipse-temurin',
  'fedora',
  'ghost',
  'gradle',
  'haproxy',
  'httpd',
  'mariadb',
  'maven',
  'memcached',
  'mongo',
  'mysql',
  'nextcloud',
  'php',
  'rabbitmq',
  'registry',
  'ruby',
  'rust',
  'tomcat',
  'traefik',
  'wordpress',
];

/** True for a real image that Docker would download, so an error must not deny that it exists. */
export function isWellKnownImage(repository: string, tag: string): boolean {
  const known = KNOWN_TAGS[repository];
  if (known === undefined) {
    return OTHER_REPOSITORIES.includes(repository);
  }
  if (known.names.includes(tag)) {
    return true;
  }
  const version = tag.replace(VARIANT_END, '');
  return known.versions.some(
    (candidate) => version === candidate || version.startsWith(`${candidate}.`),
  );
}
