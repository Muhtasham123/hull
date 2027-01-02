# Real output: postgres keeps its data

Recorded on 2 January 2027 with Docker client and engine 29.10.2, in the codespace of this project. The terminal was 160 columns wide. Read [README.md](README.md) first for the known oddities. Commands without a prompt are typed in `/home/student`, whose owner is the user with number 1000; this computer calls that user `node`, and the simulator calls it `student`. Color codes were taken out.

## What to take from it

- **`postgres:latest` is version 19 here.** Its volume belongs at `/var/lib/postgresql`. Version 17 has it at `/var/lib/postgresql/data`.
- **A folder that holds a database is used as it is.** The setup is skipped and no password is needed.

## postgres:17-alpine

Before these blocks: `docker run -d --name pga -e POSTGRES_PASSWORD=secret -v pga-data:/var/lib/postgresql/data postgres:17-alpine`, then a wait of 11 seconds.

### `docker inspect pga`

```text
[
    {
        "Id": "875636b3f8d379a01de313b10f9b0a53580fad1f6ba80325cbea1003b0e2a9f7",
        "Created": "2027-01-02T12:19:05.556343974Z",
        "Path": "docker-entrypoint.sh",
        "Args": [
            "postgres"
        ],
        "State": {
            "Status": "running",
            "Running": true,
            "Paused": false,
            "Restarting": false,
            "OOMKilled": false,
            "Dead": false,
            "Pid": 65453,
            "ExitCode": 0,
            "Error": "",
            "StartedAt": "2027-01-02T12:19:05.734310367Z",
            "FinishedAt": "0001-01-01T00:00:00Z"
        },
        "Image": "sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325",
        "ResolvConfPath": "/var/lib/docker/containers/875636b3f8d379a01de313b10f9b0a53580fad1f6ba80325cbea1003b0e2a9f7/resolv.conf",
        "HostnamePath": "/var/lib/docker/containers/875636b3f8d379a01de313b10f9b0a53580fad1f6ba80325cbea1003b0e2a9f7/hostname",
        "HostsPath": "/var/lib/docker/containers/875636b3f8d379a01de313b10f9b0a53580fad1f6ba80325cbea1003b0e2a9f7/hosts",
        "LogPath": "/var/lib/docker/containers/875636b3f8d379a01de313b10f9b0a53580fad1f6ba80325cbea1003b0e2a9f7/875636b3f8d379a01de313b10f9b0a53580fad1f6ba80325cbea1003b0e2a9f7-json.log",
        "Name": "/pga",
        "RestartCount": 0,
        "Driver": "overlayfs",
        "Platform": "linux",
        "MountLabel": "",
        "ProcessLabel": "",
        "AppArmorProfile": "docker-default",
        "ExecIDs": null,
        "HostConfig": {
            "Binds": [
                "pga-data:/var/lib/postgresql/data"
            ],
            "ContainerIDFile": "",
            "LogConfig": {
                "Type": "json-file",
                "Config": {}
            },
            "NetworkMode": "bridge",
            "PortBindings": {},
            "RestartPolicy": {
                "Name": "no",
                "MaximumRetryCount": 0
            },
            "AutoRemove": false,
            "VolumeDriver": "",
            "VolumesFrom": null,
            "ConsoleSize": [
                0,
                0
            ],
            "CapAdd": null,
            "CapDrop": null,
            "CgroupnsMode": "private",
            "Dns": null,
            "DnsOptions": [],
            "DnsSearch": [],
            "ExtraHosts": null,
            "GroupAdd": null,
            "IpcMode": "private",
            "Cgroup": "",
            "Links": null,
            "OomScoreAdj": 0,
            "PidMode": "",
            "Privileged": false,
            "PublishAllPorts": false,
            "ReadonlyRootfs": false,
            "SecurityOpt": null,
            "UTSMode": "",
            "UsernsMode": "",
            "ShmSize": 67108864,
            "Runtime": "runc",
            "Isolation": "",
            "CpuShares": 0,
            "Memory": 0,
            "NanoCpus": 0,
            "CgroupParent": "",
            "BlkioWeight": 0,
            "BlkioWeightDevice": [],
            "BlkioDeviceReadBps": [],
            "BlkioDeviceWriteBps": [],
            "BlkioDeviceReadIOps": [],
            "BlkioDeviceWriteIOps": [],
            "CpuPeriod": 0,
            "CpuQuota": 0,
            "CpuRealtimePeriod": 0,
            "CpuRealtimeRuntime": 0,
            "CpusetCpus": "",
            "CpusetMems": "",
            "Devices": [],
            "DeviceCgroupRules": null,
            "DeviceRequests": null,
            "MemoryReservation": 0,
            "MemorySwap": 0,
            "MemorySwappiness": null,
            "OomKillDisable": null,
            "PidsLimit": null,
            "Ulimits": null,
            "CpuCount": 0,
            "CpuPercent": 0,
            "IOMaximumIOps": 0,
            "IOMaximumBandwidth": 0,
            "MaskedPaths": [
                "/proc/acpi",
                "/proc/asound",
                "/proc/interrupts",
                "/proc/kcore",
                "/proc/keys",
                "/proc/latency_stats",
                "/proc/sched_debug",
                "/proc/scsi",
                "/proc/timer_list",
                "/proc/timer_stats",
                "/sys/devices/virtual/powercap",
                "/sys/firmware"
            ],
            "ReadonlyPaths": [
                "/proc/bus",
                "/proc/fs",
                "/proc/irq",
                "/proc/sys",
                "/proc/sysrq-trigger"
            ]
        },
        "Storage": {
            "RootFS": {
                "Snapshot": {
                    "Name": "overlayfs"
                }
            }
        },
        "Mounts": [
            {
                "Type": "volume",
                "Name": "pga-data",
                "Source": "/var/lib/docker/volumes/pga-data/_data",
                "Destination": "/var/lib/postgresql/data",
                "Driver": "local",
                "Mode": "z",
                "RW": true,
                "Propagation": ""
            }
        ],
        "Config": {
            "Hostname": "875636b3f8d3",
            "Domainname": "",
            "User": "",
            "AttachStdin": false,
            "AttachStdout": false,
            "AttachStderr": false,
            "ExposedPorts": {
                "5432/tcp": {}
            },
            "Tty": false,
            "OpenStdin": false,
            "StdinOnce": false,
            "Env": [
                "POSTGRES_PASSWORD=secret",
                "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
                "GOSU_VERSION=1.20",
                "LANG=en_US.utf8",
                "PG_MAJOR=17",
                "PG_VERSION=17.12",
                "PG_SHA256=9cf136a703d8ee2f83465c43be4e9e8e7930c82b0bfba13be7e2537be769ac55",
                "DOCKER_PG_LLVM_DEPS=llvm22-dev \t\tclang22",
                "PGDATA=/var/lib/postgresql/data"
            ],
            "Cmd": [
                "postgres"
            ],
            "Image": "postgres:17-alpine",
            "Volumes": {
                "/var/lib/postgresql/data": {}
            },
            "WorkingDir": "/",
            "Entrypoint": [
                "docker-entrypoint.sh"
            ],
            "Labels": {},
            "StopSignal": "SIGINT"
        },
        "NetworkSettings": {
            "SandboxID": "6e2d825fd96e1e9b5b87e500282f0bf797e3290f89e297d48cab6f56806de022",
            "SandboxKey": "/var/run/docker/netns/6e2d825fd96e",
            "Ports": {
                "5432/tcp": null
            },
            "Networks": {
                "bridge": {
                    "IPAMConfig": null,
                    "Links": null,
                    "Aliases": null,
                    "DriverOpts": null,
                    "GwPriority": 0,
                    "NetworkID": "6a72f615637101224c8318c714ed01bae56ab83d47f3c097b34ff3bc3fec8563",
                    "EndpointID": "189330040c7f96b6019a518e7b6999102fce0ae4dad2cfabdd217db3547470d7",
                    "Gateway": "172.17.0.1",
                    "IPAddress": "172.17.0.7",
                    "MacAddress": "56:fc:83:99:72:4b",
                    "IPPrefixLen": 16,
                    "IPv6Gateway": "",
                    "GlobalIPv6Address": "",
                    "GlobalIPv6PrefixLen": 0,
                    "DNSNames": null
                }
            }
        },
        "ImageManifestDescriptor": {
            "mediaType": "application/vnd.oci.image.manifest.v1+json",
            "digest": "sha256:a14efa697bb582f59212a4f2005ba9429e8d5d1211c0473420c5355b81413006",
            "size": 2680,
            "annotations": {
                "com.docker.official-images.bashbrew.arch": "amd64",
                "org.opencontainers.image.base.digest": "sha256:4982316723c1242097cdb63f1362899011d8f95168da8a619a774453b7d9e1c1",
                "org.opencontainers.image.base.name": "alpine:3.25",
                "org.opencontainers.image.created": "2026-12-16T02:22:39Z",
                "org.opencontainers.image.revision": "5f4fd2610c1a678ef1bc7ec2962e39f32d895387",
                "org.opencontainers.image.source": "https://github.com/docker-library/postgres.git#5f4fd2610c1a678ef1bc7ec2962e39f32d895387:17/alpine3.25",
                "org.opencontainers.image.url": "https://hub.docker.com/_/postgres",
                "org.opencontainers.image.version": "17.12-alpine3.25"
            },
            "platform": {
                "architecture": "amd64",
                "os": "linux"
            }
        }
    }
]
[exit 0]
```

