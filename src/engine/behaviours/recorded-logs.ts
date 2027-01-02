/*
 * Log lines copied from docs/real-output by a script, so they match the recordings
 * exactly. The times in the lines are moved to when the simulated container starts.
 */

import type { RecordedLog } from './log-times';

/** Both postgres images without POSTGRES_PASSWORD, from "docker logs pg" in 08-containers.md. */
export const POSTGRES_WITHOUT_PASSWORD: RecordedLog = {
  recordedAtMs: 0,
  timeFormat: 'none',
  lines: [
    'Error: Database is uninitialized and superuser password is not specified.',
    '       You must specify POSTGRES_PASSWORD to a non-empty value for the',
    '       superuser. For example, "-e POSTGRES_PASSWORD=password" on "docker run".',
    '',
    '       You may also use "POSTGRES_HOST_AUTH_METHOD=trust" to allow all',
    '       connections without a password. This is *not* recommended.',
    '',
    '       See PostgreSQL documentation about "trust":',
    '       https://www.postgresql.org/docs/current/auth-trust.html',
  ],
};

/** hello-world, from "docker run --rm hello-world" in 08-containers.md. */
export const HELLO_WORLD: RecordedLog = {
  recordedAtMs: 0,
  timeFormat: 'none',
  lines: [
    '',
    'Hello from Docker!',
    'This message shows that your installation appears to be working correctly.',
    '',
    'To generate this message, Docker took the following steps:',
    ' 1. The Docker client contacted the Docker daemon.',
    ' 2. The Docker daemon pulled the "hello-world" image from the Docker Hub.',
    '    (amd64)',
    ' 3. The Docker daemon created a new container from that image which runs the',
    '    executable that produces the output you are currently reading.',
    ' 4. The Docker daemon streamed that output to the Docker client, which sent it',
    '    to your terminal.',
    '',
    'To try something more ambitious, you can run an Ubuntu container with:',
    ' $ docker run -it ubuntu bash',
    '',
    'Share images, automate workflows, and more with a free Docker ID:',
    ' https://hub.docker.com/',
    '',
    'For more examples and ideas, visit:',
    ' https://docs.docker.com/get-started/',
  ],
};
