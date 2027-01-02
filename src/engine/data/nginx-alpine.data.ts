import { NGINX_ALPINE_START } from '../behaviours/nginx-alpine-log';
import { NGINX_ALPINE } from '../catalogue/nginx-alpine';
import type { ImageData } from './engine-data';

/** The commands are copied from docs/real-output/18-container-shells.md. */
export const IMAGE_DATA: ImageData = {
  image: NGINX_ALPINE,
  commands: {
    base: 'busybox',
    others:
      'apk bbconfig c_rehash curl cxpm envsubst fc-cache fc-cat fc-conflist fc-list fc-match fc-pattern fc-query fc-scan fc-validate geoiplookup geoiplookup6 getent iconv ldconfig ldd lzopcat nginx nginx-debug njs rfkill scanelf sxpm unlzop update-ca-certificates wcurl xsltproc yuvconvert',
  },
  startLog: NGINX_ALPINE_START,
};
