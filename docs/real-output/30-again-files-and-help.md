# Real output: Building again, a file in the way, date and curl --help

Recorded on 2 January 2027 with Docker client and engine 29.10.2, in the codespace of this project, which has nothing else in it. The terminal was 160 columns wide, and 80 where the command says so. Read [README.md](README.md) first for the known oddities.

## What to take from it

- **Building again with the same tag** removes the old image at once. When the image has another name, it stays. `docker tag` by hand is different: it leaves the old image without a name.
- **A container that uses the old image goes on.** It runs, stops, starts again and can be looked into. `docker ps` shows the short ID of the image, and every command about that image says `No such image`. The image is not counted in `docker system df`, and nothing is left to prune.
- **`docker commit` of such a container** worked right after the build and failed after `docker image prune -a`, so it depends on what the engine has already cleaned up. The simulator does not do it.
- **A file where a folder should be** stops the build: `mkdir /app: not a directory`, and `lstat /app/src: not a directory` for `WORKDIR` of a folder below it.
- **`curl --help`** is another text in each version. The list of categories is fitted to the terminal.

## The files

`Dockerfile`:

```text
FROM alpine
COPY a.txt /a.txt
CMD ["sleep", "1000"]
```

`old.txt` holds the ID of the image as it was before the second build. `a.txt` was changed before each build that gives another ID, but not before the last two.

## `docker build -q -t web:1 .`

```text
sha256:06b0fb5e5ea472535cbff30bedb372998c5e6e1b1ecbe5795a7b6e68c2b29a94
[exit 0]
```

## `docker run -d --name keep web:1`

```text
999739158f9ff9c9dd09d02e73562bdc493f30458467e9a931aa36f06564b93c
[exit 0]
```

## `docker images`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE                ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:3.24          f59abe656b69         13MB         3.94MB
alpine:latest        deacde40308b       13.1MB         3.97MB
busybox:latest       850f8d5ddea5        6.8MB         2.23MB
golang:1.27-alpine   8a75a689dd0c        382MB         75.7MB
nginx:alpine         25a0ee122bb0        103MB         29.7MB
nginx:latest         d7651a0bea49        244MB         66.9MB
node:24-alpine       deb5d6677935        244MB         63.2MB
node:24-slim         57701ab7c5e9        333MB         83.9MB
postgres:17-alpine   84962f84a57f        439MB          121MB
postgres:latest      a3b48114862b        681MB          176MB
python:3.14-slim     6d1ef73b35eb        182MB           46MB
redis:alpine         7c001f908c1f        183MB         45.9MB
redis:latest         1a83f8503a70        225MB           61MB
ubuntu:24.04         541f4bc68ba6        119MB         31.7MB
ubuntu:latest        a8417def3fc3        163MB         45.9MB
web:1                06b0fb5e5ea4         13MB         3.88MB    U
[exit 0]
```

## `docker build -q -t web:1 .`

```text
sha256:95d3001cf2a32a040d3602021ce352562ad26468306bde54ab18880168776d7c
[exit 0]
```

## `docker images`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE                ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:3.24          f59abe656b69         13MB         3.94MB
alpine:latest        deacde40308b       13.1MB         3.97MB
busybox:latest       850f8d5ddea5        6.8MB         2.23MB
golang:1.27-alpine   8a75a689dd0c        382MB         75.7MB
nginx:alpine         25a0ee122bb0        103MB         29.7MB
nginx:latest         d7651a0bea49        244MB         66.9MB
node:24-alpine       deb5d6677935        244MB         63.2MB
node:24-slim         57701ab7c5e9        333MB         83.9MB
postgres:17-alpine   84962f84a57f        439MB          121MB
postgres:latest      a3b48114862b        681MB          176MB
python:3.14-slim     6d1ef73b35eb        182MB           46MB
redis:alpine         7c001f908c1f        183MB         45.9MB
redis:latest         1a83f8503a70        225MB           61MB
ubuntu:24.04         541f4bc68ba6        119MB         31.7MB
ubuntu:latest        a8417def3fc3        163MB         45.9MB
web:1                95d3001cf2a3         13MB         3.88MB
[exit 0]
```

## `docker images -a`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE                ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:3.24          f59abe656b69         13MB         3.94MB
alpine:latest        deacde40308b       13.1MB         3.97MB
busybox:latest       850f8d5ddea5        6.8MB         2.23MB
golang:1.27-alpine   8a75a689dd0c        382MB         75.7MB
nginx:alpine         25a0ee122bb0        103MB         29.7MB
nginx:latest         d7651a0bea49        244MB         66.9MB
node:24-alpine       deb5d6677935        244MB         63.2MB
node:24-slim         57701ab7c5e9        333MB         83.9MB
postgres:17-alpine   84962f84a57f        439MB          121MB
postgres:latest      a3b48114862b        681MB          176MB
python:3.14-slim     6d1ef73b35eb        182MB           46MB
redis:alpine         7c001f908c1f        183MB         45.9MB
redis:latest         1a83f8503a70        225MB           61MB
ubuntu:24.04         541f4bc68ba6        119MB         31.7MB
ubuntu:latest        a8417def3fc3        163MB         45.9MB
web:1                95d3001cf2a3         13MB         3.88MB
[exit 0]
```

## `docker images --filter dangling=true`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE   ID             DISK USAGE   CONTENT SIZE   EXTRA
[exit 0]
```

## `docker ps`

```text
CONTAINER ID   IMAGE          COMMAND        CREATED         STATUS        PORTS     NAMES
999739158f9f   06b0fb5e5ea4   "sleep 1000"   2 seconds ago   Up 1 second             keep
[exit 0]
```

## `docker ps --no-trunc`

```text
CONTAINER ID                                                       IMAGE                                                                     COMMAND        CREATED         STATUS         PORTS     NAMES
999739158f9ff9c9dd09d02e73562bdc493f30458467e9a931aa36f06564b93c   sha256:06b0fb5e5ea472535cbff30bedb372998c5e6e1b1ecbe5795a7b6e68c2b29a94   "sleep 1000"   2 seconds ago   Up 2 seconds             keep
[exit 0]
```

## `docker inspect keep --format '{{.Image}} {{.Config.Image}}'`

```text
sha256:06b0fb5e5ea472535cbff30bedb372998c5e6e1b1ecbe5795a7b6e68c2b29a94 web:1
[exit 0]
```

## `docker image inspect $(cat old.txt)`

```text
[]
Error response from daemon: No such image: sha256:06b0fb5e5ea472535cbff30bedb372998c5e6e1b1ecbe5795a7b6e68c2b29a94
[exit 1]
```

## `docker history $(cat old.txt)`

```text
Error response from daemon: No such image: sha256:06b0fb5e5ea472535cbff30bedb372998c5e6e1b1ecbe5795a7b6e68c2b29a94
[exit 1]
```

## `docker run --rm $(cat old.txt) cat /a.txt`

```text
docker: Error response from daemon: No such image: sha256:06b0fb5e5ea472535cbff30bedb372998c5e6e1b1ecbe5795a7b6e68c2b29a94

Run 'docker run --help' for more information
[exit 125]
```

## `docker tag $(cat old.txt) saved:1`

```text
Error response from daemon: No such image: sha256:06b0fb5e5ea472535cbff30bedb372998c5e6e1b1ecbe5795a7b6e68c2b29a94
[exit 1]
```

## `docker rmi $(cat old.txt)`

```text
Error response from daemon: No such image: sha256:06b0fb5e5ea472535cbff30bedb372998c5e6e1b1ecbe5795a7b6e68c2b29a94
[exit 1]
```

## `docker exec keep cat /a.txt`

```text
one
[exit 0]
```

## `docker exec keep touch /new.txt`

```text
(no output)
[exit 0]
```

## `docker diff keep`

```text
A /new.txt
[exit 0]
```

## `docker cp keep:/a.txt copy.txt`

```text
Successfully copied 4B (transferred 2.05kB) to /home/student/app/copy.txt
[exit 0]
```

## `docker logs keep`

```text
(no output)
[exit 0]
```

## `docker image prune -f`

```text
Total reclaimed space: 0B
[exit 0]
```

## `docker image prune -a -f`