### `docker exec pga psql -U postgres -c 'create table notes (id serial primary key, body text)'`

```text
CREATE TABLE
[exit 0]
```

### `docker exec pga psql -U postgres -c 'CREATE TABLE notes (id int);'`

```text
ERROR:  relation "notes" already exists
[exit 1]
```

### `docker exec pga psql -U postgres -c 'create table if not exists notes (id int)'`

```text
CREATE TABLE
NOTICE:  relation "notes" already exists, skipping
[exit 0]
```

### `docker exec pga psql -U postgres -c "insert into notes (body) values ('Buy milk')"`

```text
INSERT 0 1
[exit 0]
```

### `docker exec pga psql -U postgres -c "INSERT INTO notes (body) VALUES ('Call Ana'), ('It''s late');"`

```text
INSERT 0 2
[exit 0]
```

### `docker exec pga psql -U postgres -c 'select * from notes'`

```text
 id |   body
----+-----------
  1 | Buy milk
  2 | Call Ana
  3 | It's late
(3 rows)
[exit 0]
```

### `docker exec pga psql -U postgres -c 'SELECT body FROM notes;'`

```text
   body
-----------
 Buy milk
 Call Ana
 It's late
(3 rows)
[exit 0]
```

### `docker exec pga psql -U postgres -c 'select body, id from notes'`

```text
   body    | id
-----------+----
 Buy milk  |  1
 Call Ana  |  2
 It's late |  3
(3 rows)
[exit 0]
```

### `docker exec pga psql -U postgres -c 'select count(*) from notes'`

```text
 count
-------
     3
(1 row)
[exit 0]
```

### `docker exec pga psql -U postgres -c 'select * from notes where id = 2'`

```text
 id |   body
----+----------
  2 | Call Ana
(1 row)
[exit 0]
```

### `docker exec pga psql -U postgres -c 'select * from notes order by id desc'`

```text
 id |   body
----+-----------
  3 | It's late
  2 | Call Ana
  1 | Buy milk
(3 rows)
[exit 0]
```

### `docker exec pga psql -U postgres -c 'select * from nope'`

```text
ERROR:  relation "nope" does not exist
LINE 1: select * from nope
                      ^
[exit 1]
```

### `docker exec pga psql -U postgres -c 'select nope from notes'`

```text
ERROR:  column "nope" does not exist
LINE 1: select nope from notes
               ^
[exit 1]
```

### `docker exec pga psql -U postgres -c "insert into nope values (1)"`

```text
ERROR:  relation "nope" does not exist
LINE 1: insert into nope values (1)
                    ^
[exit 1]
```

### `docker exec pga psql -U postgres -c "insert into notes (nope) values (1)"`

```text
ERROR:  column "nope" of relation "notes" does not exist
LINE 1: insert into notes (nope) values (1)
                           ^
[exit 1]
```

### `docker exec pga psql -U postgres -c "insert into notes values (1, 'again')"`

```text
ERROR:  duplicate key value violates unique constraint "notes_pkey"
DETAIL:  Key (id)=(1) already exists.
[exit 1]
```

### `docker exec pga psql -U postgres -c "insert into notes values (10)"`

```text
INSERT 0 1
[exit 0]
```

### `docker exec pga psql -U postgres -c "insert into notes (body) values ('a', 'b')"`

```text
ERROR:  INSERT has more expressions than target columns
LINE 1: insert into notes (body) values ('a', 'b')
                                              ^
[exit 1]
```

### `docker exec pga psql -U postgres -c "insert into notes (id, body) values ('x', 'b')"`

```text
ERROR:  invalid input syntax for type integer: "x"
LINE 1: insert into notes (id, body) values ('x', 'b')
                                             ^
[exit 1]
```

### `docker exec pga psql -U postgres -c "insert into notes (id) values (11), (12)"`

```text
INSERT 0 2
[exit 0]
```

### `docker exec pga psql -U postgres -c 'select * from notes'`

```text
 id |   body
----+-----------
  1 | Buy milk
  2 | Call Ana
  3 | It's late
 10 |
 11 |
 12 |
(6 rows)
[exit 0]
```

### `docker exec pga psql -U postgres -c 'create table menu (dish varchar(20), price integer, vegan boolean)'`

```text
CREATE TABLE
[exit 0]
```

### `docker exec pga psql -U postgres -c "insert into menu values ('Soup', 5, true), ('Fish and chips', 12, false), ('Tea', null, null)"`

```text
INSERT 0 3
[exit 0]
```

### `docker exec pga psql -U postgres -c 'select * from menu'`

```text
      dish      | price | vegan
----------------+-------+-------
 Soup           |     5 | t
 Fish and chips |    12 | f
 Tea            |       |
(3 rows)
[exit 0]
```

### `docker exec pga psql -U postgres -c "insert into menu values (1, 'x', true)"`

```text
ERROR:  invalid input syntax for type integer: "x"
LINE 1: insert into menu values (1, 'x', true)
                                    ^
[exit 1]
```

### `docker exec pga psql -U postgres -c "insert into menu values (7, 8)"`

```text
INSERT 0 1
[exit 0]
```

### `docker exec pga psql -U postgres -c "insert into menu values ('A very very long dish name', 5, true)"`

```text
ERROR:  value too long for type character varying(20)
[exit 1]
```

### `docker exec pga psql -U postgres -c "insert into menu values ('a', 5, true, 9)"`

```text
ERROR:  INSERT has more expressions than target columns
LINE 1: insert into menu values ('a', 5, true, 9)
                                               ^
[exit 1]
```

### `docker exec pga psql -U postgres -c 'select * from menu where dish = 1'`

```text
ERROR:  operator does not exist: character varying = integer
LINE 1: select * from menu where dish = 1
                                      ^
HINT:  No operator matches the given name and argument types. You might need to add explicit type casts.
[exit 1]
```

### `docker exec pga psql -U postgres -c 'create table empty (name text)'`

```text
CREATE TABLE
[exit 0]
```

### `docker exec pga psql -U postgres -c 'select * from empty'`

```text
 name
------
(0 rows)
[exit 0]
```

### `docker exec pga psql -U postgres -c '\dt'`

```text
         List of relations
 Schema | Name  | Type  |  Owner
--------+-------+-------+----------
 public | empty | table | postgres
 public | menu  | table | postgres
 public | notes | table | postgres
(3 rows)
[exit 0]
```

### `docker exec pga psql -U postgres -c '\l'`

```text
                                                    List of databases
   Name    |  Owner   | Encoding | Locale Provider |  Collate   |   Ctype    | Locale | ICU Rules |   Access privileges
-----------+----------+----------+-----------------+------------+------------+--------+-----------+-----------------------
 postgres  | postgres | UTF8     | libc            | en_US.utf8 | en_US.utf8 |        |           |
 template0 | postgres | UTF8     | libc            | en_US.utf8 | en_US.utf8 |        |           | =c/postgres          +
           |          |          |                 |            |            |        |           | postgres=CTc/postgres
 template1 | postgres | UTF8     | libc            | en_US.utf8 | en_US.utf8 |        |           | =c/postgres          +
           |          |          |                 |            |            |        |           | postgres=CTc/postgres
(3 rows)
[exit 0]
```

### `docker exec pga psql -U postgres -c '\d notes'`

