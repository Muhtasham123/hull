/*
 * Reads image names the way Docker's reference package does. "nginx",
 * "library/nginx" and "docker.io/library/nginx:latest" all name the same image on
 * Docker Hub. The error texts are copied from docs/real-output/07-images.md.
 */

export const DOCKER_HUB = 'docker.io';
const DEFAULT_TAG = 'latest';
const OFFICIAL_PREFIX = 'library/';

/** One part of a repository path, such as "nginx" or "my-user". */
const PATH_COMPONENT = /^[a-z0-9]+(?:(?:[._]|__|-+)[a-z0-9]+)*$/;
const TAG = /^\w[\w.-]{0,127}$/;
const DIGEST = /^[A-Za-z][A-Za-z0-9]*(?:[-_+.][A-Za-z][A-Za-z0-9]*)*:[0-9a-fA-F]{32,}$/;
const REGISTRY = /^(?:localhost|[a-zA-Z0-9](?:[a-zA-Z0-9.-]*[a-zA-Z0-9])?)(?::\d+)?$/;
const FULL_IMAGE_ID = /^[0-9a-f]{64}$/;

/** A whole image ID as Docker prints it, such as "sha256:06b0...". */
export function isWrittenOutImageId(text: string): boolean {
  return text.startsWith('sha256:') && FULL_IMAGE_ID.test(text.slice('sha256:'.length));
}

export interface ImageReference {
  /** Such as "docker.io" or "localhost:5000". */
  registry: string;
  /** The repository on the registry, such as "library/nginx" or "myuser/app". */
  path: string;
  tag: string;
  /** False when the name had no tag, so Docker used "latest" and says so on a pull. */
  hasTag: boolean;
}

export type ReferenceReading =
  | { kind: 'name'; reference: ImageReference }
  /** A valid name pinned to a digest, such as "alpine@sha256:...". Not simulated yet. */
  | { kind: 'digest' }
  /** A 64-character ID where a name belongs. Docker's message for it was not recorded. */
  | { kind: 'full-id' }
  | { kind: 'invalid'; message: string };

const INVALID_FORMAT = 'invalid reference format';

export function readImageReference(text: string): ReferenceReading {
  if (FULL_IMAGE_ID.test(text)) {
    return { kind: 'full-id' };
  }
  const [nameAndTag = '', digest, ...extra] = text.split('@');
  const { registry, remainder } = splitRegistry(nameAndTag);
  const tagStart = remainder.indexOf(':');
  const path = tagStart === -1 ? remainder : remainder.slice(0, tagStart);
  if (path.toLowerCase() !== path) {
    return {
      kind: 'invalid',
      message: `${INVALID_FORMAT}: repository name (${path}) must be lowercase`,
    };
  }
  const tag = tagStart === -1 ? null : remainder.slice(tagStart + 1);
  if (extra.length > 0 || !isValidName({ registry, path, tag, digest })) {
    return { kind: 'invalid', message: INVALID_FORMAT };
  }
  if (digest !== undefined) {
    return { kind: 'digest' };
  }
  return {
    kind: 'name',
    reference: { registry, path, tag: tag ?? DEFAULT_TAG, hasTag: tag !== null },
  };
}

interface NameParts {
  registry: string;
  path: string;
  tag: string | null;
  digest: string | undefined;
}

function isValidName(parts: NameParts): boolean {
  return (
    REGISTRY.test(parts.registry) &&
    parts.path.split('/').every((component) => PATH_COMPONENT.test(component)) &&
    (parts.tag === null || TAG.test(parts.tag)) &&
    (parts.digest === undefined || DIGEST.test(parts.digest))
  );
}

/**
 * The first part is a registry only when it looks like a host name: it has a dot or a
 * colon, or is "localhost", or has capital letters. Otherwise the name is on Docker Hub,
 * where a name with no slash belongs to the official "library".
 */
function splitRegistry(name: string): { registry: string; remainder: string } {
  const slash = name.indexOf('/');
  const first = slash === -1 ? '' : name.slice(0, slash);
  const isRegistry =
    slash !== -1 && (/[.:]/.test(first) || first === 'localhost' || first.toLowerCase() !== first);
  const registry = isRegistry ? first : DOCKER_HUB;
  const rest = isRegistry ? name.slice(slash + 1) : name;
  const isOfficial = registry === DOCKER_HUB && !rest.includes('/');
  return { registry, remainder: isOfficial ? `${OFFICIAL_PREFIX}${rest}` : rest };
}

/** The repository as Docker shows it, such as "nginx" or "myuser/app". */
export function shortRepository(reference: ImageReference): string {
  if (reference.registry !== DOCKER_HUB) {
    return `${reference.registry}/${reference.path}`;
  }
  return reference.path.startsWith(OFFICIAL_PREFIX)
    ? reference.path.slice(OFFICIAL_PREFIX.length)
    : reference.path;
}

/** The name the machine keeps as a tag and Docker prints, such as "nginx:alpine". */
export function shortName(reference: ImageReference): string {
  return `${shortRepository(reference)}:${reference.tag}`;
}

/** The name with everything filled in, such as "docker.io/library/nginx:alpine". */
export function fullName(reference: ImageReference): string {
  return `${reference.registry}/${reference.path}:${reference.tag}`;
}