```text
Deleted Images:
untagged: postgres:latest
deleted: sha256:a3b48114862b375a73475637947e96ac529f8833eb805f85e9b3c7257e5f03e8
deleted: sha256:d455254c50c665d80688ad9e17f061fcb1ce9c317a213ef8a3816022f10efd81
deleted: sha256:5749de7593762f0e2574b99390d161bcb7e16139c1d126bbf4388dd0bac0c79b
untagged: python:3.14-slim
deleted: sha256:6d1ef73b35eb9aa9e2e268517bc82e2e8ec7a74dbac397b46c70b020331084d0
deleted: sha256:8548aabd3961a19911cca28aabb3791b9301a018a99af27e5105b49db1b15b12
deleted: sha256:c3cdc3bdf93e349410502e9e1b4f112ab50c7afb34556722b10d3163080533e8
untagged: golang:1.27-alpine
deleted: sha256:8a75a689dd0c842764e6df05ff6d8a06fd2c2824f3668352f747bef28e6b39fa
deleted: sha256:bb0124fdd77229d64a02467c0767f5b4f5909e3a16698c50044e5c9c972eddc5
deleted: sha256:43aaca290313ebd8eaef675f4521b2df7abe28d6db5dd3f8769075b10a1cfce0
untagged: node:24-alpine
deleted: sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
deleted: sha256:315dfd2667ee8871f17e3ff68ceb3712a85c42f50356853103d1d341e7b5fb70
deleted: sha256:23ce4c0fe947d11d72fddcccd28428000c854a8acadef95d3e4c3c68d8225ca1
untagged: ubuntu:24.04
deleted: sha256:541f4bc68ba6724c7bbf055e3f8e9fd1be134f690a5521a22e7904249ed82f09
deleted: sha256:2cdbdced2e493da98397988c0b9d4da21e8d4e4294a9bda51ee17d2df95e246a
deleted: sha256:c06e6bc7799d269fbcdfec7705b38fd4ec7539865a2abc8e78560bb775f691c3
untagged: nginx:latest
deleted: sha256:d7651a0bea498cc758e97b83fd83bfd43971169f4a5ef8009ccda1cec48813e7
deleted: sha256:144b24fd704def7924df78fac0fc838b95c576bdf332d36884b285eca2a010ad
deleted: sha256:912af3c9c9073ec9f3f1dc45c7eda0c3ee21a862a87c52d4dc5260e049b6ee6c
untagged: postgres:17-alpine
deleted: sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325
deleted: sha256:a14efa697bb582f59212a4f2005ba9429e8d5d1211c0473420c5355b81413006
deleted: sha256:d8a028afd952435ee6b6da7b9a59c303dab8be50670b0241a4e776f072f7adfe
untagged: ubuntu:latest
deleted: sha256:a8417def3fc37c2d8cf513fe69ef871d415a45a27847779fae461c5047710edd
deleted: sha256:59ece4bf6b7ecc5850550e13c2703fd252715fa4b0108bddb402651f68274c4c
deleted: sha256:18607bf17d6139450ce4798af944cffff4914c349e3f950b015091d1e3eba6bb
untagged: busybox:latest
deleted: sha256:850f8d5ddea5167d5818f023fbbf809d9dcffc9d3c844e597e26b27b401ab7d5
deleted: sha256:60b3536cdae28c42a469bc8291dbedbf721fee7507b4ddb0f6e1b8a79e88e339
deleted: sha256:1acb596b865307322cc4686749b129381103dc5ad6137878be5d8f51d7683469
untagged: redis:alpine
deleted: sha256:7c001f908c1ff6b7cb87fabf75dce17abea4de0f4a4a1e26d94a43a7c2a4ddb2
deleted: sha256:784c64a831a6005c2f37c2a3442beb9713360aa91f4c8c89e85af2a0e8428c1d
deleted: sha256:6ea2b218b52eb9da58909cd95a8e8ea240bee1eeac64b9f9554fc755dda9a2fa
untagged: redis:latest
deleted: sha256:1a83f8503a70bf0197c8a1dbf96a12ade5954714e9170955cc6e9159431b7a71
deleted: sha256:2b35f3c18edf60c6c7ba74d3f1515c2bd975b1b7b67222d6f248f63bb123da7a
deleted: sha256:8695b239f96f136181bcf55e3ce0bd2c11fd6ad23bf772699b6b65777ac30373
untagged: alpine:3.24
deleted: sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf
deleted: sha256:0f49f331d9212aff11b932863be4eb01cdf962969aa86dab7d1ee21ac6f5f52b
deleted: sha256:7d08e6cd44b4e0c144e32a527544890794b73795ad1e8d60bfd8578e3eccf79d
untagged: alpine:latest
untagged: nginx:alpine
deleted: sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8
deleted: sha256:fce2b71d84902b403d4049ba71a7d04131a6f22e9d3229bca6bbd9e9bb367b3e
deleted: sha256:a0ec32abb9f43888bf6f581c11464ca7d4eb3a6fd07f0cbb884605614793cee1
untagged: node:24-slim
deleted: sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202
deleted: sha256:1e2a191da7ef812346099744c3eabe9206ad21fdde53e9c2f5d2eaa76aeb60e0
deleted: sha256:4d4ffd7c78414c3018624f8b47ec8b89465cf2a49a53a1c76f9a46d717d8c514

Total reclaimed space: 2.914GB
[exit 0]
```

## `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          1         0         13.01MB   13.01MB (99%)
Containers      1         1         4.096kB   0B (0%)
Local Volumes   0         0         0B        0B
Build Cache     6         0         3.911MB   28.78kB
[exit 0]
```

## `docker system df -v`

```text
Images space usage:

REPOSITORY   TAG       IMAGE ID       CREATED         SIZE      SHARED SIZE   UNIQUE SIZE   CONTAINERS
web          1         95d3001cf2a3   5 seconds ago   13MB      0B            13.01MB       0

Containers space usage:

CONTAINER ID   IMAGE          COMMAND        LOCAL VOLUMES   SIZE      CREATED         STATUS         NAMES
999739158f9f   06b0fb5e5ea4   "sleep 1000"   0               4.1kB     6 seconds ago   Up 5 seconds   keep

Local Volumes space usage:

VOLUME NAME   LINKS     SIZE

Build cache usage: 3.911MB

CACHE ID       CACHE TYPE     SIZE      CREATED         LAST USED       USAGE     SHARED
jygr4nh2j4f1   regular        8.3kB     5 seconds ago   5 seconds ago   1         false
qusec5su7w6n   source.local   8.19kB    5 seconds ago   3 seconds ago   2         false
eafxuhw5vscp   source.local   4.1kB     5 seconds ago   3 seconds ago   2         false
68klsgfryxi4   regular        3.87MB    5 seconds ago   3 seconds ago   2         true
7ty1ilz3i67j   source.local   8.19kB    5 seconds ago   3 seconds ago   2         false
w8zlvn57pyo0   regular        8.3kB     4 seconds ago   3 seconds ago   1         true
[exit 0]
```

## `docker ps --filter ancestor=web:1`

```text
CONTAINER ID   IMAGE     COMMAND   CREATED   STATUS    PORTS     NAMES
[exit 0]
```

## `docker ps --filter ancestor=$(cat old.txt)`

```text
CONTAINER ID   IMAGE     COMMAND   CREATED   STATUS    PORTS     NAMES
[exit 0]
```

## `docker ps -s`

```text
CONTAINER ID   IMAGE          COMMAND        CREATED         STATUS         PORTS     NAMES     SIZE
999739158f9f   06b0fb5e5ea4   "sleep 1000"   6 seconds ago   Up 5 seconds             keep      4.1kB (virtual 9.15MB)
[exit 0]
```

## `docker restart -t 0 keep`

```text
keep
[exit 0]
```

## `docker stop -t 0 keep`

```text
keep
[exit 0]
```

## `docker start keep`

```text
keep
[exit 0]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE          COMMAND        CREATED         STATUS                  PORTS     NAMES
999739158f9f   06b0fb5e5ea4   "sleep 1000"   7 seconds ago   Up Less than a second             keep
[exit 0]
```

## `docker commit keep snap:1`

```text
Error response from daemon: NotFound: content digest sha256:0cb0048410fafd56e8ec959a2bb2881d06757b3eae989c046de2e699f1f64d19: not found
[exit 1]
```

## `docker history snap:1`

```text
Error response from daemon: No such image: snap:1
[exit 1]
```

## `docker run --rm snap:1 cat /a.txt`

```text
Unable to find image 'snap:1' locally
docker: Error response from daemon: pull access denied for snap, repository does not exist or may require 'docker login'

Run 'docker run --help' for more information
[exit 125]
```

## `docker rmi snap:1`

```text
Error response from daemon: No such image: snap:1
[exit 1]
```

## `docker rm -f keep`

```text
keep
[exit 0]
```

## `docker images -a`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE   ID             DISK USAGE   CONTENT SIZE   EXTRA
web:1   95d3001cf2a3         13MB         3.88MB
[exit 0]
```

## `docker run --name ended web:1 true`