```text
                            Table "public.notes"
 Column |  Type   | Collation | Nullable |              Default
--------+---------+-----------+----------+-----------------------------------
 id     | integer |           | not null | nextval('notes_id_seq'::regclass)
 body   | text    |           |          |
Indexes:
    "notes_pkey" PRIMARY KEY, btree (id)
[exit 0]
```

### `docker exec pga psql -U postgres -c 'drop table empty'`

```text
DROP TABLE
[exit 0]
```

### `docker exec pga psql -U postgres -c 'drop table empty'`

```text
ERROR:  table "empty" does not exist
[exit 1]
```

### `docker exec pga psql -U postgres -c 'selec 1'`

```text
ERROR:  syntax error at or near "selec"
LINE 1: selec 1
        ^
[exit 1]
```

### `docker exec pga psql -U postgres -c 'create table x'`

```text
ERROR:  syntax error at end of input
LINE 1: create table x
                      ^
[exit 1]
```

### `docker exec pga psql -U postgres -c ''`

```text
(no output)
[exit 0]
```

### `docker exec pga psql -U postgres -c 'select 1; select 2'`

```text
 ?column?
----------
        1
(1 row)

 ?column?
----------
        2
(1 row)
[exit 0]
```

### `docker exec pga psql -U postgres -c 'select 1' -c 'select 2'`

```text
 ?column?
----------
        1
(1 row)

 ?column?
----------
        2
(1 row)
[exit 0]
```

### `docker exec pga psql -U postgres -c 'create table One (A int, B int)'`

```text
CREATE TABLE
[exit 0]
```

### `docker exec pga psql -U postgres -c 'select * from ONE'`

```text
 a | b
---+---
(0 rows)
[exit 0]
```

### `docker exec pga psql -U postgres -d nope -c 'select 1'`

```text
psql: error: connection to server on socket "/run/postgresql/.s.PGSQL.5432" failed: FATAL:  database "nope" does not exist
[exit 2]
```

### `docker exec pga psql -U postgres postgres -c 'select * from notes'`

```text
 id |   body
----+-----------
  1 | Buy milk
  2 | Call Ana
  3 | It's late
 10 |
 11 |
 12 |
(6 rows)
[exit 0]
```

### `docker exec pga psql -c 'select 1'`

```text
psql: error: connection to server on socket "/run/postgresql/.s.PGSQL.5432" failed: FATAL:  role "root" does not exist
[exit 2]
```

### `docker exec -u postgres pga psql -c 'select * from empty'`

```text
ERROR:  relation "empty" does not exist
LINE 1: select * from empty
                      ^
[exit 1]
```

### `docker exec pga psql -U postgres -t -c 'select body from notes'`

```text
 Buy milk
 Call Ana
 It's late



[exit 0]
```

### `docker exec pga psql -U postgres -tAc 'select body from notes'`

```text
Buy milk
Call Ana
It's late
[exit 0]
```

### `docker exec pga psql --version`

```text
psql (PostgreSQL) 17.12
[exit 0]
```

### `docker exec pga ls -la /var/lib/postgresql/data`

```text
total 136
drwx------   19 postgres postgres      4096 Jan  2 12:19 .
drwxrwxrwt    1 postgres postgres      4096 Dec 16 02:25 ..
-rw-------    1 postgres postgres         3 Jan  2 12:19 PG_VERSION
drwx------    5 postgres postgres      4096 Jan  2 12:19 base
drwx------    2 postgres postgres      4096 Jan  2 12:19 global
drwx------    2 postgres postgres      4096 Jan  2 12:19 pg_commit_ts
drwx------    2 postgres postgres      4096 Jan  2 12:19 pg_dynshmem
-rw-------    1 postgres postgres      5743 Jan  2 12:19 pg_hba.conf
-rw-------    1 postgres postgres      2640 Jan  2 12:19 pg_ident.conf
drwx------    4 postgres postgres      4096 Jan  2 12:19 pg_logical
drwx------    4 postgres postgres      4096 Jan  2 12:19 pg_multixact
drwx------    2 postgres postgres      4096 Jan  2 12:19 pg_notify
drwx------    2 postgres postgres      4096 Jan  2 12:19 pg_replslot
drwx------    2 postgres postgres      4096 Jan  2 12:19 pg_serial
drwx------    2 postgres postgres      4096 Jan  2 12:19 pg_snapshots
drwx------    2 postgres postgres      4096 Jan  2 12:19 pg_stat
drwx------    2 postgres postgres      4096 Jan  2 12:19 pg_stat_tmp
drwx------    2 postgres postgres      4096 Jan  2 12:19 pg_subtrans
drwx------    2 postgres postgres      4096 Jan  2 12:19 pg_tblspc
drwx------    2 postgres postgres      4096 Jan  2 12:19 pg_twophase
drwx------    4 postgres postgres      4096 Jan  2 12:19 pg_wal
drwx------    2 postgres postgres      4096 Jan  2 12:19 pg_xact
-rw-------    1 postgres postgres        88 Jan  2 12:19 postgresql.auto.conf
-rw-------    1 postgres postgres     30940 Jan  2 12:19 postgresql.conf
-rw-------    1 postgres postgres        24 Jan  2 12:19 postmaster.opts
-rw-------    1 postgres postgres        90 Jan  2 12:19 postmaster.pid
[exit 0]
```

### `docker exec pga sh -c 'ls -la $PGDATA'`

```text
total 136
drwx------   19 postgres postgres      4096 Jan  2 12:19 .
drwxrwxrwt    1 postgres postgres      4096 Dec 16 02:25 ..
-rw-------    1 postgres postgres         3 Jan  2 12:19 PG_VERSION
drwx------    5 postgres postgres      4096 Jan  2 12:19 base
drwx------    2 postgres postgres      4096 Jan  2 12:19 global
drwx------    2 postgres postgres      4096 Jan  2 12:19 pg_commit_ts
drwx------    2 postgres postgres      4096 Jan  2 12:19 pg_dynshmem
-rw-------    1 postgres postgres      5743 Jan  2 12:19 pg_hba.conf
-rw-------    1 postgres postgres      2640 Jan  2 12:19 pg_ident.conf
drwx------    4 postgres postgres      4096 Jan  2 12:19 pg_logical
drwx------    4 postgres postgres      4096 Jan  2 12:19 pg_multixact
drwx------    2 postgres postgres      4096 Jan  2 12:19 pg_notify
drwx------    2 postgres postgres      4096 Jan  2 12:19 pg_replslot
drwx------    2 postgres postgres      4096 Jan  2 12:19 pg_serial
drwx------    2 postgres postgres      4096 Jan  2 12:19 pg_snapshots
drwx------    2 postgres postgres      4096 Jan  2 12:19 pg_stat
drwx------    2 postgres postgres      4096 Jan  2 12:19 pg_stat_tmp
drwx------    2 postgres postgres      4096 Jan  2 12:19 pg_subtrans
drwx------    2 postgres postgres      4096 Jan  2 12:19 pg_tblspc
drwx------    2 postgres postgres      4096 Jan  2 12:19 pg_twophase
drwx------    4 postgres postgres      4096 Jan  2 12:19 pg_wal
drwx------    2 postgres postgres      4096 Jan  2 12:19 pg_xact
-rw-------    1 postgres postgres        88 Jan  2 12:19 postgresql.auto.conf
-rw-------    1 postgres postgres     30940 Jan  2 12:19 postgresql.conf
-rw-------    1 postgres postgres        24 Jan  2 12:19 postmaster.opts
-rw-------    1 postgres postgres        90 Jan  2 12:19 postmaster.pid
[exit 0]
```

### `docker rm -f pga`

```text
pga
[exit 0]
```

After `docker run -d --name pga -v pga-data:/var/lib/postgresql/data postgres:17-alpine`, without a password, and 3 seconds:

### `docker logs pga`

