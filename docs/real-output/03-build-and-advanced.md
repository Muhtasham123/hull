# Real output: Builds, limits, health checks and Swarm

Captured from Docker Engine 29.10.2 and Docker Compose 5.8.1 on Linux, in a real terminal 160 columns wide, with colors removed. Each block shows the command, exactly what it printed, and its exit code in square brackets.

How to use these: match the wording, column order, spacing and exit codes. IDs, digests, times, sizes and IP addresses will differ. Read [README.md](README.md) first for the known oddities.

## `docker build -t notes:1.0 .`

```text
[+] Building 1.4s (11/11) FINISHED                                                                                                               docker:default
 => [internal] load build definition from Dockerfile                                                                                                       0.0s
 => => transferring dockerfile: 300B                                                                                                                       0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.0s
 => [internal] load .dockerignore                                                                                                                          0.0s
 => => transferring context: 58B                                                                                                                           0.0s
 => [build 1/5] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                               0.0s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.0s
 => [internal] load build context                                                                                                                          0.0s
 => => transferring context: 141B                                                                                                                          0.0s
 => [build 2/5] WORKDIR /app                                                                                                                               0.0s
 => [build 3/5] COPY package.json .                                                                                                                        0.0s
 => [build 4/5] RUN echo "installing dependencies" && sleep 1                                                                                              1.2s
 => [build 5/5] COPY src ./src                                                                                                                             0.0s
 => [stage-1 3/3] COPY --from=build /app .                                                                                                                 0.0s
 => exporting to image                                                                                                                                     0.1s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:a237016cb3931e4a6e086dc2d15eb59d2f5834c317968fd70cb3235a83d27980                                                          0.0s
 => => exporting config sha256:3762e79567da39595557f9faae8b28c0e61c4373eaf64bd62ff9e942796301d0                                                            0.0s
 => => exporting attestation manifest sha256:fae6317b163a79697feb082fbff85a1a5d9f3d92e1885f1d69ebc463469fb4f7                                              0.0s
 => => exporting manifest list sha256:052c33437c19dfca9602622b9e428774405d1e789bad8c2408465515f0bb9443                                                     0.0s
 => => naming to docker.io/library/notes:1.0                                                                                                               0.0s
 => => unpacking to docker.io/library/notes:1.0                                                                                                            0.0s
[exit 0]
```

## `docker build -t notes:1.0 .`

```text
[+] Building 0.1s (11/11) FINISHED                                                                                                               docker:default
 => [internal] load build definition from Dockerfile                                                                                                       0.0s
 => => transferring dockerfile: 300B                                                                                                                       0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.0s
 => [internal] load .dockerignore                                                                                                                          0.0s
 => => transferring context: 58B                                                                                                                           0.0s
 => [internal] load build context                                                                                                                          0.0s
 => => transferring context: 87B                                                                                                                           0.0s
 => [build 1/5] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                               0.0s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.0s
 => CACHED [build 2/5] WORKDIR /app                                                                                                                        0.0s
 => CACHED [build 3/5] COPY package.json .                                                                                                                 0.0s
 => CACHED [build 4/5] RUN echo "installing dependencies" && sleep 1                                                                                       0.0s
 => CACHED [build 5/5] COPY src ./src                                                                                                                      0.0s
 => CACHED [stage-1 3/3] COPY --from=build /app .                                                                                                          0.0s
 => exporting to image                                                                                                                                     0.0s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:a237016cb3931e4a6e086dc2d15eb59d2f5834c317968fd70cb3235a83d27980                                                          0.0s
 => => exporting config sha256:3762e79567da39595557f9faae8b28c0e61c4373eaf64bd62ff9e942796301d0                                                            0.0s
 => => exporting attestation manifest sha256:ba751e53dbfe3e8114bc9b50cdebfc198cacf802718493e97377423fe4720961                                              0.0s
 => => exporting manifest list sha256:9dd043587e5c2d086096fec8a6e9b89e8b044566a89c64612db6b77fd72ba603                                                     0.0s
 => => naming to docker.io/library/notes:1.0                                                                                                               0.0s
 => => unpacking to docker.io/library/notes:1.0                                                                                                            0.0s
[exit 0]
```

## `docker build --progress=plain -t notes:1.0 .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Dockerfile
#1 transferring dockerfile: 300B done
#1 DONE 0.0s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.0s

