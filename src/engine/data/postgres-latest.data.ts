import { POSTGRES_LATEST_LOGS } from '../behaviours/postgres-latest-logs';
import { POSTGRES_LATEST } from '../catalogue/postgres-latest';
import type { ImageData } from './engine-data';

/** The commands are copied from docs/real-output/18-container-shells.md. */
export const IMAGE_DATA: ImageData = {
  image: POSTGRES_LATEST,
  commands: {
    base: 'gnu',
    others:
      'addgroup adduser blkzone busctl c_rehash chcpu chmem clusterdb corelist cpan cpan5.40-x86_64-linux-gnu createdb createlang createuser delgroup deluser dirmngr dirmngr-client docker-enforce-initdb.sh docker-ensure-initdb.sh docker-entrypoint.sh dropdb droplang dropuser enc2xs encguess free gosu gpg gpg-agent gpg-connect-agent gpgconf gpgsm h2ph h2xs hostnamectl initdb instmodsh isosize journalctl json_pp kernel-install ldattach less lessecho lessfile lesskey lesspipe libnetcfg locale-gen localectl loginctl lslogins lsmem lzcat lzcmp lzdiff lzegrep lzfgrep lzgrep lzless lzma lzmainfo lzmore make-ssl-cert networkctl newgrp oid2name openssl perl5.40-x86_64-linux-gnu perl5.40.1 perlbug perldoc perlivp perlthanks pg_amcheck pg_archivecleanup pg_backupcluster pg_basebackup pg_checksums pg_combinebackup pg_config pg_conftool pg_controldata pg_createcluster pg_createsubscriber pg_ctl pg_ctlcluster pg_dropcluster pg_dump pg_dumpall pg_isready pg_lsclusters pg_receivewal pg_receivexlog pg_recvlogical pg_renamecluster pg_resetwal pg_restore pg_restorecluster pg_rewind pg_test_fsync pg_test_timing pg_updatedicts pg_upgrade pg_upgradecluster pg_verifybackup pg_virtualenv pg_waldump pg_walsummary pgbench pgrep piconv pidwait pinentry pinentry-curses pivot_root pkill pl2pm pmap pod2html pod2man pod2text pod2usage podchecker postgres prove ps psql ptar ptardiff ptargrep pwdx pzstd reindexdb rename.ul rev run0 select-editor sensible-browser sensible-editor sensible-pager sensible-terminal sg shasum skill slabtop snice splain sqv streamzip switch_root sysctl systemctl systemd-ac-power systemd-analyze systemd-ask-password systemd-cat systemd-cgls systemd-cgtop systemd-confext systemd-creds systemd-delta systemd-detect-virt systemd-escape systemd-firstboot systemd-id128 systemd-inhibit systemd-machine-id-setup systemd-mount systemd-notify systemd-path systemd-run systemd-socket-activate systemd-stdio-bridge systemd-sysext systemd-sysusers systemd-tmpfiles systemd-tty-ask-password-agent systemd-umount systemd-vpick timedatectl tload top ucf ucfq ucfr unlzma unxz unzstd update-locale uptime vacuumdb vacuumlo validlocale varlinkctl vmstat w watch wdctl xsubpp xz xzcat xzcmp xzdiff xzegrep xzfgrep xzgrep xzless xzmore zipdetails zstd zstdcat zstdgrep zstdless zstdmt',
  },
  postgresLogs: POSTGRES_LATEST_LOGS,
};