```text

PostgreSQL Database directory appears to contain a database; Skipping initialization

2027-01-02 12:19:26.161 UTC [1] LOG:  starting PostgreSQL 17.12 on x86_64-pc-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit
2027-01-02 12:19:26.163 UTC [1] LOG:  listening on IPv4 address "0.0.0.0", port 5432
2027-01-02 12:19:26.163 UTC [1] LOG:  listening on IPv6 address "::", port 5432
2027-01-02 12:19:26.166 UTC [1] LOG:  listening on Unix socket "/run/postgresql/.s.PGSQL.5432"
2027-01-02 12:19:26.174 UTC [28] LOG:  database system was interrupted; last known up at 2027-01-02 12:19:10 UTC
2027-01-02 12:19:26.317 UTC [28] LOG:  database system was not properly shut down; automatic recovery in progress
2027-01-02 12:19:26.321 UTC [28] LOG:  redo starts at 0/1505F60
2027-01-02 12:19:26.327 UTC [28] LOG:  invalid record length at 0/1546EF8: expected at least 24, got 0
2027-01-02 12:19:26.327 UTC [28] LOG:  redo done at 0/1546EC0 system usage: CPU: user: 0.00 s, system: 0.00 s, elapsed: 0.00 s
2027-01-02 12:19:26.348 UTC [26] LOG:  checkpoint starting: end-of-recovery immediate wait
2027-01-02 12:19:26.389 UTC [26] LOG:  checkpoint complete: wrote 66 buffers (0.4%); 0 WAL file(s) added, 0 removed, 0 recycled; write=0.013 s, sync=0.021 s, total=0.042 s; sync files=46, longest=0.010 s, average=0.001 s; distance=260 kB, estimate=260 kB; lsn=0/1546EF8, redo lsn=0/1546EF8
2027-01-02 12:19:26.394 UTC [1] LOG:  database system is ready to accept connections
[exit 0]
```

### `docker exec pga psql -U postgres -c 'select * from notes'`

```text
 id |   body
----+-----------
  1 | Buy milk
  2 | Call Ana
  3 | It's late
 10 |
 11 |
 12 |
(6 rows)
[exit 0]
```

After `docker stop pga; docker rm pga`, the same `docker run` with a password, and 3 seconds:

### `docker logs pga`

```text

PostgreSQL Database directory appears to contain a database; Skipping initialization

2027-01-02 12:19:29.896 UTC [1] LOG:  starting PostgreSQL 17.12 on x86_64-pc-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit
2027-01-02 12:19:29.897 UTC [1] LOG:  listening on IPv4 address "0.0.0.0", port 5432
2027-01-02 12:19:29.897 UTC [1] LOG:  listening on IPv6 address "::", port 5432
2027-01-02 12:19:29.901 UTC [1] LOG:  listening on Unix socket "/run/postgresql/.s.PGSQL.5432"
2027-01-02 12:19:29.908 UTC [29] LOG:  database system was shut down at 2027-01-02 12:19:29 UTC
2027-01-02 12:19:29.915 UTC [1] LOG:  database system is ready to accept connections
[exit 0]
```

### `docker run --rm -v pga-data:/look alpine ls -la /look`

```text
total 136
drwx------   19 70       70            4096 Jan  2 12:19 .
drwxr-xr-x    1 root     root          4096 Jan  2 12:19 ..
-rw-------    1 70       70               3 Jan  2 12:19 PG_VERSION
drwx------    5 70       70            4096 Jan  2 12:19 base
drwx------    2 70       70            4096 Jan  2 12:19 global
drwx------    2 70       70            4096 Jan  2 12:19 pg_commit_ts
drwx------    2 70       70            4096 Jan  2 12:19 pg_dynshmem
-rw-------    1 70       70            5743 Jan  2 12:19 pg_hba.conf
-rw-------    1 70       70            2640 Jan  2 12:19 pg_ident.conf
drwx------    4 70       70            4096 Jan  2 12:19 pg_logical
drwx------    4 70       70            4096 Jan  2 12:19 pg_multixact
drwx------    2 70       70            4096 Jan  2 12:19 pg_notify
drwx------    2 70       70            4096 Jan  2 12:19 pg_replslot
drwx------    2 70       70            4096 Jan  2 12:19 pg_serial
drwx------    2 70       70            4096 Jan  2 12:19 pg_snapshots
drwx------    2 70       70            4096 Jan  2 12:19 pg_stat
drwx------    2 70       70            4096 Jan  2 12:19 pg_stat_tmp
drwx------    2 70       70            4096 Jan  2 12:19 pg_subtrans
drwx------    2 70       70            4096 Jan  2 12:19 pg_tblspc
drwx------    2 70       70            4096 Jan  2 12:19 pg_twophase
drwx------    4 70       70            4096 Jan  2 12:19 pg_wal
drwx------    2 70       70            4096 Jan  2 12:19 pg_xact
-rw-------    1 70       70              88 Jan  2 12:19 postgresql.auto.conf
-rw-------    1 70       70           30940 Jan  2 12:19 postgresql.conf
-rw-------    1 70       70              24 Jan  2 12:19 postmaster.opts
-rw-------    1 70       70              90 Jan  2 12:19 postmaster.pid
[exit 0]
```

### `docker run --rm -v pga-data:/look alpine du -s /look`

```text
39568	/look
[exit 0]
```

## postgres:latest

Before these blocks: `docker run -d --name pgb -e POSTGRES_PASSWORD=secret -v pgb-data:/var/lib/postgresql postgres`, then a wait of 11 seconds.

### `docker inspect pgb`