#3 [internal] load .dockerignore
#3 transferring context: 58B done
#3 DONE 0.0s

#4 [build 1/5] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.0s done
#4 DONE 0.0s

#5 [internal] load build context
#5 transferring context: 87B done
#5 DONE 0.0s

#6 [build 3/5] COPY package.json .
#6 CACHED

#7 [build 4/5] RUN echo "installing dependencies" && sleep 1
#7 CACHED

#8 [build 2/5] WORKDIR /app
#8 CACHED

#9 [build 5/5] COPY src ./src
#9 CACHED

#10 [stage-1 3/3] COPY --from=build /app .
#10 CACHED

#11 exporting to image
#11 exporting layers done
#11 exporting manifest sha256:a237016cb3931e4a6e086dc2d15eb59d2f5834c317968fd70cb3235a83d27980 done
#11 exporting config sha256:3762e79567da39595557f9faae8b28c0e61c4373eaf64bd62ff9e942796301d0 done
#11 exporting attestation manifest sha256:dd7432c14b115068515ad8cc0e4e04db461de23a93f6a461b5d279802ab60ff2 done
#11 exporting manifest list sha256:d9e8e07666c6a2a23ad79b145e33f18000d630417ece7706d98fc94e36f238f7 done
#11 naming to docker.io/library/notes:1.0 done
#11 unpacking to docker.io/library/notes:1.0 done
#11 DONE 0.0s
[exit 0]
```

## `docker build -t notes:1.1 .`

```text
[+] Building 0.2s (11/11) FINISHED                                                                                                               docker:default
 => [internal] load build definition from Dockerfile                                                                                                       0.0s
 => => transferring dockerfile: 300B                                                                                                                       0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.0s
 => [internal] load .dockerignore                                                                                                                          0.0s
 => => transferring context: 58B                                                                                                                           0.0s
 => [internal] load build context                                                                                                                          0.0s
 => => transferring context: 131B                                                                                                                          0.0s
 => [build 1/5] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                               0.0s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.0s
 => CACHED [build 2/5] WORKDIR /app                                                                                                                        0.0s
 => CACHED [build 3/5] COPY package.json .                                                                                                                 0.0s
 => CACHED [build 4/5] RUN echo "installing dependencies" && sleep 1                                                                                       0.0s
 => [build 5/5] COPY src ./src                                                                                                                             0.0s
 => [stage-1 3/3] COPY --from=build /app .                                                                                                                 0.0s
 => exporting to image                                                                                                                                     0.1s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:79a059c68254ff752757aa371d1b5c8906fdd4276960cd0ef19385063f6526d8                                                          0.0s
 => => exporting config sha256:5a16c5bd6ae782bb855a611c26af305b93c88882ae5332b426024f5cfaaacc5d                                                            0.0s
 => => exporting attestation manifest sha256:b14862ab123a9de8fb30997dd2f99241c879336d8b1a1740e58ed6f8b64d2b48                                              0.0s
 => => exporting manifest list sha256:d40ea90477c9134cc87ee57c1a9c3c0ef7003b8a75f8314c4671899017b4714a                                                     0.0s
 => => naming to docker.io/library/notes:1.1                                                                                                               0.0s
 => => unpacking to docker.io/library/notes:1.1                                                                                                            0.0s
[exit 0]
```

## `docker images`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE           ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:latest   deacde40308b       13.1MB         3.97MB
nginx:alpine    25a0ee122bb0        103MB         29.7MB
notes:1.0       d9e8e07666c6         13MB         3.88MB
notes:1.1       e8848714ac61         13MB         3.88MB
redis:alpine    7c001f908c1f        183MB         45.9MB
[exit 0]
```

## `docker history notes:1.0`

```text
IMAGE          CREATED         CREATED BY                                      SIZE      COMMENT
d9e8e07666c6   2 seconds ago   CMD ["sleep" "300"]                             0B        buildkit.dockerfile.v0
<missing>      2 seconds ago   HEALTHCHECK {Test:[CMD-SHELL true] Interval:…   0B        buildkit.dockerfile.v0
<missing>      2 seconds ago   USER nobody                                     0B        buildkit.dockerfile.v0
<missing>      2 seconds ago   COPY /app . # buildkit                          20.5kB    buildkit.dockerfile.v0
<missing>      3 seconds ago   WORKDIR /app                                    8.19kB    buildkit.dockerfile.v0
<missing>      11 days ago     CMD ["/bin/sh"]                                 0B        buildkit.dockerfile.v0
<missing>      11 days ago     ADD alpine-minirootfs-3.25.1-x86_64.tar.gz /…   9.12MB    buildkit.dockerfile.v0
[exit 0]
```

