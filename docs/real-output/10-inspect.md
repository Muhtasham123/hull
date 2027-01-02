# Real output: inspect in every state

Recorded on 2026-12-28 from Docker client and engine 29.10.2, running in an isolated `docker:29.10.2-dind` container, in a terminal 160 columns wide and 50 rows high, with colors removed. The catalogue images were pulled by tag, and each one had the same ID as in [07-images.md](07-images.md). Each block shows the command, exactly what it printed, and its exit code in square brackets. Trailing blank lines are not kept.

As in [08-containers.md](08-containers.md), this engine has IPv6 turned on, so a port published on every address shows an extra `::` binding in `NetworkSettings.Ports`, and its default network is `172.18.0.0/16`. The simulated host has no IPv6 and uses `172.17.0.0/16`.

Most `docker run` and `docker create` lines ran inside `script`, as in a terminal, so those containers show `HostConfig.ConsoleSize` as `[50, 160]`. `docker create --name made`, `docker run --name done`, `docker run --name fail`, `docker run -d --name nottty` and the `m-...` containers ran without one and show `[0, 0]`.

The `opts` container shows what happens when `-e PATH=/x` hides the image's own `PATH`: its main process `sleep` is not found, so the container stays `created` with exit code 127.

The containers named `m-...` were only created, to read each catalogue image's `ImageManifestDescriptor` and the `Config` a container gets from it.

## `docker run -d --name web -p 8080:80 nginx:alpine`

```text
f5a9384cac18276e9354fa252ee2cc1e192d0b5396969b3e2dd5bee33b3e81ed
[exit 0]
```

## `docker run -d --name plain nginx:alpine`

```text
bc88f3b486fde4ad0250c3546e12d7dfb7b086aa230e341d3c106ea9df1ebb93
[exit 0]
```

## `docker inspect plain`

