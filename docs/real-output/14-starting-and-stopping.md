# Real output: Starting, stopping and restarting

Recorded from Docker client and engine 29.10.2 (build 57d3ebd), running in an isolated `docker:29.10.2-dind` container, on 29 December 2026 between 17:44 and 18:05 UTC. Each block shows the command, exactly what it printed, and its exit code in square brackets. Spaces at the end of a line are kept.

What to know when reading them:

- **In a terminal.** Commands with `-it` ran in a terminal of 160 columns. `^C` is the Ctrl+C the terminal drew. Other control codes are written as `^[` for escape, `^M` for a return without a new line and `^G` for the bell. `^[[6n` is the shell asking the terminal where its cursor is, and `^[]0;…^G` sets the window title.
- **In the foreground without a terminal**, Ctrl+C was sent to `docker run` as SIGINT, which is what a terminal does when `-t` is not given.
- **postgres** writes to its log through two streams, so on a first start the `initdb: warning` and `initdb: hint` lines, and the first shutdown line, move a little from one recording to the next. The simulator uses the order of `docker logs pg2` below, and of `docker logs pglatest` in [08-containers.md](08-containers.md).
- **A second start of postgres** skips the setup. After `docker kill` it repairs its files first.
- **`docker stop` while postgres still sets itself up** (`c3`) is ignored, so Docker kills it after 10 seconds. Ctrl+C then does nothing without `-t`, and with `-t` it ends the setup (`c4`).
- **redis** loads the file it saved when it stopped, once there is one.
- **Ctrl+C.** nginx, redis and postgres shut down and end with 0. A plain `sleep` as process 1 ignores it. A shell at its prompt goes on, and `$?` is 130. The third Ctrl+C on a foreground container that ignores it, and only without `-t`, ends `docker run` but not the container.
- **Restarts after Ctrl+C.** Without `-t`, `docker run` sends the signal through the daemon, which then treats the container as stopped by hand: redis with `--restart always` stays stopped. nginx's image names another stop signal, SIGQUIT, so for the daemon SIGINT is not a stop, and nginx starts again. With `-t` the signal comes from the terminal, and every container starts again.

## How long Docker waits before it starts a container again

`docker events` of one container at a time on a quiet engine, with the seconds since the event before. `crash` ends at once with `--restart always`. `slow` runs `sleep 11`.

```text
crash start
crash die    0.318
crash start  0.539
crash die    0.256
crash start  0.508
crash die    0.324
crash start  0.822
crash die    0.284
crash start  1.299
crash die    0.264
crash start  1.977
crash die    0.274
crash start  3.586
crash die    0.28
crash start  6.788
crash die    0.328
crash start  14.567
crash die    0.268
slow start
slow die    11.222
slow start  0.415
slow die    12.75
slow start  0.403
```

The wait is 100 ms and doubles each time: 0.1, 0.2, 0.4, 0.8, 1.6, 3.2, 6.4, 12.8 seconds, plus about 0.4 seconds to start the container. When the process ran for more than 10 seconds, the wait goes back to 100 ms. In a longer run the wait stopped growing at a minute: the gaps from an end to the next start were 63.9, 63.6 and 63.3 seconds.

The restart count goes up when the process ends, not when it starts again: `crash` had started 9 times when it said 9.

# postgres and redis

## `docker run -d --name pg2 -e POSTGRES_PASSWORD=secret postgres:17-alpine`

```text
109716c9c7d28bebfb8dad758ac0b46e02b34476cf707892a7763ba1632da6be
[exit 0]
```

## `docker logs pg2`

```text
The files belonging to this database system will be owned by user "postgres".
This user must also own the server process.

The database cluster will be initialized with locale "en_US.utf8".
The default database encoding has accordingly been set to "UTF8".
The default text search configuration will be set to "english".

Data page checksums are disabled.

fixing permissions on existing directory /var/lib/postgresql/data ... ok
creating subdirectories ... ok
selecting dynamic shared memory implementation ... posix
selecting default "max_connections" ... 100
selecting default "shared_buffers" ... 128MB
selecting default time zone ... UTC
creating configuration files ... ok
running bootstrap script ... ok
sh: line 0: locale: not found
2026-12-29 17:51:25.619 UTC [35] WARNING:  no usable system locales were found
performing post-bootstrap initialization ... ok
syncing data to disk ... ok


initdb: warning: enabling "trust" authentication for local connections
Success. You can now start the database server using:
initdb: hint: You can change this by editing pg_hba.conf or using the option -A, or --auth-local and --auth-host, the next time you run initdb.

    pg_ctl -D /var/lib/postgresql/data -l logfile start

waiting for server to start....2026-12-29 17:51:31.023 UTC [41] LOG:  starting PostgreSQL 17.12 on x86_64-pc-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit
2026-12-29 17:51:31.030 UTC [41] LOG:  listening on Unix socket "/run/postgresql/.s.PGSQL.5432"
2026-12-29 17:51:31.074 UTC [44] LOG:  database system was shut down at 2026-12-29 17:51:29 UTC
2026-12-29 17:51:31.104 UTC [41] LOG:  database system is ready to accept connections
 done
server started

/usr/local/bin/docker-entrypoint.sh: ignoring /docker-entrypoint-initdb.d/*

waiting for server to shut down...2026-12-29 17:51:31.248 UTC [41] LOG:  received fast shutdown request
.2026-12-29 17:51:31.259 UTC [41] LOG:  aborting any active transactions
2026-12-29 17:51:31.274 UTC [41] LOG:  background worker "logical replication launcher" (PID 47) exited with exit code 1
2026-12-29 17:51:31.276 UTC [42] LOG:  shutting down
2026-12-29 17:51:31.280 UTC [42] LOG:  checkpoint starting: shutdown immediate
2026-12-29 17:51:31.313 UTC [42] LOG:  checkpoint complete: wrote 3 buffers (0.0%); 0 WAL file(s) added, 0 removed, 0 recycled; write=0.008 s, sync=0.008 s, total=0.037 s; sync files=2, longest=0.006 s, average=0.004 s; distance=0 kB, estimate=0 kB; lsn=0/1505EE8, redo lsn=0/1505EE8
2026-12-29 17:51:31.326 UTC [41] LOG:  database system is shut down
 done
server stopped

PostgreSQL init process complete; ready for start up.

2026-12-29 17:51:31.419 UTC [1] LOG:  starting PostgreSQL 17.12 on x86_64-pc-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit
2026-12-29 17:51:31.420 UTC [1] LOG:  listening on IPv4 address "0.0.0.0", port 5432
2026-12-29 17:51:31.420 UTC [1] LOG:  listening on IPv6 address "::", port 5432
2026-12-29 17:51:31.430 UTC [1] LOG:  listening on Unix socket "/run/postgresql/.s.PGSQL.5432"
2026-12-29 17:51:31.451 UTC [55] LOG:  database system was shut down at 2026-12-29 17:51:31 UTC
2026-12-29 17:51:31.470 UTC [1] LOG:  database system is ready to accept connections
[exit 0]
```

## `docker logs -t pg2`

```text
2026-12-29T17:51:23.361624440Z The files belonging to this database system will be owned by user "postgres".
2026-12-29T17:51:23.361882160Z This user must also own the server process.
2026-12-29T17:51:23.361898615Z 
2026-12-29T17:51:23.362079326Z The database cluster will be initialized with locale "en_US.utf8".
2026-12-29T17:51:23.362092910Z The default database encoding has accordingly been set to "UTF8".
2026-12-29T17:51:23.362098554Z The default text search configuration will be set to "english".
2026-12-29T17:51:23.362103720Z 
2026-12-29T17:51:23.362107929Z Data page checksums are disabled.
2026-12-29T17:51:23.362112234Z 
2026-12-29T17:51:23.362116156Z fixing permissions on existing directory /var/lib/postgresql/data ... ok
2026-12-29T17:51:23.387008323Z creating subdirectories ... ok
2026-12-29T17:51:23.387113075Z selecting dynamic shared memory implementation ... posix
2026-12-29T17:51:23.459118709Z selecting default "max_connections" ... 100
2026-12-29T17:51:23.533577856Z selecting default "shared_buffers" ... 128MB
2026-12-29T17:51:23.662085402Z selecting default time zone ... UTC
2026-12-29T17:51:23.663859123Z creating configuration files ... ok
2026-12-29T17:51:24.526985763Z running bootstrap script ... ok
2026-12-29T17:51:25.616344674Z sh: line 0: locale: not found
2026-12-29T17:51:25.619471191Z 2026-12-29 17:51:25.619 UTC [35] WARNING:  no usable system locales were found
2026-12-29T17:51:29.665817336Z performing post-bootstrap initialization ... ok
2026-12-29T17:51:30.832375713Z syncing data to disk ... ok
2026-12-29T17:51:30.832610091Z 
2026-12-29T17:51:30.832625876Z 
2026-12-29T17:51:30.832385757Z initdb: warning: enabling "trust" authentication for local connections
2026-12-29T17:51:30.832631999Z Success. You can now start the database server using:
2026-12-29T17:51:30.832640608Z initdb: hint: You can change this by editing pg_hba.conf or using the option -A, or --auth-local and --auth-host, the next time you run initdb.
2026-12-29T17:51:30.832644339Z 
2026-12-29T17:51:30.832652184Z     pg_ctl -D /var/lib/postgresql/data -l logfile start
2026-12-29T17:51:30.832658498Z 
2026-12-29T17:51:31.024904325Z waiting for server to start....2026-12-29 17:51:31.023 UTC [41] LOG:  starting PostgreSQL 17.12 on x86_64-pc-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit
2026-12-29T17:51:31.031000706Z 2026-12-29 17:51:31.030 UTC [41] LOG:  listening on Unix socket "/run/postgresql/.s.PGSQL.5432"
2026-12-29T17:51:31.075378541Z 2026-12-29 17:51:31.074 UTC [44] LOG:  database system was shut down at 2026-12-29 17:51:29 UTC
2026-12-29T17:51:31.104615104Z 2026-12-29 17:51:31.104 UTC [41] LOG:  database system is ready to accept connections
2026-12-29T17:51:31.147132707Z  done
2026-12-29T17:51:31.147186940Z server started
2026-12-29T17:51:31.245624350Z 
2026-12-29T17:51:31.245695196Z /usr/local/bin/docker-entrypoint.sh: ignoring /docker-entrypoint-initdb.d/*
2026-12-29T17:51:31.245699875Z 
2026-12-29T17:51:31.249136572Z waiting for server to shut down...2026-12-29 17:51:31.248 UTC [41] LOG:  received fast shutdown request
2026-12-29T17:51:31.264391369Z .2026-12-29 17:51:31.259 UTC [41] LOG:  aborting any active transactions
2026-12-29T17:51:31.274810309Z 2026-12-29 17:51:31.274 UTC [41] LOG:  background worker "logical replication launcher" (PID 47) exited with exit code 1
2026-12-29T17:51:31.276723914Z 2026-12-29 17:51:31.276 UTC [42] LOG:  shutting down
2026-12-29T17:51:31.280905544Z 2026-12-29 17:51:31.280 UTC [42] LOG:  checkpoint starting: shutdown immediate
2026-12-29T17:51:31.313388036Z 2026-12-29 17:51:31.313 UTC [42] LOG:  checkpoint complete: wrote 3 buffers (0.0%); 0 WAL file(s) added, 0 removed, 0 recycled; write=0.008 s, sync=0.008 s, total=0.037 s; sync files=2, longest=0.006 s, average=0.004 s; distance=0 kB, estimate=0 kB; lsn=0/1505EE8, redo lsn=0/1505EE8
2026-12-29T17:51:31.326450332Z 2026-12-29 17:51:31.326 UTC [41] LOG:  database system is shut down
2026-12-29T17:51:31.352457294Z  done
2026-12-29T17:51:31.352563372Z server stopped
2026-12-29T17:51:31.355736545Z 
2026-12-29T17:51:31.355772732Z PostgreSQL init process complete; ready for start up.
2026-12-29T17:51:31.355777219Z 
2026-12-29T17:51:31.420419387Z 2026-12-29 17:51:31.419 UTC [1] LOG:  starting PostgreSQL 17.12 on x86_64-pc-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit
2026-12-29T17:51:31.420859262Z 2026-12-29 17:51:31.420 UTC [1] LOG:  listening on IPv4 address "0.0.0.0", port 5432
2026-12-29T17:51:31.420973360Z 2026-12-29 17:51:31.420 UTC [1] LOG:  listening on IPv6 address "::", port 5432
2026-12-29T17:51:31.434341573Z 2026-12-29 17:51:31.430 UTC [1] LOG:  listening on Unix socket "/run/postgresql/.s.PGSQL.5432"
2026-12-29T17:51:31.452210701Z 2026-12-29 17:51:31.451 UTC [55] LOG:  database system was shut down at 2026-12-29 17:51:31 UTC
2026-12-29T17:51:31.470540519Z 2026-12-29 17:51:31.470 UTC [1] LOG:  database system is ready to accept connections
[exit 0]
```

## `docker exec pg2 psql -U postgres -c 'select 1'`

```text
 ?column? 
----------
        1
(1 row)
[exit 0]
```

## `docker exec pg2 psql -U postgres -c 'select version()'`

```text
                                         version                                          
------------------------------------------------------------------------------------------
 PostgreSQL 17.12 on x86_64-pc-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit
(1 row)
[exit 0]
```

## `docker stop pg2`

```text
pg2
[exit 0]
```

## `docker logs --tail 9 pg2`

```text
2026-12-29 17:51:31.451 UTC [55] LOG:  database system was shut down at 2026-12-29 17:51:31 UTC
2026-12-29 17:51:31.470 UTC [1] LOG:  database system is ready to accept connections
2026-12-29 17:51:37.150 UTC [1] LOG:  received fast shutdown request
2026-12-29 17:51:37.162 UTC [1] LOG:  aborting any active transactions
2026-12-29 17:51:37.171 UTC [1] LOG:  background worker "logical replication launcher" (PID 58) exited with exit code 1
2026-12-29 17:51:37.188 UTC [53] LOG:  shutting down
2026-12-29 17:51:37.203 UTC [53] LOG:  checkpoint starting: shutdown immediate
2026-12-29 17:51:37.309 UTC [53] LOG:  checkpoint complete: wrote 3 buffers (0.0%); 0 WAL file(s) added, 0 removed, 0 recycled; write=0.013 s, sync=0.004 s, total=0.121 s; sync files=2, longest=0.002 s, average=0.002 s; distance=0 kB, estimate=0 kB; lsn=0/1505F60, redo lsn=0/1505F60
2026-12-29 17:51:37.323 UTC [1] LOG:  database system is shut down
[exit 0]
```

## `docker inspect --format '{{.State.ExitCode}}' pg2`

```text
0
[exit 0]
```

## `docker start pg2`

```text
pg2
[exit 0]
```

## `docker logs -t --tail 14 pg2`

```text
2026-12-29T17:51:37.172426525Z 2026-12-29 17:51:37.171 UTC [1] LOG:  background worker "logical replication launcher" (PID 58) exited with exit code 1
2026-12-29T17:51:37.188921699Z 2026-12-29 17:51:37.188 UTC [53] LOG:  shutting down
2026-12-29T17:51:37.204157687Z 2026-12-29 17:51:37.203 UTC [53] LOG:  checkpoint starting: shutdown immediate
2026-12-29T17:51:37.310221159Z 2026-12-29 17:51:37.309 UTC [53] LOG:  checkpoint complete: wrote 3 buffers (0.0%); 0 WAL file(s) added, 0 removed, 0 recycled; write=0.013 s, sync=0.004 s, total=0.121 s; sync files=2, longest=0.002 s, average=0.002 s; distance=0 kB, estimate=0 kB; lsn=0/1505F60, redo lsn=0/1505F60
2026-12-29T17:51:37.324273007Z 2026-12-29 17:51:37.323 UTC [1] LOG:  database system is shut down
2026-12-29T17:51:38.713518996Z 
2026-12-29T17:51:38.713563203Z PostgreSQL Database directory appears to contain a database; Skipping initialization
2026-12-29T17:51:38.713572656Z 
2026-12-29T17:51:38.800366313Z 2026-12-29 17:51:38.797 UTC [1] LOG:  starting PostgreSQL 17.12 on x86_64-pc-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit
2026-12-29T17:51:38.800506190Z 2026-12-29 17:51:38.800 UTC [1] LOG:  listening on IPv4 address "0.0.0.0", port 5432
2026-12-29T17:51:38.800521849Z 2026-12-29 17:51:38.800 UTC [1] LOG:  listening on IPv6 address "::", port 5432
2026-12-29T17:51:38.811978367Z 2026-12-29 17:51:38.811 UTC [1] LOG:  listening on Unix socket "/run/postgresql/.s.PGSQL.5432"
2026-12-29T17:51:38.840224710Z 2026-12-29 17:51:38.839 UTC [29] LOG:  database system was shut down at 2026-12-29 17:51:37 UTC
2026-12-29T17:51:38.867534587Z 2026-12-29 17:51:38.866 UTC [1] LOG:  database system is ready to accept connections
[exit 0]
```

## `docker kill pg2`

```text
pg2
[exit 0]
```

## `docker logs --tail 14 pg2`

```text

PostgreSQL Database directory appears to contain a database; Skipping initialization

2026-12-29 17:51:42.403 UTC [1] LOG:  starting PostgreSQL 17.12 on x86_64-pc-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit
2026-12-29 17:51:42.403 UTC [1] LOG:  listening on IPv4 address "0.0.0.0", port 5432
2026-12-29 17:51:42.404 UTC [1] LOG:  listening on IPv6 address "::", port 5432
2026-12-29 17:51:42.417 UTC [1] LOG:  listening on Unix socket "/run/postgresql/.s.PGSQL.5432"
2026-12-29 17:51:42.443 UTC [27] LOG:  database system was interrupted; last known up at 2026-12-29 17:51:38 UTC
2026-12-29 17:51:43.399 UTC [27] LOG:  database system was not properly shut down; automatic recovery in progress
2026-12-29 17:51:43.411 UTC [27] LOG:  invalid record length at 0/1505FD8: expected at least 24, got 0
2026-12-29 17:51:43.411 UTC [27] LOG:  redo is not required
2026-12-29 17:51:43.425 UTC [25] LOG:  checkpoint starting: end-of-recovery immediate wait
2026-12-29 17:51:43.478 UTC [25] LOG:  checkpoint complete: wrote 3 buffers (0.0%); 0 WAL file(s) added, 0 removed, 0 recycled; write=0.017 s, sync=0.005 s, total=0.060 s; sync files=2, longest=0.003 s, average=0.003 s; distance=0 kB, estimate=0 kB; lsn=0/1505FD8, redo lsn=0/1505FD8
2026-12-29 17:51:43.498 UTC [1] LOG:  database system is ready to accept connections
[exit 0]
```

## `docker run -d --name pg18 -e POSTGRES_PASSWORD=secret postgres`

```text
eb38905ba4a24ddbf8a0bab20e825d454a9a5cfabbeae918e8c6cf83d36e5034
[exit 0]
```

## `docker logs pg18`

```text
The files belonging to this database system will be owned by user "postgres".
This user must also own the server process.

The database cluster will be initialized with locale "en_US.utf8".
The default database encoding has accordingly been set to "UTF8".
The default text search configuration will be set to "english".

Data page checksums are enabled.

fixing permissions on existing directory /var/lib/postgresql/19/docker ... ok
creating subdirectories ... ok
selecting dynamic shared memory implementation ... posix
selecting default "max_connections" ... 100
selecting default "shared_buffers" ... 128MB
selecting default time zone ... Etc/UTC
creating configuration files ... ok
running bootstrap script ... ok
performing post-bootstrap initialization ... ok
initdb: warning: enabling "trust" authentication for local connections
initdb: hint: You can change this by editing pg_hba.conf or using the option -A, or --auth-local and --auth-host, the next time you run initdb.
syncing data to disk ... ok


Success. You can now start the database server using:

    pg_ctl -D /var/lib/postgresql/19/docker -l logfile start

waiting for server to start....2026-12-29 17:51:54.259 UTC [52] LOG:  starting PostgreSQL 19.0 (Debian 19.0-2.pgdg13+1) on x86_64-pc-linux-gnu, compiled by gcc (Debian 14.2.0-19) 14.2.0, 64-bit
2026-12-29 17:51:54.277 UTC [52] LOG:  listening on Unix socket "/var/run/postgresql/.s.PGSQL.5432"
2026-12-29 17:51:54.388 UTC [57] LOG:  database system was shut down at 2026-12-29 17:51:50 UTC
2026-12-29 17:51:54.416 UTC [52] LOG:  database system is ready to accept connections
 done
server started

/usr/local/bin/docker-entrypoint.sh: ignoring /docker-entrypoint-initdb.d/*

waiting for server to shut down...2026-12-29 17:51:54.737 UTC [52] LOG:  received fast shutdown request
.2026-12-29 17:51:54.748 UTC [52] LOG:  aborting any active transactions
2026-12-29 17:51:54.764 UTC [52] LOG:  background worker "logical replication launcher" (PID 60) exited with exit code 1
2026-12-29 17:51:54.772 UTC [55] LOG:  shutting down
2026-12-29 17:51:54.781 UTC [55] LOG:  checkpoint starting: shutdown fast
2026-12-29 17:51:54.898 UTC [55] LOG:  checkpoint complete: shutdown fast: wrote 0 buffers (0.0%), wrote 3 SLRU buffers; 0 WAL file(s) added, 0 removed, 0 recycled; write=0.057 s, sync=0.012 s, total=0.127 s; sync files=2, longest=0.008 s, average=0.006 s; distance=0 kB, estimate=0 kB; lsn=0/0175F610, redo lsn=0/0175F610
2026-12-29 17:51:55.030 UTC [52] LOG:  database system is shut down
 done
server stopped

PostgreSQL init process complete; ready for start up.

2026-12-29 17:51:55.271 UTC [1] LOG:  starting PostgreSQL 19.0 (Debian 19.0-2.pgdg13+1) on x86_64-pc-linux-gnu, compiled by gcc (Debian 14.2.0-19) 14.2.0, 64-bit
2026-12-29 17:51:55.275 UTC [1] LOG:  listening on IPv4 address "0.0.0.0", port 5432
2026-12-29 17:51:55.275 UTC [1] LOG:  listening on IPv6 address "::", port 5432
2026-12-29 17:51:55.296 UTC [1] LOG:  listening on Unix socket "/var/run/postgresql/.s.PGSQL.5432"
2026-12-29 17:51:55.351 UTC [70] LOG:  database system was shut down at 2026-12-29 17:51:54 UTC
2026-12-29 17:51:55.413 UTC [1] LOG:  database system is ready to accept connections
[exit 0]
```