## `docker run -d --name n1 notes:1.0`

```text
6868e65c650ea22b99b1ac2d3d92f3c7cade65ff35ac057ebb12fb2200b758ba
[exit 0]
```

## `docker ps`

```text
CONTAINER ID   IMAGE       COMMAND       CREATED                  STATUS                                     PORTS     NAMES
6868e65c650e   notes:1.0   "sleep 300"   Less than a second ago   Up Less than a second (health: starting)             n1
[exit 0]
```

## `docker ps`

```text
CONTAINER ID   IMAGE       COMMAND       CREATED         STATUS                   PORTS     NAMES
6868e65c650e   notes:1.0   "sleep 300"   3 seconds ago   Up 3 seconds (healthy)             n1
[exit 0]
```

## `docker inspect --format "{{json .State.Health.Status}}" n1`

```text
"healthy"
[exit 0]
```

## `docker rm -f n1`

```text
n1
[exit 0]
```

## `docker build -f Nope .`

```text
[+] Building 0.0s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Nope                                                                                                             0.0s
 => => transferring dockerfile: 2B                                                                                                                         0.0s
ERROR: failed to build: failed to solve: failed to read dockerfile: open Nope: no such file or directory
[exit 1]
```

## `docker build -f Bad .`

```text
[+] Building 0.0s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Bad                                                                                                              0.0s
 => => transferring dockerfile: 41B                                                                                                                        0.0s
Bad:1
--------------------
   1 | >>> FRM alpine
   2 |
--------------------
ERROR: failed to build: failed to solve: dockerfile parse error on line 1: unknown instruction: FRM (did you mean FROM?)
[exit 1]
```

## `docker build -f Fail .`

```text
[+] Building 0.2s (5/5) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Fail                                                                                                             0.0s
 => => transferring dockerfile: 53B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.0s
 => [internal] load .dockerignore                                                                                                                          0.0s
 => => transferring context: 58B                                                                                                                           0.0s
 => CACHED [1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              0.0s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.0s
 => ERROR [2/2] RUN false                                                                                                                                  0.2s
------
 > [2/2] RUN false:
------
Fail:2
--------------------
   1 |     FROM alpine
   2 | >>> RUN false
   3 |
--------------------
ERROR: failed to build: failed to solve: process "/bin/sh -c false" did not complete successfully: exit code: 1
[exit 1]
```

## `docker build -f Miss .`

```text
[+] Building 0.0s (6/6) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Miss                                                                                                             0.0s
 => => transferring dockerfile: 62B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.0s
 => [internal] load .dockerignore                                                                                                                          0.0s
 => => transferring context: 58B                                                                                                                           0.0s
 => [internal] load build context                                                                                                                          0.0s
 => => transferring context: 2B                                                                                                                            0.0s
 => CANCELED [1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                            0.0s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.0s
 => ERROR [2/2] COPY missing.txt .                                                                                                                         0.0s
------
 > [2/2] COPY missing.txt .:
------
Miss:2
--------------------
   1 |     FROM alpine
   2 | >>> COPY missing.txt .
   3 |
--------------------
ERROR: failed to build: failed to solve: failed to compute cache key: failed to calculate checksum of ref zk1bpt8mbgglrnbumcon7saeu::5lwemo0h4q9skjrb31dhjmtd2:
"/missing.txt": not found
[exit 1]
```

## `docker run -d --name lim --memory 64m --cpus 0.5 --restart unless-stopped alpine sleep 100`

```text
468bcf42f7de0e707bba58f107203da71bc051e3c849120f946e4eb0f2611f13
[exit 0]
```

## `docker inspect --format "{{.HostConfig.Memory}} {{.HostConfig.RestartPolicy.Name}}" lim`

```text
67108864 unless-stopped
[exit 0]
```

## `docker diff lim`

```text
(no output)
[exit 0]
```

## `docker pause lim`

```text
lim
[exit 0]
```

## `docker ps`

```text
CONTAINER ID   IMAGE     COMMAND       CREATED                  STATUS                           PORTS     NAMES
468bcf42f7de   alpine    "sleep 100"   Less than a second ago   Up Less than a second (Paused)             lim
[exit 0]
```

