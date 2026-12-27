import type { CatalogueImage } from './catalogue-image';

/*
 * The "ubuntu" images, copied from docs/real-output/07-images.md: the pull, the
 * history, "docker image inspect", "docker images" and the manifest from the registry.
 * catalogue.test.ts checks these values against the recordings.
 */

export const UBUNTU_LATEST: CatalogueImage = {
  repository: 'ubuntu',
  tag: 'latest',
  image: {
    id: 'sha256:a8417def3fc37c2d8cf513fe69ef871d415a45a27847779fae461c5047710edd',
    tags: [],
    layers: [
      {
        digest: 'sha256:07873f573b71b12308b6c7fe38318dd9970613a2c6bc77b3bfe5cb60a7bee04f',
        createdBy:
          'umoci raw add-layer --image /home/buildd/rockcraft-ubuntu-49a17f033f402ec29c094cfd7caf5354/images/ubuntu:rockcraft-base /home/buildd/rockcraft-ubuntu-49a17f033f402ec29c094cfd7caf5354/images/.temp_layer.8938.tar --tag 26.04',
        sizeBytes: 117_000_000,
        downloadSizeBytes: 42_167_406,
        isMetadataOnly: false,
        createdAtMs: Date.UTC(2026, 10, 23, 15, 48, 40, 0),
        comment: '',
      },
      {
        digest: '',
        createdBy:
          'umoci config --image /home/buildd/rockcraft-ubuntu-49a17f033f402ec29c094cfd7caf5354/images/ubuntu:26.04 --clear=config.entrypoint --clear=config.cmd',
        sizeBytes: 0,
        downloadSizeBytes: 0,
        isMetadataOnly: true,
        createdAtMs: Date.UTC(2026, 10, 23, 15, 48, 40, 0),
        comment: 'Set entrypoint',
      },
      {
        digest: '',
        createdBy:
          'umoci config --image /home/buildd/rockcraft-ubuntu-49a17f033f402ec29c094cfd7caf5354/images/ubuntu:26.04 --clear=config.cmd --config.cmd /bin/bash',
        sizeBytes: 0,
        downloadSizeBytes: 0,
        isMetadataOnly: true,
        createdAtMs: Date.UTC(2026, 10, 23, 15, 48, 40, 0),
        comment: 'Set default commands',
      },
      {
        digest: '',
        createdBy:
          'umoci config --image /home/buildd/rockcraft-ubuntu-49a17f033f402ec29c094cfd7caf5354/images/ubuntu:26.04 --config.env PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin',
        sizeBytes: 0,
        downloadSizeBytes: 0,
        isMetadataOnly: true,
        createdAtMs: Date.UTC(2026, 10, 23, 15, 48, 40, 0),
        comment: 'Set default PATH for bare-based rock',
      },
      {
        digest: '',
        createdBy:
          "umoci config --image /home/buildd/rockcraft-ubuntu-49a17f033f402ec29c094cfd7caf5354/images/ubuntu:26.04 --clear=config.labels --config.label org.opencontainers.image.version=26.04 --config.label org.opencontainers.image.title=ubuntu --config.label org.opencontainers.image.created=2026-11-23T15:48:40.751463+00:00 --config.label org.opencontainers.image.description=The Ubuntu container image maintained by Canonical\n\nUbuntu is a Debian-based Linux operating system that runs from the desktop to the cloud, to all your internet connected things.\nIt is the world's most popular operating system across public clouds and OpenStack clouds.\nIt is the number one platform for containers; from Docker to Kubernetes to LXD, Ubuntu can run your containers at scale.\nFast, secure and simple, Ubuntu powers millions of PCs worldwide.\n",
        sizeBytes: 0,
        downloadSizeBytes: 0,
        isMetadataOnly: true,
        createdAtMs: Date.UTC(2026, 10, 23, 15, 48, 40, 0),
        comment: 'Set labels',
      },
      {
        digest: '',
        createdBy:
          "umoci config --image /home/buildd/rockcraft-ubuntu-49a17f033f402ec29c094cfd7caf5354/images/ubuntu:26.04 --clear=manifest.annotations --manifest.annotation org.opencontainers.image.version=26.04 --manifest.annotation org.opencontainers.image.title=ubuntu --manifest.annotation org.opencontainers.image.created=2026-11-23T15:48:40.751463+00:00 --manifest.annotation org.opencontainers.image.description=The Ubuntu container image maintained by Canonical\n\nUbuntu is a Debian-based Linux operating system that runs from the desktop to the cloud, to all your internet connected things.\nIt is the world's most popular operating system across public clouds and OpenStack clouds.\nIt is the number one platform for containers; from Docker to Kubernetes to LXD, Ubuntu can run your containers at scale.\nFast, secure and simple, Ubuntu powers millions of PCs worldwide.\n",
        sizeBytes: 0,
        downloadSizeBytes: 0,
        isMetadataOnly: true,
        createdAtMs: Date.UTC(2026, 10, 23, 15, 48, 40, 0),
        comment: 'Set annotations',
      },
      {
        digest: 'sha256:061e132f606220c8d42ae98242ab863bbc69f6f6c8c843fe203da74664d22264',
        createdBy:
          'umoci raw add-layer --image /home/buildd/rockcraft-ubuntu-49a17f033f402ec29c094cfd7caf5354/images/ubuntu:26.04 /home/buildd/rockcraft-ubuntu-49a17f033f402ec29c094cfd7caf5354/images/.temp_layer.control_data.8938.tar',
        sizeBytes: 12_300,
        downloadSizeBytes: 407,
        isMetadataOnly: false,
        createdAtMs: Date.UTC(2026, 10, 23, 15, 48, 40, 0),
        comment: 'Add rock control metadata',
      },
    ],
    contentSizeBytes: 45_900_000,
    diskUsageBytes: 163_000_000,
    createdAtMs: Date.UTC(1970, 0, 1, 0, 0, 0, 0),
    config: {
      env: {
        PATH: '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin',
      },
      entrypoint: [],
      cmd: ['/bin/bash'],
      workingDir: '',
      user: '',
      exposedPorts: [],
      volumePaths: [],
      labels: {
        'org.opencontainers.image.created': '2026-11-23T15:48:40.751463+00:00',
        'org.opencontainers.image.description':
          "The Ubuntu container image maintained by Canonical\n\nUbuntu is a Debian-based Linux operating system that runs from the desktop to the cloud, to all your internet connected things.\nIt is the world's most popular operating system across public clouds and OpenStack clouds.\nIt is the number one platform for containers; from Docker to Kubernetes to LXD, Ubuntu can run your containers at scale.\nFast, secure and simple, Ubuntu powers millions of PCs worldwide.\n",
        'org.opencontainers.image.title': 'ubuntu',
        'org.opencontainers.image.version': '26.04',
      },
      healthcheck: null,
    },
    behaviourId: 'interactive-shell',
  },
  pullBlobs: [
    {
      shortId: '061e132f6062',
      isLayer: true,
    },
    {
      shortId: '07873f573b71',
      isLayer: true,
    },
    {
      shortId: '9598104fee80',
      isLayer: false,
    },
  ],
  inspect: {
    createdText: '1970-01-01T00:00:00Z',
    comment: 'Add rock control metadata',
    sizeBytes: 158_975_115,
    rootFsLayers: [
      'sha256:3c7800c452bd4c947dec045a278222202f8c9ab67626452146456aa02ca85676',
      'sha256:2faec1a7ba5675d02a8054de36490762767e2835908df06b02bb211480fea98c',
    ],
    descriptorSizeBytes: 6694,
  },
  platforms: [
    {
      platform: 'linux/amd64',
      shortId: '59ece4bf6b7e',
      diskUsageBytes: 159_000_000,
      contentSizeBytes: 42_200_000,
    },
    {
      platform: 'linux/arm/v7',
      shortId: '6d35431a23b1',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/arm64/v8',
      shortId: '342e1ed93443',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/ppc64le',
      shortId: 'b597c64c6ee7',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/riscv64',
      shortId: '3372fd8d4a82',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/s390x',
      shortId: '97e6034e5fad',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
  ],
  files: {},
  completeDirectories: [],
  linkCounts: {},
};

export const UBUNTU_24_04: CatalogueImage = {
  repository: 'ubuntu',
  tag: '24.04',
  image: {
    id: 'sha256:541f4bc68ba6724c7bbf055e3f8e9fd1be134f690a5521a22e7904249ed82f09',
    tags: [],
    layers: [
      {
        digest: '',
        createdBy: '/bin/sh -c #(nop)  ARG RELEASE',
        sizeBytes: 0,
        downloadSizeBytes: 0,
        isMetadataOnly: true,
        createdAtMs: Date.UTC(2026, 11, 14, 21, 28, 33, 0),
        comment: '',
      },
      {
        digest: '',
        createdBy: '/bin/sh -c #(nop)  ARG LAUNCHPAD_BUILD_ARCH',
        sizeBytes: 0,
        downloadSizeBytes: 0,
        isMetadataOnly: true,
        createdAtMs: Date.UTC(2026, 11, 14, 21, 28, 33, 0),
        comment: '',
      },
      {
        digest: '',
        createdBy: '/bin/sh -c #(nop)  LABEL org.opencontainers.image.version=24.04',
        sizeBytes: 0,
        downloadSizeBytes: 0,
        isMetadataOnly: true,
        createdAtMs: Date.UTC(2026, 11, 14, 21, 28, 33, 0),
        comment: '',
      },
      {
        digest: 'sha256:973cd1c1109b3f09e66de7df94ff94586a69c1363c6fa3ceee2dc99f975cdd55',
        createdBy:
          '/bin/sh -c #(nop) ADD file:386e8095830c34a79fdb0d6c794ef42edc41f22d265be423b66bf5f7812db703 in / ',
        sizeBytes: 87_700_000,
        downloadSizeBytes: 29_795_825,
        isMetadataOnly: false,
        createdAtMs: Date.UTC(2026, 11, 14, 21, 28, 36, 0),
        comment: '',
      },
      {
        digest: '',
        createdBy: '/bin/sh -c #(nop)  CMD ["/bin/bash"]',
        sizeBytes: 0,
        downloadSizeBytes: 0,
        isMetadataOnly: true,
        createdAtMs: Date.UTC(2026, 11, 14, 21, 28, 37, 0),
        comment: '',
      },
    ],
    contentSizeBytes: 31_700_000,
    diskUsageBytes: 119_000_000,
    createdAtMs: Date.UTC(2026, 11, 14, 21, 28, 37, 364),
    config: {
      env: {
        PATH: '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin',
      },
      entrypoint: [],
      cmd: ['/bin/bash'],
      workingDir: '',
      user: '',
      exposedPorts: [],
      volumePaths: [],
      labels: {
        'org.opencontainers.image.version': '24.04',
      },
      healthcheck: null,
    },
    behaviourId: 'interactive-shell',
  },
  pullBlobs: [
    {
      shortId: '973cd1c1109b',
      isLayer: true,
    },
    {
      shortId: '88657e69aee8',
      isLayer: false,
    },
  ],
  inspect: {
    createdText: '2026-12-14T21:28:37.364119692Z',
    comment: '',
    sizeBytes: 117_452_701,
    rootFsLayers: ['sha256:855889d32447ce372fa8c98ee62f260af318983a1580b4470812cfb1e5a75124'],
    descriptorSizeBytes: 6688,
  },
  platforms: [
    {
      platform: 'linux/amd64',
      shortId: '2cdbdced2e49',
      diskUsageBytes: 117_000_000,
      contentSizeBytes: 29_800_000,
    },
    {
      platform: 'linux/arm/v7',
      shortId: '724e16a29897',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/arm64/v8',
      shortId: '90aa95dc2dc1',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/ppc64le',
      shortId: '52b7a3342008',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/riscv64',
      shortId: 'f8becc51cbaf',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
    {
      platform: 'linux/s390x',
      shortId: 'b32ecb6cd23f',
      diskUsageBytes: 0,
      contentSizeBytes: 0,
    },
  ],
  files: {},
  completeDirectories: [],
  linkCounts: {},
};
