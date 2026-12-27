import type { CatalogueImage } from './catalogue-image';

/*
 * The "alpine" images, copied from docs/real-output/07-images.md: the pull, the
 * history, "docker image inspect", "docker images" and the manifest from the registry.
 * catalogue.test.ts checks these values against the recordings.
 */

export const ALPINE_LATEST: CatalogueImage = {
  repository: 'alpine',
  tag: 'latest',
  image: {
    id: 'sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e',
    tags: [],
    layers: [
      {
        digest: 'sha256:da0a1c98e295b19bf90c5840431e659b00b7b814a34fb0f154b38040131cf2a1',
        createdBy: 'ADD alpine-minirootfs-3.25.1-x86_64.tar.gz / # buildkit',
        sizeBytes: 9_120_000,
        downloadSizeBytes: 3_873_817,
        isMetadataOnly: false,
        createdAtMs: Date.UTC(2026, 11, 16, 1, 13, 48, 0),
        comment: 'buildkit.dockerfile.v0',
      },
      {
        digest: '',
        createdBy: 'CMD ["/bin/sh"]',
        sizeBytes: 0,
        downloadSizeBytes: 0,
        isMetadataOnly: true,
        createdAtMs: Date.UTC(2026, 11, 16, 1, 13, 48, 0),
        comment: 'buildkit.dockerfile.v0',
      },
    ],
    contentSizeBytes: 3_970_000,
    diskUsageBytes: 13_100_000,
    createdAtMs: Date.UTC(2026, 11, 16, 1, 13, 48, 182),
    config: {
      env: {
        PATH: '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin',
      },
      entrypoint: [],
      cmd: ['/bin/sh'],
      workingDir: '/',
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
      shortId: 'da0a1c98e295',
      isLayer: true,
    },
    {
      shortId: '3110d30f97bb',
      isLayer: false,
    },
    {
      shortId: '19992df94a42',
      isLayer: false,
    },
  ],
  inspect: {
    createdText: '2026-12-16T01:13:48.182679512Z',
    comment: 'buildkit.dockerfile.v0',
    sizeBytes: 12_997_242,
    rootFsLayers: ['sha256:192ef72f2d77ba1ab2ecf129e48326122398b53a3b67f8b5301e97c807a02eb3'],
    descriptorSizeBytes: 9218,
  },
  platforms: [
    {
      platform: 'linux/amd64',
      shortId: '4982316723c1',
      diskUsageBytes: 13_000_000,
      contentSizeBytes: 3_880_000,
    },
    {
      platform: 'linux/arm/v6',
      shortId: '8b9a409b7df5',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/arm/v7',
      shortId: 'b436c30db943',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/arm64/v8',
      shortId: 'b5ac4df5e996',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/386',
      shortId: '1a661359594e',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/ppc64le',
      shortId: 'e94d26d050d2',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/riscv64',
      shortId: '72343fead60c',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/s390x',
      shortId: 'b862f8f4429f',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
  ],
  files: {},
  completeDirectories: [],
  linkCounts: {},
};

export const ALPINE_3_24: CatalogueImage = {
  repository: 'alpine',
  tag: '3.24',
  image: {
    id: 'sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf',
    tags: [],
    layers: [
      {
        digest: 'sha256:881fc932939efef04ca120ad44bbd2c0917851eb247aa4995428afb1e80ede17',
        createdBy: 'ADD alpine-minirootfs-3.24.4-x86_64.tar.gz / # buildkit',
        sizeBytes: 9_090_000,
        downloadSizeBytes: 3_853_673,
        isMetadataOnly: false,
        createdAtMs: Date.UTC(2026, 10, 5, 18, 0, 28, 0),
        comment: 'buildkit.dockerfile.v0',
      },
      {
        digest: '',
        createdBy: 'CMD ["/bin/sh"]',
        sizeBytes: 0,
        downloadSizeBytes: 0,
        isMetadataOnly: true,
        createdAtMs: Date.UTC(2026, 10, 5, 18, 0, 28, 0),
        comment: 'buildkit.dockerfile.v0',
      },
    ],
    contentSizeBytes: 3_940_000,
    diskUsageBytes: 13_000_000,
    createdAtMs: Date.UTC(2026, 10, 5, 18, 0, 28, 583),
    config: {
      env: {
        PATH: '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin',
      },
      entrypoint: [],
      cmd: ['/bin/sh'],
      workingDir: '/',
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
      shortId: '881fc932939e',
      isLayer: true,
    },
    {
      shortId: '86ff264fe568',
      isLayer: false,
    },
    {
      shortId: 'c35a7d82b8fa',
      isLayer: false,
    },
  ],
  inspect: {
    createdText: '2026-11-05T18:00:28.583714131Z',
    comment: 'buildkit.dockerfile.v0',
    sizeBytes: 12_944_330,
    rootFsLayers: ['sha256:75f1d9657d880da5f75298e8f40e9928bb6e260c50d26f97af196845307e3064'],
    descriptorSizeBytes: 9218,
  },
  platforms: [
    {
      platform: 'linux/amd64',
      shortId: '0f49f331d921',
      diskUsageBytes: 12_900_000,
      contentSizeBytes: 3_860_000,
    },
    {
      platform: 'linux/arm/v6',
      shortId: '24744e247e00',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/arm/v7',
      shortId: 'd8d3f7634d0a',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/arm64/v8',
      shortId: '1829893486be',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/386',
      shortId: '55d68c85222d',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/ppc64le',
      shortId: '7ed963991a76',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/riscv64',
      shortId: '73e451a4baad',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/s390x',
      shortId: '5731f4bc195f',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
  ],
  files: {},
  completeDirectories: [],
  linkCounts: {},
};