## `docker logs -t pg18`

```text
2026-12-29T17:51:45.821902839Z The files belonging to this database system will be owned by user "postgres".
2026-12-29T17:51:45.822011682Z This user must also own the server process.
2026-12-29T17:51:45.822022509Z 
2026-12-29T17:51:45.822027543Z The database cluster will be initialized with locale "en_US.utf8".
2026-12-29T17:51:45.822033527Z The default database encoding has accordingly been set to "UTF8".
2026-12-29T17:51:45.822038750Z The default text search configuration will be set to "english".
2026-12-29T17:51:45.822044069Z 
2026-12-29T17:51:45.822047868Z Data page checksums are enabled.
2026-12-29T17:51:45.822052237Z 
2026-12-29T17:51:45.822056036Z fixing permissions on existing directory /var/lib/postgresql/19/docker ... ok
2026-12-29T17:51:45.839209238Z creating subdirectories ... ok
2026-12-29T17:51:45.839441267Z selecting dynamic shared memory implementation ... posix
2026-12-29T17:51:45.937686096Z selecting default "max_connections" ... 100
2026-12-29T17:51:46.192511497Z selecting default "shared_buffers" ... 128MB
2026-12-29T17:51:46.318030358Z selecting default time zone ... Etc/UTC
2026-12-29T17:51:46.322047784Z creating configuration files ... ok
2026-12-29T17:51:47.914552443Z running bootstrap script ... ok
2026-12-29T17:51:50.613913451Z performing post-bootstrap initialization ... ok
2026-12-29T17:51:53.857151303Z initdb: warning: enabling "trust" authentication for local connections
2026-12-29T17:51:53.857188869Z initdb: hint: You can change this by editing pg_hba.conf or using the option -A, or --auth-local and --auth-host, the next time you run initdb.
2026-12-29T17:51:53.857366591Z syncing data to disk ... ok
2026-12-29T17:51:53.857419126Z 
2026-12-29T17:51:53.857428470Z 
2026-12-29T17:51:53.857436383Z Success. You can now start the database server using:
2026-12-29T17:51:53.857444011Z 
2026-12-29T17:51:53.857451257Z     pg_ctl -D /var/lib/postgresql/19/docker -l logfile start
2026-12-29T17:51:53.857458503Z 
2026-12-29T17:51:54.260732749Z waiting for server to start....2026-12-29 17:51:54.259 UTC [52] LOG:  starting PostgreSQL 19.0 (Debian 19.0-2.pgdg13+1) on x86_64-pc-linux-gnu, compiled by gcc (Debian 14.2.0-19) 14.2.0, 64-bit
2026-12-29T17:51:54.278353279Z 2026-12-29 17:51:54.277 UTC [52] LOG:  listening on Unix socket "/var/run/postgresql/.s.PGSQL.5432"
2026-12-29T17:51:54.396505097Z 2026-12-29 17:51:54.388 UTC [57] LOG:  database system was shut down at 2026-12-29 17:51:50 UTC
2026-12-29T17:51:54.417422070Z 2026-12-29 17:51:54.416 UTC [52] LOG:  database system is ready to accept connections
2026-12-29T17:51:54.436245085Z  done
2026-12-29T17:51:54.436301148Z server started
2026-12-29T17:51:54.732951112Z 
2026-12-29T17:51:54.733041785Z /usr/local/bin/docker-entrypoint.sh: ignoring /docker-entrypoint-initdb.d/*
2026-12-29T17:51:54.733102519Z 
2026-12-29T17:51:54.737739315Z waiting for server to shut down...2026-12-29 17:51:54.737 UTC [52] LOG:  received fast shutdown request
2026-12-29T17:51:54.748527074Z .2026-12-29 17:51:54.748 UTC [52] LOG:  aborting any active transactions
2026-12-29T17:51:54.764460577Z 2026-12-29 17:51:54.764 UTC [52] LOG:  background worker "logical replication launcher" (PID 60) exited with exit code 1
2026-12-29T17:51:54.776017671Z 2026-12-29 17:51:54.772 UTC [55] LOG:  shutting down
2026-12-29T17:51:54.782360848Z 2026-12-29 17:51:54.781 UTC [55] LOG:  checkpoint starting: shutdown fast
2026-12-29T17:51:54.901259596Z 2026-12-29 17:51:54.898 UTC [55] LOG:  checkpoint complete: shutdown fast: wrote 0 buffers (0.0%), wrote 3 SLRU buffers; 0 WAL file(s) added, 0 removed, 0 recycled; write=0.057 s, sync=0.012 s, total=0.127 s; sync files=2, longest=0.008 s, average=0.006 s; distance=0 kB, estimate=0 kB; lsn=0/0175F610, redo lsn=0/0175F610
2026-12-29T17:51:55.036551122Z 2026-12-29 17:51:55.030 UTC [52] LOG:  database system is shut down
2026-12-29T17:51:55.052405013Z  done
2026-12-29T17:51:55.052467749Z server stopped
2026-12-29T17:51:55.067256070Z 
2026-12-29T17:51:55.067312609Z PostgreSQL init process complete; ready for start up.
2026-12-29T17:51:55.067319092Z 
2026-12-29T17:51:55.272269637Z 2026-12-29 17:51:55.271 UTC [1] LOG:  starting PostgreSQL 19.0 (Debian 19.0-2.pgdg13+1) on x86_64-pc-linux-gnu, compiled by gcc (Debian 14.2.0-19) 14.2.0, 64-bit
2026-12-29T17:51:55.277369813Z 2026-12-29 17:51:55.275 UTC [1] LOG:  listening on IPv4 address "0.0.0.0", port 5432
2026-12-29T17:51:55.277431008Z 2026-12-29 17:51:55.275 UTC [1] LOG:  listening on IPv6 address "::", port 5432
2026-12-29T17:51:55.297201113Z 2026-12-29 17:51:55.296 UTC [1] LOG:  listening on Unix socket "/var/run/postgresql/.s.PGSQL.5432"
2026-12-29T17:51:55.359322855Z 2026-12-29 17:51:55.351 UTC [70] LOG:  database system was shut down at 2026-12-29 17:51:54 UTC
2026-12-29T17:51:55.414434067Z 2026-12-29 17:51:55.413 UTC [1] LOG:  database system is ready to accept connections
[exit 0]
```

## `docker exec pg18 psql -U postgres -c 'select 1'`

```text
 ?column? 
----------
        1
(1 row)
[exit 0]
```

## `docker exec pg18 psql -U postgres -c 'select version()'`

```text
                                                      version                                                       
--------------------------------------------------------------------------------------------------------------------
 PostgreSQL 19.0 (Debian 19.0-2.pgdg13+1) on x86_64-pc-linux-gnu, compiled by gcc (Debian 14.2.0-19) 14.2.0, 64-bit
(1 row)
[exit 0]
```

## `docker stop pg18`

```text
pg18
[exit 0]
```

## `docker logs --tail 9 pg18`

```text
2026-12-29 17:51:55.351 UTC [70] LOG:  database system was shut down at 2026-12-29 17:51:54 UTC
2026-12-29 17:51:55.413 UTC [1] LOG:  database system is ready to accept connections
2026-12-29 17:52:04.622 UTC [1] LOG:  received fast shutdown request
2026-12-29 17:52:04.643 UTC [1] LOG:  aborting any active transactions
2026-12-29 17:52:04.665 UTC [1] LOG:  background worker "logical replication launcher" (PID 73) exited with exit code 1
2026-12-29 17:52:04.673 UTC [68] LOG:  shutting down
2026-12-29 17:52:04.686 UTC [68] LOG:  checkpoint starting: shutdown fast
2026-12-29 17:52:04.814 UTC [68] LOG:  checkpoint complete: shutdown fast: wrote 0 buffers (0.0%), wrote 3 SLRU buffers; 0 WAL file(s) added, 0 removed, 0 recycled; write=0.014 s, sync=0.008 s, total=0.142 s; sync files=2, longest=0.005 s, average=0.004 s; distance=0 kB, estimate=0 kB; lsn=0/0175F690, redo lsn=0/0175F690
2026-12-29 17:52:04.850 UTC [1] LOG:  database system is shut down
[exit 0]
```

## `docker inspect --format '{{.State.ExitCode}}' pg18`

```text
0
[exit 0]
```

## `docker start pg18`

```text
pg18
[exit 0]
```

## `docker logs -t --tail 14 pg18`

```text
2026-12-29T17:52:04.665580518Z 2026-12-29 17:52:04.665 UTC [1] LOG:  background worker "logical replication launcher" (PID 73) exited with exit code 1
2026-12-29T17:52:04.674369335Z 2026-12-29 17:52:04.673 UTC [68] LOG:  shutting down
2026-12-29T17:52:04.688144018Z 2026-12-29 17:52:04.686 UTC [68] LOG:  checkpoint starting: shutdown fast
2026-12-29T17:52:04.815381323Z 2026-12-29 17:52:04.814 UTC [68] LOG:  checkpoint complete: shutdown fast: wrote 0 buffers (0.0%), wrote 3 SLRU buffers; 0 WAL file(s) added, 0 removed, 0 recycled; write=0.014 s, sync=0.008 s, total=0.142 s; sync files=2, longest=0.005 s, average=0.004 s; distance=0 kB, estimate=0 kB; lsn=0/0175F690, redo lsn=0/0175F690
2026-12-29T17:52:04.850930453Z 2026-12-29 17:52:04.850 UTC [1] LOG:  database system is shut down
2026-12-29T17:52:07.190292034Z 
2026-12-29T17:52:07.190380967Z PostgreSQL Database directory appears to contain a database; Skipping initialization
2026-12-29T17:52:07.190392691Z 
2026-12-29T17:52:07.316232615Z 2026-12-29 17:52:07.315 UTC [1] LOG:  starting PostgreSQL 19.0 (Debian 19.0-2.pgdg13+1) on x86_64-pc-linux-gnu, compiled by gcc (Debian 14.2.0-19) 14.2.0, 64-bit
2026-12-29T17:52:07.343670934Z 2026-12-29 17:52:07.343 UTC [1] LOG:  listening on IPv4 address "0.0.0.0", port 5432
2026-12-29T17:52:07.344280596Z 2026-12-29 17:52:07.343 UTC [1] LOG:  listening on IPv6 address "::", port 5432
2026-12-29T17:52:07.362804847Z 2026-12-29 17:52:07.362 UTC [1] LOG:  listening on Unix socket "/var/run/postgresql/.s.PGSQL.5432"
2026-12-29T17:52:07.422490245Z 2026-12-29 17:52:07.422 UTC [29] LOG:  database system was shut down at 2026-12-29 17:52:04 UTC
2026-12-29T17:52:07.519005483Z 2026-12-29 17:52:07.518 UTC [1] LOG:  database system is ready to accept connections
[exit 0]
```

## `docker kill pg18`

```text
pg18
[exit 0]
```

## `docker logs --tail 14 pg18`

```text

PostgreSQL Database directory appears to contain a database; Skipping initialization

2026-12-29 17:52:10.988 UTC [1] LOG:  starting PostgreSQL 19.0 (Debian 19.0-2.pgdg13+1) on x86_64-pc-linux-gnu, compiled by gcc (Debian 14.2.0-19) 14.2.0, 64-bit
2026-12-29 17:52:10.992 UTC [1] LOG:  listening on IPv4 address "0.0.0.0", port 5432
2026-12-29 17:52:10.994 UTC [1] LOG:  listening on IPv6 address "::", port 5432
2026-12-29 17:52:11.006 UTC [1] LOG:  listening on Unix socket "/var/run/postgresql/.s.PGSQL.5432"
2026-12-29 17:52:11.036 UTC [30] LOG:  database system was interrupted; last known up at 2026-12-29 17:52:07 UTC
2026-12-29 17:52:11.956 UTC [30] LOG:  database system was not properly shut down; automatic recovery in progress
2026-12-29 17:52:11.966 UTC [30] LOG:  invalid record length at 0/0175F710: expected at least 24, got 0
2026-12-29 17:52:11.966 UTC [30] LOG:  redo is not required
2026-12-29 17:52:11.980 UTC [28] LOG:  checkpoint starting: end-of-recovery fast wait
2026-12-29 17:52:12.020 UTC [28] LOG:  checkpoint complete: end-of-recovery fast wait: wrote 0 buffers (0.0%), wrote 3 SLRU buffers; 0 WAL file(s) added, 0 removed, 0 recycled; write=0.009 s, sync=0.008 s, total=0.048 s; sync files=2, longest=0.006 s, average=0.004 s; distance=0 kB, estimate=0 kB; lsn=0/0175F710, redo lsn=0/0175F710
2026-12-29 17:52:12.044 UTC [1] LOG:  database system is ready to accept connections
[exit 0]
```
## `docker stop c1`

```text
c1
[exit 0]
```

## `docker logs --tail 8 c1`

```text
1:M 29 Dec 2026 18:04:40.489 * Ready to accept connections tcp
1:M 29 Dec 2026 18:04:40.489 # WARNING: Redis does not require authentication and is not protected by network restrictions. Redis will accept connections from any IP address on any network interface.
1:signal-handler (1798567482) Received SIGTERM scheduling shutdown...
1:M 29 Dec 2026 18:04:42.017 * User requested shutdown...
1:M 29 Dec 2026 18:04:42.017 * Saving the final RDB snapshot before exiting.
1:M 29 Dec 2026 18:04:42.028 * BGSAVE done, 0 keys saved, 0 keys skipped, 89 bytes written.
1:M 29 Dec 2026 18:04:42.059 * DB saved on disk
1:M 29 Dec 2026 18:04:42.059 # Redis is now ready to exit, bye bye...
[exit 0]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}}' c1`

```text
exited 0
[exit 0]
```

## `docker start c1`

```text
c1
[exit 0]
```

## `docker logs --tail 80 c1`

```text
Starting Redis Server
1:C 29 Dec 2026 18:04:44.426 * oO0OoO0OoO0Oo Redis is starting oO0OoO0OoO0Oo
1:C 29 Dec 2026 18:04:44.426 * Redis version=8.12.2, bits=64, commit=00000000, modified=1, pid=1, just started
1:C 29 Dec 2026 18:04:44.426 * Configuration loaded
1:M 29 Dec 2026 18:04:44.459 * monotonic clock: x86 linux, kernel clocksource is not 'tsc'
1:M 29 Dec 2026 18:04:44.460 * monotonic clock: POSIX clock_gettime
1:M 29 Dec 2026 18:04:44.462 * Running mode=standalone, port=6379.
1:M 29 Dec 2026 18:04:44.464 * <bf> RedisBloom version 8.12.0 (Git=unknown)
1:M 29 Dec 2026 18:04:44.464 * <bf> Registering configuration options: [
1:M 29 Dec 2026 18:04:44.464 * <bf> 	{ bf-error-rate       :      0.01 }
1:M 29 Dec 2026 18:04:44.464 * <bf> 	{ bf-initial-size     :       100 }
1:M 29 Dec 2026 18:04:44.464 * <bf> 	{ bf-expansion-factor :         2 }
1:M 29 Dec 2026 18:04:44.465 * <bf> 	{ cf-bucket-size      :         2 }
1:M 29 Dec 2026 18:04:44.465 * <bf> 	{ cf-initial-size     :      1024 }
1:M 29 Dec 2026 18:04:44.465 * <bf> 	{ cf-max-iterations   :        20 }
1:M 29 Dec 2026 18:04:44.465 * <bf> 	{ cf-expansion-factor :         1 }
1:M 29 Dec 2026 18:04:44.465 * <bf> 	{ cf-max-expansions   :        32 }
1:M 29 Dec 2026 18:04:44.465 * <bf> ]
1:M 29 Dec 2026 18:04:44.466 * Module 'bf' loaded from /usr/local/lib/redis/modules//redisbloom.so
1:M 29 Dec 2026 18:04:44.487 * <search> search-workers default: 2 (min of MAX_WORKER_THREADS=16 and CPU cores)
1:M 29 Dec 2026 18:04:44.487 * <search> Redis version found by RedisSearch : 8.12.2 - oss
1:M 29 Dec 2026 18:04:44.488 * <search> RediSearch version 8.12.1 (Git=)
1:M 29 Dec 2026 18:04:44.488 * <search> gc: ON, prefix min length: 2, min word length to stem: 4, prefix max expansions: 200, query timeout (ms): 500, timeout policy: return, oom policy: return, cursor read size: 1000, cursor max idle (ms): 300000, max doctable size: 1000000, max number of search results:  1000000, default scorer: BM25STD, 
1:M 29 Dec 2026 18:04:44.488 * <search> Initialized thread pools!
1:M 29 Dec 2026 18:04:44.488 * <search> Enabled workers threadpool of size 2
1:M 29 Dec 2026 18:04:44.489 * <search> Subscribe to config changes
1:M 29 Dec 2026 18:04:44.489 * <search> Subscribe to cluster slot migration events
1:M 29 Dec 2026 18:04:44.489 * <search> Subscribe to cluster topology change events
1:M 29 Dec 2026 18:04:44.489 * <search> Enabled role change notification
1:M 29 Dec 2026 18:04:44.490 * <search> Cluster configuration: AUTO partitions, type: 0, coordinator timeout: 0ms
1:M 29 Dec 2026 18:04:44.492 * Module 'search' loaded from /usr/local/lib/redis/modules//redisearch.so
1:M 29 Dec 2026 18:04:44.495 * <timeseries> RedisTimeSeries version 81200, git_sha=
1:M 29 Dec 2026 18:04:44.496 * <timeseries> Redis version found by RedisTimeSeries : 8.12.2 - oss
1:M 29 Dec 2026 18:04:44.497 * <timeseries> Registering configuration options: [
1:M 29 Dec 2026 18:04:44.497 * <timeseries> 	{ ts-compaction-policy   :              }
1:M 29 Dec 2026 18:04:44.497 * <timeseries> 	{ ts-num-threads         :            3 }
1:M 29 Dec 2026 18:04:44.497 * <timeseries> 	{ ts-libmr-protocol      :     INTERNAL }
1:M 29 Dec 2026 18:04:44.497 * <timeseries> 	{ ts-retention-policy    :            0 }
1:M 29 Dec 2026 18:04:44.497 * <timeseries> 	{ ts-duplicate-policy    :        block }
1:M 29 Dec 2026 18:04:44.498 * <timeseries> 	{ ts-chunk-size-bytes    :         4096 }
1:M 29 Dec 2026 18:04:44.498 * <timeseries> 	{ ts-encoding            :   compressed }
1:M 29 Dec 2026 18:04:44.498 * <timeseries> 	{ ts-ignore-max-time-diff:            0 }
1:M 29 Dec 2026 18:04:44.498 * <timeseries> 	{ ts-ignore-max-val-diff :     0.000000 }
1:M 29 Dec 2026 18:04:44.498 * <timeseries> 	{ ts-topology-events     :         true }
1:M 29 Dec 2026 18:04:44.498 * <timeseries> ]
1:M 29 Dec 2026 18:04:44.499 * <timeseries> Detected redis oss (cluster-enabled=no)
1:M 29 Dec 2026 18:04:44.499 * <timeseries> Subscribe to ASM events
1:M 29 Dec 2026 18:04:44.500 * <timeseries> Subscribe to topology changes events
1:M 29 Dec 2026 18:04:44.500 * <timeseries> Enabled diskless replication
1:M 29 Dec 2026 18:04:44.500 * Module 'timeseries' loaded from /usr/local/lib/redis/modules//redistimeseries.so
1:M 29 Dec 2026 18:04:44.504 * <ReJSON> Created new data type 'ReJSON-RL'
1:M 29 Dec 2026 18:04:44.505 * <ReJSON> version: 81200 git sha: unknown branch: unknown
1:M 29 Dec 2026 18:04:44.505 * <ReJSON> Exported RedisJSON_V1 API
1:M 29 Dec 2026 18:04:44.506 * <ReJSON> Exported RedisJSON_V2 API
1:M 29 Dec 2026 18:04:44.506 * <ReJSON> Exported RedisJSON_V3 API
1:M 29 Dec 2026 18:04:44.506 * <ReJSON> Exported RedisJSON_V4 API
1:M 29 Dec 2026 18:04:44.506 * <ReJSON> Exported RedisJSON_V5 API
1:M 29 Dec 2026 18:04:44.507 * <ReJSON> Exported RedisJSON_V6 API
1:M 29 Dec 2026 18:04:44.507 * <ReJSON> Exported RedisJSON_V7 API
1:M 29 Dec 2026 18:04:44.507 * <ReJSON> Exported RedisJSON_V8 API
1:M 29 Dec 2026 18:04:44.507 * <ReJSON> Exported RedisJSON_V9 API
1:M 29 Dec 2026 18:04:44.508 * <ReJSON> Exported RedisJSON_V10 API
1:M 29 Dec 2026 18:04:44.512 * <ReJSON> Enabled diskless replication
1:M 29 Dec 2026 18:04:44.513 * <ReJSON> Initialized shared string cache, thread safe: true.
1:M 29 Dec 2026 18:04:44.513 * Module 'ReJSON' loaded from /usr/local/lib/redis/modules//rejson.so
1:M 29 Dec 2026 18:04:44.513 * <search> Acquired RedisJSON_V10 API
1:M 29 Dec 2026 18:04:44.515 * Server initialized
1:M 29 Dec 2026 18:04:44.516 * <search> Changing workers threadpool size from 2 to 4
1:M 29 Dec 2026 18:04:44.516 * <search> LOAD start source=RDB_FILE sst=false disk=rebuild-from-keyspace
1:M 29 Dec 2026 18:04:44.517 * Loading RDB produced by version 8.12.2
1:M 29 Dec 2026 18:04:44.529 * RDB age 2 seconds
1:M 29 Dec 2026 18:04:44.529 * RDB memory usage when created 1.42 Mb
1:M 29 Dec 2026 18:04:44.529 * Done loading RDB, keys loaded: 0, keys expired: 0.
1:M 29 Dec 2026 18:04:44.529 * <search> Waiting for 0 queued jobs on 4 workers before resizing the workers threadpool
1:M 29 Dec 2026 18:04:44.529 * <search> Changing workers threadpool size from 4 to 2
1:M 29 Dec 2026 18:04:44.529 * <search> Scheduling config_reduce_threads_job to remove 2 threads ASAP
1:M 29 Dec 2026 18:04:44.529 * <search> LOAD end disk=rebuild-from-keyspace ok=true
1:M 29 Dec 2026 18:04:44.529 * DB loaded from disk: 0.014 seconds
1:M 29 Dec 2026 18:04:44.529 * Ready to accept connections tcp
1:M 29 Dec 2026 18:04:44.529 # WARNING: Redis does not require authentication and is not protected by network restrictions. Redis will accept connections from any IP address on any network interface.
[exit 0]
```

