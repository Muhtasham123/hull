# Real output: Images, containers, volumes and networks

Captured from Docker Engine 29.10.2 and Docker Compose 5.8.1 on Linux, in a real terminal 160 columns wide, with colors removed. Each block shows the command, exactly what it printed, and its exit code in square brackets.

How to use these: match the wording, column order, spacing and exit codes. IDs, digests, times, sizes and IP addresses will differ. Read [README.md](README.md) first for the known oddities.

## `docker images`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE   ID             DISK USAGE   CONTENT SIZE   EXTRA
[exit 0]
```

## `docker run --rm hello-world`

```text
Unable to find image 'hello-world:latest' locally
latest: Pulling from library/hello-world
4f55086f7dd0: Pull complete
d5e71e642bf5: Download complete
Digest: sha256:8c1bdbe92e92a6c632bd8ece95b3547a40c7607df1e44fd91f649a030a4abdd1
Status: Downloaded newer image for hello-world:latest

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

## `docker pull nginx:alpine`

```text
alpine: Pulling from library/nginx
2059805b74b5: Pull complete
a9c6fa43bf1a: Pull complete
f4ebd0cf1851: Pull complete
430378e043df: Pull complete
881fc932939e: Pull complete
efd59dbee6cb: Pull complete
d72716520005: Pull complete
1dbf173d44d8: Pull complete
4778aed48e94: Download complete
176c7c726bc3: Download complete
Digest: sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8
Status: Downloaded newer image for nginx:alpine
docker.io/library/nginx:alpine
[exit 0]
```

## `docker pull redis:alpine`

```text
alpine: Pulling from library/redis
ca5e9f77f69e: Pull complete
541e7115be5c: Pull complete
4f4fb700ef54: Pull complete
f576f7c3a9cf: Pull complete
be6911281b58: Pull complete
fab26aba83d9: Pull complete
74c614fb2c68: Pull complete
6a889b3d127b: Download complete
a17ebae9b79a: Download complete
Digest: sha256:7c001f908c1ff6b7cb87fabf75dce17abea4de0f4a4a1e26d94a43a7c2a4ddb2
Status: Downloaded newer image for redis:alpine
docker.io/library/redis:alpine
[exit 0]
```

## `docker pull alpine`

```text
Using default tag: latest
latest: Pulling from library/alpine
da0a1c98e295: Pull complete
3110d30f97bb: Download complete
19992df94a42: Download complete
Digest: sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
Status: Downloaded newer image for alpine:latest
docker.io/library/alpine:latest
[exit 0]
```

## `docker images`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE                ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:latest        deacde40308b       13.1MB         3.97MB
hello-world:latest   8c1bdbe92e92       25.9kB         9.49kB
nginx:alpine         25a0ee122bb0        103MB         29.7MB
redis:alpine         7c001f908c1f        183MB         45.9MB
[exit 0]
```

## `docker images -q`

```text
deacde40308b
25a0ee122bb0
7c001f908c1f
8c1bdbe92e92
[exit 0]
```

## `docker run -d --name web -p 8080:80 nginx:alpine`

```text
f8f6b4d1479654bd3e07c53a811308a52fb85f3a194ce2900ed51050f3cd2994
[exit 0]
```

## `docker ps`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED        STATUS                  PORTS                  NAMES
f8f6b4d14796   nginx:alpine   "/docker-entrypoint.…"   1 second ago   Up Less than a second   0.0.0.0:8080->80/tcp   web
[exit 0]
```

## `docker images`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE                ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:latest        deacde40308b       13.1MB         3.97MB
hello-world:latest   8c1bdbe92e92       25.9kB         9.49kB
nginx:alpine         25a0ee122bb0        103MB         29.7MB    U
redis:alpine         7c001f908c1f        183MB         45.9MB
[exit 0]
```

## `docker run -d --name web nginx:alpine`

```text
docker: Error response from daemon: Conflict. The container name "/web" is already in use by container "f8f6b4d1479654bd3e07c53a811308a52fb85f3a194ce2900ed51050
f3cd2994". You have to remove (or rename) that container to be able to reuse that name.

