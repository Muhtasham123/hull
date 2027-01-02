import { NGINX_DEBIAN_START } from '../behaviours/nginx-latest-log';
import { NGINX_LATEST } from '../catalogue/nginx-latest';
import type { ImageData } from './engine-data';

/** The commands are copied from docs/real-output/18-container-shells.md. */
export const IMAGE_DATA: ImageData = {
  image: NGINX_LATEST,
  commands: {
    base: 'gnu',
    others:
      'blkzone c_rehash chcpu chmem curl envsubst gettext gettext.sh isosize ldattach lslogins lsmem newgrp ngettext nginx nginx-debug njs openssl perl5.40.1 pivot_root rename.ul rev sg sqv switch_root update-ca-certificates wcurl wdctl',
  },
  startLog: NGINX_DEBIAN_START,
};