```text
(no output)
[exit 0]
```

## `docker build -q -t web:1 .`

```text
sha256:d05bd07aeff24d2e7e3e21583c82a2704708cc5a811c1da0ec3ab6af67c411d1
[exit 0]
```

## `docker images -a`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE   ID             DISK USAGE   CONTENT SIZE   EXTRA
web:1   d05bd07aeff2         13MB         3.88MB
[exit 0]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE          COMMAND   CREATED         STATUS                    PORTS     NAMES
84706a7109df   95d3001cf2a3   "true"    2 seconds ago   Exited (0) 1 second ago             ended
[exit 0]
```

## `docker start ended`

```text
ended
[exit 0]
```

## `docker container prune -f`

```text
Deleted Containers:
84706a7109df475d5a1ba466c16d1390ba2f34b1bfcac47f6815b14729fd841d

Total reclaimed space: 4.096kB
[exit 0]
```

## `docker build -q -t web:1 .`

```text
sha256:3d7dc43dfe3f05685ecc56034799e4e960fe83d0c80a3062900ed3280522bdff
[exit 0]
```

## `docker build -q -t web:1 .`

```text
sha256:8a4a926cb7467a90ee3f9003a7833aed52aa083342f5b409e0f452a3cdc94e57
[exit 0]
```

## `docker images -a`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE   ID             DISK USAGE   CONTENT SIZE   EXTRA
web:1   8a4a926cb746         13MB         3.88MB
[exit 0]
```

## `docker images -a`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE   ID             DISK USAGE   CONTENT SIZE   EXTRA
web:1   8a4a926cb746         13MB         3.88MB
[exit 0]
```

## `cat FileThenWorkdir; docker build --progress=plain -t filethenworkdir -f FileThenWorkdir .`

```text
FROM alpine
COPY server.js /app
WORKDIR /app
#0 building with "default" instance using docker driver

#1 [internal] load build definition from FileThenWorkdir
#1 transferring dockerfile: 87B done
#1 DONE 0.0s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.3s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.0s

#4 [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.0s done
#4 CACHED

#5 [internal] load build context
#5 transferring context: 54B done
#5 DONE 0.0s

#6 [2/3] COPY server.js /app
#6 DONE 0.0s

#7 [3/3] WORKDIR /app
#7 ERROR: mkdir /app: not a directory
------
 > [3/3] WORKDIR /app:
------
FileThenWorkdir:3
--------------------
   1 |     FROM alpine
   2 |     COPY server.js /app
   3 | >>> WORKDIR /app
   4 |
--------------------
ERROR: failed to build: failed to solve: mkdir /app: not a directory
[exit 1]
```

## `cat FileThenMore; docker build --progress=plain -t filethenmore -f FileThenMore .`

```text
FROM alpine
COPY server.js /app
WORKDIR /app
RUN ls
CMD ["ls"]
#0 building with "default" instance using docker driver

#1 [internal] load build definition from FileThenMore
#1 transferring dockerfile: 102B done
#1 DONE 0.0s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.3s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.0s

#4 [1/4] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.0s done
#4 DONE 0.0s

#5 [internal] load build context
#5 transferring context: 30B done
#5 DONE 0.0s

#6 [2/4] COPY server.js /app
#6 CACHED

#7 [3/4] WORKDIR /app
#7 ERROR: mkdir /app: not a directory
------
 > [3/4] WORKDIR /app:
------
FileThenMore:3
--------------------
   1 |     FROM alpine
   2 |     COPY server.js /app
   3 | >>> WORKDIR /app
   4 |     RUN ls
   5 |     CMD ["ls"]
--------------------
ERROR: failed to build: failed to solve: mkdir /app: not a directory
[exit 1]
```

## `cat FileThenBelow; docker build --progress=plain -t filethenbelow -f FileThenBelow .`

```text
FROM alpine
COPY server.js /app
WORKDIR /app/src
#0 building with "default" instance using docker driver

#1 [internal] load build definition from FileThenBelow
#1 transferring dockerfile: 89B done
#1 DONE 0.0s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.3s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.0s

#4 [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.0s done
#4 DONE 0.0s

#5 [internal] load build context
#5 transferring context: 30B done
#5 DONE 0.0s

#6 [2/3] COPY server.js /app
#6 CACHED

#7 [3/3] WORKDIR /app/src
#7 ERROR: lstat /app/src: not a directory
------
 > [3/3] WORKDIR /app/src:
------
FileThenBelow:3
--------------------
   1 |     FROM alpine
   2 |     COPY server.js /app
   3 | >>> WORKDIR /app/src
   4 |
--------------------
ERROR: failed to build: failed to solve: lstat /app/src: not a directory
[exit 1]
```

## `cat FileThenCopy; docker build --progress=plain -t filethencopy -f FileThenCopy .`

```text
FROM alpine
COPY server.js /app
COPY a.txt /app/
#0 building with "default" instance using docker driver

#1 [internal] load build definition from FileThenCopy
#1 transferring dockerfile: 88B done
#1 DONE 0.0s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.3s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.0s

#4 [internal] load build context
#4 transferring context: 66B done
#4 DONE 0.0s

#5 [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#5 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.0s done
#5 DONE 0.0s

#6 [2/3] COPY server.js /app
#6 CACHED

#7 [3/3] COPY a.txt /app/
#7 ERROR: mkdir /app: not a directory
------
 > [3/3] COPY a.txt /app/:
------
FileThenCopy:3
--------------------
   1 |     FROM alpine
   2 |     COPY server.js /app
   3 | >>> COPY a.txt /app/
   4 |
--------------------
ERROR: failed to build: failed to solve: mkdir /app: not a directory
[exit 1]
```

## `cat FileThenInside; docker build --progress=plain -t filetheninside -f FileThenInside .`

```text
FROM alpine
COPY server.js /app
COPY a.txt /app/a.txt
#0 building with "default" instance using docker driver

#1 [internal] load build definition from FileThenInside
#1 transferring dockerfile: 95B done
#1 DONE 0.0s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.3s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.0s

#4 [internal] load build context
#4 transferring context: 54B done
#4 DONE 0.0s

#5 [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#5 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.0s done
#5 DONE 0.0s

#6 [2/3] COPY server.js /app
#6 CACHED

#7 [3/3] COPY a.txt /app/a.txt
#7 ERROR: mkdir /app: not a directory
------
 > [3/3] COPY a.txt /app/a.txt:
------
FileThenInside:3
--------------------
   1 |     FROM alpine
   2 |     COPY server.js /app
   3 | >>> COPY a.txt /app/a.txt
   4 |
--------------------
ERROR: failed to build: failed to solve: mkdir /app: not a directory
[exit 1]
```

## `cat FileThenRun; docker build --progress=plain -t filethenrun -f FileThenRun .`

```text
FROM alpine
COPY server.js /app
RUN ls -l /app
#0 building with "default" instance using docker driver

#1 [internal] load build definition from FileThenRun
#1 transferring dockerfile: 85B done
#1 DONE 0.0s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.3s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.0s

#4 [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.0s done
#4 DONE 0.0s

#5 [internal] load build context
#5 transferring context: 30B done
#5 DONE 0.0s

#6 [2/3] COPY server.js /app
#6 CACHED

#7 [3/3] RUN ls -l /app
#7 0.177 -rw-r--rw-    1 root     root            18 Jan  2 11:25 /app
#7 DONE 0.2s

#8 exporting to image
#8 exporting layers 0.1s done
#8 exporting manifest sha256:ed5c65494a7df06c2d38221a525d5d9537b9027e8209192c78efaf6d02bb4a2f done
#8 exporting config sha256:0bbe9979f2ad0ec36a34d318d312ac2e3b694291c940f3b4fb9cb42faa308a0f 0.0s done
#8 exporting attestation manifest sha256:775214717d0a7e8b66d5e96260257a33cffb42f5dfe1f0c63bff4a5676a4a141 0.0s done
#8 exporting manifest list sha256:8f16bdc29462d6c07e6076088b96f206d61f56481b34b70c2d6291f04cd61b7d 0.0s done
#8 naming to docker.io/library/filethenrun:latest done
#8 unpacking to docker.io/library/filethenrun:latest 0.0s done
#8 DONE 0.2s
[exit 0]
```

## `cat WorkdirFile; docker build --progress=plain -t workdirfile -f WorkdirFile .`

```text
FROM alpine
WORKDIR /etc/passwd
#0 building with "default" instance using docker driver

#1 [internal] load build definition from WorkdirFile
#1 transferring dockerfile: 70B done
#1 DONE 0.0s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.3s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.0s

