import { findRecordedBlock, readRecordedBlocks } from '../../../tests/real-output';
import { formatDecimalSize, IMAGE_SIZE_DIGITS } from '../format/size';
import { findCatalogueImage, findCatalogueImageById } from './catalogue';
import { CATALOGUE_INDEX, hasCatalogueRepository } from './catalogue-index';

const IMAGES_CAPTURE = '07-images.md';
const LANGUAGES_CAPTURE = '27-language-images.md';

/** The name, ID and sizes of each image, from "docker images" and "docker images --tree". */
function readImagesTable(): Map<string, string[]> {
  const treeRows = readRecordedBlocks(LANGUAGES_CAPTURE)
    .filter(({ command }) => command.startsWith('docker images --tree '))
    .map(({ lines }) => lines[2] ?? '');
  const rows = [...findRecordedBlock(IMAGES_CAPTURE, 'docker images').lines.slice(2), ...treeRows];
  return new Map(rows.map((row) => row.split(/\s+/)).map(([name = '', ...rest]) => [name, rest]));
}

function describe12(imageId: string): string {
  return imageId.slice('sha256:'.length, 'sha256:'.length + 12);
}

const CATALOGUE = CATALOGUE_INDEX.map(({ repository, tag }) => {
  const entry = findCatalogueImage(repository, tag);
  if (entry === null) {
    throw new Error(`The catalogue has no ${repository}:${tag}.`);
  }
  return entry;
});

describe('the catalogue', () => {
  it('has each image of the index under its own name and ID', () => {
    const names = CATALOGUE.map(({ repository, tag, image }) => [repository, tag, image.id]);
    expect(names).toEqual(
      CATALOGUE_INDEX.map(({ repository, tag, imageId }) => [repository, tag, imageId]),
    );
  });

  const table = readImagesTable();

  it.each(CATALOGUE.map((entry) => [`${entry.repository}:${entry.tag}`, entry] as const))(
    '%s has the ID and sizes of "docker images"',
    (reference, entry) => {
      const { image } = entry;

      expect([
        describe12(image.id),
        formatDecimalSize(image.diskUsageBytes, IMAGE_SIZE_DIGITS),
        formatDecimalSize(image.contentSizeBytes, IMAGE_SIZE_DIGITS),
      ]).toEqual(table.get(reference));
    },
  );

  it.each(CATALOGUE.map((entry) => [`${entry.repository}:${entry.tag}`, entry] as const))(
    '%s was pulled with the recorded digest and blobs',
    (reference, entry) => {
      const pulls = [
        ...readRecordedBlocks('01-images-containers-volumes-networks.md'),
        ...readRecordedBlocks(IMAGES_CAPTURE),
        ...readRecordedBlocks(LANGUAGES_CAPTURE),
      ].filter((block) =>
        [`docker pull ${reference}`, `docker pull ${entry.repository}`].includes(block.command),
      );
      const digestLines = pulls.flatMap((block) =>
        block.lines.filter((line) => line.startsWith('Digest:')),
      );
      const blobLines = pulls.flatMap((block) =>
        block.lines.filter((line) => /^[0-9a-f]{12}: /.test(line)),
      );

      expect(digestLines).toContain(`Digest: ${entry.image.id}`);
      for (const blob of entry.pullBlobs) {
        expect(blobLines.some((line) => line.startsWith(`${blob.shortId}: `))).toBe(true);
      }
    },
  );

  it('keeps layers oldest first, with a digest for every layer that has files', () => {
    for (const { image } of CATALOGUE) {
      for (const layer of image.layers) {
        expect(layer.digest === '').toBe(layer.isMetadataOnly);
      }
      const sortedTimes = image.layers.map((layer) => layer.createdAtMs);

      expect(sortedTimes).toEqual([...sortedTimes].sort((first, second) => first - second));
    }
  });

  it('finds images by name, tag and ID', () => {
    const nginx = findCatalogueImage('nginx', 'alpine');

    expect(nginx?.image.id).toBe(
      'sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8',
    );
    expect(findCatalogueImageById(nginx?.image.id ?? '')).toBe(nginx);
    expect(findCatalogueImage('nginx', 'nope')).toBeNull();
    expect(findCatalogueImageById('sha256:nope')).toBeNull();
    expect(hasCatalogueRepository('nginx')).toBe(true);
    expect(hasCatalogueRepository('doesnotexist123')).toBe(false);
  });
});
