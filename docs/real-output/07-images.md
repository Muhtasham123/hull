# Real output: Pulling, listing, tagging and removing images

Recorded from Docker client and engine 29.10.2 (build 57d3ebd), running in an isolated `docker:29.10.2-dind` container, in a terminal 160 columns wide, with colors removed. The commands ran as the user `student` in `/home/student/notes`. Each block shows the command, exactly what it printed, and its exit code in square brackets. Trailing blank lines are not kept.

That engine has IPv6 turned on, so published ports also show a `[::]` binding, such as `0.0.0.0:8080->80/tcp, [::]:8080->80/tcp`. The simulated host has no IPv6 and prints only the `0.0.0.0` part, as in [01-images-containers-volumes-networks.md](01-images-containers-volumes-networks.md). The recording host had 2 CPUs and its own memory size; use the simulated host values from [08-simulator-spec.md](../08-simulator-spec.md) instead.

These ran without a terminal, as in a pipe: `docker images`, `docker images | grep nginx`, `docker images -q`, the three `for i in ...` loops, `docker rmi $(cat /home/student/alpine-id)`, `docker rmi -f $(cat /home/student/alpine-id)`. Where a command appears twice, only the second one ran without a terminal.

A pull is recorded without a terminal and rebuilt as its last screen: one line per layer with its final status.

The catalogue images are recorded here: their pulls, `docker history`, `docker image inspect` and `docker images --format json`. Use them as the values of the simulated images.

## `docker pull hello-world`

```text
Using default tag: latest
latest: Pulling from library/hello-world
4f55086f7dd0: Pull complete
d5e71e642bf5: Download complete
Digest: sha256:8c1bdbe92e92a6c632bd8ece95b3547a40c7607df1e44fd91f649a030a4abdd1
Status: Downloaded newer image for hello-world:latest
docker.io/library/hello-world:latest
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

## `docker pull alpine`

```text
Using default tag: latest
latest: Pulling from library/alpine
Digest: sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
Status: Image is up to date for alpine:latest
docker.io/library/alpine:latest
[exit 0]
```

## `docker pull nginx:alpine`

```text
alpine: Pulling from library/nginx
2059805b74b5: Pull complete
881fc932939e: Pull complete
430378e043df: Pull complete
a9c6fa43bf1a: Pull complete
f4ebd0cf1851: Pull complete
d72716520005: Pull complete
efd59dbee6cb: Pull complete
1dbf173d44d8: Pull complete
4778aed48e94: Download complete
176c7c726bc3: Download complete
Digest: sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8
Status: Downloaded newer image for nginx:alpine
docker.io/library/nginx:alpine
[exit 0]
```

## `docker pull alpine:3.24`

```text
3.24: Pulling from library/alpine
881fc932939e: Already exists
86ff264fe568: Download complete
c35a7d82b8fa: Download complete
Digest: sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf
Status: Downloaded newer image for alpine:3.24
docker.io/library/alpine:3.24
[exit 0]
```

## `docker pull nginx`

```text
Using default tag: latest
latest: Pulling from library/nginx
5a65bce0453a: Pull complete
95e67d9a68c4: Pull complete
d91fe17b82dc: Pull complete
ab565037da21: Pull complete
147fd8b14fd0: Pull complete
220eb3f9e8fb: Pull complete
c87a3ba02c07: Pull complete
4ece191c0996: Download complete
181cb2a0ac2e: Download complete
Digest: sha256:d7651a0bea498cc758e97b83fd83bfd43971169f4a5ef8009ccda1cec48813e7
Status: Downloaded newer image for nginx:latest
docker.io/library/nginx:latest
[exit 0]
```

## `docker pull redis:alpine`

```text
alpine: Pulling from library/redis
ca5e9f77f69e: Pull complete
74c614fb2c68: Pull complete
541e7115be5c: Pull complete
4f4fb700ef54: Pull complete
be6911281b58: Pull complete
fab26aba83d9: Pull complete
f576f7c3a9cf: Pull complete
6a889b3d127b: Download complete
a17ebae9b79a: Download complete
Digest: sha256:7c001f908c1ff6b7cb87fabf75dce17abea4de0f4a4a1e26d94a43a7c2a4ddb2
Status: Downloaded newer image for redis:alpine
docker.io/library/redis:alpine
[exit 0]
```

## `docker pull redis`

```text
Using default tag: latest
latest: Pulling from library/redis
56e4631888c8: Pull complete
95e67d9a68c4: Already exists
950bdbea42bb: Pull complete
9a4e1ad9185f: Pull complete
418502f07e21: Pull complete
11ce85efd65c: Pull complete
4f4fb700ef54: Pull complete
9cd1bbfe8d01: Download complete
b71a1c764e7d: Download complete
Digest: sha256:1a83f8503a70bf0197c8a1dbf96a12ade5954714e9170955cc6e9159431b7a71
Status: Downloaded newer image for redis:latest
docker.io/library/redis:latest
[exit 0]
```

## `docker pull busybox`

```text
Using default tag: latest
latest: Pulling from library/busybox
0fbb91084aa0: Pull complete
4b6f5f3bbe4c: Download complete
Digest: sha256:850f8d5ddea5167d5818f023fbbf809d9dcffc9d3c844e597e26b27b401ab7d5
Status: Downloaded newer image for busybox:latest
docker.io/library/busybox:latest
[exit 0]
```

## `docker pull ubuntu`

```text
Using default tag: latest
latest: Pulling from library/ubuntu
061e132f6062: Pull complete
07873f573b71: Pull complete
9598104fee80: Download complete
Digest: sha256:a8417def3fc37c2d8cf513fe69ef871d415a45a27847779fae461c5047710edd
Status: Downloaded newer image for ubuntu:latest
docker.io/library/ubuntu:latest
[exit 0]
```

## `docker pull ubuntu:24.04`

```text
24.04: Pulling from library/ubuntu
973cd1c1109b: Pull complete
88657e69aee8: Download complete
Digest: sha256:541f4bc68ba6724c7bbf055e3f8e9fd1be134f690a5521a22e7904249ed82f09
Status: Downloaded newer image for ubuntu:24.04
docker.io/library/ubuntu:24.04
[exit 0]
```

## `docker pull postgres`

```text
Using default tag: latest
latest: Pulling from library/postgres
9a64aceb311e: Pull complete
95e67d9a68c4: Already exists
0347c1bf629e: Pull complete
1ad96e3d26bb: Pull complete
dac87e3a267d: Pull complete
3bf7f1cb790c: Pull complete
d80ce70e3038: Pull complete
fb4ee8d51eaf: Pull complete
46f3d694b4cd: Pull complete
bedcd3df2fb7: Pull complete
0dfbc1cd1ed6: Pull complete
d2389964a5f5: Pull complete
12351a210c99: Download complete
fb6e144a3322: Download complete
Digest: sha256:a3b48114862b375a73475637947e96ac529f8833eb805f85e9b3c7257e5f03e8
Status: Downloaded newer image for postgres:latest
docker.io/library/postgres:latest
[exit 0]
```

## `docker pull postgres:17-alpine`

```text
17-alpine: Pulling from library/postgres
50fae9c942c2: Pull complete
da0a1c98e295: Already exists
7246a447f5c5: Pull complete
bb61f8e6075d: Pull complete
eeddd9e6ccef: Pull complete
70b1bfeec3f8: Pull complete
574f973f7101: Pull complete
213527543bc1: Pull complete
0acea3ff5eef: Pull complete
ce171b17a857: Download complete
67093b58b34e: Download complete
Digest: sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325
Status: Downloaded newer image for postgres:17-alpine
docker.io/library/postgres:17-alpine
[exit 0]
```

## `docker pull nginx:nope`

```text
Error response from daemon: failed to resolve reference "docker.io/library/nginx:nope": docker.io/library/nginx:nope: not found
[exit 1]
```

## `docker pull doesnotexist123`

```text
Using default tag: latest
Error response from daemon: pull access denied for doesnotexist123, repository does not exist or may require 'docker login'
[exit 1]
```

## `docker pull library/alpine`

```text
Using default tag: latest
latest: Pulling from library/alpine
Digest: sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
Status: Image is up to date for alpine:latest
docker.io/library/alpine:latest
[exit 0]
```

## `docker pull docker.io/library/alpine:latest`

```text
latest: Pulling from library/alpine
Digest: sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
Status: Image is up to date for alpine:latest
docker.io/library/alpine:latest
[exit 0]
```

## `docker pull Alpine`

```text
invalid reference format: repository name (library/Alpine) must be lowercase
[exit 1]
```

## `docker pull alpine@sha256:nope`

```text
invalid reference format
[exit 1]
```

## `docker images`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE                ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:3.24          f59abe656b69         13MB         3.94MB
alpine:latest        deacde40308b       13.1MB         3.97MB
busybox:latest       850f8d5ddea5        6.8MB         2.23MB
hello-world:latest   8c1bdbe92e92       25.9kB         9.49kB
nginx:alpine         25a0ee122bb0        103MB         29.7MB
nginx:latest         d7651a0bea49        244MB         66.9MB
postgres:17-alpine   84962f84a57f        439MB          121MB
postgres:latest      a3b48114862b        681MB          176MB
redis:alpine         7c001f908c1f        183MB         45.9MB
redis:latest         1a83f8503a70        225MB           61MB
ubuntu:24.04         541f4bc68ba6        119MB         31.7MB
ubuntu:latest        a8417def3fc3        163MB         45.9MB
[exit 0]
```

## `docker images -a`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE                ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:3.24          f59abe656b69         13MB         3.94MB
alpine:latest        deacde40308b       13.1MB         3.97MB
busybox:latest       850f8d5ddea5        6.8MB         2.23MB
hello-world:latest   8c1bdbe92e92       25.9kB         9.49kB
nginx:alpine         25a0ee122bb0        103MB         29.7MB
nginx:latest         d7651a0bea49        244MB         66.9MB
postgres:17-alpine   84962f84a57f        439MB          121MB
postgres:latest      a3b48114862b        681MB          176MB
redis:alpine         7c001f908c1f        183MB         45.9MB
redis:latest         1a83f8503a70        225MB           61MB
ubuntu:24.04         541f4bc68ba6        119MB         31.7MB
ubuntu:latest        a8417def3fc3        163MB         45.9MB
[exit 0]
```

## `docker images -q`

```text
1a83f8503a70
a3b48114862b
d7651a0bea49
84962f84a57f
deacde40308b
541f4bc68ba6
25a0ee122bb0
7c001f908c1f
f59abe656b69
850f8d5ddea5
8c1bdbe92e92
a8417def3fc3
[exit 0]
```

## `docker images --digests`

```text
REPOSITORY    TAG         DIGEST                                                                    IMAGE ID       CREATED        SIZE
redis         latest      sha256:1a83f8503a70bf0197c8a1dbf96a12ade5954714e9170955cc6e9159431b7a71   1a83f8503a70   8 days ago     225MB
postgres      latest      sha256:a3b48114862b375a73475637947e96ac529f8833eb805f85e9b3c7257e5f03e8   a3b48114862b   8 days ago     681MB
nginx         latest      sha256:d7651a0bea498cc758e97b83fd83bfd43971169f4a5ef8009ccda1cec48813e7   d7651a0bea49   8 days ago     244MB
postgres      17-alpine   sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325   84962f84a57f   11 days ago    439MB
alpine        latest      sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e   deacde40308b   11 days ago    13.1MB
ubuntu        24.04       sha256:541f4bc68ba6724c7bbf055e3f8e9fd1be134f690a5521a22e7904249ed82f09   541f4bc68ba6   12 days ago    119MB
nginx         alpine      sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8   25a0ee122bb0   2 weeks ago    103MB
redis         alpine      sha256:7c001f908c1ff6b7cb87fabf75dce17abea4de0f4a4a1e26d94a43a7c2a4ddb2   7c001f908c1f   2 weeks ago    183MB
alpine        3.24        sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf   f59abe656b69   7 weeks ago    13MB
busybox       latest      sha256:850f8d5ddea5167d5818f023fbbf809d9dcffc9d3c844e597e26b27b401ab7d5   850f8d5ddea5   7 months ago   6.8MB
hello-world   latest      sha256:8c1bdbe92e92a6c632bd8ece95b3547a40c7607df1e44fd91f649a030a4abdd1   8c1bdbe92e92   9 months ago   25.9kB
ubuntu        latest      sha256:a8417def3fc37c2d8cf513fe69ef871d415a45a27847779fae461c5047710edd   a8417def3fc3   57 years ago   163MB
[exit 0]
```

## `docker images --no-trunc`

```text
REPOSITORY    TAG         IMAGE ID                                                                  CREATED        SIZE
redis         latest      sha256:1a83f8503a70bf0197c8a1dbf96a12ade5954714e9170955cc6e9159431b7a71   8 days ago     225MB
postgres      latest      sha256:a3b48114862b375a73475637947e96ac529f8833eb805f85e9b3c7257e5f03e8   8 days ago     681MB
nginx         latest      sha256:d7651a0bea498cc758e97b83fd83bfd43971169f4a5ef8009ccda1cec48813e7   8 days ago     244MB
postgres      17-alpine   sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325   11 days ago    439MB
alpine        latest      sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e   11 days ago    13.1MB
ubuntu        24.04       sha256:541f4bc68ba6724c7bbf055e3f8e9fd1be134f690a5521a22e7904249ed82f09   12 days ago    119MB
nginx         alpine      sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8   2 weeks ago    103MB
redis         alpine      sha256:7c001f908c1ff6b7cb87fabf75dce17abea4de0f4a4a1e26d94a43a7c2a4ddb2   2 weeks ago    183MB
alpine        3.24        sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf   7 weeks ago    13MB
busybox       latest      sha256:850f8d5ddea5167d5818f023fbbf809d9dcffc9d3c844e597e26b27b401ab7d5   7 months ago   6.8MB
hello-world   latest      sha256:8c1bdbe92e92a6c632bd8ece95b3547a40c7607df1e44fd91f649a030a4abdd1   9 months ago   25.9kB
ubuntu        latest      sha256:a8417def3fc37c2d8cf513fe69ef871d415a45a27847779fae461c5047710edd   57 years ago   163MB
[exit 0]
```

## `docker images --tree`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE                   ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:3.24             f59abe656b69         13MB         3.94MB
├─ linux/amd64          0f49f331d921       12.9MB         3.86MB
├─ linux/arm/v6         24744e247e00           0B             0B
├─ linux/arm/v7         d8d3f7634d0a           0B             0B
├─ linux/arm64/v8       1829893486be           0B             0B
├─ linux/386            55d68c85222d           0B             0B
├─ linux/ppc64le        7ed963991a76           0B             0B
├─ linux/riscv64        73e451a4baad           0B             0B
└─ linux/s390x          5731f4bc195f           0B             0B

alpine:latest           deacde40308b       13.1MB         3.97MB
├─ linux/amd64          4982316723c1         13MB         3.88MB
├─ linux/arm/v6         8b9a409b7df5           0B             0B
├─ linux/arm/v7         b436c30db943           0B             0B
├─ linux/arm64/v8       b5ac4df5e996           0B             0B
├─ linux/386            1a661359594e           0B             0B
├─ linux/ppc64le        e94d26d050d2           0B             0B
├─ linux/riscv64        72343fead60c           0B             0B
└─ linux/s390x          b862f8f4429f           0B             0B

busybox:latest          850f8d5ddea5        6.8MB         2.23MB
├─ linux/amd64          60b3536cdae2        6.8MB         2.23MB
├─ linux/arm/v5         f889ba6ea1ba           0B             0B
├─ linux/arm/v6         7967f0a7d66c           0B             0B
├─ linux/arm/v7         1fdd0d9dccc1           0B             0B
├─ linux/arm64/v8       5516c7597abc           0B             0B
├─ linux/386            99b2ea28f690           0B             0B
├─ linux/ppc64le        3b458a983d22           0B             0B
├─ linux/riscv64        a0faffa3bd8a           0B             0B
└─ linux/s390x          5255dab55671           0B             0B

hello-world:latest      8c1bdbe92e92       25.9kB         9.49kB
├─ linux/amd64          d1a8d0a4eeb6       20.4kB         4.01kB
├─ linux/arm/v5         b7478cec8e46           0B             0B
├─ linux/arm/v6         2e4eda001761           0B             0B
├─ linux/arm/v7         ecb43d43395e           0B             0B
├─ linux/arm64/v8       5099b89d7666           0B             0B
├─ linux/386            09538a1f51d3           0B             0B
├─ linux/ppc64le        5a67e54fddf8           0B             0B
├─ linux/riscv64        156fcb9ee881           0B             0B
├─ linux/s390x          0d11755bbdbe           0B             0B
├─ windows/amd64        8225ae91a11f           0B             0B
└─ windows/amd64        639df4e16baa           0B             0B

nginx:alpine            25a0ee122bb0        103MB         29.7MB
├─ linux/amd64          fce2b71d8490        102MB         28.8MB
├─ linux/arm/v6         05386f97eed3           0B             0B
├─ linux/arm/v7         507fcd96a3c3           0B             0B
├─ linux/arm64/v8       a8fb18930226           0B             0B
├─ linux/386            09eda7452f92           0B             0B
├─ linux/ppc64le        d6ae568cf0dc           0B             0B
├─ linux/riscv64        3ad05c65072c           0B             0B
└─ linux/s390x          af45f481a274           0B             0B

nginx:latest            d7651a0bea49        244MB         66.9MB
├─ linux/amd64          144b24fd704d        241MB           64MB
├─ linux/arm/v5         09546979a190           0B             0B
├─ linux/arm/v7         eee154186d57           0B             0B
├─ linux/arm64/v8       daaea3103dcf           0B             0B
├─ linux/386            6d864a60f3e6           0B             0B
├─ linux/ppc64le        39b3b382770c           0B             0B
├─ linux/riscv64        4e3207dbe76d           0B             0B
└─ linux/s390x          ba1ae1326f5f           0B             0B

postgres:17-alpine      84962f84a57f        439MB          121MB
├─ linux/amd64          a14efa697bb5        439MB          120MB
├─ linux/arm/v6         db4ee09ac5fd           0B             0B
├─ linux/arm/v7         4bbfbf0857ef           0B             0B
├─ linux/arm64/v8       9124959a4a85           0B             0B
├─ linux/386            be9b375d97d2           0B             0B
├─ linux/ppc64le        0c0c11ff9037           0B             0B
├─ linux/riscv64        e088b536bc7a           0B             0B
└─ linux/s390x          992588b93545           0B             0B

postgres:latest         a3b48114862b        681MB          176MB
├─ linux/amd64          d455254c50c6        675MB          170MB
├─ linux/arm/v5         7b8267d95739           0B             0B
├─ linux/arm/v7         5e6b8956636f           0B             0B
├─ linux/arm64/v8       d6722b8662a9           0B             0B
├─ linux/386            ebfdc9dd35ed           0B             0B
├─ linux/ppc64le        c16faf034f08           0B             0B
├─ linux/riscv64        ec66335911e8           0B             0B
└─ linux/s390x          3c3354d31e78           0B             0B

redis:alpine            7c001f908c1f        183MB         45.9MB
├─ linux/amd64          784c64a831a6        182MB         45.4MB
├─ linux/arm/v6         8292a0acb6a3           0B             0B
├─ linux/arm/v7         eb31b91a1893           0B             0B
├─ linux/arm64/v8       7477cffdefe5           0B             0B
├─ linux/386            e47ab90d3bda           0B             0B
├─ linux/ppc64le        e99768b06687           0B             0B
├─ linux/riscv64        4370ece08d08           0B             0B
└─ linux/s390x          ffa5a06ce22f           0B             0B

redis:latest            1a83f8503a70        225MB           61MB
├─ linux/amd64          2b35f3c18edf        223MB           59MB
├─ linux/arm/v5         e6f9f138084f           0B             0B
├─ linux/arm/v7         8f2461c3cb63           0B             0B
├─ linux/arm64/v8       8614ffea002b           0B             0B
├─ linux/386            a04ba75d6bfa           0B             0B
├─ linux/ppc64le        e27dd04f08a3           0B             0B
├─ linux/riscv64        430094739dcf           0B             0B
└─ linux/s390x          dd951f6d0779           0B             0B

ubuntu:24.04            541f4bc68ba6        119MB         31.7MB
├─ linux/amd64          2cdbdced2e49        117MB         29.8MB
├─ linux/arm/v7         724e16a29897           0B             0B
├─ linux/arm64/v8       90aa95dc2dc1           0B             0B
├─ linux/ppc64le        52b7a3342008           0B             0B
├─ linux/riscv64        f8becc51cbaf           0B             0B
└─ linux/s390x          b32ecb6cd23f           0B             0B

ubuntu:latest           a8417def3fc3        163MB         45.9MB
├─ linux/amd64          59ece4bf6b7e        159MB         42.2MB
├─ linux/arm/v7         6d35431a23b1           0B             0B
├─ linux/arm64/v8       342e1ed93443           0B             0B
├─ linux/ppc64le        b597c64c6ee7           0B             0B
├─ linux/riscv64        3372fd8d4a82           0B             0B
└─ linux/s390x          97e6034e5fad           0B             0B
[exit 0]
```

