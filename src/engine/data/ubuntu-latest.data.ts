import { UBUNTU_LATEST } from '../catalogue/ubuntu-latest';
import type { ImageData } from './engine-data';

/** The commands are copied from docs/real-output/18-container-shells.md. */
export const IMAGE_DATA: ImageData = {
  image: UBUNTU_LATEST,
  commands: {
    base: 'gnu',
    others:
      'badblocks chattr coreutils debugfs dumpe2fs e2freefrag e2fsck e2image e2label e2mmpstatus e2scrub e2scrub_all e2undo e4crypt e4defrag filefrag free fsck.ext2 fsck.ext3 fsck.ext4 gnu[ gnuarch gnub2sum gnubase32 gnubase64 gnubasename gnubasenc gnucat gnuchcon gnuchgrp gnuchmod gnuchown gnuchroot gnucksum gnucomm gnucp gnucsplit gnucut gnudate gnudd gnudf gnudir gnudircolors gnudirname gnudu gnuecho gnuenv gnuexpand gnuexpr gnufactor gnufalse gnufmt gnufold gnugroups gnuhead gnuhostid gnuid gnuinstall gnujoin gnulink gnuln gnulogname gnuls gnumd5sum gnumkdir gnumkfifo gnumknod gnumktemp gnumv gnunice gnunl gnunohup gnunproc gnunumfmt gnuod gnupaste gnupathchk gnupinky gnupr gnuprintenv gnuprintf gnuptx gnupwd gnureadlink gnurealpath gnurm gnurmdir gnuruncon gnuseq gnusha1sum gnusha224sum gnusha256sum gnusha384sum gnusha512sum gnushred gnushuf gnusleep gnusort gnusplit gnustat gnustdbuf gnustty gnusum gnusync gnutac gnutail gnutee gnutest gnutimeout gnutouch gnutr gnutrue gnutruncate gnutsort gnutty gnuuname gnuunexpand gnuuniq gnuunlink gnuusers gnuvdir gnuwc gnuwho gnuwhoami gnuyes gpgv hashsum initctl locale-check logsave lsattr man mke2fs mkfs.ext2 mkfs.ext3 mkfs.ext4 mklost+found pam_extrausers_chkpwd pam_extrausers_update pebble perl5.40.1 pgrep pidwait pkill pmap ps pwdx resize2fs select-editor sensible-browser sensible-editor sensible-pager sensible-terminal sha3-224sum sha3-256sum sha3-384sum sha3-512sum sha3sum shake128sum shake256sum skill slabtop snice sysctl tload top tune2fs uptime vmstat w watch',
  },
};
