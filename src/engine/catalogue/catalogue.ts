import { ALPINE_3_24, ALPINE_LATEST } from './alpine';
import { BUSYBOX_LATEST } from './busybox';
import type { CatalogueImage } from './catalogue-image';
import { HELLO_WORLD_LATEST } from './hello-world';
import { NGINX_ALPINE, NGINX_LATEST } from './nginx';
import { POSTGRES_17_ALPINE, POSTGRES_LATEST } from './postgres';
import { REDIS_ALPINE, REDIS_LATEST } from './redis';
import { UBUNTU_24_04, UBUNTU_LATEST } from './ubuntu';

/** Every image the simulated Docker Hub has. Pulling anything else fails as on Docker Hub. */
export const CATALOGUE: readonly CatalogueImage[] = [
  HELLO_WORLD_LATEST,
  ALPINE_LATEST,
  ALPINE_3_24,
  UBUNTU_LATEST,
  UBUNTU_24_04,
  BUSYBOX_LATEST,
  NGINX_LATEST,
  NGINX_ALPINE,
  REDIS_LATEST,
  REDIS_ALPINE,
  POSTGRES_LATEST,
  POSTGRES_17_ALPINE,
];

/** Finds "nginx" with the tag "alpine". The repository is the short Docker Hub name. */
export function findCatalogueImage(repository: string, tag: string): CatalogueImage | null {
  const entry = CATALOGUE.find(
    (candidate) => candidate.repository === repository && candidate.tag === tag,
  );
  return entry ?? null;
}

/** True when Docker Hub has the repository at all, whatever the tag. */
export function hasCatalogueRepository(repository: string): boolean {
  return CATALOGUE.some((candidate) => candidate.repository === repository);
}

/** The catalogue entry of a pulled image, found by its ID. */
export function findCatalogueImageById(imageId: string): CatalogueImage | null {
  return CATALOGUE.find((candidate) => candidate.image.id === imageId) ?? null;
}

/** "nginx:alpine", or an empty text for an image the catalogue does not have. */
export function catalogueNameOf(container: { imageId: string }): string {
  const entry = findCatalogueImageById(container.imageId);
  return entry === null ? '' : `${entry.repository}:${entry.tag}`;
}
