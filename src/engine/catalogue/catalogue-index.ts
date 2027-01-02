import type { ImageDataName } from '../data/engine-data';

/*
 * Which images the simulated Docker Hub has, without their contents. Names and IDs are
 * enough for Tab, for messages and to find out which data a command needs.
 * catalogue.test.ts checks the list against the images.
 */

export interface CatalogueEntry {
  /** Repository on Docker Hub, such as "nginx". */
  repository: string;
  tag: string;
  imageId: string;
  /** The data that has to be loaded for it. Null for an image that is always here. */
  dataName: ImageDataName | null;
}

/** Every image the simulated Docker Hub has. */
export const CATALOGUE_INDEX: readonly CatalogueEntry[] = [
  {
    repository: 'hello-world',
    tag: 'latest',
    imageId: 'sha256:8c1bdbe92e92a6c632bd8ece95b3547a40c7607df1e44fd91f649a030a4abdd1',
    dataName: null,
  },
  {
    repository: 'alpine',
    tag: 'latest',
    imageId: 'sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e',
    dataName: null,
  },
  {
    repository: 'alpine',
    tag: '3.24',
    imageId: 'sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf',
    dataName: null,
  },
  {
    repository: 'ubuntu',
    tag: 'latest',
    imageId: 'sha256:a8417def3fc37c2d8cf513fe69ef871d415a45a27847779fae461c5047710edd',
    dataName: 'ubuntu-latest',
  },
  {
    repository: 'ubuntu',
    tag: '24.04',
    imageId: 'sha256:541f4bc68ba6724c7bbf055e3f8e9fd1be134f690a5521a22e7904249ed82f09',
    dataName: null,
  },
  {
    repository: 'busybox',
    tag: 'latest',
    imageId: 'sha256:850f8d5ddea5167d5818f023fbbf809d9dcffc9d3c844e597e26b27b401ab7d5',
    dataName: null,
  },
  {
    repository: 'nginx',
    tag: 'latest',
    imageId: 'sha256:d7651a0bea498cc758e97b83fd83bfd43971169f4a5ef8009ccda1cec48813e7',
    dataName: 'nginx-latest',
  },
  {
    repository: 'nginx',
    tag: 'alpine',
    imageId: 'sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8',
    dataName: 'nginx-alpine',
  },
  {
    repository: 'redis',
    tag: 'latest',
    imageId: 'sha256:1a83f8503a70bf0197c8a1dbf96a12ade5954714e9170955cc6e9159431b7a71',
    dataName: 'redis-latest',
  },
  {
    repository: 'redis',
    tag: 'alpine',
    imageId: 'sha256:7c001f908c1ff6b7cb87fabf75dce17abea4de0f4a4a1e26d94a43a7c2a4ddb2',
    dataName: 'redis-alpine',
  },
  {
    repository: 'postgres',
    tag: 'latest',
    imageId: 'sha256:a3b48114862b375a73475637947e96ac529f8833eb805f85e9b3c7257e5f03e8',
    dataName: 'postgres-latest',
  },
  {
    repository: 'postgres',
    tag: '17-alpine',
    imageId: 'sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325',
    dataName: 'postgres-17-alpine',
  },
  {
    repository: 'node',
    tag: '24-alpine',
    imageId: 'sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f',
    dataName: 'node-24-alpine',
  },
  {
    repository: 'node',
    tag: '24-slim',
    imageId: 'sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202',
    dataName: 'node-24-slim',
  },
  {
    repository: 'python',
    tag: '3.14-slim',
    imageId: 'sha256:6d1ef73b35eb9aa9e2e268517bc82e2e8ec7a74dbac397b46c70b020331084d0',
    dataName: 'python-3-14-slim',
  },
  {
    repository: 'golang',
    tag: '1.27-alpine',
    imageId: 'sha256:8a75a689dd0c842764e6df05ff6d8a06fd2c2824f3668352f747bef28e6b39fa',
    dataName: 'golang-1-27-alpine',
  },
];

export function findDataName(repository: string, tag: string): ImageDataName | null {
  const entry = CATALOGUE_INDEX.find(
    (candidate) => candidate.repository === repository && candidate.tag === tag,
  );
  return entry?.dataName ?? null;
}

/** True when Docker Hub has the repository at all, whatever the tag. */
export function hasCatalogueRepository(repository: string): boolean {
  return CATALOGUE_INDEX.some((entry) => entry.repository === repository);
}
