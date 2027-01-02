import { needEngineData } from '../data/engine-data';
import { ALPINE_3_24, ALPINE_LATEST } from './alpine';
import { BUSYBOX_LATEST } from './busybox';
import { CATALOGUE_INDEX } from './catalogue-index';
import type { CatalogueEntry } from './catalogue-index';
import type { Container, Image } from '../types/machine';
import type { CatalogueImage } from './catalogue-image';
import { HELLO_WORLD_LATEST } from './hello-world';
import { UBUNTU_24_04 } from './ubuntu-24-04';

/** The small images that almost every lesson uses, and the files of the host itself. */
const IMAGES_ALWAYS_HERE: readonly CatalogueImage[] = [
  HELLO_WORLD_LATEST,
  ALPINE_LATEST,
  ALPINE_3_24,
  UBUNTU_24_04,
  BUSYBOX_LATEST,
];

/** Finds "nginx" with the tag "alpine". The repository is the short Docker Hub name. */
export function findCatalogueImage(repository: string, tag: string): CatalogueImage | null {
  const entry = CATALOGUE_INDEX.find(
    (candidate) => candidate.repository === repository && candidate.tag === tag,
  );
  return entry === undefined ? null : readImage(entry);
}

/** The catalogue entry of a pulled image, found by its ID. */
export function findCatalogueImageById(imageId: string): CatalogueImage | null {
  const entry = CATALOGUE_INDEX.find((candidate) => candidate.imageId === imageId);
  return entry === undefined ? null : readImage(entry);
}

/** Anything that got its files from an image: an image itself, or a container. */
export type FromImage =
  Pick<Image, 'id' | 'built'> | Pick<Container, 'imageId' | 'built'>;

/** The ID of the catalogue image below everything that a build added. */
export function baseImageIdOf(owner: FromImage): string {
  const ownId = 'imageId' in owner ? owner.imageId : owner.id;
  return owner.built?.baseImageId ?? ownId;
}

/** The catalogue image that an image was built from, or that a container runs in the end. */
export function findBaseImage(owner: FromImage): CatalogueImage | null {
  return findCatalogueImageById(baseImageIdOf(owner));
}

/** "nginx:alpine", or an empty text when no image of the catalogue is below. */
export function catalogueNameOf(owner: FromImage): string {
  const baseImageId = baseImageIdOf(owner);
  const entry = CATALOGUE_INDEX.find((candidate) => candidate.imageId === baseImageId);
  return entry === undefined ? '' : `${entry.repository}:${entry.tag}`;
}

function readImage({ repository, imageId, dataName }: CatalogueEntry): CatalogueImage {
  if (dataName !== null) {
    return needEngineData(dataName).image;
  }
  const found = IMAGES_ALWAYS_HERE.find(({ image }) => image.id === imageId);
  if (found === undefined) {
    throw new Error(`The catalogue has no data for ${repository} (${imageId}).`);
  }
  return found;
}
