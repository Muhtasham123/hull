import type { RecordedLog } from './log-times';

/** nginx:alpine, from "docker logs web" in 08-containers.md. That host had 2 CPUs; the simulated one has 4, so the worker lines come from "docker logs --tail 4 web" in 01, which ran on 4. */
export const NGINX_ALPINE_START: RecordedLog = {
  recordedAtMs: 1798403885000,
  timeFormat: 'nginx',
  lines: [
    '/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration',
    '/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/',
    '/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh',
    '10-listen-on-ipv6-by-default.sh: info: Getting the checksum of /etc/nginx/conf.d/default.conf',
    '10-listen-on-ipv6-by-default.sh: info: Enabled listen on IPv6 in /etc/nginx/conf.d/default.conf',
    '/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh',
    '/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh',
    '/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh',
    '/docker-entrypoint.sh: Configuration complete; ready for start up',
    '2026/12/27 20:38:05 [notice] 1#1: using the "epoll" event method',
    '2026/12/27 20:38:05 [notice] 1#1: nginx/1.31.11',
    '2026/12/27 20:38:05 [notice] 1#1: built by gcc 15.2.0 (Alpine 15.2.0)',
    '2026/12/27 20:38:05 [notice] 1#1: OS: Linux 6.18.58.1-microsoft-standard-WSL2',
    '2026/12/27 20:38:05 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1048576:1048576',
    '2026/12/27 20:38:05 [notice] 1#1: start worker processes',
    '2026/12/27 20:38:05 [notice] 1#1: start worker process 20',
    '2026/12/27 20:38:05 [notice] 1#1: start worker process 21',
    '2026/12/27 20:38:05 [notice] 1#1: start worker process 22',
    '2026/12/27 20:38:05 [notice] 1#1: start worker process 23',
  ],
};