## `docker kill c1`

```text
c1
[exit 0]
```

## `docker logs --tail 8 c1`

```text
1:M 29 Dec 2026 18:04:46.519 * Done loading RDB, keys loaded: 0, keys expired: 0.
1:M 29 Dec 2026 18:04:46.530 * <search> Waiting for 0 queued jobs on 4 workers before resizing the workers threadpool
1:M 29 Dec 2026 18:04:46.530 * <search> Changing workers threadpool size from 4 to 2
1:M 29 Dec 2026 18:04:46.530 * <search> Scheduling config_reduce_threads_job to remove 2 threads ASAP
1:M 29 Dec 2026 18:04:46.530 * <search> LOAD end disk=rebuild-from-keyspace ok=true
1:M 29 Dec 2026 18:04:46.530 * DB loaded from disk: 0.014 seconds
1:M 29 Dec 2026 18:04:46.530 * Ready to accept connections tcp
1:M 29 Dec 2026 18:04:46.530 # WARNING: Redis does not require authentication and is not protected by network restrictions. Redis will accept connections from any IP address on any network interface.
[exit 0]
```

## `docker stop c2`

```text
c2
[exit 0]
```

## `docker logs --tail 8 c2`

```text
1:M 29 Dec 2026 18:04:50.936 * Ready to accept connections tcp
1:M 29 Dec 2026 18:04:50.936 # WARNING: Redis does not require authentication and is not protected by network restrictions. Redis will accept connections from any IP address on any network interface.
1:signal-handler (1798567492) Received SIGTERM scheduling shutdown...
1:M 29 Dec 2026 18:04:52.357 * User requested shutdown...
1:M 29 Dec 2026 18:04:52.357 * Saving the final RDB snapshot before exiting.
1:M 29 Dec 2026 18:04:52.359 * BGSAVE done, 0 keys saved, 0 keys skipped, 89 bytes written.
1:M 29 Dec 2026 18:04:52.417 * DB saved on disk
1:M 29 Dec 2026 18:04:52.417 # Redis is now ready to exit, bye bye...
[exit 0]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}}' c2`

```text
exited 0
[exit 0]
```

## `docker start c2`

```text
c2
[exit 0]
```

## `docker logs --tail 80 c2`

```text
Starting Redis Server
1:C 29 Dec 2026 18:04:55.100 * oO0OoO0OoO0Oo Redis is starting oO0OoO0OoO0Oo
1:C 29 Dec 2026 18:04:55.101 * Redis version=8.12.2, bits=64, commit=00000000, modified=1, pid=1, just started
1:C 29 Dec 2026 18:04:55.101 * Configuration loaded
1:M 29 Dec 2026 18:04:55.106 * monotonic clock: x86 linux, kernel clocksource is not 'tsc'
1:M 29 Dec 2026 18:04:55.107 * monotonic clock: POSIX clock_gettime
1:M 29 Dec 2026 18:04:55.111 * Running mode=standalone, port=6379.
1:M 29 Dec 2026 18:04:55.122 * <bf> RedisBloom version 8.12.0 (Git=unknown)
1:M 29 Dec 2026 18:04:55.122 * <bf> Registering configuration options: [
1:M 29 Dec 2026 18:04:55.123 * <bf> 	{ bf-error-rate       :      0.01 }
1:M 29 Dec 2026 18:04:55.123 * <bf> 	{ bf-initial-size     :       100 }
1:M 29 Dec 2026 18:04:55.123 * <bf> 	{ bf-expansion-factor :         2 }
1:M 29 Dec 2026 18:04:55.123 * <bf> 	{ cf-bucket-size      :         2 }
1:M 29 Dec 2026 18:04:55.123 * <bf> 	{ cf-initial-size     :      1024 }
1:M 29 Dec 2026 18:04:55.124 * <bf> 	{ cf-max-iterations   :        20 }
1:M 29 Dec 2026 18:04:55.124 * <bf> 	{ cf-expansion-factor :         1 }
1:M 29 Dec 2026 18:04:55.124 * <bf> 	{ cf-max-expansions   :        32 }
1:M 29 Dec 2026 18:04:55.125 * <bf> ]
1:M 29 Dec 2026 18:04:55.126 * Module 'bf' loaded from /usr/local/lib/redis/modules//redisbloom.so
1:M 29 Dec 2026 18:04:55.148 * <search> search-workers default: 2 (min of MAX_WORKER_THREADS=16 and CPU cores)
1:M 29 Dec 2026 18:04:55.149 * <search> Redis version found by RedisSearch : 8.12.2 - oss
1:M 29 Dec 2026 18:04:55.149 * <search> RediSearch version 8.12.1 (Git=)
1:M 29 Dec 2026 18:04:55.150 * <search> gc: ON, prefix min length: 2, min word length to stem: 4, prefix max expansions: 200, query timeout (ms): 500, timeout policy: return, oom policy: return, cursor read size: 1000, cursor max idle (ms): 300000, max doctable size: 1000000, max number of search results:  1000000, default scorer: BM25STD, 
1:M 29 Dec 2026 18:04:55.150 * <search> Initialized thread pools!
1:M 29 Dec 2026 18:04:55.154 * <search> Enabled workers threadpool of size 2
1:M 29 Dec 2026 18:04:55.156 * <search> Subscribe to config changes
1:M 29 Dec 2026 18:04:55.156 * <search> Subscribe to cluster slot migration events
1:M 29 Dec 2026 18:04:55.157 * <search> Subscribe to cluster topology change events
1:M 29 Dec 2026 18:04:55.157 * <search> Enabled role change notification
1:M 29 Dec 2026 18:04:55.158 * <search> Cluster configuration: AUTO partitions, type: 0, coordinator timeout: 0ms
1:M 29 Dec 2026 18:04:55.159 * Module 'search' loaded from /usr/local/lib/redis/modules//redisearch.so
1:M 29 Dec 2026 18:04:55.161 * <timeseries> RedisTimeSeries version 81200, git_sha=
1:M 29 Dec 2026 18:04:55.162 * <timeseries> Redis version found by RedisTimeSeries : 8.12.2 - oss
1:M 29 Dec 2026 18:04:55.162 * <timeseries> Registering configuration options: [
1:M 29 Dec 2026 18:04:55.162 * <timeseries> 	{ ts-compaction-policy   :              }
1:M 29 Dec 2026 18:04:55.162 * <timeseries> 	{ ts-num-threads         :            3 }
1:M 29 Dec 2026 18:04:55.162 * <timeseries> 	{ ts-libmr-protocol      :     INTERNAL }
1:M 29 Dec 2026 18:04:55.162 * <timeseries> 	{ ts-retention-policy    :            0 }
1:M 29 Dec 2026 18:04:55.162 * <timeseries> 	{ ts-duplicate-policy    :        block }
1:M 29 Dec 2026 18:04:55.162 * <timeseries> 	{ ts-chunk-size-bytes    :         4096 }
1:M 29 Dec 2026 18:04:55.162 * <timeseries> 	{ ts-encoding            :   compressed }
1:M 29 Dec 2026 18:04:55.162 * <timeseries> 	{ ts-ignore-max-time-diff:            0 }
1:M 29 Dec 2026 18:04:55.162 * <timeseries> 	{ ts-ignore-max-val-diff :     0.000000 }
1:M 29 Dec 2026 18:04:55.162 * <timeseries> 	{ ts-topology-events     :         true }
1:M 29 Dec 2026 18:04:55.162 * <timeseries> ]
1:M 29 Dec 2026 18:04:55.162 * <timeseries> Detected redis oss (cluster-enabled=no)
1:M 29 Dec 2026 18:04:55.163 * <timeseries> Subscribe to ASM events
1:M 29 Dec 2026 18:04:55.163 * <timeseries> Subscribe to topology changes events
1:M 29 Dec 2026 18:04:55.163 * <timeseries> Enabled diskless replication
1:M 29 Dec 2026 18:04:55.163 * Module 'timeseries' loaded from /usr/local/lib/redis/modules//redistimeseries.so
1:M 29 Dec 2026 18:04:55.164 * <ReJSON> Created new data type 'ReJSON-RL'
1:M 29 Dec 2026 18:04:55.165 * <ReJSON> version: 81200 git sha: unknown branch: unknown
1:M 29 Dec 2026 18:04:55.165 * <ReJSON> Exported RedisJSON_V1 API
1:M 29 Dec 2026 18:04:55.165 * <ReJSON> Exported RedisJSON_V2 API
1:M 29 Dec 2026 18:04:55.165 * <ReJSON> Exported RedisJSON_V3 API
1:M 29 Dec 2026 18:04:55.165 * <ReJSON> Exported RedisJSON_V4 API
1:M 29 Dec 2026 18:04:55.165 * <ReJSON> Exported RedisJSON_V5 API
1:M 29 Dec 2026 18:04:55.165 * <ReJSON> Exported RedisJSON_V6 API
1:M 29 Dec 2026 18:04:55.165 * <ReJSON> Exported RedisJSON_V7 API
1:M 29 Dec 2026 18:04:55.165 * <ReJSON> Exported RedisJSON_V8 API
1:M 29 Dec 2026 18:04:55.165 * <ReJSON> Exported RedisJSON_V9 API
1:M 29 Dec 2026 18:04:55.165 * <ReJSON> Exported RedisJSON_V10 API
1:M 29 Dec 2026 18:04:55.165 * <ReJSON> Enabled diskless replication
1:M 29 Dec 2026 18:04:55.165 * <ReJSON> Initialized shared string cache, thread safe: true.
1:M 29 Dec 2026 18:04:55.165 * Module 'ReJSON' loaded from /usr/local/lib/redis/modules//rejson.so
1:M 29 Dec 2026 18:04:55.165 * <search> Acquired RedisJSON_V10 API
1:M 29 Dec 2026 18:04:55.175 * Server initialized
1:M 29 Dec 2026 18:04:55.176 * <search> Changing workers threadpool size from 2 to 4
1:M 29 Dec 2026 18:04:55.197 * <search> LOAD start source=RDB_FILE sst=false disk=rebuild-from-keyspace
1:M 29 Dec 2026 18:04:55.219 * Loading RDB produced by version 8.12.2
1:M 29 Dec 2026 18:04:55.220 * RDB age 3 seconds
1:M 29 Dec 2026 18:04:55.220 * RDB memory usage when created 1.42 Mb
1:M 29 Dec 2026 18:04:55.220 * Done loading RDB, keys loaded: 0, keys expired: 0.
1:M 29 Dec 2026 18:04:55.221 * <search> Waiting for 0 queued jobs on 4 workers before resizing the workers threadpool
1:M 29 Dec 2026 18:04:55.222 * <search> Changing workers threadpool size from 4 to 2
1:M 29 Dec 2026 18:04:55.222 * <search> Scheduling config_reduce_threads_job to remove 2 threads ASAP
1:M 29 Dec 2026 18:04:55.222 * <search> LOAD end disk=rebuild-from-keyspace ok=true
1:M 29 Dec 2026 18:04:55.222 * DB loaded from disk: 0.047 seconds
1:M 29 Dec 2026 18:04:55.223 * Ready to accept connections tcp
1:M 29 Dec 2026 18:04:55.223 # WARNING: Redis does not require authentication and is not protected by network restrictions. Redis will accept connections from any IP address on any network interface.
[exit 0]
```

## `docker kill c2`

```text
c2
[exit 0]
```

## `docker logs --tail 8 c2`

```text
1:M 29 Dec 2026 18:04:57.952 * Done loading RDB, keys loaded: 0, keys expired: 0.
1:M 29 Dec 2026 18:04:57.952 * <search> Waiting for 0 queued jobs on 4 workers before resizing the workers threadpool
1:M 29 Dec 2026 18:04:57.952 * <search> Changing workers threadpool size from 4 to 2
1:M 29 Dec 2026 18:04:57.952 * <search> Scheduling config_reduce_threads_job to remove 2 threads ASAP
1:M 29 Dec 2026 18:04:57.952 * <search> LOAD end disk=rebuild-from-keyspace ok=true
1:M 29 Dec 2026 18:04:57.954 * DB loaded from disk: 0.006 seconds
1:M 29 Dec 2026 18:04:57.954 * Ready to accept connections tcp
1:M 29 Dec 2026 18:04:57.954 # WARNING: Redis does not require authentication and is not protected by network restrictions. Redis will accept connections from any IP address on any network interface.
[exit 0]
```

## `docker stop c3`

```text
c3
[exit 0]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}}' c3`

```text
exited 137
[exit 0]
```

## `docker logs --tail 4 c3`

```text
running bootstrap script ... ok
sh: line 0: locale: not found
2026-12-29 18:05:05.918 UTC [34] WARNING:  no usable system locales were found
performing post-bootstrap initialization ... 
[exit 0]
```

## `docker start c3`

```text
c3
[exit 0]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}}' c3`

```text
running 0
[exit 0]
```

## `docker logs --tail 12 c3`

```text
2026-12-29 18:05:21.764 UTC [1] LOG:  starting PostgreSQL 17.12 on x86_64-pc-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit
2026-12-29 18:05:21.764 UTC [1] LOG:  listening on IPv4 address "0.0.0.0", port 5432
2026-12-29 18:05:21.764 UTC [1] LOG:  listening on IPv6 address "::", port 5432
2026-12-29 18:05:21.807 UTC [1] LOG:  listening on Unix socket "/run/postgresql/.s.PGSQL.5432"
2026-12-29 18:05:21.943 UTC [28] LOG:  database system was interrupted; last known up at 2026-12-29 18:05:04 UTC
2026-12-29 18:05:22.126 UTC [28] LOG:  database system was not properly shut down; automatic recovery in progress
2026-12-29 18:05:22.132 UTC [28] LOG:  redo starts at 0/10B1DD8
2026-12-29 18:05:22.295 UTC [28] LOG:  invalid record length at 0/1462738: expected at least 24, got 0
2026-12-29 18:05:22.299 UTC [28] LOG:  redo done at 0/1462430 system usage: CPU: user: 0.10 s, system: 0.05 s, elapsed: 0.16 s
2026-12-29 18:05:22.380 UTC [26] LOG:  checkpoint starting: end-of-recovery immediate wait
2026-12-29 18:05:22.671 UTC [26] LOG:  checkpoint complete: wrote 462 buffers (2.8%); 0 WAL file(s) added, 0 removed, 0 recycled; write=0.057 s, sync=0.184 s, total=0.356 s; sync files=99, longest=0.016 s, average=0.002 s; distance=3778 kB, estimate=3778 kB; lsn=0/1462738, redo lsn=0/1462738
2026-12-29 18:05:22.695 UTC [1] LOG:  database system is ready to accept connections
[exit 0]
```

## `docker run -it --name c6 -e POSTGRES_PASSWORD=secret postgres`

```text
The files belonging to this database system will be owned by user "postgres".
This user must also own the server process.

The database cluster will be initialized with locale "en_US.utf8".
The default database encoding has accordingly been set to "UTF8".
The default text search configuration will be set to "english".

Data page checksums are enabled.

fixing permissions on existing directory /var/lib/postgresql/19/docker ... ok
creating subdirectories ... ok
selecting dynamic shared memory implementation ... posix
selecting default "max_connections" ... 100
selecting default "shared_buffers" ... 128MB
selecting default time zone ... Etc/UTC
creating configuration files ... ok
running bootstrap script ... ^Ccaught signal
initdb: removing contents of data directory "/var/lib/postgresql/19/docker"
[exit 1]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}}' c6`

```text
exited 1
[exit 0]
```

## `docker start c6`

```text
c6
[exit 0]
```

## `docker logs c6`

```text
The files belonging to this database system will be owned by user "postgres".
This user must also own the server process.

The database cluster will be initialized with locale "en_US.utf8".
The default database encoding has accordingly been set to "UTF8".
The default text search configuration will be set to "english".

Data page checksums are enabled.

fixing permissions on existing directory /var/lib/postgresql/19/docker ... ok
creating subdirectories ... ok
selecting dynamic shared memory implementation ... posix
selecting default "max_connections" ... 100
selecting default "shared_buffers" ... 128MB
selecting default time zone ... Etc/UTC
creating configuration files ... ok
running bootstrap script ... ^Ccaught signal
initdb: removing contents of data directory "/var/lib/postgresql/19/docker"
The files belonging to this database system will be owned by user "postgres".
This user must also own the server process.

The database cluster will be initialized with locale "en_US.utf8".
The default database encoding has accordingly been set to "UTF8".
The default text search configuration will be set to "english".

Data page checksums are enabled.

fixing permissions on existing directory /var/lib/postgresql/19/docker ... ok
creating subdirectories ... ok
selecting dynamic shared memory implementation ... posix
selecting default "max_connections" ... 100
selecting default "shared_buffers" ... 128MB
selecting default time zone ... Etc/UTC
creating configuration files ... ok
running bootstrap script ... ok
[exit 0]
```

## `docker run -it --name c4 -e POSTGRES_PASSWORD=secret postgres:17-alpine`

```text
The files belonging to this database system will be owned by user "postgres".
This user must also own the server process.

The database cluster will be initialized with locale "en_US.utf8".
The default database encoding has accordingly been set to "UTF8".
The default text search configuration will be set to "english".

Data page checksums are disabled.

fixing permissions on existing directory /var/lib/postgresql/data ... ok
creating subdirectories ... ok
selecting dynamic shared memory implementation ... posix
selecting default "max_connections" ... 100
selecting default "shared_buffers" ... 128MB
selecting default time zone ... UTC
creating configuration files ... ok
running bootstrap script ... ^Ccaught signal
initdb: removing contents of data directory "/var/lib/postgresql/data"
[exit 1]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}}' c4`

```text
exited 1
[exit 0]
```

## `docker start c4`

```text
c4
[exit 0]
```

## `docker logs c4`

```text
The files belonging to this database system will be owned by user "postgres".
This user must also own the server process.

The database cluster will be initialized with locale "en_US.utf8".
The default database encoding has accordingly been set to "UTF8".
The default text search configuration will be set to "english".

Data page checksums are disabled.

fixing permissions on existing directory /var/lib/postgresql/data ... ok
creating subdirectories ... ok
selecting dynamic shared memory implementation ... posix
selecting default "max_connections" ... 100
selecting default "shared_buffers" ... 128MB
selecting default time zone ... UTC
creating configuration files ... ok
running bootstrap script ... ^Ccaught signal
initdb: removing contents of data directory "/var/lib/postgresql/data"
The files belonging to this database system will be owned by user "postgres".
This user must also own the server process.

The database cluster will be initialized with locale "en_US.utf8".
The default database encoding has accordingly been set to "UTF8".
The default text search configuration will be set to "english".

Data page checksums are disabled.

fixing permissions on existing directory /var/lib/postgresql/data ... ok
creating subdirectories ... ok
selecting dynamic shared memory implementation ... posix
selecting default "max_connections" ... 100
selecting default "shared_buffers" ... 128MB
selecting default time zone ... UTC
creating configuration files ... ok
running bootstrap script ... ok
performing post-bootstrap initialization ... sh: line 0: locale: not found
2026-12-29 18:30:08.305 UTC [34] WARNING:  no usable system locales were found
[exit 0]
```

## `docker run --name c5 -e POSTGRES_PASSWORD=secret postgres:17-alpine`

```text
The files belonging to this database system will be owned by user "postgres".
This user must also own the server process.

The database cluster will be initialized with locale "en_US.utf8".
The default database encoding has accordingly been set to "UTF8".
The default text search configuration will be set to "english".

Data page checksums are disabled.

fixing permissions on existing directory /var/lib/postgresql/data ... ok
creating subdirectories ... ok
selecting dynamic shared memory implementation ... posix
selecting default "max_connections" ... 100
selecting default "shared_buffers" ... 128MB
selecting default time zone ... UTC
creating configuration files ... ok
running bootstrap script ... ok
performing post-bootstrap initialization ... sh: line 0: locale: not found
2026-12-29 18:05:37.140 UTC [35] WARNING:  no usable system locales were found
ok
syncing data to disk ... initdb: warning: enabling "trust" authentication for local connections
initdb: hint: You can change this by editing pg_hba.conf or using the option -A, or --auth-local and --auth-host, the next time you run initdb.
ok


Success. You can now start the database server using:

    pg_ctl -D /var/lib/postgresql/data -l logfile start

waiting for server to start....2026-12-29 18:05:44.847 UTC [41] LOG:  starting PostgreSQL 17.12 on x86_64-pc-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit
2026-12-29 18:05:44.863 UTC [41] LOG:  listening on Unix socket "/run/postgresql/.s.PGSQL.5432"
2026-12-29 18:05:44.963 UTC [44] LOG:  database system was shut down at 2026-12-29 18:05:41 UTC
2026-12-29 18:05:45.016 UTC [41] LOG:  database system is ready to accept connections
 done
server started

/usr/local/bin/docker-entrypoint.sh: ignoring /docker-entrypoint-initdb.d/*

waiting for server to shut down....2026-12-29 18:05:45.228 UTC [41] LOG:  received fast shutdown request
2026-12-29 18:05:45.238 UTC [41] LOG:  aborting any active transactions
2026-12-29 18:05:45.266 UTC [41] LOG:  background worker "logical replication launcher" (PID 47) exited with exit code 1
2026-12-29 18:05:45.273 UTC [42] LOG:  shutting down
2026-12-29 18:05:45.286 UTC [42] LOG:  checkpoint starting: shutdown immediate
2026-12-29 18:05:45.405 UTC [42] LOG:  checkpoint complete: wrote 3 buffers (0.0%); 0 WAL file(s) added, 0 removed, 0 recycled; write=0.040 s, sync=0.012 s, total=0.132 s; sync files=2, longest=0.009 s, average=0.006 s; distance=0 kB, estimate=0 kB; lsn=0/1505EE8, redo lsn=0/1505EE8
2026-12-29 18:05:45.432 UTC [41] LOG:  database system is shut down
 done
server stopped

PostgreSQL init process complete; ready for start up.

2026-12-29 18:05:45.623 UTC [1] LOG:  starting PostgreSQL 17.12 on x86_64-pc-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit
2026-12-29 18:05:45.624 UTC [1] LOG:  listening on IPv4 address "0.0.0.0", port 5432
2026-12-29 18:05:45.624 UTC [1] LOG:  listening on IPv6 address "::", port 5432
2026-12-29 18:05:45.642 UTC [1] LOG:  listening on Unix socket "/run/postgresql/.s.PGSQL.5432"
2026-12-29 18:05:45.673 UTC [55] LOG:  database system was shut down at 2026-12-29 18:05:45 UTC
2026-12-29 18:05:45.701 UTC [1] LOG:  database system is ready to accept connections
[exit -9][driver: time limit]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}}' c5`