## `docker images nginx`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE          ID             DISK USAGE   CONTENT SIZE   EXTRA
nginx:alpine   25a0ee122bb0        103MB         29.7MB
nginx:latest   d7651a0bea49        244MB         66.9MB
[exit 0]
```

## `docker images nginx:alpine`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE          ID             DISK USAGE   CONTENT SIZE   EXTRA
nginx:alpine   25a0ee122bb0        103MB         29.7MB
[exit 0]
```

## `docker images nope`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE   ID             DISK USAGE   CONTENT SIZE   EXTRA
[exit 0]
```

## `docker images --filter reference=nginx`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE          ID             DISK USAGE   CONTENT SIZE   EXTRA
nginx:alpine   25a0ee122bb0        103MB         29.7MB
nginx:latest   d7651a0bea49        244MB         66.9MB
[exit 0]
```

## `docker images --filter dangling=true`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE   ID             DISK USAGE   CONTENT SIZE   EXTRA
[exit 0]
```

## `docker images --filter dangling=false`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE                ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:3.24          f59abe656b69         13MB         3.94MB
alpine:latest        deacde40308b       13.1MB         3.97MB
busybox:latest       850f8d5ddea5        6.8MB         2.23MB
hello-world:latest   8c1bdbe92e92       25.9kB         9.49kB
nginx:alpine         25a0ee122bb0        103MB         29.7MB
nginx:latest         d7651a0bea49        244MB         66.9MB
postgres:17-alpine   84962f84a57f        439MB          121MB
postgres:latest      a3b48114862b        681MB          176MB
redis:alpine         7c001f908c1f        183MB         45.9MB
redis:latest         1a83f8503a70        225MB           61MB
ubuntu:24.04         541f4bc68ba6        119MB         31.7MB
ubuntu:latest        a8417def3fc3        163MB         45.9MB
[exit 0]
```

## `docker images --format '{{.Repository}}:{{.Tag}}'`

```text
redis:latest
postgres:latest
nginx:latest
postgres:17-alpine
alpine:latest
ubuntu:24.04
nginx:alpine
redis:alpine
alpine:3.24
busybox:latest
hello-world:latest
ubuntu:latest
[exit 0]
```

## `docker images --format 'table {{.Repository}}\t{{.Tag}}\t{{.ID}}\t{{.Size}}'`

```text
REPOSITORY    TAG         IMAGE ID       SIZE
redis         latest      1a83f8503a70   225MB
postgres      latest      a3b48114862b   681MB
nginx         latest      d7651a0bea49   244MB
postgres      17-alpine   84962f84a57f   439MB
alpine        latest      deacde40308b   13.1MB
ubuntu        24.04       541f4bc68ba6   119MB
nginx         alpine      25a0ee122bb0   103MB
redis         alpine      7c001f908c1f   183MB
alpine        3.24        f59abe656b69   13MB
busybox       latest      850f8d5ddea5   6.8MB
hello-world   latest      8c1bdbe92e92   25.9kB
ubuntu        latest      a8417def3fc3   163MB
[exit 0]
```

## `docker images`

```text
IMAGE                ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:3.24          f59abe656b69         13MB         3.94MB
alpine:latest        deacde40308b       13.1MB         3.97MB
busybox:latest       850f8d5ddea5        6.8MB         2.23MB
hello-world:latest   8c1bdbe92e92       25.9kB         9.49kB
nginx:alpine         25a0ee122bb0        103MB         29.7MB
nginx:latest         d7651a0bea49        244MB         66.9MB
postgres:17-alpine   84962f84a57f        439MB          121MB
postgres:latest      a3b48114862b        681MB          176MB
redis:alpine         7c001f908c1f        183MB         45.9MB
redis:latest         1a83f8503a70        225MB           61MB
ubuntu:24.04         541f4bc68ba6        119MB         31.7MB
ubuntu:latest        a8417def3fc3        163MB         45.9MB
[exit 0]
```

## `docker images | grep nginx`

```text
nginx:alpine         25a0ee122bb0        103MB         29.7MB
nginx:latest         d7651a0bea49        244MB         66.9MB
[exit 0]
```

## `docker images -q`

```text
1a83f8503a70
a3b48114862b
d7651a0bea49
84962f84a57f
deacde40308b
541f4bc68ba6
25a0ee122bb0
7c001f908c1f
f59abe656b69
850f8d5ddea5
8c1bdbe92e92
a8417def3fc3
[exit 0]
```

## `docker image ls`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE                ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:3.24          f59abe656b69         13MB         3.94MB
alpine:latest        deacde40308b       13.1MB         3.97MB
busybox:latest       850f8d5ddea5        6.8MB         2.23MB
hello-world:latest   8c1bdbe92e92       25.9kB         9.49kB
nginx:alpine         25a0ee122bb0        103MB         29.7MB
nginx:latest         d7651a0bea49        244MB         66.9MB
postgres:17-alpine   84962f84a57f        439MB          121MB
postgres:latest      a3b48114862b        681MB          176MB
redis:alpine         7c001f908c1f        183MB         45.9MB
redis:latest         1a83f8503a70        225MB           61MB
ubuntu:24.04         541f4bc68ba6        119MB         31.7MB
ubuntu:latest        a8417def3fc3        163MB         45.9MB
[exit 0]
```

## `docker history hello-world`

```text
IMAGE          CREATED        CREATED BY                SIZE      COMMENT
8c1bdbe92e92   9 months ago   CMD ["/hello"]            0B        buildkit.dockerfile.v0
<missing>      9 months ago   COPY hello / # buildkit   16.4kB    buildkit.dockerfile.v0
[exit 0]
```

## `docker history alpine`

```text
IMAGE          CREATED       CREATED BY                                      SIZE      COMMENT
deacde40308b   11 days ago   CMD ["/bin/sh"]                                 0B        buildkit.dockerfile.v0
<missing>      11 days ago   ADD alpine-minirootfs-3.25.1-x86_64.tar.gz /…   9.12MB    buildkit.dockerfile.v0
[exit 0]
```

## `docker history alpine:3.24`

```text
IMAGE          CREATED       CREATED BY                                      SIZE      COMMENT
f59abe656b69   7 weeks ago   CMD ["/bin/sh"]                                 0B        buildkit.dockerfile.v0
<missing>      7 weeks ago   ADD alpine-minirootfs-3.24.4-x86_64.tar.gz /…   9.09MB    buildkit.dockerfile.v0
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

## `docker history nginx`

```text
IMAGE          CREATED      CREATED BY                                      SIZE      COMMENT
d7651a0bea49   8 days ago   CMD ["nginx" "-g" "daemon off;"]                0B        buildkit.dockerfile.v0
<missing>      8 days ago   STOPSIGNAL SIGQUIT                              0B        buildkit.dockerfile.v0
<missing>      8 days ago   EXPOSE map[80/tcp:{}]                           0B        buildkit.dockerfile.v0
<missing>      8 days ago   ENTRYPOINT ["/docker-entrypoint.sh"]            0B        buildkit.dockerfile.v0
<missing>      8 days ago   COPY 30-tune-worker-processes.sh /docker-ent…   16.4kB    buildkit.dockerfile.v0
<missing>      8 days ago   COPY 20-envsubst-on-templates.sh /docker-ent…   12.3kB    buildkit.dockerfile.v0
<missing>      8 days ago   COPY 15-local-resolvers.envsh /docker-entryp…   12.3kB    buildkit.dockerfile.v0
<missing>      8 days ago   COPY 10-listen-on-ipv6-by-default.sh /docker…   12.3kB    buildkit.dockerfile.v0
<missing>      8 days ago   COPY docker-entrypoint.sh / # buildkit          8.19kB    buildkit.dockerfile.v0
<missing>      8 days ago   RUN /bin/sh -c set -x     && groupadd --syst…   88.9MB    buildkit.dockerfile.v0
<missing>      8 days ago   ENV DYNPKG_RELEASE=1~trixie                     0B        buildkit.dockerfile.v0
<missing>      8 days ago   ENV PKG_RELEASE=1~trixie                        0B        buildkit.dockerfile.v0
<missing>      8 days ago   ENV ACME_VERSION=0.4.2                          0B        buildkit.dockerfile.v0
<missing>      8 days ago   ENV NJS_RELEASE=1~trixie                        0B        buildkit.dockerfile.v0
<missing>      8 days ago   ENV NJS_VERSION=1.0.2                           0B        buildkit.dockerfile.v0
<missing>      8 days ago   ENV NGINX_VERSION=1.31.11                       0B        buildkit.dockerfile.v0
<missing>      8 days ago   LABEL maintainer=NGINX Docker Maintainers <d…   0B        buildkit.dockerfile.v0
<missing>      9 days ago   # debian.sh --arch 'amd64' out/ 'trixie' '@1…   88MB      debuerreotype 0.18
[exit 0]
```

## `docker history redis:alpine`

```text
IMAGE          CREATED       CREATED BY                                      SIZE      COMMENT
7c001f908c1f   2 weeks ago   CMD ["redis-server"]                            0B        buildkit.dockerfile.v0
<missing>      2 weeks ago   EXPOSE map[6379/tcp:{}]                         0B        buildkit.dockerfile.v0
<missing>      2 weeks ago   ENTRYPOINT ["docker-entrypoint.sh"]             0B        buildkit.dockerfile.v0
<missing>      2 weeks ago   COPY docker-entrypoint.sh /usr/local/bin/ # …   24.6kB    buildkit.dockerfile.v0
<missing>      2 weeks ago   WORKDIR /data                                   4.1kB     buildkit.dockerfile.v0
<missing>      2 weeks ago   RUN |2 REDIS_DOWNLOAD_URL=https://github.com…   8.19kB    buildkit.dockerfile.v0
<missing>      2 weeks ago   RUN |2 REDIS_DOWNLOAD_URL=https://github.com…   126MB     buildkit.dockerfile.v0
<missing>      2 weeks ago   ARG REDIS_DOWNLOAD_SHA=29541480b7c953f555e18…   0B        buildkit.dockerfile.v0
<missing>      2 weeks ago   ARG REDIS_DOWNLOAD_URL=https://github.com/re…   0B        buildkit.dockerfile.v0
<missing>      2 weeks ago   ENV REDIS_VERSION=8.12.2                        0B        buildkit.dockerfile.v0
<missing>      2 weeks ago   RUN /bin/sh -c set -eux;  apk add --no-cache…   1.75MB    buildkit.dockerfile.v0
<missing>      2 weeks ago   RUN /bin/sh -c set -eux;  addgroup -S -g 100…   41kB      buildkit.dockerfile.v0
<missing>      7 weeks ago   CMD ["/bin/sh"]                                 0B        buildkit.dockerfile.v0
<missing>      7 weeks ago   ADD alpine-minirootfs-3.23.8-x86_64.tar.gz /…   9.08MB    buildkit.dockerfile.v0
[exit 0]
```

## `docker history redis`

```text
IMAGE          CREATED      CREATED BY                                      SIZE      COMMENT
1a83f8503a70   8 days ago   CMD ["redis-server"]                            0B        buildkit.dockerfile.v0
<missing>      8 days ago   EXPOSE map[6379/tcp:{}]                         0B        buildkit.dockerfile.v0
<missing>      8 days ago   ENTRYPOINT ["docker-entrypoint.sh"]             0B        buildkit.dockerfile.v0
<missing>      8 days ago   COPY docker-entrypoint.sh /usr/local/bin/ # …   24.6kB    buildkit.dockerfile.v0
<missing>      8 days ago   WORKDIR /data                                   4.1kB     buildkit.dockerfile.v0
<missing>      8 days ago   RUN |2 REDIS_DOWNLOAD_URL=https://github.com…   8.19kB    buildkit.dockerfile.v0
<missing>      8 days ago   RUN |2 REDIS_DOWNLOAD_URL=https://github.com…   75.8MB    buildkit.dockerfile.v0
<missing>      8 days ago   ARG REDIS_DOWNLOAD_SHA=29541480b7c953f555e18…   0B        buildkit.dockerfile.v0
<missing>      8 days ago   ARG REDIS_DOWNLOAD_URL=https://github.com/re…   0B        buildkit.dockerfile.v0
<missing>      8 days ago   ENV REDIS_VERSION=8.12.2                        0B        buildkit.dockerfile.v0
<missing>      8 days ago   RUN /bin/sh -c set -eux;  apt-get update;  a…   45.1kB    buildkit.dockerfile.v0
<missing>      8 days ago   RUN /bin/sh -c set -eux;  groupadd -r -g 999…   41kB      buildkit.dockerfile.v0
<missing>      9 days ago   # debian.sh --arch 'amd64' out/ 'trixie' '@1…   88MB      debuerreotype 0.18
[exit 0]
```

## `docker history busybox`

```text
IMAGE          CREATED        CREATED BY                          SIZE      COMMENT
850f8d5ddea5   7 months ago   BusyBox 1.38.0 (glibc), Debian 13   4.58MB
[exit 0]
```

## `docker history ubuntu`

```text
IMAGE          CREATED       CREATED BY                                      SIZE      COMMENT
a8417def3fc3   4 weeks ago   umoci raw add-layer --image /home/buildd/roc…   12.3kB    Add rock control metadata
<missing>      4 weeks ago   umoci config --image /home/buildd/rockcraft-…   0B        Set annotations
<missing>      4 weeks ago   umoci config --image /home/buildd/rockcraft-…   0B        Set labels
<missing>      4 weeks ago   umoci config --image /home/buildd/rockcraft-…   0B        Set default PATH for bare-based rock
<missing>      4 weeks ago   umoci config --image /home/buildd/rockcraft-…   0B        Set default commands
<missing>      4 weeks ago   umoci config --image /home/buildd/rockcraft-…   0B        Set entrypoint
<missing>      4 weeks ago   umoci raw add-layer --image /home/buildd/roc…   117MB
[exit 0]
```

## `docker history ubuntu:24.04`

```text
IMAGE          CREATED       CREATED BY                                      SIZE      COMMENT
541f4bc68ba6   12 days ago   /bin/sh -c #(nop)  CMD ["/bin/bash"]            0B
<missing>      12 days ago   /bin/sh -c #(nop) ADD file:386e8095830c34a79…   87.7MB
<missing>      12 days ago   /bin/sh -c #(nop)  LABEL org.opencontainers.…   0B
<missing>      12 days ago   /bin/sh -c #(nop)  ARG LAUNCHPAD_BUILD_ARCH     0B
<missing>      12 days ago   /bin/sh -c #(nop)  ARG RELEASE                  0B
[exit 0]
```

## `docker history postgres`

```text
IMAGE          CREATED      CREATED BY                                      SIZE      COMMENT
a3b48114862b   8 days ago   CMD ["postgres"]                                0B        buildkit.dockerfile.v0
<missing>      8 days ago   EXPOSE map[5432/tcp:{}]                         0B        buildkit.dockerfile.v0
<missing>      8 days ago   STOPSIGNAL SIGINT                               0B        buildkit.dockerfile.v0
<missing>      8 days ago   ENTRYPOINT ["docker-entrypoint.sh"]             0B        buildkit.dockerfile.v0
<missing>      8 days ago   RUN /bin/sh -c ln -sT docker-ensure-initdb.s…   16.4kB    buildkit.dockerfile.v0
<missing>      8 days ago   COPY docker-entrypoint.sh docker-ensure-init…   36.9kB    buildkit.dockerfile.v0
<missing>      8 days ago   VOLUME [/var/lib/postgresql]                    0B        buildkit.dockerfile.v0
<missing>      8 days ago   ENV PGDATA=/var/lib/postgresql/19/docker        0B        buildkit.dockerfile.v0
<missing>      8 days ago   RUN /bin/sh -c set -eux;  dpkg-divert --add …   139kB     buildkit.dockerfile.v0
<missing>      8 days ago   RUN /bin/sh -c set -ex;   export PYTHONDONTW…   365MB     buildkit.dockerfile.v0
<missing>      8 days ago   ENV PG_VERSION=19.0-2.pgdg13+1                  0B        buildkit.dockerfile.v0
<missing>      8 days ago   ENV PATH=/usr/local/sbin:/usr/local/bin:/usr…   0B        buildkit.dockerfile.v0
<missing>      8 days ago   ENV PG_MAJOR=19                                 0B        buildkit.dockerfile.v0
<missing>      8 days ago   RUN /bin/sh -c set -ex;  key='B97B0AFCAA1A47…   24.6kB    buildkit.dockerfile.v0
<missing>      8 days ago   RUN /bin/sh -c mkdir /docker-entrypoint-init…   8.19kB    buildkit.dockerfile.v0
<missing>      8 days ago   RUN /bin/sh -c set -eux;  apt-get update;  a…   3.83MB    buildkit.dockerfile.v0
<missing>      8 days ago   ENV LANG=en_US.utf8                             0B        buildkit.dockerfile.v0
<missing>      8 days ago   RUN /bin/sh -c set -eux;  if [ -f /etc/dpkg/…   27.3MB    buildkit.dockerfile.v0
<missing>      8 days ago   RUN /bin/sh -c set -eux;  savedAptMark="$(ap…   3.76MB    buildkit.dockerfile.v0
<missing>      8 days ago   ENV GOSU_VERSION=1.20                           0B        buildkit.dockerfile.v0
<missing>      8 days ago   RUN /bin/sh -c set -ex;  apt-get update;  ap…   16.9MB    buildkit.dockerfile.v0
<missing>      8 days ago   RUN /bin/sh -c set -eux;  groupadd -r postgr…   81.9kB    buildkit.dockerfile.v0
<missing>      9 days ago   # debian.sh --arch 'amd64' out/ 'trixie' '@1…   88MB      debuerreotype 0.18
[exit 0]
```

## `docker history postgres:17-alpine`