```text
[
    {
        "Id": "480a610703b72cc5be273344b89871cff5693e0cc41fb3e6d06fd24554a7919c",
        "Created": "2027-01-02T12:19:05.558967883Z",
        "Path": "docker-entrypoint.sh",
        "Args": [
            "postgres"
        ],
        "State": {
            "Status": "running",
            "Running": true,
            "Paused": false,
            "Restarting": false,
            "OOMKilled": false,
            "Dead": false,
            "Pid": 65483,
            "ExitCode": 0,
            "Error": "",
            "StartedAt": "2027-01-02T12:19:05.741403419Z",
            "FinishedAt": "0001-01-01T00:00:00Z"
        },
        "Image": "sha256:a3b48114862b375a73475637947e96ac529f8833eb805f85e9b3c7257e5f03e8",
        "ResolvConfPath": "/var/lib/docker/containers/480a610703b72cc5be273344b89871cff5693e0cc41fb3e6d06fd24554a7919c/resolv.conf",
        "HostnamePath": "/var/lib/docker/containers/480a610703b72cc5be273344b89871cff5693e0cc41fb3e6d06fd24554a7919c/hostname",
        "HostsPath": "/var/lib/docker/containers/480a610703b72cc5be273344b89871cff5693e0cc41fb3e6d06fd24554a7919c/hosts",
        "LogPath": "/var/lib/docker/containers/480a610703b72cc5be273344b89871cff5693e0cc41fb3e6d06fd24554a7919c/480a610703b72cc5be273344b89871cff5693e0cc41fb3e6d06fd24554a7919c-json.log",
        "Name": "/pgb",
        "RestartCount": 0,
        "Driver": "overlayfs",
        "Platform": "linux",
        "MountLabel": "",
        "ProcessLabel": "",
        "AppArmorProfile": "docker-default",
        "ExecIDs": null,
        "HostConfig": {
            "Binds": [
                "pgb-data:/var/lib/postgresql"
            ],
            "ContainerIDFile": "",
            "LogConfig": {
                "Type": "json-file",
                "Config": {}
            },
            "NetworkMode": "bridge",
            "PortBindings": {},
            "RestartPolicy": {
                "Name": "no",
                "MaximumRetryCount": 0
            },
            "AutoRemove": false,
            "VolumeDriver": "",
            "VolumesFrom": null,
            "ConsoleSize": [
                0,
                0
            ],
            "CapAdd": null,
            "CapDrop": null,
            "CgroupnsMode": "private",
            "Dns": null,
            "DnsOptions": [],
            "DnsSearch": [],
            "ExtraHosts": null,
            "GroupAdd": null,
            "IpcMode": "private",
            "Cgroup": "",
            "Links": null,
            "OomScoreAdj": 0,
            "PidMode": "",
            "Privileged": false,
            "PublishAllPorts": false,
            "ReadonlyRootfs": false,
            "SecurityOpt": null,
            "UTSMode": "",
            "UsernsMode": "",
            "ShmSize": 67108864,
            "Runtime": "runc",
            "Isolation": "",
            "CpuShares": 0,
            "Memory": 0,
            "NanoCpus": 0,
            "CgroupParent": "",
            "BlkioWeight": 0,
            "BlkioWeightDevice": [],
            "BlkioDeviceReadBps": [],
            "BlkioDeviceWriteBps": [],
            "BlkioDeviceReadIOps": [],
            "BlkioDeviceWriteIOps": [],
            "CpuPeriod": 0,
            "CpuQuota": 0,
            "CpuRealtimePeriod": 0,
            "CpuRealtimeRuntime": 0,
            "CpusetCpus": "",
            "CpusetMems": "",
            "Devices": [],
            "DeviceCgroupRules": null,
            "DeviceRequests": null,
            "MemoryReservation": 0,
            "MemorySwap": 0,
            "MemorySwappiness": null,
            "OomKillDisable": null,
            "PidsLimit": null,
            "Ulimits": null,
            "CpuCount": 0,
            "CpuPercent": 0,
            "IOMaximumIOps": 0,
            "IOMaximumBandwidth": 0,
            "MaskedPaths": [
                "/proc/acpi",
                "/proc/asound",
                "/proc/interrupts",
                "/proc/kcore",
                "/proc/keys",
                "/proc/latency_stats",
                "/proc/sched_debug",
                "/proc/scsi",
                "/proc/timer_list",
                "/proc/timer_stats",
                "/sys/devices/virtual/powercap",
                "/sys/firmware"
            ],
            "ReadonlyPaths": [
                "/proc/bus",
                "/proc/fs",
                "/proc/irq",
                "/proc/sys",
                "/proc/sysrq-trigger"
            ]
        },
        "Storage": {
            "RootFS": {
                "Snapshot": {
                    "Name": "overlayfs"
                }
            }
        },
        "Mounts": [
            {
                "Type": "volume",
                "Name": "pgb-data",
                "Source": "/var/lib/docker/volumes/pgb-data/_data",
                "Destination": "/var/lib/postgresql",
                "Driver": "local",
                "Mode": "z",
                "RW": true,
                "Propagation": ""
            }
        ],
        "Config": {
            "Hostname": "480a610703b7",
            "Domainname": "",
            "User": "",
            "AttachStdin": false,
            "AttachStdout": false,
            "AttachStderr": false,
            "ExposedPorts": {
                "5432/tcp": {}
            },
            "Tty": false,
            "OpenStdin": false,
            "StdinOnce": false,
            "Env": [
                "POSTGRES_PASSWORD=secret",
                "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/usr/lib/postgresql/19/bin",
                "GOSU_VERSION=1.20",
                "LANG=en_US.utf8",
                "PG_MAJOR=19",
                "PG_VERSION=19.0-2.pgdg13+1",
                "PGDATA=/var/lib/postgresql/19/docker"
            ],
            "Cmd": [
                "postgres"
            ],
            "Image": "postgres",
            "Volumes": {
                "/var/lib/postgresql": {}
            },
            "WorkingDir": "",
            "Entrypoint": [
                "docker-entrypoint.sh"
            ],
            "Labels": {},
            "StopSignal": "SIGINT"
        },
        "NetworkSettings": {
            "SandboxID": "dab41f076b0d1158620281522466022269389bba497515a81fa0ef68e0e6ac18",
            "SandboxKey": "/var/run/docker/netns/dab41f076b0d",
            "Ports": {
                "5432/tcp": null
            },
            "Networks": {
                "bridge": {
                    "IPAMConfig": null,
                    "Links": null,
                    "Aliases": null,
                    "DriverOpts": null,
                    "GwPriority": 0,
                    "NetworkID": "6a72f615637101224c8318c714ed01bae56ab83d47f3c097b34ff3bc3fec8563",
                    "EndpointID": "fd2408d80d946380237e472bc405176502f28bdad7560edbffdfcfaf5f472862",
                    "Gateway": "172.17.0.1",
                    "IPAddress": "172.17.0.8",
                    "MacAddress": "f6:86:9c:3a:0e:43",
                    "IPPrefixLen": 16,
                    "IPv6Gateway": "",
                    "GlobalIPv6Address": "",
                    "GlobalIPv6PrefixLen": 0,
                    "DNSNames": null
                }
            }
        },
        "ImageManifestDescriptor": {
            "mediaType": "application/vnd.oci.image.manifest.v1+json",
            "digest": "sha256:d455254c50c665d80688ad9e17f061fcb1ce9c317a213ef8a3816022f10efd81",
            "size": 3251,
            "annotations": {
                "com.docker.official-images.bashbrew.arch": "amd64",
                "org.opencontainers.image.base.digest": "sha256:110eb7328fd5fe79e6ffe98b9049db1d444f645f6978f5b3575aefdf998d4dea",
                "org.opencontainers.image.base.name": "debian:trixie-slim",
                "org.opencontainers.image.created": "2026-12-19T02:30:16Z",
                "org.opencontainers.image.revision": "5f4fd2610c1a678ef1bc7ec2962e39f32d895387",
                "org.opencontainers.image.source": "https://github.com/docker-library/postgres.git#5f4fd2610c1a678ef1bc7ec2962e39f32d895387:19/trixie",
                "org.opencontainers.image.url": "https://hub.docker.com/_/postgres",
                "org.opencontainers.image.version": "19.0"
            },
            "platform": {
                "architecture": "amd64",
                "os": "linux"
            }
        }
    }
]
[exit 0]
```

### `docker exec pgb psql -U postgres -c 'create table notes (id serial primary key, body text)'`

```text
CREATE TABLE
[exit 0]
```

### `docker exec pgb psql -U postgres -c 'CREATE TABLE notes (id int);'`

```text
ERROR:  relation "notes" already exists
[exit 1]
```

### `docker exec pgb psql -U postgres -c 'create table if not exists notes (id int)'`

```text
NOTICE:  relation "notes" already exists, skipping
CREATE TABLE
[exit 0]
```

### `docker exec pgb psql -U postgres -c "insert into notes (body) values ('Buy milk')"`

```text
INSERT 0 1
[exit 0]
```

### `docker exec pgb psql -U postgres -c "INSERT INTO notes (body) VALUES ('Call Ana'), ('It''s late');"`

```text
INSERT 0 2
[exit 0]
```

### `docker exec pgb psql -U postgres -c 'select * from notes'`

```text
 id |   body
----+-----------
  1 | Buy milk
  2 | Call Ana
  3 | It's late
(3 rows)
[exit 0]
```

### `docker exec pgb psql -U postgres -c 'SELECT body FROM notes;'`

```text
   body
-----------
 Buy milk
 Call Ana
 It's late
(3 rows)
[exit 0]
```

### `docker exec pgb psql -U postgres -c 'select body, id from notes'`

```text
   body    | id
-----------+----
 Buy milk  |  1
 Call Ana  |  2
 It's late |  3
(3 rows)
[exit 0]
```

### `docker exec pgb psql -U postgres -c 'select count(*) from notes'`

```text
 count
-------
     3
(1 row)
[exit 0]
```

### `docker exec pgb psql -U postgres -c 'select * from notes where id = 2'`

```text
 id |   body
----+----------
  2 | Call Ana
(1 row)
[exit 0]
```

### `docker exec pgb psql -U postgres -c 'select * from notes order by id desc'`

```text
 id |   body
----+-----------
  3 | It's late
  2 | Call Ana
  1 | Buy milk
(3 rows)
[exit 0]
```

### `docker exec pgb psql -U postgres -c 'select * from nope'`

```text
ERROR:  relation "nope" does not exist
LINE 1: select * from nope
                      ^
[exit 1]
```

### `docker exec pgb psql -U postgres -c 'select nope from notes'`

```text
ERROR:  column "nope" does not exist
LINE 1: select nope from notes
               ^
[exit 1]
```

### `docker exec pgb psql -U postgres -c "insert into nope values (1)"`

```text
ERROR:  relation "nope" does not exist
LINE 1: insert into nope values (1)
                    ^
[exit 1]
```

### `docker exec pgb psql -U postgres -c "insert into notes (nope) values (1)"`

```text
ERROR:  column "nope" of relation "notes" does not exist
LINE 1: insert into notes (nope) values (1)
                           ^
[exit 1]
```

### `docker exec pgb psql -U postgres -c "insert into notes values (1, 'again')"`

```text
ERROR:  duplicate key value violates unique constraint "notes_pkey"
DETAIL:  Key (id)=(1) already exists.
[exit 1]
```

### `docker exec pgb psql -U postgres -c "insert into notes values (10)"`

```text
INSERT 0 1
[exit 0]
```

### `docker exec pgb psql -U postgres -c "insert into notes (body) values ('a', 'b')"`

```text
ERROR:  INSERT has more expressions than target columns
LINE 1: insert into notes (body) values ('a', 'b')
                                              ^
[exit 1]
```

### `docker exec pgb psql -U postgres -c "insert into notes (id, body) values ('x', 'b')"`

