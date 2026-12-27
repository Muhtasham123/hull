import type { CatalogueImage } from './catalogue-image';

/*
 * The "busybox" images, copied from docs/real-output/07-images.md: the pull, the
 * history, "docker image inspect", "docker images" and the manifest from the registry.
 * catalogue.test.ts checks these values against the recordings.
 */

export const BUSYBOX_LATEST: CatalogueImage = {
  repository: 'busybox',
  tag: 'latest',
  image: {
    id: 'sha256:850f8d5ddea5167d5818f023fbbf809d9dcffc9d3c844e597e26b27b401ab7d5',
    tags: [],
    layers: [
      {
        digest: 'sha256:0fbb91084aa0b4193020582db25b9cd84a56fb1cb6eb0cadd5b365d2da7004c4',
        createdBy: 'BusyBox 1.38.0 (glibc), Debian 13',
        sizeBytes: 4_580_000,
        downloadSizeBytes: 2_225_642,
        isMetadataOnly: false,
        createdAtMs: Date.UTC(2026, 4, 13, 2, 21, 49, 0),
        comment: '',
      },
    ],
    contentSizeBytes: 2_230_000,
    diskUsageBytes: 6_800_000,
    createdAtMs: Date.UTC(2026, 4, 13, 2, 21, 49, 0),
    config: {
      env: {
        PATH: '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin',
      },
      entrypoint: [],
      cmd: ['sh'],
      workingDir: '',
      user: '',
      exposedPorts: [],
      volumePaths: [],
      labels: {},
      healthcheck: null,
    },
    behaviourId: 'interactive-shell',
  },
  pullBlobs: [
    {
      shortId: '0fbb91084aa0',
      isLayer: true,
    },
    {
      shortId: '4b6f5f3bbe4c',
      isLayer: false,
    },
  ],
  inspect: {
    createdText: '2026-05-13T02:21:49Z',
    comment: '',
    sizeBytes: 6_801_943,
    rootFsLayers: ['sha256:4dd7911f7abf83cb83ef7d469bbd84ef71234e070bd8c93421282c3f82c098c2'],
    descriptorSizeBytes: 9535,
  },
  platforms: [
    {
      platform: 'linux/amd64',
      shortId: '60b3536cdae2',
      diskUsageBytes: 6_800_000,
      contentSizeBytes: 2_230_000,
    },
    {
      platform: 'linux/arm/v5',
      shortId: 'f889ba6ea1ba',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/arm/v6',
      shortId: '7967f0a7d66c',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/arm/v7',
      shortId: '1fdd0d9dccc1',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/arm64/v8',
      shortId: '5516c7597abc',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/386',
      shortId: '99b2ea28f690',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/ppc64le',
      shortId: '3b458a983d22',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/riscv64',
      shortId: 'a0faffa3bd8a',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/s390x',
      shortId: '5255dab55671',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
  ],
  files: {},
  completeDirectories: [],
  linkCounts: {},
};
