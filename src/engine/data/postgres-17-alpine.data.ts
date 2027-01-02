import { POSTGRES_17_ALPINE_LOGS } from '../behaviours/postgres-17-alpine-logs';
import { POSTGRES_17_ALPINE } from '../catalogue/postgres-17-alpine';
import type { ImageData } from './engine-data';

/** The commands are copied from docs/real-output/18-container-shells.md. */
export const IMAGE_DATA: ImageData = {
  image: POSTGRES_17_ALPINE,
  commands: {
    base: 'busybox',
    others:
      'apk bash bbconfig clusterdb createdb createuser cttyhack docker-enforce-initdb.sh docker-ensure-initdb.sh docker-entrypoint.sh dropdb dropuser ecpg getent gosu iconv initdb ldconfig ldd lsblk lzopcat oid2name pg_amcheck pg_archivecleanup pg_basebackup pg_checksums pg_combinebackup pg_config pg_controldata pg_createsubscriber pg_ctl pg_dump pg_dumpall pg_isready pg_receivewal pg_recvlogical pg_resetwal pg_restore pg_rewind pg_test_fsync pg_test_timing pg_upgrade pg_verifybackup pg_waldump pg_walsummary pgbench pinentry postgres psql pzstd reindexdb rfkill scanelf sha384sum unlzop unzstd uuidgen vacuumdb vacuumlo vmstat xsltproc zstd zstdcat zstdgrep zstdless zstdmt',
  },
  postgresLogs: POSTGRES_17_ALPINE_LOGS,
};