#4 [1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.0s done
#4 CACHED

#5 [2/2] WORKDIR /etc/passwd
#5 ERROR: mkdir /etc/passwd: not a directory
------
 > [2/2] WORKDIR /etc/passwd:
------
WorkdirFile:2
--------------------
   1 |     FROM alpine
   2 | >>> WORKDIR /etc/passwd
   3 |
--------------------
ERROR: failed to build: failed to solve: mkdir /etc/passwd: not a directory
[exit 1]
```

## `cat FileEnvWorkdir; docker build --progress=plain -t fileenvworkdir -f FileEnvWorkdir .`

```text
FROM alpine
COPY server.js /app
ENV A=1
WORKDIR /app
RUN ls
#0 building with "default" instance using docker driver

#1 [internal] load build definition from FileEnvWorkdir
#1 transferring dockerfile: 101B done
#1 DONE 0.0s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.3s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.0s

#4 [1/4] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.0s done
#4 DONE 0.0s

#5 [internal] load build context
#5 transferring context: 30B done
#5 DONE 0.0s

#6 [2/4] COPY server.js /app
#6 CACHED

#7 [3/4] WORKDIR /app
#7 ERROR: mkdir /app: not a directory
------
 > [3/4] WORKDIR /app:
------
FileEnvWorkdir:4
--------------------
   2 |     COPY server.js /app
   3 |     ENV A=1
   4 | >>> WORKDIR /app
   5 |     RUN ls
   6 |
--------------------
ERROR: failed to build: failed to solve: mkdir /app: not a directory
[exit 1]
```

## `cat FileThenDeep; docker build --progress=plain -f FileThenDeep .`

```text
FROM alpine
COPY server.js /app
COPY a.txt /app/b/c.txt
#0 building with "default" instance using docker driver

#1 [internal] load build definition from FileThenDeep
#1 transferring dockerfile: 95B done
#1 DONE 0.0s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.0s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.0s

#4 [internal] load build context
#4 transferring context: 82B done
#4 DONE 0.0s

#5 [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#5 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.0s done
#5 CACHED

#6 [2/3] COPY server.js /app
#6 DONE 0.0s

#7 [3/3] COPY a.txt /app/b/c.txt
#7 ERROR: lstat /app/b: not a directory
------
 > [3/3] COPY a.txt /app/b/c.txt:
------
FileThenDeep:3
--------------------
   1 |     FROM alpine
   2 |     COPY server.js /app
   3 | >>> COPY a.txt /app/b/c.txt
   4 |
--------------------
ERROR: failed to build: failed to solve: lstat /app/b: not a directory
[exit 1]
```

## `cat FileThenDeeper; docker build --progress=plain -f FileThenDeeper .`

```text
FROM alpine
COPY server.js /app
COPY a.txt /app/b/c/d.txt
#0 building with "default" instance using docker driver

#1 [internal] load build definition from FileThenDeeper
#1 transferring dockerfile: 99B done
#1 DONE 0.0s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.0s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.0s

#4 [internal] load build context
#4 transferring context: 54B done
#4 DONE 0.0s

#5 [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#5 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.0s done
#5 DONE 0.0s

#6 [2/3] COPY server.js /app
#6 CACHED

#7 [3/3] COPY a.txt /app/b/c/d.txt
#7 ERROR: lstat /app/b: not a directory
------
 > [3/3] COPY a.txt /app/b/c/d.txt:
------
FileThenDeeper:3
--------------------
   1 |     FROM alpine
   2 |     COPY server.js /app
   3 | >>> COPY a.txt /app/b/c/d.txt
   4 |
--------------------
ERROR: failed to build: failed to solve: lstat /app/b: not a directory
[exit 1]
```

## `cat FileThenFolder; docker build --progress=plain -f FileThenFolder .`

```text
FROM alpine
COPY server.js /app
COPY src /app
#0 building with "default" instance using docker driver

#1 [internal] load build definition from FileThenFolder
#1 transferring dockerfile: 87B done
#1 DONE 0.0s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.0s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.0s

#4 [internal] load build context
#4 transferring context: 151B done
#4 DONE 0.0s

#5 [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#5 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.0s done
#5 DONE 0.0s

#6 [2/3] COPY server.js /app
#6 CACHED

#7 [3/3] COPY src /app
#7 ERROR: cannot copy to non-directory: /var/lib/docker/buildkit/containerd-overlayfs/cachemounts/buildkit1843450652/app
------
 > [3/3] COPY src /app:
------
FileThenFolder:3
--------------------
   1 |     FROM alpine
   2 |     COPY server.js /app
   3 | >>> COPY src /app
   4 |
--------------------
ERROR: failed to build: failed to solve: cannot copy to non-directory: /var/lib/docker/buildkit/containerd-overlayfs/cachemounts/buildkit1843450652/app
[exit 1]
```

## `cat FileThenFolderBelow; docker build --progress=plain -f FileThenFolderBelow .`

```text
FROM alpine
COPY server.js /app
COPY src /app/src
#0 building with "default" instance using docker driver

#1 [internal] load build definition from FileThenFolderBelow
#1 transferring dockerfile: 96B done
#1 DONE 0.0s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.0s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.0s

#4 [internal] load build context
#4 transferring context: 139B done
#4 DONE 0.0s

#5 [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#5 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.0s done
#5 DONE 0.0s

#6 [2/3] COPY server.js /app
#6 CACHED

#7 [3/3] COPY src /app/src
#7 ERROR: mkdir /app: not a directory
------
 > [3/3] COPY src /app/src:
------
FileThenFolderBelow:3
--------------------
   1 |     FROM alpine
   2 |     COPY server.js /app
   3 | >>> COPY src /app/src
   4 |
--------------------
ERROR: failed to build: failed to solve: mkdir /app: not a directory
[exit 1]
```

## `cat FileThenDeepWorkdir; docker build --progress=plain -f FileThenDeepWorkdir .`

```text
FROM alpine
COPY server.js /app
WORKDIR /app/b/c
#0 building with "default" instance using docker driver

#1 [internal] load build definition from FileThenDeepWorkdir
#1 transferring dockerfile: 95B done
#1 DONE 0.0s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.0s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.0s

#4 [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.0s done
#4 DONE 0.0s

#5 [internal] load build context
#5 transferring context: 30B done
#5 DONE 0.0s

#6 [2/3] COPY server.js /app
#6 CACHED

#7 [3/3] WORKDIR /app/b/c
#7 ERROR: lstat /app/b: not a directory
------
 > [3/3] WORKDIR /app/b/c:
------
FileThenDeepWorkdir:3
--------------------
   1 |     FROM alpine
   2 |     COPY server.js /app
   3 | >>> WORKDIR /app/b/c
   4 |
--------------------
ERROR: failed to build: failed to solve: lstat /app/b: not a directory
[exit 1]
```

## `cat FileThenTwo; docker build --progress=plain -f FileThenTwo .`

```text
FROM alpine
COPY server.js /app
COPY a.txt server.js /app
#0 building with "default" instance using docker driver

#1 [internal] load build definition from FileThenTwo
#1 transferring dockerfile: 96B done
#1 DONE 0.0s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.0s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.0s

#4 [internal] load build context
#4 transferring context: 65B done
#4 DONE 0.0s

#5 [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#5 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.0s done
#5 DONE 0.0s

#6 [2/3] COPY server.js /app
#6 CACHED

#7 [3/3] COPY a.txt server.js /app
#7 DONE 0.0s

#8 exporting to image
#8 exporting layers 0.1s done
#8 exporting manifest sha256:b3d40022fd3a3504e9088e05d10f40d1a6168a80861e1bbcee88fa40ca968c81 0.0s done
#8 exporting config sha256:2c40c63c2170f7ea1d8addc19ffe8abbed0db281e00eacaa09ef4cf8df677db1 done
#8 exporting attestation manifest sha256:8a987331a07638b3fca5fa32a961536ce5152e62e6c26cea00745b159d9ac7da 0.0s done
#8 exporting manifest list sha256:04a26762067cbead331cf0bb243c8d29ff713f3d4a13d2f872538021137cb213 done
#8 naming to moby-dangling@sha256:04a26762067cbead331cf0bb243c8d29ff713f3d4a13d2f872538021137cb213 done
#8 unpacking to moby-dangling@sha256:04a26762067cbead331cf0bb243c8d29ff713f3d4a13d2f872538021137cb213 0.0s done
#8 DONE 0.2s
[exit 0]
```

## By hand: another name, and a commit

A new start with the same Dockerfile.

## `docker build --progress=plain -t web:1 .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Dockerfile
#1 transferring dockerfile: 89B done
#1 DONE 0.0s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.0s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.0s

