import { REDIS_DEBIAN_START } from '../behaviours/redis-latest-log';
import { REDIS_LATEST } from '../catalogue/redis-latest';
import type { ImageData } from './engine-data';

/** The commands are copied from docs/real-output/18-container-shells.md. */
export const IMAGE_DATA: ImageData = {
  image: REDIS_LATEST,
  commands: {
    base: 'gnu',
    others:
      'blkzone chcpu chmem docker-entrypoint.sh isosize ldattach lslogins lsmem newgrp perl5.40.1 pivot_root redis-benchmark redis-check-aof redis-check-rdb redis-cli redis-sentinel redis-server rename.ul rev sg sqv switch_root wdctl',
  },
  startLog: REDIS_DEBIAN_START,
};
