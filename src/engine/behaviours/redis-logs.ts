import type { RecordedLog } from './log-times';

/*
 * What redis logs besides its first start, copied by a script from
 * docs/real-output/14-starting-and-stopping.md. behaviours/redis.ts puts them in place.
 */

/** "docker stop", from "docker logs --tail 8 c1". Ctrl+C logs the same with SIGINT. */
export const REDIS_STOP: RecordedLog = {
  recordedAtMs: 1798567482000,
  timeFormat: 'redis',
  lines: [
    '1:signal-handler (1798567482) Received SIGTERM scheduling shutdown...',
    '1:M 29 Dec 2026 18:04:42.017 * User requested shutdown...',
    '1:M 29 Dec 2026 18:04:42.017 * Saving the final RDB snapshot before exiting.',
    '1:M 29 Dec 2026 18:04:42.028 * BGSAVE done, 0 keys saved, 0 keys skipped, 89 bytes written.',
    '1:M 29 Dec 2026 18:04:42.059 * DB saved on disk',
    '1:M 29 Dec 2026 18:04:42.059 # Redis is now ready to exit, bye bye...',
  ],
};

/** A later start loads the file the last clean stop saved. */
export const REDIS_LOADING: RecordedLog = {
  recordedAtMs: 1798567484517,
  timeFormat: 'redis',
  lines: [
    '1:M 29 Dec 2026 18:04:44.517 * Loading RDB produced by version 8.12.2',
    '1:M 29 Dec 2026 18:04:44.529 * RDB age 2 seconds',
    '1:M 29 Dec 2026 18:04:44.529 * RDB memory usage when created 1.42 Mb',
    '1:M 29 Dec 2026 18:04:44.529 * Done loading RDB, keys loaded: 0, keys expired: 0.',
    '1:M 29 Dec 2026 18:04:44.529 * <search> Waiting for 0 queued jobs on 4 workers before resizing the workers threadpool',
    '1:M 29 Dec 2026 18:04:44.529 * <search> Changing workers threadpool size from 4 to 2',
    '1:M 29 Dec 2026 18:04:44.529 * <search> Scheduling config_reduce_threads_job to remove 2 threads ASAP',
    '1:M 29 Dec 2026 18:04:44.529 * <search> LOAD end disk=rebuild-from-keyspace ok=true',
    '1:M 29 Dec 2026 18:04:44.529 * DB loaded from disk: 0.014 seconds',
  ],
};

/** With a terminal, redis draws its logo in place of the line that names its port. */
export const REDIS_LOGO: readonly string[] = [
  '                _._                                                  ',
  "           _.-``__ ''-._                                             ",
  "      _.-``    `.  `_.  ''-._           Redis Open Source            ",
  "  .-`` .-```.  ```\\/    _.,_ ''-._      8.12.2 (00000000/1) 64 bit",
  " (    '      ,       .-`  | `,    )     Running in standalone mode",
  " |`-._`-...-` __...-.``-._|'` _.-'|     Port: 6379",
  " |    `-._   `._    /     _.-'    |     PID: 1",
  "  `-._    `-._  `-./  _.-'    _.-'                                   ",
  " |`-._`-._    `-.__.-'    _.-'_.-'|                                  ",
  " |    `-._`-._        _.-'_.-'    |           https://redis.io       ",
  "  `-._    `-._`-.__.-'_.-'    _.-'                                   ",
  " |`-._`-._    `-.__.-'    _.-'_.-'|                                  ",
  " |    `-._`-._        _.-'_.-'    |                                  ",
  "  `-._    `-._`-.__.-'_.-'    _.-'                                   ",
  "      `-._    `-.__.-'    _.-'                                       ",
  "          `-._        _.-'                                           ",
  "              `-.__.-'                                               ",
  '',
];