#4 [internal] load build context
#4 transferring context: 38B done
#4 DONE 0.0s

#5 [1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#5 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.0s done
#5 DONE 0.0s

#6 [2/2] COPY a.txt /a.txt
#6 DONE 2.9s

#7 exporting to image
#7 exporting layers 0.1s done
#7 exporting manifest sha256:619164126b8152ee9a177f994c43b55b7a5b14cc1409af27e768761443dd0429 0.0s done
#7 exporting config sha256:ab46f0b90d381ee946a8a0a596169001c0b9d5a006b23c73e48a8b212452f30b
#7 exporting config sha256:ab46f0b90d381ee946a8a0a596169001c0b9d5a006b23c73e48a8b212452f30b 0.0s done
#7 exporting attestation manifest sha256:8efa7fcc2fb3c76696d61f9d23034027078f7a4980e3ed9d32ed2241916a1526 0.0s done
#7 exporting manifest list sha256:e40b24584461df3bf6102fddff63cb4163775848d499b90d0889c1e859e5db5e 0.0s done
#7 naming to docker.io/library/web:1 done
#7 unpacking to docker.io/library/web:1 0.0s done
#7 DONE 0.2s
[exit 0]
```

## `docker run -d --name keep web:1`

```text
e1c86399d8b1a5a388e50be72fe185734cf2c0f5ca412532d15d3839547feffb
[exit 0]
```

## `docker build -q -t web:1 .`

```text
sha256:53aac4d8b3de29a6bddef4fd6e4dc0d1a21d76a7f667aaa79555dc733c45c483
[exit 0]
```

## `docker commit keep snap:1`

```text
sha256:c6297fdff1363c6ccffbef0ed166b2e35601d0b56f2eecfe18925cc23f9216e2
[exit 0]
```

## `docker tag alpine web:1`

```text
(no output)
[exit 0]
```

## `docker images -a --filter reference=web --filter reference=alpine`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE           ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:3.24     f59abe656b69         13MB         3.94MB
alpine:latest   deacde40308b       13.1MB         3.97MB
web:1           deacde40308b       13.1MB         3.97MB
[exit 0]
```