```text
running 0
[exit 0]
```

# Ctrl+C

## `docker run -it --name itintalpine alpine`

```text
/ # ^[[6n^C

/ # ^[[6necho $?
130
/ # ^[[6necho half^C

/ # ^[[6necho $?
130
/ # ^[[6nsleep 20
^C
/ # ^[[6necho $?
130
/ # ^[[6nexit
[exit 0]
```

## `docker ps -a --filter name=itintalpine --format '{{.Names}} {{.Status}}'`

```text
itintalpine Exited (0) 2 seconds ago
[exit 0]
```

## `docker run -it --name itintbusybox busybox`

```text
/ # ^C

/ # echo $?
130
/ # echo half^C

/ # echo $?
130
/ # sleep 20
^C
/ # echo $?
130
/ # exit
[exit 0]
```

## `docker ps -a --filter name=itintbusybox --format '{{.Names}} {{.Status}}'`

```text
itintbusybox Exited (0) 1 second ago
[exit 0]
```

## `docker run -it --name itintubuntu ubuntu`

```text
^[[?2004h^[]0;root@30d3ae25e8e2: /^Groot@30d3ae25e8e2:/# ^C^[[?2004l^M^[[?2004h^[[?2004l^M
^[[?2004h^[]0;root@30d3ae25e8e2: /^Groot@30d3ae25e8e2:/# echo $?
^[[?2004l^M130
^[[?2004h^[]0;root@30d3ae25e8e2: /^Groot@30d3ae25e8e2:/# echo half^C^[[?2004l^M^[[?2004h^[[?2004l^M
^[[?2004h^[]0;root@30d3ae25e8e2: /^Groot@30d3ae25e8e2:/# echo $?
^[[?2004l^M130
^[[?2004h^[]0;root@30d3ae25e8e2: /^Groot@30d3ae25e8e2:/# sleep 20
^[[?2004l^M^C
^[[?2004h^[]0;root@30d3ae25e8e2: /^Groot@30d3ae25e8e2:/# echo $?
^[[?2004l^M130
^[[?2004h^[]0;root@30d3ae25e8e2: /^Groot@30d3ae25e8e2:/# exit
^[[?2004l^Mexit
[exit 0]
```

## `docker ps -a --filter name=itintubuntu --format '{{.Names}} {{.Status}}'`

```text
itintubuntu Exited (0) 1 second ago
[exit 0]
```

## `docker run --name fgnginx nginx:alpine`

```text
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: Getting the checksum of /etc/nginx/conf.d/default.conf
10-listen-on-ipv6-by-default.sh: info: Enabled listen on IPv6 in /etc/nginx/conf.d/default.conf
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2026/12/29 17:52:43 [notice] 1#1: using the "epoll" event method
2026/12/29 17:52:43 [notice] 1#1: nginx/1.31.11
2026/12/29 17:52:43 [notice] 1#1: built by gcc 15.2.0 (Alpine 15.2.0) 
2026/12/29 17:52:43 [notice] 1#1: OS: Linux 6.18.58.1-microsoft-standard-WSL2
2026/12/29 17:52:43 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1048576:1048576
2026/12/29 17:52:43 [notice] 1#1: start worker processes
2026/12/29 17:52:43 [notice] 1#1: start worker process 31
2026/12/29 17:52:43 [notice] 1#1: start worker process 32
2026/12/29 17:52:45 [notice] 1#1: signal 2 (SIGINT) received, exiting
2026/12/29 17:52:45 [notice] 31#31: exiting
2026/12/29 17:52:45 [notice] 32#32: exiting
2026/12/29 17:52:45 [notice] 31#31: exit
2026/12/29 17:52:45 [notice] 32#32: exit
2026/12/29 17:52:45 [notice] 1#1: signal 14 (SIGALRM) received
2026/12/29 17:52:45 [notice] 1#1: signal 17 (SIGCHLD) received from 31
2026/12/29 17:52:45 [notice] 1#1: worker process 31 exited with code 0
2026/12/29 17:52:45 [notice] 1#1: signal 29 (SIGIO) received
2026/12/29 17:52:45 [notice] 1#1: signal 17 (SIGCHLD) received from 32
2026/12/29 17:52:45 [notice] 1#1: worker process 32 exited with code 0
2026/12/29 17:52:45 [notice] 1#1: exit
[exit 0]
```

## `docker ps -a --filter name=^fgnginx$ --format '{{.Names}} {{.Status}}'`

```text
fgnginx Up 5 seconds
[exit 0]
```

## `docker run -it --name itnginx nginx:alpine`

```text
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: Getting the checksum of /etc/nginx/conf.d/default.conf
10-listen-on-ipv6-by-default.sh: info: Enabled listen on IPv6 in /etc/nginx/conf.d/default.conf
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2026/12/29 17:52:55 [notice] 1#1: using the "epoll" event method
2026/12/29 17:52:55 [notice] 1#1: nginx/1.31.11
2026/12/29 17:52:55 [notice] 1#1: built by gcc 15.2.0 (Alpine 15.2.0) 
2026/12/29 17:52:55 [notice] 1#1: OS: Linux 6.18.58.1-microsoft-standard-WSL2
2026/12/29 17:52:55 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1048576:1048576
2026/12/29 17:52:55 [notice] 1#1: start worker processes
2026/12/29 17:52:55 [notice] 1#1: start worker process 29
2026/12/29 17:52:55 [notice] 1#1: start worker process 30
^C2026/12/29 17:52:57 [notice] 29#29: signal 2 (SIGINT) received, exiting
2026/12/29 17:52:57 [notice] 29#29: exiting
2026/12/29 17:52:57 [notice] 30#30: signal 2 (SIGINT) received, exiting
2026/12/29 17:52:57 [notice] 30#30: exiting
2026/12/29 17:52:57 [notice] 29#29: exit
2026/12/29 17:52:57 [notice] 30#30: exit
2026/12/29 17:52:57 [notice] 1#1: signal 2 (SIGINT) received, exiting
2026/12/29 17:52:57 [notice] 1#1: signal 17 (SIGCHLD) received from 29
2026/12/29 17:52:57 [notice] 1#1: worker process 29 exited with code 0
2026/12/29 17:52:57 [notice] 1#1: worker process 30 exited with code 0
2026/12/29 17:52:57 [notice] 1#1: exit
[exit 0]
```

## `docker ps -a --filter name=^itnginx$ --format '{{.Names}} {{.Status}}'`

```text
itnginx Exited (0) Less than a second ago
[exit 0]
```

## `docker run --name fgnginxlatest nginx`

```text
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: Getting the checksum of /etc/nginx/conf.d/default.conf
10-listen-on-ipv6-by-default.sh: info: Enabled listen on IPv6 in /etc/nginx/conf.d/default.conf
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2026/12/29 17:52:59 [notice] 1#1: using the "epoll" event method
2026/12/29 17:52:59 [notice] 1#1: nginx/1.31.11
2026/12/29 17:52:59 [notice] 1#1: built by gcc 14.2.0 (Debian 14.2.0-19) 
2026/12/29 17:52:59 [notice] 1#1: OS: Linux 6.18.58.1-microsoft-standard-WSL2
2026/12/29 17:52:59 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1048576:1048576
2026/12/29 17:52:59 [notice] 1#1: start worker processes
2026/12/29 17:52:59 [notice] 1#1: start worker process 30
2026/12/29 17:52:59 [notice] 1#1: start worker process 31
2026/12/29 17:53:02 [notice] 1#1: signal 2 (SIGINT) received, exiting
2026/12/29 17:53:02 [notice] 30#30: exiting
2026/12/29 17:53:02 [notice] 30#30: exit
2026/12/29 17:53:02 [notice] 31#31: exiting
2026/12/29 17:53:02 [notice] 31#31: exit
2026/12/29 17:53:02 [notice] 1#1: signal 17 (SIGCHLD) received from 31
2026/12/29 17:53:02 [notice] 1#1: worker process 30 exited with code 0
2026/12/29 17:53:02 [notice] 1#1: worker process 31 exited with code 0
2026/12/29 17:53:02 [notice] 1#1: exit
[exit 0]
```

## `docker ps -a --filter name=^fgnginxlatest$ --format '{{.Names}} {{.Status}}'`

```text
fgnginxlatest Exited (0) 1 second ago
[exit 0]
```

## `docker run -it --name itnginxlatest nginx`

```text
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: Getting the checksum of /etc/nginx/conf.d/default.conf
10-listen-on-ipv6-by-default.sh: info: Enabled listen on IPv6 in /etc/nginx/conf.d/default.conf
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2026/12/29 17:53:05 [notice] 1#1: using the "epoll" event method
2026/12/29 17:53:05 [notice] 1#1: nginx/1.31.11
2026/12/29 17:53:05 [notice] 1#1: built by gcc 14.2.0 (Debian 14.2.0-19) 
2026/12/29 17:53:05 [notice] 1#1: OS: Linux 6.18.58.1-microsoft-standard-WSL2
2026/12/29 17:53:05 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1048576:1048576
2026/12/29 17:53:05 [notice] 1#1: start worker processes
2026/12/29 17:53:05 [notice] 1#1: start worker process 30
2026/12/29 17:53:05 [notice] 1#1: start worker process 31
^C2026/12/29 17:53:06 [notice] 30#30: signal 2 (SIGINT) received, exiting
2026/12/29 17:53:06 [notice] 30#30: exiting
2026/12/29 17:53:06 [notice] 30#30: exit
2026/12/29 17:53:06 [notice] 1#1: signal 2 (SIGINT) received, exiting
2026/12/29 17:53:06 [notice] 31#31: signal 2 (SIGINT) received, exiting
2026/12/29 17:53:06 [notice] 31#31: exiting
2026/12/29 17:53:06 [notice] 31#31: exit
2026/12/29 17:53:06 [notice] 1#1: signal 17 (SIGCHLD) received from 30
2026/12/29 17:53:06 [notice] 1#1: worker process 30 exited with code 0
2026/12/29 17:53:06 [notice] 1#1: signal 29 (SIGIO) received
2026/12/29 17:53:06 [notice] 1#1: signal 17 (SIGCHLD) received from 31
2026/12/29 17:53:06 [notice] 1#1: worker process 31 exited with code 0
2026/12/29 17:53:06 [notice] 1#1: exit
[exit 0]
```

## `docker ps -a --filter name=^itnginxlatest$ --format '{{.Names}} {{.Status}}'`

```text
itnginxlatest Up 4 seconds
[exit 0]
```

## `docker run --name fgredis redis:alpine`

```text
Starting Redis Server
1:C 29 Dec 2026 17:53:11.318 * oO0OoO0OoO0Oo Redis is starting oO0OoO0OoO0Oo
1:C 29 Dec 2026 17:53:11.319 * Redis version=8.12.2, bits=64, commit=00000000, modified=1, pid=1, just started
1:C 29 Dec 2026 17:53:11.319 * Configuration loaded
1:M 29 Dec 2026 17:53:11.323 * monotonic clock: x86 linux, kernel clocksource is not 'tsc'
1:M 29 Dec 2026 17:53:11.323 * monotonic clock: POSIX clock_gettime
1:M 29 Dec 2026 17:53:11.326 * Running mode=standalone, port=6379.
1:M 29 Dec 2026 17:53:11.333 * <bf> RedisBloom version 8.12.0 (Git=unknown)
1:M 29 Dec 2026 17:53:11.333 * <bf> Registering configuration options: [
1:M 29 Dec 2026 17:53:11.333 * <bf> 	{ bf-error-rate       :      0.01 }
1:M 29 Dec 2026 17:53:11.333 * <bf> 	{ bf-initial-size     :       100 }
1:M 29 Dec 2026 17:53:11.333 * <bf> 	{ bf-expansion-factor :         2 }
1:M 29 Dec 2026 17:53:11.333 * <bf> 	{ cf-bucket-size      :         2 }
1:M 29 Dec 2026 17:53:11.333 * <bf> 	{ cf-initial-size     :      1024 }
1:M 29 Dec 2026 17:53:11.333 * <bf> 	{ cf-max-iterations   :        20 }
1:M 29 Dec 2026 17:53:11.333 * <bf> 	{ cf-expansion-factor :         1 }
1:M 29 Dec 2026 17:53:11.333 * <bf> 	{ cf-max-expansions   :        32 }
1:M 29 Dec 2026 17:53:11.333 * <bf> ]
1:M 29 Dec 2026 17:53:11.338 * Module 'bf' loaded from /usr/local/lib/redis/modules//redisbloom.so
1:M 29 Dec 2026 17:53:11.475 * <search> search-workers default: 2 (min of MAX_WORKER_THREADS=16 and CPU cores)
1:M 29 Dec 2026 17:53:11.475 * <search> Redis version found by RedisSearch : 8.12.2 - oss
1:M 29 Dec 2026 17:53:11.476 * <search> RediSearch version 8.12.1 (Git=)
1:M 29 Dec 2026 17:53:11.476 * <search> gc: ON, prefix min length: 2, min word length to stem: 4, prefix max expansions: 200, query timeout (ms): 500, timeout policy: return, oom policy: return, cursor read size: 1000, cursor max idle (ms): 300000, max doctable size: 1000000, max number of search results:  1000000, default scorer: BM25STD, 
1:M 29 Dec 2026 17:53:11.476 * <search> Initialized thread pools!
1:M 29 Dec 2026 17:53:11.476 * <search> Enabled workers threadpool of size 2
1:M 29 Dec 2026 17:53:11.476 * <search> Subscribe to config changes
1:M 29 Dec 2026 17:53:11.476 * <search> Subscribe to cluster slot migration events
1:M 29 Dec 2026 17:53:11.476 * <search> Subscribe to cluster topology change events
1:M 29 Dec 2026 17:53:11.476 * <search> Enabled role change notification
1:M 29 Dec 2026 17:53:11.478 * <search> Cluster configuration: AUTO partitions, type: 0, coordinator timeout: 0ms
1:M 29 Dec 2026 17:53:11.480 * Module 'search' loaded from /usr/local/lib/redis/modules//redisearch.so
1:M 29 Dec 2026 17:53:11.491 * <timeseries> RedisTimeSeries version 81200, git_sha=
1:M 29 Dec 2026 17:53:11.491 * <timeseries> Redis version found by RedisTimeSeries : 8.12.2 - oss
1:M 29 Dec 2026 17:53:11.491 * <timeseries> Registering configuration options: [
1:M 29 Dec 2026 17:53:11.491 * <timeseries> 	{ ts-compaction-policy   :              }
1:M 29 Dec 2026 17:53:11.491 * <timeseries> 	{ ts-num-threads         :            3 }
1:M 29 Dec 2026 17:53:11.491 * <timeseries> 	{ ts-libmr-protocol      :     INTERNAL }
1:M 29 Dec 2026 17:53:11.491 * <timeseries> 	{ ts-retention-policy    :            0 }
1:M 29 Dec 2026 17:53:11.491 * <timeseries> 	{ ts-duplicate-policy    :        block }
1:M 29 Dec 2026 17:53:11.491 * <timeseries> 	{ ts-chunk-size-bytes    :         4096 }
1:M 29 Dec 2026 17:53:11.491 * <timeseries> 	{ ts-encoding            :   compressed }
1:M 29 Dec 2026 17:53:11.491 * <timeseries> 	{ ts-ignore-max-time-diff:            0 }
1:M 29 Dec 2026 17:53:11.491 * <timeseries> 	{ ts-ignore-max-val-diff :     0.000000 }
1:M 29 Dec 2026 17:53:11.491 * <timeseries> 	{ ts-topology-events     :         true }
1:M 29 Dec 2026 17:53:11.491 * <timeseries> ]
1:M 29 Dec 2026 17:53:11.491 * <timeseries> Detected redis oss (cluster-enabled=no)
1:M 29 Dec 2026 17:53:11.492 * <timeseries> Subscribe to ASM events
1:M 29 Dec 2026 17:53:11.492 * <timeseries> Subscribe to topology changes events
1:M 29 Dec 2026 17:53:11.492 * <timeseries> Enabled diskless replication
1:M 29 Dec 2026 17:53:11.492 * Module 'timeseries' loaded from /usr/local/lib/redis/modules//redistimeseries.so
1:M 29 Dec 2026 17:53:11.557 * <ReJSON> Created new data type 'ReJSON-RL'
1:M 29 Dec 2026 17:53:11.558 * <ReJSON> version: 81200 git sha: unknown branch: unknown
1:M 29 Dec 2026 17:53:11.558 * <ReJSON> Exported RedisJSON_V1 API
1:M 29 Dec 2026 17:53:11.558 * <ReJSON> Exported RedisJSON_V2 API
1:M 29 Dec 2026 17:53:11.558 * <ReJSON> Exported RedisJSON_V3 API
1:M 29 Dec 2026 17:53:11.558 * <ReJSON> Exported RedisJSON_V4 API
1:M 29 Dec 2026 17:53:11.558 * <ReJSON> Exported RedisJSON_V5 API
1:M 29 Dec 2026 17:53:11.558 * <ReJSON> Exported RedisJSON_V6 API
1:M 29 Dec 2026 17:53:11.558 * <ReJSON> Exported RedisJSON_V7 API
1:M 29 Dec 2026 17:53:11.558 * <ReJSON> Exported RedisJSON_V8 API
1:M 29 Dec 2026 17:53:11.558 * <ReJSON> Exported RedisJSON_V9 API
1:M 29 Dec 2026 17:53:11.558 * <ReJSON> Exported RedisJSON_V10 API
1:M 29 Dec 2026 17:53:11.558 * <ReJSON> Enabled diskless replication
1:M 29 Dec 2026 17:53:11.558 * <ReJSON> Initialized shared string cache, thread safe: true.
1:M 29 Dec 2026 17:53:11.558 * Module 'ReJSON' loaded from /usr/local/lib/redis/modules//rejson.so
1:M 29 Dec 2026 17:53:11.558 * <search> Acquired RedisJSON_V10 API
1:M 29 Dec 2026 17:53:11.559 * Server initialized
1:M 29 Dec 2026 17:53:11.560 * Ready to accept connections tcp
1:M 29 Dec 2026 17:53:11.560 # WARNING: Redis does not require authentication and is not protected by network restrictions. Redis will accept connections from any IP address on any network interface.
1:signal-handler (1798566793) Received SIGINT scheduling shutdown...
1:M 29 Dec 2026 17:53:13.393 * User requested shutdown...
1:M 29 Dec 2026 17:53:13.393 * Saving the final RDB snapshot before exiting.
1:M 29 Dec 2026 17:53:13.395 * BGSAVE done, 0 keys saved, 0 keys skipped, 89 bytes written.
1:M 29 Dec 2026 17:53:13.428 * DB saved on disk
1:M 29 Dec 2026 17:53:13.428 # Redis is now ready to exit, bye bye...
[exit 0]
```

## `docker ps -a --filter name=^fgredis$ --format '{{.Names}} {{.Status}}'`

```text
fgredis Exited (0) Less than a second ago
[exit 0]
```

## `docker run -it --name itredis redis:alpine`

