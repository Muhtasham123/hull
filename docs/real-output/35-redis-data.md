# Real output: redis keeps its data

Recorded on 2 January 2027 with Docker client and engine 29.10.2, in the codespace of this project. The terminal was 160 columns wide. Read [README.md](README.md) first for the known oddities. Commands without a prompt are typed in `/home/student`, whose owner is the user with number 1000; this computer calls that user `node`, and the simulator calls it `student`. Color codes were taken out.

## What to take from it

- **`docker stop` writes the keys** into `/data/dump.rdb`. `docker rm -f` loses what was not saved.
- **Answers come without quotes**, because `docker exec` without `-t` is no terminal.

## redis-cli and the file dump.rdb

Before these blocks: `docker run -d --name rc -v rdata:/data redis:alpine`, `docker run -d --name rd redis` and `docker run -d --name re redis:alpine`

### `docker inspect rd`

```text
[
    {
        "Id": "17348b9491c3be18aa40d9182181545f4bb03285394e9f77f4a2b23954f20c40",
        "Created": "2027-01-02T12:19:06.117172936Z",
        "Path": "docker-entrypoint.sh",
        "Args": [
            "redis-server"
        ],
        "State": {
            "Status": "running",
            "Running": true,
            "Paused": false,
            "Restarting": false,
            "OOMKilled": false,
            "Dead": false,
            "Pid": 65757,
            "ExitCode": 0,
            "Error": "",
            "StartedAt": "2027-01-02T12:19:06.275127261Z",
            "FinishedAt": "0001-01-01T00:00:00Z"
        },
        "Image": "sha256:1a83f8503a70bf0197c8a1dbf96a12ade5954714e9170955cc6e9159431b7a71",
        "ResolvConfPath": "/var/lib/docker/containers/17348b9491c3be18aa40d9182181545f4bb03285394e9f77f4a2b23954f20c40/resolv.conf",
        "HostnamePath": "/var/lib/docker/containers/17348b9491c3be18aa40d9182181545f4bb03285394e9f77f4a2b23954f20c40/hostname",
        "HostsPath": "/var/lib/docker/containers/17348b9491c3be18aa40d9182181545f4bb03285394e9f77f4a2b23954f20c40/hosts",
        "LogPath": "/var/lib/docker/containers/17348b9491c3be18aa40d9182181545f4bb03285394e9f77f4a2b23954f20c40/17348b9491c3be18aa40d9182181545f4bb03285394e9f77f4a2b23954f20c40-json.log",
        "Name": "/rd",
        "RestartCount": 0,
        "Driver": "overlayfs",
        "Platform": "linux",
        "MountLabel": "",
        "ProcessLabel": "",
        "AppArmorProfile": "docker-default",
        "ExecIDs": null,
        "HostConfig": {
            "Binds": null,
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
        "Mounts": [],
        "Config": {
            "Hostname": "17348b9491c3",
            "Domainname": "",
            "User": "",
            "AttachStdin": false,
            "AttachStdout": false,
            "AttachStderr": false,
            "ExposedPorts": {
                "6379/tcp": {}
            },
            "Tty": false,
            "OpenStdin": false,
            "StdinOnce": false,
            "Env": [
                "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
                "REDIS_VERSION=8.12.2"
            ],
            "Cmd": [
                "redis-server"
            ],
            "Image": "redis",
            "Volumes": null,
            "WorkingDir": "/data",
            "Entrypoint": [
                "docker-entrypoint.sh"
            ],
            "Labels": {}
        },
        "NetworkSettings": {
            "SandboxID": "a26b204377e0e6d6c431f3e95d9dbdddd3c2fb5a669faf02c6c430729bcec8a2",
            "SandboxKey": "/var/run/docker/netns/a26b204377e0",
            "Ports": {
                "6379/tcp": null
            },
            "Networks": {
                "bridge": {
                    "IPAMConfig": null,
                    "Links": null,
                    "Aliases": null,
                    "DriverOpts": null,
                    "GwPriority": 0,
                    "NetworkID": "6a72f615637101224c8318c714ed01bae56ab83d47f3c097b34ff3bc3fec8563",
                    "EndpointID": "80f9c6e7fb7da7e440e69e3d8aa994781211c7f7d0c10badcad069e0f689b409",
                    "Gateway": "172.17.0.1",
                    "IPAddress": "172.17.0.9",
                    "MacAddress": "da:ee:fe:b5:b4:11",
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
            "digest": "sha256:2b35f3c18edf60c6c7ba74d3f1515c2bd975b1b7b67222d6f248f63bb123da7a",
            "size": 2287,
            "annotations": {
                "com.docker.official-images.bashbrew.arch": "amd64",
                "org.opencontainers.image.base.digest": "sha256:110eb7328fd5fe79e6ffe98b9049db1d444f645f6978f5b3575aefdf998d4dea",
                "org.opencontainers.image.base.name": "debian:trixie-slim",
                "org.opencontainers.image.created": "2026-12-19T02:32:10Z",
                "org.opencontainers.image.revision": "ae96fe2ac06329a341cbb410ee722c05b4061566",
                "org.opencontainers.image.source": "https://github.com/redis/docker-library-redis.git#ae96fe2ac06329a341cbb410ee722c05b4061566:debian",
                "org.opencontainers.image.url": "https://hub.docker.com/_/redis",
                "org.opencontainers.image.version": "8.12.2"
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

### `docker inspect re`

```text
[
    {
        "Id": "8dd4649e0bd8d063fde941e507ff34c6b5a2afd9107b0fbcc71e92a122a4d5ef",
        "Created": "2027-01-02T12:19:06.788280844Z",
        "Path": "docker-entrypoint.sh",
        "Args": [
            "redis-server"
        ],
        "State": {
            "Status": "running",
            "Running": true,
            "Paused": false,
            "Restarting": false,
            "OOMKilled": false,
            "Dead": false,
            "Pid": 66031,
            "ExitCode": 0,
            "Error": "",
            "StartedAt": "2027-01-02T12:19:09.546285885Z",
            "FinishedAt": "0001-01-01T00:00:00Z"
        },
        "Image": "sha256:7c001f908c1ff6b7cb87fabf75dce17abea4de0f4a4a1e26d94a43a7c2a4ddb2",
        "ResolvConfPath": "/var/lib/docker/containers/8dd4649e0bd8d063fde941e507ff34c6b5a2afd9107b0fbcc71e92a122a4d5ef/resolv.conf",
        "HostnamePath": "/var/lib/docker/containers/8dd4649e0bd8d063fde941e507ff34c6b5a2afd9107b0fbcc71e92a122a4d5ef/hostname",
        "HostsPath": "/var/lib/docker/containers/8dd4649e0bd8d063fde941e507ff34c6b5a2afd9107b0fbcc71e92a122a4d5ef/hosts",
        "LogPath": "/var/lib/docker/containers/8dd4649e0bd8d063fde941e507ff34c6b5a2afd9107b0fbcc71e92a122a4d5ef/8dd4649e0bd8d063fde941e507ff34c6b5a2afd9107b0fbcc71e92a122a4d5ef-json.log",
        "Name": "/re",
        "RestartCount": 0,
        "Driver": "overlayfs",
        "Platform": "linux",
        "MountLabel": "",
        "ProcessLabel": "",
        "AppArmorProfile": "docker-default",
        "ExecIDs": null,
        "HostConfig": {
            "Binds": null,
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
        "Mounts": [],
        "Config": {
            "Hostname": "8dd4649e0bd8",
            "Domainname": "",
            "User": "",
            "AttachStdin": false,
            "AttachStdout": false,
            "AttachStderr": false,
            "ExposedPorts": {
                "6379/tcp": {}
            },
            "Tty": false,
            "OpenStdin": false,
            "StdinOnce": false,
            "Env": [
                "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
                "REDIS_VERSION=8.12.2"
            ],
            "Cmd": [
                "redis-server"
            ],
            "Image": "redis:alpine",
            "Volumes": null,
            "WorkingDir": "/data",
            "Entrypoint": [
                "docker-entrypoint.sh"
            ],
            "Labels": {}
        },
        "NetworkSettings": {
            "SandboxID": "e2f7174daf650b4a4a586e33e8698ac57f98f2c7cb6aa4e36f2c6a3fc330f036",
            "SandboxKey": "/var/run/docker/netns/e2f7174daf65",
            "Ports": {
                "6379/tcp": null
            },
            "Networks": {
                "bridge": {
                    "IPAMConfig": null,
                    "Links": null,
                    "Aliases": null,
                    "DriverOpts": null,
                    "GwPriority": 0,
                    "NetworkID": "6a72f615637101224c8318c714ed01bae56ab83d47f3c097b34ff3bc3fec8563",
                    "EndpointID": "8f2cf8a2106f5d6a0dd135fc867fb4d67516e07d7acb1ef5da7f5d421e2a6900",
                    "Gateway": "172.17.0.1",
                    "IPAddress": "172.17.0.4",
                    "MacAddress": "9a:6f:0a:29:f2:bb",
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
            "digest": "sha256:784c64a831a6005c2f37c2a3442beb9713360aa91f4c8c89e85af2a0e8428c1d",
            "size": 2288,
            "annotations": {
                "com.docker.official-images.bashbrew.arch": "amd64",
                "org.opencontainers.image.base.digest": "sha256:644c1ad8fc45cc581ab1b5ea7ec1bebc9b037fd4801ad697ca124deb3f9c9332",
                "org.opencontainers.image.base.name": "alpine:3.23",
                "org.opencontainers.image.created": "2026-12-08T18:11:03Z",
                "org.opencontainers.image.revision": "ae96fe2ac06329a341cbb410ee722c05b4061566",
                "org.opencontainers.image.source": "https://github.com/redis/docker-library-redis.git#ae96fe2ac06329a341cbb410ee722c05b4061566:alpine",
                "org.opencontainers.image.url": "https://hub.docker.com/_/redis",
                "org.opencontainers.image.version": "8.12.2-alpine"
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

### `docker exec rc redis-cli set greeting hello`

```text
OK
[exit 0]
```

### `docker exec rc redis-cli get greeting`

```text
hello
[exit 0]
```

### `docker exec rc redis-cli set visits 10`

```text
OK
[exit 0]
```

### `docker exec rc redis-cli incr visits`

```text
11
[exit 0]
```

### `docker exec rc redis-cli get visits`

```text
11
[exit 0]
```

### `docker exec rc redis-cli SET a 1`

```text
OK
[exit 0]
```

### `docker exec rc redis-cli GET nope`

```text
(no output)
[exit 0]
```

### `docker exec rc redis-cli set`

```text
ERR wrong number of arguments for 'set' command
[exit 0]
```

### `docker exec rc redis-cli set a`

```text
ERR wrong number of arguments for 'set' command
[exit 0]
```

### `docker exec rc redis-cli get`

```text
ERR wrong number of arguments for 'get' command
[exit 0]
```

### `docker exec rc redis-cli get a b`

```text
ERR wrong number of arguments for 'get' command
[exit 0]
```

### `docker exec rc redis-cli nope`

```text
ERR unknown command 'nope'
[exit 0]
```

### `docker exec rc redis-cli nope a b`

```text
ERR unknown command 'nope', with args beginning with: 'a' 'b'
[exit 0]
```

### `docker exec rc redis-cli del a`

```text
1
[exit 0]
```

### `docker exec rc redis-cli del a nope`

```text
0
[exit 0]
```

### `docker exec rc redis-cli exists visits`

```text
1
[exit 0]
```

### `docker exec rc redis-cli dbsize`

```text
2
[exit 0]
```

### `docker exec rc redis-cli keys '*'`

```text
greeting
visits
[exit 0]
```

### `docker exec rc redis-cli set 'my key' 'two words'`

```text
OK
[exit 0]
```

### `docker exec rc redis-cli get 'my key'`

```text
two words
[exit 0]
```

### `docker exec rc redis-cli set quote 'say "hi"'`

```text
OK
[exit 0]
```

### `docker exec rc redis-cli get quote`

```text
say "hi"
[exit 0]
```

### `docker exec rc redis-cli incr greeting`

```text
ERR value is not an integer or out of range
[exit 0]
```

### `docker exec rc redis-cli set t 1 EX 100`

```text
OK
[exit 0]
```

### `docker exec rc redis-cli ttl t`

```text
100
[exit 0]
```

### `docker exec rc redis-cli del t`

```text
1
[exit 0]
```

### `docker exec rc redis-cli save`

```text
OK
[exit 0]
```

### `docker exec rc redis-cli bgsave`

```text
Background saving started
[exit 0]
```

### `docker exec rc redis-cli ping`

```text
PONG
[exit 0]
```

### `docker exec rc redis-cli ping hi`

```text
hi
[exit 0]
```

### `docker exec rc redis-cli info keyspace`

```text
# Keyspace
db0:keys=4,expires=0,avg_ttl=0,subexpiry=0
[exit 0]
```

### `docker exec rc redis-cli lastsave`

```text
1798892359
[exit 0]
```

### `docker exec rc redis-cli type a`

```text
none
[exit 0]
```

### `docker exec rc redis-cli set ümlaut ö`

```text
OK
[exit 0]
```

### `docker exec rc redis-cli get ümlaut`

```text
ö
[exit 0]
```

### `docker exec rc redis-cli del ümlaut`

```text
1
[exit 0]
```

### `docker exec rc ls -la /data`

```text
total 12
drwxr-xr-x    2 redis    redis         4096 Jan  2 12:19 .
drwxr-xr-x    1 root     root          4096 Jan  2 12:19 ..
-rw-------    1 redis    redis          154 Jan  2 12:19 dump.rdb
[exit 0]
```

### `docker logs rc --tail 8`

```text
1:M 02 Jan 2027 12:19:06.058 # WARNING: Redis does not require authentication and is not protected by network restrictions. Redis will accept connections from any IP address on any network interface.
1:M 02 Jan 2027 12:19:18.844 * BGSAVE done, 4 keys saved, 0 keys skipped, 154 bytes written.
1:M 02 Jan 2027 12:19:18.849 * DB saved on disk
1:M 02 Jan 2027 12:19:18.983 * Background saving started by pid 196
196:C 02 Jan 2027 12:19:18.983 * BGSAVE done, 4 keys saved, 0 keys skipped, 154 bytes written.
196:C 02 Jan 2027 12:19:18.987 * DB saved on disk
196:C 02 Jan 2027 12:19:18.988 * Fork CoW for RDB: current 0 MB, peak 0 MB, average 0 MB
1:M 02 Jan 2027 12:19:19.066 * Background saving terminated with success
[exit 0]
```

### `docker exec rc redis-cli set lost yes`

```text
OK
[exit 0]
```

### `docker rm -f rc`

```text
rc
[exit 0]
```

After `docker run -d --name rc -v rdata:/data redis:alpine`:

### `docker exec rc redis-cli get lost`

```text
(no output)
[exit 0]
```

### `docker exec rc redis-cli get greeting`

```text
hello
[exit 0]
```

### `docker logs rc`

```text
Starting Redis Server
1:C 02 Jan 2027 12:19:21.383 # WARNING Memory overcommit must be enabled! Without it, a background save or replication may fail under low memory condition. Being disabled, it can also cause failures without low memory condition, see https://github.com/jemalloc/jemalloc/issues/1328. To fix this issue add 'vm.overcommit_memory = 1' to /etc/sysctl.conf and then reboot or run the command 'sysctl vm.overcommit_memory=1' for this to take effect.
1:C 02 Jan 2027 12:19:21.383 * oO0OoO0OoO0Oo Redis is starting oO0OoO0OoO0Oo
1:C 02 Jan 2027 12:19:21.383 * Redis version=8.12.2, bits=64, commit=00000000, modified=1, pid=1, just started
1:C 02 Jan 2027 12:19:21.383 * Configuration loaded
1:M 02 Jan 2027 12:19:21.384 * Increased maximum number of open files to 10032 (it was originally set to 1024).
1:M 02 Jan 2027 12:19:21.417 * monotonic clock: X86 TSC @ 2445 ticks/us
1:M 02 Jan 2027 12:19:21.419 * Running mode=standalone, port=6379.
1:M 02 Jan 2027 12:19:21.420 * <bf> RedisBloom version 8.12.0 (Git=unknown)
1:M 02 Jan 2027 12:19:21.420 * <bf> Registering configuration options: [
1:M 02 Jan 2027 12:19:21.420 * <bf> 	{ bf-error-rate       :      0.01 }
1:M 02 Jan 2027 12:19:21.420 * <bf> 	{ bf-initial-size     :       100 }
1:M 02 Jan 2027 12:19:21.420 * <bf> 	{ bf-expansion-factor :         2 }
1:M 02 Jan 2027 12:19:21.420 * <bf> 	{ cf-bucket-size      :         2 }
1:M 02 Jan 2027 12:19:21.420 * <bf> 	{ cf-initial-size     :      1024 }
1:M 02 Jan 2027 12:19:21.420 * <bf> 	{ cf-max-iterations   :        20 }
1:M 02 Jan 2027 12:19:21.420 * <bf> 	{ cf-expansion-factor :         1 }
1:M 02 Jan 2027 12:19:21.420 * <bf> 	{ cf-max-expansions   :        32 }
1:M 02 Jan 2027 12:19:21.420 * <bf> ]
1:M 02 Jan 2027 12:19:21.420 * Module 'bf' loaded from /usr/local/lib/redis/modules//redisbloom.so
1:M 02 Jan 2027 12:19:21.428 * <search> search-workers default: 4 (min of MAX_WORKER_THREADS=16 and CPU cores)
1:M 02 Jan 2027 12:19:21.428 * <search> Redis version found by RedisSearch : 8.12.2 - oss
1:M 02 Jan 2027 12:19:21.428 * <search> RediSearch version 8.12.1 (Git=)
1:M 02 Jan 2027 12:19:21.428 * <search> gc: ON, prefix min length: 2, min word length to stem: 4, prefix max expansions: 200, query timeout (ms): 500, timeout policy: return, oom policy: return, cursor read size: 1000, cursor max idle (ms): 300000, max doctable size: 1000000, max number of search results:  1000000, default scorer: BM25STD,
1:M 02 Jan 2027 12:19:21.428 * <search> Initialized thread pools!
1:M 02 Jan 2027 12:19:21.428 * <search> Enabled workers threadpool of size 4
1:M 02 Jan 2027 12:19:21.429 * <search> Subscribe to config changes
1:M 02 Jan 2027 12:19:21.429 * <search> Subscribe to cluster slot migration events
1:M 02 Jan 2027 12:19:21.429 * <search> Subscribe to cluster topology change events
1:M 02 Jan 2027 12:19:21.429 * <search> Enabled role change notification
1:M 02 Jan 2027 12:19:21.429 * <search> Cluster configuration: AUTO partitions, type: 0, coordinator timeout: 0ms
1:M 02 Jan 2027 12:19:21.430 * Module 'search' loaded from /usr/local/lib/redis/modules//redisearch.so
1:M 02 Jan 2027 12:19:21.430 * <timeseries> RedisTimeSeries version 81200, git_sha=
1:M 02 Jan 2027 12:19:21.431 * <timeseries> Redis version found by RedisTimeSeries : 8.12.2 - oss
1:M 02 Jan 2027 12:19:21.431 * <timeseries> Registering configuration options: [
1:M 02 Jan 2027 12:19:21.431 * <timeseries> 	{ ts-compaction-policy   :              }
1:M 02 Jan 2027 12:19:21.431 * <timeseries> 	{ ts-num-threads         :            3 }
1:M 02 Jan 2027 12:19:21.431 * <timeseries> 	{ ts-libmr-protocol      :     INTERNAL }
1:M 02 Jan 2027 12:19:21.431 * <timeseries> 	{ ts-retention-policy    :            0 }
1:M 02 Jan 2027 12:19:21.431 * <timeseries> 	{ ts-duplicate-policy    :        block }
1:M 02 Jan 2027 12:19:21.431 * <timeseries> 	{ ts-chunk-size-bytes    :         4096 }
1:M 02 Jan 2027 12:19:21.431 * <timeseries> 	{ ts-encoding            :   compressed }
1:M 02 Jan 2027 12:19:21.431 * <timeseries> 	{ ts-ignore-max-time-diff:            0 }
1:M 02 Jan 2027 12:19:21.431 * <timeseries> 	{ ts-ignore-max-val-diff :     0.000000 }
1:M 02 Jan 2027 12:19:21.431 * <timeseries> 	{ ts-topology-events     :         true }
1:M 02 Jan 2027 12:19:21.431 * <timeseries> ]
1:M 02 Jan 2027 12:19:21.431 * <timeseries> Detected redis oss (cluster-enabled=no)
1:M 02 Jan 2027 12:19:21.431 * <timeseries> Subscribe to ASM events
1:M 02 Jan 2027 12:19:21.431 * <timeseries> Subscribe to topology changes events
1:M 02 Jan 2027 12:19:21.431 * <timeseries> Enabled diskless replication
1:M 02 Jan 2027 12:19:21.431 * Module 'timeseries' loaded from /usr/local/lib/redis/modules//redistimeseries.so
1:M 02 Jan 2027 12:19:21.432 * <ReJSON> Created new data type 'ReJSON-RL'
1:M 02 Jan 2027 12:19:21.432 * <ReJSON> version: 81200 git sha: unknown branch: unknown
1:M 02 Jan 2027 12:19:21.432 * <ReJSON> Exported RedisJSON_V1 API
1:M 02 Jan 2027 12:19:21.432 * <ReJSON> Exported RedisJSON_V2 API
1:M 02 Jan 2027 12:19:21.433 * <ReJSON> Exported RedisJSON_V3 API
1:M 02 Jan 2027 12:19:21.433 * <ReJSON> Exported RedisJSON_V4 API
1:M 02 Jan 2027 12:19:21.433 * <ReJSON> Exported RedisJSON_V5 API
1:M 02 Jan 2027 12:19:21.433 * <ReJSON> Exported RedisJSON_V6 API
1:M 02 Jan 2027 12:19:21.433 * <ReJSON> Exported RedisJSON_V7 API
1:M 02 Jan 2027 12:19:21.433 * <ReJSON> Exported RedisJSON_V8 API
1:M 02 Jan 2027 12:19:21.433 * <ReJSON> Exported RedisJSON_V9 API
1:M 02 Jan 2027 12:19:21.433 * <ReJSON> Exported RedisJSON_V10 API
1:M 02 Jan 2027 12:19:21.433 * <ReJSON> Enabled diskless replication
1:M 02 Jan 2027 12:19:21.433 * <ReJSON> Initialized shared string cache, thread safe: true.
1:M 02 Jan 2027 12:19:21.433 * Module 'ReJSON' loaded from /usr/local/lib/redis/modules//rejson.so
1:M 02 Jan 2027 12:19:21.433 * <search> Acquired RedisJSON_V10 API
1:M 02 Jan 2027 12:19:21.433 * Server initialized
1:M 02 Jan 2027 12:19:21.433 * <search> LOAD start source=RDB_FILE sst=false disk=rebuild-from-keyspace
1:M 02 Jan 2027 12:19:21.433 * Loading RDB produced by version 8.12.2
1:M 02 Jan 2027 12:19:21.433 * RDB age 3 seconds
1:M 02 Jan 2027 12:19:21.433 * RDB memory usage when created 1.67 Mb
1:M 02 Jan 2027 12:19:21.433 * Done loading RDB, keys loaded: 4, keys expired: 0.
1:M 02 Jan 2027 12:19:21.434 * <search> Waiting for 0 queued jobs on 4 workers before resizing the workers threadpool
1:M 02 Jan 2027 12:19:21.434 * <search> LOAD end disk=rebuild-from-keyspace ok=true
1:M 02 Jan 2027 12:19:21.434 * DB loaded from disk: 0.000 seconds
1:M 02 Jan 2027 12:19:21.434 * Ready to accept connections tcp
1:M 02 Jan 2027 12:19:21.434 # WARNING: Redis does not require authentication and is not protected by network restrictions. Redis will accept connections from any IP address on any network interface.
[exit 0]
```

### `docker exec rc redis-cli set kept yes`

```text
OK
[exit 0]
```

### `docker stop rc`

```text
rc
[exit 0]
```

### `docker logs rc --tail 7`

```text
1:M 02 Jan 2027 12:19:21.434 # WARNING: Redis does not require authentication and is not protected by network restrictions. Redis will accept connections from any IP address on any network interface.
1:signal-handler (1798892364) Received SIGTERM scheduling shutdown...
1:M 02 Jan 2027 12:19:24.152 * User requested shutdown...
1:M 02 Jan 2027 12:19:24.152 * Saving the final RDB snapshot before exiting.
1:M 02 Jan 2027 12:19:24.153 * BGSAVE done, 5 keys saved, 0 keys skipped, 164 bytes written.
1:M 02 Jan 2027 12:19:24.156 * DB saved on disk
1:M 02 Jan 2027 12:19:24.157 # Redis is now ready to exit, bye bye...
[exit 0]
```

### `docker rm rc`

```text
rc
[exit 0]
```

### `docker logs rc`

```text
Starting Redis Server
1:C 02 Jan 2027 12:19:25.001 # WARNING Memory overcommit must be enabled! Without it, a background save or replication may fail under low memory condition. Being disabled, it can also cause failures without low memory condition, see https://github.com/jemalloc/jemalloc/issues/1328. To fix this issue add 'vm.overcommit_memory = 1' to /etc/sysctl.conf and then reboot or run the command 'sysctl vm.overcommit_memory=1' for this to take effect.
1:C 02 Jan 2027 12:19:25.001 * oO0OoO0OoO0Oo Redis is starting oO0OoO0OoO0Oo
1:C 02 Jan 2027 12:19:25.001 * Redis version=8.12.2, bits=64, commit=00000000, modified=1, pid=1, just started
1:C 02 Jan 2027 12:19:25.001 * Configuration loaded
1:M 02 Jan 2027 12:19:25.002 * Increased maximum number of open files to 10032 (it was originally set to 1024).
1:M 02 Jan 2027 12:19:25.033 * monotonic clock: X86 TSC @ 2445 ticks/us
1:M 02 Jan 2027 12:19:25.034 * Running mode=standalone, port=6379.
1:M 02 Jan 2027 12:19:25.037 * <bf> RedisBloom version 8.12.0 (Git=unknown)
1:M 02 Jan 2027 12:19:25.037 * <bf> Registering configuration options: [
1:M 02 Jan 2027 12:19:25.037 * <bf> 	{ bf-error-rate       :      0.01 }
1:M 02 Jan 2027 12:19:25.037 * <bf> 	{ bf-initial-size     :       100 }
1:M 02 Jan 2027 12:19:25.037 * <bf> 	{ bf-expansion-factor :         2 }
1:M 02 Jan 2027 12:19:25.037 * <bf> 	{ cf-bucket-size      :         2 }
1:M 02 Jan 2027 12:19:25.037 * <bf> 	{ cf-initial-size     :      1024 }
1:M 02 Jan 2027 12:19:25.037 * <bf> 	{ cf-max-iterations   :        20 }
1:M 02 Jan 2027 12:19:25.037 * <bf> 	{ cf-expansion-factor :         1 }
1:M 02 Jan 2027 12:19:25.037 * <bf> 	{ cf-max-expansions   :        32 }
1:M 02 Jan 2027 12:19:25.037 * <bf> ]
1:M 02 Jan 2027 12:19:25.037 * Module 'bf' loaded from /usr/local/lib/redis/modules//redisbloom.so
1:M 02 Jan 2027 12:19:25.046 * <search> search-workers default: 4 (min of MAX_WORKER_THREADS=16 and CPU cores)
1:M 02 Jan 2027 12:19:25.047 * <search> Redis version found by RedisSearch : 8.12.2 - oss
1:M 02 Jan 2027 12:19:25.047 * <search> RediSearch version 8.12.1 (Git=)
1:M 02 Jan 2027 12:19:25.047 * <search> gc: ON, prefix min length: 2, min word length to stem: 4, prefix max expansions: 200, query timeout (ms): 500, timeout policy: return, oom policy: return, cursor read size: 1000, cursor max idle (ms): 300000, max doctable size: 1000000, max number of search results:  1000000, default scorer: BM25STD,
1:M 02 Jan 2027 12:19:25.047 * <search> Initialized thread pools!
1:M 02 Jan 2027 12:19:25.047 * <search> Enabled workers threadpool of size 4
1:M 02 Jan 2027 12:19:25.047 * <search> Subscribe to config changes
1:M 02 Jan 2027 12:19:25.047 * <search> Subscribe to cluster slot migration events
1:M 02 Jan 2027 12:19:25.047 * <search> Subscribe to cluster topology change events
1:M 02 Jan 2027 12:19:25.047 * <search> Enabled role change notification
1:M 02 Jan 2027 12:19:25.048 * <search> Cluster configuration: AUTO partitions, type: 0, coordinator timeout: 0ms
1:M 02 Jan 2027 12:19:25.049 * Module 'search' loaded from /usr/local/lib/redis/modules//redisearch.so
1:M 02 Jan 2027 12:19:25.050 * <timeseries> RedisTimeSeries version 81200, git_sha=
1:M 02 Jan 2027 12:19:25.050 * <timeseries> Redis version found by RedisTimeSeries : 8.12.2 - oss
1:M 02 Jan 2027 12:19:25.050 * <timeseries> Registering configuration options: [
1:M 02 Jan 2027 12:19:25.050 * <timeseries> 	{ ts-compaction-policy   :              }
1:M 02 Jan 2027 12:19:25.050 * <timeseries> 	{ ts-num-threads         :            3 }
1:M 02 Jan 2027 12:19:25.050 * <timeseries> 	{ ts-libmr-protocol      :     INTERNAL }
1:M 02 Jan 2027 12:19:25.050 * <timeseries> 	{ ts-retention-policy    :            0 }
1:M 02 Jan 2027 12:19:25.050 * <timeseries> 	{ ts-duplicate-policy    :        block }
1:M 02 Jan 2027 12:19:25.050 * <timeseries> 	{ ts-chunk-size-bytes    :         4096 }
1:M 02 Jan 2027 12:19:25.050 * <timeseries> 	{ ts-encoding            :   compressed }
1:M 02 Jan 2027 12:19:25.050 * <timeseries> 	{ ts-ignore-max-time-diff:            0 }
1:M 02 Jan 2027 12:19:25.050 * <timeseries> 	{ ts-ignore-max-val-diff :     0.000000 }
1:M 02 Jan 2027 12:19:25.050 * <timeseries> 	{ ts-topology-events     :         true }
1:M 02 Jan 2027 12:19:25.050 * <timeseries> ]
1:M 02 Jan 2027 12:19:25.050 * <timeseries> Detected redis oss (cluster-enabled=no)
1:M 02 Jan 2027 12:19:25.051 * <timeseries> Subscribe to ASM events
1:M 02 Jan 2027 12:19:25.051 * <timeseries> Subscribe to topology changes events
1:M 02 Jan 2027 12:19:25.051 * <timeseries> Enabled diskless replication
1:M 02 Jan 2027 12:19:25.051 * Module 'timeseries' loaded from /usr/local/lib/redis/modules//redistimeseries.so
1:M 02 Jan 2027 12:19:25.051 * <ReJSON> Created new data type 'ReJSON-RL'
1:M 02 Jan 2027 12:19:25.052 * <ReJSON> version: 81200 git sha: unknown branch: unknown
1:M 02 Jan 2027 12:19:25.052 * <ReJSON> Exported RedisJSON_V1 API
1:M 02 Jan 2027 12:19:25.052 * <ReJSON> Exported RedisJSON_V2 API
1:M 02 Jan 2027 12:19:25.052 * <ReJSON> Exported RedisJSON_V3 API
1:M 02 Jan 2027 12:19:25.052 * <ReJSON> Exported RedisJSON_V4 API
1:M 02 Jan 2027 12:19:25.052 * <ReJSON> Exported RedisJSON_V5 API
1:M 02 Jan 2027 12:19:25.052 * <ReJSON> Exported RedisJSON_V6 API
1:M 02 Jan 2027 12:19:25.052 * <ReJSON> Exported RedisJSON_V7 API
1:M 02 Jan 2027 12:19:25.052 * <ReJSON> Exported RedisJSON_V8 API
1:M 02 Jan 2027 12:19:25.052 * <ReJSON> Exported RedisJSON_V9 API
1:M 02 Jan 2027 12:19:25.052 * <ReJSON> Exported RedisJSON_V10 API
1:M 02 Jan 2027 12:19:25.052 * <ReJSON> Enabled diskless replication
1:M 02 Jan 2027 12:19:25.052 * <ReJSON> Initialized shared string cache, thread safe: true.
1:M 02 Jan 2027 12:19:25.052 * Module 'ReJSON' loaded from /usr/local/lib/redis/modules//rejson.so
1:M 02 Jan 2027 12:19:25.052 * <search> Acquired RedisJSON_V10 API
1:M 02 Jan 2027 12:19:25.053 * Server initialized
1:M 02 Jan 2027 12:19:25.053 * <search> LOAD start source=RDB_FILE sst=false disk=rebuild-from-keyspace
1:M 02 Jan 2027 12:19:25.053 * Loading RDB produced by version 8.12.2
1:M 02 Jan 2027 12:19:25.053 * RDB age 1 seconds
1:M 02 Jan 2027 12:19:25.053 * RDB memory usage when created 1.49 Mb
1:M 02 Jan 2027 12:19:25.053 * Done loading RDB, keys loaded: 5, keys expired: 0.
1:M 02 Jan 2027 12:19:25.053 * <search> Waiting for 0 queued jobs on 4 workers before resizing the workers threadpool
1:M 02 Jan 2027 12:19:25.053 * <search> LOAD end disk=rebuild-from-keyspace ok=true
1:M 02 Jan 2027 12:19:25.053 * DB loaded from disk: 0.000 seconds
1:M 02 Jan 2027 12:19:25.053 * Ready to accept connections tcp
1:M 02 Jan 2027 12:19:25.053 # WARNING: Redis does not require authentication and is not protected by network restrictions. Redis will accept connections from any IP address on any network interface.
[exit 0]
```

### `docker exec rc redis-cli keys '*'`

```text
greeting
kept
my key
visits
quote
[exit 0]
```

### `docker logs rc --tail 7`

```text
1:M 02 Jan 2027 12:19:25.053 # WARNING: Redis does not require authentication and is not protected by network restrictions. Redis will accept connections from any IP address on any network interface.
1:signal-handler (1798892366) Received SIGTERM scheduling shutdown...
1:M 02 Jan 2027 12:19:26.259 * User requested shutdown...
1:M 02 Jan 2027 12:19:26.259 * Saving the final RDB snapshot before exiting.
1:M 02 Jan 2027 12:19:26.259 * BGSAVE done, 5 keys saved, 0 keys skipped, 164 bytes written.
1:M 02 Jan 2027 12:19:26.266 * DB saved on disk
1:M 02 Jan 2027 12:19:26.266 # Redis is now ready to exit, bye bye...
[exit 0]
```

### `docker run --rm -v rdata:/look alpine ls -la /look`

```text
total 12
drwxr-xr-x    2 999      1000          4096 Jan  2 12:19 .
drwxr-xr-x    1 root     root          4096 Jan  2 12:19 ..
-rw-------    1 999      1000           164 Jan  2 12:19 dump.rdb
[exit 0]
```

After `redis-cli flushall`, `redis-cli mset x y` and `docker restart re`:

### `docker logs re 2>&1 | grep 'bytes written' | tail -1`

```text
1:M 02 Jan 2027 12:19:27.385 * BGSAVE done, 1 keys saved, 0 keys skipped, 99 bytes written.
[exit 0]
```

After `redis-cli flushall`, `redis-cli mset x y abc defg` and `docker restart re`:

### `docker logs re 2>&1 | grep 'bytes written' | tail -1`

```text
1:M 02 Jan 2027 12:19:28.642 * BGSAVE done, 2 keys saved, 0 keys skipped, 109 bytes written.
[exit 0]
```

After `redis-cli flushall`, `redis-cli mset x 1` and `docker restart re`:

### `docker logs re 2>&1 | grep 'bytes written' | tail -1`

```text
1:M 02 Jan 2027 12:19:29.817 * BGSAVE done, 1 keys saved, 0 keys skipped, 99 bytes written.
[exit 0]
```

After `redis-cli flushall`, `redis-cli mset x 1000` and `docker restart re`:

### `docker logs re 2>&1 | grep 'bytes written' | tail -1`

```text
1:M 02 Jan 2027 12:19:30.829 * BGSAVE done, 1 keys saved, 0 keys skipped, 100 bytes written.
[exit 0]
```

After `redis-cli flushall`, `redis-cli mset x 100000` and `docker restart re`:

### `docker logs re 2>&1 | grep 'bytes written' | tail -1`

```text
1:M 02 Jan 2027 12:19:31.923 * BGSAVE done, 1 keys saved, 0 keys skipped, 102 bytes written.
[exit 0]
```

After `redis-cli flushall`, `redis-cli mset x 12345678901` and `docker restart re`:

### `docker logs re 2>&1 | grep 'bytes written' | tail -1`

```text
1:M 02 Jan 2027 12:19:32.929 * BGSAVE done, 1 keys saved, 0 keys skipped, 109 bytes written.
[exit 0]
```

After `redis-cli flushall`, `redis-cli mset x aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa` and `docker restart re`:

### `docker logs re 2>&1 | grep 'bytes written' | tail -1`

```text
1:M 02 Jan 2027 12:19:34.021 * BGSAVE done, 1 keys saved, 0 keys skipped, 110 bytes written.
[exit 0]
```

After `redis-cli flushall`, `redis-cli mset x ab1Zab1Zab1Z` and `docker restart re`:

### `docker logs re 2>&1 | grep 'bytes written' | tail -1`

```text
1:M 02 Jan 2027 12:19:35.152 * BGSAVE done, 1 keys saved, 0 keys skipped, 110 bytes written.
[exit 0]
```
