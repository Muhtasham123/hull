# Real output: Registry, inspection and error messages

Captured from Docker Engine 29.10.2 and Docker Compose 5.8.1 on Linux, in a real terminal 160 columns wide, with colors removed. Each block shows the command, exactly what it printed, and its exit code in square brackets.

How to use these: match the wording, column order, spacing and exit codes. IDs, digests, times, sizes and IP addresses will differ. Read [README.md](README.md) first for the known oddities.

## `docker run -d --name registry -p 5000:5000 registry:2`

```text
35be6226578e442a54e95877be6518070d881ab58d6e6e17cf222af40bff30f8
[exit 0]
```

## `docker tag alpine localhost:5000/alpine:v1`

```text
(no output)
[exit 0]
```

## `docker push localhost:5000/alpine:v1`

```text
The push refers to repository [localhost:5000/alpine]
da0a1c98e295: Pushed
v1: digest: sha256:4982316723c1242097cdb63f1362899011d8f95168da8a619a774453b7d9e1c1 size: 1022

i Info → Not all multiplatform-content is present and only the available single-platform image was pushed
         sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e -> sha256:4982316723c1242097cdb63f1362899011d8f95168da8a619a774453b7d9e1c1
[exit 0]
```

## `docker rmi localhost:5000/alpine:v1`

```text
Untagged: localhost:5000/alpine:v1
[exit 0]
```

## `docker pull localhost:5000/alpine:v1`

```text
v1: Pulling from alpine
Digest: sha256:4982316723c1242097cdb63f1362899011d8f95168da8a619a774453b7d9e1c1
Status: Downloaded newer image for localhost:5000/alpine:v1
localhost:5000/alpine:v1
[exit 0]
```

## `docker run -d --name db -v pgdata:/data alpine sleep 100`

```text
395d2cea280a769b965069981130a9eb0f0882e26ef6314d980dee5fbceb2a15
[exit 0]
```

## `docker volume rm pgdata`

```text
Error response from daemon: remove pgdata: volume is in use - [395d2cea280a769b965069981130a9eb0f0882e26ef6314d980dee5fbceb2a15]
[exit 1]
```

## `docker network create appnet`

```text
1d71562cbc5be1b356ba742be4d9b1e6d27b653ca78ea744d79bd53db1c6842e
[exit 0]
```

## `docker network connect appnet db`

```text
(no output)
[exit 0]
```

## `docker inspect --format "{{json .NetworkSettings.Networks}}" db`

```text
{"appnet":{"IPAMConfig":{},"Links":null,"Aliases":[],"DriverOpts":{},"GwPriority":0,"NetworkID":"1d71562cbc5be1b356ba742be4d9b1e6d27b653ca78ea744d79bd53db1c6842
e","EndpointID":"01cb2f5a2f3b146bca95b5204c50a38e2472c61eea129b48521888afbd9f9869","Gateway":"172.19.0.1","IPAddress":"172.19.0.2","MacAddress":"f6:fb:95:84:68:
7a","IPPrefixLen":16,"IPv6Gateway":"","GlobalIPv6Address":"","GlobalIPv6PrefixLen":0,"DNSNames":["db","395d2cea280a"]},"bridge":{"IPAMConfig":null,"Links":null,
"Aliases":null,"DriverOpts":null,"GwPriority":0,"NetworkID":"4c97428d84c60e57cb7502ea89bca19a343f6baa92fbf6110af9a8430903c2fd","EndpointID":"67e456fc816ccd0468c
549695f6759f9f9f4c4f8b2d2590457894f64bee756ba","Gateway":"172.17.0.1","IPAddress":"172.17.0.3","MacAddress":"e6:92:ea:9e:bf:e0","IPPrefixLen":16,"IPv6Gateway":"
","GlobalIPv6Address":"","GlobalIPv6PrefixLen":0,"DNSNames":null}}
[exit 0]
```

## `docker network disconnect appnet db`

```text
(no output)
[exit 0]
```

## `docker exec db hostname`

```text
395d2cea280a
[exit 0]
```

## `docker exec nope ls`

```text
Error response from daemon: No such container: nope
[exit 1]
```

## `docker stop db`

```text
db
[exit 0]
```

## `docker exec db ls`

```text
Error response from daemon: container 395d2cea280a769b965069981130a9eb0f0882e26ef6314d980dee5fbceb2a15 is not running
[exit 1]
```

## `docker restart db`

```text
db
[exit 0]
```

## `docker rename db database`

```text
(no output)
[exit 0]
```

## `docker cp database:/etc/hostname ./h`

```text
Successfully copied 13B (transferred 2.05kB) to /home/student/notes/h
[exit 0]
```

## `docker logs nope`

```text
Error response from daemon: No such container: nope
[exit 1]
```

## `docker kill database`

```text
database
[exit 0]
```

## `docker wait database`

```text
137
[exit 0]
```

## `docker run --rm alpine nosuchcmd`

```text
docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to st
art container process: error during container init: exec: "nosuchcmd": executable file not found in $PATH

Run 'docker run --help' for more information
[exit 127]
```

## `docker run --rm -e COLOR=red alpine env`

