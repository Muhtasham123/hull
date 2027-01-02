import type { CatalogueImage } from './catalogue-image';

/*
 * The "hello-world" images, copied from docs/real-output/07-images.md: the pull, the
 * history, "docker image inspect", "docker images" and the manifest from the registry.
 * Their files come from docs/real-output/09-image-files.md.
 * catalogue.test.ts checks these values against the recordings.
 */

export const HELLO_WORLD_LATEST: CatalogueImage = {
  repository: 'hello-world',
  tag: 'latest',
  image: {
    id: 'sha256:8c1bdbe92e92a6c632bd8ece95b3547a40c7607df1e44fd91f649a030a4abdd1',
    tags: [],
    layers: [
      {
        digest: 'sha256:4f55086f7dd096d48b0e49be066971a8ed996521c2e190aa21b2435a847198b4',
        createdBy: 'COPY hello / # buildkit',
        sizeBytes: 16_384,
        downloadSizeBytes: 2415,
        isMetadataOnly: false,
        createdAtMs: Date.UTC(2026, 2, 23, 21, 33, 59, 0),
        comment: 'buildkit.dockerfile.v0',
      },
      {
        digest: '',
        createdBy: 'CMD ["/hello"]',
        sizeBytes: 0,
        downloadSizeBytes: 0,
        isMetadataOnly: true,
        createdAtMs: Date.UTC(2026, 2, 23, 21, 33, 59, 0),
        comment: 'buildkit.dockerfile.v0',
      },
    ],
    contentSizeBytes: 9490,
    diskUsageBytes: 25_874,
    createdAtMs: Date.UTC(2026, 2, 23, 21, 33, 59, 562),
    config: {
      env: {
        PATH: '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin',
      },
      entrypoint: [],
      cmd: ['/hello'],
      workingDir: '/',
      user: '',
      exposedPorts: [],
      volumePaths: [],
      labels: {},
      healthcheck: null,
    },
    behaviourId: 'one-shot',
    reusedLayerDigests: [],
    built: null,
  },
  pullBlobs: [
    {
      shortId: '4f55086f7dd0',
      isLayer: true,
    },
    {
      shortId: 'd5e71e642bf5',
      isLayer: false,
    },
  ],
  removedManifestDigests: [
    'sha256:d1a8d0a4eeb63aff09f5f34d4d80505e0ba81905f36158cc3970d8e07179e59e',
    'sha256:8e752a1cddeafc02597e756f4a0ec96e29f63ac4bc4af87682daf3f1de843bb7',
  ],
  inspect: {
    createdText: '2026-03-23T21:33:59.562202219Z',
    comment: 'buildkit.dockerfile.v0',
    sizeBytes: 20_399,
    rootFsLayers: ['sha256:897b3f2a7c1bc2f3d02432f7892fe31c6272c521ad4d70257df624504a3238b4'],
    descriptorSizeBytes: 11_062,
    stopSignal: '',
  },
  platforms: [
    {
      platform: 'linux/amd64',
      shortId: 'd1a8d0a4eeb6',
      diskUsageBytes: 20_400,
      contentSizeBytes: 4010,
    },
    {
      platform: 'linux/arm/v5',
      shortId: 'b7478cec8e46',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/arm/v6',
      shortId: '2e4eda001761',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/arm/v7',
      shortId: 'ecb43d43395e',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/arm64/v8',
      shortId: '5099b89d7666',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/386',
      shortId: '09538a1f51d3',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/ppc64le',
      shortId: '5a67e54fddf8',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/riscv64',
      shortId: '156fcb9ee881',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/s390x',
      shortId: '0d11755bbdbe',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'windows/amd64',
      shortId: '8225ae91a11f',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'windows/amd64',
      shortId: '639df4e16baa',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
  ],
  files: {},
  listedDirectories: [],
  linkCounts: {},
};