```text
IMAGE          CREATED       CREATED BY                                      SIZE      COMMENT
84962f84a57f   11 days ago   CMD ["postgres"]                                0B        buildkit.dockerfile.v0
<missing>      11 days ago   EXPOSE map[5432/tcp:{}]                         0B        buildkit.dockerfile.v0
<missing>      11 days ago   STOPSIGNAL SIGINT                               0B        buildkit.dockerfile.v0
<missing>      11 days ago   ENTRYPOINT ["docker-entrypoint.sh"]             0B        buildkit.dockerfile.v0
<missing>      11 days ago   RUN /bin/sh -c ln -sT docker-ensure-initdb.s…   16.4kB    buildkit.dockerfile.v0
<missing>      11 days ago   COPY docker-entrypoint.sh docker-ensure-init…   36.9kB    buildkit.dockerfile.v0
<missing>      11 days ago   VOLUME [/var/lib/postgresql/data]               0B        buildkit.dockerfile.v0
<missing>      11 days ago   RUN /bin/sh -c install --verbose --directory…   20.5kB    buildkit.dockerfile.v0
<missing>      11 days ago   ENV PGDATA=/var/lib/postgresql/data             0B        buildkit.dockerfile.v0
<missing>      11 days ago   RUN /bin/sh -c set -eux;  cp -v /usr/local/s…   86kB      buildkit.dockerfile.v0
<missing>      11 days ago   RUN /bin/sh -c set -eux;   wget -O postgresq…   307MB     buildkit.dockerfile.v0
<missing>      11 days ago   ENV DOCKER_PG_LLVM_DEPS=llvm22-dev   clang22    0B        buildkit.dockerfile.v0
<missing>      11 days ago   ENV PG_SHA256=9cf136a703d8ee2f83465c43be4e9e…   0B        buildkit.dockerfile.v0
<missing>      11 days ago   ENV PG_VERSION=17.12                            0B        buildkit.dockerfile.v0
<missing>      11 days ago   ENV PG_MAJOR=17                                 0B        buildkit.dockerfile.v0
<missing>      11 days ago   RUN /bin/sh -c mkdir /docker-entrypoint-init…   8.19kB    buildkit.dockerfile.v0
<missing>      11 days ago   ENV LANG=en_US.utf8                             0B        buildkit.dockerfile.v0
<missing>      11 days ago   RUN /bin/sh -c set -eux;   apk add --no-cach…   2.05MB    buildkit.dockerfile.v0
<missing>      11 days ago   ENV GOSU_VERSION=1.20                           0B        buildkit.dockerfile.v0
<missing>      11 days ago   RUN /bin/sh -c set -eux;  addgroup -g 70 -S …   53.2kB    buildkit.dockerfile.v0
<missing>      11 days ago   CMD ["/bin/sh"]                                 0B        buildkit.dockerfile.v0
<missing>      11 days ago   ADD alpine-minirootfs-3.25.1-x86_64.tar.gz /…   9.12MB    buildkit.dockerfile.v0
[exit 0]
```

## `docker history --no-trunc alpine`

```text
IMAGE                                                                     CREATED       CREATED BY                                                SIZE      COMMENT
sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e   11 days ago   CMD ["/bin/sh"]                                           0B        buildkit.dockerfile.v0
<missing>                                                                 11 days ago   ADD alpine-minirootfs-3.25.1-x86_64.tar.gz / # buildkit   9.12MB    buildkit.dockerfile.v0
[exit 0]
```

## `docker history -q nginx:alpine`

```text
25a0ee122bb0
<missing>
<missing>
<missing>
<missing>
<missing>
<missing>
<missing>
<missing>
<missing>
<missing>
<missing>
<missing>
<missing>
<missing>
<missing>
<missing>
<missing>
<missing>
<missing>
[exit 0]
```

## `docker history -H=false alpine`

```text
IMAGE          CREATED AT             CREATED BY                                      SIZE      COMMENT
deacde40308b   2026-12-16T01:13:48Z   CMD ["/bin/sh"]                                 0         buildkit.dockerfile.v0
<missing>      2026-12-16T01:13:48Z   ADD alpine-minirootfs-3.25.1-x86_64.tar.gz /…   9121792   buildkit.dockerfile.v0
[exit 0]
```

## `docker history nope`

```text
Error response from daemon: No such image: nope:latest
[exit 1]
```

## `docker image inspect nope`

```text
[]
Error response from daemon: No such image: nope:latest
[exit 1]
```

## `docker inspect nope`

```text
[]
error: no such object: nope
[exit 1]
```

## `docker inspect alpine`