```text
Starting Redis Server
1:C 29 Dec 2026 17:53:15.479 * oO0OoO0OoO0Oo Redis is starting oO0OoO0OoO0Oo
1:C 29 Dec 2026 17:53:15.479 * Redis version=8.12.2, bits=64, commit=00000000, modified=1, pid=1, just started
1:C 29 Dec 2026 17:53:15.479 * Configuration loaded
1:M 29 Dec 2026 17:53:15.481 * monotonic clock: x86 linux, kernel clocksource is not 'tsc'
1:M 29 Dec 2026 17:53:15.481 * monotonic clock: POSIX clock_gettime
                _._                                                  
           _.-``__ ''-._                                             
      _.-``    `.  `_.  ''-._           Redis Open Source            
  .-`` .-```.  ```\/    _.,_ ''-._      8.12.2 (00000000/1) 64 bit
 (    '      ,       .-`  | `,    )     Running in standalone mode
 |`-._`-...-` __...-.``-._|'` _.-'|     Port: 6379
 |    `-._   `._    /     _.-'    |     PID: 1
  `-._    `-._  `-./  _.-'    _.-'                                   
 |`-._`-._    `-.__.-'    _.-'_.-'|                                  
 |    `-._`-._        _.-'_.-'    |           https://redis.io       
  `-._    `-._`-.__.-'_.-'    _.-'                                   
 |`-._`-._    `-.__.-'    _.-'_.-'|                                  
 |    `-._`-._        _.-'_.-'    |                                  
  `-._    `-._`-.__.-'_.-'    _.-'                                   
      `-._    `-.__.-'    _.-'                                       
          `-._        _.-'                                           
              `-.__.-'                                               

1:M 29 Dec 2026 17:53:15.488 * <bf> RedisBloom version 8.12.0 (Git=unknown)
1:M 29 Dec 2026 17:53:15.488 * <bf> Registering configuration options: [
1:M 29 Dec 2026 17:53:15.488 * <bf> 	{ bf-error-rate       :      0.01 }
1:M 29 Dec 2026 17:53:15.488 * <bf> 	{ bf-initial-size     :       100 }
1:M 29 Dec 2026 17:53:15.488 * <bf> 	{ bf-expansion-factor :         2 }
1:M 29 Dec 2026 17:53:15.488 * <bf> 	{ cf-bucket-size      :         2 }
1:M 29 Dec 2026 17:53:15.488 * <bf> 	{ cf-initial-size     :      1024 }
1:M 29 Dec 2026 17:53:15.488 * <bf> 	{ cf-max-iterations   :        20 }
1:M 29 Dec 2026 17:53:15.488 * <bf> 	{ cf-expansion-factor :         1 }
1:M 29 Dec 2026 17:53:15.488 * <bf> 	{ cf-max-expansions   :        32 }
1:M 29 Dec 2026 17:53:15.488 * <bf> ]
1:M 29 Dec 2026 17:53:15.489 * Module 'bf' loaded from /usr/local/lib/redis/modules//redisbloom.so
1:M 29 Dec 2026 17:53:15.521 * <search> search-workers default: 2 (min of MAX_WORKER_THREADS=16 and CPU cores)
1:M 29 Dec 2026 17:53:15.522 * <search> Redis version found by RedisSearch : 8.12.2 - oss
1:M 29 Dec 2026 17:53:15.522 * <search> RediSearch version 8.12.1 (Git=)
1:M 29 Dec 2026 17:53:15.522 * <search> gc: ON, prefix min length: 2, min word length to stem: 4, prefix max expansions: 200, query timeout (ms): 500, timeout policy: return, oom policy: return, cursor read size: 1000, cursor max idle (ms): 300000, max doctable size: 1000000, max number of search results:  1000000, default scorer: BM25STD, 
1:M 29 Dec 2026 17:53:15.522 * <search> Initialized thread pools!
1:M 29 Dec 2026 17:53:15.522 * <search> Enabled workers threadpool of size 2
1:M 29 Dec 2026 17:53:15.522 * <search> Subscribe to config changes
1:M 29 Dec 2026 17:53:15.522 * <search> Subscribe to cluster slot migration events
1:M 29 Dec 2026 17:53:15.522 * <search> Subscribe to cluster topology change events
1:M 29 Dec 2026 17:53:15.522 * <search> Enabled role change notification
1:M 29 Dec 2026 17:53:15.523 * <search> Cluster configuration: AUTO partitions, type: 0, coordinator timeout: 0ms
1:M 29 Dec 2026 17:53:15.524 * Module 'search' loaded from /usr/local/lib/redis/modules//redisearch.so
1:M 29 Dec 2026 17:53:15.525 * <timeseries> RedisTimeSeries version 81200, git_sha=
1:M 29 Dec 2026 17:53:15.525 * <timeseries> Redis version found by RedisTimeSeries : 8.12.2 - oss
1:M 29 Dec 2026 17:53:15.525 * <timeseries> Registering configuration options: [
1:M 29 Dec 2026 17:53:15.525 * <timeseries> 	{ ts-compaction-policy   :              }
1:M 29 Dec 2026 17:53:15.525 * <timeseries> 	{ ts-num-threads         :            3 }
1:M 29 Dec 2026 17:53:15.525 * <timeseries> 	{ ts-libmr-protocol      :     INTERNAL }
1:M 29 Dec 2026 17:53:15.525 * <timeseries> 	{ ts-retention-policy    :            0 }
1:M 29 Dec 2026 17:53:15.525 * <timeseries> 	{ ts-duplicate-policy    :        block }
1:M 29 Dec 2026 17:53:15.525 * <timeseries> 	{ ts-chunk-size-bytes    :         4096 }
1:M 29 Dec 2026 17:53:15.525 * <timeseries> 	{ ts-encoding            :   compressed }
1:M 29 Dec 2026 17:53:15.525 * <timeseries> 	{ ts-ignore-max-time-diff:            0 }
1:M 29 Dec 2026 17:53:15.525 * <timeseries> 	{ ts-ignore-max-val-diff :     0.000000 }
1:M 29 Dec 2026 17:53:15.525 * <timeseries> 	{ ts-topology-events     :         true }
1:M 29 Dec 2026 17:53:15.525 * <timeseries> ]
1:M 29 Dec 2026 17:53:15.525 * <timeseries> Detected redis oss (cluster-enabled=no)
1:M 29 Dec 2026 17:53:15.537 * <timeseries> Subscribe to ASM events
1:M 29 Dec 2026 17:53:15.537 * <timeseries> Subscribe to topology changes events
1:M 29 Dec 2026 17:53:15.537 * <timeseries> Enabled diskless replication
1:M 29 Dec 2026 17:53:15.537 * Module 'timeseries' loaded from /usr/local/lib/redis/modules//redistimeseries.so
1:M 29 Dec 2026 17:53:15.539 * <ReJSON> Created new data type 'ReJSON-RL'
1:M 29 Dec 2026 17:53:15.539 * <ReJSON> version: 81200 git sha: unknown branch: unknown
1:M 29 Dec 2026 17:53:15.539 * <ReJSON> Exported RedisJSON_V1 API
1:M 29 Dec 2026 17:53:15.539 * <ReJSON> Exported RedisJSON_V2 API
1:M 29 Dec 2026 17:53:15.539 * <ReJSON> Exported RedisJSON_V3 API
1:M 29 Dec 2026 17:53:15.539 * <ReJSON> Exported RedisJSON_V4 API
1:M 29 Dec 2026 17:53:15.539 * <ReJSON> Exported RedisJSON_V5 API
1:M 29 Dec 2026 17:53:15.539 * <ReJSON> Exported RedisJSON_V6 API
1:M 29 Dec 2026 17:53:15.539 * <ReJSON> Exported RedisJSON_V7 API
1:M 29 Dec 2026 17:53:15.539 * <ReJSON> Exported RedisJSON_V8 API
1:M 29 Dec 2026 17:53:15.539 * <ReJSON> Exported RedisJSON_V9 API
1:M 29 Dec 2026 17:53:15.539 * <ReJSON> Exported RedisJSON_V10 API
1:M 29 Dec 2026 17:53:15.539 * <ReJSON> Enabled diskless replication
1:M 29 Dec 2026 17:53:15.540 * <ReJSON> Initialized shared string cache, thread safe: true.
1:M 29 Dec 2026 17:53:15.540 * Module 'ReJSON' loaded from /usr/local/lib/redis/modules//rejson.so
1:M 29 Dec 2026 17:53:15.540 * <search> Acquired RedisJSON_V10 API
1:M 29 Dec 2026 17:53:15.541 * Server initialized
1:M 29 Dec 2026 17:53:15.541 * Ready to accept connections tcp
1:M 29 Dec 2026 17:53:15.541 # WARNING: Redis does not require authentication and is not protected by network restrictions. Redis will accept connections from any IP address on any network interface.
^C1:signal-handler (1798566797) Received SIGINT scheduling shutdown...
1:M 29 Dec 2026 17:53:17.155 * User requested shutdown...
1:M 29 Dec 2026 17:53:17.155 * Saving the final RDB snapshot before exiting.
1:M 29 Dec 2026 17:53:17.157 * BGSAVE done, 0 keys saved, 0 keys skipped, 89 bytes written.
1:M 29 Dec 2026 17:53:17.193 * DB saved on disk
1:M 29 Dec 2026 17:53:17.193 # Redis is now ready to exit, bye bye...
[exit 0]
```

## `docker ps -a --filter name=^itredis$ --format '{{.Names}} {{.Status}}'`

```text
itredis Exited (0) Less than a second ago
[exit 0]
```

## `docker run --name fgredislatest redis`

```text
Starting Redis Server
1:C 29 Dec 2026 17:53:19.038 * oO0OoO0OoO0Oo Redis is starting oO0OoO0OoO0Oo
1:C 29 Dec 2026 17:53:19.038 * Redis version=8.12.2, bits=64, commit=00000000, modified=1, pid=1, just started
1:C 29 Dec 2026 17:53:19.038 * Configuration loaded
1:M 29 Dec 2026 17:53:19.039 * monotonic clock: x86 linux, kernel clocksource is not 'tsc'
1:M 29 Dec 2026 17:53:19.040 * monotonic clock: POSIX clock_gettime
1:M 29 Dec 2026 17:53:19.046 * Running mode=standalone, port=6379.
1:M 29 Dec 2026 17:53:19.048 * <bf> RedisBloom version 8.12.0 (Git=unknown)
1:M 29 Dec 2026 17:53:19.048 * <bf> Registering configuration options: [
1:M 29 Dec 2026 17:53:19.048 * <bf> 	{ bf-error-rate       :      0.01 }
1:M 29 Dec 2026 17:53:19.048 * <bf> 	{ bf-initial-size     :       100 }
1:M 29 Dec 2026 17:53:19.048 * <bf> 	{ bf-expansion-factor :         2 }
1:M 29 Dec 2026 17:53:19.048 * <bf> 	{ cf-bucket-size      :         2 }
1:M 29 Dec 2026 17:53:19.048 * <bf> 	{ cf-initial-size     :      1024 }
1:M 29 Dec 2026 17:53:19.048 * <bf> 	{ cf-max-iterations   :        20 }
1:M 29 Dec 2026 17:53:19.048 * <bf> 	{ cf-expansion-factor :         1 }
1:M 29 Dec 2026 17:53:19.048 * <bf> 	{ cf-max-expansions   :        32 }
1:M 29 Dec 2026 17:53:19.048 * <bf> ]
1:M 29 Dec 2026 17:53:19.049 * Module 'bf' loaded from /usr/local/lib/redis/modules//redisbloom.so
1:M 29 Dec 2026 17:53:19.067 * <search> search-workers default: 2 (min of MAX_WORKER_THREADS=16 and CPU cores)
1:M 29 Dec 2026 17:53:19.067 * <search> Redis version found by RedisSearch : 8.12.2 - oss
1:M 29 Dec 2026 17:53:19.067 * <search> RediSearch version 8.12.1 (Git=)
1:M 29 Dec 2026 17:53:19.068 * <search> gc: ON, prefix min length: 2, min word length to stem: 4, prefix max expansions: 200, query timeout (ms): 500, timeout policy: return, oom policy: return, cursor read size: 1000, cursor max idle (ms): 300000, max doctable size: 1000000, max number of search results:  1000000, default scorer: BM25STD, 
1:M 29 Dec 2026 17:53:19.068 * <search> Initialized thread pools!
1:M 29 Dec 2026 17:53:19.068 * <search> Enabled workers threadpool of size 2
1:M 29 Dec 2026 17:53:19.068 * <search> Subscribe to config changes
1:M 29 Dec 2026 17:53:19.068 * <search> Subscribe to cluster slot migration events
1:M 29 Dec 2026 17:53:19.068 * <search> Subscribe to cluster topology change events
1:M 29 Dec 2026 17:53:19.068 * <search> Enabled role change notification
1:M 29 Dec 2026 17:53:19.069 * <search> Cluster configuration: AUTO partitions, type: 0, coordinator timeout: 0ms
1:M 29 Dec 2026 17:53:19.070 * Module 'search' loaded from /usr/local/lib/redis/modules//redisearch.so
1:M 29 Dec 2026 17:53:19.073 * <timeseries> RedisTimeSeries version 81200, git_sha=
1:M 29 Dec 2026 17:53:19.073 * <timeseries> Redis version found by RedisTimeSeries : 8.12.2 - oss
1:M 29 Dec 2026 17:53:19.073 * <timeseries> Registering configuration options: [
1:M 29 Dec 2026 17:53:19.073 * <timeseries> 	{ ts-compaction-policy   :              }
1:M 29 Dec 2026 17:53:19.073 * <timeseries> 	{ ts-num-threads         :            3 }
1:M 29 Dec 2026 17:53:19.073 * <timeseries> 	{ ts-libmr-protocol      :     INTERNAL }
1:M 29 Dec 2026 17:53:19.073 * <timeseries> 	{ ts-retention-policy    :            0 }
1:M 29 Dec 2026 17:53:19.073 * <timeseries> 	{ ts-duplicate-policy    :        block }
1:M 29 Dec 2026 17:53:19.073 * <timeseries> 	{ ts-chunk-size-bytes    :         4096 }
1:M 29 Dec 2026 17:53:19.073 * <timeseries> 	{ ts-encoding            :   compressed }
1:M 29 Dec 2026 17:53:19.073 * <timeseries> 	{ ts-ignore-max-time-diff:            0 }
1:M 29 Dec 2026 17:53:19.073 * <timeseries> 	{ ts-ignore-max-val-diff :     0.000000 }
1:M 29 Dec 2026 17:53:19.073 * <timeseries> 	{ ts-topology-events     :         true }
1:M 29 Dec 2026 17:53:19.073 * <timeseries> ]
1:M 29 Dec 2026 17:53:19.078 * <timeseries> Detected redis oss (cluster-enabled=no)
1:M 29 Dec 2026 17:53:19.078 * <timeseries> Subscribe to ASM events
1:M 29 Dec 2026 17:53:19.078 * <timeseries> Subscribe to topology changes events
1:M 29 Dec 2026 17:53:19.078 * <timeseries> Enabled diskless replication
1:M 29 Dec 2026 17:53:19.078 * Module 'timeseries' loaded from /usr/local/lib/redis/modules//redistimeseries.so
1:M 29 Dec 2026 17:53:19.080 * <ReJSON> Created new data type 'ReJSON-RL'
1:M 29 Dec 2026 17:53:19.081 * <ReJSON> version: 81200 git sha: unknown branch: unknown
1:M 29 Dec 2026 17:53:19.081 * <ReJSON> Exported RedisJSON_V1 API
1:M 29 Dec 2026 17:53:19.081 * <ReJSON> Exported RedisJSON_V2 API
1:M 29 Dec 2026 17:53:19.081 * <ReJSON> Exported RedisJSON_V3 API
1:M 29 Dec 2026 17:53:19.081 * <ReJSON> Exported RedisJSON_V4 API
1:M 29 Dec 2026 17:53:19.081 * <ReJSON> Exported RedisJSON_V5 API
1:M 29 Dec 2026 17:53:19.081 * <ReJSON> Exported RedisJSON_V6 API
1:M 29 Dec 2026 17:53:19.081 * <ReJSON> Exported RedisJSON_V7 API
1:M 29 Dec 2026 17:53:19.081 * <ReJSON> Exported RedisJSON_V8 API
1:M 29 Dec 2026 17:53:19.081 * <ReJSON> Exported RedisJSON_V9 API
1:M 29 Dec 2026 17:53:19.081 * <ReJSON> Exported RedisJSON_V10 API
1:M 29 Dec 2026 17:53:19.081 * <ReJSON> Enabled diskless replication
1:M 29 Dec 2026 17:53:19.081 * <ReJSON> Initialized shared string cache, thread safe: true.
1:M 29 Dec 2026 17:53:19.081 * Module 'ReJSON' loaded from /usr/local/lib/redis/modules//rejson.so
1:M 29 Dec 2026 17:53:19.081 * <search> Acquired RedisJSON_V10 API
1:M 29 Dec 2026 17:53:19.083 * Server initialized
1:M 29 Dec 2026 17:53:19.083 * Ready to accept connections tcp
1:M 29 Dec 2026 17:53:19.083 # WARNING: Redis does not require authentication and is not protected by network restrictions. Redis will accept connections from any IP address on any network interface.
1:signal-handler (1798566801) Received SIGINT scheduling shutdown...
1:M 29 Dec 2026 17:53:21.200 * User requested shutdown...
1:M 29 Dec 2026 17:53:21.200 * Saving the final RDB snapshot before exiting.
1:M 29 Dec 2026 17:53:21.204 * BGSAVE done, 0 keys saved, 0 keys skipped, 89 bytes written.
1:M 29 Dec 2026 17:53:21.679 * DB saved on disk
1:M 29 Dec 2026 17:53:21.680 # Redis is now ready to exit, bye bye...
[exit 0]
```

## `docker ps -a --filter name=^fgredislatest$ --format '{{.Names}} {{.Status}}'`

```text
fgredislatest Up 6 seconds
[exit 0]
```

## `docker run -it --name itredislatest redis`

```text
Starting Redis Server
1:C 29 Dec 2026 17:53:30.586 * oO0OoO0OoO0Oo Redis is starting oO0OoO0OoO0Oo
1:C 29 Dec 2026 17:53:30.586 * Redis version=8.12.2, bits=64, commit=00000000, modified=1, pid=1, just started
1:C 29 Dec 2026 17:53:30.587 * Configuration loaded
1:M 29 Dec 2026 17:53:30.588 * monotonic clock: x86 linux, kernel clocksource is not 'tsc'
1:M 29 Dec 2026 17:53:30.588 * monotonic clock: POSIX clock_gettime
                _._                                                  
           _.-``__ ''-._                                             
      _.-``    `.  `_.  ''-._           Redis Open Source            
  .-`` .-```.  ```\/    _.,_ ''-._      8.12.2 (00000000/1) 64 bit
 (    '      ,       .-`  | `,    )     Running in standalone mode
 |`-._`-...-` __...-.``-._|'` _.-'|     Port: 6379
 |    `-._   `._    /     _.-'    |     PID: 1
  `-._    `-._  `-./  _.-'    _.-'                                   
 |`-._`-._    `-.__.-'    _.-'_.-'|                                  
 |    `-._`-._        _.-'_.-'    |           https://redis.io       
  `-._    `-._`-.__.-'_.-'    _.-'                                   
 |`-._`-._    `-.__.-'    _.-'_.-'|                                  
 |    `-._`-._        _.-'_.-'    |                                  
  `-._    `-._`-.__.-'_.-'    _.-'                                   
      `-._    `-.__.-'    _.-'                                       
          `-._        _.-'                                           
              `-.__.-'                                               

1:M 29 Dec 2026 17:53:30.595 * <bf> RedisBloom version 8.12.0 (Git=unknown)
1:M 29 Dec 2026 17:53:30.595 * <bf> Registering configuration options: [
1:M 29 Dec 2026 17:53:30.595 * <bf> 	{ bf-error-rate       :      0.01 }
1:M 29 Dec 2026 17:53:30.595 * <bf> 	{ bf-initial-size     :       100 }
1:M 29 Dec 2026 17:53:30.595 * <bf> 	{ bf-expansion-factor :         2 }
1:M 29 Dec 2026 17:53:30.595 * <bf> 	{ cf-bucket-size      :         2 }
1:M 29 Dec 2026 17:53:30.595 * <bf> 	{ cf-initial-size     :      1024 }
1:M 29 Dec 2026 17:53:30.596 * <bf> 	{ cf-max-iterations   :        20 }
1:M 29 Dec 2026 17:53:30.596 * <bf> 	{ cf-expansion-factor :         1 }
1:M 29 Dec 2026 17:53:30.596 * <bf> 	{ cf-max-expansions   :        32 }
1:M 29 Dec 2026 17:53:30.596 * <bf> ]
1:M 29 Dec 2026 17:53:30.604 * Module 'bf' loaded from /usr/local/lib/redis/modules//redisbloom.so
1:M 29 Dec 2026 17:53:30.625 * <search> search-workers default: 2 (min of MAX_WORKER_THREADS=16 and CPU cores)
1:M 29 Dec 2026 17:53:30.626 * <search> Redis version found by RedisSearch : 8.12.2 - oss
1:M 29 Dec 2026 17:53:30.626 * <search> RediSearch version 8.12.1 (Git=)
1:M 29 Dec 2026 17:53:30.626 * <search> gc: ON, prefix min length: 2, min word length to stem: 4, prefix max expansions: 200, query timeout (ms): 500, timeout policy: return, oom policy: return, cursor read size: 1000, cursor max idle (ms): 300000, max doctable size: 1000000, max number of search results:  1000000, default scorer: BM25STD, 
1:M 29 Dec 2026 17:53:30.626 * <search> Initialized thread pools!
1:M 29 Dec 2026 17:53:30.626 * <search> Enabled workers threadpool of size 2
1:M 29 Dec 2026 17:53:30.626 * <search> Subscribe to config changes
1:M 29 Dec 2026 17:53:30.626 * <search> Subscribe to cluster slot migration events
1:M 29 Dec 2026 17:53:30.626 * <search> Subscribe to cluster topology change events
1:M 29 Dec 2026 17:53:30.626 * <search> Enabled role change notification
1:M 29 Dec 2026 17:53:30.628 * <search> Cluster configuration: AUTO partitions, type: 0, coordinator timeout: 0ms
1:M 29 Dec 2026 17:53:30.640 * Module 'search' loaded from /usr/local/lib/redis/modules//redisearch.so
1:M 29 Dec 2026 17:53:30.642 * <timeseries> RedisTimeSeries version 81200, git_sha=
1:M 29 Dec 2026 17:53:30.642 * <timeseries> Redis version found by RedisTimeSeries : 8.12.2 - oss
1:M 29 Dec 2026 17:53:30.642 * <timeseries> Registering configuration options: [
1:M 29 Dec 2026 17:53:30.642 * <timeseries> 	{ ts-compaction-policy   :              }
1:M 29 Dec 2026 17:53:30.642 * <timeseries> 	{ ts-num-threads         :            3 }
1:M 29 Dec 2026 17:53:30.642 * <timeseries> 	{ ts-libmr-protocol      :     INTERNAL }
1:M 29 Dec 2026 17:53:30.642 * <timeseries> 	{ ts-retention-policy    :            0 }
1:M 29 Dec 2026 17:53:30.642 * <timeseries> 	{ ts-duplicate-policy    :        block }
1:M 29 Dec 2026 17:53:30.642 * <timeseries> 	{ ts-chunk-size-bytes    :         4096 }
1:M 29 Dec 2026 17:53:30.642 * <timeseries> 	{ ts-encoding            :   compressed }
1:M 29 Dec 2026 17:53:30.642 * <timeseries> 	{ ts-ignore-max-time-diff:            0 }
1:M 29 Dec 2026 17:53:30.642 * <timeseries> 	{ ts-ignore-max-val-diff :     0.000000 }
1:M 29 Dec 2026 17:53:30.642 * <timeseries> 	{ ts-topology-events     :         true }
1:M 29 Dec 2026 17:53:30.642 * <timeseries> ]
1:M 29 Dec 2026 17:53:30.642 * <timeseries> Detected redis oss (cluster-enabled=no)
1:M 29 Dec 2026 17:53:30.654 * <timeseries> Subscribe to ASM events
1:M 29 Dec 2026 17:53:30.654 * <timeseries> Subscribe to topology changes events
1:M 29 Dec 2026 17:53:30.654 * <timeseries> Enabled diskless replication
1:M 29 Dec 2026 17:53:30.654 * Module 'timeseries' loaded from /usr/local/lib/redis/modules//redistimeseries.so
1:M 29 Dec 2026 17:53:30.656 * <ReJSON> Created new data type 'ReJSON-RL'
1:M 29 Dec 2026 17:53:30.657 * <ReJSON> version: 81200 git sha: unknown branch: unknown
1:M 29 Dec 2026 17:53:30.657 * <ReJSON> Exported RedisJSON_V1 API
1:M 29 Dec 2026 17:53:30.657 * <ReJSON> Exported RedisJSON_V2 API
1:M 29 Dec 2026 17:53:30.657 * <ReJSON> Exported RedisJSON_V3 API
1:M 29 Dec 2026 17:53:30.657 * <ReJSON> Exported RedisJSON_V4 API
1:M 29 Dec 2026 17:53:30.657 * <ReJSON> Exported RedisJSON_V5 API
1:M 29 Dec 2026 17:53:30.657 * <ReJSON> Exported RedisJSON_V6 API
1:M 29 Dec 2026 17:53:30.657 * <ReJSON> Exported RedisJSON_V7 API
1:M 29 Dec 2026 17:53:30.657 * <ReJSON> Exported RedisJSON_V8 API
1:M 29 Dec 2026 17:53:30.657 * <ReJSON> Exported RedisJSON_V9 API
1:M 29 Dec 2026 17:53:30.657 * <ReJSON> Exported RedisJSON_V10 API
1:M 29 Dec 2026 17:53:30.657 * <ReJSON> Enabled diskless replication
1:M 29 Dec 2026 17:53:30.657 * <ReJSON> Initialized shared string cache, thread safe: true.
1:M 29 Dec 2026 17:53:30.657 * Module 'ReJSON' loaded from /usr/local/lib/redis/modules//rejson.so
1:M 29 Dec 2026 17:53:30.657 * <search> Acquired RedisJSON_V10 API
1:M 29 Dec 2026 17:53:30.668 * Server initialized
1:M 29 Dec 2026 17:53:30.668 * Ready to accept connections tcp
1:M 29 Dec 2026 17:53:30.668 # WARNING: Redis does not require authentication and is not protected by network restrictions. Redis will accept connections from any IP address on any network interface.
^C1:signal-handler (1798566812) Received SIGINT scheduling shutdown...
1:M 29 Dec 2026 17:53:32.551 * User requested shutdown...
1:M 29 Dec 2026 17:53:32.552 * Saving the final RDB snapshot before exiting.
1:M 29 Dec 2026 17:53:32.555 * BGSAVE done, 0 keys saved, 0 keys skipped, 89 bytes written.
1:M 29 Dec 2026 17:53:32.568 * DB saved on disk
1:M 29 Dec 2026 17:53:32.568 # Redis is now ready to exit, bye bye...
[exit 0]
```