## `docker images --filter dangling=true`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE        ID             DISK USAGE   CONTENT SIZE   EXTRA
<untagged>   53aac4d8b3de         13MB         3.88MB
[exit 0]
```

## `docker run --rm alpine date`

```text
Sat Jan  2 11:27:32 UTC 2027
[exit 0]
```

## `docker run --rm busybox date`

```text
Sat Jan  2 11:27:33 UTC 2027
[exit 0]
```

## `docker run --rm ubuntu date`

```text
Sat Jan  2 11:27:33 UTC 2027
[exit 0]
```

## `docker run --rm node:24-slim date`

```text
Sat Jan  2 11:27:33 UTC 2027
[exit 0]
```

## `docker run --rm alpine date -u`

```text
Sat Jan  2 11:27:34 UTC 2027
[exit 0]
```

## `docker run --rm ubuntu date -u`

```text
Sat Jan  2 11:27:34 UTC 2027
[exit 0]
```

## `docker run --rm alpine date +%Y`

```text
2027
[exit 0]
```

## `docker run --rm ubuntu date +%Y`

```text
2027
[exit 0]
```

## `docker run --rm --entrypoint cat alpine /etc/os-release`

```text
NAME="Alpine Linux"
ID=alpine
VERSION_ID=3.25.1
PRETTY_NAME="Alpine Linux v3.25"
HOME_URL="https://alpinelinux.org/"
BUG_REPORT_URL="https://gitlab.alpinelinux.org/alpine/aports/-/issues"
[exit 0]
```

## `docker run --rm --entrypoint ls alpine -l /etc/os-release /usr/lib/os-release`

```text
lrwxrwxrwx    1 root     root            21 Dec 15 11:44 /etc/os-release -> ../usr/lib/os-release
-rw-r--r--    1 root     root           188 Dec 15 11:42 /usr/lib/os-release
[exit 0]
```

## `docker run --rm --entrypoint cat alpine:3.24 /etc/os-release`

```text
NAME="Alpine Linux"
ID=alpine
VERSION_ID=3.24.4
PRETTY_NAME="Alpine Linux v3.24"
HOME_URL="https://alpinelinux.org/"
BUG_REPORT_URL="https://gitlab.alpinelinux.org/alpine/aports/-/issues"
[exit 0]
```

## `docker run --rm --entrypoint ls alpine:3.24 -l /etc/os-release /usr/lib/os-release`

```text
lrwxrwxrwx    1 root     root            21 Nov  5 09:19 /etc/os-release -> ../usr/lib/os-release
-rw-r--r--    1 root     root           188 Nov  5 09:17 /usr/lib/os-release
[exit 0]
```

## `docker run --rm --entrypoint cat busybox /etc/os-release`

```text
cat: can't open '/etc/os-release': No such file or directory
[exit 1]
```

## `docker run --rm --entrypoint ls busybox -l /etc/os-release /usr/lib/os-release`

```text
ls: /etc/os-release: No such file or directory
ls: /usr/lib/os-release: No such file or directory
[exit 1]
```

## `docker run --rm --entrypoint cat ubuntu:24.04 /etc/os-release`

```text
PRETTY_NAME="Ubuntu 24.04.5 LTS"
NAME="Ubuntu"
VERSION_ID="24.04"
VERSION="24.04.5 LTS (Noble Numbat)"
VERSION_CODENAME=noble
ID=ubuntu
ID_LIKE=debian
HOME_URL="https://www.ubuntu.com/"
SUPPORT_URL="https://help.ubuntu.com/"
BUG_REPORT_URL="https://bugs.launchpad.net/ubuntu/"
PRIVACY_POLICY_URL="https://www.ubuntu.com/legal/terms-and-policies/privacy-policy"
UBUNTU_CODENAME=noble
LOGO=ubuntu-logo
[exit 0]
```

## `docker run --rm --entrypoint ls ubuntu:24.04 -l /etc/os-release /usr/lib/os-release`

```text
lrwxrwxrwx 1 root root  21 Sep  6 14:29 /etc/os-release -> ../usr/lib/os-release
-rw-r--r-- 1 root root 400 Sep  6 14:29 /usr/lib/os-release
[exit 0]
```

## `docker run --rm --entrypoint cat ubuntu /etc/os-release`

```text
PRETTY_NAME="Ubuntu 26.04.1 LTS"
NAME="Ubuntu"
VERSION_ID="26.04"
VERSION="26.04.1 LTS (Resolute Raccoon)"
VERSION_CODENAME=resolute
ID=ubuntu
ID_LIKE=debian
HOME_URL="https://www.ubuntu.com/"
SUPPORT_URL="https://help.ubuntu.com/"
BUG_REPORT_URL="https://bugs.launchpad.net/ubuntu/"
PRIVACY_POLICY_URL="https://www.ubuntu.com/legal/terms-and-policies/privacy-policy"
UBUNTU_CODENAME=resolute
LOGO=ubuntu-logo
[exit 0]
```

## `docker run --rm --entrypoint ls ubuntu -l /etc/os-release /usr/lib/os-release`

```text
lrwxrwxrwx 1 root root  21 Oct 16 08:37 /etc/os-release -> ../usr/lib/os-release
-rw-r--r-- 1 root root 410 Oct 16 08:37 /usr/lib/os-release
[exit 0]
```

## `docker run --rm --entrypoint cat nginx:alpine /etc/os-release`

```text
NAME="Alpine Linux"
ID=alpine
VERSION_ID=3.24.4
PRETTY_NAME="Alpine Linux v3.24"
HOME_URL="https://alpinelinux.org/"
BUG_REPORT_URL="https://gitlab.alpinelinux.org/alpine/aports/-/issues"
[exit 0]
```

## `docker run --rm --entrypoint ls nginx:alpine -l /etc/os-release /usr/lib/os-release`

```text
lrwxrwxrwx    1 root     root            21 Nov  5 09:19 /etc/os-release -> ../usr/lib/os-release
-rw-r--r--    1 root     root           188 Nov  5 09:17 /usr/lib/os-release
[exit 0]
```

## `docker run --rm --entrypoint cat nginx:latest /etc/os-release`

```text
PRETTY_NAME="Debian GNU/Linux 13 (trixie)"
NAME="Debian GNU/Linux"
VERSION_ID="13"
VERSION="13 (trixie)"
VERSION_CODENAME=trixie
DEBIAN_VERSION_FULL=13.8
ID=debian
HOME_URL="https://www.debian.org/"
SUPPORT_URL="https://www.debian.org/support"
BUG_REPORT_URL="https://bugs.debian.org/"
[exit 0]
```

## `docker run --rm --entrypoint ls nginx:latest -l /etc/os-release /usr/lib/os-release`

```text
lrwxrwxrwx 1 root root  21 Nov  8 20:20 /etc/os-release -> ../usr/lib/os-release
-rw-r--r-- 1 root root 286 Nov  8 20:20 /usr/lib/os-release
[exit 0]
```

## `docker run --rm --entrypoint cat redis:alpine /etc/os-release`

```text
NAME="Alpine Linux"
ID=alpine
VERSION_ID=3.23.8
PRETTY_NAME="Alpine Linux v3.23"
HOME_URL="https://alpinelinux.org/"
BUG_REPORT_URL="https://gitlab.alpinelinux.org/alpine/aports/-/issues"
[exit 0]
```

## `docker run --rm --entrypoint ls redis:alpine -l /etc/os-release /usr/lib/os-release`

```text
lrwxrwxrwx    1 root     root            21 Nov  5 09:19 /etc/os-release -> ../usr/lib/os-release
-rw-r--r--    1 root     root           188 Nov  5 09:17 /usr/lib/os-release
[exit 0]
```

## `docker run --rm --entrypoint cat redis:latest /etc/os-release`

```text
PRETTY_NAME="Debian GNU/Linux 13 (trixie)"
NAME="Debian GNU/Linux"
VERSION_ID="13"
VERSION="13 (trixie)"
VERSION_CODENAME=trixie
DEBIAN_VERSION_FULL=13.8
ID=debian
HOME_URL="https://www.debian.org/"
SUPPORT_URL="https://www.debian.org/support"
BUG_REPORT_URL="https://bugs.debian.org/"
[exit 0]
```

## `docker run --rm --entrypoint ls redis:latest -l /etc/os-release /usr/lib/os-release`

```text
lrwxrwxrwx 1 root root  21 Nov  8 20:20 /etc/os-release -> ../usr/lib/os-release
-rw-r--r-- 1 root root 286 Nov  8 20:20 /usr/lib/os-release
[exit 0]
```

## `docker run --rm --entrypoint cat postgres:17-alpine /etc/os-release`

```text
NAME="Alpine Linux"
ID=alpine
VERSION_ID=3.25.1
PRETTY_NAME="Alpine Linux v3.25"
HOME_URL="https://alpinelinux.org/"
BUG_REPORT_URL="https://gitlab.alpinelinux.org/alpine/aports/-/issues"
[exit 0]
```

## `docker run --rm --entrypoint ls postgres:17-alpine -l /etc/os-release /usr/lib/os-release`

```text
lrwxrwxrwx    1 root     root            21 Dec 15 11:44 /etc/os-release -> ../usr/lib/os-release
-rw-r--r--    1 root     root           188 Dec 15 11:42 /usr/lib/os-release
[exit 0]
```

## `docker run --rm --entrypoint cat postgres:latest /etc/os-release`

```text
PRETTY_NAME="Debian GNU/Linux 13 (trixie)"
NAME="Debian GNU/Linux"
VERSION_ID="13"
VERSION="13 (trixie)"
VERSION_CODENAME=trixie
DEBIAN_VERSION_FULL=13.8
ID=debian
HOME_URL="https://www.debian.org/"
SUPPORT_URL="https://www.debian.org/support"
BUG_REPORT_URL="https://bugs.debian.org/"
[exit 0]
```

## `docker run --rm --entrypoint ls postgres:latest -l /etc/os-release /usr/lib/os-release`

```text
lrwxrwxrwx 1 root root  21 Nov  8 20:20 /etc/os-release -> ../usr/lib/os-release
-rw-r--r-- 1 root root 286 Nov  8 20:20 /usr/lib/os-release
[exit 0]
```

## `docker run --rm --entrypoint cat node:24-alpine /etc/os-release`

```text
NAME="Alpine Linux"
ID=alpine
VERSION_ID=3.25.1
PRETTY_NAME="Alpine Linux v3.25"
HOME_URL="https://alpinelinux.org/"
BUG_REPORT_URL="https://gitlab.alpinelinux.org/alpine/aports/-/issues"
[exit 0]
```

## `docker run --rm --entrypoint ls node:24-alpine -l /etc/os-release /usr/lib/os-release`

```text
lrwxrwxrwx    1 root     root            21 Dec 15 11:44 /etc/os-release -> ../usr/lib/os-release
-rw-r--r--    1 root     root           188 Dec 15 11:42 /usr/lib/os-release
[exit 0]
```

## `docker run --rm --entrypoint cat node:24-slim /etc/os-release`

```text
PRETTY_NAME="Debian GNU/Linux 12 (bookworm)"
NAME="Debian GNU/Linux"
VERSION_ID="12"
VERSION="12 (bookworm)"
VERSION_CODENAME=bookworm
ID=debian
HOME_URL="https://www.debian.org/"
SUPPORT_URL="https://www.debian.org/support"
BUG_REPORT_URL="https://bugs.debian.org/"
[exit 0]
```

## `docker run --rm --entrypoint ls node:24-slim -l /etc/os-release /usr/lib/os-release`

```text
lrwxrwxrwx 1 root root  21 Jul  2  2026 /etc/os-release -> ../usr/lib/os-release
-rw-r--r-- 1 root root 267 Jul  2  2026 /usr/lib/os-release
[exit 0]
```

## `docker run --rm --entrypoint cat python:3.14-slim /etc/os-release`

```text
PRETTY_NAME="Debian GNU/Linux 13 (trixie)"
NAME="Debian GNU/Linux"
VERSION_ID="13"
VERSION="13 (trixie)"
VERSION_CODENAME=trixie
DEBIAN_VERSION_FULL=13.8
ID=debian
HOME_URL="https://www.debian.org/"
SUPPORT_URL="https://www.debian.org/support"
BUG_REPORT_URL="https://bugs.debian.org/"
[exit 0]
```

## `docker run --rm --entrypoint ls python:3.14-slim -l /etc/os-release /usr/lib/os-release`

```text
lrwxrwxrwx 1 root root  21 Nov  8 20:20 /etc/os-release -> ../usr/lib/os-release
-rw-r--r-- 1 root root 286 Nov  8 20:20 /usr/lib/os-release
[exit 0]
```

## `docker run --rm --entrypoint cat golang:1.27-alpine /etc/os-release`

```text
NAME="Alpine Linux"
ID=alpine
VERSION_ID=3.25.1
PRETTY_NAME="Alpine Linux v3.25"
HOME_URL="https://alpinelinux.org/"
BUG_REPORT_URL="https://gitlab.alpinelinux.org/alpine/aports/-/issues"
[exit 0]
```

## `docker run --rm --entrypoint ls golang:1.27-alpine -l /etc/os-release /usr/lib/os-release`

```text
lrwxrwxrwx    1 root     root            21 Dec 15 11:44 /etc/os-release -> ../usr/lib/os-release
-rw-r--r--    1 root     root           188 Dec 15 11:42 /usr/lib/os-release
[exit 0]
```

## curl in five images

`host` is `ubuntu:24.04`, the simulated computer. `alp` is `alpine`, `ubu` is `ubuntu`, `deb` is `python:3.14-slim` and `web` is `nginx:alpine`. In all but the last, curl was installed first.

## `docker exec -t host curl --version`

```text
curl 8.5.0 (x86_64-pc-linux-gnu) libcurl/8.5.0 OpenSSL/3.0.13 zlib/1.3 brotli/1.1.0 zstd/1.5.5 libidn2/2.3.7 libpsl/0.21.2 (+libidn2/2.3.7) libssh/0.10.6/openssl/zlib nghttp2/1.59.0 librtmp/2.3 OpenLDAP/2.6.10
Release-Date: 2023-12-06, security patched: 8.5.0-2ubuntu10.18
Protocols: dict file ftp ftps gopher gophers http https imap imaps ldap ldaps mqtt pop3 pop3s rtmp rtsp scp sftp smb smbs smtp smtps telnet tftp
Features: alt-svc AsynchDNS brotli GSS-API HSTS HTTP2 HTTPS-proxy IDN IPv6 Kerberos Largefile libz NTLM PSL SPNEGO SSL threadsafe TLS-SRP UnixSockets zstd
[exit 0]
```

## `docker exec -t host curl --help`

```text
Usage: curl [options...] <url>
 -d, --data <data>          HTTP POST data
 -f, --fail                 Fail fast with no output on HTTP errors
 -h, --help <category>      Get help for commands
 -i, --include              Include protocol response headers in the output
 -o, --output <file>        Write to file instead of stdout
 -O, --remote-name          Write output to a file named as the remote file
 -s, --silent               Silent mode
 -T, --upload-file <file>   Transfer local FILE to destination
 -u, --user <user:password> Server user and password
 -A, --user-agent <name>    Send User-Agent <name> to server
 -v, --verbose              Make the operation more talkative
 -V, --version              Show version number and quit