```text
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
HOSTNAME=6e1f977b08f9
COLOR=red
HOME=/root
[exit 0]
```

## `docker run --memory 6m --rm alpine sh -c "tail /dev/zero"`

```text
(no output)
[exit 137]
```

## `docker run -p abc alpine`

```text
docker: invalid containerPort: abc

Run 'docker run --help' for more information
[exit 125]
```

## `docker run --nme x alpine`

```text
unknown flag: --nme

Usage:  docker run [OPTIONS] IMAGE [COMMAND] [ARG...]

Run 'docker run --help' for more information
[exit 125]
```

## `docker save -o a.tar alpine`

```text
(no output)
[exit 0]
```

## `docker load -i a.tar`

```text
Loaded image: alpine:latest
[exit 0]
```

## `docker system prune -f`

```text
Deleted Containers:
395d2cea280a769b965069981130a9eb0f0882e26ef6314d980dee5fbceb2a15

Deleted Networks:
appnet
docker_gwbridge

Total reclaimed space: 8.192kB
[exit 0]
```

## `docker images -f dangling=true`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE   ID             DISK USAGE   CONTENT SIZE   EXTRA
[exit 0]
```

## `docker ps -q`

```text
35be6226578e
[exit 0]
```

## `docker run`

```text
docker: 'docker run' requires at least 1 argument

Usage:  docker run [OPTIONS] IMAGE [COMMAND] [ARG...]

See 'docker run --help' for more information
[exit 1]
```

## `docker network rm bridge`

```text
Error response from daemon: bridge is a pre-defined network and cannot be removed
exit status 1
[exit 1]
```

## `docker rmi nope`

```text
Error response from daemon: No such image: nope:latest
[exit 1]
```

## `docker secret ls`

```text
Error response from daemon: This node is not a swarm manager. Use "docker swarm init" or "docker swarm join" to connect this node to swarm and try again.
[exit 1]
```

## `docker info`

```text
Client: Docker Engine - Community
 Version:    29.10.2
 Context:    default
 Debug Mode: false
 Plugins:
  buildx: Docker Buildx (Docker Inc.)
    Version:  v0.39.1
    Path:     /usr/libexec/docker/cli-plugins/docker-buildx
  compose: Docker Compose (Docker Inc.)
    Version:  v5.8.1
    Path:     /usr/libexec/docker/cli-plugins/docker-compose

Server:
 Containers: 1
  Running: 1
  Paused: 0
  Stopped: 0
 Images: 7
 Server Version: 29.10.2
 Storage Driver: overlayfs
  driver-type: io.containerd.snapshotter.v1
 Logging Driver: json-file
 Cgroup Driver: cgroupfs
 Cgroup Version: 1
 Plugins:
  Volume: local
  Network: bridge host ipvlan macvlan null overlay
  Log: awslogs fluentd gcplogs gelf journald json-file local splunk syslog
 CDI spec directories:
  /etc/cdi
  /var/run/cdi
 Swarm: inactive
 Runtimes: io.containerd.runc.v2 runc
 Default Runtime: runc
 Init Binary: docker-init
 containerd version: 4c315d1b6e22360ebab31214e9e4302f503988df
 runc version: v1.5.3-0-g46365c62
 init version: de40ad0
 Security Options:
  seccomp
   Profile: builtin
 Kernel Version: 6.18.44-fc-v5796
 Operating System: Ubuntu 24.04.5 LTS
 OSType: linux
 Architecture: x86_64
 CPUs: 4
 Total Memory: 15.71GiB
 Name: vm
 ID: 0801831b-4831-4cd6-a416-20e9271d1566
 Docker Root Dir: /var/lib/docker
 Debug Mode: false
 Experimental: false
 Insecure Registries:
  127.0.0.0/8
  ::1/128
 Live Restore Enabled: false
 Firewall Backend: iptables
  EnableUserlandProxy: true
  UserlandProxyPath: /usr/bin/docker-proxy

WARNING: Support for cgroup v1 is deprecated and planned to be removed by no later than May 2029 (https://github.com/moby/moby/issues/51111)
[exit 0]
```

## Which stream the warnings of `docker info` use

Recorded on 2026-12-28 in a throwaway isolated engine (`docker:29.10.2-dind` started with `DOCKER_TLS_CERTDIR=` so the daemon warns about its unencrypted API, then removed). The daemon's warnings go to stderr; stdout ends with the empty line seen before `WARNING:` in `docker info` above.

## `docker info 2>&1 >/dev/null`

```text
[DEPRECATION NOTICE]: API is accessible on http://0.0.0.0:2375 without encryption.
         Access to the remote API is equivalent to root access on the host. Refer
         to the 'Docker daemon attack surface' section in the documentation for
         more information: https://docs.docker.com/go/attack-surface/
In future versions this will be a hard failure preventing the daemon from starting! Learn more at: https://docs.docker.com/go/api-security/
[exit 0]
```

## `docker info 2>/dev/null | tail -3 | cat -A`

```text
  EnableUserlandProxy: true$
  UserlandProxyPath: /usr/local/bin/docker-proxy$
$
[exit 0]
```