```text
[
    {
        "Id": "sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e",
        "RepoTags": [
            "alpine:latest"
        ],
        "RepoDigests": [
            "alpine@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e"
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
            "LastTagTime": "2026-12-27T20:36:08.432720809Z"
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

## `docker inspect --type image alpine`

```text
[
    {
        "Id": "sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e",
        "RepoTags": [
            "alpine:latest"
        ],
        "RepoDigests": [
            "alpine@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e"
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
            "LastTagTime": "2026-12-27T20:36:08.432720809Z"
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

## `docker inspect --type container alpine`

```text
[]
Error response from daemon: No such container: alpine
[exit 1]
```

## `docker inspect --format '{{.Config.ExposedPorts}}' nginx:alpine`

```text
map[80/tcp:{}]
[exit 0]
```

## `docker inspect --format '{{json .Config.ExposedPorts}}' nginx:alpine`

```text
{"80/tcp":{}}
[exit 0]
```

## `docker inspect --format '{{.Id}} {{.Created}} {{.Size}}' alpine`

```text
sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 2026-12-16T01:13:48.182679512Z 12997242
[exit 0]
```

## `docker inspect --format '{{json .Config}}' alpine`

```text
{"Env":["PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"],"Cmd":["/bin/sh"],"WorkingDir":"/"}
[exit 0]
```

## `docker inspect --format '{{json .RootFS}}' alpine`

```text
{"Type":"layers","Layers":["sha256:192ef72f2d77ba1ab2ecf129e48326122398b53a3b67f8b5301e97c807a02eb3"]}
[exit 0]
```

## `for i in hello-world alpine alpine:3.24 nginx:alpine nginx redis:alpine redis busybox ubuntu ubuntu:24.04 postgres postgres:17-alpine; do echo "=== $i"; docker image inspect "$i"; done`

```text
=== hello-world
[
    {
        "Id": "sha256:8c1bdbe92e92a6c632bd8ece95b3547a40c7607df1e44fd91f649a030a4abdd1",
        "RepoTags": [
            "hello-world:latest"
        ],
        "RepoDigests": [
            "hello-world@sha256:8c1bdbe92e92a6c632bd8ece95b3547a40c7607df1e44fd91f649a030a4abdd1"
        ],
        "Comment": "buildkit.dockerfile.v0",
        "Created": "2026-03-23T21:33:59.562202219Z",
        "Config": {
            "Env": [
                "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
            ],
            "Cmd": [
                "/hello"
            ],
            "WorkingDir": "/"
        },
        "Architecture": "amd64",
        "Os": "linux",
        "Size": 20399,
        "RootFS": {
            "Type": "layers",
            "Layers": [
                "sha256:897b3f2a7c1bc2f3d02432f7892fe31c6272c521ad4d70257df624504a3238b4"
            ]
        },
        "Metadata": {
            "LastTagTime": "2026-12-27T20:17:46.562972697Z"
        },
        "Descriptor": {
            "mediaType": "application/vnd.oci.image.index.v1+json",
            "digest": "sha256:8c1bdbe92e92a6c632bd8ece95b3547a40c7607df1e44fd91f649a030a4abdd1",
            "size": 11062
        },
        "Identity": {
            "Pull": [
                {
                    "Repository": "docker.io/library/hello-world"
                }
            ]
        }
    }
]
=== alpine
[
    {
        "Id": "sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e",
        "RepoTags": [
            "alpine:latest"
        ],
        "RepoDigests": [
            "alpine@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e"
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
            "LastTagTime": "2026-12-27T20:36:08.432720809Z"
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
=== alpine:3.24
[
    {
        "Id": "sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf",
        "RepoTags": [
            "alpine:3.24"
        ],
        "RepoDigests": [
            "alpine@sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf"
        ],
        "Comment": "buildkit.dockerfile.v0",
        "Created": "2026-11-05T18:00:28.583714131Z",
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
        "Size": 12944330,
        "RootFS": {
            "Type": "layers",
            "Layers": [
                "sha256:75f1d9657d880da5f75298e8f40e9928bb6e260c50d26f97af196845307e3064"
            ]
        },
        "Metadata": {
            "LastTagTime": "2026-12-27T20:18:47.427440023Z"
        },
        "Descriptor": {
            "mediaType": "application/vnd.oci.image.index.v1+json",
            "digest": "sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf",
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
=== nginx:alpine
[
    {
        "Id": "sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8",
        "RepoTags": [
            "nginx:alpine"
        ],
        "RepoDigests": [
            "nginx@sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8"
        ],
        "Comment": "buildkit.dockerfile.v0",
        "Created": "2026-12-09T21:18:33.198352844Z",
        "Config": {
            "ExposedPorts": {
                "80/tcp": {}
            },
            "Env": [
                "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
                "NGINX_VERSION=1.31.11",
                "PKG_RELEASE=1",
                "DYNPKG_RELEASE=1",
                "NJS_VERSION=1.0.2",
                "NJS_RELEASE=1",
                "ACME_VERSION=0.4.2"
            ],
            "Entrypoint": [
                "/docker-entrypoint.sh"
            ],
            "Cmd": [
                "nginx",
                "-g",
                "daemon off;"
            ],
            "WorkingDir": "/",
            "Labels": {
                "maintainer": "NGINX Docker Maintainers <docker-maint@nginx.com>"
            },
            "StopSignal": "SIGQUIT"
        },
        "Architecture": "amd64",
        "Os": "linux",
        "Size": 102161978,
        "RootFS": {
            "Type": "layers",
            "Layers": [
                "sha256:75f1d9657d880da5f75298e8f40e9928bb6e260c50d26f97af196845307e3064",
                "sha256:2497589433b196e119cd5ce52f55e6af38c49f7dc4523cef3497d43a989935ae",
                "sha256:e15f79770c732ebd57dc71a225bbe2f1e7f87f4c1ba5e5caede7f5b8f22c1201",
                "sha256:16c8ac43cfa8535617574113572dbfe57b53d13ca0efe29c12e5ce1bcf5b26cc",
                "sha256:9d5b4891171074a06dd75e6de746d6674cffcd79aea80b27d96f8b373f84720b",
                "sha256:0a0dae3cb6d08ac07be5ddc5b50e911a91b507b16e04de7eff12d80b1882f202",
                "sha256:f913be0497e6083e89eb025dcf3b89cb010378befd3935e0096942e297f26cb9",
                "sha256:93fcd1b9836f63dbb1ce4eb0ac2aa20d72a5ca68cbc3dc5a899cacded2ab5101"
            ]
        },
        "Metadata": {
            "LastTagTime": "2026-12-27T20:18:40.503775695Z"
        },
        "Descriptor": {
            "mediaType": "application/vnd.oci.image.index.v1+json",
            "digest": "sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8",
            "size": 10349
        },
        "Identity": {
            "Pull": [
                {
                    "Repository": "docker.io/library/nginx"
                }
            ]
        }
    }
]
=== nginx
[
    {
        "Id": "sha256:d7651a0bea498cc758e97b83fd83bfd43971169f4a5ef8009ccda1cec48813e7",
        "RepoTags": [
            "nginx:latest"
        ],
        "RepoDigests": [
            "nginx@sha256:d7651a0bea498cc758e97b83fd83bfd43971169f4a5ef8009ccda1cec48813e7"
        ],
        "Comment": "buildkit.dockerfile.v0",
        "Created": "2026-12-19T02:17:17.916414205Z",
        "Config": {
            "ExposedPorts": {
                "80/tcp": {}
            },
            "Env": [
                "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
                "NGINX_VERSION=1.31.11",
                "NJS_VERSION=1.0.2",
                "NJS_RELEASE=1~trixie",
                "ACME_VERSION=0.4.2",
                "PKG_RELEASE=1~trixie",
                "DYNPKG_RELEASE=1~trixie"
            ],
            "Entrypoint": [
                "/docker-entrypoint.sh"
            ],
            "Cmd": [
                "nginx",
                "-g",
                "daemon off;"
            ],
            "Labels": {
                "maintainer": "NGINX Docker Maintainers <docker-maint@nginx.com>"
            },
            "StopSignal": "SIGQUIT"
        },
        "Architecture": "amd64",
        "Os": "linux",
        "Size": 241014140,
        "RootFS": {
            "Type": "layers",
            "Layers": [
                "sha256:5b11032656790007429937b1b817bd11c005fbae30d9dc7733e7fadbe47c8f92",
                "sha256:234bb3630af379bffe8d17e43651ecbafc054cf5ce42e787c398c74bfe927ef3",
                "sha256:095dbd25d9666f09d5fd1841c0590306a58ccc9db3b16937e053396f26ae33d8",
                "sha256:b17bf111df3fba0f051e992191b3f7cb4e12b392eabae2ab4b8e54b2437448db",
                "sha256:b463c603901a9fd084e3d832de84d52951e7b1e4689d4d096c03cf54a0a7507b",
                "sha256:b913945e87d3261aee1e73a6cd38f0000d7b651554b9ad2285064b83ff74e653",
                "sha256:71c7f081c820e825bbdba0938bd16994f2bb032b0c31654575eb3022b12776ab"
            ]
        },
        "Metadata": {
            "LastTagTime": "2026-12-27T20:20:37.067527366Z"
        },
        "Descriptor": {
            "mediaType": "application/vnd.oci.image.index.v1+json",
            "digest": "sha256:d7651a0bea498cc758e97b83fd83bfd43971169f4a5ef8009ccda1cec48813e7",
            "size": 10236
        },
        "Identity": {
            "Pull": [
                {
                    "Repository": "docker.io/library/nginx"
                }
            ]
        }
    }
]
=== redis:alpine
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
            "LastTagTime": "2026-12-27T20:22:20.915344385Z"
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
=== redis
[
    {
        "Id": "sha256:1a83f8503a70bf0197c8a1dbf96a12ade5954714e9170955cc6e9159431b7a71",
        "RepoTags": [
            "redis:latest"
        ],
        "RepoDigests": [
            "redis@sha256:1a83f8503a70bf0197c8a1dbf96a12ade5954714e9170955cc6e9159431b7a71"
        ],
        "Comment": "buildkit.dockerfile.v0",
        "Created": "2026-12-19T02:39:42.187825243Z",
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
        "Size": 222851355,
        "RootFS": {
            "Type": "layers",
            "Layers": [
                "sha256:5b11032656790007429937b1b817bd11c005fbae30d9dc7733e7fadbe47c8f92",
                "sha256:4f04104b84573c98f5566c7ced627c940d736ffee5b244c21e9318455845b61a",
                "sha256:06f34fb8c9fbeed8ee2079c91543ce6e94ed06107f3fe66e3b7200b969c5e3d4",
                "sha256:b3a23b2c692ae976a885a4c6c425c87ec1522908aaa76d18b8412172f95f941f",
                "sha256:33885a16d0eea8e048d90d6a4270287c2b8565a7c141ed72076d0dc6c36cfe4d",
                "sha256:5f70bf18a086007016e948b04aed3b82103a36bea41755b6cddfaf10ace3c6ef",
                "sha256:cac4c162247ef89511049f02153fa9f8cdbecb80cac4d220db1df98f7cf67546"
            ]
        },
        "Metadata": {
            "LastTagTime": "2026-12-27T20:23:25.973754466Z"
        },
        "Descriptor": {
            "mediaType": "application/vnd.oci.image.index.v1+json",
            "digest": "sha256:1a83f8503a70bf0197c8a1dbf96a12ade5954714e9170955cc6e9159431b7a71",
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
=== busybox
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
            "LastTagTime": "2026-12-27T20:23:32.530978495Z"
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
=== ubuntu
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
            "LastTagTime": "2026-12-27T20:26:02.268604238Z"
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
=== ubuntu:24.04
[
    {
        "Id": "sha256:541f4bc68ba6724c7bbf055e3f8e9fd1be134f690a5521a22e7904249ed82f09",
        "RepoTags": [
            "ubuntu:24.04"
        ],
        "RepoDigests": [
            "ubuntu@sha256:541f4bc68ba6724c7bbf055e3f8e9fd1be134f690a5521a22e7904249ed82f09"
        ],
        "Created": "2026-12-14T21:28:37.364119692Z",
        "Config": {
            "Env": [
                "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
            ],
            "Cmd": [
                "/bin/bash"
            ],
            "Labels": {
                "org.opencontainers.image.version": "24.04"
            }
        },
        "Architecture": "amd64",
        "Os": "linux",
        "Size": 117452701,
        "RootFS": {
            "Type": "layers",
            "Layers": [
                "sha256:855889d32447ce372fa8c98ee62f260af318983a1580b4470812cfb1e5a75124"
            ]
        },
        "Metadata": {
            "LastTagTime": "2026-12-27T20:28:08.604724142Z"
        },
        "Descriptor": {
            "mediaType": "application/vnd.oci.image.index.v1+json",
            "digest": "sha256:541f4bc68ba6724c7bbf055e3f8e9fd1be134f690a5521a22e7904249ed82f09",
            "size": 6688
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
=== postgres
[
    {
        "Id": "sha256:a3b48114862b375a73475637947e96ac529f8833eb805f85e9b3c7257e5f03e8",
        "RepoTags": [
            "postgres:latest"
        ],
        "RepoDigests": [
            "postgres@sha256:a3b48114862b375a73475637947e96ac529f8833eb805f85e9b3c7257e5f03e8"
        ],
        "Comment": "buildkit.dockerfile.v0",
        "Created": "2026-12-19T02:30:59.1711196Z",
        "Config": {
            "ExposedPorts": {
                "5432/tcp": {}
            },
            "Env": [
                "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/usr/lib/postgresql/19/bin",
                "GOSU_VERSION=1.20",
                "LANG=en_US.utf8",
                "PG_MAJOR=19",
                "PG_VERSION=19.0-2.pgdg13+1",
                "PGDATA=/var/lib/postgresql/19/docker"
            ],
            "Entrypoint": [
                "docker-entrypoint.sh"
            ],
            "Cmd": [
                "postgres"
            ],
            "Volumes": {
                "/var/lib/postgresql": {}
            },
            "StopSignal": "SIGINT"
        },
        "Architecture": "amd64",
        "Os": "linux",
        "Size": 674784772,
        "RootFS": {
            "Type": "layers",
            "Layers": [
                "sha256:5b11032656790007429937b1b817bd11c005fbae30d9dc7733e7fadbe47c8f92",
                "sha256:c32b33dab71bf6b76c703f8fb6446b9abb6f14b0e26da214797694712ad2ad36",
                "sha256:3418e0b5fb576a0fe6c0705efd313ba677451251690ed5b5ceac897031eaa9df",
                "sha256:6e43084a3701cbc636d752ec30742fb201d0164c47945305acf1a149b14d6cbf",
                "sha256:8ad2218074470cad16a8e59ebcd1aeda923306c62983863c3c2f16d80dbfc474",
                "sha256:82e9282abb96a1758df0b9a388a0f83cd89ee820a3d15753e006e55e37ea1ea3",
                "sha256:1718bd342f622096ac2977fa19e1a2214e830cd4a5581247fbb4309bb4d54e0b",
                "sha256:27727ebd0c4024e3947bcb0f15a1133bbf6744a9596306b8dd663d444178a16f",
                "sha256:b29af00bc596554783f457d00fa068a262ea0167e8b888f5631311d689088941",
                "sha256:e5cb68db02d23bc7e3c16ec984b0df97a1e4026704efb0cc0e077cb743c9aa46",
                "sha256:94d046150abe5a3e2bcd37e7b23870a149201b57daaa9589182ce1f75d312b02",
                "sha256:3726d851cc47ddc925c87af55f48d25bccb473915d6ecde1ec66ccd4eadd55ee"
            ]
        },
        "Metadata": {
            "LastTagTime": "2026-12-27T20:31:40.141683892Z"
        },
        "Descriptor": {
            "mediaType": "application/vnd.oci.image.index.v1+json",
            "digest": "sha256:a3b48114862b375a73475637947e96ac529f8833eb805f85e9b3c7257e5f03e8",
            "size": 10229
        },
        "Identity": {
            "Pull": [
                {
                    "Repository": "docker.io/library/postgres"
                }
            ]
        }
    }
]
=== postgres:17-alpine
[
    {
        "Id": "sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325",
        "RepoTags": [
            "postgres:17-alpine"
        ],
        "RepoDigests": [
            "postgres@sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325"
        ],
        "Comment": "buildkit.dockerfile.v0",
        "Created": "2026-12-16T02:25:28.29641059Z",
        "Config": {
            "ExposedPorts": {
                "5432/tcp": {}
            },
            "Env": [
                "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
                "GOSU_VERSION=1.20",
                "LANG=en_US.utf8",
                "PG_MAJOR=17",
                "PG_VERSION=17.12",
                "PG_SHA256=9cf136a703d8ee2f83465c43be4e9e8e7930c82b0bfba13be7e2537be769ac55",
                "DOCKER_PG_LLVM_DEPS=llvm22-dev \t\tclang22",
                "PGDATA=/var/lib/postgresql/data"
            ],
            "Entrypoint": [
                "docker-entrypoint.sh"
            ],
            "Cmd": [
                "postgres"
            ],
            "Volumes": {
                "/var/lib/postgresql/data": {}
            },
            "WorkingDir": "/",
            "StopSignal": "SIGINT"
        },
        "Architecture": "amd64",
        "Os": "linux",
        "Size": 438708164,
        "RootFS": {
            "Type": "layers",
            "Layers": [
                "sha256:192ef72f2d77ba1ab2ecf129e48326122398b53a3b67f8b5301e97c807a02eb3",
                "sha256:f66dc1665417830d6ea033685eda54b7ca19316d0ea98f0a20c05aac7f8bede4",
                "sha256:45f2ccc2a748c426f4d71234d3a62f99e8a6b1dd7c67ec1da7ef0c384ef61166",
                "sha256:32f5349739fa8fdaac51e3169b67ab41ec5eaed0f089eafe074af08a24c5df37",
                "sha256:12e0e1901d06769ea509236e89b532b487789db6b5bd97fa0be60f3c5c2d7692",
                "sha256:47fa32d0b6b934c442bf1b1ab828e3fe896794aa2583c20438f0b5c99c635fb1",
                "sha256:d47ac2f3c10a3c02bca74e514401a02a1b632c56374c13591d495d57f50e1c3c",
                "sha256:721290bfca33a9f99f928c0910475130dbd64e4b8065b64f3e5c504cf3491e40",
                "sha256:1a39b61d207a810f919f870de14a9cae6e1b20718eba7c5d94ceea7b990a074b"
            ]
        },
        "Metadata": {
            "LastTagTime": "2026-12-27T20:35:57.90255929Z"
        },
        "Descriptor": {
            "mediaType": "application/vnd.oci.image.index.v1+json",
            "digest": "sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325",
            "size": 10301
        },
        "Identity": {
            "Pull": [
                {
                    "Repository": "docker.io/library/postgres"
                }
            ]
        }
    }
]
[exit 0]
```

## `for i in hello-world alpine alpine:3.24 nginx:alpine nginx redis:alpine redis busybox ubuntu ubuntu:24.04 postgres postgres:17-alpine; do echo "=== $i"; docker history --no-trunc --format '{{.CreatedAt}}|{{.Size}}|{{.CreatedBy}}|{{.Comment}}' "$i"; done`

```text
=== hello-world
2026-03-23T21:33:59Z|0B|CMD ["/hello"]|buildkit.dockerfile.v0
2026-03-23T21:33:59Z|16.4kB|COPY hello / # buildkit|buildkit.dockerfile.v0
=== alpine
2026-12-16T01:13:48Z|0B|CMD ["/bin/sh"]|buildkit.dockerfile.v0
2026-12-16T01:13:48Z|9.12MB|ADD alpine-minirootfs-3.25.1-x86_64.tar.gz / # buildkit|buildkit.dockerfile.v0
=== alpine:3.24
2026-11-05T18:00:28Z|0B|CMD ["/bin/sh"]|buildkit.dockerfile.v0
2026-11-05T18:00:28Z|9.09MB|ADD alpine-minirootfs-3.24.4-x86_64.tar.gz / # buildkit|buildkit.dockerfile.v0
=== nginx:alpine
2026-12-09T21:18:33Z|52.3MB|RUN /bin/sh -c set -x     && apkArch="$(cat /etc/apk/arch)"     && nginxPackages="         nginx=${NGINX_VERSION}-r${PKG_RELEASE}         nginx-module-xslt=${NGINX_VERSION}-r${DYNPKG_RELEASE}         nginx-module-geoip=${NGINX_VERSION}-r${DYNPKG_RELEASE}         nginx-module-image-filter=${NGINX_VERSION}-r${DYNPKG_RELEASE}         nginx-module-njs=${NGINX_VERSION}.${NJS_VERSION}-r${NJS_RELEASE}         nginx-module-acme=${NGINX_VERSION}.${ACME_VERSION}-r${PKG_RELEASE}     "     && apk add --no-cache --virtual .checksum-deps         openssl     && case "$apkArch" in         x86_64|aarch64)             apk add -X "https://nginx.org/packages/mainline/alpine/v$(egrep -o '^[0-9]+\.[0-9]+' /etc/alpine-release)/main" --no-cache $nginxPackages             ;;         *)             set -x             && tempDir="$(mktemp -d)"             && chown nobody:nobody $tempDir             && apk add --no-cache --virtual .build-deps                 gcc                 libc-dev                 make                 openssl-dev                 pcre2-dev                 zlib-dev                 linux-headers                 libxslt-dev                 gd-dev                 geoip-dev                 libedit-dev                 bash                 alpine-sdk                 findutils                 curl                 cargo                 clang-libclang             && su nobody -s /bin/sh -c "                 export HOME=${tempDir}                 && cd ${tempDir}                 && curl -f -L -O https://github.com/nginx/pkg-oss/archive/${NGINX_VERSION}-${PKG_RELEASE}.tar.gz                 && PKGOSSCHECKSUM=\"f7147a0886d037c75b36f0637a973beb07bf93ff34dea2c6d817f0272ae0d1814b5fa25aa8cc46dc7c57f91d5a7804f58dc1eac5813701ecd78654a88bcc563c *${NGINX_VERSION}-${PKG_RELEASE}.tar.gz\"                 && if [ \"\$(openssl sha512 -r ${NGINX_VERSION}-${PKG_RELEASE}.tar.gz)\" = \"\$PKGOSSCHECKSUM\" ]; then                     echo \"pkg-oss tarball checksum verification succeeded!\";                 else                     echo \"pkg-oss tarball checksum verification failed!\";                     exit 1;                 fi                 && tar xzvf ${NGINX_VERSION}-${PKG_RELEASE}.tar.gz                 && cd pkg-oss-${NGINX_VERSION}-${PKG_RELEASE}                 && cd alpine                 && export BUILDTARGET=\"module-geoip module-image-filter module-njs module-xslt module-acme\"                 && if [ \"\$(apk --print-arch)\" = \"armhf\" ]; then BUILDTARGET=\"\$( echo \$BUILDTARGET | sed 's,module-acme,,' )\"; fi                 && make \$BUILDTARGET                 && apk index --allow-untrusted -o ${tempDir}/packages/alpine/${apkArch}/APKINDEX.tar.gz ${tempDir}/packages/alpine/${apkArch}/*.apk                 && abuild-sign -k ${tempDir}/.abuild/abuild-key.rsa ${tempDir}/packages/alpine/${apkArch}/APKINDEX.tar.gz                 "             && cp ${tempDir}/.abuild/abuild-key.rsa.pub /etc/apk/keys/             && apk del --no-network .build-deps             && if [ "$apkArch" = "armhf" ]; then nginxPackages="$( echo $nginxPackages | sed 's,nginx-module-acme=.*,,')"; fi             && apk add -X ${tempDir}/packages/alpine/ --no-cache $nginxPackages             ;;     esac     && apk del --no-network .checksum-deps     && if [ -n "$tempDir" ]; then rm -rf "$tempDir"; fi     && if [ -f "/etc/apk/keys/abuild-key.rsa.pub" ]; then rm -f /etc/apk/keys/abuild-key.rsa.pub; fi     && apk add --no-cache curl ca-certificates # buildkit|buildkit.dockerfile.v0
2026-12-09T21:18:33Z|0B|ENV ACME_VERSION=0.4.2|buildkit.dockerfile.v0
2026-12-09T21:18:33Z|0B|ENV NJS_RELEASE=1|buildkit.dockerfile.v0
2026-12-09T21:18:33Z|0B|ENV NJS_VERSION=1.0.2|buildkit.dockerfile.v0
2026-12-09T21:14:51Z|0B|CMD ["nginx" "-g" "daemon off;"]|buildkit.dockerfile.v0
2026-12-09T21:14:51Z|0B|STOPSIGNAL SIGQUIT|buildkit.dockerfile.v0
2026-12-09T21:14:51Z|0B|EXPOSE map[80/tcp:{}]|buildkit.dockerfile.v0
2026-12-09T21:14:51Z|0B|ENTRYPOINT ["/docker-entrypoint.sh"]|buildkit.dockerfile.v0
2026-12-09T21:14:51Z|16.4kB|COPY 30-tune-worker-processes.sh /docker-entrypoint.d # buildkit|buildkit.dockerfile.v0
2026-12-09T21:14:51Z|12.3kB|COPY 20-envsubst-on-templates.sh /docker-entrypoint.d # buildkit|buildkit.dockerfile.v0
2026-12-09T21:14:51Z|12.3kB|COPY 15-local-resolvers.envsh /docker-entrypoint.d # buildkit|buildkit.dockerfile.v0
2026-12-09T21:14:51Z|12.3kB|COPY 10-listen-on-ipv6-by-default.sh /docker-entrypoint.d # buildkit|buildkit.dockerfile.v0
2026-12-09T21:14:51Z|8.19kB|COPY docker-entrypoint.sh / # buildkit|buildkit.dockerfile.v0
2026-12-09T21:14:51Z|11.9MB|RUN /bin/sh -c set -x     && addgroup -g 101 -S nginx     && adduser -S -D -H -u 101 -h /var/cache/nginx -s /sbin/nologin -G nginx -g nginx nginx     && apkArch="$(cat /etc/apk/arch)"     && nginxPackages="         nginx=${NGINX_VERSION}-r${PKG_RELEASE}     "     && apk add --no-cache --virtual .checksum-deps         openssl     && case "$apkArch" in         x86_64|aarch64)             set -x             && KEY_SHA512="e09fa32f0a0eab2b879ccbbc4d0e4fb9751486eedda75e35fac65802cc9faa266425edf83e261137a2f4d16281ce2c1a5f4502930fe75154723da014214f0655"             && wget -O /tmp/nginx_signing.rsa.pub https://nginx.org/keys/nginx_signing.rsa.pub             && if echo "$KEY_SHA512 */tmp/nginx_signing.rsa.pub" | sha512sum -c -; then                 echo "key verification succeeded!";                 mv /tmp/nginx_signing.rsa.pub /etc/apk/keys/;             else                 echo "key verification failed!";                 exit 1;             fi             && DEPS=$(apk query --summarize depends --recursive --no-cache                        --repository "@nginxorg https://nginx.org/packages/mainline/alpine/v$(egrep -o '^[0-9]+\.[0-9]+' /etc/alpine-release)/main"                        ${nginxPackages/=/@nginxorg=})             && apk add --no-cache $DEPS             && apk add --repositories-file /dev/null -X "https://nginx.org/packages/mainline/alpine/v$(egrep -o '^[0-9]+\.[0-9]+' /etc/alpine-release)/main" --no-cache $nginxPackages             ;;         *)             set -x             && tempDir="$(mktemp -d)"             && chown nobody:nobody $tempDir             && apk add --no-cache --virtual .build-deps                 gcc                 libc-dev                 make                 openssl-dev                 pcre2-dev                 zlib-dev                 linux-headers                 bash                 alpine-sdk                 findutils                 curl             && su nobody -s /bin/sh -c "                 export HOME=${tempDir}                 && cd ${tempDir}                 && curl -f -L -O https://github.com/nginx/pkg-oss/archive/${NGINX_VERSION}-${PKG_RELEASE}.tar.gz                 && PKGOSSCHECKSUM=\"f7147a0886d037c75b36f0637a973beb07bf93ff34dea2c6d817f0272ae0d1814b5fa25aa8cc46dc7c57f91d5a7804f58dc1eac5813701ecd78654a88bcc563c *${NGINX_VERSION}-${PKG_RELEASE}.tar.gz\"                 && if [ \"\$(openssl sha512 -r ${NGINX_VERSION}-${PKG_RELEASE}.tar.gz)\" = \"\$PKGOSSCHECKSUM\" ]; then                     echo \"pkg-oss tarball checksum verification succeeded!\";                 else                     echo \"pkg-oss tarball checksum verification failed!\";                     exit 1;                 fi                 && tar xzvf ${NGINX_VERSION}-${PKG_RELEASE}.tar.gz                 && cd pkg-oss-${NGINX_VERSION}-${PKG_RELEASE}                 && cd alpine                 && make base                 && apk index --allow-untrusted -o ${tempDir}/packages/alpine/${apkArch}/APKINDEX.tar.gz ${tempDir}/packages/alpine/${apkArch}/*.apk                 && abuild-sign -k ${tempDir}/.abuild/abuild-key.rsa ${tempDir}/packages/alpine/${apkArch}/APKINDEX.tar.gz                 "             && cp ${tempDir}/.abuild/abuild-key.rsa.pub /etc/apk/keys/             && apk del --no-network .build-deps             && DEPS=$(apk query --summarize depends --recursive --no-cache                        --repository "@nginxorg ${tempDir}/packages/alpine/"                        ${nginxPackages/=/@nginxorg=})             && apk add --no-cache $DEPS             && apk add --repositories-file /dev/null -X ${tempDir}/packages/alpine/ --no-cache $nginxPackages             ;;     esac     && apk del --no-network .checksum-deps     && if [ -n "$tempDir" ]; then rm -rf "$tempDir"; fi     && if [ -f "/etc/apk/keys/abuild-key.rsa.pub" ]; then rm -f /etc/apk/keys/abuild-key.rsa.pub; fi     && apk add --no-cache gettext-envsubst     && apk add --no-cache tzdata     && ln -sf /dev/stdout /var/log/nginx/access.log     && ln -sf /dev/stderr /var/log/nginx/error.log     && mkdir /docker-entrypoint.d # buildkit|buildkit.dockerfile.v0
2026-12-09T21:14:51Z|0B|ENV DYNPKG_RELEASE=1|buildkit.dockerfile.v0
2026-12-09T21:14:51Z|0B|ENV PKG_RELEASE=1|buildkit.dockerfile.v0
2026-12-09T21:14:51Z|0B|ENV NGINX_VERSION=1.31.11|buildkit.dockerfile.v0
2026-12-09T21:14:51Z|0B|LABEL maintainer=NGINX Docker Maintainers <docker-maint@nginx.com>|buildkit.dockerfile.v0
2026-11-05T18:00:28Z|0B|CMD ["/bin/sh"]|buildkit.dockerfile.v0
2026-11-05T18:00:28Z|9.09MB|ADD alpine-minirootfs-3.24.4-x86_64.tar.gz / # buildkit|buildkit.dockerfile.v0
=== nginx
2026-12-19T02:17:17Z|0B|CMD ["nginx" "-g" "daemon off;"]|buildkit.dockerfile.v0
2026-12-19T02:17:17Z|0B|STOPSIGNAL SIGQUIT|buildkit.dockerfile.v0
2026-12-19T02:17:17Z|0B|EXPOSE map[80/tcp:{}]|buildkit.dockerfile.v0
2026-12-19T02:17:17Z|0B|ENTRYPOINT ["/docker-entrypoint.sh"]|buildkit.dockerfile.v0
2026-12-19T02:17:17Z|16.4kB|COPY 30-tune-worker-processes.sh /docker-entrypoint.d # buildkit|buildkit.dockerfile.v0
2026-12-19T02:17:17Z|12.3kB|COPY 20-envsubst-on-templates.sh /docker-entrypoint.d # buildkit|buildkit.dockerfile.v0
2026-12-19T02:17:17Z|12.3kB|COPY 15-local-resolvers.envsh /docker-entrypoint.d # buildkit|buildkit.dockerfile.v0
2026-12-19T02:17:17Z|12.3kB|COPY 10-listen-on-ipv6-by-default.sh /docker-entrypoint.d # buildkit|buildkit.dockerfile.v0
2026-12-19T02:17:17Z|8.19kB|COPY docker-entrypoint.sh / # buildkit|buildkit.dockerfile.v0
2026-12-19T02:17:17Z|88.9MB|RUN /bin/sh -c set -x     && groupadd --system --gid 101 nginx     && useradd --system --gid nginx --no-create-home --home /nonexistent --comment "nginx user" --shell /bin/false --uid 101 nginx     && apt-get update     && apt-get install --no-install-recommends --no-install-suggests -y gnupg1 ca-certificates     &&     NGINX_GPGKEYS="573BFD6B3D8FBC641079A6ABABF5BD827BD9BF62 8540A6F18833A80E9C1653A42FD21310B49F6B46 9E9BE90EACBCDE69FE9B204CBCDCD8A38D88A2B3";     NGINX_GPGKEY_PATH=/etc/apt/keyrings/nginx-archive-keyring.gpg;     export GNUPGHOME="$(mktemp -d)";     found='';     for NGINX_GPGKEY in $NGINX_GPGKEYS; do     for server in         hkp://keyserver.ubuntu.com:80         pgp.mit.edu     ; do         echo "Fetching GPG key $NGINX_GPGKEY from $server";         gpg1 --batch --keyserver "$server" --keyserver-options timeout=10 --recv-keys "$NGINX_GPGKEY" && found=yes && break;     done;     test -z "$found" && echo >&2 "error: failed to fetch GPG key $NGINX_GPGKEY" && exit 1;     done;     gpg1 --batch --export $NGINX_GPGKEYS > "$NGINX_GPGKEY_PATH" ;     rm -rf "$GNUPGHOME";     apt-get remove --purge --auto-remove -y gnupg1 && rm -rf /var/lib/apt/lists/*     && dpkgArch="$(dpkg --print-architecture)"     && nginxPackages="         nginx=${NGINX_VERSION}-${PKG_RELEASE}         nginx-module-xslt=${NGINX_VERSION}-${DYNPKG_RELEASE}         nginx-module-geoip=${NGINX_VERSION}-${DYNPKG_RELEASE}         nginx-module-image-filter=${NGINX_VERSION}-${DYNPKG_RELEASE}         nginx-module-njs=${NGINX_VERSION}+${NJS_VERSION}-${NJS_RELEASE}         nginx-module-acme=${NGINX_VERSION}+${ACME_VERSION}-${PKG_RELEASE}     "     && case "$dpkgArch" in         amd64|arm64)             echo "deb [signed-by=$NGINX_GPGKEY_PATH] https://nginx.org/packages/mainline/debian/ trixie nginx" >> /etc/apt/sources.list.d/nginx.list             && apt-get update             ;;         *)             tempDir="$(mktemp -d)"             && chmod 777 "$tempDir"                         && savedAptMark="$(apt-mark showmanual)"                         && apt-get update             && apt-get install --no-install-recommends --no-install-suggests -y                 cargo                 curl                 devscripts                 equivs                 git                 libxml2-utils                 lsb-release                 xsltproc             && (                 cd "$tempDir"                 && export CARGO_HOME="$tempDir/.cargo"                 && REVISION="${NGINX_VERSION}-${PKG_RELEASE}"                 && REVISION=${REVISION%~*}                 && curl -f -L -O https://github.com/nginx/pkg-oss/archive/${REVISION}.tar.gz                 && PKGOSSCHECKSUM="f7147a0886d037c75b36f0637a973beb07bf93ff34dea2c6d817f0272ae0d1814b5fa25aa8cc46dc7c57f91d5a7804f58dc1eac5813701ecd78654a88bcc563c *${REVISION}.tar.gz"                 && if [ "$(openssl sha512 -r ${REVISION}.tar.gz)" = "$PKGOSSCHECKSUM" ]; then                     echo "pkg-oss tarball checksum verification succeeded!";                 else                     echo "pkg-oss tarball checksum verification failed!";                     exit 1;                 fi                 && tar xzvf ${REVISION}.tar.gz                 && cd pkg-oss-${REVISION}                 && cd debian                 && for target in base module-geoip module-image-filter module-njs module-xslt module-acme; do                     make rules-$target;                     mk-build-deps --install --tool="apt-get -o Debug::pkgProblemResolver=yes --no-install-recommends --yes"                         debuild-$target/nginx-$NGINX_VERSION/debian/control;                 done                 && make base module-geoip module-image-filter module-njs module-xslt module-acme             )                         && apt-mark showmanual | xargs apt-mark auto > /dev/null             && { [ -z "$savedAptMark" ] || apt-mark manual $savedAptMark; }                         && ls -lAFh "$tempDir"             && ( cd "$tempDir" && dpkg-scanpackages . > Packages )             && grep '^Package: ' "$tempDir/Packages"             && echo "deb [ trusted=yes ] file://$tempDir ./" > /etc/apt/sources.list.d/temp.list             && apt-get -o Acquire::GzipIndexes=false update             ;;     esac         && apt-get install --no-install-recommends --no-install-suggests -y                         $nginxPackages                         gettext-base                         curl     && apt-get remove --purge --auto-remove -y && rm -rf /var/lib/apt/lists/* /etc/apt/sources.list.d/nginx.list         && if [ -n "$tempDir" ]; then         apt-get purge -y --auto-remove         && rm -rf "$tempDir" /etc/apt/sources.list.d/temp.list;     fi     && ln -sf /dev/stdout /var/log/nginx/access.log     && ln -sf /dev/stderr /var/log/nginx/error.log     && mkdir /docker-entrypoint.d # buildkit|buildkit.dockerfile.v0
2026-12-19T02:17:17Z|0B|ENV DYNPKG_RELEASE=1~trixie|buildkit.dockerfile.v0
2026-12-19T02:17:17Z|0B|ENV PKG_RELEASE=1~trixie|buildkit.dockerfile.v0
2026-12-19T02:17:17Z|0B|ENV ACME_VERSION=0.4.2|buildkit.dockerfile.v0
2026-12-19T02:17:17Z|0B|ENV NJS_RELEASE=1~trixie|buildkit.dockerfile.v0
2026-12-19T02:17:17Z|0B|ENV NJS_VERSION=1.0.2|buildkit.dockerfile.v0
2026-12-19T02:17:17Z|0B|ENV NGINX_VERSION=1.31.11|buildkit.dockerfile.v0
2026-12-19T02:17:17Z|0B|LABEL maintainer=NGINX Docker Maintainers <docker-maint@nginx.com>|buildkit.dockerfile.v0
2026-12-18T00:00:00Z|88MB|# debian.sh --arch 'amd64' out/ 'trixie' '@1797552000'|debuerreotype 0.18
=== redis:alpine
2026-12-08T18:21:30Z|0B|CMD ["redis-server"]|buildkit.dockerfile.v0
2026-12-08T18:21:30Z|0B|EXPOSE map[6379/tcp:{}]|buildkit.dockerfile.v0
2026-12-08T18:21:30Z|0B|ENTRYPOINT ["docker-entrypoint.sh"]|buildkit.dockerfile.v0
2026-12-08T18:21:30Z|24.6kB|COPY docker-entrypoint.sh /usr/local/bin/ # buildkit|buildkit.dockerfile.v0
2026-12-08T18:21:30Z|4.1kB|WORKDIR /data|buildkit.dockerfile.v0
2026-12-08T18:21:30Z|8.19kB|RUN |2 REDIS_DOWNLOAD_URL=https://github.com/redis/redis/releases/download/8.12.2/redis-full-8.12.2.tar.gz REDIS_DOWNLOAD_SHA=29541480b7c953f555e18f0405fa3444a4df60e0140fcbfb7064d151b528d29a /bin/sh -c mkdir /data && chown redis:redis /data # buildkit|buildkit.dockerfile.v0
2026-12-08T18:21:30Z|126MB|RUN |2 REDIS_DOWNLOAD_URL=https://github.com/redis/redis/releases/download/8.12.2/redis-full-8.12.2.tar.gz REDIS_DOWNLOAD_SHA=29541480b7c953f555e18f0405fa3444a4df60e0140fcbfb7064d151b528d29a /bin/sh -c set -eux;   apk add --no-cache --virtual .build-deps   coreutils   dpkg-dev dpkg   gcc   linux-headers   make   musl-dev   openssl-dev   zstd-dev   g++;   arch="$(dpkg --print-architecture | awk -F- '{ print $NF }')";  case "$arch" in   'amd64' | 'arm64') BUILD_WITH_MODULES=yes ;;   *) echo >&2 "Modules are NOT supported! unsupported architecture: '$arch'"; BUILD_WITH_MODULES=no ;;  esac;  if [ "$BUILD_WITH_MODULES" = "yes" ]; then  apk add --no-cache --virtual .module-build-deps   autoconf   automake   bash   bsd-compat-headers   build-base   cargo   clang21   clang21-static   clang21-libclang   cmake   curl   g++   git   libffi-dev   libgcc   libtool   llvm21-dev   lld21   ncurses-dev   openssh   openssl    py-virtualenv   py3-cryptography   py3-pip   py3-virtualenv   python3   python3-dev   rsync   tar   unzip   which   xsimd   xz;  fi;   pip install -q --upgrade setuptools &&  pip install -q --upgrade pip && PIP_BREAK_SYSTEM_PACKAGES=1 pip install -q addict toml jinja2 ramp-packer ; wget -O redis.tar.gz "$REDIS_DOWNLOAD_URL";  echo "$REDIS_DOWNLOAD_SHA *redis.tar.gz" | sha256sum -c -;  mkdir -p /usr/src/redis;  tar -xzf redis.tar.gz -C /usr/src/redis --strip-components=1;  rm redis.tar.gz;   grep -E '^ *createBoolConfig[(]"protected-mode",.*, *1 *,.*[)],$' /usr/src/redis/src/config.c;  sed -ri 's!^( *createBoolConfig[(]"protected-mode",.*, *)1( *,.*[)],)$!\10\2!' /usr/src/redis/src/config.c;  grep -E '^ *createBoolConfig[(]"protected-mode",.*, *0 *,.*[)],$' /usr/src/redis/src/config.c;   gnuArch="$(dpkg-architecture --query DEB_BUILD_GNU_TYPE)";  extraJemallocConfigureFlags="--build=$gnuArch";  dpkgArch="$(dpkg --print-architecture)";  case "${dpkgArch##*-}" in   amd64 | i386 | x32) extraJemallocConfigureFlags="$extraJemallocConfigureFlags --with-lg-page=12" ;;   *) extraJemallocConfigureFlags="$extraJemallocConfigureFlags --with-lg-page=16" ;;  esac;  extraJemallocConfigureFlags="$extraJemallocConfigureFlags --with-lg-hugepage=21";  grep -F 'cd jemalloc && ./configure ' /usr/src/redis/deps/Makefile;  sed -ri 's!cd jemalloc && ./configure !&'"$extraJemallocConfigureFlags"' !' /usr/src/redis/deps/Makefile;  grep -F "cd jemalloc && ./configure $extraJemallocConfigureFlags " /usr/src/redis/deps/Makefile;   export RUST_DYN_CRT=1;  export PATH="/usr/lib/llvm21/bin:$PATH";  export BUILD_TLS=yes;  export BUILD_COMPRESSION=yes;  if [ "$BUILD_WITH_MODULES" = "yes" ]; then   export LTO=1;   make -C /usr/src/redis/modules install-rust INSTALL_RUST_TOOLCHAIN=yes;   make -C /usr/src/redis -j "$(nproc)" deploy;   make -C /usr/src/redis/modules uninstall-rust INSTALL_RUST_TOOLCHAIN=yes;  else   make -C /usr/src/redis -j "$(nproc)" deploy redis;  fi;  rm -r /usr/src/redis;   runDeps="$(   scanelf --needed --nobanner --format '%n#p' --recursive /usr/local    | tr ',' '\n'    | sort -u    | awk 'system("[ -e /usr/local/lib/" $1 " ]") == 0 { next } { print "so:" $1 }'  )";  apk add --no-network --virtual .redis-rundeps $runDeps;  if [ "$BUILD_WITH_MODULES" = "yes" ]; then   apk del --no-network .module-build-deps;  fi;  apk del --no-network .build-deps;  rm -rf ~/.cache ~/.gitconfig;   redis-cli --version;  redis-server --version; # buildkit|buildkit.dockerfile.v0
2026-12-08T18:21:30Z|0B|ARG REDIS_DOWNLOAD_SHA=29541480b7c953f555e18f0405fa3444a4df60e0140fcbfb7064d151b528d29a|buildkit.dockerfile.v0
2026-12-08T18:21:30Z|0B|ARG REDIS_DOWNLOAD_URL=https://github.com/redis/redis/releases/download/8.12.2/redis-full-8.12.2.tar.gz|buildkit.dockerfile.v0
2026-12-08T18:21:30Z|0B|ENV REDIS_VERSION=8.12.2|buildkit.dockerfile.v0
2026-12-08T18:02:24Z|1.75MB|RUN /bin/sh -c set -eux;  apk add --no-cache   tzdata   setpriv  ; # buildkit|buildkit.dockerfile.v0
2026-12-08T18:02:23Z|41kB|RUN /bin/sh -c set -eux;  addgroup -S -g 1000 redis;  adduser -S -G redis -u 999 redis # buildkit|buildkit.dockerfile.v0
2026-11-05T18:00:51Z|0B|CMD ["/bin/sh"]|buildkit.dockerfile.v0
2026-11-05T18:00:51Z|9.08MB|ADD alpine-minirootfs-3.23.8-x86_64.tar.gz / # buildkit|buildkit.dockerfile.v0
=== redis
2026-12-19T02:39:42Z|0B|CMD ["redis-server"]|buildkit.dockerfile.v0
2026-12-19T02:39:42Z|0B|EXPOSE map[6379/tcp:{}]|buildkit.dockerfile.v0
2026-12-19T02:39:42Z|0B|ENTRYPOINT ["docker-entrypoint.sh"]|buildkit.dockerfile.v0
2026-12-19T02:39:42Z|24.6kB|COPY docker-entrypoint.sh /usr/local/bin/ # buildkit|buildkit.dockerfile.v0
2026-12-19T02:39:42Z|4.1kB|WORKDIR /data|buildkit.dockerfile.v0
2026-12-19T02:39:42Z|8.19kB|RUN |2 REDIS_DOWNLOAD_URL=https://github.com/redis/redis/releases/download/8.12.2/redis-full-8.12.2.tar.gz REDIS_DOWNLOAD_SHA=29541480b7c953f555e18f0405fa3444a4df60e0140fcbfb7064d151b528d29a /bin/sh -c mkdir /data && chown redis:redis /data # buildkit|buildkit.dockerfile.v0
2026-12-19T02:39:42Z|75.8MB|RUN |2 REDIS_DOWNLOAD_URL=https://github.com/redis/redis/releases/download/8.12.2/redis-full-8.12.2.tar.gz REDIS_DOWNLOAD_SHA=29541480b7c953f555e18f0405fa3444a4df60e0140fcbfb7064d151b528d29a /bin/sh -c set -eux;   savedAptMark="$(apt-mark showmanual)";  apt-get update;  apt-get install -y --no-install-recommends   ca-certificates   wget   dpkg-dev   gcc   g++   libc6-dev   libssl-dev   libsystemd-dev   libzstd-dev   pkg-config   make;   arch="$(dpkg --print-architecture | awk -F- '{ print $NF }')";  case "$arch" in   'amd64' | 'arm64') BUILD_WITH_MODULES=yes ;;   *) echo >&2 "Modules are NOT supported! unsupported architecture: '$arch'"; BUILD_WITH_MODULES=no ;;  esac;  if [ "$BUILD_WITH_MODULES" = "yes" ]; then   echo 'deb http://deb.debian.org/debian trixie-backports main' > /etc/apt/sources.list.d/backports.list;   apt-get update;   apt-get install -y --no-install-recommends    git    cmake    python3    python3-pip    python3-venv    python3-dev    unzip    rsync    automake    autoconf    libtool    g++;   apt-get install -y --no-install-recommends clang-21 lld-21 llvm-21;   export PATH="/usr/lib/llvm-21/bin:$PATH";  fi;   rm -f /etc/apt/sources.list.d/backports.list;  rm -rf /var/lib/apt/lists/*;   wget -O redis.tar.gz "$REDIS_DOWNLOAD_URL";  echo "$REDIS_DOWNLOAD_SHA *redis.tar.gz" | sha256sum -c -;  mkdir -p /usr/src/redis;  tar -xzf redis.tar.gz -C /usr/src/redis --strip-components=1;  rm redis.tar.gz;  grep -E '^ *createBoolConfig[(]"protected-mode",.*, *1 *,.*[)],$' /usr/src/redis/src/config.c;  sed -ri 's!^( *createBoolConfig[(]"protected-mode",.*, *)1( *,.*[)],)$!\10\2!' /usr/src/redis/src/config.c;  grep -E '^ *createBoolConfig[(]"protected-mode",.*, *0 *,.*[)],$' /usr/src/redis/src/config.c;   gnuArch="$(dpkg-architecture --query DEB_BUILD_GNU_TYPE)";  extraJemallocConfigureFlags="--build=$gnuArch";  case "${arch##*-}" in   amd64 | i386 | x32) extraJemallocConfigureFlags="$extraJemallocConfigureFlags --with-lg-page=12" ;;   *) extraJemallocConfigureFlags="$extraJemallocConfigureFlags --with-lg-page=16" ;;  esac;  extraJemallocConfigureFlags="$extraJemallocConfigureFlags --with-lg-hugepage=21";  grep -F 'cd jemalloc && ./configure ' /usr/src/redis/deps/Makefile;  sed -ri 's!cd jemalloc && ./configure !&'"$extraJemallocConfigureFlags"' !' /usr/src/redis/deps/Makefile;  grep -F "cd jemalloc && ./configure $extraJemallocConfigureFlags " /usr/src/redis/deps/Makefile;   export BUILD_TLS=yes;  export BUILD_COMPRESSION=yes;  if [ "$BUILD_WITH_MODULES" = "yes" ]; then   export LTO=1;   make -C /usr/src/redis/modules install-rust INSTALL_RUST_TOOLCHAIN=yes;   make -C /usr/src/redis -j "$(nproc)" deploy;   make -C /usr/src/redis/modules uninstall-rust INSTALL_RUST_TOOLCHAIN=yes;  else   make -C /usr/src/redis -j "$(nproc)" deploy redis;  fi;  rm -r /usr/src/redis;   apt-mark auto '.*' > /dev/null;  [ -z "$savedAptMark" ] || apt-mark manual $savedAptMark > /dev/null;  find /usr/local -type f -executable -exec ldd '{}' ';'   | awk '/=>/ { so = $(NF-1); if (index(so, "/usr/local/") == 1) { next }; gsub("^/(usr/)?", "", so); printf "*%s\n", so }'   | sort -u   | xargs -r dpkg-query --search   | cut -d: -f1   | sort -u   | xargs -r apt-mark manual  ;  apt-get purge -y --auto-remove -o APT::AutoRemove::RecommendsImportant=false;  rm -rf /var/cache/debconf/*;   redis-cli --version;  redis-server --version # buildkit|buildkit.dockerfile.v0
2026-12-19T02:39:42Z|0B|ARG REDIS_DOWNLOAD_SHA=29541480b7c953f555e18f0405fa3444a4df60e0140fcbfb7064d151b528d29a|buildkit.dockerfile.v0
2026-12-19T02:39:42Z|0B|ARG REDIS_DOWNLOAD_URL=https://github.com/redis/redis/releases/download/8.12.2/redis-full-8.12.2.tar.gz|buildkit.dockerfile.v0
2026-12-19T02:39:42Z|0B|ENV REDIS_VERSION=8.12.2|buildkit.dockerfile.v0
2026-12-19T02:32:15Z|45.1kB|RUN /bin/sh -c set -eux;  apt-get update;  apt-get install -y --no-install-recommends   tzdata  ;  rm -rf /var/lib/apt/lists/* # buildkit|buildkit.dockerfile.v0
2026-12-19T02:32:13Z|41kB|RUN /bin/sh -c set -eux;  groupadd -r -g 999 redis;  useradd -r -g redis -u 999 redis # buildkit|buildkit.dockerfile.v0
2026-12-18T00:00:00Z|88MB|# debian.sh --arch 'amd64' out/ 'trixie' '@1797552000'|debuerreotype 0.18
=== busybox
2026-05-13T02:21:49Z|4.58MB|BusyBox 1.38.0 (glibc), Debian 13|
=== ubuntu
2026-11-23T15:48:40Z|12.3kB|umoci raw add-layer --image /home/buildd/rockcraft-ubuntu-49a17f033f402ec29c094cfd7caf5354/images/ubuntu:26.04 /home/buildd/rockcraft-ubuntu-49a17f033f402ec29c094cfd7caf5354/images/.temp_layer.control_data.8938.tar|Add rock control metadata
2026-11-23T15:48:40Z|0B|umoci config --image /home/buildd/rockcraft-ubuntu-49a17f033f402ec29c094cfd7caf5354/images/ubuntu:26.04 --clear=manifest.annotations --manifest.annotation org.opencontainers.image.version=26.04 --manifest.annotation org.opencontainers.image.title=ubuntu --manifest.annotation org.opencontainers.image.created=2026-11-23T15:48:40.751463+00:00 --manifest.annotation org.opencontainers.image.description=The Ubuntu container image maintained by Canonical

Ubuntu is a Debian-based Linux operating system that runs from the desktop to the cloud, to all your internet connected things.
It is the world's most popular operating system across public clouds and OpenStack clouds.
It is the number one platform for containers; from Docker to Kubernetes to LXD, Ubuntu can run your containers at scale.
Fast, secure and simple, Ubuntu powers millions of PCs worldwide.
|Set annotations
2026-11-23T15:48:40Z|0B|umoci config --image /home/buildd/rockcraft-ubuntu-49a17f033f402ec29c094cfd7caf5354/images/ubuntu:26.04 --clear=config.labels --config.label org.opencontainers.image.version=26.04 --config.label org.opencontainers.image.title=ubuntu --config.label org.opencontainers.image.created=2026-11-23T15:48:40.751463+00:00 --config.label org.opencontainers.image.description=The Ubuntu container image maintained by Canonical

Ubuntu is a Debian-based Linux operating system that runs from the desktop to the cloud, to all your internet connected things.
It is the world's most popular operating system across public clouds and OpenStack clouds.
It is the number one platform for containers; from Docker to Kubernetes to LXD, Ubuntu can run your containers at scale.
Fast, secure and simple, Ubuntu powers millions of PCs worldwide.
|Set labels
2026-11-23T15:48:40Z|0B|umoci config --image /home/buildd/rockcraft-ubuntu-49a17f033f402ec29c094cfd7caf5354/images/ubuntu:26.04 --config.env PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin|Set default PATH for bare-based rock
2026-11-23T15:48:40Z|0B|umoci config --image /home/buildd/rockcraft-ubuntu-49a17f033f402ec29c094cfd7caf5354/images/ubuntu:26.04 --clear=config.cmd --config.cmd /bin/bash|Set default commands
2026-11-23T15:48:40Z|0B|umoci config --image /home/buildd/rockcraft-ubuntu-49a17f033f402ec29c094cfd7caf5354/images/ubuntu:26.04 --clear=config.entrypoint --clear=config.cmd|Set entrypoint
2026-11-23T15:48:40Z|117MB|umoci raw add-layer --image /home/buildd/rockcraft-ubuntu-49a17f033f402ec29c094cfd7caf5354/images/ubuntu:rockcraft-base /home/buildd/rockcraft-ubuntu-49a17f033f402ec29c094cfd7caf5354/images/.temp_layer.8938.tar --tag 26.04|
=== ubuntu:24.04
2026-12-14T21:28:37Z|0B|/bin/sh -c #(nop)  CMD ["/bin/bash"]|
2026-12-14T21:28:36Z|87.7MB|/bin/sh -c #(nop) ADD file:386e8095830c34a79fdb0d6c794ef42edc41f22d265be423b66bf5f7812db703 in / |
2026-12-14T21:28:33Z|0B|/bin/sh -c #(nop)  LABEL org.opencontainers.image.version=24.04|
2026-12-14T21:28:33Z|0B|/bin/sh -c #(nop)  ARG LAUNCHPAD_BUILD_ARCH|
2026-12-14T21:28:33Z|0B|/bin/sh -c #(nop)  ARG RELEASE|
=== postgres
2026-12-19T02:30:59Z|0B|CMD ["postgres"]|buildkit.dockerfile.v0
2026-12-19T02:30:59Z|0B|EXPOSE map[5432/tcp:{}]|buildkit.dockerfile.v0
2026-12-19T02:30:59Z|0B|STOPSIGNAL SIGINT|buildkit.dockerfile.v0
2026-12-19T02:30:59Z|0B|ENTRYPOINT ["docker-entrypoint.sh"]|buildkit.dockerfile.v0
2026-12-19T02:30:59Z|16.4kB|RUN /bin/sh -c ln -sT docker-ensure-initdb.sh /usr/local/bin/docker-enforce-initdb.sh # buildkit|buildkit.dockerfile.v0
2026-12-19T02:30:59Z|36.9kB|COPY docker-entrypoint.sh docker-ensure-initdb.sh /usr/local/bin/ # buildkit|buildkit.dockerfile.v0
2026-12-19T02:30:59Z|0B|VOLUME [/var/lib/postgresql]|buildkit.dockerfile.v0
2026-12-19T02:30:59Z|0B|ENV PGDATA=/var/lib/postgresql/19/docker|buildkit.dockerfile.v0
2026-12-19T02:30:59Z|139kB|RUN /bin/sh -c set -eux;  dpkg-divert --add --rename --divert "/usr/share/postgresql/postgresql.conf.sample.dpkg" "/usr/share/postgresql/$PG_MAJOR/postgresql.conf.sample";  cp -v /usr/share/postgresql/postgresql.conf.sample.dpkg /usr/share/postgresql/postgresql.conf.sample;  ln -sv ../postgresql.conf.sample "/usr/share/postgresql/$PG_MAJOR/";  sed -ri "s!^#?(listen_addresses)\s*=\s*\S+.*!\1 = '*'!" /usr/share/postgresql/postgresql.conf.sample;  grep -F "listen_addresses = '*'" /usr/share/postgresql/postgresql.conf.sample # buildkit|buildkit.dockerfile.v0
2026-12-19T02:30:58Z|365MB|RUN /bin/sh -c set -ex;   export PYTHONDONTWRITEBYTECODE=1;   dpkgArch="$(dpkg --print-architecture)";  aptRepo="[ signed-by=/usr/local/share/keyrings/postgres.gpg.asc ] http://apt.postgresql.org/pub/repos/apt trixie-pgdg main $PG_MAJOR";  case "$dpkgArch" in   amd64 | arm64 | loong64 | ppc64el)    echo "deb $aptRepo" > /etc/apt/sources.list.d/pgdg.list;    apt-get update;    ;;   *)    echo "deb-src $aptRepo" > /etc/apt/sources.list.d/pgdg.list;       savedAptMark="$(apt-mark showmanual)";       tempDir="$(mktemp -d)";    cd "$tempDir";       apt-get update;    apt-get install -y --no-install-recommends dpkg-dev;    echo "deb [ trusted=yes ] file://$tempDir ./" > /etc/apt/sources.list.d/temp.list;    _update_repo() {     dpkg-scanpackages . > Packages;     apt-get -o Acquire::GzipIndexes=false update;    };    _update_repo;       nproc="$(nproc)";    export DEB_BUILD_OPTIONS="nocheck parallel=$nproc";    apt-get build-dep -y postgresql-common-dev;    apt-get source --compile postgresql-common-dev;    _update_repo;    apt-get build-dep -y "postgresql-$PG_MAJOR=$PG_VERSION";    apt-get source --compile "postgresql-$PG_MAJOR=$PG_VERSION";          apt-mark showmanual | xargs apt-mark auto > /dev/null;    apt-mark manual $savedAptMark;       ls -lAFh;    _update_repo;    grep '^Package: ' Packages;    cd /;    ;;  esac;   apt-get install -y --no-install-recommends postgresql-common;  sed -ri 's/#(create_main_cluster) .*$/\1 = false/' /etc/postgresql-common/createcluster.conf;  apt-get install -y --no-install-recommends   "postgresql-$PG_MAJOR=$PG_VERSION"  ;  if apt-get install -s "postgresql-$PG_MAJOR-jit" > /dev/null 2>&1; then   apt-get install -y --no-install-recommends "postgresql-$PG_MAJOR-jit=$PG_VERSION";  fi;   rm -rf /var/lib/apt/lists/*;   if [ -n "$tempDir" ]; then   apt-get purge -y --auto-remove;   rm -rf "$tempDir" /etc/apt/sources.list.d/temp.list;  fi;   find /usr -name '*.pyc' -type f -exec bash -c 'for pyc; do dpkg -S "$pyc" &> /dev/null || rm -vf "$pyc"; done' -- '{}' +;   postgres --version # buildkit|buildkit.dockerfile.v0
2026-12-19T02:30:41Z|0B|ENV PG_VERSION=19.0-2.pgdg13+1|buildkit.dockerfile.v0
2026-12-19T02:30:41Z|0B|ENV PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/usr/lib/postgresql/19/bin|buildkit.dockerfile.v0
2026-12-19T02:30:41Z|0B|ENV PG_MAJOR=19|buildkit.dockerfile.v0
2026-12-19T02:30:41Z|24.6kB|RUN /bin/sh -c set -ex;  key='B97B0AFCAA1A47F044F244A07FCC7D46ACCC4CF8';  export GNUPGHOME="$(mktemp -d)";  mkdir -p /usr/local/share/keyrings/;  gpg --batch --keyserver keyserver.ubuntu.com --recv-keys "$key";  gpg --batch --export --armor "$key" > /usr/local/share/keyrings/postgres.gpg.asc;  gpgconf --kill all;  rm -rf "$GNUPGHOME" # buildkit|buildkit.dockerfile.v0
2026-12-19T02:30:40Z|8.19kB|RUN /bin/sh -c mkdir /docker-entrypoint-initdb.d # buildkit|buildkit.dockerfile.v0
2026-12-19T02:30:40Z|3.83MB|RUN /bin/sh -c set -eux;  apt-get update;  apt-get install -y --no-install-recommends   libnss-wrapper   xz-utils   zstd  ;  rm -rf /var/lib/apt/lists/* # buildkit|buildkit.dockerfile.v0
2026-12-19T02:30:37Z|0B|ENV LANG=en_US.utf8|buildkit.dockerfile.v0
2026-12-19T02:30:37Z|27.3MB|RUN /bin/sh -c set -eux;  if [ -f /etc/dpkg/dpkg.cfg.d/docker ]; then   grep -q '/usr/share/locale' /etc/dpkg/dpkg.cfg.d/docker;   sed -ri '/\/usr\/share\/locale/d' /etc/dpkg/dpkg.cfg.d/docker;   ! grep -q '/usr/share/locale' /etc/dpkg/dpkg.cfg.d/docker;  fi;  apt-get update; apt-get install -y --no-install-recommends locales; rm -rf /var/lib/apt/lists/*;  echo 'en_US.UTF-8 UTF-8' >> /etc/locale.gen;  locale-gen;  locale -a | grep 'en_US.utf8' # buildkit|buildkit.dockerfile.v0
2026-12-19T02:30:32Z|3.76MB|RUN /bin/sh -c set -eux;  savedAptMark="$(apt-mark showmanual)";  apt-get update;  apt-get install -y --no-install-recommends ca-certificates wget;  rm -rf /var/lib/apt/lists/*;  dpkgArch="$(dpkg --print-architecture | awk -F- '{ print $NF }')";  wget -O /usr/local/bin/gosu "https://github.com/tianon/gosu/releases/download/$GOSU_VERSION/gosu-$dpkgArch";  wget -O /usr/local/bin/gosu.asc "https://github.com/tianon/gosu/releases/download/$GOSU_VERSION/gosu-$dpkgArch.asc";  export GNUPGHOME="$(mktemp -d)";  gpg --batch --keyserver hkps://keys.openpgp.org --recv-keys B42F6819007F00F88E364FD4036A9C25BF357DD4;  gpg --batch --verify /usr/local/bin/gosu.asc /usr/local/bin/gosu;  gpgconf --kill all;  rm -rf "$GNUPGHOME" /usr/local/bin/gosu.asc;  apt-mark auto '.*' > /dev/null;  [ -z "$savedAptMark" ] || apt-mark manual $savedAptMark > /dev/null;  apt-get purge -y --auto-remove -o APT::AutoRemove::RecommendsImportant=false;  chmod +x /usr/local/bin/gosu;  gosu --version;  gosu nobody true # buildkit|buildkit.dockerfile.v0
2026-12-19T02:30:32Z|0B|ENV GOSU_VERSION=1.20|buildkit.dockerfile.v0
2026-12-19T02:30:25Z|16.9MB|RUN /bin/sh -c set -ex;  apt-get update;  apt-get install -y --no-install-recommends   gnupg   less  ;  rm -rf /var/lib/apt/lists/* # buildkit|buildkit.dockerfile.v0
2026-12-19T02:30:19Z|81.9kB|RUN /bin/sh -c set -eux;  groupadd -r postgres --gid=999;  useradd -r -g postgres --uid=999 --home-dir=/var/lib/postgresql --shell=/bin/bash postgres;   install --verbose --directory --owner postgres --group postgres --mode 1777 /var/lib/postgresql;   install --verbose --directory --owner postgres --group postgres --mode 3777 /run/postgresql;   mkdir -p /usr/local/lib/tmpfiles.d;  printf '%s\n'   'd /var/lib/postgresql 1777 postgres postgres'   'd /run/postgresql 3777 postgres postgres'   > /usr/local/lib/tmpfiles.d/postgresql-common.conf # buildkit|buildkit.dockerfile.v0
2026-12-18T00:00:00Z|88MB|# debian.sh --arch 'amd64' out/ 'trixie' '@1797552000'|debuerreotype 0.18
=== postgres:17-alpine
2026-12-16T02:25:28Z|0B|CMD ["postgres"]|buildkit.dockerfile.v0
2026-12-16T02:25:28Z|0B|EXPOSE map[5432/tcp:{}]|buildkit.dockerfile.v0
2026-12-16T02:25:28Z|0B|STOPSIGNAL SIGINT|buildkit.dockerfile.v0
2026-12-16T02:25:28Z|0B|ENTRYPOINT ["docker-entrypoint.sh"]|buildkit.dockerfile.v0
2026-12-16T02:25:28Z|16.4kB|RUN /bin/sh -c ln -sT docker-ensure-initdb.sh /usr/local/bin/docker-enforce-initdb.sh # buildkit|buildkit.dockerfile.v0
2026-12-16T02:25:28Z|36.9kB|COPY docker-entrypoint.sh docker-ensure-initdb.sh /usr/local/bin/ # buildkit|buildkit.dockerfile.v0
2026-12-16T02:25:28Z|0B|VOLUME [/var/lib/postgresql/data]|buildkit.dockerfile.v0
2026-12-16T02:25:28Z|20.5kB|RUN /bin/sh -c install --verbose --directory --owner postgres --group postgres --mode 1777 "$PGDATA" # buildkit|buildkit.dockerfile.v0
2026-12-16T02:25:28Z|0B|ENV PGDATA=/var/lib/postgresql/data|buildkit.dockerfile.v0
2026-12-16T02:25:28Z|86kB|RUN /bin/sh -c set -eux;  cp -v /usr/local/share/postgresql/postgresql.conf.sample /usr/local/share/postgresql/postgresql.conf.sample.orig;  sed -ri "s!^#?(listen_addresses)\s*=\s*\S+.*!\1 = '*'!" /usr/local/share/postgresql/postgresql.conf.sample;  grep -F "listen_addresses = '*'" /usr/local/share/postgresql/postgresql.conf.sample # buildkit|buildkit.dockerfile.v0
2026-12-16T02:25:27Z|307MB|RUN /bin/sh -c set -eux;   wget -O postgresql.tar.bz2 "https://ftp.postgresql.org/pub/source/v$PG_VERSION/postgresql-$PG_VERSION.tar.bz2";  echo "$PG_SHA256 *postgresql.tar.bz2" | sha256sum -c -;  mkdir -p /usr/src/postgresql;  tar   --extract   --file postgresql.tar.bz2   --directory /usr/src/postgresql   --strip-components 1  ;  rm postgresql.tar.bz2;   apk add --no-cache --virtual .build-deps   $DOCKER_PG_LLVM_DEPS   bison   coreutils   dpkg-dev dpkg   flex   g++   gcc   krb5-dev   libc-dev   libedit-dev   libxml2-dev   libxslt-dev   linux-headers   make   openldap-dev   openssl-dev   perl-dev   perl-ipc-run   perl-utils   python3-dev   tcl-dev   util-linux-dev   zlib-dev   icu-dev   lz4-dev   zstd-dev  ;   cd /usr/src/postgresql;  awk '$1 == "#define" && $2 == "DEFAULT_PGSOCKET_DIR" && $3 == "\"/tmp\"" { $3 = "\"/run/postgresql\""; print; next } { print }' src/include/pg_config_manual.h > src/include/pg_config_manual.h.new;  grep '/run/postgresql' src/include/pg_config_manual.h.new;  mv src/include/pg_config_manual.h.new src/include/pg_config_manual.h;  gnuArch="$(dpkg-architecture --query DEB_BUILD_GNU_TYPE)";   export LLVM_CONFIG="/usr/lib/llvm22/bin/llvm-config";  export CLANG=clang-22;   ./configure   --enable-option-checking=fatal   --build="$gnuArch"   --enable-integer-datetimes   --enable-tap-tests   --disable-rpath   --with-uuid=e2fs   --with-pgport=5432   --with-system-tzdata=/usr/share/zoneinfo   --prefix=/usr/local   --with-includes=/usr/local/include   --with-libraries=/usr/local/lib   --with-gssapi   --with-icu   --with-ldap   --with-libxml   --with-libxslt   --with-llvm   --with-lz4   --with-openssl   --with-perl   --with-python   --with-tcl   --with-zstd  ;  make -j "$(nproc)" world-bin;  make install-world-bin;  make -C contrib install;   runDeps="$(   scanelf --needed --nobanner --format '%n#p' --recursive /usr/local    | tr ',' '\n'    | sort -u    | awk 'system("[ -e /usr/local/lib/" $1 " ]") == 0 { next } { print "so:" $1 }'    | grep -v -e perl -e python -e tcl  )";  apk add --no-cache --virtual .postgresql-rundeps   $runDeps   bash   tzdata   zstd   icu-data-full   $([ "$(apk --print-arch)" != 'ppc64le' ] && echo 'nss_wrapper')  ;  apk del --no-network .build-deps;  cd /;  rm -rf   /usr/src/postgresql   /usr/local/share/doc   /usr/local/share/man  ;   postgres --version # buildkit|buildkit.dockerfile.v0
2026-12-16T02:22:44Z|0B|ENV DOCKER_PG_LLVM_DEPS=llvm22-dev   clang22|buildkit.dockerfile.v0
2026-12-16T02:22:44Z|0B|ENV PG_SHA256=9cf136a703d8ee2f83465c43be4e9e8e7930c82b0bfba13be7e2537be769ac55|buildkit.dockerfile.v0
2026-12-16T02:22:44Z|0B|ENV PG_VERSION=17.12|buildkit.dockerfile.v0
2026-12-16T02:22:44Z|0B|ENV PG_MAJOR=17|buildkit.dockerfile.v0
2026-12-16T02:22:44Z|8.19kB|RUN /bin/sh -c mkdir /docker-entrypoint-initdb.d # buildkit|buildkit.dockerfile.v0
2026-12-16T02:22:44Z|0B|ENV LANG=en_US.utf8|buildkit.dockerfile.v0
2026-12-16T02:22:44Z|2.05MB|RUN /bin/sh -c set -eux;   apk add --no-cache --virtual .gosu-deps   ca-certificates   dpkg   gnupg  ;   dpkgArch="$(dpkg --print-architecture | awk -F- '{ print $NF }')";  wget -O /usr/local/bin/gosu "https://github.com/tianon/gosu/releases/download/$GOSU_VERSION/gosu-$dpkgArch";  wget -O /usr/local/bin/gosu.asc "https://github.com/tianon/gosu/releases/download/$GOSU_VERSION/gosu-$dpkgArch.asc";   export GNUPGHOME="$(mktemp -d)";  gpg --batch --keyserver hkps://keys.openpgp.org --recv-keys B42F6819007F00F88E364FD4036A9C25BF357DD4;  gpg --batch --verify /usr/local/bin/gosu.asc /usr/local/bin/gosu;  gpgconf --kill all;  rm -rf "$GNUPGHOME" /usr/local/bin/gosu.asc;   apk del --no-network .gosu-deps;   chmod +x /usr/local/bin/gosu;  gosu --version;  gosu nobody true # buildkit|buildkit.dockerfile.v0
2026-12-16T02:22:44Z|0B|ENV GOSU_VERSION=1.20|buildkit.dockerfile.v0
2026-12-16T02:22:41Z|53.2kB|RUN /bin/sh -c set -eux;  addgroup -g 70 -S postgres;  adduser -u 70 -S -D -G postgres -H -h /var/lib/postgresql -s /bin/sh postgres;   install --verbose --directory --owner postgres --group postgres --mode 1777 /var/lib/postgresql;   install --verbose --directory --owner postgres --group postgres --mode 3777 /run/postgresql # buildkit|buildkit.dockerfile.v0
2026-12-16T01:13:48Z|0B|CMD ["/bin/sh"]|buildkit.dockerfile.v0
2026-12-16T01:13:48Z|9.12MB|ADD alpine-minirootfs-3.25.1-x86_64.tar.gz / # buildkit|buildkit.dockerfile.v0
[exit 0]
```

## `for i in hello-world alpine alpine:3.24 nginx:alpine nginx redis:alpine redis busybox ubuntu ubuntu:24.04 postgres postgres:17-alpine; do echo "=== $i"; docker images --no-trunc --digests --format '{{json .}}' "$i"; done`

```text
=== hello-world
{"Containers":"0","CreatedAt":"2026-03-23 21:33:59 +0000 UTC","CreatedSince":"9 months ago","Digest":"sha256:8c1bdbe92e92a6c632bd8ece95b3547a40c7607df1e44fd91f649a030a4abdd1","ID":"sha256:8c1bdbe92e92a6c632bd8ece95b3547a40c7607df1e44fd91f649a030a4abdd1","Repository":"hello-world","SharedSize":"N/A","Size":"25.9kB","Tag":"latest","UniqueSize":"N/A"}
=== alpine
{"Containers":"0","CreatedAt":"2026-12-16 01:13:48 +0000 UTC","CreatedSince":"11 days ago","Digest":"sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e","ID":"sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e","Repository":"alpine","SharedSize":"N/A","Size":"13.1MB","Tag":"latest","UniqueSize":"N/A"}
{"Containers":"0","CreatedAt":"2026-11-05 18:00:28 +0000 UTC","CreatedSince":"7 weeks ago","Digest":"sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf","ID":"sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf","Repository":"alpine","SharedSize":"N/A","Size":"13MB","Tag":"3.24","UniqueSize":"N/A"}
=== alpine:3.24
{"Containers":"0","CreatedAt":"2026-11-05 18:00:28 +0000 UTC","CreatedSince":"7 weeks ago","Digest":"sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf","ID":"sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf","Repository":"alpine","SharedSize":"N/A","Size":"13MB","Tag":"3.24","UniqueSize":"N/A"}
=== nginx:alpine
{"Containers":"0","CreatedAt":"2026-12-09 21:18:33 +0000 UTC","CreatedSince":"2 weeks ago","Digest":"sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8","ID":"sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8","Repository":"nginx","SharedSize":"N/A","Size":"103MB","Tag":"alpine","UniqueSize":"N/A"}
=== nginx
{"Containers":"0","CreatedAt":"2026-12-19 02:17:17 +0000 UTC","CreatedSince":"8 days ago","Digest":"sha256:d7651a0bea498cc758e97b83fd83bfd43971169f4a5ef8009ccda1cec48813e7","ID":"sha256:d7651a0bea498cc758e97b83fd83bfd43971169f4a5ef8009ccda1cec48813e7","Repository":"nginx","SharedSize":"N/A","Size":"244MB","Tag":"latest","UniqueSize":"N/A"}
{"Containers":"0","CreatedAt":"2026-12-09 21:18:33 +0000 UTC","CreatedSince":"2 weeks ago","Digest":"sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8","ID":"sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8","Repository":"nginx","SharedSize":"N/A","Size":"103MB","Tag":"alpine","UniqueSize":"N/A"}
=== redis:alpine
{"Containers":"0","CreatedAt":"2026-12-08 18:21:30 +0000 UTC","CreatedSince":"2 weeks ago","Digest":"sha256:7c001f908c1ff6b7cb87fabf75dce17abea4de0f4a4a1e26d94a43a7c2a4ddb2","ID":"sha256:7c001f908c1ff6b7cb87fabf75dce17abea4de0f4a4a1e26d94a43a7c2a4ddb2","Repository":"redis","SharedSize":"N/A","Size":"183MB","Tag":"alpine","UniqueSize":"N/A"}
=== redis
{"Containers":"0","CreatedAt":"2026-12-19 02:39:42 +0000 UTC","CreatedSince":"8 days ago","Digest":"sha256:1a83f8503a70bf0197c8a1dbf96a12ade5954714e9170955cc6e9159431b7a71","ID":"sha256:1a83f8503a70bf0197c8a1dbf96a12ade5954714e9170955cc6e9159431b7a71","Repository":"redis","SharedSize":"N/A","Size":"225MB","Tag":"latest","UniqueSize":"N/A"}
{"Containers":"0","CreatedAt":"2026-12-08 18:21:30 +0000 UTC","CreatedSince":"2 weeks ago","Digest":"sha256:7c001f908c1ff6b7cb87fabf75dce17abea4de0f4a4a1e26d94a43a7c2a4ddb2","ID":"sha256:7c001f908c1ff6b7cb87fabf75dce17abea4de0f4a4a1e26d94a43a7c2a4ddb2","Repository":"redis","SharedSize":"N/A","Size":"183MB","Tag":"alpine","UniqueSize":"N/A"}
=== busybox
{"Containers":"0","CreatedAt":"2026-05-13 02:21:49 +0000 UTC","CreatedSince":"7 months ago","Digest":"sha256:850f8d5ddea5167d5818f023fbbf809d9dcffc9d3c844e597e26b27b401ab7d5","ID":"sha256:850f8d5ddea5167d5818f023fbbf809d9dcffc9d3c844e597e26b27b401ab7d5","Repository":"busybox","SharedSize":"N/A","Size":"6.8MB","Tag":"latest","UniqueSize":"N/A"}
=== ubuntu
{"Containers":"0","CreatedAt":"2026-12-14 21:28:37 +0000 UTC","CreatedSince":"12 days ago","Digest":"sha256:541f4bc68ba6724c7bbf055e3f8e9fd1be134f690a5521a22e7904249ed82f09","ID":"sha256:541f4bc68ba6724c7bbf055e3f8e9fd1be134f690a5521a22e7904249ed82f09","Repository":"ubuntu","SharedSize":"N/A","Size":"119MB","Tag":"24.04","UniqueSize":"N/A"}
{"Containers":"0","CreatedAt":"1970-01-01 00:00:00 +0000 UTC","CreatedSince":"57 years ago","Digest":"sha256:a8417def3fc37c2d8cf513fe69ef871d415a45a27847779fae461c5047710edd","ID":"sha256:a8417def3fc37c2d8cf513fe69ef871d415a45a27847779fae461c5047710edd","Repository":"ubuntu","SharedSize":"N/A","Size":"163MB","Tag":"latest","UniqueSize":"N/A"}
=== ubuntu:24.04
{"Containers":"0","CreatedAt":"2026-12-14 21:28:37 +0000 UTC","CreatedSince":"12 days ago","Digest":"sha256:541f4bc68ba6724c7bbf055e3f8e9fd1be134f690a5521a22e7904249ed82f09","ID":"sha256:541f4bc68ba6724c7bbf055e3f8e9fd1be134f690a5521a22e7904249ed82f09","Repository":"ubuntu","SharedSize":"N/A","Size":"119MB","Tag":"24.04","UniqueSize":"N/A"}
=== postgres
{"Containers":"0","CreatedAt":"2026-12-19 02:30:59 +0000 UTC","CreatedSince":"8 days ago","Digest":"sha256:a3b48114862b375a73475637947e96ac529f8833eb805f85e9b3c7257e5f03e8","ID":"sha256:a3b48114862b375a73475637947e96ac529f8833eb805f85e9b3c7257e5f03e8","Repository":"postgres","SharedSize":"N/A","Size":"681MB","Tag":"latest","UniqueSize":"N/A"}
{"Containers":"0","CreatedAt":"2026-12-16 02:25:28 +0000 UTC","CreatedSince":"11 days ago","Digest":"sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325","ID":"sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325","Repository":"postgres","SharedSize":"N/A","Size":"439MB","Tag":"17-alpine","UniqueSize":"N/A"}
=== postgres:17-alpine
{"Containers":"0","CreatedAt":"2026-12-16 02:25:28 +0000 UTC","CreatedSince":"11 days ago","Digest":"sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325","ID":"sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325","Repository":"postgres","SharedSize":"N/A","Size":"439MB","Tag":"17-alpine","UniqueSize":"N/A"}
[exit 0]
```

## `docker tag alpine myuser/alpine:v1`

```text
(no output)
[exit 0]
```

## `docker tag nope x`

```text
Error response from daemon: No such image: nope:latest
[exit 1]
```

## `docker tag alpine 'Bad Name'`

```text
error parsing reference: "Bad Name" is not a valid repository/tag: invalid reference format: repository name (library/Bad Name) must be lowercase
[exit 1]
```

## `docker tag alpine UPPER`

```text
error parsing reference: "UPPER" is not a valid repository/tag: invalid reference format: repository name (library/UPPER) must be lowercase
[exit 1]
```

## `docker tag alpine myuser/alpine:v1`

```text
(no output)
[exit 0]
```

## `docker images`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE                ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:3.24          f59abe656b69         13MB         3.94MB
alpine:latest        deacde40308b       13.1MB         3.97MB
busybox:latest       850f8d5ddea5        6.8MB         2.23MB
hello-world:latest   8c1bdbe92e92       25.9kB         9.49kB
myuser/alpine:v1     deacde40308b       13.1MB         3.97MB
nginx:alpine         25a0ee122bb0        103MB         29.7MB
nginx:latest         d7651a0bea49        244MB         66.9MB
postgres:17-alpine   84962f84a57f        439MB          121MB
postgres:latest      a3b48114862b        681MB          176MB
redis:alpine         7c001f908c1f        183MB         45.9MB
redis:latest         1a83f8503a70        225MB           61MB
ubuntu:24.04         541f4bc68ba6        119MB         31.7MB
ubuntu:latest        a8417def3fc3        163MB         45.9MB
[exit 0]
```

## `docker rmi myuser/alpine:v1`

```text
Untagged: myuser/alpine:v1
[exit 0]
```

## `docker tag alpine myuser/alpine:v1`

```text
(no output)
[exit 0]
```

## `docker rmi $(cat /home/student/alpine-id)`

```text
Error response from daemon: conflict: unable to delete deacde40308b (must be forced) - image is referenced in multiple repositories
[exit 1]
```

## `docker rmi -f $(cat /home/student/alpine-id)`

```text
Untagged: alpine:latest
Untagged: myuser/alpine:v1
Deleted: sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
[exit 0]
```

## `docker rmi nope`

```text
Error response from daemon: No such image: nope:latest
[exit 1]
```

## `docker rmi alpine`

```text
Error response from daemon: No such image: alpine:latest
[exit 1]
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

## `docker rmi alpine:3.24 nope`

```text
Untagged: alpine:3.24
Deleted: sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf
Error response from daemon: No such image: nope:latest
[exit 1]
```

## `docker pull alpine:3.24`

```text
3.24: Pulling from library/alpine
881fc932939e: Already exists
c35a7d82b8fa: Download complete
86ff264fe568: Download complete
Digest: sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf
Status: Downloaded newer image for alpine:3.24
docker.io/library/alpine:3.24
[exit 0]
```

## `docker tag busybox old:1`

```text
(no output)
[exit 0]
```

## `docker rmi busybox`

```text
Untagged: busybox:latest
[exit 0]
```

## `docker tag alpine old:1`

```text
(no output)
[exit 0]
```

## `docker images`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE                ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:3.24          f59abe656b69         13MB         3.94MB
alpine:latest        deacde40308b       13.1MB         3.97MB
hello-world:latest   8c1bdbe92e92       25.9kB         9.49kB
nginx:alpine         25a0ee122bb0        103MB         29.7MB
nginx:latest         d7651a0bea49        244MB         66.9MB
old:1                deacde40308b       13.1MB         3.97MB
postgres:17-alpine   84962f84a57f        439MB          121MB
postgres:latest      a3b48114862b        681MB          176MB
redis:alpine         7c001f908c1f        183MB         45.9MB
redis:latest         1a83f8503a70        225MB           61MB
ubuntu:24.04         541f4bc68ba6        119MB         31.7MB
ubuntu:latest        a8417def3fc3        163MB         45.9MB
[exit 0]
```

## `docker images -a`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE                ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:3.24          f59abe656b69         13MB         3.94MB
alpine:latest        deacde40308b       13.1MB         3.97MB
hello-world:latest   8c1bdbe92e92       25.9kB         9.49kB
nginx:alpine         25a0ee122bb0        103MB         29.7MB
nginx:latest         d7651a0bea49        244MB         66.9MB
old:1                deacde40308b       13.1MB         3.97MB
postgres:17-alpine   84962f84a57f        439MB          121MB
postgres:latest      a3b48114862b        681MB          176MB
redis:alpine         7c001f908c1f        183MB         45.9MB
redis:latest         1a83f8503a70        225MB           61MB
ubuntu:24.04         541f4bc68ba6        119MB         31.7MB
ubuntu:latest        a8417def3fc3        163MB         45.9MB
<untagged>           850f8d5ddea5        6.8MB         2.23MB
[exit 0]
```

## `docker images --filter dangling=true`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE        ID             DISK USAGE   CONTENT SIZE   EXTRA
<untagged>   850f8d5ddea5        6.8MB         2.23MB
[exit 0]
```

## `docker images -f dangling=true -q`

```text
850f8d5ddea5
[exit 0]
```

## `docker image prune -f`

```text
Deleted Images:
untagged: sha256:850f8d5ddea5167d5818f023fbbf809d9dcffc9d3c844e597e26b27b401ab7d5
deleted: sha256:850f8d5ddea5167d5818f023fbbf809d9dcffc9d3c844e597e26b27b401ab7d5
deleted: sha256:60b3536cdae28c42a469bc8291dbedbf721fee7507b4ddb0f6e1b8a79e88e339
deleted: sha256:1acb596b865307322cc4686749b129381103dc5ad6137878be5d8f51d7683469

Total reclaimed space: 6.814MB
[exit 0]
```

## `docker images`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE                ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:3.24          f59abe656b69         13MB         3.94MB
alpine:latest        deacde40308b       13.1MB         3.97MB
hello-world:latest   8c1bdbe92e92       25.9kB         9.49kB
nginx:alpine         25a0ee122bb0        103MB         29.7MB
nginx:latest         d7651a0bea49        244MB         66.9MB
old:1                deacde40308b       13.1MB         3.97MB
postgres:17-alpine   84962f84a57f        439MB          121MB
postgres:latest      a3b48114862b        681MB          176MB
redis:alpine         7c001f908c1f        183MB         45.9MB
redis:latest         1a83f8503a70        225MB           61MB
ubuntu:24.04         541f4bc68ba6        119MB         31.7MB
ubuntu:latest        a8417def3fc3        163MB         45.9MB
[exit 0]
```

## `docker rmi old:1`

```text
Untagged: old:1
[exit 0]
```

## `docker pull busybox`

```text
Using default tag: latest
latest: Pulling from library/busybox
0fbb91084aa0: Pull complete
4b6f5f3bbe4c: Download complete
Digest: sha256:850f8d5ddea5167d5818f023fbbf809d9dcffc9d3c844e597e26b27b401ab7d5
Status: Downloaded newer image for busybox:latest
docker.io/library/busybox:latest
[exit 0]
```

## `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          12        0         1.929GB   1.785GB (92%)
Containers      0         0         0B        0B
Local Volumes   0         0         0B        0B
Build Cache     0         0         0B        0B
[exit 0]
```

## `docker system df -v`

```text
Images space usage:

REPOSITORY    TAG         IMAGE ID       CREATED        SIZE      SHARED SIZE   UNIQUE SIZE   CONTAINERS
redis         latest      1a83f8503a70   8 days ago     225MB     117.9MB       107MB         0
postgres      latest      a3b48114862b   8 days ago     681MB     117.9MB       563.3MB       0
nginx         latest      d7651a0bea49   8 days ago     244MB     117.9MB       126MB         0
postgres      17-alpine   84962f84a57f   11 days ago    439MB     13MB          426.4MB       0
alpine        latest      deacde40308b   11 days ago    13.1MB    13MB          96.44kB       0
ubuntu        24.04       541f4bc68ba6   12 days ago    119MB     0B            119.4MB       0
nginx         alpine      25a0ee122bb0   2 weeks ago    103MB     12.94MB       90.11MB       0
redis         alpine      7c001f908c1f   2 weeks ago    183MB     32B           182.8MB       0
alpine        3.24        f59abe656b69   7 weeks ago    13MB      12.94MB       88.02kB       0
busybox       latest      850f8d5ddea5   7 months ago   6.8MB     0B            6.805MB       0
hello-world   latest      8c1bdbe92e92   9 months ago   25.9kB    0B            25.87kB       0
ubuntu        latest      a8417def3fc3   57 years ago   163MB     0B            162.7MB       0

Containers space usage:

CONTAINER ID   IMAGE     COMMAND   LOCAL VOLUMES   SIZE      CREATED   STATUS    NAMES

Local Volumes space usage:

VOLUME NAME   LINKS     SIZE

Build cache usage: 0B

CACHE ID   CACHE TYPE   SIZE      CREATED   LAST USED   USAGE     SHARED
[exit 0]
```

## Layers of each image, from the registry

The amd64 manifest of each image, read with `docker buildx imagetools inspect --raw` and printed again as compact JSON, so `\/` in the raw text shows as `/`. The `layers` list gives the compressed size of every layer, oldest first. The digest after `@` is the `linux/amd64` row of `docker images --tree`.

## `docker buildx imagetools inspect --raw hello-world@sha256:d1a8d0a4eeb63aff09f5f34d4d80505e0ba81905f36158cc3970d8e07179e59e`

```text
{"schemaVersion":2,"mediaType":"application/vnd.oci.image.manifest.v1+json","config":{"mediaType":"application/vnd.oci.image.config.v1+json","digest":"sha256:e2ac70e7319a02c5a477f5825259bd118b94e8b02c279c67afa63adab6d8685b","size":577},"layers":[{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:4f55086f7dd096d48b0e49be066971a8ed996521c2e190aa21b2435a847198b4","size":2415}],"annotations":{"com.docker.official-images.bashbrew.arch":"amd64","org.opencontainers.image.base.name":"scratch","org.opencontainers.image.created":"2026-03-23T21:33:57Z","org.opencontainers.image.revision":"0b0efba82b82ace81ab2fb42d25116f9488e6cb4","org.opencontainers.image.source":"https://github.com/docker-library/hello-world.git#0b0efba82b82ace81ab2fb42d25116f9488e6cb4:amd64","org.opencontainers.image.url":"https://hub.docker.com/_/hello-world","org.opencontainers.image.version":"linux"}}
[exit 0]
```

## `docker buildx imagetools inspect --raw alpine@sha256:4982316723c1242097cdb63f1362899011d8f95168da8a619a774453b7d9e1c1`

```text
{"schemaVersion":2,"mediaType":"application/vnd.oci.image.manifest.v1+json","config":{"mediaType":"application/vnd.oci.image.config.v1+json","digest":"sha256:846446f1570e732233d3026bfa80b922f2b2dee4a2bc9f0bf57825171ef9bd49","size":611},"layers":[{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:da0a1c98e295b19bf90c5840431e659b00b7b814a34fb0f154b38040131cf2a1","size":3873817}],"annotations":{"com.docker.official-images.bashbrew.arch":"amd64","org.opencontainers.image.base.name":"scratch","org.opencontainers.image.created":"2026-12-16T01:13:23Z","org.opencontainers.image.revision":"147b9428e1d7883705f06daa898840309583b54e","org.opencontainers.image.source":"https://github.com/alpinelinux/docker-alpine.git#147b9428e1d7883705f06daa898840309583b54e:x86_64","org.opencontainers.image.url":"https://hub.docker.com/_/alpine","org.opencontainers.image.version":"3.25.1"}}
[exit 0]
```

## `docker buildx imagetools inspect --raw alpine@sha256:0f49f331d9212aff11b932863be4eb01cdf962969aa86dab7d1ee21ac6f5f52b`

```text
{"schemaVersion":2,"mediaType":"application/vnd.oci.image.manifest.v1+json","config":{"mediaType":"application/vnd.oci.image.config.v1+json","digest":"sha256:3ea06e4cb95e726ea6c6cc4377570ac4c4050d78710004cbd631ca809daf7e8e","size":611},"layers":[{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:881fc932939efef04ca120ad44bbd2c0917851eb247aa4995428afb1e80ede17","size":3853673}],"annotations":{"com.docker.official-images.bashbrew.arch":"amd64","org.opencontainers.image.base.name":"scratch","org.opencontainers.image.created":"2026-11-05T18:00:01Z","org.opencontainers.image.revision":"0c9af76133a2dd9a31dedf3600e423087b29a879","org.opencontainers.image.source":"https://github.com/alpinelinux/docker-alpine.git#0c9af76133a2dd9a31dedf3600e423087b29a879:x86_64","org.opencontainers.image.url":"https://hub.docker.com/_/alpine","org.opencontainers.image.version":"3.24.4"}}
[exit 0]
```

## `docker buildx imagetools inspect --raw nginx@sha256:fce2b71d84902b403d4049ba71a7d04131a6f22e9d3229bca6bbd9e9bb367b3e`

```text
{"schemaVersion":2,"mediaType":"application/vnd.oci.image.manifest.v1+json","config":{"mediaType":"application/vnd.oci.image.config.v1+json","digest":"sha256:1ee6c31b82039c826580f846927c8a7150b5a7f828225f033abbef92b2e9c10a","size":12324},"layers":[{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:881fc932939efef04ca120ad44bbd2c0917851eb247aa4995428afb1e80ede17","size":3853673},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:430378e043dfc6bdc0ed06a7621ef1ab1192a95592922e1628f76e02c31b6430","size":4422386},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:a9c6fa43bf1ae56f54dbccd12b96f0a67371ae28159b4ae608383c15b00bd236","size":629},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:f4ebd0cf185181b4c5416519ddb686fae01a555cfb150abdf52c959722acd366","size":964},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:d72716520005da427f2d4eb2a1e45f3f21b701271fbcb92bbda80f68cbace716","size":405},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:efd59dbee6cb702d814d3a51dcd15d00675045e4734b90aef6135ce7b6734449","size":1211},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:1dbf173d44d834182da9fc2e8ef156a46b9ca75783b215e6eaa7b7268b0106d2","size":1398},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:2059805b74b570b36395a65a45f8a46bb7d961349e21830a7b6ed4b17b3ce684","size":20511227}],"annotations":{"com.docker.official-images.bashbrew.arch":"amd64","org.opencontainers.image.base.digest":"sha256:b8531367f5ed1f740e8e59be83d6b08007fabae57e7940f200254e031b375a27","org.opencontainers.image.base.name":"nginx:1.31.11-alpine-slim","org.opencontainers.image.created":"2026-12-09T21:18:28Z","org.opencontainers.image.revision":"0f97ccfcfb9b2c1947583e741d33ee2535953ffa","org.opencontainers.image.source":"https://github.com/nginx/docker-nginx.git#0f97ccfcfb9b2c1947583e741d33ee2535953ffa:mainline/alpine","org.opencontainers.image.url":"https://hub.docker.com/_/nginx","org.opencontainers.image.version":"1.31.11-alpine"}}
[exit 0]
```

## `docker buildx imagetools inspect --raw nginx@sha256:144b24fd704def7924df78fac0fc838b95c576bdf332d36884b285eca2a010ad`

```text
{"schemaVersion":2,"mediaType":"application/vnd.oci.image.manifest.v1+json","config":{"mediaType":"application/vnd.oci.image.config.v1+json","digest":"sha256:55a13bb4bd5f1025f0378261f5d1099bbb6ab10fb2b92656e46ad667f426bdd2","size":9095},"layers":[{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:95e67d9a68c49a4851abf3fb57c4ce47e2062edebb16dd0a4bd711b40f37a13b","size":29929815},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:d91fe17b82dc7f0699fdcde4ec180c7ac41f93fa8f20e8b01f1aeeaf01b4e2b4","size":34100658},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:ab565037da215401f6f4551f83fa888d7b1e755492a5227315fc922851e9c7f3","size":628},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:147fd8b14fd093f531a20271c834ee0c2aa9908eae291c0e284bea1804e4c5ed","size":962},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:220eb3f9e8fb47cfa00f4ab0f9b894de9f683476127acec5b9d1b2c326ff2427","size":404},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:c87a3ba02c07a27221dc65d76a08dc28a1e090a53c42318040c4fba280566219","size":1210},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:5a65bce0453a8bc036e3a85ef58bbde6fb52c7ae1bce040943c54d27d3fdacd5","size":1397}],"annotations":{"com.docker.official-images.bashbrew.arch":"amd64","org.opencontainers.image.base.digest":"sha256:110eb7328fd5fe79e6ffe98b9049db1d444f645f6978f5b3575aefdf998d4dea","org.opencontainers.image.base.name":"debian:trixie-slim","org.opencontainers.image.created":"2026-12-19T02:16:54Z","org.opencontainers.image.revision":"0f97ccfcfb9b2c1947583e741d33ee2535953ffa","org.opencontainers.image.source":"https://github.com/nginx/docker-nginx.git#0f97ccfcfb9b2c1947583e741d33ee2535953ffa:mainline/debian","org.opencontainers.image.url":"https://hub.docker.com/_/nginx","org.opencontainers.image.version":"1.31.11"}}
[exit 0]
```

## `docker buildx imagetools inspect --raw redis@sha256:784c64a831a6005c2f37c2a3442beb9713360aa91f4c8c89e85af2a0e8428c1d`

```text
{"schemaVersion":2,"mediaType":"application/vnd.oci.image.manifest.v1+json","config":{"mediaType":"application/vnd.oci.image.config.v1+json","digest":"sha256:0b68d5fc1c2e9a1dcea0d03f96ee079e5fc6ba1fe3b4e10cd3b8ce52e044d629","size":6903},"layers":[{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:74c614fb2c68574f50c582dcc9c18c46618bd6ff2019768190aacfb861ce51d2","size":3852589},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:541e7115be5c2694238a7dc39c287a630fff37471817cbefa005a02a29429461","size":949},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:be6911281b5840decf257ce0b56e60cd2de2cde2723b196918f41653fcbcd186","size":201046},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:fab26aba83d987a58b47d9980f2ceb18ccbd74a605d520d315b5583fdf914a01","size":41361104},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:f576f7c3a9cf04994ee6420464417bf3a08ec6cfa754ec27f93d3d5ee87b51f2","size":99},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:4f4fb700ef54461cfa02571ae0db9a0dc1e0cdb5577484a6d75e68dc38e8acc1","size":32},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:ca5e9f77f69e208f7f023a7f6072fbc6d938ca3ec42a21d33a17cc594282ecdc","size":2183}],"annotations":{"com.docker.official-images.bashbrew.arch":"amd64","org.opencontainers.image.base.digest":"sha256:644c1ad8fc45cc581ab1b5ea7ec1bebc9b037fd4801ad697ca124deb3f9c9332","org.opencontainers.image.base.name":"alpine:3.23","org.opencontainers.image.created":"2026-12-08T18:11:03Z","org.opencontainers.image.revision":"ae96fe2ac06329a341cbb410ee722c05b4061566","org.opencontainers.image.source":"https://github.com/redis/docker-library-redis.git#ae96fe2ac06329a341cbb410ee722c05b4061566:alpine","org.opencontainers.image.url":"https://hub.docker.com/_/redis","org.opencontainers.image.version":"8.12.2-alpine"}}
[exit 0]
```

## `docker buildx imagetools inspect --raw redis@sha256:2b35f3c18edf60c6c7ba74d3f1515c2bd975b1b7b67222d6f248f63bb123da7a`

```text
{"schemaVersion":2,"mediaType":"application/vnd.oci.image.manifest.v1+json","config":{"mediaType":"application/vnd.oci.image.config.v1+json","digest":"sha256:ecbf5f004271802de91b6274f9e05aebcab31a7a82cd448a420c506f1733a1f7","size":6784},"layers":[{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:95e67d9a68c49a4851abf3fb57c4ce47e2062edebb16dd0a4bd711b40f37a13b","size":29929815},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:950bdbea42bbd42e5c7192cf3d410c2edc1ebf13f8650c241ea6f64a3426e0c7","size":1100},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:9a4e1ad9185fc4923d6d9e03671be5f9386f100f5c01c441b96ae301185934ba","size":941},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:11ce85efd65c81d3887bedec8021150b222fc52d8f215cfc700380ec1a46a827","size":29031255},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:418502f07e213cc074090f79f6756a1f3beed7ab324ee0a32d179baacde45b29","size":97},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:4f4fb700ef54461cfa02571ae0db9a0dc1e0cdb5577484a6d75e68dc38e8acc1","size":32},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:56e4631888c8b8a2f680afbac369e1bbb3f2c75926111ba019f70bf36b08c53a","size":2180}],"annotations":{"com.docker.official-images.bashbrew.arch":"amd64","org.opencontainers.image.base.digest":"sha256:110eb7328fd5fe79e6ffe98b9049db1d444f645f6978f5b3575aefdf998d4dea","org.opencontainers.image.base.name":"debian:trixie-slim","org.opencontainers.image.created":"2026-12-19T02:32:10Z","org.opencontainers.image.revision":"ae96fe2ac06329a341cbb410ee722c05b4061566","org.opencontainers.image.source":"https://github.com/redis/docker-library-redis.git#ae96fe2ac06329a341cbb410ee722c05b4061566:debian","org.opencontainers.image.url":"https://hub.docker.com/_/redis","org.opencontainers.image.version":"8.12.2"}}
[exit 0]
```

## `docker buildx imagetools inspect --raw busybox@sha256:60b3536cdae28c42a469bc8291dbedbf721fee7507b4ddb0f6e1b8a79e88e339`

```text
{"schemaVersion":2,"mediaType":"application/vnd.oci.image.manifest.v1+json","config":{"mediaType":"application/vnd.oci.image.config.v1+json","digest":"sha256:62fb3ecf4ae7be92598fb8f9baabdfe99be22799b3785ae9eb8e84969982ecc8","size":459},"layers":[{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:0fbb91084aa0b4193020582db25b9cd84a56fb1cb6eb0cadd5b365d2da7004c4","size":2225642}],"annotations":{"org.opencontainers.image.url":"https://github.com/docker-library/busybox","org.opencontainers.image.version":"1.38.0-glibc"}}
[exit 0]
```

## `docker buildx imagetools inspect --raw ubuntu@sha256:59ece4bf6b7ecc5850550e13c2703fd252715fa4b0108bddb402651f68274c4c`

```text
{"schemaVersion":2,"mediaType":"application/vnd.oci.image.manifest.v1+json","config":{"mediaType":"application/vnd.oci.image.config.v1+json","digest":"sha256:5460c829cde1fdfeda7739cb11ab3368202f5a8e11767112f818355727bc4a48","size":4374},"layers":[{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:07873f573b71b12308b6c7fe38318dd9970613a2c6bc77b3bfe5cb60a7bee04f","size":42167406,"annotations":{"ci.umo.uncompressed_blob_size":"113018880"}},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:061e132f606220c8d42ae98242ab863bbc69f6f6c8c843fe203da74664d22264","size":407,"annotations":{"ci.umo.uncompressed_blob_size":"10240"}}],"annotations":{"org.opencontainers.image.created":"2026-11-23T15:48:40.751463+00:00","org.opencontainers.image.description":"The Ubuntu container image maintained by Canonical\n\nUbuntu is a Debian-based Linux operating system that runs from the desktop to the cloud, to all your internet connected things.\nIt is the world's most popular operating system across public clouds and OpenStack clouds.\nIt is the number one platform for containers; from Docker to Kubernetes to LXD, Ubuntu can run your containers at scale.\nFast, secure and simple, Ubuntu powers millions of PCs worldwide.\n","org.opencontainers.image.title":"ubuntu","org.opencontainers.image.version":"26.04"}}
[exit 0]
```

## `docker buildx imagetools inspect --raw ubuntu@sha256:2cdbdced2e493da98397988c0b9d4da21e8d4e4294a9bda51ee17d2df95e246a`

```text
{"schemaVersion":2,"mediaType":"application/vnd.oci.image.manifest.v1+json","config":{"mediaType":"application/vnd.oci.image.config.v1+json","size":2052,"digest":"sha256:6226d003cc97b3276d3822186efd8a17356b0c186e7210dd1fd8fc71d2ec1969"},"layers":[{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","size":29795825,"digest":"sha256:973cd1c1109b3f09e66de7df94ff94586a69c1363c6fa3ceee2dc99f975cdd55"}]}
[exit 0]
```

## `docker buildx imagetools inspect --raw postgres@sha256:d455254c50c665d80688ad9e17f061fcb1ce9c317a213ef8a3816022f10efd81`

```text
{"schemaVersion":2,"mediaType":"application/vnd.oci.image.manifest.v1+json","config":{"mediaType":"application/vnd.oci.image.config.v1+json","digest":"sha256:aaedd39cfb96d19ad2b279709e36360b25a6e1fd6251e65979eb71d3e96dd021","size":10060},"layers":[{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:95e67d9a68c49a4851abf3fb57c4ce47e2062edebb16dd0a4bd711b40f37a13b","size":29929815},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:0347c1bf629e9ee8d97c909f5c30613e0f54147dce236120bec0b8a183eb8ebc","size":1328},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:1ad96e3d26bbf588bc3b392097271d321d47160636d4ada8a10705f2352fc40a","size":6443102},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:dac87e3a267d6b22c3c512d60c71b366474ac2779e8bf6e29b4d45a892ec51b0","size":1261762},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:3bf7f1cb790c4c7a2de71ebbfea307736cce8695617ca1b3620b6962886da9c9","size":8207742},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:d80ce70e30389e7dd6514d3504217e47f8fd1c5d40d0ce09223443c62ce0e8c4","size":1312192},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:fb4ee8d51eafff00ddc714f2471ecc1d95889cb842a7bcdd877f1956a375a921","size":116},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:46f3d694b4cda45c64a9c6746189012f0c8918cc1e0be6294379757013e4880a","size":3142},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:bedcd3df2fb7529bd40b2d493645bd174b99d1b2c61b17de282b6d6ffe1e57a6","size":122785068},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:0dfbc1cd1ed6bb617414cdc72148e983fd03c72995f8200d08b42bb9cb9e3f0a","size":21605},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:d2389964a5f5674347526774db0f6755f48499c2fbe21dd08bcf8b4476b3a4b3","size":6172},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:9a64aceb311e0866edcb9092205eb9aa46a59c82ec834eb2baf6f9eb00a7afec","size":185}],"annotations":{"com.docker.official-images.bashbrew.arch":"amd64","org.opencontainers.image.base.digest":"sha256:110eb7328fd5fe79e6ffe98b9049db1d444f645f6978f5b3575aefdf998d4dea","org.opencontainers.image.base.name":"debian:trixie-slim","org.opencontainers.image.created":"2026-12-19T02:30:16Z","org.opencontainers.image.revision":"5f4fd2610c1a678ef1bc7ec2962e39f32d895387","org.opencontainers.image.source":"https://github.com/docker-library/postgres.git#5f4fd2610c1a678ef1bc7ec2962e39f32d895387:19/trixie","org.opencontainers.image.url":"https://hub.docker.com/_/postgres","org.opencontainers.image.version":"19.0"}}
[exit 0]
```

## `docker buildx imagetools inspect --raw postgres@sha256:a14efa697bb582f59212a4f2005ba9429e8d5d1211c0473420c5355b81413006`

```text
{"schemaVersion":2,"mediaType":"application/vnd.oci.image.manifest.v1+json","config":{"mediaType":"application/vnd.oci.image.config.v1+json","digest":"sha256:14ade0acda6af2a51c3d6710bc2b8a16f12e58eb147907ec754ae7c332cb8178","size":8523},"layers":[{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:da0a1c98e295b19bf90c5840431e659b00b7b814a34fb0f154b38040131cf2a1","size":3873817},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:7246a447f5c557e08aa11dd581ecc2d2a7468e109e6c1fd11bc0e7ecbd4c8a6f","size":1004},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:bb61f8e6075dd3ea418463b6b59f959e7bdf02899c3255205dbfbaccb3d0c86c","size":901065},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:eeddd9e6ccef4131cd771dee27b547dfc7bfde6d95552beb39045429b53ba87f","size":116},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:70b1bfeec3f87efc788ca247315495e5c0493880cdf875966eaaf7b6a014786f","size":115342126},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:574f973f7101e4730cff172512e786983be97e990c14a6295518fda000049e57","size":10002},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:213527543bc16a209c883d53f0891eb155998209642ba87ab50e63cefedddd79","size":167},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:0acea3ff5eefdf8fd1585a2359357a4f81119fb39c1dbc35ac83a98e9f546277","size":6175},{"mediaType":"application/vnd.oci.image.layer.v1.tar+gzip","digest":"sha256:50fae9c942c27b2fd8340118876047f6c17f2de06672c3944fb25928307dfd5e","size":185}],"annotations":{"com.docker.official-images.bashbrew.arch":"amd64","org.opencontainers.image.base.digest":"sha256:4982316723c1242097cdb63f1362899011d8f95168da8a619a774453b7d9e1c1","org.opencontainers.image.base.name":"alpine:3.25","org.opencontainers.image.created":"2026-12-16T02:22:39Z","org.opencontainers.image.revision":"5f4fd2610c1a678ef1bc7ec2962e39f32d895387","org.opencontainers.image.source":"https://github.com/docker-library/postgres.git#5f4fd2610c1a678ef1bc7ec2962e39f32d895387:17/alpine3.25","org.opencontainers.image.url":"https://hub.docker.com/_/postgres","org.opencontainers.image.version":"17.12-alpine3.25"}}
[exit 0]
```

## Removing an image after its container

These ran in order: `nginx:alpine` with no container, then pulled again and run as `web`, which was stopped and removed before the image.

## `docker rmi nginx:alpine`

```text
Untagged: nginx:alpine
Deleted: sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8
[exit 0]
```

## `docker rm web`

```text
web
[exit 0]
```

## `docker rmi nginx:alpine`

```text
Untagged: nginx:alpine
Deleted: sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8
[exit 0]
```

## `docker rmi nginx:alpine`

```text
Error response from daemon: No such image: nginx:alpine
[exit 1]
```

## More of `docker history`

Recorded later, on 28 December 2026 at about 19:43 UTC, in the same isolated engine with the same images, without a terminal. `-H=false` turns both CreatedSince and CreatedAt into timestamps. `--format json` lists the fields in alphabetical order and writes `<missing>` with Go's JSON escapes.

## `docker history --format '{{.ID}}|{{.CreatedSince}}|{{.CreatedBy}}|{{.Size}}' alpine`

```text
deacde40308b|12 days ago|CMD ["/bin/sh"]|0B
<missing>|12 days ago|ADD alpine-minirootfs-3.25.1-x86_64.tar.gz /…|9.12MB
[exit 0]
```

## `docker history -q --no-trunc alpine`

```text
sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
<missing>
[exit 0]
```

## `docker history --format 'table {{.ID}}\t{{.CreatedBy}}' alpine`

```text
IMAGE          CREATED BY
deacde40308b   CMD ["/bin/sh"]
<missing>      ADD alpine-minirootfs-3.25.1-x86_64.tar.gz /…
[exit 0]
```

## `docker history -H=false --format '{{.CreatedSince}}|{{.CreatedAt}}|{{.Size}}' alpine`

```text
2026-12-16T01:13:48Z|2026-12-16T01:13:48Z|0
2026-12-16T01:13:48Z|2026-12-16T01:13:48Z|9121792
[exit 0]
```

## `docker history --format json alpine`

```text
{"Comment":"buildkit.dockerfile.v0","CreatedAt":"2026-12-16T01:13:48Z","CreatedBy":"CMD [\"/bin/sh\"]","CreatedSince":"12 days ago","ID":"deacde40308b","Size":"0B"}
{"Comment":"buildkit.dockerfile.v0","CreatedAt":"2026-12-16T01:13:48Z","CreatedBy":"ADD alpine-minirootfs-3.25.1-x86_64.tar.gz /…","CreatedSince":"12 days ago","ID":"\u003cmissing\u003e","Size":"9.12MB"}
[exit 0]
```

The exact layer sizes of every catalogue image, newest step first, recorded at the same time for the catalogue:

## `docker history -H=false --format '{{.Size}}' hello-world`

```text
0
16384
[exit 0]
```

## `docker history -H=false --format '{{.Size}}' alpine`

```text
0
9121792
[exit 0]
```

## `docker history -H=false --format '{{.Size}}' alpine:3.24`

```text
0
9089024
[exit 0]
```

## `docker history -H=false --format '{{.Size}}' nginx:alpine`

```text
52330496
0
0
0
0
0
0
0
16384
12288
12288
12288
8192
11874304
0
0
0
0
0
9089024
[exit 0]
```

## `docker history -H=false --format '{{.Size}}' nginx`

```text
0
0
0
0
16384
12288
12288
12288
8192
88944640
0
0
0
0
0
0
0
87961600
[exit 0]
```

## `docker history -H=false --format '{{.Size}}' redis:alpine`

```text
0
0
0
24576
4096
8192
125968384
0
0
0
1748992
40960
0
9084928
[exit 0]
```

## `docker history -H=false --format '{{.Size}}' redis`

```text
0
0
0
24576
4096
8192
75792384
0
0
0
45056
40960
87961600
[exit 0]
```

## `docker history -H=false --format '{{.Size}}' busybox`

```text
4575232
[exit 0]
```

## `docker history -H=false --format '{{.Size}}' ubuntu`

```text
12288
0
0
0
0
0
116789248
[exit 0]
```

## `docker history -H=false --format '{{.Size}}' ubuntu:24.04`

```text
0
87654400
0
0
0
[exit 0]
```

## `docker history -H=false --format '{{.Size}}' postgres`

```text
0
0
0
0
16384
36864
0
0
139264
364695552
0
0
0
24576
8192
3829760
0
27308032
3756032
0
16941056
81920
87961600
[exit 0]
```

## `docker history -H=false --format '{{.Size}}' postgres:17-alpine`

```text
0
0
0
0
16384
36864
0
20480
0
86016
307167232
0
0
0
0
8192
0
2052096
0
53248
0
9121792
[exit 0]
```