## `docker ps -a --filter name=^itredislatest$ --format '{{.Names}} {{.Status}}'`

```text
itredislatest Exited (0) 1 second ago
[exit 0]
```

## `docker run --name fgpg -e POSTGRES_PASSWORD=secret postgres:17-alpine`

```text
The files belonging to this database system will be owned by user "postgres".
This user must also own the server process.

The database cluster will be initialized with locale "en_US.utf8".
The default database encoding has accordingly been set to "UTF8".
The default text search configuration will be set to "english".

Data page checksums are disabled.

fixing permissions on existing directory /var/lib/postgresql/data ... ok
creating subdirectories ... ok
selecting dynamic shared memory implementation ... posix
selecting default "max_connections" ... 100
selecting default "shared_buffers" ... 128MB
selecting default time zone ... UTC
creating configuration files ... ok
running bootstrap script ... ok
performing post-bootstrap initialization ... sh: line 0: locale: not found
2026-12-29 17:53:37.417 UTC [35] WARNING:  no usable system locales were found
ok
syncing data to disk ... ok


Success. You can now start the database server using:

    pg_ctl -D /var/lib/postgresql/data -l logfile start

initdb: warning: enabling "trust" authentication for local connections
initdb: hint: You can change this by editing pg_hba.conf or using the option -A, or --auth-local and --auth-host, the next time you run initdb.
waiting for server to start....2026-12-29 17:53:42.555 UTC [41] LOG:  starting PostgreSQL 17.12 on x86_64-pc-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit
2026-12-29 17:53:42.576 UTC [41] LOG:  listening on Unix socket "/run/postgresql/.s.PGSQL.5432"
2026-12-29 17:53:42.626 UTC [44] LOG:  database system was shut down at 2026-12-29 17:53:40 UTC
.2026-12-29 17:53:42.873 UTC [41] LOG:  database system is ready to accept connections
 done
server started

/usr/local/bin/docker-entrypoint.sh: ignoring /docker-entrypoint-initdb.d/*

2026-12-29 17:53:44.169 UTC [41] LOG:  received fast shutdown request
waiting for server to shut down....2026-12-29 17:53:44.631 UTC [41] LOG:  aborting any active transactions
2026-12-29 17:53:44.653 UTC [41] LOG:  background worker "logical replication launcher" (PID 47) exited with exit code 1
2026-12-29 17:53:44.675 UTC [42] LOG:  shutting down
2026-12-29 17:53:44.962 UTC [42] LOG:  checkpoint starting: shutdown immediate
.2026-12-29 17:53:45.521 UTC [42] LOG:  checkpoint complete: wrote 3 buffers (0.0%); 0 WAL file(s) added, 0 removed, 0 recycled; write=0.143 s, sync=0.039 s, total=0.846 s; sync files=2, longest=0.025 s, average=0.020 s; distance=0 kB, estimate=0 kB; lsn=0/1505EE8, redo lsn=0/1505EE8
2026-12-29 17:53:45.548 UTC [41] LOG:  database system is shut down
 done
server stopped

PostgreSQL init process complete; ready for start up.

2026-12-29 17:53:45.870 UTC [1] LOG:  starting PostgreSQL 17.12 on x86_64-pc-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit
2026-12-29 17:53:45.874 UTC [1] LOG:  listening on IPv4 address "0.0.0.0", port 5432
2026-12-29 17:53:45.875 UTC [1] LOG:  listening on IPv6 address "::", port 5432
2026-12-29 17:53:45.900 UTC [1] LOG:  listening on Unix socket "/run/postgresql/.s.PGSQL.5432"
2026-12-29 17:53:45.965 UTC [55] LOG:  database system was shut down at 2026-12-29 17:53:45 UTC
2026-12-29 17:53:46.026 UTC [1] LOG:  database system is ready to accept connections
2026-12-29 17:53:47.642 UTC [1] LOG:  received fast shutdown request
2026-12-29 17:53:47.654 UTC [1] LOG:  aborting any active transactions
2026-12-29 17:53:47.665 UTC [1] LOG:  background worker "logical replication launcher" (PID 58) exited with exit code 1
2026-12-29 17:53:47.675 UTC [53] LOG:  shutting down
2026-12-29 17:53:47.684 UTC [53] LOG:  checkpoint starting: shutdown immediate
2026-12-29 17:53:47.717 UTC [53] LOG:  checkpoint complete: wrote 3 buffers (0.0%); 0 WAL file(s) added, 0 removed, 0 recycled; write=0.011 s, sync=0.003 s, total=0.042 s; sync files=2, longest=0.002 s, average=0.002 s; distance=0 kB, estimate=0 kB; lsn=0/1505F60, redo lsn=0/1505F60
2026-12-29 17:53:47.733 UTC [1] LOG:  database system is shut down
[exit 0]
```

## `docker ps -a --filter name=^fgpg$ --format '{{.Names}} {{.Status}}'`

```text
fgpg Exited (0) Less than a second ago
[exit 0]
```

## `docker run -it --name itpg -e POSTGRES_PASSWORD=secret postgres:17-alpine`

```text
The files belonging to this database system will be owned by user "postgres".
This user must also own the server process.

The database cluster will be initialized with locale "en_US.utf8".
The default database encoding has accordingly been set to "UTF8".
The default text search configuration will be set to "english".

Data page checksums are disabled.

fixing permissions on existing directory /var/lib/postgresql/data ... ok
creating subdirectories ... ok
selecting dynamic shared memory implementation ... posix
selecting default "max_connections" ... 100
selecting default "shared_buffers" ... 128MB
selecting default time zone ... UTC
creating configuration files ... ok
running bootstrap script ... ok
performing post-bootstrap initialization ... sh: line 0: locale: not found
2026-12-29 17:53:55.278 UTC [35] WARNING:  no usable system locales were found
ok
syncing data to disk ... ok

initdb: warning: enabling "trust" authentication for local connections
initdb: hint: You can change this by editing pg_hba.conf or using the option -A, or --auth-local and --auth-host, the next time you run initdb.

Success. You can now start the database server using:

    pg_ctl -D /var/lib/postgresql/data -l logfile start

waiting for server to start....2026-12-29 17:54:02.148 UTC [41] LOG:  starting PostgreSQL 17.12 on x86_64-pc-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit
2026-12-29 17:54:02.158 UTC [41] LOG:  listening on Unix socket "/run/postgresql/.s.PGSQL.5432"
2026-12-29 17:54:02.197 UTC [44] LOG:  database system was shut down at 2026-12-29 17:54:00 UTC
2026-12-29 17:54:02.242 UTC [41] LOG:  database system is ready to accept connections
 done
server started

/usr/local/bin/docker-entrypoint.sh: ignoring /docker-entrypoint-initdb.d/*

waiting for server to shut down...2026-12-29 17:54:02.393 UTC [41] LOG:  received fast shutdown request
.2026-12-29 17:54:02.400 UTC [41] LOG:  aborting any active transactions
2026-12-29 17:54:02.413 UTC [41] LOG:  background worker "logical replication launcher" (PID 47) exited with exit code 1
2026-12-29 17:54:02.422 UTC [42] LOG:  shutting down
2026-12-29 17:54:02.431 UTC [42] LOG:  checkpoint starting: shutdown immediate
2026-12-29 17:54:02.467 UTC [42] LOG:  checkpoint complete: wrote 3 buffers (0.0%); 0 WAL file(s) added, 0 removed, 0 recycled; write=0.011 s, sync=0.004 s, total=0.046 s; sync files=2, longest=0.002 s, average=0.002 s; distance=0 kB, estimate=0 kB; lsn=0/1505EE8, redo lsn=0/1505EE8
2026-12-29 17:54:02.483 UTC [41] LOG:  database system is shut down
 done
server stopped

PostgreSQL init process complete; ready for start up.

2026-12-29 17:54:02.565 UTC [1] LOG:  starting PostgreSQL 17.12 on x86_64-pc-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit
2026-12-29 17:54:02.570 UTC [1] LOG:  listening on IPv4 address "0.0.0.0", port 5432
2026-12-29 17:54:02.570 UTC [1] LOG:  listening on IPv6 address "::", port 5432
2026-12-29 17:54:02.590 UTC [1] LOG:  listening on Unix socket "/run/postgresql/.s.PGSQL.5432"
2026-12-29 17:54:02.612 UTC [55] LOG:  database system was shut down at 2026-12-29 17:54:02 UTC
2026-12-29 17:54:02.634 UTC [1] LOG:  database system is ready to accept connections
^C2026-12-29 17:54:04.190 UTC [1] LOG:  received fast shutdown request
2026-12-29 17:54:04.202 UTC [1] LOG:  aborting any active transactions
2026-12-29 17:54:05.253 UTC [1] LOG:  background worker "logical replication launcher" (PID 58) exited with exit code 1
2026-12-29 17:54:05.255 UTC [53] LOG:  shutting down
2026-12-29 17:54:05.265 UTC [53] LOG:  checkpoint starting: shutdown immediate
2026-12-29 17:54:05.300 UTC [53] LOG:  checkpoint complete: wrote 3 buffers (0.0%); 0 WAL file(s) added, 0 removed, 0 recycled; write=0.010 s, sync=0.005 s, total=0.045 s; sync files=2, longest=0.004 s, average=0.003 s; distance=0 kB, estimate=0 kB; lsn=0/1505F60, redo lsn=0/1505F60
2026-12-29 17:54:05.313 UTC [1] LOG:  database system is shut down
[exit 0]
```

## `docker ps -a --filter name=^itpg$ --format '{{.Names}} {{.Status}}'`

```text
itpg Exited (0) Less than a second ago
[exit 0]
```

## `docker run --name fgpglatest -e POSTGRES_PASSWORD=secret postgres`

```text
The files belonging to this database system will be owned by user "postgres".
This user must also own the server process.

The database cluster will be initialized with locale "en_US.utf8".
The default database encoding has accordingly been set to "UTF8".
The default text search configuration will be set to "english".

Data page checksums are enabled.

fixing permissions on existing directory /var/lib/postgresql/19/docker ... ok
creating subdirectories ... ok
selecting dynamic shared memory implementation ... posix
selecting default "max_connections" ... 100
selecting default "shared_buffers" ... 128MB
selecting default time zone ... Etc/UTC
creating configuration files ... ok
running bootstrap script ... ok
performing post-bootstrap initialization ... ok
syncing data to disk ... ok


Success. You can now start the database server using:

    pg_ctl -D /var/lib/postgresql/19/docker -l logfile start

initdb: warning: enabling "trust" authentication for local connections
initdb: hint: You can change this by editing pg_hba.conf or using the option -A, or --auth-local and --auth-host, the next time you run initdb.
waiting for server to start....2026-12-29 17:54:11.420 UTC [53] LOG:  starting PostgreSQL 19.0 (Debian 19.0-2.pgdg13+1) on x86_64-pc-linux-gnu, compiled by gcc (Debian 14.2.0-19) 14.2.0, 64-bit
2026-12-29 17:54:11.434 UTC [53] LOG:  listening on Unix socket "/var/run/postgresql/.s.PGSQL.5432"
2026-12-29 17:54:11.471 UTC [58] LOG:  database system was shut down at 2026-12-29 17:54:10 UTC
2026-12-29 17:54:11.487 UTC [53] LOG:  database system is ready to accept connections
 done
server started

/usr/local/bin/docker-entrypoint.sh: ignoring /docker-entrypoint-initdb.d/*

waiting for server to shut down...2026-12-29 17:54:11.692 UTC [53] LOG:  received fast shutdown request
.2026-12-29 17:54:11.703 UTC [53] LOG:  aborting any active transactions
2026-12-29 17:54:11.714 UTC [53] LOG:  background worker "logical replication launcher" (PID 61) exited with exit code 1
2026-12-29 17:54:11.716 UTC [56] LOG:  shutting down
2026-12-29 17:54:11.721 UTC [56] LOG:  checkpoint starting: shutdown fast
2026-12-29 17:54:11.751 UTC [56] LOG:  checkpoint complete: shutdown fast: wrote 0 buffers (0.0%), wrote 3 SLRU buffers; 0 WAL file(s) added, 0 removed, 0 recycled; write=0.007 s, sync=0.004 s, total=0.035 s; sync files=2, longest=0.002 s, average=0.002 s; distance=0 kB, estimate=0 kB; lsn=0/0175F610, redo lsn=0/0175F610
2026-12-29 17:54:11.786 UTC [53] LOG:  database system is shut down
 done
server stopped

PostgreSQL init process complete; ready for start up.

2026-12-29 17:54:11.911 UTC [1] LOG:  starting PostgreSQL 19.0 (Debian 19.0-2.pgdg13+1) on x86_64-pc-linux-gnu, compiled by gcc (Debian 14.2.0-19) 14.2.0, 64-bit
2026-12-29 17:54:11.913 UTC [1] LOG:  listening on IPv4 address "0.0.0.0", port 5432
2026-12-29 17:54:11.913 UTC [1] LOG:  listening on IPv6 address "::", port 5432
2026-12-29 17:54:11.934 UTC [1] LOG:  listening on Unix socket "/var/run/postgresql/.s.PGSQL.5432"
2026-12-29 17:54:11.966 UTC [71] LOG:  database system was shut down at 2026-12-29 17:54:11 UTC
2026-12-29 17:54:11.989 UTC [1] LOG:  database system is ready to accept connections
2026-12-29 17:54:13.603 UTC [1] LOG:  received fast shutdown request
2026-12-29 17:54:13.617 UTC [1] LOG:  aborting any active transactions
2026-12-29 17:54:13.622 UTC [1] LOG:  background worker "logical replication launcher" (PID 74) exited with exit code 1
2026-12-29 17:54:13.630 UTC [69] LOG:  shutting down
2026-12-29 17:54:13.636 UTC [69] LOG:  checkpoint starting: shutdown fast
2026-12-29 17:54:13.671 UTC [69] LOG:  checkpoint complete: shutdown fast: wrote 0 buffers (0.0%), wrote 3 SLRU buffers; 0 WAL file(s) added, 0 removed, 0 recycled; write=0.012 s, sync=0.004 s, total=0.041 s; sync files=2, longest=0.003 s, average=0.002 s; distance=0 kB, estimate=0 kB; lsn=0/0175F690, redo lsn=0/0175F690
2026-12-29 17:54:13.706 UTC [1] LOG:  database system is shut down
[exit 0]
```

## `docker ps -a --filter name=^fgpglatest$ --format '{{.Names}} {{.Status}}'`

```text
fgpglatest Exited (0) Less than a second ago
[exit 0]
```

## `docker run -it --name itpglatest -e POSTGRES_PASSWORD=secret postgres`

```text
The files belonging to this database system will be owned by user "postgres".
This user must also own the server process.

The database cluster will be initialized with locale "en_US.utf8".
The default database encoding has accordingly been set to "UTF8".
The default text search configuration will be set to "english".

Data page checksums are enabled.

fixing permissions on existing directory /var/lib/postgresql/19/docker ... ok
creating subdirectories ... ok
selecting dynamic shared memory implementation ... posix
selecting default "max_connections" ... 100
selecting default "shared_buffers" ... 128MB
selecting default time zone ... Etc/UTC
creating configuration files ... ok
running bootstrap script ... ok
performing post-bootstrap initialization ... ok
syncing data to disk ... ok

initdb: warning: enabling "trust" authentication for local connections
initdb: hint: You can change this by editing pg_hba.conf or using the option -A, or --auth-local and --auth-host, the next time you run initdb.

Success. You can now start the database server using:

    pg_ctl -D /var/lib/postgresql/19/docker -l logfile start

waiting for server to start....2026-12-29 17:54:19.732 UTC [52] LOG:  starting PostgreSQL 19.0 (Debian 19.0-2.pgdg13+1) on x86_64-pc-linux-gnu, compiled by gcc (Debian 14.2.0-19) 14.2.0, 64-bit
2026-12-29 17:54:19.744 UTC [52] LOG:  listening on Unix socket "/var/run/postgresql/.s.PGSQL.5432"
2026-12-29 17:54:19.789 UTC [57] LOG:  database system was shut down at 2026-12-29 17:54:18 UTC
2026-12-29 17:54:19.805 UTC [52] LOG:  database system is ready to accept connections
 done
server started

/usr/local/bin/docker-entrypoint.sh: ignoring /docker-entrypoint-initdb.d/*

2026-12-29 17:54:19.951 UTC [52] LOG:  received fast shutdown request
waiting for server to shut down....2026-12-29 17:54:19.961 UTC [52] LOG:  aborting any active transactions
2026-12-29 17:54:19.973 UTC [52] LOG:  background worker "logical replication launcher" (PID 60) exited with exit code 1
2026-12-29 17:54:19.977 UTC [55] LOG:  shutting down
2026-12-29 17:54:19.986 UTC [55] LOG:  checkpoint starting: shutdown fast
2026-12-29 17:54:20.024 UTC [55] LOG:  checkpoint complete: shutdown fast: wrote 0 buffers (0.0%), wrote 3 SLRU buffers; 0 WAL file(s) added, 0 removed, 0 recycled; write=0.008 s, sync=0.007 s, total=0.046 s; sync files=2, longest=0.005 s, average=0.004 s; distance=0 kB, estimate=0 kB; lsn=0/0175F610, redo lsn=0/0175F610
2026-12-29 17:54:20.060 UTC [52] LOG:  database system is shut down
 done
server stopped

PostgreSQL init process complete; ready for start up.

2026-12-29 17:54:20.242 UTC [1] LOG:  starting PostgreSQL 19.0 (Debian 19.0-2.pgdg13+1) on x86_64-pc-linux-gnu, compiled by gcc (Debian 14.2.0-19) 14.2.0, 64-bit
2026-12-29 17:54:20.244 UTC [1] LOG:  listening on IPv4 address "0.0.0.0", port 5432
2026-12-29 17:54:20.244 UTC [1] LOG:  listening on IPv6 address "::", port 5432
2026-12-29 17:54:20.259 UTC [1] LOG:  listening on Unix socket "/var/run/postgresql/.s.PGSQL.5432"
2026-12-29 17:54:20.286 UTC [70] LOG:  database system was shut down at 2026-12-29 17:54:20 UTC
2026-12-29 17:54:20.301 UTC [1] LOG:  database system is ready to accept connections
^C2026-12-29 17:54:21.869 UTC [1] LOG:  received fast shutdown request
2026-12-29 17:54:21.878 UTC [1] LOG:  aborting any active transactions
2026-12-29 17:54:21.889 UTC [1] LOG:  background worker "logical replication launcher" (PID 73) exited with exit code 1
2026-12-29 17:54:21.905 UTC [68] LOG:  shutting down
2026-12-29 17:54:21.912 UTC [68] LOG:  checkpoint starting: shutdown fast
2026-12-29 17:54:21.948 UTC [68] LOG:  checkpoint complete: shutdown fast: wrote 0 buffers (0.0%), wrote 3 SLRU buffers; 0 WAL file(s) added, 0 removed, 0 recycled; write=0.011 s, sync=0.004 s, total=0.043 s; sync files=2, longest=0.002 s, average=0.002 s; distance=0 kB, estimate=0 kB; lsn=0/0175F690, redo lsn=0/0175F690
2026-12-29 17:54:22.053 UTC [1] LOG:  database system is shut down
[exit 0]
```

## `docker ps -a --filter name=^itpglatest$ --format '{{.Names}} {{.Status}}'`

```text
itpglatest Exited (0) Less than a second ago
[exit 0]
```

## `docker run --name fgslalpine alpine sh -c 'echo begin; sleep 5'`

```text
begin
[exit 0]
```

## `docker ps -a --filter name=^fgslalpine$ --format '{{.Names}} {{.Status}}'`

```text
fgslalpine Exited (0) Less than a second ago
[exit 0]
```

## `docker run --name fgslalpine2 alpine sh -c 'echo begin; exec sleep 5'`

```text
begin
[exit 0]
```

## `docker ps -a --filter name=^fgslalpine2$ --format '{{.Names}} {{.Status}}'`

```text
fgslalpine2 Exited (0) 1 second ago
[exit 0]
```

## `docker run -it --name itslalpine alpine sh -c 'echo begin; sleep 5'`

```text
begin
^C
[exit 0]
```

## `docker ps -a --filter name=^itslalpine$ --format '{{.Names}} {{.Status}}'`

```text
itslalpine Exited (0) Less than a second ago
[exit 0]
```

## `docker run -it --name itslalpine2 alpine sh -c 'echo begin; exec sleep 5'`

```text
begin
^C
[exit 0]
```

