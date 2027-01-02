import { PYTHON_3_14_SLIM } from '../catalogue/python-3-14-slim';
import type { ImageData } from './engine-data';

/** The commands are copied from docs/real-output/27-language-images.md. */
export const IMAGE_DATA: ImageData = {
  image: PYTHON_3_14_SLIM,
  commands: {
    base: 'gnu',
    others:
      'addgroup adduser blkzone c_rehash chcpu chmem delgroup deluser idle idle3 idle3.14 isosize ldattach lslogins lsmem newgrp openssl perl5.40.1 pip pip3 pip3.14 pivot_root pydoc pydoc3 pydoc3.14 python python-config python3 python3-config python3.14 python3.14-config rename.ul rev sg sqv switch_root update-ca-certificates wdctl',
  },
};