```text
ERROR:  invalid input syntax for type integer: "x"
LINE 1: insert into notes (id, body) values ('x', 'b')
                                             ^
[exit 1]
```

### `docker exec pgb psql -U postgres -c "insert into notes (id) values (11), (12)"`

```text
INSERT 0 2
[exit 0]
```

### `docker exec pgb psql -U postgres -c 'select * from notes'`

```text
 id |   body
----+-----------
  1 | Buy milk
  2 | Call Ana
  3 | It's late
 10 |
 11 |
 12 |
(6 rows)
[exit 0]
```

### `docker exec pgb psql -U postgres -c 'create table menu (dish varchar(20), price integer, vegan boolean)'`

```text
CREATE TABLE
[exit 0]
```

### `docker exec pgb psql -U postgres -c "insert into menu values ('Soup', 5, true), ('Fish and chips', 12, false), ('Tea', null, null)"`

```text
INSERT 0 3
[exit 0]
```

### `docker exec pgb psql -U postgres -c 'select * from menu'`

```text
      dish      | price | vegan
----------------+-------+-------
 Soup           |     5 | t
 Fish and chips |    12 | f
 Tea            |       |
(3 rows)
[exit 0]
```

### `docker exec pgb psql -U postgres -c "insert into menu values (1, 'x', true)"`

```text
ERROR:  invalid input syntax for type integer: "x"
LINE 1: insert into menu values (1, 'x', true)
                                    ^
[exit 1]
```

### `docker exec pgb psql -U postgres -c "insert into menu values (7, 8)"`

```text
INSERT 0 1
[exit 0]
```

### `docker exec pgb psql -U postgres -c "insert into menu values ('A very very long dish name', 5, true)"`

```text
ERROR:  value too long for type character varying(20)
[exit 1]
```

### `docker exec pgb psql -U postgres -c "insert into menu values ('a', 5, true, 9)"`

```text
ERROR:  INSERT has more expressions than target columns
LINE 1: insert into menu values ('a', 5, true, 9)
                                               ^
[exit 1]
```

### `docker exec pgb psql -U postgres -c 'select * from menu where dish = 1'`

```text
ERROR:  operator does not exist: character varying = integer
LINE 1: select * from menu where dish = 1
                                      ^
DETAIL:  No operator of that name accepts the given argument types.
HINT:  You might need to add explicit type casts.
[exit 1]
```

### `docker exec pgb psql -U postgres -c 'create table empty (name text)'`

```text
CREATE TABLE
[exit 0]
```

### `docker exec pgb psql -U postgres -c 'select * from empty'`

```text
 name
------
(0 rows)
[exit 0]
```

### `docker exec pgb psql -U postgres -c '\dt'`

```text
          List of tables
 Schema | Name  | Type  |  Owner
--------+-------+-------+----------
 public | empty | table | postgres
 public | menu  | table | postgres
 public | notes | table | postgres
(3 rows)
[exit 0]
```

### `docker exec pgb psql -U postgres -c '\l'`

```text
                                                    List of databases
   Name    |  Owner   | Encoding | Locale Provider |  Collate   |   Ctype    | Locale | ICU Rules |   Access privileges
-----------+----------+----------+-----------------+------------+------------+--------+-----------+-----------------------
 postgres  | postgres | UTF8     | libc            | en_US.utf8 | en_US.utf8 |        |           |
 template0 | postgres | UTF8     | libc            | en_US.utf8 | en_US.utf8 |        |           | =c/postgres          +
           |          |          |                 |            |            |        |           | postgres=CTc/postgres
 template1 | postgres | UTF8     | libc            | en_US.utf8 | en_US.utf8 |        |           | =c/postgres          +
           |          |          |                 |            |            |        |           | postgres=CTc/postgres
(3 rows)
[exit 0]
```

### `docker exec pgb psql -U postgres -c '\d notes'`

```text
                            Table "public.notes"
 Column |  Type   | Collation | Nullable |              Default
--------+---------+-----------+----------+-----------------------------------
 id     | integer |           | not null | nextval('notes_id_seq'::regclass)
 body   | text    |           |          |
Indexes:
    "notes_pkey" PRIMARY KEY, btree (id)
[exit 0]
```

### `docker exec pgb psql -U postgres -c 'drop table empty'`

```text
DROP TABLE
[exit 0]
```

### `docker exec pgb psql -U postgres -c 'drop table empty'`

```text
ERROR:  table "empty" does not exist
[exit 1]
```

### `docker exec pgb psql -U postgres -c 'selec 1'`

```text
ERROR:  syntax error at or near "selec"
LINE 1: selec 1
        ^
[exit 1]
```

### `docker exec pgb psql -U postgres -c 'create table x'`

```text
ERROR:  syntax error at end of input
LINE 1: create table x
                      ^
[exit 1]
```

### `docker exec pgb psql -U postgres -c ''`

```text
(no output)
[exit 0]
```

### `docker exec pgb psql -U postgres -c 'select 1; select 2'`

```text
 ?column?
----------
        1
(1 row)

 ?column?
----------
        2
(1 row)
[exit 0]
```

### `docker exec pgb psql -U postgres -c 'select 1' -c 'select 2'`

```text
 ?column?
----------
        1
(1 row)

 ?column?
----------
        2
(1 row)
[exit 0]
```

### `docker exec pgb psql -U postgres -c 'create table One (A int, B int)'`

```text
CREATE TABLE
[exit 0]
```

### `docker exec pgb psql -U postgres -c 'select * from ONE'`

```text
 a | b
---+---
(0 rows)
[exit 0]
```

### `docker exec pgb psql -U postgres -d nope -c 'select 1'`

```text
psql: error: connection to server on socket "/var/run/postgresql/.s.PGSQL.5432" failed: FATAL:  database "nope" does not exist
[exit 2]
```

### `docker exec pgb psql -U postgres postgres -c 'select * from notes'`

```text
 id |   body
----+-----------
  1 | Buy milk
  2 | Call Ana
  3 | It's late
 10 |
 11 |
 12 |
(6 rows)
[exit 0]
```

### `docker exec pgb psql -c 'select 1'`

```text
psql: error: connection to server on socket "/var/run/postgresql/.s.PGSQL.5432" failed: FATAL:  role "root" does not exist
[exit 2]
```

### `docker exec -u postgres pgb psql -c 'select * from empty'`

```text
ERROR:  relation "empty" does not exist
LINE 1: select * from empty
                      ^
[exit 1]
```

### `docker exec pgb psql -U postgres -t -c 'select body from notes'`

```text
 Buy milk
 Call Ana
 It's late



[exit 0]
```

### `docker exec pgb psql -U postgres -tAc 'select body from notes'`

```text
Buy milk
Call Ana
It's late
[exit 0]
```

### `docker exec pgb psql --version`

```text
psql (PostgreSQL) 19.0 (Debian 19.0-2.pgdg13+1)
[exit 0]
```

### `docker exec pgb ls -la /var/lib/postgresql`

```text
total 12
drwxrwxrwt 3 postgres postgres 4096 Jan  2 12:19 .
drwxr-xr-x 1 root     root     4096 Dec 19 02:30 ..
drwxr-xr-x 3 root     root     4096 Jan  2 12:19 19
[exit 0]
```

### `docker exec pgb sh -c 'ls -la $PGDATA'`