This is not the full help, this menu is stripped into categories.
Use "--help category" to get an overview of all categories.
For all options use the manual or "--help all".
[exit 0]
```

## `docker exec -t host curl -h`

```text
Usage: curl [options...] <url>
 -d, --data <data>          HTTP POST data
 -f, --fail                 Fail fast with no output on HTTP errors
 -h, --help <category>      Get help for commands
 -i, --include              Include protocol response headers in the output
 -o, --output <file>        Write to file instead of stdout
 -O, --remote-name          Write output to a file named as the remote file
 -s, --silent               Silent mode
 -T, --upload-file <file>   Transfer local FILE to destination
 -u, --user <user:password> Server user and password
 -A, --user-agent <name>    Send User-Agent <name> to server
 -v, --verbose              Make the operation more talkative
 -V, --version              Show version number and quit

This is not the full help, this menu is stripped into categories.
Use "--help category" to get an overview of all categories.
For all options use the manual or "--help all".
[exit 0]
```

## `docker exec -t alp curl --version`

```text
curl 8.24.0 (x86_64-alpine-linux-musl) libcurl/8.24.0 OpenSSL/3.5.10 zlib/1.4 brotli/1.2.1 zstd/1.6.0 c-ares/1.34.9 libidn2/2.3.8 libpsl/0.21.5 nghttp2/1.71.0
Release-Date: 2026-12-09
Protocols: dict file ftp ftps gopher gophers http https imap imaps ipfs ipns mqtt mqtts pop3 pop3s rtsp smtp smtps telnet tftp ws wss
Features: alt-svc AsynchDNS brotli HSTS HTTP2 HTTPS-proxy IDN IPv6 Largefile libz PSL SSL threadsafe UnixSockets zstd
[exit 0]
```

## `docker exec -t alp curl --help`

```text
Usage: curl [options...] <url>
 -d, --data <data>            Post data
 -f, --fail                   Fail fast with no output on HTTP errors
 -I, --head                   Show document info only
 -H, --header <header/@file>  Pass custom header(s) to server
 -h, --help <subject>         Get help for commands
 -o, --output <file>          Write to file instead of stdout
 -O, --remote-name            Write output to file named as remote file
 -i, --show-headers           Show response headers in output
 -s, --silent                 Silent mode
 -T, --upload-file <file>     Transfer local FILE to destination
 -u, --user <user:password>   Server user and password
 -A, --user-agent <name>      Send User-Agent <name> to server
 -v, --verbose                Make the operation more talkative
 -V, --version                Show version number and quit

This is not the full help; this menu is split into categories.
Use "--help category" to get an overview of all categories, which are:
auth, connection, curl, deprecated, dns, file, ftp, global, http, imap, ldap, mqtt, output, pop3, post, proxy, scp, sftp, smtp, ssh, telnet, tftp, timeout,
tls, upload, verbose.
Use "--help all" to list all options
Use "--help [option]" to view documentation for a given option
[exit 0]
```

## `docker exec -t alp curl -h`

```text
Usage: curl [options...] <url>
 -d, --data <data>            Post data
 -f, --fail                   Fail fast with no output on HTTP errors
 -I, --head                   Show document info only
 -H, --header <header/@file>  Pass custom header(s) to server
 -h, --help <subject>         Get help for commands
 -o, --output <file>          Write to file instead of stdout
 -O, --remote-name            Write output to file named as remote file
 -i, --show-headers           Show response headers in output
 -s, --silent                 Silent mode
 -T, --upload-file <file>     Transfer local FILE to destination
 -u, --user <user:password>   Server user and password
 -A, --user-agent <name>      Send User-Agent <name> to server
 -v, --verbose                Make the operation more talkative
 -V, --version                Show version number and quit

This is not the full help; this menu is split into categories.
Use "--help category" to get an overview of all categories, which are:
auth, connection, curl, deprecated, dns, file, ftp, global, http, imap, ldap, mqtt, output, pop3, post, proxy, scp, sftp, smtp, ssh, telnet, tftp, timeout,
tls, upload, verbose.
Use "--help all" to list all options
Use "--help [option]" to view documentation for a given option
[exit 0]
```

## `docker exec -t ubu curl --version`

```text
curl 8.18.0 (x86_64-pc-linux-gnu) libcurl/8.18.0 OpenSSL/3.5.5 zlib/1.3.1 brotli/1.2.0 zstd/1.5.7 libidn2/2.3.8 libpsl/0.21.2 libssh2/1.11.1 nghttp2/1.68.0 librtmp/2.3 mit-krb5/1.22.1 OpenLDAP/2.6.13
Release-Date: 2026-01-07, security patched: 8.18.0-1ubuntu2.9
Protocols: dict file ftp ftps gopher gophers http https imap imaps ipfs ipns ldap ldaps mqtt pop3 pop3s rtmp rtsp scp sftp smb smbs smtp smtps telnet tftp ws wss
Features: alt-svc AsynchDNS brotli GSS-API HSTS HTTP2 HTTPS-proxy IDN IPv6 Kerberos Largefile libz NTLM PSL SPNEGO SSL threadsafe TLS-SRP UnixSockets zstd
[exit 0]
```

## `docker exec -t ubu curl --help`

```text
Usage: curl [options...] <url>
 -d, --data <data>           HTTP POST data
 -f, --fail                  Fail fast with no output on HTTP errors
 -h, --help <subject>        Get help for commands
 -o, --output <file>         Write to file instead of stdout
 -O, --remote-name           Write output to file named as remote file
 -i, --show-headers          Show response headers in output
 -s, --silent                Silent mode
 -T, --upload-file <file>    Transfer local FILE to destination
 -u, --user <user:password>  Server user and password
 -A, --user-agent <name>     Send User-Agent <name> to server
 -v, --verbose               Make the operation more talkative
 -V, --version               Show version number and quit

This is not the full help; this menu is split into categories.
Use "--help category" to get an overview of all categories, which are:
auth, connection, curl, deprecated, dns, file, ftp, global, http, imap, ldap, output, pop3, post, proxy, scp, sftp, smtp, ssh, telnet, tftp, timeout, tls,
upload, verbose.
Use "--help all" to list all options
Use "--help [option]" to view documentation for a given option
[exit 0]
```

## `docker exec -t ubu curl -h`

```text
Usage: curl [options...] <url>
 -d, --data <data>           HTTP POST data
 -f, --fail                  Fail fast with no output on HTTP errors
 -h, --help <subject>        Get help for commands
 -o, --output <file>         Write to file instead of stdout
 -O, --remote-name           Write output to file named as remote file
 -i, --show-headers          Show response headers in output
 -s, --silent                Silent mode
 -T, --upload-file <file>    Transfer local FILE to destination
 -u, --user <user:password>  Server user and password
 -A, --user-agent <name>     Send User-Agent <name> to server
 -v, --verbose               Make the operation more talkative
 -V, --version               Show version number and quit

This is not the full help; this menu is split into categories.
Use "--help category" to get an overview of all categories, which are:
auth, connection, curl, deprecated, dns, file, ftp, global, http, imap, ldap, output, pop3, post, proxy, scp, sftp, smtp, ssh, telnet, tftp, timeout, tls,
upload, verbose.
Use "--help all" to list all options
Use "--help [option]" to view documentation for a given option
[exit 0]
```

## `docker exec -t deb curl --version`

```text
curl 8.14.1 (x86_64-pc-linux-gnu) libcurl/8.14.1 OpenSSL/3.5.10 zlib/1.3.1 brotli/1.1.0 zstd/1.5.7 libidn2/2.3.8 libpsl/0.21.2 libssh2/1.11.1 nghttp2/1.64.0 nghttp3/1.8.0 librtmp/2.3 OpenLDAP/2.6.10
Release-Date: 2025-06-04, security patched: 8.14.1-2+deb13u7
Protocols: dict file ftp ftps gopher gophers http https imap imaps ipfs ipns ldap ldaps mqtt pop3 pop3s rtmp rtsp scp sftp smb smbs smtp smtps telnet tftp ws wss
Features: alt-svc AsynchDNS brotli GSS-API HSTS HTTP2 HTTP3 HTTPS-proxy IDN IPv6 Kerberos Largefile libz NTLM PSL SPNEGO SSL threadsafe TLS-SRP UnixSockets zstd
[exit 0]
```

## `docker exec -t deb curl --help`

```text
Usage: curl [options...] <url>
 -d, --data <data>           HTTP POST data
 -f, --fail                  Fail fast with no output on HTTP errors
 -h, --help <subject>        Get help for commands
 -o, --output <file>         Write to file instead of stdout
 -O, --remote-name           Write output to file named as remote file
 -i, --show-headers          Show response headers in output
 -s, --silent                Silent mode
 -T, --upload-file <file>    Transfer local FILE to destination
 -u, --user <user:password>  Server user and password
 -A, --user-agent <name>     Send User-Agent <name> to server
 -v, --verbose               Make the operation more talkative
 -V, --version               Show version number and quit

