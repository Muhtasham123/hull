import { NODE_24_SLIM } from '../catalogue/node-24-slim';
import type { ImageData } from './engine-data';

/** The commands are copied from docs/real-output/27-language-images.md. */
export const IMAGE_DATA: ImageData = {
  image: NODE_24_SLIM,
  commands: {
    base: 'gnu',
    others:
      'addgroup addpart adduser apt-key badblocks blkzone chattr chcpu chmem corepack cpgr cppw ctrlaltdel debugfs delgroup delpart deluser docker-entrypoint.sh dpkg-fsys-usrunmess dumpe2fs e2freefrag e2fsck e2image e2label e2mmpstatus e2scrub e2scrub_all e2undo e4crypt e4defrag faillog filefrag fincore fsck.cramfs fsck.ext2 fsck.ext3 fsck.ext4 fsck.minix gpgv groupmems hwclock isosize last lastb lastlog ldattach logsave lsattr lsfd lsirq lslogins lsmem md5sum.textutils mesg mke2fs mkfs.bfs mkfs.cramfs mkfs.ext2 mkfs.ext3 mkfs.ext4 mkfs.minix mklost+found newgrp node nodejs npm npx perl5.36.0 pivot_root rename.ul resize2fs resizepart rev sg switch_root tune2fs utmpdump wdctl yarn yarnpkg',
  },
};