```text
total 156
drwx------ 19 postgres root      4096 Jan  2 12:19 .
drwxr-xr-x  3 root     root      4096 Jan  2 12:19 ..
drwx------  5 postgres postgres  4096 Jan  2 12:19 base
drwx------  2 postgres postgres  4096 Jan  2 12:19 global
drwx------  2 postgres postgres  4096 Jan  2 12:19 pg_commit_ts
drwx------  2 postgres postgres  4096 Jan  2 12:19 pg_dynshmem
-rw-------  1 postgres postgres  5742 Jan  2 12:19 pg_hba.conf
-rw-------  1 postgres postgres   194 Jan  2 12:19 pg_hosts.conf
-rw-------  1 postgres postgres  2681 Jan  2 12:19 pg_ident.conf
drwx------  4 postgres postgres  4096 Jan  2 12:19 pg_logical
drwx------  4 postgres postgres  4096 Jan  2 12:19 pg_multixact
drwx------  2 postgres postgres  4096 Jan  2 12:19 pg_notify
drwx------  2 postgres postgres  4096 Jan  2 12:19 pg_replslot
drwx------  2 postgres postgres  4096 Jan  2 12:19 pg_serial
drwx------  2 postgres postgres  4096 Jan  2 12:19 pg_snapshots
drwx------  2 postgres postgres  4096 Jan  2 12:19 pg_stat
drwx------  2 postgres postgres  4096 Jan  2 12:19 pg_stat_tmp
drwx------  2 postgres postgres  4096 Jan  2 12:19 pg_subtrans
drwx------  2 postgres postgres  4096 Jan  2 12:19 pg_tblspc
drwx------  2 postgres postgres  4096 Jan  2 12:19 pg_twophase
-rw-------  1 postgres postgres     3 Jan  2 12:19 PG_VERSION
drwx------  4 postgres postgres  4096 Jan  2 12:19 pg_wal
drwx------  2 postgres postgres  4096 Jan  2 12:19 pg_xact
-rw-------  1 postgres postgres    88 Jan  2 12:19 postgresql.auto.conf
-rw-------  1 postgres postgres 46151 Jan  2 12:19 postgresql.conf
-rw-------  1 postgres postgres    36 Jan  2 12:19 postmaster.opts
-rw-------  1 postgres postgres    99 Jan  2 12:19 postmaster.pid
[exit 0]
```

### `docker rm -f pgb`

```text
pgb
[exit 0]
```

After `docker run -d --name pgb -v pgb-data:/var/lib/postgresql postgres`, without a password, and 3 seconds:

### `docker logs pgb`

```text

PostgreSQL Database directory appears to contain a database; Skipping initialization

2027-01-02 12:19:28.139 UTC [1] LOG:  starting PostgreSQL 19.0 (Debian 19.0-2.pgdg13+1) on x86_64-pc-linux-gnu, compiled by gcc (Debian 14.2.0-19) 14.2.0, 64-bit
2027-01-02 12:19:28.139 UTC [1] LOG:  listening on IPv4 address "0.0.0.0", port 5432
2027-01-02 12:19:28.139 UTC [1] LOG:  listening on IPv6 address "::", port 5432
2027-01-02 12:19:28.142 UTC [1] LOG:  listening on Unix socket "/var/run/postgresql/.s.PGSQL.5432"
2027-01-02 12:19:28.156 UTC [31] LOG:  database system was interrupted; last known up at 2027-01-02 12:19:11 UTC
2027-01-02 12:19:28.262 UTC [31] LOG:  database system was not properly shut down; automatic recovery in progress
2027-01-02 12:19:28.265 UTC [31] LOG:  redo starts at 0/0175F690
2027-01-02 12:19:28.268 UTC [31] LOG:  invalid record length at 0/017A65C8: expected at least 24, got 0
2027-01-02 12:19:28.268 UTC [31] LOG:  redo done at 0/017A6590 system usage: CPU: user: 0.00 s, system: 0.00 s, elapsed: 0.00 s
2027-01-02 12:19:28.272 UTC [29] LOG:  checkpoint starting: end-of-recovery fast wait
2027-01-02 12:19:28.298 UTC [29] LOG:  checkpoint complete: end-of-recovery fast wait: wrote 58 buffers (0.4%), wrote 3 SLRU buffers; 0 WAL file(s) added, 0 removed, 0 recycled; write=0.003 s, sync=0.018 s, total=0.028 s; sync files=47, longest=0.012 s, average=0.001 s; distance=283 kB, estimate=283 kB; lsn=0/017A65C8, redo lsn=0/017A65C8
2027-01-02 12:19:28.304 UTC [1] LOG:  database system is ready to accept connections
[exit 0]
```

### `docker exec pgb psql -U postgres -c 'select * from notes'`

```text
 id |   body
----+-----------
  1 | Buy milk
  2 | Call Ana
  3 | It's late
 10 |
 11 |
 12 |
(6 rows)
[exit 0]
```

After `docker stop pgb; docker rm pgb`, the same `docker run` with a password, and 3 seconds:

### `docker logs pgb`

```text

PostgreSQL Database directory appears to contain a database; Skipping initialization

2027-01-02 12:19:31.769 UTC [1] LOG:  starting PostgreSQL 19.0 (Debian 19.0-2.pgdg13+1) on x86_64-pc-linux-gnu, compiled by gcc (Debian 14.2.0-19) 14.2.0, 64-bit
2027-01-02 12:19:31.769 UTC [1] LOG:  listening on IPv4 address "0.0.0.0", port 5432
2027-01-02 12:19:31.769 UTC [1] LOG:  listening on IPv6 address "::", port 5432
2027-01-02 12:19:31.772 UTC [1] LOG:  listening on Unix socket "/var/run/postgresql/.s.PGSQL.5432"
2027-01-02 12:19:31.778 UTC [32] LOG:  database system was shut down at 2027-01-02 12:19:31 UTC
2027-01-02 12:19:31.783 UTC [1] LOG:  database system is ready to accept connections
[exit 0]
```

### `docker run --rm -v pgb-data:/look alpine ls -la /look`

```text
total 12
drwxrwxrwt    3 999      ping          4096 Jan  2 12:19 .
drwxr-xr-x    1 root     root          4096 Jan  2 12:19 ..
drwxr-xr-x    3 root     root          4096 Jan  2 12:19 19
[exit 0]
```

### `docker run --rm -v pgb-data:/look alpine du -s /look`

```text
39996	/look
[exit 0]
```

## Wrong paths, other users, a folder of the host

Before these blocks, each with `docker run -d -e POSTGRES_PASSWORD=secret`: px1 `-v px1:/var/lib/postgresql/data postgres`, px2 `-v px2:/var/lib/postgresql postgres:17-alpine`, px3 `-e POSTGRES_USER=ana postgres:17-alpine`, px4 `-e POSTGRES_USER=ana -e POSTGRES_DB=shop postgres`, px5 `-v ./pgfolder:/var/lib/postgresql/data postgres:17-alpine`, px6 `-e POSTGRES_DB=shop postgres:17-alpine`, px7 `-v ronotes:/var/lib/postgresql/data postgres:17-alpine`, where the volume holds one file.

### `docker ps -a --filter name=px --format '{{.Names}} {{.Status}}'`

```text
px7 Exited (1) 21 seconds ago
px6 Up 25 seconds
px5 Up 27 seconds
px4 Up 28 seconds
px3 Up 29 seconds
px2 Up 32 seconds
px1 Exited (1) 32 seconds ago
[exit 0]
```

### `docker logs px1`

```text
Error: in 18+, these Docker images are configured to store database data in a
       format which is compatible with "pg_ctlcluster" (specifically, using
       major-version-specific directory names).  This better reflects how
       PostgreSQL itself works, and how upgrades are to be performed.

       See also https://github.com/docker-library/postgres/pull/1259

       Counter to that, there appears to be PostgreSQL data in:
         /var/lib/postgresql/data (unused mount/volume)

       This is usually the result of upgrading the Docker image without
       upgrading the underlying database using "pg_upgrade" (which requires both
       versions).

       The suggested container configuration for 18+ is to place a single mount
       at /var/lib/postgresql which will then place PostgreSQL data in a
       subdirectory, allowing usage of "pg_upgrade --link" without mount point
       boundary issues.

       See https://github.com/docker-library/postgres/issues/37 for a (long)
       discussion around this process, and suggestions for how to do so.
[exit 0]
```

### `docker inspect -f '{{json .Mounts}}' px1`

```text
[{"Type":"volume","Name":"133fd4ab347b84281028a489100a2fa9e560a41b90bbbefe329d99697df9e01f","Source":"/var/lib/docker/volumes/133fd4ab347b84281028a489100a2fa9e560a41b90bbbefe329d99697df9e01f/_data","Destination":"/var/lib/postgresql","Driver":"local","Mode":"","RW":true,"Propagation":""},{"Type":"volume","Name":"px1","Source":"/var/lib/docker/volumes/px1/_data","Destination":"/var/lib/postgresql/data","Driver":"local","Mode":"z","RW":true,"Propagation":""}]
[exit 0]
```

### `docker inspect -f '{{json .Mounts}}' px2`

```text
[{"Type":"volume","Name":"px2","Source":"/var/lib/docker/volumes/px2/_data","Destination":"/var/lib/postgresql","Driver":"local","Mode":"z","RW":true,"Propagation":""},{"Type":"volume","Name":"83470e4083f75702aec06c53e048bc673b3eff9dacdfbc5748121ed2c8e5d552","Source":"/var/lib/docker/volumes/83470e4083f75702aec06c53e048bc673b3eff9dacdfbc5748121ed2c8e5d552/_data","Destination":"/var/lib/postgresql/data","Driver":"local","Mode":"","RW":true,"Propagation":""}]
[exit 0]
```

