import { NODE_24_ALPINE } from '../catalogue/node-24-alpine';
import type { ImageData } from './engine-data';

/** The commands are copied from docs/real-output/27-language-images.md. */
export const IMAGE_DATA: ImageData = {
  image: NODE_24_ALPINE,
  commands: {
    base: 'busybox',
    others:
      'apk bbconfig corepack cttyhack docker-entrypoint.sh getent iconv ldconfig ldd lsblk lzopcat node nodejs npm npx pinentry rfkill scanelf sha384sum unlzop uuidgen vmstat yarn yarnpkg',
  },
};
