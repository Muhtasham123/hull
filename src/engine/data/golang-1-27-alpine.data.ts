import { GOLANG_1_27_ALPINE } from '../catalogue/golang-1-27-alpine';
import type { ImageData } from './engine-data';

/** The commands are copied from docs/real-output/27-language-images.md. */
export const IMAGE_DATA: ImageData = {
  image: GOLANG_1_27_ALPINE,
  commands: {
    base: 'busybox',
    others:
      'apk bbconfig c_rehash cttyhack getent go gofmt iconv ldconfig ldd lsblk lzopcat rfkill scanelf sha384sum unlzop update-ca-certificates uuidgen vmstat',
  },
};