### `docker exec px3 psql -U ana -c 'select 1'`

```text
 ?column?
----------
        1
(1 row)
[exit 0]
```

### `docker exec px3 psql -U postgres -c 'select 1'`

```text
psql: error: connection to server on socket "/run/postgresql/.s.PGSQL.5432" failed: FATAL:  role "postgres" does not exist
[exit 2]
```

### `docker exec px3 psql -U ana -c '\dt'`

```text
Did not find any relations.
[exit 0]
```

### `docker exec px4 psql -U ana -c 'select 1'`

```text
psql: error: connection to server on socket "/var/run/postgresql/.s.PGSQL.5432" failed: FATAL:  database "ana" does not exist
[exit 2]
```

### `docker exec px4 psql -U ana shop -c 'select 1'`

```text
 ?column?
----------
        1
(1 row)
[exit 0]
```

### `docker exec px4 psql -U ana -d shop -c 'select 1'`

```text
 ?column?
----------
        1
(1 row)
[exit 0]
```

### `docker exec px6 psql -U postgres -d shop -c 'create table a (b int)'`

```text
CREATE TABLE
[exit 0]
```

### `docker exec px6 psql -U postgres -c 'select * from a'`

```text
ERROR:  relation "a" does not exist
LINE 1: select * from a
                      ^
[exit 1]
```

### `docker logs px3`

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
2027-01-02 12:19:11.183 UTC [35] WARNING:  no usable system locales were found
performing post-bootstrap initialization ... ok
syncing data to disk ... ok


Success. You can now start the database server using:

    pg_ctl -D /var/lib/postgresql/data -l logfile start

initdb: warning: enabling "trust" authentication for local connections
initdb: hint: You can change this by editing pg_hba.conf or using the option -A, or --auth-local and --auth-host, the next time you run initdb.
waiting for server to start....2027-01-02 12:19:13.164 UTC [41] LOG:  starting PostgreSQL 17.12 on x86_64-pc-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit
2027-01-02 12:19:13.169 UTC [41] LOG:  listening on Unix socket "/run/postgresql/.s.PGSQL.5432"
2027-01-02 12:19:13.182 UTC [44] LOG:  database system was shut down at 2027-01-02 12:19:12 UTC
2027-01-02 12:19:13.190 UTC [41] LOG:  database system is ready to accept connections
 done
server started
CREATE DATABASE


/usr/local/bin/docker-entrypoint.sh: ignoring /docker-entrypoint-initdb.d/*

waiting for server to shut down...2027-01-02 12:19:13.515 UTC [41] LOG:  received fast shutdown request
.2027-01-02 12:19:13.518 UTC [41] LOG:  aborting any active transactions
2027-01-02 12:19:13.529 UTC [41] LOG:  background worker "logical replication launcher" (PID 47) exited with exit code 1
2027-01-02 12:19:13.530 UTC [42] LOG:  shutting down
2027-01-02 12:19:13.532 UTC [42] LOG:  checkpoint starting: shutdown immediate
2027-01-02 12:19:13.839 UTC [42] LOG:  checkpoint complete: wrote 935 buffers (5.7%); 0 WAL file(s) added, 0 removed, 0 recycled; write=0.041 s, sync=0.256 s, total=0.310 s; sync files=301, longest=0.237 s, average=0.001 s; distance=4339 kB, estimate=4339 kB; lsn=0/1942C00, redo lsn=0/1942C00
2027-01-02 12:19:13.852 UTC [41] LOG:  database system is shut down
 done
server stopped

PostgreSQL init process complete; ready for start up.

2027-01-02 12:19:14.099 UTC [1] LOG:  starting PostgreSQL 17.12 on x86_64-pc-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit
2027-01-02 12:19:14.099 UTC [1] LOG:  listening on IPv4 address "0.0.0.0", port 5432
2027-01-02 12:19:14.099 UTC [1] LOG:  listening on IPv6 address "::", port 5432
2027-01-02 12:19:15.460 UTC [1] LOG:  listening on Unix socket "/run/postgresql/.s.PGSQL.5432"
2027-01-02 12:19:15.825 UTC [57] LOG:  database system was shut down at 2027-01-02 12:19:13 UTC
2027-01-02 12:19:15.892 UTC [1] LOG:  database system is ready to accept connections
2027-01-02 12:19:38.976 UTC [74] FATAL:  role "postgres" does not exist
[exit 0]
```

### `docker logs px4`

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
waiting for server to start....2027-01-02 12:19:13.241 UTC [53] LOG:  starting PostgreSQL 19.0 (Debian 19.0-2.pgdg13+1) on x86_64-pc-linux-gnu, compiled by gcc (Debian 14.2.0-19) 14.2.0, 64-bit
2027-01-02 12:19:13.245 UTC [53] LOG:  listening on Unix socket "/var/run/postgresql/.s.PGSQL.5432"
2027-01-02 12:19:13.268 UTC [58] LOG:  database system was shut down at 2027-01-02 12:19:11 UTC
2027-01-02 12:19:13.275 UTC [53] LOG:  database system is ready to accept connections
 done
server started
CREATE DATABASE


/usr/local/bin/docker-entrypoint.sh: ignoring /docker-entrypoint-initdb.d/*

waiting for server to shut down....2027-01-02 12:19:13.807 UTC [53] LOG:  received fast shutdown request
2027-01-02 12:19:13.820 UTC [53] LOG:  aborting any active transactions
2027-01-02 12:19:13.833 UTC [53] LOG:  background worker "logical replication launcher" (PID 61) exited with exit code 1
2027-01-02 12:19:13.839 UTC [56] LOG:  shutting down
2027-01-02 12:19:13.842 UTC [56] LOG:  checkpoint starting: shutdown fast
..2027-01-02 12:19:16.315 UTC [56] LOG:  checkpoint complete: shutdown fast: wrote 950 buffers (5.8%), wrote 3 SLRU buffers; 0 WAL file(s) added, 0 removed, 0 recycled; write=0.073 s, sync=2.386 s, total=2.476 s; sync files=303, longest=0.755 s, average=0.008 s; distance=4412 kB, estimate=4412 kB; lsn=0/01BAE8F8, redo lsn=0/01BAE8F8
2027-01-02 12:19:16.360 UTC [53] LOG:  database system is shut down
 done
server stopped

PostgreSQL init process complete; ready for start up.

2027-01-02 12:19:16.491 UTC [1] LOG:  starting PostgreSQL 19.0 (Debian 19.0-2.pgdg13+1) on x86_64-pc-linux-gnu, compiled by gcc (Debian 14.2.0-19) 14.2.0, 64-bit
2027-01-02 12:19:16.492 UTC [1] LOG:  listening on IPv4 address "0.0.0.0", port 5432
2027-01-02 12:19:16.492 UTC [1] LOG:  listening on IPv6 address "::", port 5432
2027-01-02 12:19:16.503 UTC [1] LOG:  listening on Unix socket "/var/run/postgresql/.s.PGSQL.5432"
2027-01-02 12:19:16.569 UTC [73] LOG:  database system was shut down at 2027-01-02 12:19:16 UTC
2027-01-02 12:19:16.593 UTC [1] LOG:  database system is ready to accept connections
2027-01-02 12:19:39.179 UTC [83] FATAL:  database "ana" does not exist
[exit 0]
```

### `docker logs px7`

```text
The files belonging to this database system will be owned by user "postgres".
This user must also own the server process.

The database cluster will be initialized with locale "en_US.utf8".
The default database encoding has accordingly been set to "UTF8".
The default text search configuration will be set to "english".

Data page checksums are disabled.

initdb: error: directory "/var/lib/postgresql/data" exists but is not empty
initdb: hint: If you want to create a new database system, either remove or empty the directory "/var/lib/postgresql/data" or run initdb with an argument other than "/var/lib/postgresql/data".
[exit 0]
```

### `ls -la pgfolder`

```text
ls: cannot open directory 'pgfolder': Permission denied
[exit 2]
```

### `ls -ld pgfolder`

```text
drwx------ 19 70 root 4096 Jan  2 12:19 pgfolder
[exit 0]
```