Run 'docker run --help' for more information
[exit 125]
```

## `docker run -d --name web2 -p 8080:80 nginx:alpine`

```text
38a5e3a84dca87b1c839a869f3ac641cab48de28e6ac1a79abc3d463cb4ce258
docker: Error response from daemon: failed to set up container networking: driver failed programming external connectivity on endpoint web2 (726bdaefdbb075c965c
73900935fff49f7d00654548cb5e1f90855d38cba0748): Bind for 0.0.0.0:8080 failed: port is already allocated

Run 'docker run --help' for more information
[exit 125]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED         STATUS        PORTS                  NAMES
38a5e3a84dca   nginx:alpine   "/docker-entrypoint.…"   1 second ago    Created                              web2
f8f6b4d14796   nginx:alpine   "/docker-entrypoint.…"   2 seconds ago   Up 1 second   0.0.0.0:8080->80/tcp   web
[exit 0]
```

## `docker rm web2`

```text
web2
[exit 0]
```

## `docker logs --tail 4 web`

```text
2026/12/27 16:32:35 [notice] 1#1: start worker process 20
2026/12/27 16:32:35 [notice] 1#1: start worker process 21
2026/12/27 16:32:35 [notice] 1#1: start worker process 22
2026/12/27 16:32:35 [notice] 1#1: start worker process 23
[exit 0]
```

## `docker exec web cat /etc/os-release`

```text
NAME="Alpine Linux"
ID=alpine
VERSION_ID=3.24.4
PRETTY_NAME="Alpine Linux v3.24"
HOME_URL="https://alpinelinux.org/"
BUG_REPORT_URL="https://gitlab.alpinelinux.org/alpine/aports/-/issues"
[exit 0]
```

## `docker top web`

```text
UID                 PID                 PPID                C                   STIME               TTY                 TIME                CMD
root                22059               22036               2                   16:32               ?                   00:00:00            nginx: master proces
s nginx -g daemon off;
101                 22101               22059               0                   16:32               ?                   00:00:00            nginx: worker proces
s
101                 22102               22059               0                   16:32               ?                   00:00:00            nginx: worker proces
s
101                 22103               22059               0                   16:32               ?                   00:00:00            nginx: worker proces
s
101                 22104               22059               0                   16:32               ?                   00:00:00            nginx: worker proces
s
[exit 0]
```

## `docker stop web`

```text
web
[exit 0]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED         STATUS                              PORTS     NAMES
f8f6b4d14796   nginx:alpine   "/docker-entrypoint.…"   3 seconds ago   Exited (0) Less than a second ago             web
[exit 0]
```

## `docker start web`

```text
web
[exit 0]
```

## `docker rm web`

```text
Error response from daemon: cannot remove container "web": container is running: stop the container before removing or force remove
[exit 1]
```

## `docker rmi nginx:alpine`

```text
Error response from daemon: conflict: unable to delete nginx:alpine (must be forced) - container f8f6b4d14796 is using its referenced image 25a0ee122bb0
[exit 1]
```

## `docker port web`

```text
80/tcp -> 0.0.0.0:8080
[exit 0]
```

## `docker history nginx:alpine`

```text
IMAGE          CREATED       CREATED BY                                      SIZE      COMMENT
25a0ee122bb0   2 weeks ago   RUN /bin/sh -c set -x     && apkArch="$(cat …   52.3MB    buildkit.dockerfile.v0
<missing>      2 weeks ago   ENV ACME_VERSION=0.4.2                          0B        buildkit.dockerfile.v0
<missing>      2 weeks ago   ENV NJS_RELEASE=1                               0B        buildkit.dockerfile.v0
<missing>      2 weeks ago   ENV NJS_VERSION=1.0.2                           0B        buildkit.dockerfile.v0
<missing>      2 weeks ago   CMD ["nginx" "-g" "daemon off;"]                0B        buildkit.dockerfile.v0
<missing>      2 weeks ago   STOPSIGNAL SIGQUIT                              0B        buildkit.dockerfile.v0
<missing>      2 weeks ago   EXPOSE map[80/tcp:{}]                           0B        buildkit.dockerfile.v0
<missing>      2 weeks ago   ENTRYPOINT ["/docker-entrypoint.sh"]            0B        buildkit.dockerfile.v0
<missing>      2 weeks ago   COPY 30-tune-worker-processes.sh /docker-ent…   16.4kB    buildkit.dockerfile.v0
<missing>      2 weeks ago   COPY 20-envsubst-on-templates.sh /docker-ent…   12.3kB    buildkit.dockerfile.v0
<missing>      2 weeks ago   COPY 15-local-resolvers.envsh /docker-entryp…   12.3kB    buildkit.dockerfile.v0
<missing>      2 weeks ago   COPY 10-listen-on-ipv6-by-default.sh /docker…   12.3kB    buildkit.dockerfile.v0
<missing>      2 weeks ago   COPY docker-entrypoint.sh / # buildkit          8.19kB    buildkit.dockerfile.v0
<missing>      2 weeks ago   RUN /bin/sh -c set -x     && addgroup -g 101…   11.9MB    buildkit.dockerfile.v0
<missing>      2 weeks ago   ENV DYNPKG_RELEASE=1                            0B        buildkit.dockerfile.v0
<missing>      2 weeks ago   ENV PKG_RELEASE=1                               0B        buildkit.dockerfile.v0
<missing>      2 weeks ago   ENV NGINX_VERSION=1.31.11                       0B        buildkit.dockerfile.v0
<missing>      2 weeks ago   LABEL maintainer=NGINX Docker Maintainers <d…   0B        buildkit.dockerfile.v0
<missing>      7 weeks ago   CMD ["/bin/sh"]                                 0B        buildkit.dockerfile.v0
<missing>      7 weeks ago   ADD alpine-minirootfs-3.24.4-x86_64.tar.gz /…   9.09MB    buildkit.dockerfile.v0
[exit 0]
```

## `docker stats --no-stream`

```text
CONTAINER ID   NAME      CPU %     MEM USAGE / LIMIT     MEM %     NET I/O    BLOCK I/O   PIDS
f8f6b4d14796   web       0.00%     6.105MiB / 15.71GiB   0.04%     0B / 84B   0B / 0B     5
[exit 0]
```

## `docker rm -f web`

```text
web
[exit 0]
```

## `docker rm nope`

```text
Error response from daemon: No such container: nope
[exit 1]
```

## `docker inspect nope`

```text
[]
error: no such object: nope
[exit 1]
```

## `docker run doesnotexist123`

```text
Unable to find image 'doesnotexist123:latest' locally
docker: Error response from daemon: pull access denied for doesnotexist123, repository does not exist or may require 'docker login'