## `docker ps -a --filter name=^itslalpine2$ --format '{{.Names}} {{.Status}}'`

```text
itslalpine2 Exited (0) Less than a second ago
[exit 0]
```

## `docker run --name fgslbusybox busybox sh -c 'echo begin; sleep 5'`

```text
begin
[exit 0]
```

## `docker ps -a --filter name=^fgslbusybox$ --format '{{.Names}} {{.Status}}'`

```text
fgslbusybox Exited (0) Less than a second ago
[exit 0]
```

## `docker run --name fgslbusybox2 busybox sh -c 'echo begin; exec sleep 5'`

```text
begin
[exit 0]
```

## `docker ps -a --filter name=^fgslbusybox2$ --format '{{.Names}} {{.Status}}'`

```text
fgslbusybox2 Exited (0) Less than a second ago
[exit 0]
```

## `docker run -it --name itslbusybox busybox sh -c 'echo begin; sleep 5'`

```text
begin
^C
[exit 0]
```

## `docker ps -a --filter name=^itslbusybox$ --format '{{.Names}} {{.Status}}'`

```text
itslbusybox Exited (0) Less than a second ago
[exit 0]
```

## `docker run -it --name itslbusybox2 busybox sh -c 'echo begin; exec sleep 5'`

```text
begin
^C
[exit 0]
```

## `docker ps -a --filter name=^itslbusybox2$ --format '{{.Names}} {{.Status}}'`

```text
itslbusybox2 Exited (0) Less than a second ago
[exit 0]
```

## `docker run --name fgslubuntu ubuntu sh -c 'echo begin; sleep 5'`

```text
begin
[exit 130]
```

## `docker ps -a --filter name=^fgslubuntu$ --format '{{.Names}} {{.Status}}'`

```text
fgslubuntu Exited (130) Less than a second ago
[exit 0]
```

## `docker run --name fgslubuntu2 ubuntu sh -c 'echo begin; exec sleep 5'`

```text
begin
[exit 0]
```

## `docker ps -a --filter name=^fgslubuntu2$ --format '{{.Names}} {{.Status}}'`

```text
fgslubuntu2 Exited (0) Less than a second ago
[exit 0]
```

## `docker run -it --name itslubuntu ubuntu sh -c 'echo begin; sleep 5'`

```text
begin
^C
[exit 130]
```

## `docker ps -a --filter name=^itslubuntu$ --format '{{.Names}} {{.Status}}'`

```text
itslubuntu Exited (130) Less than a second ago
[exit 0]
```

## `docker run -it --name itslubuntu2 ubuntu sh -c 'echo begin; exec sleep 5'`

```text
begin
^C
[exit 0]
```

## `docker ps -a --filter name=^itslubuntu2$ --format '{{.Names}} {{.Status}}'`

```text
itslubuntu2 Exited (0) Less than a second ago
[exit 0]
```

## `docker logs -f nosuch`

```text
Error response from daemon: No such container: nosuch
[exit 1]
```

## `docker run --name s1 alpine sh -c 'echo begin; exec sleep 30'`

```text
begin

got 3 SIGTERM/SIGINTs, forcefully exiting
[exit 1]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}} {{.RestartCount}}' s1`

```text
running 0 0
[exit 0]
```

## `docker run -it --name s2 alpine sh -c 'echo begin; exec sleep 9'`

```text
begin
^C^C^C^C
[exit 0]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}} {{.RestartCount}}' s2`

```text
exited 0 0
[exit 0]
```

## `docker run --name s3 ubuntu sleep 6`

```text
(no output)
[exit 0]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}} {{.RestartCount}}' s3`

```text
exited 0 0
[exit 0]
```

## `docker run --name s3 ubuntu bash -c 'echo begin; sleep 6; echo end'`

```text
begin
end
[exit 0]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}} {{.RestartCount}}' s3`

```text
exited 0 0
[exit 0]
```

## `docker run --name r1 --restart on-failure:2 alpine sh -c 'echo try; exit 4'`

```text
try
[exit 4]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}} {{.RestartCount}}' r1`

```text
exited 4 2
[exit 0]
```

## `docker logs r1`

```text
try
try
try
[exit 0]
```

## `docker run --name r2 --restart always alpine sh -c 'echo try; exit 4'`

```text
try
[exit 4]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}} {{.RestartCount}}' r2`

```text
running 0 1
[exit 0]
```

## `docker wait r2`

```text
4
[exit 0]
```

## `docker start -a r2`

```text
unable to upgrade to tcp, received 409: Error response from daemon: container 91efc73f6ed81467ed06d842e03a652d74d0ca1363e70e9b0d6715d759d0b991 is restarting, wait until the container is running
[exit 1]
```

## `docker stop r2`

```text
r2
[exit 0]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}} {{.RestartCount}}' r2`

```text
exited 4 3
[exit 0]
```

## `docker start -a r2`

```text
try
[exit 4]
```

## `docker run -it --name r3 --restart always alpine sh -c 'echo try; exit 4'`

```text
try
[exit 4]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}} {{.RestartCount}}' r3`

```text
running 0 1
[exit 0]
```

## `docker run -it --name r4 --restart always alpine`

```text
/ # ^[[6nexit 3
[exit 3]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}} {{.RestartCount}}' r4`

```text
running 0 1
[exit 0]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE     COMMAND     CREATED              STATUS                         PORTS     NAMES
96e70354048a   alpine    "/bin/sh"   2 seconds ago        Up Less than a second                    r4
feab8598690a   alpine    "false"     About a minute ago   Restarting (1) 5 seconds ago             cap
[exit 0]
```

## `docker run --name r5 --restart always redis:alpine`

```text
Starting Redis Server
1:C 29 Dec 2026 17:57:10.498 * oO0OoO0OoO0Oo Redis is starting oO0OoO0OoO0Oo
1:C 29 Dec 2026 17:57:10.498 * Redis version=8.12.2, bits=64, commit=00000000, modified=1, pid=1, just started
1:C 29 Dec 2026 17:57:10.500 * Configuration loaded
1:M 29 Dec 2026 17:57:10.501 * monotonic clock: x86 linux, kernel clocksource is not 'tsc'
1:M 29 Dec 2026 17:57:10.502 * monotonic clock: POSIX clock_gettime
1:M 29 Dec 2026 17:57:10.505 * Running mode=standalone, port=6379.
1:M 29 Dec 2026 17:57:10.507 * <bf> RedisBloom version 8.12.0 (Git=unknown)
1:M 29 Dec 2026 17:57:10.507 * <bf> Registering configuration options: [
1:M 29 Dec 2026 17:57:10.507 * <bf> 	{ bf-error-rate       :      0.01 }
1:M 29 Dec 2026 17:57:10.507 * <bf> 	{ bf-initial-size     :       100 }
1:M 29 Dec 2026 17:57:10.507 * <bf> 	{ bf-expansion-factor :         2 }
1:M 29 Dec 2026 17:57:10.507 * <bf> 	{ cf-bucket-size      :         2 }
1:M 29 Dec 2026 17:57:10.507 * <bf> 	{ cf-initial-size     :      1024 }
1:M 29 Dec 2026 17:57:10.507 * <bf> 	{ cf-max-iterations   :        20 }
1:M 29 Dec 2026 17:57:10.507 * <bf> 	{ cf-expansion-factor :         1 }
1:M 29 Dec 2026 17:57:10.507 * <bf> 	{ cf-max-expansions   :        32 }
1:M 29 Dec 2026 17:57:10.507 * <bf> ]
1:M 29 Dec 2026 17:57:10.508 * Module 'bf' loaded from /usr/local/lib/redis/modules//redisbloom.so
1:M 29 Dec 2026 17:57:10.524 * <search> search-workers default: 2 (min of MAX_WORKER_THREADS=16 and CPU cores)
1:M 29 Dec 2026 17:57:10.525 * <search> Redis version found by RedisSearch : 8.12.2 - oss
1:M 29 Dec 2026 17:57:10.525 * <search> RediSearch version 8.12.1 (Git=)
1:M 29 Dec 2026 17:57:10.525 * <search> gc: ON, prefix min length: 2, min word length to stem: 4, prefix max expansions: 200, query timeout (ms): 500, timeout policy: return, oom policy: return, cursor read size: 1000, cursor max idle (ms): 300000, max doctable size: 1000000, max number of search results:  1000000, default scorer: BM25STD, 
1:M 29 Dec 2026 17:57:10.525 * <search> Initialized thread pools!
1:M 29 Dec 2026 17:57:10.525 * <search> Enabled workers threadpool of size 2
1:M 29 Dec 2026 17:57:10.525 * <search> Subscribe to config changes
1:M 29 Dec 2026 17:57:10.525 * <search> Subscribe to cluster slot migration events
1:M 29 Dec 2026 17:57:10.525 * <search> Subscribe to cluster topology change events
1:M 29 Dec 2026 17:57:10.525 * <search> Enabled role change notification
1:M 29 Dec 2026 17:57:10.531 * <search> Cluster configuration: AUTO partitions, type: 0, coordinator timeout: 0ms
1:M 29 Dec 2026 17:57:10.532 * Module 'search' loaded from /usr/local/lib/redis/modules//redisearch.so
1:M 29 Dec 2026 17:57:10.534 * <timeseries> RedisTimeSeries version 81200, git_sha=
1:M 29 Dec 2026 17:57:10.534 * <timeseries> Redis version found by RedisTimeSeries : 8.12.2 - oss
1:M 29 Dec 2026 17:57:10.534 * <timeseries> Registering configuration options: [
1:M 29 Dec 2026 17:57:10.534 * <timeseries> 	{ ts-compaction-policy   :              }
1:M 29 Dec 2026 17:57:10.534 * <timeseries> 	{ ts-num-threads         :            3 }
1:M 29 Dec 2026 17:57:10.534 * <timeseries> 	{ ts-libmr-protocol      :     INTERNAL }
1:M 29 Dec 2026 17:57:10.534 * <timeseries> 	{ ts-retention-policy    :            0 }
1:M 29 Dec 2026 17:57:10.534 * <timeseries> 	{ ts-duplicate-policy    :        block }
1:M 29 Dec 2026 17:57:10.534 * <timeseries> 	{ ts-chunk-size-bytes    :         4096 }
1:M 29 Dec 2026 17:57:10.534 * <timeseries> 	{ ts-encoding            :   compressed }
1:M 29 Dec 2026 17:57:10.534 * <timeseries> 	{ ts-ignore-max-time-diff:            0 }
1:M 29 Dec 2026 17:57:10.534 * <timeseries> 	{ ts-ignore-max-val-diff :     0.000000 }
1:M 29 Dec 2026 17:57:10.534 * <timeseries> 	{ ts-topology-events     :         true }
1:M 29 Dec 2026 17:57:10.534 * <timeseries> ]
1:M 29 Dec 2026 17:57:10.534 * <timeseries> Detected redis oss (cluster-enabled=no)
1:M 29 Dec 2026 17:57:10.537 * <timeseries> Subscribe to ASM events
1:M 29 Dec 2026 17:57:10.537 * <timeseries> Subscribe to topology changes events
1:M 29 Dec 2026 17:57:10.538 * <timeseries> Enabled diskless replication
1:M 29 Dec 2026 17:57:10.538 * Module 'timeseries' loaded from /usr/local/lib/redis/modules//redistimeseries.so
1:M 29 Dec 2026 17:57:10.540 * <ReJSON> Created new data type 'ReJSON-RL'
1:M 29 Dec 2026 17:57:10.540 * <ReJSON> version: 81200 git sha: unknown branch: unknown
1:M 29 Dec 2026 17:57:10.540 * <ReJSON> Exported RedisJSON_V1 API
1:M 29 Dec 2026 17:57:10.540 * <ReJSON> Exported RedisJSON_V2 API
1:M 29 Dec 2026 17:57:10.540 * <ReJSON> Exported RedisJSON_V3 API
1:M 29 Dec 2026 17:57:10.540 * <ReJSON> Exported RedisJSON_V4 API
1:M 29 Dec 2026 17:57:10.540 * <ReJSON> Exported RedisJSON_V5 API
1:M 29 Dec 2026 17:57:10.541 * <ReJSON> Exported RedisJSON_V6 API
1:M 29 Dec 2026 17:57:10.541 * <ReJSON> Exported RedisJSON_V7 API
1:M 29 Dec 2026 17:57:10.541 * <ReJSON> Exported RedisJSON_V8 API
1:M 29 Dec 2026 17:57:10.541 * <ReJSON> Exported RedisJSON_V9 API
1:M 29 Dec 2026 17:57:10.541 * <ReJSON> Exported RedisJSON_V10 API
1:M 29 Dec 2026 17:57:10.541 * <ReJSON> Enabled diskless replication
1:M 29 Dec 2026 17:57:10.541 * <ReJSON> Initialized shared string cache, thread safe: true.
1:M 29 Dec 2026 17:57:10.541 * Module 'ReJSON' loaded from /usr/local/lib/redis/modules//rejson.so
1:M 29 Dec 2026 17:57:10.541 * <search> Acquired RedisJSON_V10 API
1:M 29 Dec 2026 17:57:10.542 * Server initialized
1:M 29 Dec 2026 17:57:10.542 * Ready to accept connections tcp
1:M 29 Dec 2026 17:57:10.542 # WARNING: Redis does not require authentication and is not protected by network restrictions. Redis will accept connections from any IP address on any network interface.
1:signal-handler (1798567031) Received SIGINT scheduling shutdown...
1:M 29 Dec 2026 17:57:11.753 * User requested shutdown...
1:M 29 Dec 2026 17:57:11.753 * Saving the final RDB snapshot before exiting.
1:M 29 Dec 2026 17:57:11.755 * BGSAVE done, 0 keys saved, 0 keys skipped, 89 bytes written.
1:M 29 Dec 2026 17:57:11.771 * DB saved on disk
1:M 29 Dec 2026 17:57:11.771 # Redis is now ready to exit, bye bye...
[exit 0]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}} {{.RestartCount}}' r5`

```text
exited 0 0
[exit 0]
```

## `docker run --name q1 --restart always nginx:alpine`

```text
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: Getting the checksum of /etc/nginx/conf.d/default.conf
10-listen-on-ipv6-by-default.sh: info: Enabled listen on IPv6 in /etc/nginx/conf.d/default.conf
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2026/12/29 17:57:43 [notice] 1#1: using the "epoll" event method
2026/12/29 17:57:43 [notice] 1#1: nginx/1.31.11
2026/12/29 17:57:43 [notice] 1#1: built by gcc 15.2.0 (Alpine 15.2.0) 
2026/12/29 17:57:43 [notice] 1#1: OS: Linux 6.18.58.1-microsoft-standard-WSL2
2026/12/29 17:57:43 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1048576:1048576
2026/12/29 17:57:43 [notice] 1#1: start worker processes
2026/12/29 17:57:43 [notice] 1#1: start worker process 30
2026/12/29 17:57:43 [notice] 1#1: start worker process 31
2026/12/29 17:57:44 [notice] 1#1: signal 2 (SIGINT) received, exiting
2026/12/29 17:57:44 [notice] 30#30: exiting
2026/12/29 17:57:44 [notice] 31#31: exiting
2026/12/29 17:57:44 [notice] 30#30: exit
2026/12/29 17:57:44 [notice] 31#31: exit
2026/12/29 17:57:44 [notice] 1#1: signal 17 (SIGCHLD) received from 31
2026/12/29 17:57:44 [notice] 1#1: worker process 31 exited with code 0
2026/12/29 17:57:44 [notice] 1#1: signal 29 (SIGIO) received
2026/12/29 17:57:44 [notice] 1#1: signal 17 (SIGCHLD) received from 30
2026/12/29 17:57:44 [notice] 1#1: worker process 30 exited with code 0
2026/12/29 17:57:44 [notice] 1#1: exit
[exit 0]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}} {{.RestartCount}}' q1`

```text
running 0 1
[exit 0]
```

## `docker run -it --name q2 --restart always nginx:alpine`

```text
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: Getting the checksum of /etc/nginx/conf.d/default.conf
10-listen-on-ipv6-by-default.sh: info: Enabled listen on IPv6 in /etc/nginx/conf.d/default.conf
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2026/12/29 17:57:50 [notice] 1#1: using the "epoll" event method
2026/12/29 17:57:50 [notice] 1#1: nginx/1.31.11
2026/12/29 17:57:50 [notice] 1#1: built by gcc 15.2.0 (Alpine 15.2.0) 
2026/12/29 17:57:50 [notice] 1#1: OS: Linux 6.18.58.1-microsoft-standard-WSL2
2026/12/29 17:57:50 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1048576:1048576
2026/12/29 17:57:50 [notice] 1#1: start worker processes
2026/12/29 17:57:50 [notice] 1#1: start worker process 30
2026/12/29 17:57:50 [notice] 1#1: start worker process 31
^C2026/12/29 17:57:51 [notice] 30#30: signal 2 (SIGINT) received, exiting
2026/12/29 17:57:51 [notice] 31#31: signal 2 (SIGINT) received, exiting
2026/12/29 17:57:51 [notice] 30#30: exiting
2026/12/29 17:57:51 [notice] 31#31: exiting
2026/12/29 17:57:51 [notice] 30#30: exit
2026/12/29 17:57:51 [notice] 31#31: exit
2026/12/29 17:57:51 [notice] 1#1: signal 2 (SIGINT) received, exiting
2026/12/29 17:57:51 [notice] 1#1: signal 17 (SIGCHLD) received from 31
2026/12/29 17:57:51 [notice] 1#1: worker process 31 exited with code 0
2026/12/29 17:57:51 [notice] 1#1: signal 29 (SIGIO) received
2026/12/29 17:57:51 [notice] 1#1: signal 17 (SIGCHLD) received from 30
2026/12/29 17:57:51 [notice] 1#1: worker process 30 exited with code 0
2026/12/29 17:57:51 [notice] 1#1: exit
[exit 0]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}} {{.RestartCount}}' q2`

```text
restarting 0 1
[exit 0]
```

## `docker run -it --name q3 --restart always redis:alpine`

