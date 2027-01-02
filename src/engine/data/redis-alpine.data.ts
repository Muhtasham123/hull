import { REDIS_ALPINE_START } from '../behaviours/redis-alpine-log';
import { REDIS_ALPINE } from '../catalogue/redis-alpine';
import type { ImageData } from './engine-data';

/** The commands are copied from docs/real-output/18-container-shells.md. */
export const IMAGE_DATA: ImageData = {
  image: REDIS_ALPINE,
  commands: {
    base: 'busybox',
    others:
      'apk bbconfig docker-entrypoint.sh getent iconv ldconfig ldd lzopcat redis-benchmark redis-check-aof redis-check-rdb redis-cli redis-sentinel redis-server rfkill scanelf unlzop',
  },
  startLog: REDIS_ALPINE_START,
};