Run 'docker run --help' for more information
[exit 125]
```

## `docker foo`

```text
docker: unknown command: docker foo

Run 'docker --help' for more information
[exit 1]
```

## `docker volume create appdata`

```text
appdata
[exit 0]
```

## `docker volume ls`

```text
DRIVER    VOLUME NAME
local     appdata
[exit 0]
```

## `docker volume inspect appdata`

```text
[
    {
        "CreatedAt": "2026-12-27T16:32:40Z",
        "Driver": "local",
        "Labels": null,
        "Mountpoint": "/var/lib/docker/volumes/appdata/_data",
        "Name": "appdata",
        "Options": null,
        "Scope": "local"
    }
]
[exit 0]
```

## `docker run --rm -v appdata:/data alpine sh -c "echo hi > /data/a"`

```text
(no output)
[exit 0]
```

## `docker run --rm -v appdata:/data alpine cat /data/a`

```text
hi
[exit 0]
```

## `docker volume rm nope`

```text
Error response from daemon: get nope: no such volume
[exit 1]
```

## `docker network ls`

```text
NETWORK ID     NAME      DRIVER    SCOPE
4c97428d84c6   bridge    bridge    local
76ef93dfd5f9   host      host      local
b2bb86809ad5   none      null      local
[exit 0]
```

## `docker network create appnet`

```text
735867c9b2402e03d28700bb482aa3d7ea4bfe7ac676608064005eaa230b1e10
[exit 0]
```

## `docker network ls`

```text
NETWORK ID     NAME      DRIVER    SCOPE
735867c9b240   appnet    bridge    local
4c97428d84c6   bridge    bridge    local
76ef93dfd5f9   host      host      local
b2bb86809ad5   none      null      local
[exit 0]
```

## `docker network inspect appnet`

```text
[
    {
        "Name": "appnet",
        "Id": "735867c9b2402e03d28700bb482aa3d7ea4bfe7ac676608064005eaa230b1e10",
        "Created": "2026-12-27T16:32:41.918233401Z",
        "Scope": "local",
        "Driver": "bridge",
        "EnableIPv4": true,
        "EnableIPv6": false,
        "IPAM": {
            "Driver": "default",
            "Options": {},
            "Config": [
                {
                    "Subnet": "172.18.0.0/16",
                    "Gateway": "172.18.0.1"
                }
            ]
        },
        "Internal": false,
        "Attachable": false,
        "Ingress": false,
        "ConfigFrom": {
            "Network": ""
        },
        "ConfigOnly": false,
        "Options": {},
        "Labels": {},
        "Containers": {},
        "Status": {
            "IPAM": {
                "Subnets": {
                    "172.18.0.0/16": {
                        "IPsInUse": 3,
                        "DynamicIPsAvailable": 65533
                    }
                }
            }
        }
    }
]
[exit 0]
```

## `docker run -d --name cache --network appnet redis:alpine`

```text
439def815814e1dc152d2ea774929c0c6c311702d7375f3c80b204a746d3a4db
[exit 0]
```

## `docker run --rm --network appnet alpine ping -c 2 cache`

```text
PING cache (172.18.0.2): 56 data bytes
64 bytes from 172.18.0.2: seq=0 ttl=64 time=1.101 ms
64 bytes from 172.18.0.2: seq=1 ttl=64 time=0.077 ms