## `docker unpause lim`

```text
lim
[exit 0]
```

## `docker rm -f lim`

```text
lim
[exit 0]
```

## `docker image prune -f`

```text
Total reclaimed space: 0B
[exit 0]
```

## `docker builder prune -f`

```text
ID                                              RECLAIMABLE     SIZE            LAST ACCESSED
y9fp70f4pia5o7zgrt34jdekg*                      true            4.096kB         1 second ago
yqulvbs7t1lx5cn3158aoj879*                      true    8.192kB         1 second ago
xp8ybzjeqgemofw94omaffduf*                      true    16.38kB         7 seconds ago
djn58ok4a6d6zw5uq3adwxguz*                      true    8.192kB         1 second ago
x79inrucm5mbljlfg28lmc7bo                       true    8.192kB         7 seconds ago
jmsizw3hsp10hru1e94i17bo9                       true    12.29kB         7 seconds ago
Total:  57.34kB
[exit 0]
```

## `docker compose version`

```text
Docker Compose version v5.8.1
[exit 0]
```

## `docker version`

```text
Client: Docker Engine - Community
 Version:           29.10.2
 API version:       1.57
 Go version:        go1.27.5
 Git commit:        57d3ebd
 Built:             Thu Dec 10 20:26:16 2026
 OS/Arch:           linux/amd64
 Context:           default

Server: Docker Engine - Community
 Engine:
  Version:          29.10.2
  API version:      1.57 (minimum version 1.40)
  Go version:       go1.27.5
  Git commit:       d47b472
  Built:            Thu Dec 10 20:26:36 2026
  OS/Arch:          linux/amd64
  Experimental:     false
 containerd:
  Version:          v2.4.3
  GitCommit:        4c315d1b6e22360ebab31214e9e4302f503988df
 runc:
  Version:          1.5.3
  GitCommit:        v1.5.3-0-g46365c62
 docker-init:
  Version:          0.19.0
  GitCommit:        de40ad0
[exit 0]
```

## `docker login -u x -p y`

```text
WARNING! Using --password via the CLI is insecure. Use --password-stdin.
Error response from daemon: Get "https://registry-1.docker.io/v2/": unauthorized: incorrect username or password
[exit 1]
```

## `docker search nginx --limit 3`

```text
NAME                              DESCRIPTION                                     STARS     OFFICIAL
nginx                             Official build of Nginx.                        21450     [OK]
nginx/nginx-ingress               NGINX and  NGINX Plus Ingress Controllers fo…   124
nginx/nginx-prometheus-exporter   NGINX Prometheus Exporter for NGINX and NGIN…   53
[exit 0]
```

## `docker context ls`

```text
NAME        DESCRIPTION                               DOCKER ENDPOINT               ERROR
default *   Current DOCKER_HOST based configuration   unix:///var/run/docker.sock
[exit 0]
```

## `docker swarm init --advertise-addr 127.0.0.1`

```text
Swarm initialized: current node (ypz2ar14uw2pe24lb3kothfmc) is now a manager.

To add a worker to this swarm, run the following command:

    docker swarm join --token SWMTKN-1-333ntvrn6140244ywo128jqgchnmrkjdtr5ii0h71j4hfejlld-7cfwhyyb3xobpynzeehuc41mt 127.0.0.1:2377

To add a manager to this swarm, run 'docker swarm join-token manager' and follow the instructions.
[exit 0]
```

## `docker service create --name s1 --replicas 2 nginx:alpine`

```text
n72647lrkhygvf8lwsmv1qll0
overall progress: 2 out of 2 tasks
1/2: running   [==================================================>]
2/2: running   [==================================================>]
verify: Service n72647lrkhygvf8lwsmv1qll0 converged
[exit 0]
```

## `docker service ls`

```text
ID             NAME      MODE         REPLICAS   IMAGE          PORTS
n72647lrkhyg   s1        replicated   2/2        nginx:alpine
[exit 0]
```

## `docker stack ls`

```text
NAME      SERVICES
[exit 0]
```

## `docker node ls`

```text
ID                            HOSTNAME   STATUS    AVAILABILITY   MANAGER STATUS   ENGINE VERSION
ypz2ar14uw2pe24lb3kothfmc *   vm         Ready     Active         Leader           29.10.2
[exit 0]
```

## `docker swarm leave --force`

```text
Node left the swarm.
[exit 0]
```