This is not the full help; this menu is split into categories.
Use "--help category" to get an overview of all categories, which are:
auth, connection, curl, deprecated, dns, file, ftp, global, http, imap, ldap, output, pop3, post, proxy, scp, sftp, smtp, ssh, telnet, tftp, timeout, tls,
upload, verbose.
Use "--help all" to list all options
Use "--help [option]" to view documentation for a given option
[exit 0]
```

## `docker exec -t deb curl -h`

```text
Usage: curl [options...] <url>
 -d, --data <data>           HTTP POST data
 -f, --fail                  Fail fast with no output on HTTP errors
 -h, --help <subject>        Get help for commands
 -o, --output <file>         Write to file instead of stdout
 -O, --remote-name           Write output to file named as remote file
 -i, --show-headers          Show response headers in output
 -s, --silent                Silent mode
 -T, --upload-file <file>    Transfer local FILE to destination
 -u, --user <user:password>  Server user and password
 -A, --user-agent <name>     Send User-Agent <name> to server
 -v, --verbose               Make the operation more talkative
 -V, --version               Show version number and quit

This is not the full help; this menu is split into categories.
Use "--help category" to get an overview of all categories, which are:
auth, connection, curl, deprecated, dns, file, ftp, global, http, imap, ldap, output, pop3, post, proxy, scp, sftp, smtp, ssh, telnet, tftp, timeout, tls,
upload, verbose.
Use "--help all" to list all options
Use "--help [option]" to view documentation for a given option
[exit 0]
```

## `docker exec -t web curl --version`

```text
curl 8.23.0 (x86_64-alpine-linux-musl) libcurl/8.23.0 OpenSSL/3.5.10 zlib/1.3.2 brotli/1.2.1 zstd/1.6.0 c-ares/1.34.9 libidn2/2.3.8 libpsl/0.21.5 nghttp2/1.70.0
Release-Date: 2026-10-14
Protocols: dict file ftp ftps gopher gophers http https imap imaps ipfs ipns mqtt mqtts pop3 pop3s rtsp smtp smtps telnet tftp ws wss
Features: alt-svc AsynchDNS brotli HSTS HTTP2 HTTPS-proxy IDN IPv6 Largefile libz PSL SSL threadsafe UnixSockets zstd
[exit 0]
```

## `docker exec -t web curl --help`

```text
Usage: curl [options...] <url>
 -d, --data <data>            Post data
 -f, --fail                   Fail fast with no output on HTTP errors
 -I, --head                   Show document info only
 -H, --header <header/@file>  Pass custom header(s) to server
 -h, --help <subject>         Get help for commands
 -o, --output <file>          Write to file instead of stdout
 -O, --remote-name            Write output to file named as remote file
 -i, --show-headers           Show response headers in output
 -s, --silent                 Silent mode
 -T, --upload-file <file>     Transfer local FILE to destination
 -u, --user <user:password>   Server user and password
 -A, --user-agent <name>      Send User-Agent <name> to server
 -v, --verbose                Make the operation more talkative
 -V, --version                Show version number and quit

This is not the full help; this menu is split into categories.
Use "--help category" to get an overview of all categories, which are:
auth, connection, curl, deprecated, dns, file, ftp, global, http, imap, ldap, mqtt, output, pop3, post, proxy, scp, sftp, smtp, ssh, telnet, tftp, timeout,
tls, upload, verbose.
Use "--help all" to list all options
Use "--help [option]" to view documentation for a given option
[exit 0]
```

## `docker exec -t web curl -h`

```text
Usage: curl [options...] <url>
 -d, --data <data>            Post data
 -f, --fail                   Fail fast with no output on HTTP errors
 -I, --head                   Show document info only
 -H, --header <header/@file>  Pass custom header(s) to server
 -h, --help <subject>         Get help for commands
 -o, --output <file>          Write to file instead of stdout
 -O, --remote-name            Write output to file named as remote file
 -i, --show-headers           Show response headers in output
 -s, --silent                 Silent mode
 -T, --upload-file <file>     Transfer local FILE to destination
 -u, --user <user:password>   Server user and password
 -A, --user-agent <name>      Send User-Agent <name> to server
 -v, --verbose                Make the operation more talkative
 -V, --version                Show version number and quit

This is not the full help; this menu is split into categories.
Use "--help category" to get an overview of all categories, which are:
auth, connection, curl, deprecated, dns, file, ftp, global, http, imap, ldap, mqtt, output, pop3, post, proxy, scp, sftp, smtp, ssh, telnet, tftp, timeout,
tls, upload, verbose.
Use "--help all" to list all options
Use "--help [option]" to view documentation for a given option
[exit 0]
```

## `docker exec -t host curl --help nope`

```text
Usage: curl [options...] <url>
Invalid category provided, here is a list of all categories:

 auth        Different types of authentication methods
 connection  Low level networking operations
 curl        The command line tool itself
 dns         General DNS options
 file        FILE protocol options
 ftp         FTP protocol options
 http        HTTP and HTTPS protocol options
 imap        IMAP protocol options
 misc        Options that don't fit into any other category
 output      Filesystem output
 pop3        POP3 protocol options
 post        HTTP Post specific options
 proxy       All options related to proxies
 scp         SCP protocol options
 sftp        SFTP protocol options
 smtp        SMTP protocol options
 ssh         SSH protocol options
 telnet      TELNET protocol options
 tftp        TFTP protocol options
 tls         All TLS/SSL related options
 upload      All options for uploads
 verbose     Options related to any kind of command line output of curl
[exit 0]
```

## `stty cols 80; docker exec -t web curl --help`

```text
Usage: curl [options...] <url>
 -d, --data <data>            Post data
 -f, --fail                   Fail fast with no output on HTTP errors
 -I, --head                   Show document info only
 -H, --header <header/@file>  Pass custom header(s) to server
 -h, --help <subject>         Get help for commands
 -o, --output <file>          Write to file instead of stdout
 -O, --remote-name            Write output to file named as remote file
 -i, --show-headers           Show response headers in output
 -s, --silent                 Silent mode
 -T, --upload-file <file>     Transfer local FILE to destination
 -u, --user <user:password>   Server user and password
 -A, --user-agent <name>      Send User-Agent <name> to server
 -v, --verbose                Make the operation more talkative
 -V, --version                Show version number and quit

This is not the full help; this menu is split into categories.
Use "--help category" to get an overview of all categories, which are:
auth, connection, curl, deprecated, dns, file, ftp, global, http, imap, ldap,
mqtt, output, pop3, post, proxy, scp, sftp, smtp, ssh, telnet, tftp, timeout,
tls, upload, verbose.
Use "--help all" to list all options
Use "--help [option]" to view documentation for a given option
[exit 0]
```

## `docker exec web curl --help | cat`

```text
Usage: curl [options...] <url>
 -d, --data <data>            Post data
 -f, --fail                   Fail fast with no output on HTTP errors
 -I, --head                   Show document info only
 -H, --header <header/@file>  Pass custom header(s) to server
 -h, --help <subject>         Get help for commands
 -o, --output <file>          Write to file instead of stdout
 -O, --remote-name            Write output to file named as remote file
 -i, --show-headers           Show response headers in output
 -s, --silent                 Silent mode
 -T, --upload-file <file>     Transfer local FILE to destination
 -u, --user <user:password>   Server user and password
 -A, --user-agent <name>      Send User-Agent <name> to server
 -v, --verbose                Make the operation more talkative
 -V, --version                Show version number and quit

This is not the full help; this menu is split into categories.
Use "--help category" to get an overview of all categories, which are:
auth, connection, curl, deprecated, dns, file, ftp, global, http, imap, ldap,
mqtt, output, pop3, post, proxy, scp, sftp, smtp, ssh, telnet, tftp, timeout,
tls, upload, verbose.
Use "--help all" to list all options
Use "--help [option]" to view documentation for a given option
[exit 0]
```