--- cache ping statistics ---
2 packets transmitted, 2 packets received, 0% packet loss
round-trip min/avg/max = 0.077/0.589/1.101 ms
[exit 0]
```

## `docker run --rm alpine ping -c 1 cache`

```text
ping: bad address 'cache'
[exit 1]
```

## `docker network rm appnet`

```text
Error response from daemon: error while removing network: network appnet has active endpoints (name:"cache" id:"414508f52861")
exit status 1
[exit 1]
```

## `docker rm -f cache`

```text
cache
[exit 0]
```

## `docker network rm appnet`

```text
appnet
[exit 0]
```

## `docker run alpine sh -c "exit 3"`

```text
(no output)
[exit 3]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE     COMMAND            CREATED        STATUS                              PORTS     NAMES
2d0cc355c765   alpine    "sh -c 'exit 3'"   1 second ago   Exited (3) Less than a second ago             adoring_archimedes
[exit 0]
```

## `docker container prune -f`

```text
Deleted Containers:
2d0cc355c7659a13a108ababe5257f18c84c917dff677b48b463789972cdaa52

Total reclaimed space: 4.096kB
[exit 0]
```

## `docker rmi hello-world`

```text
Untagged: hello-world:latest
Deleted: sha256:8c1bdbe92e92a6c632bd8ece95b3547a40c7607df1e44fd91f649a030a4abdd1
[exit 0]
```

## `docker tag alpine myuser/alpine:v1`

```text
(no output)
[exit 0]
```

## `docker images`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE              ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:latest      deacde40308b       13.1MB         3.97MB
myuser/alpine:v1   deacde40308b       13.1MB         3.97MB
nginx:alpine       25a0ee122bb0        103MB         29.7MB
redis:alpine       7c001f908c1f        183MB         45.9MB
[exit 0]
```

## `docker rmi myuser/alpine:v1`

```text
Untagged: myuser/alpine:v1
[exit 0]
```

## `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          3         0         299MB     299MB (99%)
Containers      0         0         0B        0B
Local Volumes   1         0         3B        3B (100%)
Build Cache     0         0         0B        0B
[exit 0]
```

## `docker volume rm appdata`

```text
appdata
[exit 0]
```