```text
Starting Redis Server
1:C 29 Dec 2026 17:58:06.555 * oO0OoO0OoO0Oo Redis is starting oO0OoO0OoO0Oo
1:C 29 Dec 2026 17:58:06.555 * Redis version=8.12.2, bits=64, commit=00000000, modified=1, pid=1, just started
1:C 29 Dec 2026 17:58:06.555 * Configuration loaded
1:M 29 Dec 2026 17:58:06.568 * monotonic clock: x86 linux, kernel clocksource is not 'tsc'
1:M 29 Dec 2026 17:58:06.568 * monotonic clock: POSIX clock_gettime
                _._                                                  
           _.-``__ ''-._                                             
      _.-``    `.  `_.  ''-._           Redis Open Source            
  .-`` .-```.  ```\/    _.,_ ''-._      8.12.2 (00000000/1) 64 bit
 (    '      ,       .-`  | `,    )     Running in standalone mode
 |`-._`-...-` __...-.``-._|'` _.-'|     Port: 6379
 |    `-._   `._    /     _.-'    |     PID: 1
  `-._    `-._  `-./  _.-'    _.-'                                   
 |`-._`-._    `-.__.-'    _.-'_.-'|                                  
 |    `-._`-._        _.-'_.-'    |           https://redis.io       
  `-._    `-._`-.__.-'_.-'    _.-'                                   
 |`-._`-._    `-.__.-'    _.-'_.-'|                                  
 |    `-._`-._        _.-'_.-'    |                                  
  `-._    `-._`-.__.-'_.-'    _.-'                                   
      `-._    `-.__.-'    _.-'                                       
          `-._        _.-'                                           
              `-.__.-'                                               

1:M 29 Dec 2026 17:58:06.573 * <bf> RedisBloom version 8.12.0 (Git=unknown)
1:M 29 Dec 2026 17:58:06.573 * <bf> Registering configuration options: [
1:M 29 Dec 2026 17:58:06.573 * <bf> 	{ bf-error-rate       :      0.01 }
1:M 29 Dec 2026 17:58:06.573 * <bf> 	{ bf-initial-size     :       100 }
1:M 29 Dec 2026 17:58:06.573 * <bf> 	{ bf-expansion-factor :         2 }
1:M 29 Dec 2026 17:58:06.573 * <bf> 	{ cf-bucket-size      :         2 }
1:M 29 Dec 2026 17:58:06.573 * <bf> 	{ cf-initial-size     :      1024 }
1:M 29 Dec 2026 17:58:06.573 * <bf> 	{ cf-max-iterations   :        20 }
1:M 29 Dec 2026 17:58:06.573 * <bf> 	{ cf-expansion-factor :         1 }
1:M 29 Dec 2026 17:58:06.573 * <bf> 	{ cf-max-expansions   :        32 }
1:M 29 Dec 2026 17:58:06.573 * <bf> ]
1:M 29 Dec 2026 17:58:06.574 * Module 'bf' loaded from /usr/local/lib/redis/modules//redisbloom.so
1:M 29 Dec 2026 17:58:06.599 * <search> search-workers default: 2 (min of MAX_WORKER_THREADS=16 and CPU cores)
1:M 29 Dec 2026 17:58:06.599 * <search> Redis version found by RedisSearch : 8.12.2 - oss
1:M 29 Dec 2026 17:58:06.599 * <search> RediSearch version 8.12.1 (Git=)
1:M 29 Dec 2026 17:58:06.600 * <search> gc: ON, prefix min length: 2, min word length to stem: 4, prefix max expansions: 200, query timeout (ms): 500, timeout policy: return, oom policy: return, cursor read size: 1000, cursor max idle (ms): 300000, max doctable size: 1000000, max number of search results:  1000000, default scorer: BM25STD, 
1:M 29 Dec 2026 17:58:06.600 * <search> Initialized thread pools!
1:M 29 Dec 2026 17:58:06.600 * <search> Enabled workers threadpool of size 2
1:M 29 Dec 2026 17:58:06.600 * <search> Subscribe to config changes
1:M 29 Dec 2026 17:58:06.600 * <search> Subscribe to cluster slot migration events
1:M 29 Dec 2026 17:58:06.600 * <search> Subscribe to cluster topology change events
1:M 29 Dec 2026 17:58:06.600 * <search> Enabled role change notification
1:M 29 Dec 2026 17:58:06.601 * <search> Cluster configuration: AUTO partitions, type: 0, coordinator timeout: 0ms
1:M 29 Dec 2026 17:58:06.603 * Module 'search' loaded from /usr/local/lib/redis/modules//redisearch.so
1:M 29 Dec 2026 17:58:06.604 * <timeseries> RedisTimeSeries version 81200, git_sha=
1:M 29 Dec 2026 17:58:06.604 * <timeseries> Redis version found by RedisTimeSeries : 8.12.2 - oss
1:M 29 Dec 2026 17:58:06.604 * <timeseries> Registering configuration options: [
1:M 29 Dec 2026 17:58:06.604 * <timeseries> 	{ ts-compaction-policy   :              }
1:M 29 Dec 2026 17:58:06.604 * <timeseries> 	{ ts-num-threads         :            3 }
1:M 29 Dec 2026 17:58:06.604 * <timeseries> 	{ ts-libmr-protocol      :     INTERNAL }
1:M 29 Dec 2026 17:58:06.604 * <timeseries> 	{ ts-retention-policy    :            0 }
1:M 29 Dec 2026 17:58:06.604 * <timeseries> 	{ ts-duplicate-policy    :        block }
1:M 29 Dec 2026 17:58:06.604 * <timeseries> 	{ ts-chunk-size-bytes    :         4096 }
1:M 29 Dec 2026 17:58:06.604 * <timeseries> 	{ ts-encoding            :   compressed }
1:M 29 Dec 2026 17:58:06.604 * <timeseries> 	{ ts-ignore-max-time-diff:            0 }
1:M 29 Dec 2026 17:58:06.604 * <timeseries> 	{ ts-ignore-max-val-diff :     0.000000 }
1:M 29 Dec 2026 17:58:06.604 * <timeseries> 	{ ts-topology-events     :         true }
1:M 29 Dec 2026 17:58:06.604 * <timeseries> ]
1:M 29 Dec 2026 17:58:06.605 * <timeseries> Detected redis oss (cluster-enabled=no)
1:M 29 Dec 2026 17:58:06.605 * <timeseries> Subscribe to ASM events
1:M 29 Dec 2026 17:58:06.605 * <timeseries> Subscribe to topology changes events
1:M 29 Dec 2026 17:58:06.605 * <timeseries> Enabled diskless replication
1:M 29 Dec 2026 17:58:06.605 * Module 'timeseries' loaded from /usr/local/lib/redis/modules//redistimeseries.so
1:M 29 Dec 2026 17:58:06.614 * <ReJSON> Created new data type 'ReJSON-RL'
1:M 29 Dec 2026 17:58:06.615 * <ReJSON> version: 81200 git sha: unknown branch: unknown
1:M 29 Dec 2026 17:58:06.615 * <ReJSON> Exported RedisJSON_V1 API
1:M 29 Dec 2026 17:58:06.615 * <ReJSON> Exported RedisJSON_V2 API
1:M 29 Dec 2026 17:58:06.615 * <ReJSON> Exported RedisJSON_V3 API
1:M 29 Dec 2026 17:58:06.615 * <ReJSON> Exported RedisJSON_V4 API
1:M 29 Dec 2026 17:58:06.615 * <ReJSON> Exported RedisJSON_V5 API
1:M 29 Dec 2026 17:58:06.615 * <ReJSON> Exported RedisJSON_V6 API
1:M 29 Dec 2026 17:58:06.615 * <ReJSON> Exported RedisJSON_V7 API
1:M 29 Dec 2026 17:58:06.615 * <ReJSON> Exported RedisJSON_V8 API
1:M 29 Dec 2026 17:58:06.615 * <ReJSON> Exported RedisJSON_V9 API
1:M 29 Dec 2026 17:58:06.615 * <ReJSON> Exported RedisJSON_V10 API
1:M 29 Dec 2026 17:58:06.615 * <ReJSON> Enabled diskless replication
1:M 29 Dec 2026 17:58:06.615 * <ReJSON> Initialized shared string cache, thread safe: true.
1:M 29 Dec 2026 17:58:06.615 * Module 'ReJSON' loaded from /usr/local/lib/redis/modules//rejson.so
1:M 29 Dec 2026 17:58:06.615 * <search> Acquired RedisJSON_V10 API
1:M 29 Dec 2026 17:58:06.617 * Server initialized
1:M 29 Dec 2026 17:58:06.617 * Ready to accept connections tcp
1:M 29 Dec 2026 17:58:06.617 # WARNING: Redis does not require authentication and is not protected by network restrictions. Redis will accept connections from any IP address on any network interface.
^C1:signal-handler (1798567087) Received SIGINT scheduling shutdown...
1:M 29 Dec 2026 17:58:07.726 * User requested shutdown...
1:M 29 Dec 2026 17:58:07.726 * Saving the final RDB snapshot before exiting.
1:M 29 Dec 2026 17:58:07.730 * BGSAVE done, 0 keys saved, 0 keys skipped, 89 bytes written.
1:M 29 Dec 2026 17:58:07.770 * DB saved on disk
1:M 29 Dec 2026 17:58:07.770 # Redis is now ready to exit, bye bye...
[exit 0]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}} {{.RestartCount}}' q3`

```text
running 0 1
[exit 0]
```

## `docker run -it --name q4 --restart unless-stopped -e POSTGRES_PASSWORD=x postgres:17-alpine`

```text
The files belonging to this database system will be owned by user "postgres".
This user must also own the server process.

The database cluster will be initialized with locale "en_US.utf8".
The default database encoding has accordingly been set to "UTF8".
The default text search configuration will be set to "english".

Data page checksums are disabled.

fixing permissions on existing directory /var/lib/postgresql/data ... ok
creating subdirectories ... ok
selecting dynamic shared memory implementation ... posix
selecting default "max_connections" ... 100
selecting default "shared_buffers" ... 128MB
selecting default time zone ... UTC
creating configuration files ... ok
running bootstrap script ... ok
performing post-bootstrap initialization ... sh: line 0: locale: not found
2026-12-29 17:58:13.722 UTC [36] WARNING:  no usable system locales were found
ok
syncing data to disk ... ok

initdb: warning: enabling "trust" authentication for local connections
initdb: hint: You can change this by editing pg_hba.conf or using the option -A, or --auth-local and --auth-host, the next time you run initdb.

Success. You can now start the database server using:

    pg_ctl -D /var/lib/postgresql/data -l logfile start

waiting for server to start....2026-12-29 17:58:25.616 UTC [42] LOG:  starting PostgreSQL 17.12 on x86_64-pc-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit
2026-12-29 17:58:25.658 UTC [42] LOG:  listening on Unix socket "/run/postgresql/.s.PGSQL.5432"
2026-12-29 17:58:25.721 UTC [45] LOG:  database system was shut down at 2026-12-29 17:58:20 UTC
2026-12-29 17:58:25.781 UTC [42] LOG:  database system is ready to accept connections
 done
server started

/usr/local/bin/docker-entrypoint.sh: ignoring /docker-entrypoint-initdb.d/*

waiting for server to shut down....2026-12-29 17:58:25.995 UTC [42] LOG:  received fast shutdown request
2026-12-29 17:58:26.037 UTC [42] LOG:  aborting any active transactions
2026-12-29 17:58:26.056 UTC [42] LOG:  background worker "logical replication launcher" (PID 48) exited with exit code 1
2026-12-29 17:58:26.084 UTC [43] LOG:  shutting down
2026-12-29 17:58:26.141 UTC [43] LOG:  checkpoint starting: shutdown immediate
2026-12-29 17:58:26.259 UTC [43] LOG:  checkpoint complete: wrote 3 buffers (0.0%); 0 WAL file(s) added, 0 removed, 0 recycled; write=0.033 s, sync=0.013 s, total=0.175 s; sync files=2, longest=0.007 s, average=0.007 s; distance=0 kB, estimate=0 kB; lsn=0/1505EE8, redo lsn=0/1505EE8
2026-12-29 17:58:26.294 UTC [42] LOG:  database system is shut down
 done
server stopped

PostgreSQL init process complete; ready for start up.

2026-12-29 17:58:26.508 UTC [1] LOG:  starting PostgreSQL 17.12 on x86_64-pc-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit
2026-12-29 17:58:26.512 UTC [1] LOG:  listening on IPv4 address "0.0.0.0", port 5432
2026-12-29 17:58:26.512 UTC [1] LOG:  listening on IPv6 address "::", port 5432
2026-12-29 17:58:26.561 UTC [1] LOG:  listening on Unix socket "/run/postgresql/.s.PGSQL.5432"
2026-12-29 17:58:26.624 UTC [56] LOG:  database system was shut down at 2026-12-29 17:58:26 UTC
2026-12-29 17:58:26.701 UTC [1] LOG:  database system is ready to accept connections
^C2026-12-29 17:58:27.770 UTC [1] LOG:  received fast shutdown request
2026-12-29 17:58:27.819 UTC [1] LOG:  aborting any active transactions
2026-12-29 17:58:27.840 UTC [1] LOG:  background worker "logical replication launcher" (PID 59) exited with exit code 1
2026-12-29 17:58:27.870 UTC [54] LOG:  shutting down
2026-12-29 17:58:27.891 UTC [54] LOG:  checkpoint starting: shutdown immediate
2026-12-29 17:58:28.008 UTC [54] LOG:  checkpoint complete: wrote 3 buffers (0.0%); 0 WAL file(s) added, 0 removed, 0 recycled; write=0.023 s, sync=0.015 s, total=0.138 s; sync files=2, longest=0.008 s, average=0.008 s; distance=0 kB, estimate=0 kB; lsn=0/1505F60, redo lsn=0/1505F60
2026-12-29 17:58:28.044 UTC [1] LOG:  database system is shut down
[exit 0]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}} {{.RestartCount}}' q4`

```text
running 0 1
[exit 0]
```

## `docker inspect --format '{{.State.Status}}' q5`

```text
running
[exit 0]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}} {{.RestartCount}}' q5`

```text
restarting 1 5
[exit 0]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}} {{.RestartCount}}' q6`

```text
restarting 1 1
[exit 0]
```

# Ctrl+C on a shell that runs a line

`sh -c` and `bash -c` answer in different ways. When the last command of the line runs, `bash` and BusyBox `sh` have become that command, and as process 1 it ignores Ctrl+C. Before that the shell waits for its command: `sh` ends with 130, and `bash` ends only when Ctrl+C comes from a terminal, because then the command it waits for gets the signal too. Ubuntu's `sh` always waits.

## `docker run --name xash1 alpine sh -c 'echo begin; sleep 4; echo end'`

```text
begin
[exit 130]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}}' xash1`

```text
exited 130
[exit 0]
```

## `docker run -it --name xash1t alpine sh -c 'echo begin; sleep 4; echo end'`

```text
begin
^C
[exit 130]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}}' xash1t`

```text
exited 130
[exit 0]
```

## `docker run --name xush1 ubuntu sh -c 'echo begin; sleep 4; echo end'`

```text
begin
[exit 130]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}}' xush1`

```text
exited 130
[exit 0]
```

## `docker run -it --name xush1t ubuntu sh -c 'echo begin; sleep 4; echo end'`

```text
begin
^C
[exit 130]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}}' xush1t`

```text
exited 130
[exit 0]
```

## `docker run --name xubash1 ubuntu bash -c 'echo begin; sleep 4; echo end'`

```text
begin
end
[exit 0]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}}' xubash1`

```text
exited 0
[exit 0]
```

## `docker run -it --name xubash1t ubuntu bash -c 'echo begin; sleep 4; echo end'`

```text
begin
^C
[exit 130]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}}' xubash1t`

```text
exited 130
[exit 0]
```

## `docker run --name xbb1 busybox sh -c 'echo begin; sleep 4; echo end'`

```text
begin
[exit 130]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}}' xbb1`

```text
exited 130
[exit 0]
```

## `docker run -it --name xbb1t busybox sh -c 'echo begin; sleep 4; echo end'`

```text
begin
^C
[exit 130]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}}' xbb1t`

```text
exited 130
[exit 0]
```

## `docker run -it --name xdash ubuntu sh`

```text
# ^C
# echo $?
130
# ^C
# echo $?
130
# sleep 20
^C
# echo $?
130
# nosuch
sh: 5: nosuch: not found
# exit
[exit 127]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}}' xdash`

```text
exited 127
[exit 0]
```

## `docker run --name yash alpine sh -c 'sleep 6'`

```text
(no output)
[exit 0]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}}' yash`

```text
exited 0
[exit 0]
```

## `docker run -it --name yasht alpine sh -c 'sleep 6'`

```text
^C
[exit 0]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}}' yasht`

```text
exited 0
[exit 0]
```

## `docker run --name ybsh busybox sh -c 'sleep 6'`

```text
(no output)
[exit 0]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}}' ybsh`

```text
exited 0
[exit 0]
```

## `docker run -it --name ybsht busybox sh -c 'sleep 6'`

```text
^C
[exit 0]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}}' ybsht`

```text
exited 0
[exit 0]
```

## `docker run --name yush ubuntu sh -c 'sleep 6'`

```text
(no output)
[exit 130]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}}' yush`

```text
exited 130
[exit 0]
```

## `docker run -it --name yusht ubuntu sh -c 'sleep 6'`

```text
^C
[exit 130]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}}' yusht`

```text
exited 130
[exit 0]
```

## `docker run --name yubash ubuntu bash -c 'sleep 6'`

```text
(no output)
[exit 0]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}}' yubash`

```text
exited 0
[exit 0]
```

## `docker run -it --name yubasht ubuntu bash -c 'sleep 6'`

```text
^C
[exit 0]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}}' yubasht`

```text
exited 0
[exit 0]
```

# The restart texts

In this part the engine was busy, so the ages in the STATUS column are longer than the waits above.

## `docker run -d --name crash --restart always alpine sh -c 'echo start; exit 1'`

```text
1a1293b3cbf5306032bebd8212c913e1e98ea507a45f810112cafb09ea3db70d
[exit 0]
```

## `docker ps -a --format 'table {{.Names}}\t{{.Status}}'`

```text
NAMES      STATUS
no         Up 9 seconds
slow       Up 13 seconds
of         Restarting (1) 9 seconds ago
of0        Exited (0) 20 seconds ago
of3        Exited (1) 14 seconds ago
us         Restarting (3) 10 seconds ago
okalways   Restarting (0) 8 seconds ago
crash      Restarting (1) 10 seconds ago
[exit 0]
```

## `docker ps`

```text
CONTAINER ID   IMAGE     COMMAND                  CREATED          STATUS                          PORTS     NAMES
24e87a6ac441   alpine    "false"                  10 seconds ago   Up 9 seconds                              no
5e4a62592eeb   alpine    "sleep 12"               15 seconds ago   Up 13 seconds                             slow
4b03881d9ba7   alpine    "false"                  19 seconds ago   Restarting (1) 9 seconds ago              of
2ddb8a969d56   alpine    "sh -c 'exit 3'"         33 seconds ago   Restarting (3) 11 seconds ago             us
190f6402a878   alpine    "echo ok"                47 seconds ago   Restarting (0) 9 seconds ago              okalways
1a1293b3cbf5   alpine    "sh -c 'echo start; …"   49 seconds ago   Restarting (1) 10 seconds ago             crash
[exit 0]
```

## `docker ps --filter status=restarting --format '{{.Names}}'`

```text
of
us
okalways
crash
[exit 0]
```

## `docker ps --filter status=running --format '{{.Names}}'`

```text
slow
[exit 0]
```

## `docker ps --filter status=exited --format '{{.Names}}'`

```text
no
of0
of3
[exit 0]
```

## `docker inspect --format '{{json .State}} {{.RestartCount}}' crash`

```text
{"Status":"running","Running":true,"Paused":false,"Restarting":false,"OOMKilled":false,"Dead":false,"Pid":6614,"ExitCode":0,"Error":"","StartedAt":"2026-12-29T17:49:00.275224762Z","FinishedAt":"2026-12-29T17:48:46.164777554Z"} 8
[exit 0]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}} {{.RestartCount}}' of3`

```text
exited 1 3
[exit 0]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}} {{.RestartCount}}' of0`

```text
exited 0 0
[exit 0]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}} {{.RestartCount}}' no`

```text
exited 1 0
[exit 0]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}} {{.RestartCount}}' of`

```text
running 0 4
[exit 0]
```

## `docker logs of3`

```text
try
try
try
try
[exit 0]
```

## `docker logs crash`

```text
start
start
start
start
start
start
start
start
start
[exit 0]
```

## `docker exec crash ls`

```text
Error response from daemon: Container 1a1293b3cbf5306032bebd8212c913e1e98ea507a45f810112cafb09ea3db70d is restarting, wait until the container is running
[exit 1]
```

## `docker top crash`

```text
Error response from daemon: Container 1a1293b3cbf5306032bebd8212c913e1e98ea507a45f810112cafb09ea3db70d is restarting, wait until the container is running
[exit 1]
```

## `docker port crash`

```text
(no output)
[exit 0]
```

## `docker pause crash`

```text
Error response from daemon: Container 1a1293b3cbf5306032bebd8212c913e1e98ea507a45f810112cafb09ea3db70d is restarting, wait until the container is running
[exit 1]
```

## `docker rm crash`

```text
Error response from daemon: cannot remove container "crash": container is restarting: stop the container before removing or force remove
[exit 1]
```

## `docker start crash`

```text
crash
[exit 0]
```

## `docker stats --no-stream crash`

```text
CONTAINER ID   NAME      CPU %     MEM USAGE / LIMIT   MEM %     NET I/O   BLOCK I/O   PIDS
1a1293b3cbf5   crash     0.00%     0B / 0B             0.00%     0B / 0B   0B / 0B     0
[exit 0]
```

## `docker diff crash`

```text
(no output)
[exit 0]
```

## `docker unpause crash`

```text
Error response from daemon: Container 1a1293b3cbf5306032bebd8212c913e1e98ea507a45f810112cafb09ea3db70d is not paused
[exit 1]
```

## `docker rename crash crash2`

```text
(no output)
[exit 0]
```

## `docker rename crash2 crash`

```text
(no output)
[exit 0]
```

## `docker update --restart always crash`

```text
crash
[exit 0]
```

## `docker inspect --format '{{json .NetworkSettings.Networks.bridge}}' crash`

```text
{"IPAMConfig":null,"Links":null,"Aliases":null,"DriverOpts":null,"GwPriority":0,"NetworkID":"32a287cd4a06f391ddfc5ee0cb4265254fbd567fe458116657cc3fd6f4690cf4","EndpointID":"","Gateway":"","IPAddress":"","MacAddress":"","IPPrefixLen":0,"IPv6Gateway":"","GlobalIPv6Address":"","GlobalIPv6PrefixLen":0,"DNSNames":null}
[exit 0]
```

## `docker ps -a --format 'table {{.Names}}\t{{.Status}}'`

```text
NAMES      STATUS
no         Exited (1) 19 seconds ago
slow       Up 6 seconds
of         Restarting (1) Less than a second ago
of0        Exited (0) 33 seconds ago
of3        Exited (1) 27 seconds ago
us         Restarting (3) 8 seconds ago
okalways   Restarting (0) 6 seconds ago
crash      Restarting (1) 6 seconds ago
[exit 0]
```

## `docker inspect --format '{{.State.Status}} {{.State.Running}} {{.State.Restarting}} {{.State.Pid}} {{.RestartCount}}' crash`

```text
restarting true true 0 9
[exit 0]
```

## `docker stop crash`

```text
crash
[exit 0]
```

## `docker inspect --format '{{json .State}} {{.RestartCount}}' crash`

```text
{"Status":"exited","Running":false,"Paused":false,"Restarting":false,"OOMKilled":false,"Dead":false,"Pid":0,"ExitCode":1,"Error":"","StartedAt":"2026-12-29T17:49:00.275224762Z","FinishedAt":"2026-12-29T17:49:03.120099819Z"} 9
[exit 0]
```

## `docker start crash`

```text
crash
[exit 0]
```

## `docker inspect --format '{{.State.Status}} {{.RestartCount}}' crash`

```text
running 1
[exit 0]
```

## `docker restart us`

```text
us
[exit 0]
```

## `docker inspect --format '{{.State.Status}} {{.RestartCount}}' us`

```text
running 1
[exit 0]
```

The next command met the container in the moment its process ended, which is why the daemon could not change the limits of a process that was gone. The new policy counted all the same: the container stayed stopped. The simulator has no such moment, so there the command works.

## `docker update --restart no crash`

```text
Error response from daemon: Cannot update container 1a1293b3cbf5306032bebd8212c913e1e98ea507a45f810112cafb09ea3db70d: cannot update a stopped container
[exit 1]
```

## `docker inspect --format '{{.State.Status}} {{.RestartCount}}' crash`

```text
exited 3
[exit 0]
```

## `docker kill okalways`

```text
okalways
[exit 0]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}} {{.RestartCount}}' okalways`

```text
exited 0 9
[exit 0]
```

## `docker rm -f us`

```text
us
[exit 0]
```

## `docker inspect --format '{{.State.Status}} {{.RestartCount}}' slow`

```text
running 2
[exit 0]
```

## `docker kill slow`

```text
slow
[exit 0]
```

## `docker inspect --format '{{.State.Status}} {{.State.ExitCode}} {{.RestartCount}}' slow`

```text
exited 137 2
[exit 0]
```

## `docker run --rm --restart always alpine true`

```text
docker: conflicting options: cannot specify both --restart and --rm

Run 'docker run --help' for more information
[exit 125]
```

## `docker ps -a --format 'table {{.Names}}\t{{.Status}}'`

```text
NAMES      STATUS
no         Exited (1) 40 seconds ago
slow       Exited (137) 1 second ago
of         Restarting (1) 1 second ago
of0        Exited (0) 54 seconds ago
of3        Exited (1) 49 seconds ago
okalways   Exited (0) 12 seconds ago
crash      Exited (1) 8 seconds ago
[exit 0]
```

## `docker inspect --format '{{json .State}} {{.RestartCount}}' crash`

```text
{"Status":"restarting","Running":true,"Paused":false,"Restarting":true,"OOMKilled":false,"Dead":false,"Pid":0,"ExitCode":1,"Error":"","StartedAt":"2026-12-29T17:50:30.943554403Z","FinishedAt":"2026-12-29T17:50:31.370311627Z"} 9
[exit 0]
```

## `docker ps -a --format 'table {{.Names}}\t{{.Status}}'`

```text
NAMES     STATUS
crash     Restarting (1) 1 second ago
[exit 0]
```

## `docker stop crash`

```text
crash
[exit 0]
```

## `docker logs -f q5`

```text
try
try
try
try
try
[exit 0]
```

## `docker logs -f q6`

```text
try
[exit 0]
```