```text
[
    {
        "Id": "bc88f3b486fde4ad0250c3546e12d7dfb7b086aa230e341d3c106ea9df1ebb93",
        "Created": "2026-12-28T17:10:10.577223207Z",
        "Path": "/docker-entrypoint.sh",
        "Args": [
            "nginx",
            "-g",
            "daemon off;"
        ],
        "State": {
            "Status": "running",
            "Running": true,
            "Paused": false,
            "Restarting": false,
            "OOMKilled": false,
            "Dead": false,
            "Pid": 962,
            "ExitCode": 0,
            "Error": "",
            "StartedAt": "2026-12-28T17:10:11.180385472Z",
            "FinishedAt": "0001-01-01T00:00:00Z"
        },
        "Image": "sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8",
        "ResolvConfPath": "/var/lib/docker/containers/bc88f3b486fde4ad0250c3546e12d7dfb7b086aa230e341d3c106ea9df1ebb93/resolv.conf",
        "HostnamePath": "/var/lib/docker/containers/bc88f3b486fde4ad0250c3546e12d7dfb7b086aa230e341d3c106ea9df1ebb93/hostname",
        "HostsPath": "/var/lib/docker/containers/bc88f3b486fde4ad0250c3546e12d7dfb7b086aa230e341d3c106ea9df1ebb93/hosts",
        "LogPath": "/var/lib/docker/containers/bc88f3b486fde4ad0250c3546e12d7dfb7b086aa230e341d3c106ea9df1ebb93/bc88f3b486fde4ad0250c3546e12d7dfb7b086aa230e341d3c106ea9df1ebb93-json.log",
        "Name": "/plain",
        "RestartCount": 0,
        "Driver": "overlayfs",
        "Platform": "linux",
        "MountLabel": "",
        "ProcessLabel": "",
        "AppArmorProfile": "",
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
                50,
                160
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
            "Hostname": "bc88f3b486fd",
            "Domainname": "",
            "User": "",
            "AttachStdin": false,
            "AttachStdout": false,
            "AttachStderr": false,
            "ExposedPorts": {
                "80/tcp": {}
            },
            "Tty": false,
            "OpenStdin": false,
            "StdinOnce": false,
            "Env": [
                "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
                "NGINX_VERSION=1.31.11",
                "PKG_RELEASE=1",
                "DYNPKG_RELEASE=1",
                "NJS_VERSION=1.0.2",
                "NJS_RELEASE=1",
                "ACME_VERSION=0.4.2"
            ],
            "Cmd": [
                "nginx",
                "-g",
                "daemon off;"
            ],
            "Image": "nginx:alpine",
            "Volumes": null,
            "WorkingDir": "/",
            "Entrypoint": [
                "/docker-entrypoint.sh"
            ],
            "Labels": {
                "maintainer": "NGINX Docker Maintainers <docker-maint@nginx.com>"
            },
            "StopSignal": "SIGQUIT"
        },
        "NetworkSettings": {
            "SandboxID": "4e58f15c67233ff3c10f37711d5cc71f5e93282bbe89d731fbe12588830eaa87",
            "SandboxKey": "/var/run/docker/netns/4e58f15c6723",
            "Ports": {
                "80/tcp": null
            },
            "Networks": {
                "bridge": {
                    "IPAMConfig": null,
                    "Links": null,
                    "Aliases": null,
                    "DriverOpts": null,
                    "GwPriority": 0,
                    "NetworkID": "b46213255a2520bdb50045d8505d6b6b4178b6e91d4676657550ed28b93adde1",
                    "EndpointID": "6bac19c600b85721acd255849f0de0a8548fcb31b5cf088388bfb5ea6291330a",
                    "Gateway": "172.18.0.1",
                    "IPAddress": "172.18.0.3",
                    "MacAddress": "fa:15:a3:8d:b5:11",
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
            "digest": "sha256:fce2b71d84902b403d4049ba71a7d04131a6f22e9d3229bca6bbd9e9bb367b3e",
            "size": 2497,
            "annotations": {
                "com.docker.official-images.bashbrew.arch": "amd64",
                "org.opencontainers.image.base.digest": "sha256:b8531367f5ed1f740e8e59be83d6b08007fabae57e7940f200254e031b375a27",
                "org.opencontainers.image.base.name": "nginx:1.31.11-alpine-slim",
                "org.opencontainers.image.created": "2026-12-09T21:18:28Z",
                "org.opencontainers.image.revision": "0f97ccfcfb9b2c1947583e741d33ee2535953ffa",
                "org.opencontainers.image.source": "https://github.com/nginx/docker-nginx.git#0f97ccfcfb9b2c1947583e741d33ee2535953ffa:mainline/alpine",
                "org.opencontainers.image.url": "https://hub.docker.com/_/nginx",
                "org.opencontainers.image.version": "1.31.11-alpine"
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

## `docker pause plain`

```text
plain
[exit 0]
```

## `docker inspect --format '{{json .State}}' plain`

```text
{"Status":"paused","Running":true,"Paused":true,"Restarting":false,"OOMKilled":false,"Dead":false,"Pid":962,"ExitCode":0,"Error":"","StartedAt":"2026-12-28T17:10:11.180385472Z","FinishedAt":"0001-01-01T00:00:00Z"}
[exit 0]
```

## `docker unpause plain`

```text
plain
[exit 0]
```

## `docker create --name made alpine`

```text
bf0ea34f3f7c9c5d9490cb5b3762e6b7aef344d0f9761a2a3e6efc5b073dbda7
[exit 0]
```

## `docker inspect made`

```text
[
    {
        "Id": "bf0ea34f3f7c9c5d9490cb5b3762e6b7aef344d0f9761a2a3e6efc5b073dbda7",
        "Created": "2026-12-28T17:10:17.845114931Z",
        "Path": "/bin/sh",
        "Args": [],
        "State": {
            "Status": "created",
            "Running": false,
            "Paused": false,
            "Restarting": false,
            "OOMKilled": false,
            "Dead": false,
            "Pid": 0,
            "ExitCode": 0,
            "Error": "",
            "StartedAt": "0001-01-01T00:00:00Z",
            "FinishedAt": "0001-01-01T00:00:00Z"
        },
        "Image": "sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e",
        "ResolvConfPath": "",
        "HostnamePath": "",
        "HostsPath": "",
        "LogPath": "",
        "Name": "/made",
        "RestartCount": 0,
        "Driver": "overlayfs",
        "Platform": "linux",
        "MountLabel": "",
        "ProcessLabel": "",
        "AppArmorProfile": "",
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
            "OomKillDisable": false,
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
            "Hostname": "bf0ea34f3f7c",
            "Domainname": "",
            "User": "",
            "AttachStdin": false,
            "AttachStdout": true,
            "AttachStderr": true,
            "Tty": false,
            "OpenStdin": false,
            "StdinOnce": false,
            "Env": [
                "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
            ],
            "Cmd": [
                "/bin/sh"
            ],
            "Image": "alpine",
            "Volumes": null,
            "WorkingDir": "/",
            "Entrypoint": null,
            "Labels": {}
        },
        "NetworkSettings": {
            "SandboxID": "",
            "SandboxKey": "",
            "Ports": {},
            "Networks": {
                "bridge": {
                    "IPAMConfig": null,
                    "Links": null,
                    "Aliases": null,
                    "DriverOpts": null,
                    "GwPriority": 0,
                    "NetworkID": "",
                    "EndpointID": "",
                    "Gateway": "",
                    "IPAddress": "",
                    "MacAddress": "",
                    "IPPrefixLen": 0,
                    "IPv6Gateway": "",
                    "GlobalIPv6Address": "",
                    "GlobalIPv6PrefixLen": 0,
                    "DNSNames": null
                }
            }
        },
        "ImageManifestDescriptor": {
            "mediaType": "application/vnd.oci.image.manifest.v1+json",
            "digest": "sha256:4982316723c1242097cdb63f1362899011d8f95168da8a619a774453b7d9e1c1",
            "size": 1022,
            "annotations": {
                "com.docker.official-images.bashbrew.arch": "amd64",
                "org.opencontainers.image.base.name": "scratch",
                "org.opencontainers.image.created": "2026-12-16T01:13:23Z",
                "org.opencontainers.image.revision": "147b9428e1d7883705f06daa898840309583b54e",
                "org.opencontainers.image.source": "https://github.com/alpinelinux/docker-alpine.git#147b9428e1d7883705f06daa898840309583b54e:x86_64",
                "org.opencontainers.image.url": "https://hub.docker.com/_/alpine",
                "org.opencontainers.image.version": "3.25.1"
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

## `docker run --name done alpine echo hi`

```text
hi
[exit 0]
```

## `docker inspect done`

```text
[
    {
        "Id": "94e6d21c5631bd65878f6500d942bbe9c8e28848f62d51eea607f265f487fa90",
        "Created": "2026-12-28T17:10:19.071557407Z",
        "Path": "echo",
        "Args": [
            "hi"
        ],
        "State": {
            "Status": "exited",
            "Running": false,
            "Paused": false,
            "Restarting": false,
            "OOMKilled": false,
            "Dead": false,
            "Pid": 0,
            "ExitCode": 0,
            "Error": "",
            "StartedAt": "2026-12-28T17:10:19.541539852Z",
            "FinishedAt": "2026-12-28T17:10:20.463785649Z"
        },
        "Image": "sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e",
        "ResolvConfPath": "/var/lib/docker/containers/94e6d21c5631bd65878f6500d942bbe9c8e28848f62d51eea607f265f487fa90/resolv.conf",
        "HostnamePath": "/var/lib/docker/containers/94e6d21c5631bd65878f6500d942bbe9c8e28848f62d51eea607f265f487fa90/hostname",
        "HostsPath": "/var/lib/docker/containers/94e6d21c5631bd65878f6500d942bbe9c8e28848f62d51eea607f265f487fa90/hosts",
        "LogPath": "/var/lib/docker/containers/94e6d21c5631bd65878f6500d942bbe9c8e28848f62d51eea607f265f487fa90/94e6d21c5631bd65878f6500d942bbe9c8e28848f62d51eea607f265f487fa90-json.log",
        "Name": "/done",
        "RestartCount": 0,
        "Driver": "overlayfs",
        "Platform": "linux",
        "MountLabel": "",
        "ProcessLabel": "",
        "AppArmorProfile": "",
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
            "Hostname": "94e6d21c5631",
            "Domainname": "",
            "User": "",
            "AttachStdin": false,
            "AttachStdout": true,
            "AttachStderr": true,
            "Tty": false,
            "OpenStdin": false,
            "StdinOnce": false,
            "Env": [
                "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
            ],
            "Cmd": [
                "echo",
                "hi"
            ],
            "Image": "alpine",
            "Volumes": null,
            "WorkingDir": "/",
            "Entrypoint": null,
            "Labels": {}
        },
        "NetworkSettings": {
            "SandboxID": "",
            "SandboxKey": "",
            "Ports": {},
            "Networks": {
                "bridge": {
                    "IPAMConfig": null,
                    "Links": null,
                    "Aliases": null,
                    "DriverOpts": null,
                    "GwPriority": 0,
                    "NetworkID": "b46213255a2520bdb50045d8505d6b6b4178b6e91d4676657550ed28b93adde1",
                    "EndpointID": "",
                    "Gateway": "",
                    "IPAddress": "",
                    "MacAddress": "",
                    "IPPrefixLen": 0,
                    "IPv6Gateway": "",
                    "GlobalIPv6Address": "",
                    "GlobalIPv6PrefixLen": 0,
                    "DNSNames": null
                }
            }
        },
        "ImageManifestDescriptor": {
            "mediaType": "application/vnd.oci.image.manifest.v1+json",
            "digest": "sha256:4982316723c1242097cdb63f1362899011d8f95168da8a619a774453b7d9e1c1",
            "size": 1022,
            "annotations": {
                "com.docker.official-images.bashbrew.arch": "amd64",
                "org.opencontainers.image.base.name": "scratch",
                "org.opencontainers.image.created": "2026-12-16T01:13:23Z",
                "org.opencontainers.image.revision": "147b9428e1d7883705f06daa898840309583b54e",
                "org.opencontainers.image.source": "https://github.com/alpinelinux/docker-alpine.git#147b9428e1d7883705f06daa898840309583b54e:x86_64",
                "org.opencontainers.image.url": "https://hub.docker.com/_/alpine",
                "org.opencontainers.image.version": "3.25.1"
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

## `docker run --name fail alpine sh -c 'exit 3'`

```text
(no output)
[exit 3]
```

## `docker inspect --format '{{json .State}}' fail`

```text
{"Status":"exited","Running":false,"Paused":false,"Restarting":false,"OOMKilled":false,"Dead":false,"Pid":0,"ExitCode":3,"Error":"","StartedAt":"2026-12-28T17:10:22.159889733Z","FinishedAt":"2026-12-28T17:10:23.076728245Z"}
[exit 0]
```

## `docker stop web`

```text
web
[exit 0]
```

## `docker inspect web`

```text
[
    {
        "Id": "f5a9384cac18276e9354fa252ee2cc1e192d0b5396969b3e2dd5bee33b3e81ed",
        "Created": "2026-12-28T17:10:01.423131317Z",
        "Path": "/docker-entrypoint.sh",
        "Args": [
            "nginx",
            "-g",
            "daemon off;"
        ],
        "State": {
            "Status": "exited",
            "Running": false,
            "Paused": false,
            "Restarting": false,
            "OOMKilled": false,
            "Dead": false,
            "Pid": 0,
            "ExitCode": 0,
            "Error": "",
            "StartedAt": "2026-12-28T17:10:01.996637839Z",
            "FinishedAt": "2026-12-28T17:10:24.334302487Z"
        },
        "Image": "sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8",
        "ResolvConfPath": "/var/lib/docker/containers/f5a9384cac18276e9354fa252ee2cc1e192d0b5396969b3e2dd5bee33b3e81ed/resolv.conf",
        "HostnamePath": "/var/lib/docker/containers/f5a9384cac18276e9354fa252ee2cc1e192d0b5396969b3e2dd5bee33b3e81ed/hostname",
        "HostsPath": "/var/lib/docker/containers/f5a9384cac18276e9354fa252ee2cc1e192d0b5396969b3e2dd5bee33b3e81ed/hosts",
        "LogPath": "/var/lib/docker/containers/f5a9384cac18276e9354fa252ee2cc1e192d0b5396969b3e2dd5bee33b3e81ed/f5a9384cac18276e9354fa252ee2cc1e192d0b5396969b3e2dd5bee33b3e81ed-json.log",
        "Name": "/web",
        "RestartCount": 0,
        "Driver": "overlayfs",
        "Platform": "linux",
        "MountLabel": "",
        "ProcessLabel": "",
        "AppArmorProfile": "",
        "ExecIDs": null,
        "HostConfig": {
            "Binds": null,
            "ContainerIDFile": "",
            "LogConfig": {
                "Type": "json-file",
                "Config": {}
            },
            "NetworkMode": "bridge",
            "PortBindings": {
                "80/tcp": [
                    {
                        "HostIp": "",
                        "HostPort": "8080"
                    }
                ]
            },
            "RestartPolicy": {
                "Name": "no",
                "MaximumRetryCount": 0
            },
            "AutoRemove": false,
            "VolumeDriver": "",
            "VolumesFrom": null,
            "ConsoleSize": [
                50,
                160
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
            "Hostname": "f5a9384cac18",
            "Domainname": "",
            "User": "",
            "AttachStdin": false,
            "AttachStdout": false,
            "AttachStderr": false,
            "ExposedPorts": {
                "80/tcp": {}
            },
            "Tty": false,
            "OpenStdin": false,
            "StdinOnce": false,
            "Env": [
                "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
                "NGINX_VERSION=1.31.11",
                "PKG_RELEASE=1",
                "DYNPKG_RELEASE=1",
                "NJS_VERSION=1.0.2",
                "NJS_RELEASE=1",
                "ACME_VERSION=0.4.2"
            ],
            "Cmd": [
                "nginx",
                "-g",
                "daemon off;"
            ],
            "Image": "nginx:alpine",
            "Volumes": null,
            "WorkingDir": "/",
            "Entrypoint": [
                "/docker-entrypoint.sh"
            ],
            "Labels": {
                "maintainer": "NGINX Docker Maintainers <docker-maint@nginx.com>"
            },
            "StopSignal": "SIGQUIT"
        },
        "NetworkSettings": {
            "SandboxID": "",
            "SandboxKey": "",
            "Ports": {},
            "Networks": {
                "bridge": {
                    "IPAMConfig": null,
                    "Links": null,
                    "Aliases": null,
                    "DriverOpts": null,
                    "GwPriority": 0,
                    "NetworkID": "b46213255a2520bdb50045d8505d6b6b4178b6e91d4676657550ed28b93adde1",
                    "EndpointID": "",
                    "Gateway": "",
                    "IPAddress": "",
                    "MacAddress": "",
                    "IPPrefixLen": 0,
                    "IPv6Gateway": "",
                    "GlobalIPv6Address": "",
                    "GlobalIPv6PrefixLen": 0,
                    "DNSNames": null
                }
            }
        },
        "ImageManifestDescriptor": {
            "mediaType": "application/vnd.oci.image.manifest.v1+json",
            "digest": "sha256:fce2b71d84902b403d4049ba71a7d04131a6f22e9d3229bca6bbd9e9bb367b3e",
            "size": 2497,
            "annotations": {
                "com.docker.official-images.bashbrew.arch": "amd64",
                "org.opencontainers.image.base.digest": "sha256:b8531367f5ed1f740e8e59be83d6b08007fabae57e7940f200254e031b375a27",
                "org.opencontainers.image.base.name": "nginx:1.31.11-alpine-slim",
                "org.opencontainers.image.created": "2026-12-09T21:18:28Z",
                "org.opencontainers.image.revision": "0f97ccfcfb9b2c1947583e741d33ee2535953ffa",
                "org.opencontainers.image.source": "https://github.com/nginx/docker-nginx.git#0f97ccfcfb9b2c1947583e741d33ee2535953ffa:mainline/alpine",
                "org.opencontainers.image.url": "https://hub.docker.com/_/nginx",
                "org.opencontainers.image.version": "1.31.11-alpine"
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

## `docker start web`

```text
web
[exit 0]
```

## `docker run -d --name opts -e A=1 -e PATH=/x -u nobody -w /tmp -m 64m --cpus 0.5 --restart on-failure:3 --label team=blue --hostname box -p 127.0.0.1:9090:80/tcp -p 5353:53/udp alpine sleep 1000`

```text
fa9ea4ba9fd4b074e42a326c164e74d3fb925610e4538ed48f9122e996baf1a7
docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "sleep": executable file not found in $PATH

Run 'docker run --help' for more information
[exit 127]
```

## `docker inspect opts`

```text
[
    {
        "Id": "fa9ea4ba9fd4b074e42a326c164e74d3fb925610e4538ed48f9122e996baf1a7",
        "Created": "2026-12-28T17:10:28.299295387Z",
        "Path": "sleep",
        "Args": [
            "1000"
        ],
        "State": {
            "Status": "created",
            "Running": false,
            "Paused": false,
            "Restarting": false,
            "OOMKilled": false,
            "Dead": false,
            "Pid": 0,
            "ExitCode": 127,
            "Error": "failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: \"sleep\": executable file not found in $PATH",
            "StartedAt": "0001-01-01T00:00:00Z",
            "FinishedAt": "0001-01-01T00:00:00Z"
        },
        "Image": "sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e",
        "ResolvConfPath": "/var/lib/docker/containers/fa9ea4ba9fd4b074e42a326c164e74d3fb925610e4538ed48f9122e996baf1a7/resolv.conf",
        "HostnamePath": "/var/lib/docker/containers/fa9ea4ba9fd4b074e42a326c164e74d3fb925610e4538ed48f9122e996baf1a7/hostname",
        "HostsPath": "/var/lib/docker/containers/fa9ea4ba9fd4b074e42a326c164e74d3fb925610e4538ed48f9122e996baf1a7/hosts",
        "LogPath": "/var/lib/docker/containers/fa9ea4ba9fd4b074e42a326c164e74d3fb925610e4538ed48f9122e996baf1a7/fa9ea4ba9fd4b074e42a326c164e74d3fb925610e4538ed48f9122e996baf1a7-json.log",
        "Name": "/opts",
        "RestartCount": 0,
        "Driver": "overlayfs",
        "Platform": "linux",
        "MountLabel": "",
        "ProcessLabel": "",
        "AppArmorProfile": "",
        "ExecIDs": null,
        "HostConfig": {
            "Binds": null,
            "ContainerIDFile": "",
            "LogConfig": {
                "Type": "json-file",
                "Config": {}
            },
            "NetworkMode": "bridge",
            "PortBindings": {
                "53/udp": [
                    {
                        "HostIp": "",
                        "HostPort": "5353"
                    }
                ],
                "80/tcp": [
                    {
                        "HostIp": "127.0.0.1",
                        "HostPort": "9090"
                    }
                ]
            },
            "RestartPolicy": {
                "Name": "on-failure",
                "MaximumRetryCount": 3
            },
            "AutoRemove": false,
            "VolumeDriver": "",
            "VolumesFrom": null,
            "ConsoleSize": [
                50,
                160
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
            "Memory": 67108864,
            "NanoCpus": 500000000,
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
            "MemorySwap": 134217728,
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
            "Hostname": "box",
            "Domainname": "",
            "User": "nobody",
            "AttachStdin": false,
            "AttachStdout": false,
            "AttachStderr": false,
            "ExposedPorts": {
                "53/udp": {},
                "80/tcp": {}
            },
            "Tty": false,
            "OpenStdin": false,
            "StdinOnce": false,
            "Env": [
                "A=1",
                "PATH=/x"
            ],
            "Cmd": [
                "sleep",
                "1000"
            ],
            "Image": "alpine",
            "Volumes": null,
            "WorkingDir": "/tmp",
            "Entrypoint": null,
            "Labels": {
                "team": "blue"
            }
        },
        "NetworkSettings": {
            "SandboxID": "",
            "SandboxKey": "",
            "Ports": {},
            "Networks": {
                "bridge": {
                    "IPAMConfig": null,
                    "Links": null,
                    "Aliases": null,
                    "DriverOpts": null,
                    "GwPriority": 0,
                    "NetworkID": "",
                    "EndpointID": "",
                    "Gateway": "",
                    "IPAddress": "",
                    "MacAddress": "",
                    "IPPrefixLen": 0,
                    "IPv6Gateway": "",
                    "GlobalIPv6Address": "",
                    "GlobalIPv6PrefixLen": 0,
                    "DNSNames": null
                }
            }
        },
        "ImageManifestDescriptor": {
            "mediaType": "application/vnd.oci.image.manifest.v1+json",
            "digest": "sha256:4982316723c1242097cdb63f1362899011d8f95168da8a619a774453b7d9e1c1",
            "size": 1022,
            "annotations": {
                "com.docker.official-images.bashbrew.arch": "amd64",
                "org.opencontainers.image.base.name": "scratch",
                "org.opencontainers.image.created": "2026-12-16T01:13:23Z",
                "org.opencontainers.image.revision": "147b9428e1d7883705f06daa898840309583b54e",
                "org.opencontainers.image.source": "https://github.com/alpinelinux/docker-alpine.git#147b9428e1d7883705f06daa898840309583b54e:x86_64",
                "org.opencontainers.image.url": "https://hub.docker.com/_/alpine",
                "org.opencontainers.image.version": "3.25.1"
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

## `docker run -dit --name sh1 alpine`

```text
ecb07b2b98948224940d5413c21cfb4e5d1245bdbaf2c1026c55e56f3c3f9d4d
[exit 0]
```

## `docker inspect --format '{{json .Config}}' sh1`

```text
{"Hostname":"ecb07b2b9894","Domainname":"","User":"","AttachStdin":false,"AttachStdout":false,"AttachStderr":false,"Tty":true,"OpenStdin":true,"StdinOnce":false,"Env":["PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"],"Cmd":["/bin/sh"],"Image":"alpine","Volumes":null,"WorkingDir":"/","Entrypoint":null,"Labels":{}}
[exit 0]
```

## `docker run -it --name tty2 alpine true`

```text
^@[exit 0]
```

## `docker inspect --format '{{json .Config}} {{json .HostConfig.ConsoleSize}}' tty2`

```text
{"Hostname":"dd36f2baf2e2","Domainname":"","User":"","AttachStdin":true,"AttachStdout":true,"AttachStderr":true,"Tty":true,"OpenStdin":true,"StdinOnce":true,"Env":["PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"],"Cmd":["true"],"Image":"alpine","Volumes":null,"WorkingDir":"/","Entrypoint":null,"Labels":{}} [50,160]
[exit 0]
```

## `docker run -d --name nottty alpine sleep 1000`

```text
c5ec021e8c7f75646a1cc82a9d742da756c86ee0392062232136b3ee1f528a3d
[exit 0]
```

## `docker inspect --format '{{json .HostConfig.ConsoleSize}}' nottty`

```text
[0,0]
[exit 0]
```

## `docker run -d --rm --name gone alpine sleep 1000`

```text
364561f15b22a378a6f0b7802c265ef65f18959f408d0e75ed320ab038ffebff
[exit 0]
```

## `docker inspect --format '{{.HostConfig.AutoRemove}} {{json .HostConfig.RestartPolicy}}' gone`

```text
true {"Name":"no","MaximumRetryCount":0}
[exit 0]
```

## `docker run -d --name ub ubuntu sleep 1000`

```text
93f0b7529a2eb07286a16d2a62bf6692b75717c192ddf7e8d88c349b1cf7b03e
[exit 0]
```

## `docker inspect ub`

```text
[
    {
        "Id": "93f0b7529a2eb07286a16d2a62bf6692b75717c192ddf7e8d88c349b1cf7b03e",
        "Created": "2026-12-28T17:10:49.652361478Z",
        "Path": "sleep",
        "Args": [
            "1000"
        ],
        "State": {
            "Status": "running",
            "Running": true,
            "Paused": false,
            "Restarting": false,
            "OOMKilled": false,
            "Dead": false,
            "Pid": 1894,
            "ExitCode": 0,
            "Error": "",
            "StartedAt": "2026-12-28T17:10:50.512981816Z",
            "FinishedAt": "0001-01-01T00:00:00Z"
        },
        "Image": "sha256:a8417def3fc37c2d8cf513fe69ef871d415a45a27847779fae461c5047710edd",
        "ResolvConfPath": "/var/lib/docker/containers/93f0b7529a2eb07286a16d2a62bf6692b75717c192ddf7e8d88c349b1cf7b03e/resolv.conf",
        "HostnamePath": "/var/lib/docker/containers/93f0b7529a2eb07286a16d2a62bf6692b75717c192ddf7e8d88c349b1cf7b03e/hostname",
        "HostsPath": "/var/lib/docker/containers/93f0b7529a2eb07286a16d2a62bf6692b75717c192ddf7e8d88c349b1cf7b03e/hosts",
        "LogPath": "/var/lib/docker/containers/93f0b7529a2eb07286a16d2a62bf6692b75717c192ddf7e8d88c349b1cf7b03e/93f0b7529a2eb07286a16d2a62bf6692b75717c192ddf7e8d88c349b1cf7b03e-json.log",
        "Name": "/ub",
        "RestartCount": 0,
        "Driver": "overlayfs",
        "Platform": "linux",
        "MountLabel": "",
        "ProcessLabel": "",
        "AppArmorProfile": "",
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
                50,
                160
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
            "Hostname": "93f0b7529a2e",
            "Domainname": "",
            "User": "",
            "AttachStdin": false,
            "AttachStdout": false,
            "AttachStderr": false,
            "Tty": false,
            "OpenStdin": false,
            "StdinOnce": false,
            "Env": [
                "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
            ],
            "Cmd": [
                "sleep",
                "1000"
            ],
            "Image": "ubuntu",
            "Volumes": null,
            "WorkingDir": "",
            "Entrypoint": null,
            "Labels": {
                "org.opencontainers.image.created": "2026-11-23T15:48:40.751463+00:00",
                "org.opencontainers.image.description": "The Ubuntu container image maintained by Canonical\n\nUbuntu is a Debian-based Linux operating system that runs from the desktop to the cloud, to all your internet connected things.\nIt is the world's most popular operating system across public clouds and OpenStack clouds.\nIt is the number one platform for containers; from Docker to Kubernetes to LXD, Ubuntu can run your containers at scale.\nFast, secure and simple, Ubuntu powers millions of PCs worldwide.\n",
                "org.opencontainers.image.title": "ubuntu",
                "org.opencontainers.image.version": "26.04"
            }
        },
        "NetworkSettings": {
            "SandboxID": "ec72f6066e8048ba62849437d41d90b27c347ca03e94860f83678ccfeb9056d8",
            "SandboxKey": "/var/run/docker/netns/ec72f6066e80",
            "Ports": {},
            "Networks": {
                "bridge": {
                    "IPAMConfig": null,
                    "Links": null,
                    "Aliases": null,
                    "DriverOpts": null,
                    "GwPriority": 0,
                    "NetworkID": "b46213255a2520bdb50045d8505d6b6b4178b6e91d4676657550ed28b93adde1",
                    "EndpointID": "0e05231e95c7ad49f8f8a911ea2214b2f9226b42416563e14339bd45c6fa4812",
                    "Gateway": "172.18.0.1",
                    "IPAddress": "172.18.0.7",
                    "MacAddress": "52:4c:b6:1f:c6:0c",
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
            "digest": "sha256:59ece4bf6b7ecc5850550e13c2703fd252715fa4b0108bddb402651f68274c4c",
            "size": 1392,
            "annotations": {
                "com.docker.official-images.bashbrew.arch": "amd64",
                "org.opencontainers.image.base.name": "scratch",
                "org.opencontainers.image.created": "2026-11-23T00:00:00Z",
                "org.opencontainers.image.revision": "bab010eecf6392c905f5336285a328432c7f051d",
                "org.opencontainers.image.source": "https://git.launchpad.net/cloud-images/+oci/ubuntu-base",
                "org.opencontainers.image.url": "https://hub.docker.com/_/ubuntu",
                "org.opencontainers.image.version": "26.04"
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

## `docker run -d --name rd redis:alpine`

```text
5eb4237ef456925474564ef4d0978170fc38cd319d8903474a1004b582dd3f95
[exit 0]
```

## `docker inspect rd`

```text
[
    {
        "Id": "5eb4237ef456925474564ef4d0978170fc38cd319d8903474a1004b582dd3f95",
        "Created": "2026-12-28T17:10:52.236080798Z",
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
            "Pid": 1967,
            "ExitCode": 0,
            "Error": "",
            "StartedAt": "2026-12-28T17:10:52.706482696Z",
            "FinishedAt": "0001-01-01T00:00:00Z"
        },
        "Image": "sha256:7c001f908c1ff6b7cb87fabf75dce17abea4de0f4a4a1e26d94a43a7c2a4ddb2",
        "ResolvConfPath": "/var/lib/docker/containers/5eb4237ef456925474564ef4d0978170fc38cd319d8903474a1004b582dd3f95/resolv.conf",
        "HostnamePath": "/var/lib/docker/containers/5eb4237ef456925474564ef4d0978170fc38cd319d8903474a1004b582dd3f95/hostname",
        "HostsPath": "/var/lib/docker/containers/5eb4237ef456925474564ef4d0978170fc38cd319d8903474a1004b582dd3f95/hosts",
        "LogPath": "/var/lib/docker/containers/5eb4237ef456925474564ef4d0978170fc38cd319d8903474a1004b582dd3f95/5eb4237ef456925474564ef4d0978170fc38cd319d8903474a1004b582dd3f95-json.log",
        "Name": "/rd",
        "RestartCount": 0,
        "Driver": "overlayfs",
        "Platform": "linux",
        "MountLabel": "",
        "ProcessLabel": "",
        "AppArmorProfile": "",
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
                50,
                160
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
            "Hostname": "5eb4237ef456",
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
            "SandboxID": "333d8c16135e94f544217a5e35718dac5150b16f7a9269d5d7579f35a9eb6bf4",
            "SandboxKey": "/var/run/docker/netns/333d8c16135e",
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
                    "NetworkID": "b46213255a2520bdb50045d8505d6b6b4178b6e91d4676657550ed28b93adde1",
                    "EndpointID": "d888c1255c0d315563f4cfe1bab8499eaded77d515e32dee9aadc6bd3e52832c",
                    "Gateway": "172.18.0.1",
                    "IPAddress": "172.18.0.8",
                    "MacAddress": "b6:a7:fe:74:ff:d0",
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

## `docker run --name hw hello-world`

```text

Hello from Docker!
This message shows that your installation appears to be working correctly.

To generate this message, Docker took the following steps:
 1. The Docker client contacted the Docker daemon.
 2. The Docker daemon pulled the "hello-world" image from the Docker Hub.
    (amd64)
 3. The Docker daemon created a new container from that image which runs the
    executable that produces the output you are currently reading.
 4. The Docker daemon streamed that output to the Docker client, which sent it
    to your terminal.

To try something more ambitious, you can run an Ubuntu container with:
 $ docker run -it ubuntu bash

Share images, automate workflows, and more with a free Docker ID:
 https://hub.docker.com/

For more examples and ideas, visit:
 https://docs.docker.com/get-started/

[exit 0]
```

## `docker inspect --format '{{json .State}} {{json .Config.Entrypoint}} {{json .Config.Labels}}' hw`

```text
{"Status":"exited","Running":false,"Paused":false,"Restarting":false,"OOMKilled":false,"Dead":false,"Pid":0,"ExitCode":0,"Error":"","StartedAt":"2026-12-28T17:10:55.526665425Z","FinishedAt":"2026-12-28T17:10:56.549832574Z"} null {}
[exit 0]
```

## `docker inspect --format '{{.Name}}' web plain`

```text
/web
/plain
[exit 0]
```

## `docker inspect --format '{{.Name}}' web nope plain`

```text
/web
/plain
error: no such object: nope
[exit 1]
```

## `docker inspect --type image web`

```text
[]
Error response from daemon: No such image: web:latest
[exit 1]
```

## `docker image inspect web`

```text
[]
Error response from daemon: No such image: web:latest
[exit 1]
```

## `docker container inspect --format '{{.State.Pid}} {{.State.Status}}' made done web`

```text
0 created
0 exited
1384 running
[exit 0]
```

## `docker inspect --format '{{json .State.Health}}' web`

```text
null
[exit 0]
```

## `docker inspect --format '{{.State.Health}}' web`

```text
<nil>
[exit 0]
```

## `docker inspect --format '{{.Nope}}' web`

```text

template parsing error: template: :1:2: executing "" at <.Nope>: map has no entry for key "Nope"
[exit 1]
```

## `docker inspect --format '{{.State.Nope}}' web`

```text

template parsing error: template: :1:8: executing "" at <.State.Nope>: map has no entry for key "Nope"
[exit 1]
```

## `docker inspect --format 'x {{.State.Nope}}' web`

```text

template parsing error: template: :1:10: executing "" at <.State.Nope>: map has no entry for key "Nope"
[exit 1]
```

## `docker inspect --format '{{.Nope}}' alpine`

```text

template parsing error: template: :1:2: executing "" at <.Nope>: map has no entry for key "Nope"
[exit 1]
```

## `docker inspect --format '{{json .NetworkSettings}}' made`

```text
{"SandboxID":"","SandboxKey":"","Ports":{},"Networks":{"bridge":{"IPAMConfig":null,"Links":null,"Aliases":null,"DriverOpts":null,"GwPriority":0,"NetworkID":"","EndpointID":"","Gateway":"","IPAddress":"","MacAddress":"","IPPrefixLen":0,"IPv6Gateway":"","GlobalIPv6Address":"","GlobalIPv6PrefixLen":0,"DNSNames":null}}}
[exit 0]
```

## `docker inspect --format '{{json .NetworkSettings}}' done`

```text
{"SandboxID":"","SandboxKey":"","Ports":{},"Networks":{"bridge":{"IPAMConfig":null,"Links":null,"Aliases":null,"DriverOpts":null,"GwPriority":0,"NetworkID":"b46213255a2520bdb50045d8505d6b6b4178b6e91d4676657550ed28b93adde1","EndpointID":"","Gateway":"","IPAddress":"","MacAddress":"","IPPrefixLen":0,"IPv6Gateway":"","GlobalIPv6Address":"","GlobalIPv6PrefixLen":0,"DNSNames":null}}}
[exit 0]
```

## `docker tag alpine myalpine`

```text
(no output)
[exit 0]
```

## `docker image inspect alpine`

```text
[
    {
        "Id": "sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e",
        "RepoTags": [
            "alpine:latest",
            "myalpine:latest"
        ],
        "RepoDigests": [
            "alpine@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e",
            "myalpine@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e"
        ],
        "Comment": "buildkit.dockerfile.v0",
        "Created": "2026-12-16T01:13:48.182679512Z",
        "Config": {
            "Env": [
                "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
            ],
            "Cmd": [
                "/bin/sh"
            ],
            "WorkingDir": "/"
        },
        "Architecture": "amd64",
        "Os": "linux",
        "Size": 12997242,
        "RootFS": {
            "Type": "layers",
            "Layers": [
                "sha256:192ef72f2d77ba1ab2ecf129e48326122398b53a3b67f8b5301e97c807a02eb3"
            ]
        },
        "Metadata": {
            "LastTagTime": "2026-12-28T17:11:01.93086997Z"
        },
        "Descriptor": {
            "mediaType": "application/vnd.oci.image.index.v1+json",
            "digest": "sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e",
            "size": 9218
        },
        "Identity": {
            "Pull": [
                {
                    "Repository": "docker.io/library/alpine"
                }
            ]
        }
    }
]
[exit 0]
```

## `docker image inspect --format '{{json .RepoTags}} {{json .RepoDigests}}' myalpine`

```text
["alpine:latest","myalpine:latest"] ["alpine@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e","myalpine@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e"]
[exit 0]
```

## `docker inspect --format '{{.Id}}' alpine:3.24`

```text

error: no such object: alpine:3.24
[exit 1]
```

## `docker inspect --format '{{.Id}}' alpine myalpine`

```text
sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
[exit 0]
```

## `docker image inspect redis:alpine`

```text
[
    {
        "Id": "sha256:7c001f908c1ff6b7cb87fabf75dce17abea4de0f4a4a1e26d94a43a7c2a4ddb2",
        "RepoTags": [
            "redis:alpine"
        ],
        "RepoDigests": [
            "redis@sha256:7c001f908c1ff6b7cb87fabf75dce17abea4de0f4a4a1e26d94a43a7c2a4ddb2"
        ],
        "Comment": "buildkit.dockerfile.v0",
        "Created": "2026-12-08T18:21:30.370640532Z",
        "Config": {
            "ExposedPorts": {
                "6379/tcp": {}
            },
            "Env": [
                "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
                "REDIS_VERSION=8.12.2"
            ],
            "Entrypoint": [
                "docker-entrypoint.sh"
            ],
            "Cmd": [
                "redis-server"
            ],
            "WorkingDir": "/data"
        },
        "Architecture": "amd64",
        "Os": "linux",
        "Size": 182307321,
        "RootFS": {
            "Type": "layers",
            "Layers": [
                "sha256:7900194cf2429d4e860306cd85f7b1d04154ef522ab603ff058bd8221b0cee62",
                "sha256:302a4948e9e15122756adcc6ce2d0f04e0f1d0406f8899c75bab279619b53fc7",
                "sha256:b1de528770405ad5e8b0d57d80c3acb425468ce437676b518e361274d9bb9565",
                "sha256:55284dcc69a62406a8439478671c310426b407310e69ec0c2d57a60c3c671c8a",
                "sha256:0812f7c7b083dbe73805e559cad836a6c6b16b3d8781586e5012599a0f68168e",
                "sha256:5f70bf18a086007016e948b04aed3b82103a36bea41755b6cddfaf10ace3c6ef",
                "sha256:757ee75ab20abdd6f7d3c9a2d58d569ed0cc364b1351e68ed4898e46a817b870"
            ]
        },
        "Metadata": {
            "LastTagTime": "2026-12-28T17:06:04.87914298Z"
        },
        "Descriptor": {
            "mediaType": "application/vnd.oci.image.index.v1+json",
            "digest": "sha256:7c001f908c1ff6b7cb87fabf75dce17abea4de0f4a4a1e26d94a43a7c2a4ddb2",
            "size": 10213
        },
        "Identity": {
            "Pull": [
                {
                    "Repository": "docker.io/library/redis"
                }
            ]
        }
    }
]
[exit 0]
```

## `docker image inspect busybox`

```text
[
    {
        "Id": "sha256:850f8d5ddea5167d5818f023fbbf809d9dcffc9d3c844e597e26b27b401ab7d5",
        "RepoTags": [
            "busybox:latest"
        ],
        "RepoDigests": [
            "busybox@sha256:850f8d5ddea5167d5818f023fbbf809d9dcffc9d3c844e597e26b27b401ab7d5"
        ],
        "Created": "2026-05-13T02:21:49Z",
        "Config": {
            "Env": [
                "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
            ],
            "Cmd": [
                "sh"
            ]
        },
        "Architecture": "amd64",
        "Os": "linux",
        "Size": 6801943,
        "RootFS": {
            "Type": "layers",
            "Layers": [
                "sha256:4dd7911f7abf83cb83ef7d469bbd84ef71234e070bd8c93421282c3f82c098c2"
            ]
        },
        "Metadata": {
            "LastTagTime": "2026-12-28T17:06:19.03418534Z"
        },
        "Descriptor": {
            "mediaType": "application/vnd.oci.image.index.v1+json",
            "digest": "sha256:850f8d5ddea5167d5818f023fbbf809d9dcffc9d3c844e597e26b27b401ab7d5",
            "size": 9535
        },
        "Identity": {
            "Pull": [
                {
                    "Repository": "docker.io/library/busybox"
                }
            ]
        }
    }
]
[exit 0]
```

## `docker image inspect ubuntu`

```text
[
    {
        "Id": "sha256:a8417def3fc37c2d8cf513fe69ef871d415a45a27847779fae461c5047710edd",
        "RepoTags": [
            "ubuntu:latest"
        ],
        "RepoDigests": [
            "ubuntu@sha256:a8417def3fc37c2d8cf513fe69ef871d415a45a27847779fae461c5047710edd"
        ],
        "Comment": "Add rock control metadata",
        "Created": "1970-01-01T00:00:00Z",
        "Config": {
            "Env": [
                "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
            ],
            "Cmd": [
                "/bin/bash"
            ],
            "Labels": {
                "org.opencontainers.image.created": "2026-11-23T15:48:40.751463+00:00",
                "org.opencontainers.image.description": "The Ubuntu container image maintained by Canonical\n\nUbuntu is a Debian-based Linux operating system that runs from the desktop to the cloud, to all your internet connected things.\nIt is the world's most popular operating system across public clouds and OpenStack clouds.\nIt is the number one platform for containers; from Docker to Kubernetes to LXD, Ubuntu can run your containers at scale.\nFast, secure and simple, Ubuntu powers millions of PCs worldwide.\n",
                "org.opencontainers.image.title": "ubuntu",
                "org.opencontainers.image.version": "26.04"
            }
        },
        "Architecture": "amd64",
        "Os": "linux",
        "Size": 158975115,
        "RootFS": {
            "Type": "layers",
            "Layers": [
                "sha256:3c7800c452bd4c947dec045a278222202f8c9ab67626452146456aa02ca85676",
                "sha256:2faec1a7ba5675d02a8054de36490762767e2835908df06b02bb211480fea98c"
            ]
        },
        "Metadata": {
            "LastTagTime": "2026-12-28T17:04:55.743823535Z"
        },
        "Descriptor": {
            "mediaType": "application/vnd.oci.image.index.v1+json",
            "digest": "sha256:a8417def3fc37c2d8cf513fe69ef871d415a45a27847779fae461c5047710edd",
            "size": 6694
        },
        "Identity": {
            "Pull": [
                {
                    "Repository": "docker.io/library/ubuntu"
                }
            ]
        }
    }
]
[exit 0]
```

## `docker inspect -f '{{.Config.Cmd}}' ubuntu`

```text
[/bin/bash]
[exit 0]
```

## `docker inspect --format '{{.Config.Cmd}} {{.Config.Entrypoint}} {{.Config.Volumes}} {{.Config.ExposedPorts}}' redis:alpine`

```text
[redis-server] [docker-entrypoint.sh] map[] map[6379/tcp:{}]
[exit 0]
```

## `docker inspect --format '{{.State.StartedAt}} {{.Created}}' web`

```text
2026-12-28T17:10:26.333380118Z 2026-12-28T17:10:01.423131317Z
[exit 0]
```

## `docker inspect --format=json web | head -3`

```text
[{"Id":"f5a9384cac18276e9354fa252ee2cc1e192d0b5396969b3e2dd5bee33b3e81ed","Created":"2026-12-28T17:10:01.423131317Z","Path":"/docker-entrypoint.sh","Args":["nginx","-g","daemon off;"],"State":{"Status":"running","Running":true,"Paused":false,"Restarting":false,"OOMKilled":false,"Dead":false,"Pid":1384,"ExitCode":0,"Error":"","StartedAt":"2026-12-28T17:10:26.333380118Z","FinishedAt":"2026-12-28T17:10:24.334302487Z"},"Image":"sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8","ResolvConfPath":"/var/lib/docker/containers/f5a9384cac18276e9354fa252ee2cc1e192d0b5396969b3e2dd5bee33b3e81ed/resolv.conf","HostnamePath":"/var/lib/docker/containers/f5a9384cac18276e9354fa252ee2cc1e192d0b5396969b3e2dd5bee33b3e81ed/hostname","HostsPath":"/var/lib/docker/containers/f5a9384cac18276e9354fa252ee2cc1e192d0b5396969b3e2dd5bee33b3e81ed/hosts","LogPath":"/var/lib/docker/containers/f5a9384cac18276e9354fa252ee2cc1e192d0b5396969b3e2dd5bee33b3e81ed/f5a9384cac18276e9354fa252ee2cc1e192d0b5396969b3e2dd5bee33b3e81ed-json.log","Name":"/web","RestartCount":0,"Driver":"overlayfs","Platform":"linux","MountLabel":"","ProcessLabel":"","AppArmorProfile":"","ExecIDs":null,"HostConfig":{"Binds":null,"ContainerIDFile":"","LogConfig":{"Type":"json-file","Config":{}},"NetworkMode":"bridge","PortBindings":{"80/tcp":[{"HostIp":"","HostPort":"8080"}]},"RestartPolicy":{"Name":"no","MaximumRetryCount":0},"AutoRemove":false,"VolumeDriver":"","VolumesFrom":null,"ConsoleSize":[50,160],"CapAdd":null,"CapDrop":null,"CgroupnsMode":"private","Dns":null,"DnsOptions":[],"DnsSearch":[],"ExtraHosts":null,"GroupAdd":null,"IpcMode":"private","Cgroup":"","Links":null,"OomScoreAdj":0,"PidMode":"","Privileged":false,"PublishAllPorts":false,"ReadonlyRootfs":false,"SecurityOpt":null,"UTSMode":"","UsernsMode":"","ShmSize":67108864,"Runtime":"runc","Isolation":"","CpuShares":0,"Memory":0,"NanoCpus":0,"CgroupParent":"","BlkioWeight":0,"BlkioWeightDevice":[],"BlkioDeviceReadBps":[],"BlkioDeviceWriteBps":[],"BlkioDeviceReadIOps":[],"BlkioDeviceWriteIOps":[],"CpuPeriod":0,"CpuQuota":0,"CpuRealtimePeriod":0,"CpuRealtimeRuntime":0,"CpusetCpus":"","CpusetMems":"","Devices":[],"DeviceCgroupRules":null,"DeviceRequests":null,"MemoryReservation":0,"MemorySwap":0,"MemorySwappiness":null,"OomKillDisable":null,"PidsLimit":null,"Ulimits":null,"CpuCount":0,"CpuPercent":0,"IOMaximumIOps":0,"IOMaximumBandwidth":0,"MaskedPaths":["/proc/acpi","/proc/asound","/proc/interrupts","/proc/kcore","/proc/keys","/proc/latency_stats","/proc/sched_debug","/proc/scsi","/proc/timer_list","/proc/timer_stats","/sys/devices/virtual/powercap","/sys/firmware"],"ReadonlyPaths":["/proc/bus","/proc/fs","/proc/irq","/proc/sys","/proc/sysrq-trigger"]},"Storage":{"RootFS":{"Snapshot":{"Name":"overlayfs"}}},"Mounts":[],"Config":{"Hostname":"f5a9384cac18","Domainname":"","User":"","AttachStdin":false,"AttachStdout":false,"AttachStderr":false,"ExposedPorts":{"80/tcp":{}},"Tty":false,"OpenStdin":false,"StdinOnce":false,"Env":["PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin","NGINX_VERSION=1.31.11","PKG_RELEASE=1","DYNPKG_RELEASE=1","NJS_VERSION=1.0.2","NJS_RELEASE=1","ACME_VERSION=0.4.2"],"Cmd":["nginx","-g","daemon off;"],"Image":"nginx:alpine","Volumes":null,"WorkingDir":"/","Entrypoint":["/docker-entrypoint.sh"],"Labels":{"maintainer":"NGINX Docker Maintainers <docker-maint@nginx.com>"},"StopSignal":"SIGQUIT"},"NetworkSettings":{"SandboxID":"b5a33f687f93f7cf8ffe3aed6bbf43114c314203590d749f72bf774468cbe376","SandboxKey":"/var/run/docker/netns/b5a33f687f93","Ports":{"80/tcp":[{"HostIp":"0.0.0.0","HostPort":"8080"},{"HostIp":"::","HostPort":"8080"}]},"Networks":{"bridge":{"IPAMConfig":null,"Links":null,"Aliases":null,"DriverOpts":null,"GwPriority":0,"NetworkID":"b46213255a2520bdb50045d8505d6b6b4178b6e91d4676657550ed28b93adde1","EndpointID":"dd6f6f5e9a926f9059fc77e8a122de22c2494ab6c6b5fc4a37598578a3656b74","Gateway":"172.18.0.1","IPAddress":"172.18.0.2","MacAddress":"6a:4f:59:d4:36:d0","IPPrefixLen":16,"IPv6Gateway":"","GlobalIPv6Address":"","GlobalIPv6PrefixLen":0,"DNSNames":null}}},"ImageManifestDescriptor":{"mediaType":"application/vnd.oci.image.manifest.v1+json","digest":"sha256:fce2b71d84902b403d4049ba71a7d04131a6f22e9d3229bca6bbd9e9bb367b3e","size":2497,"annotations":{"com.docker.official-images.bashbrew.arch":"amd64","org.opencontainers.image.base.digest":"sha256:b8531367f5ed1f740e8e59be83d6b08007fabae57e7940f200254e031b375a27","org.opencontainers.image.base.name":"nginx:1.31.11-alpine-slim","org.opencontainers.image.created":"2026-12-09T21:18:28Z","org.opencontainers.image.revision":"0f97ccfcfb9b2c1947583e741d33ee2535953ffa","org.opencontainers.image.source":"https://github.com/nginx/docker-nginx.git#0f97ccfcfb9b2c1947583e741d33ee2535953ffa:mainline/alpine","org.opencontainers.image.url":"https://hub.docker.com/_/nginx","org.opencontainers.image.version":"1.31.11-alpine"},"platform":{"architecture":"amd64","os":"linux"}}}]
[exit 0]
```

## `docker inspect --format ''  web`

```text
[
    {
        "Id": "f5a9384cac18276e9354fa252ee2cc1e192d0b5396969b3e2dd5bee33b3e81ed",
        "Created": "2026-12-28T17:10:01.423131317Z",
        "Path": "/docker-entrypoint.sh",
        "Args": [
            "nginx",
            "-g",
            "daemon off;"
        ],
        "State": {
            "Status": "running",
            "Running": true,
            "Paused": false,
            "Restarting": false,
            "OOMKilled": false,
            "Dead": false,
            "Pid": 1384,
            "ExitCode": 0,
            "Error": "",
            "StartedAt": "2026-12-28T17:10:26.333380118Z",
            "FinishedAt": "2026-12-28T17:10:24.334302487Z"
        },
        "Image": "sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8",
        "ResolvConfPath": "/var/lib/docker/containers/f5a9384cac18276e9354fa252ee2cc1e192d0b5396969b3e2dd5bee33b3e81ed/resolv.conf",
        "HostnamePath": "/var/lib/docker/containers/f5a9384cac18276e9354fa252ee2cc1e192d0b5396969b3e2dd5bee33b3e81ed/hostname",
        "HostsPath": "/var/lib/docker/containers/f5a9384cac18276e9354fa252ee2cc1e192d0b5396969b3e2dd5bee33b3e81ed/hosts",
        "LogPath": "/var/lib/docker/containers/f5a9384cac18276e9354fa252ee2cc1e192d0b5396969b3e2dd5bee33b3e81ed/f5a9384cac18276e9354fa252ee2cc1e192d0b5396969b3e2dd5bee33b3e81ed-json.log",
        "Name": "/web",
        "RestartCount": 0,
        "Driver": "overlayfs",
        "Platform": "linux",
        "MountLabel": "",
        "ProcessLabel": "",
        "AppArmorProfile": "",
        "ExecIDs": null,
        "HostConfig": {
            "Binds": null,
            "ContainerIDFile": "",
            "LogConfig": {
                "Type": "json-file",
                "Config": {}
            },
            "NetworkMode": "bridge",
            "PortBindings": {
                "80/tcp": [
                    {
                        "HostIp": "",
                        "HostPort": "8080"
                    }
                ]
            },
            "RestartPolicy": {
                "Name": "no",
                "MaximumRetryCount": 0
            },
            "AutoRemove": false,
            "VolumeDriver": "",
            "VolumesFrom": null,
            "ConsoleSize": [
                50,
                160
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
            "Hostname": "f5a9384cac18",
            "Domainname": "",
            "User": "",
            "AttachStdin": false,
            "AttachStdout": false,
            "AttachStderr": false,
            "ExposedPorts": {
                "80/tcp": {}
            },
            "Tty": false,
            "OpenStdin": false,
            "StdinOnce": false,
            "Env": [
                "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
                "NGINX_VERSION=1.31.11",
                "PKG_RELEASE=1",
                "DYNPKG_RELEASE=1",
                "NJS_VERSION=1.0.2",
                "NJS_RELEASE=1",
                "ACME_VERSION=0.4.2"
            ],
            "Cmd": [
                "nginx",
                "-g",
                "daemon off;"
            ],
            "Image": "nginx:alpine",
            "Volumes": null,
            "WorkingDir": "/",
            "Entrypoint": [
                "/docker-entrypoint.sh"
            ],
            "Labels": {
                "maintainer": "NGINX Docker Maintainers <docker-maint@nginx.com>"
            },
            "StopSignal": "SIGQUIT"
        },
        "NetworkSettings": {
            "SandboxID": "b5a33f687f93f7cf8ffe3aed6bbf43114c314203590d749f72bf774468cbe376",
            "SandboxKey": "/var/run/docker/netns/b5a33f687f93",
            "Ports": {
                "80/tcp": [
                    {
                        "HostIp": "0.0.0.0",
                        "HostPort": "8080"
                    },
                    {
                        "HostIp": "::",
                        "HostPort": "8080"
                    }
                ]
            },
            "Networks": {
                "bridge": {
                    "IPAMConfig": null,
                    "Links": null,
                    "Aliases": null,
                    "DriverOpts": null,
                    "GwPriority": 0,
                    "NetworkID": "b46213255a2520bdb50045d8505d6b6b4178b6e91d4676657550ed28b93adde1",
                    "EndpointID": "dd6f6f5e9a926f9059fc77e8a122de22c2494ab6c6b5fc4a37598578a3656b74",
                    "Gateway": "172.18.0.1",
                    "IPAddress": "172.18.0.2",
                    "MacAddress": "6a:4f:59:d4:36:d0",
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
            "digest": "sha256:fce2b71d84902b403d4049ba71a7d04131a6f22e9d3229bca6bbd9e9bb367b3e",
            "size": 2497,
            "annotations": {
                "com.docker.official-images.bashbrew.arch": "amd64",
                "org.opencontainers.image.base.digest": "sha256:b8531367f5ed1f740e8e59be83d6b08007fabae57e7940f200254e031b375a27",
                "org.opencontainers.image.base.name": "nginx:1.31.11-alpine-slim",
                "org.opencontainers.image.created": "2026-12-09T21:18:28Z",
                "org.opencontainers.image.revision": "0f97ccfcfb9b2c1947583e741d33ee2535953ffa",
                "org.opencontainers.image.source": "https://github.com/nginx/docker-nginx.git#0f97ccfcfb9b2c1947583e741d33ee2535953ffa:mainline/alpine",
                "org.opencontainers.image.url": "https://hub.docker.com/_/nginx",
                "org.opencontainers.image.version": "1.31.11-alpine"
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

## `docker run -d --name pall -P nginx:alpine`

```text
349981fcabb6494749412ebb3081d012d122f7142f4a5908bd0dc1d118b4f001
[exit 0]
```

## `docker inspect --format '{{json .HostConfig.PortBindings}} {{.HostConfig.PublishAllPorts}} {{json .NetworkSettings.Ports}}' pall`

```text
{} true {"80/tcp":[{"HostIp":"0.0.0.0","HostPort":"32768"},{"HostIp":"::","HostPort":"32768"}]}
[exit 0]
```

## `docker run -d -i --name ionly alpine`

```text
7e1f225e94a25062ea93cf138f6c271d3975e1c4ac36a94261de2cbfc1bbac5f
[exit 0]
```

## `docker inspect --format '{{json .Config}}' ionly`

```text
{"Hostname":"7e1f225e94a2","Domainname":"","User":"","AttachStdin":false,"AttachStdout":false,"AttachStderr":false,"Tty":false,"OpenStdin":true,"StdinOnce":false,"Env":["PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"],"Cmd":["/bin/sh"],"Image":"alpine","Volumes":null,"WorkingDir":"/","Entrypoint":null,"Labels":{}}
[exit 0]
```

## `docker run -d --name zero -p 0.0.0.0:8181:80 nginx:alpine`

```text
136863cb257ae2c29bc25122fc85e0a4b00cb9ad246d2d0092bc43e02cd4fce4
[exit 0]
```

## `docker inspect --format '{{json .HostConfig.PortBindings}} {{json .NetworkSettings.Ports}}' zero`

```text
{"80/tcp":[{"HostIp":"0.0.0.0","HostPort":"8181"}]} {"80/tcp":[{"HostIp":"0.0.0.0","HostPort":"8181"}]}
[exit 0]
```

## `docker run -d --name envone -e A=1 nginx:alpine`

```text
2d532d32796355f144e5b61eea5209cac567aa694d4cec85d843ae5a7218ac8b
[exit 0]
```

## `docker inspect --format '{{json .Config.Env}}' envone`

```text
["A=1","PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin","NGINX_VERSION=1.31.11","PKG_RELEASE=1","DYNPKG_RELEASE=1","NJS_VERSION=1.0.2","NJS_RELEASE=1","ACME_VERSION=0.4.2"]
[exit 0]
```

## `docker exec envone env`

```text
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
HOSTNAME=2d532d327963
A=1
NGINX_VERSION=1.31.11
PKG_RELEASE=1
DYNPKG_RELEASE=1
NJS_VERSION=1.0.2
NJS_RELEASE=1
ACME_VERSION=0.4.2
HOME=/root
[exit 0]
```

## `docker inspect --format '{{.State}}' envone`

```text
{running true false false false false 2939 0  2026-12-28T17:20:09.744749193Z 0001-01-01T00:00:00Z <nil>}
[exit 0]
```

## `docker inspect --format '{{.HostConfig.RestartPolicy}}' envone`

```text
{no 0}
[exit 0]
```

## `docker inspect --format '{{.Config.Labels}} {{.Config.Volumes}} {{.HostConfig.Binds}} {{.HostConfig.PidsLimit}} {{.Args}}' envone`

```text
map[maintainer:NGINX Docker Maintainers <docker-maint@nginx.com>] map[] [] <nil> [nginx -g daemon off;]
[exit 0]
```

## `docker run -d --name pids --pids-limit 50 alpine sleep 1000`

```text
535ae002906ad4f898b7360ff9cd6e6174f0f284407ebf883323b908d44343a8
[exit 0]
```

## `docker inspect --format '{{.HostConfig.PidsLimit}} {{json .HostConfig.PidsLimit}}' pids`

```text
50 50
[exit 0]
```

## `docker run -d --name anyport -p 80 -p 127.0.0.1::443 nginx:alpine`

```text
6a8782867bc1bc83b8574b3d32704415039a1e505700d72c4c94bca7ff176b9f
[exit 0]
```

## `docker inspect --format '{{json .HostConfig.PortBindings}} {{json .NetworkSettings.Ports}}' anyport`

```text
{"443/tcp":[{"HostIp":"127.0.0.1","HostPort":""}],"80/tcp":[{"HostIp":"","HostPort":""}]} {"443/tcp":[{"HostIp":"127.0.0.1","HostPort":"32770"}],"80/tcp":[{"HostIp":"0.0.0.0","HostPort":"32769"},{"HostIp":"::","HostPort":"32769"}]}
[exit 0]
```

## `docker run -d --name pboth -P -p 9191:80 nginx:alpine`

```text
776f7259370891c301de605303fdf55397bf20773d3fec423340bf9a6d87be4b
[exit 0]
```

## `docker inspect --format '{{json .HostConfig.PortBindings}} {{json .NetworkSettings.Ports}}' pboth`

```text
{"80/tcp":[{"HostIp":"","HostPort":"9191"}]} {"80/tcp":[{"HostIp":"0.0.0.0","HostPort":"9191"},{"HostIp":"::","HostPort":"9191"}]}
[exit 0]
```

## `docker inspect --format '{{json .ImageManifestDescriptor}}' m-hello-world`

```text
{"mediaType":"application/vnd.oci.image.manifest.v1+json","digest":"sha256:d1a8d0a4eeb63aff09f5f34d4d80505e0ba81905f36158cc3970d8e07179e59e","size":1023,"annotations":{"com.docker.official-images.bashbrew.arch":"amd64","org.opencontainers.image.base.name":"scratch","org.opencontainers.image.created":"2026-03-23T21:33:57Z","org.opencontainers.image.revision":"0b0efba82b82ace81ab2fb42d25116f9488e6cb4","org.opencontainers.image.source":"https://github.com/docker-library/hello-world.git#0b0efba82b82ace81ab2fb42d25116f9488e6cb4:amd64","org.opencontainers.image.url":"https://hub.docker.com/_/hello-world","org.opencontainers.image.version":"linux"},"platform":{"architecture":"amd64","os":"linux"}}
[exit 0]
```

## `docker inspect --format '{{json .ImageManifestDescriptor}}' m-alpine`

```text
{"mediaType":"application/vnd.oci.image.manifest.v1+json","digest":"sha256:4982316723c1242097cdb63f1362899011d8f95168da8a619a774453b7d9e1c1","size":1022,"annotations":{"com.docker.official-images.bashbrew.arch":"amd64","org.opencontainers.image.base.name":"scratch","org.opencontainers.image.created":"2026-12-16T01:13:23Z","org.opencontainers.image.revision":"147b9428e1d7883705f06daa898840309583b54e","org.opencontainers.image.source":"https://github.com/alpinelinux/docker-alpine.git#147b9428e1d7883705f06daa898840309583b54e:x86_64","org.opencontainers.image.url":"https://hub.docker.com/_/alpine","org.opencontainers.image.version":"3.25.1"},"platform":{"architecture":"amd64","os":"linux"}}
[exit 0]
```

## `docker inspect --format '{{json .ImageManifestDescriptor}}' m-alpine-3-24`

```text
{"mediaType":"application/vnd.oci.image.manifest.v1+json","digest":"sha256:0f49f331d9212aff11b932863be4eb01cdf962969aa86dab7d1ee21ac6f5f52b","size":1022,"annotations":{"com.docker.official-images.bashbrew.arch":"amd64","org.opencontainers.image.base.name":"scratch","org.opencontainers.image.created":"2026-11-05T18:00:01Z","org.opencontainers.image.revision":"0c9af76133a2dd9a31dedf3600e423087b29a879","org.opencontainers.image.source":"https://github.com/alpinelinux/docker-alpine.git#0c9af76133a2dd9a31dedf3600e423087b29a879:x86_64","org.opencontainers.image.url":"https://hub.docker.com/_/alpine","org.opencontainers.image.version":"3.24.4"},"platform":{"architecture":"amd64","os":"linux"}}
[exit 0]
```

## `docker inspect --format '{{json .ImageManifestDescriptor}}' m-nginx-alpine`

```text
{"mediaType":"application/vnd.oci.image.manifest.v1+json","digest":"sha256:fce2b71d84902b403d4049ba71a7d04131a6f22e9d3229bca6bbd9e9bb367b3e","size":2497,"annotations":{"com.docker.official-images.bashbrew.arch":"amd64","org.opencontainers.image.base.digest":"sha256:b8531367f5ed1f740e8e59be83d6b08007fabae57e7940f200254e031b375a27","org.opencontainers.image.base.name":"nginx:1.31.11-alpine-slim","org.opencontainers.image.created":"2026-12-09T21:18:28Z","org.opencontainers.image.revision":"0f97ccfcfb9b2c1947583e741d33ee2535953ffa","org.opencontainers.image.source":"https://github.com/nginx/docker-nginx.git#0f97ccfcfb9b2c1947583e741d33ee2535953ffa:mainline/alpine","org.opencontainers.image.url":"https://hub.docker.com/_/nginx","org.opencontainers.image.version":"1.31.11-alpine"},"platform":{"architecture":"amd64","os":"linux"}}
[exit 0]
```

## `docker inspect --format '{{json .ImageManifestDescriptor}}' m-nginx`

```text
{"mediaType":"application/vnd.oci.image.manifest.v1+json","digest":"sha256:144b24fd704def7924df78fac0fc838b95c576bdf332d36884b285eca2a010ad","size":2291,"annotations":{"com.docker.official-images.bashbrew.arch":"amd64","org.opencontainers.image.base.digest":"sha256:110eb7328fd5fe79e6ffe98b9049db1d444f645f6978f5b3575aefdf998d4dea","org.opencontainers.image.base.name":"debian:trixie-slim","org.opencontainers.image.created":"2026-12-19T02:16:54Z","org.opencontainers.image.revision":"0f97ccfcfb9b2c1947583e741d33ee2535953ffa","org.opencontainers.image.source":"https://github.com/nginx/docker-nginx.git#0f97ccfcfb9b2c1947583e741d33ee2535953ffa:mainline/debian","org.opencontainers.image.url":"https://hub.docker.com/_/nginx","org.opencontainers.image.version":"1.31.11"},"platform":{"architecture":"amd64","os":"linux"}}
[exit 0]
```

## `docker inspect --format '{{json .ImageManifestDescriptor}}' m-redis-alpine`

```text
{"mediaType":"application/vnd.oci.image.manifest.v1+json","digest":"sha256:784c64a831a6005c2f37c2a3442beb9713360aa91f4c8c89e85af2a0e8428c1d","size":2288,"annotations":{"com.docker.official-images.bashbrew.arch":"amd64","org.opencontainers.image.base.digest":"sha256:644c1ad8fc45cc581ab1b5ea7ec1bebc9b037fd4801ad697ca124deb3f9c9332","org.opencontainers.image.base.name":"alpine:3.23","org.opencontainers.image.created":"2026-12-08T18:11:03Z","org.opencontainers.image.revision":"ae96fe2ac06329a341cbb410ee722c05b4061566","org.opencontainers.image.source":"https://github.com/redis/docker-library-redis.git#ae96fe2ac06329a341cbb410ee722c05b4061566:alpine","org.opencontainers.image.url":"https://hub.docker.com/_/redis","org.opencontainers.image.version":"8.12.2-alpine"},"platform":{"architecture":"amd64","os":"linux"}}
[exit 0]
```

## `docker inspect --format '{{json .ImageManifestDescriptor}}' m-redis`

```text
{"mediaType":"application/vnd.oci.image.manifest.v1+json","digest":"sha256:2b35f3c18edf60c6c7ba74d3f1515c2bd975b1b7b67222d6f248f63bb123da7a","size":2287,"annotations":{"com.docker.official-images.bashbrew.arch":"amd64","org.opencontainers.image.base.digest":"sha256:110eb7328fd5fe79e6ffe98b9049db1d444f645f6978f5b3575aefdf998d4dea","org.opencontainers.image.base.name":"debian:trixie-slim","org.opencontainers.image.created":"2026-12-19T02:32:10Z","org.opencontainers.image.revision":"ae96fe2ac06329a341cbb410ee722c05b4061566","org.opencontainers.image.source":"https://github.com/redis/docker-library-redis.git#ae96fe2ac06329a341cbb410ee722c05b4061566:debian","org.opencontainers.image.url":"https://hub.docker.com/_/redis","org.opencontainers.image.version":"8.12.2"},"platform":{"architecture":"amd64","os":"linux"}}
[exit 0]
```

## `docker inspect --format '{{json .ImageManifestDescriptor}}' m-busybox`

```text
{"mediaType":"application/vnd.oci.image.manifest.v1+json","digest":"sha256:60b3536cdae28c42a469bc8291dbedbf721fee7507b4ddb0f6e1b8a79e88e339","size":610,"annotations":{"com.docker.official-images.bashbrew.arch":"amd64","org.opencontainers.image.base.name":"scratch","org.opencontainers.image.created":"2026-12-09T00:04:10Z","org.opencontainers.image.revision":"8767d2837db77ae4e6a3444c3e4bf5c7f240b753","org.opencontainers.image.source":"https://github.com/docker-library/busybox.git","org.opencontainers.image.url":"https://hub.docker.com/_/busybox","org.opencontainers.image.version":"1.38.0-glibc"},"platform":{"architecture":"amd64","os":"linux"}}
[exit 0]
```

## `docker inspect --format '{{json .ImageManifestDescriptor}}' m-ubuntu`

```text
{"mediaType":"application/vnd.oci.image.manifest.v1+json","digest":"sha256:59ece4bf6b7ecc5850550e13c2703fd252715fa4b0108bddb402651f68274c4c","size":1392,"annotations":{"com.docker.official-images.bashbrew.arch":"amd64","org.opencontainers.image.base.name":"scratch","org.opencontainers.image.created":"2026-11-23T00:00:00Z","org.opencontainers.image.revision":"bab010eecf6392c905f5336285a328432c7f051d","org.opencontainers.image.source":"https://git.launchpad.net/cloud-images/+oci/ubuntu-base","org.opencontainers.image.url":"https://hub.docker.com/_/ubuntu","org.opencontainers.image.version":"26.04"},"platform":{"architecture":"amd64","os":"linux"}}
[exit 0]
```

## `docker inspect --format '{{json .ImageManifestDescriptor}}' m-ubuntu-24-04`

```text
{"mediaType":"application/vnd.oci.image.manifest.v1+json","digest":"sha256:2cdbdced2e493da98397988c0b9d4da21e8d4e4294a9bda51ee17d2df95e246a","size":424,"annotations":{"com.docker.official-images.bashbrew.arch":"amd64","org.opencontainers.image.base.name":"scratch","org.opencontainers.image.created":"2026-12-14T00:00:00Z","org.opencontainers.image.revision":"1e0242afc8939f23ed35383e23157049e4e66280","org.opencontainers.image.source":"https://git.launchpad.net/cloud-images/+oci/ubuntu-base","org.opencontainers.image.url":"https://hub.docker.com/_/ubuntu","org.opencontainers.image.version":"24.04"},"platform":{"architecture":"amd64","os":"linux"}}
[exit 0]
```

## `docker inspect --format '{{json .ImageManifestDescriptor}}' m-postgres`

```text
{"mediaType":"application/vnd.oci.image.manifest.v1+json","digest":"sha256:d455254c50c665d80688ad9e17f061fcb1ce9c317a213ef8a3816022f10efd81","size":3251,"annotations":{"com.docker.official-images.bashbrew.arch":"amd64","org.opencontainers.image.base.digest":"sha256:110eb7328fd5fe79e6ffe98b9049db1d444f645f6978f5b3575aefdf998d4dea","org.opencontainers.image.base.name":"debian:trixie-slim","org.opencontainers.image.created":"2026-12-19T02:30:16Z","org.opencontainers.image.revision":"5f4fd2610c1a678ef1bc7ec2962e39f32d895387","org.opencontainers.image.source":"https://github.com/docker-library/postgres.git#5f4fd2610c1a678ef1bc7ec2962e39f32d895387:19/trixie","org.opencontainers.image.url":"https://hub.docker.com/_/postgres","org.opencontainers.image.version":"19.0"},"platform":{"architecture":"amd64","os":"linux"}}
[exit 0]
```

## `docker inspect --format '{{json .ImageManifestDescriptor}}' m-postgres-17-alpine`

```text
{"mediaType":"application/vnd.oci.image.manifest.v1+json","digest":"sha256:a14efa697bb582f59212a4f2005ba9429e8d5d1211c0473420c5355b81413006","size":2680,"annotations":{"com.docker.official-images.bashbrew.arch":"amd64","org.opencontainers.image.base.digest":"sha256:4982316723c1242097cdb63f1362899011d8f95168da8a619a774453b7d9e1c1","org.opencontainers.image.base.name":"alpine:3.25","org.opencontainers.image.created":"2026-12-16T02:22:39Z","org.opencontainers.image.revision":"5f4fd2610c1a678ef1bc7ec2962e39f32d895387","org.opencontainers.image.source":"https://github.com/docker-library/postgres.git#5f4fd2610c1a678ef1bc7ec2962e39f32d895387:17/alpine3.25","org.opencontainers.image.url":"https://hub.docker.com/_/postgres","org.opencontainers.image.version":"17.12-alpine3.25"},"platform":{"architecture":"amd64","os":"linux"}}
[exit 0]
```

## `docker inspect --format '{{json .Config}} {{json .Mounts}} {{json .Path}} {{json .Args}}' m-hello-world`

```text
{"Hostname":"130324aff69b","Domainname":"","User":"","AttachStdin":false,"AttachStdout":true,"AttachStderr":true,"Tty":false,"OpenStdin":false,"StdinOnce":false,"Env":["PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"],"Cmd":["/hello"],"Image":"hello-world","Volumes":null,"WorkingDir":"/","Entrypoint":null,"Labels":{}} [] "/hello" []
[exit 0]
```

## `docker inspect --format '{{json .Config}} {{json .Mounts}} {{json .Path}} {{json .Args}}' m-alpine`

```text
{"Hostname":"a1592a3d3e36","Domainname":"","User":"","AttachStdin":false,"AttachStdout":true,"AttachStderr":true,"Tty":false,"OpenStdin":false,"StdinOnce":false,"Env":["PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"],"Cmd":["/bin/sh"],"Image":"alpine","Volumes":null,"WorkingDir":"/","Entrypoint":null,"Labels":{}} [] "/bin/sh" []
[exit 0]
```

## `docker inspect --format '{{json .Config}} {{json .Mounts}} {{json .Path}} {{json .Args}}' m-alpine-3-24`

```text
{"Hostname":"5622a6cf045a","Domainname":"","User":"","AttachStdin":false,"AttachStdout":true,"AttachStderr":true,"Tty":false,"OpenStdin":false,"StdinOnce":false,"Env":["PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"],"Cmd":["/bin/sh"],"Image":"alpine:3.24","Volumes":null,"WorkingDir":"/","Entrypoint":null,"Labels":{}} [] "/bin/sh" []
[exit 0]
```

## `docker inspect --format '{{json .Config}} {{json .Mounts}} {{json .Path}} {{json .Args}}' m-nginx-alpine`

```text
{"Hostname":"e75541217457","Domainname":"","User":"","AttachStdin":false,"AttachStdout":true,"AttachStderr":true,"ExposedPorts":{"80/tcp":{}},"Tty":false,"OpenStdin":false,"StdinOnce":false,"Env":["PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin","NGINX_VERSION=1.31.11","PKG_RELEASE=1","DYNPKG_RELEASE=1","NJS_VERSION=1.0.2","NJS_RELEASE=1","ACME_VERSION=0.4.2"],"Cmd":["nginx","-g","daemon off;"],"Image":"nginx:alpine","Volumes":null,"WorkingDir":"/","Entrypoint":["/docker-entrypoint.sh"],"Labels":{"maintainer":"NGINX Docker Maintainers <docker-maint@nginx.com>"},"StopSignal":"SIGQUIT"} [] "/docker-entrypoint.sh" ["nginx","-g","daemon off;"]
[exit 0]
```

## `docker inspect --format '{{json .Config}} {{json .Mounts}} {{json .Path}} {{json .Args}}' m-nginx`

```text
{"Hostname":"b7475dcfc1dd","Domainname":"","User":"","AttachStdin":false,"AttachStdout":true,"AttachStderr":true,"ExposedPorts":{"80/tcp":{}},"Tty":false,"OpenStdin":false,"StdinOnce":false,"Env":["PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin","NGINX_VERSION=1.31.11","NJS_VERSION=1.0.2","NJS_RELEASE=1~trixie","ACME_VERSION=0.4.2","PKG_RELEASE=1~trixie","DYNPKG_RELEASE=1~trixie"],"Cmd":["nginx","-g","daemon off;"],"Image":"nginx","Volumes":null,"WorkingDir":"","Entrypoint":["/docker-entrypoint.sh"],"Labels":{"maintainer":"NGINX Docker Maintainers <docker-maint@nginx.com>"},"StopSignal":"SIGQUIT"} [] "/docker-entrypoint.sh" ["nginx","-g","daemon off;"]
[exit 0]
```

## `docker inspect --format '{{json .Config}} {{json .Mounts}} {{json .Path}} {{json .Args}}' m-redis-alpine`

```text
{"Hostname":"fffb369ecd6a","Domainname":"","User":"","AttachStdin":false,"AttachStdout":true,"AttachStderr":true,"ExposedPorts":{"6379/tcp":{}},"Tty":false,"OpenStdin":false,"StdinOnce":false,"Env":["PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin","REDIS_VERSION=8.12.2"],"Cmd":["redis-server"],"Image":"redis:alpine","Volumes":null,"WorkingDir":"/data","Entrypoint":["docker-entrypoint.sh"],"Labels":{}} [] "docker-entrypoint.sh" ["redis-server"]
[exit 0]
```

## `docker inspect --format '{{json .Config}} {{json .Mounts}} {{json .Path}} {{json .Args}}' m-redis`

```text
{"Hostname":"a7e94b51935d","Domainname":"","User":"","AttachStdin":false,"AttachStdout":true,"AttachStderr":true,"ExposedPorts":{"6379/tcp":{}},"Tty":false,"OpenStdin":false,"StdinOnce":false,"Env":["PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin","REDIS_VERSION=8.12.2"],"Cmd":["redis-server"],"Image":"redis","Volumes":null,"WorkingDir":"/data","Entrypoint":["docker-entrypoint.sh"],"Labels":{}} [] "docker-entrypoint.sh" ["redis-server"]
[exit 0]
```

## `docker inspect --format '{{json .Config}} {{json .Mounts}} {{json .Path}} {{json .Args}}' m-busybox`

```text
{"Hostname":"e0472f6b78fa","Domainname":"","User":"","AttachStdin":false,"AttachStdout":true,"AttachStderr":true,"Tty":false,"OpenStdin":false,"StdinOnce":false,"Env":["PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"],"Cmd":["sh"],"Image":"busybox","Volumes":null,"WorkingDir":"","Entrypoint":null,"Labels":{}} [] "sh" []
[exit 0]
```

## `docker inspect --format '{{json .Config}} {{json .Mounts}} {{json .Path}} {{json .Args}}' m-ubuntu`

```text
{"Hostname":"8c307597910b","Domainname":"","User":"","AttachStdin":false,"AttachStdout":true,"AttachStderr":true,"Tty":false,"OpenStdin":false,"StdinOnce":false,"Env":["PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"],"Cmd":["/bin/bash"],"Image":"ubuntu","Volumes":null,"WorkingDir":"","Entrypoint":null,"Labels":{"org.opencontainers.image.created":"2026-11-23T15:48:40.751463+00:00","org.opencontainers.image.description":"The Ubuntu container image maintained by Canonical\n\nUbuntu is a Debian-based Linux operating system that runs from the desktop to the cloud, to all your internet connected things.\nIt is the world's most popular operating system across public clouds and OpenStack clouds.\nIt is the number one platform for containers; from Docker to Kubernetes to LXD, Ubuntu can run your containers at scale.\nFast, secure and simple, Ubuntu powers millions of PCs worldwide.\n","org.opencontainers.image.title":"ubuntu","org.opencontainers.image.version":"26.04"}} [] "/bin/bash" []
[exit 0]
```

## `docker inspect --format '{{json .Config}} {{json .Mounts}} {{json .Path}} {{json .Args}}' m-ubuntu-24-04`

```text
{"Hostname":"8e6b0bb6e43d","Domainname":"","User":"","AttachStdin":false,"AttachStdout":true,"AttachStderr":true,"Tty":false,"OpenStdin":false,"StdinOnce":false,"Env":["PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"],"Cmd":["/bin/bash"],"Image":"ubuntu:24.04","Volumes":null,"WorkingDir":"","Entrypoint":null,"Labels":{"org.opencontainers.image.version":"24.04"}} [] "/bin/bash" []
[exit 0]
```

## `docker inspect --format '{{json .Config}} {{json .Mounts}} {{json .Path}} {{json .Args}}' m-postgres`

```text
{"Hostname":"08ef3d91457c","Domainname":"","User":"","AttachStdin":false,"AttachStdout":true,"AttachStderr":true,"ExposedPorts":{"5432/tcp":{}},"Tty":false,"OpenStdin":false,"StdinOnce":false,"Env":["PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/usr/lib/postgresql/19/bin","GOSU_VERSION=1.20","LANG=en_US.utf8","PG_MAJOR=19","PG_VERSION=19.0-2.pgdg13+1","PGDATA=/var/lib/postgresql/19/docker"],"Cmd":["postgres"],"Image":"postgres","Volumes":{"/var/lib/postgresql":{}},"WorkingDir":"","Entrypoint":["docker-entrypoint.sh"],"Labels":{},"StopSignal":"SIGINT"} [{"Type":"volume","Name":"04f570a55e885f4cf6965637756abd16a61d39a4c9a43c46ffec0ec850711375","Source":"/var/lib/docker/volumes/04f570a55e885f4cf6965637756abd16a61d39a4c9a43c46ffec0ec850711375/_data","Destination":"/var/lib/postgresql","Driver":"local","Mode":"","RW":true,"Propagation":""}] "docker-entrypoint.sh" ["postgres"]
[exit 0]
```

## `docker inspect --format '{{json .Config}} {{json .Mounts}} {{json .Path}} {{json .Args}}' m-postgres-17-alpine`

```text
{"Hostname":"5d0ad00f688c","Domainname":"","User":"","AttachStdin":false,"AttachStdout":true,"AttachStderr":true,"ExposedPorts":{"5432/tcp":{}},"Tty":false,"OpenStdin":false,"StdinOnce":false,"Env":["PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin","GOSU_VERSION=1.20","LANG=en_US.utf8","PG_MAJOR=17","PG_VERSION=17.12","PG_SHA256=9cf136a703d8ee2f83465c43be4e9e8e7930c82b0bfba13be7e2537be769ac55","DOCKER_PG_LLVM_DEPS=llvm22-dev \t\tclang22","PGDATA=/var/lib/postgresql/data"],"Cmd":["postgres"],"Image":"postgres:17-alpine","Volumes":{"/var/lib/postgresql/data":{}},"WorkingDir":"/","Entrypoint":["docker-entrypoint.sh"],"Labels":{},"StopSignal":"SIGINT"} [{"Type":"volume","Name":"cfb4bba1e7735a6ba6105961ffa1056e099c6b43b78010e865a3b0d44c26320a","Source":"/var/lib/docker/volumes/cfb4bba1e7735a6ba6105961ffa1056e099c6b43b78010e865a3b0d44c26320a/_data","Destination":"/var/lib/postgresql/data","Driver":"local","Mode":"","RW":true,"Propagation":""}] "docker-entrypoint.sh" ["postgres"]
[exit 0]
```

# Templates that ask for something missing

Go names the place of the second field, however long the path is. A name that is missing in a map, such as a label, is no error.

## `docker create --name tpl alpine sleep 1`

```text
49d33625f34a15ce7d9f3f712b6d90842dad6a4f919f02e67c8c5c0b0d4b851d
[exit 0]
```

## `docker inspect --format '{{.Nope.Deeper}}' tpl`

```text

template parsing error: template: :1:7: executing "" at <.Nope.Deeper>: map has no entry for key "Nope"
[exit 1]
```

## `docker inspect --format '{{.HostConfig.LogConfig.Nope}}' tpl`

```text

template parsing error: template: :1:13: executing "" at <.HostConfig.LogConfig.Nope>: map has no entry for key "Nope"
[exit 1]
```

## `docker inspect --format '{{.Config.Labels.Nope}}' tpl`

```text
<no value>
[exit 0]
```

## `docker inspect --format '{{.NetworkSettings.Networks.foo.IPAddress}}' tpl`

```text
<no value>
[exit 0]
```

## `docker inspect --format '{{json .Config.Labels.Nope}}' tpl`

```text
null
[exit 0]
```
