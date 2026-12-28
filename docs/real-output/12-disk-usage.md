# Real output: disk usage and prune

Recorded on 28 December 2026, from about 19:50 UTC, without a terminal, in a second isolated engine (`docker:29.10.2-dind`, container `hull-capture-engine2`) that started empty. Only `hello-world`, `alpine`, `alpine:3.24`, `nginx:alpine` and `busybox` were pulled, with the same image IDs as in [07-images.md](07-images.md). The commands ran one after the other, so each block starts from the state the blocks above left. Between blocks, the script ran these commands without recording them:

- After each dangling-image prune: `docker rmi old:1` and `docker pull -q` of the pruned image again.
- Before the first `docker ps -a -s`: `docker run --name c-true alpine true`, `docker run --name c-file alpine sh -c 'echo hi > /f'`, `docker run --name c-dir alpine sh -c 'mkdir -p /a/b && echo hello > /a/b/c'`, `docker run --name c-big alpine sh -c 'head -c 10000 /dev/zero > /big'`, `docker run --name c-rm alpine rm /etc/motd`, `docker run --name c-etc alpine sh -c 'echo y > /etc/profile.d/z.sh'`, `docker create --name c-created busybox`, `docker run -d --name web nginx:alpine`, then `sleep 3`.
- Before the second `docker ps -a -s`: `docker stop web`. After it: `docker start web` and `sleep 2`.
- Before `docker system prune -f`: `docker run --name s1 alpine true`.
- Before `docker image prune -a -f`: `docker run --name s2 alpine true`.
- Before `docker system prune -a -f`: `docker pull -q` of `hello-world`, `alpine:3.24` and `busybox`, then `docker run --name s3 alpine true`.

What the numbers show, used by `src/engine/behaviours/disk-usage.ts`:

- A container's size is its writable layer on the disk, in 4 KiB blocks: one for the layer's root, one per folder, and enough for each file. A deleted file leaves a marker that takes none. A folder that came from the image and holds an entry that also came from it takes a second block, for the `trusted.overlay.origin` and `trusted.overlay.impure` notes overlayfs keeps on it. The block counts of `web` are below.
- An image's size is each layer twice, the downloaded archive and the unpacked files, plus its configuration, manifests and attestations. Two images share an archive when they have the same layer digest anywhere, and the unpacked files only when all the layers below are the same too. `redis:alpine` shares only a 32-byte empty archive with `redis`.
- Removing an image frees what no remaining image uses, plus the image index, whose size is the `Descriptor.size` of `docker image inspect`. Pruning a dangling image prints its ID, its linux/amd64 manifest and that manifest's attestation manifest, from the index on Docker Hub.
- The SIZE of the Images row in `docker system df` counts each shared layer once and, unlike the size of one image, also each image index.
- RECLAIMABLE in `docker system df` adds up size minus shared size of each image without a container, and the share is cut to a whole number.
- Images are removed in a different order on each run: compare `docker image prune -a -f` and `docker system prune -a -f`.
- Without `-f`, prune asks a question; those texts are in [06-help-and-flags.md](06-help-and-flags.md).

## `docker image prune -f`

```text
Total reclaimed space: 0B
[exit 0]
```

## `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          5         0         123.1MB   110.1MB (89%)
Containers      0         0         0B        0B
Local Volumes   0         0         0B        0B
Build Cache     0         0         0B        0B
[exit 0]
```

## `docker system df -v`

```text
Images space usage:

REPOSITORY    TAG       IMAGE ID       CREATED        SIZE      SHARED SIZE   UNIQUE SIZE   CONTAINERS
alpine        latest    deacde40308b   12 days ago    13.1MB    0B            13.09MB       0
nginx         alpine    25a0ee122bb0   2 weeks ago    103MB     12.94MB       90.11MB       0
alpine        3.24      f59abe656b69   7 weeks ago    13MB      12.94MB       88.02kB       0
busybox       latest    850f8d5ddea5   7 months ago   6.8MB     0B            6.805MB       0
hello-world   latest    8c1bdbe92e92   9 months ago   25.9kB    0B            25.87kB       0

Containers space usage:

CONTAINER ID   IMAGE     COMMAND   LOCAL VOLUMES   SIZE      CREATED   STATUS    NAMES

Local Volumes space usage:

VOLUME NAME   LINKS     SIZE

Build cache usage: 0B

CACHE ID   CACHE TYPE   SIZE      CREATED   LAST USED   USAGE     SHARED
[exit 0]
```

## `docker tag hello-world old:1 && docker rmi hello-world && docker tag alpine old:1 && docker image prune -f`

```text
Untagged: hello-world:latest
Deleted Images:
untagged: sha256:8c1bdbe92e92a6c632bd8ece95b3547a40c7607df1e44fd91f649a030a4abdd1
deleted: sha256:8c1bdbe92e92a6c632bd8ece95b3547a40c7607df1e44fd91f649a030a4abdd1
deleted: sha256:d1a8d0a4eeb63aff09f5f34d4d80505e0ba81905f36158cc3970d8e07179e59e
deleted: sha256:8e752a1cddeafc02597e756f4a0ec96e29f63ac4bc4af87682daf3f1de843bb7

Total reclaimed space: 36.94kB
[exit 0]
```

## `docker tag alpine:3.24 old:1 && docker rmi alpine:3.24 && docker tag alpine old:1 && docker image prune -f`

```text
Untagged: alpine:3.24
Deleted Images:
untagged: sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf
deleted: sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf
deleted: sha256:0f49f331d9212aff11b932863be4eb01cdf962969aa86dab7d1ee21ac6f5f52b
deleted: sha256:7d08e6cd44b4e0c144e32a527544890794b73795ad1e8d60bfd8578e3eccf79d

Total reclaimed space: 97.24kB
[exit 0]
```

## `docker tag busybox old:1 && docker rmi busybox && docker tag alpine old:1 && docker image prune -f`

```text
Untagged: busybox:latest
Deleted Images:
untagged: sha256:850f8d5ddea5167d5818f023fbbf809d9dcffc9d3c844e597e26b27b401ab7d5
deleted: sha256:850f8d5ddea5167d5818f023fbbf809d9dcffc9d3c844e597e26b27b401ab7d5
deleted: sha256:60b3536cdae28c42a469bc8291dbedbf721fee7507b4ddb0f6e1b8a79e88e339
deleted: sha256:1acb596b865307322cc4686749b129381103dc5ad6137878be5d8f51d7683469

Total reclaimed space: 6.814MB
[exit 0]
```

## `docker ps -a -s --format '{{.Names}} {{.Size}}'`

```text
web 81.9kB (virtual 73.5MB)
c-created 4.1kB (virtual 4.61MB)
c-etc 20.5kB (virtual 9.16MB)
c-rm 8.19kB (virtual 9.15MB)
c-big 16.4kB (virtual 9.16MB)
c-dir 16.4kB (virtual 9.16MB)
c-file 8.19kB (virtual 9.15MB)
c-true 4.1kB (virtual 9.15MB)
[exit 0]
```

## `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          5         3         123.1MB   113.9kB (0%)
Containers      8         1         159.7kB   77.82kB (48%)
Local Volumes   0         0         0B        0B
Build Cache     0         0         0B        0B
[exit 0]
```

## `docker system df -v`

```text
Images space usage:

REPOSITORY    TAG       IMAGE ID       CREATED        SIZE      SHARED SIZE   UNIQUE SIZE   CONTAINERS
alpine        latest    deacde40308b   12 days ago    13.1MB    0B            13.09MB       6
nginx         alpine    25a0ee122bb0   2 weeks ago    103MB     12.94MB       90.11MB       1
alpine        3.24      f59abe656b69   7 weeks ago    13MB      12.94MB       88.02kB       0
busybox       latest    850f8d5ddea5   7 months ago   6.8MB     0B            6.805MB       1
hello-world   latest    8c1bdbe92e92   9 months ago   25.9kB    0B            25.87kB       0

Containers space usage:

CONTAINER ID   IMAGE          COMMAND                  LOCAL VOLUMES   SIZE      CREATED          STATUS                      NAMES
e2ab4a61f264   nginx:alpine   "/docker-entrypoint.…"   0               81.9kB    8 seconds ago    Up 5 seconds                web
e802530ca998   busybox        "sh"                     0               4.1kB     9 seconds ago    Created                     c-created
e46a16dd39f9   alpine         "sh -c 'echo y > /et…"   0               20.5kB    14 seconds ago   Exited (0) 6 seconds ago    c-etc
f6f850be909d   alpine         "rm /etc/motd"           0               8.19kB    15 seconds ago   Exited (0) 12 seconds ago   c-rm
0d3be19dc530   alpine         "sh -c 'head -c 1000…"   0               16.4kB    17 seconds ago   Exited (0) 13 seconds ago   c-big
b0b5aee4fd78   alpine         "sh -c 'mkdir -p /a/…"   0               16.4kB    19 seconds ago   Exited (0) 15 seconds ago   c-dir
14643ea3d395   alpine         "sh -c 'echo hi > /f'"   0               8.19kB    21 seconds ago   Exited (0) 17 seconds ago   c-file
a604279420b1   alpine         "true"                   0               4.1kB     25 seconds ago   Exited (0) 19 seconds ago   c-true

Local Volumes space usage:

VOLUME NAME   LINKS     SIZE

Build cache usage: 0B

CACHE ID   CACHE TYPE   SIZE      CREATED   LAST USED   USAGE     SHARED
[exit 0]
```

## `docker diff c-etc`

```text
C /etc
C /etc/profile.d
A /etc/profile.d/z.sh
[exit 0]
```

## `docker ps -a -s --format '{{.Names}} {{.Size}}'`

```text
web 77.8kB (virtual 73.5MB)
c-created 4.1kB (virtual 4.61MB)
c-etc 20.5kB (virtual 9.16MB)
c-rm 8.19kB (virtual 9.15MB)
c-big 16.4kB (virtual 9.16MB)
c-dir 16.4kB (virtual 9.16MB)
c-file 8.19kB (virtual 9.15MB)
c-true 4.1kB (virtual 9.15MB)
[exit 0]
```

## `docker container prune -f`

```text
Deleted Containers:
e802530ca9987e9b15f9f8d953fefa7f77cb9288d07d4872ca3101d3ac95da25
e46a16dd39f92093b90e922db4c30e370eff56413fb7f95fd9d1776c69e24b55
f6f850be909ddae7d1a4ffd01385db28f520f3708601a11c054dda9ae9613a2a
0d3be19dc53041c6ee2a63c6cae5ff3ca292728dbd8f936609eaf97b504f30fd
b0b5aee4fd788dcf78d9d69576056aadc48240973245f857f4d365c995dbed1c
14643ea3d395558c7111c61ea3650c7b0486c10324b3af38093c8010f5535d34
a604279420b1afc101e1de881a806bc49ca2157f3c1405924c1b67d4553e8b79

Total reclaimed space: 77.82kB
[exit 0]
```

## `docker container prune -f`

```text
Total reclaimed space: 0B
[exit 0]
```

## `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          5         1         123.1MB   20.01MB (16%)
Containers      1         1         81.92kB   0B (0%)
Local Volumes   0         0         0B        0B
Build Cache     0         0         0B        0B
[exit 0]
```

## `docker system prune -f`

```text
Deleted Containers:
065d1e38241649c22d8bcbdfe48bf2dec712e5ba25728c8b336f66f234b9f7ab

Total reclaimed space: 4.096kB
[exit 0]
```

## `docker image prune -a -f`

```text
Deleted Images:
untagged: alpine:3.24
deleted: sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf
deleted: sha256:0f49f331d9212aff11b932863be4eb01cdf962969aa86dab7d1ee21ac6f5f52b
deleted: sha256:7d08e6cd44b4e0c144e32a527544890794b73795ad1e8d60bfd8578e3eccf79d
untagged: busybox:latest
deleted: sha256:850f8d5ddea5167d5818f023fbbf809d9dcffc9d3c844e597e26b27b401ab7d5
deleted: sha256:60b3536cdae28c42a469bc8291dbedbf721fee7507b4ddb0f6e1b8a79e88e339
deleted: sha256:1acb596b865307322cc4686749b129381103dc5ad6137878be5d8f51d7683469
untagged: hello-world:latest
deleted: sha256:8c1bdbe92e92a6c632bd8ece95b3547a40c7607df1e44fd91f649a030a4abdd1
deleted: sha256:d1a8d0a4eeb63aff09f5f34d4d80505e0ba81905f36158cc3970d8e07179e59e
deleted: sha256:8e752a1cddeafc02597e756f4a0ec96e29f63ac4bc4af87682daf3f1de843bb7

Total reclaimed space: 6.948MB
[exit 0]
```

## `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          2         2         116.2MB   0B (0%)
Containers      2         1         86.02kB   4.096kB (4%)
Local Volumes   0         0         0B        0B
Build Cache     0         0         0B        0B
[exit 0]
```

## `docker system prune -a -f`

```text
Deleted Containers:
cdf92856410fae5295b655f5d23a83bc3c83ab86610beacfc8f3577b7be95756
607f6e33970c6d1116e23fbfff38b424eac8ca13031f96f1ef49898dddea62ae

Deleted Images:
untagged: hello-world:latest
deleted: sha256:8c1bdbe92e92a6c632bd8ece95b3547a40c7607df1e44fd91f649a030a4abdd1
deleted: sha256:d1a8d0a4eeb63aff09f5f34d4d80505e0ba81905f36158cc3970d8e07179e59e
deleted: sha256:8e752a1cddeafc02597e756f4a0ec96e29f63ac4bc4af87682daf3f1de843bb7
untagged: alpine:3.24
deleted: sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf
deleted: sha256:0f49f331d9212aff11b932863be4eb01cdf962969aa86dab7d1ee21ac6f5f52b
deleted: sha256:7d08e6cd44b4e0c144e32a527544890794b73795ad1e8d60bfd8578e3eccf79d
untagged: alpine:latest
deleted: sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
deleted: sha256:4982316723c1242097cdb63f1362899011d8f95168da8a619a774453b7d9e1c1
deleted: sha256:614757873d93bbdde45e69e11b283aecbc5ead507eb1a0b48123bb19b0603c7e
untagged: busybox:latest
deleted: sha256:850f8d5ddea5167d5818f023fbbf809d9dcffc9d3c844e597e26b27b401ab7d5
deleted: sha256:60b3536cdae28c42a469bc8291dbedbf721fee7507b4ddb0f6e1b8a79e88e339
deleted: sha256:1acb596b865307322cc4686749b129381103dc5ad6137878be5d8f51d7683469

Total reclaimed space: 20.06MB
[exit 0]
```

## `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          1         1         103.1MB   0B (0%)
Containers      1         1         81.92kB   0B (0%)
Local Volumes   0         0         0B        0B
Build Cache     0         0         0B        0B
[exit 0]
```

## `docker system prune -f --volumes`

```text
Total reclaimed space: 0B
[exit 0]
```

## `docker system prune -a -f --volumes`

```text
Total reclaimed space: 0B
[exit 0]
```

## `docker container prune -a`

```text
unknown shorthand flag: 'a' in -a

Usage:  docker container prune [OPTIONS]

Run 'docker container prune --help' for more information
[exit 125]
```

## `docker system df -a`

```text
unknown shorthand flag: 'a' in -a

Usage:  docker system df [OPTIONS]

Run 'docker system df --help' for more information
[exit 125]
```

## Exact numbers from the Docker API

These came from the API socket inside the engines, with `curl` and `jq` added to them, to check the rules above byte by byte.

## `docker exec hull-capture-engine sh -c 'curl -s --unix-socket /var/run/docker.sock http://localhost/v1.52/system/df | jq -c ".Images[] | [.RepoTags[0], .Id, .Size]"'`

Every catalogue image, in the first engine, which holds all twelve.

```text
["redis:latest","sha256:1a83f8503a70bf0197c8a1dbf96a12ade5954714e9170955cc6e9159431b7a71",224879870]
["postgres:latest","sha256:a3b48114862b375a73475637947e96ac529f8833eb805f85e9b3c7257e5f03e8",681233984]
["nginx:latest","sha256:d7651a0bea498cc758e97b83fd83bfd43971169f4a5ef8009ccda1cec48813e7",243892999]
["postgres:17-alpine","sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325",439368127]
["alpine:latest","sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e",13092048]
["ubuntu:24.04","sha256:541f4bc68ba6724c7bbf055e3f8e9fd1be134f690a5521a22e7904249ed82f09",119402911]
["nginx:alpine","sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8",103055215]
["redis:alpine","sha256:7c001f908c1ff6b7cb87fabf75dce17abea4de0f4a4a1e26d94a43a7c2a4ddb2",182810424]
["alpine:3.24","sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf",13030721]
["busybox:latest","sha256:850f8d5ddea5167d5818f023fbbf809d9dcffc9d3c844e597e26b27b401ab7d5",6804695]
["hello-world:latest","sha256:8c1bdbe92e92a6c632bd8ece95b3547a40c7607df1e44fd91f649a030a4abdd1",25874]
["ubuntu:latest","sha256:a8417def3fc37c2d8cf513fe69ef871d415a45a27847779fae461c5047710edd",162722451]
[exit 0]
```

## `for i in hello-world alpine alpine:3.24 nginx:alpine nginx redis:alpine redis busybox ubuntu ubuntu:24.04 postgres postgres:17-alpine; do ...; done`

For each image: the linux/amd64 manifest and its attestation manifest, read from the image index with `docker buildx imagetools inspect --raw <repository>@<image ID>`.

```text
hello-world sha256:d1a8d0a4eeb63aff09f5f34d4d80505e0ba81905f36158cc3970d8e07179e59e sha256:8e752a1cddeafc02597e756f4a0ec96e29f63ac4bc4af87682daf3f1de843bb7
alpine sha256:4982316723c1242097cdb63f1362899011d8f95168da8a619a774453b7d9e1c1 sha256:614757873d93bbdde45e69e11b283aecbc5ead507eb1a0b48123bb19b0603c7e
alpine:3.24 sha256:0f49f331d9212aff11b932863be4eb01cdf962969aa86dab7d1ee21ac6f5f52b sha256:7d08e6cd44b4e0c144e32a527544890794b73795ad1e8d60bfd8578e3eccf79d
nginx:alpine sha256:fce2b71d84902b403d4049ba71a7d04131a6f22e9d3229bca6bbd9e9bb367b3e sha256:a0ec32abb9f43888bf6f581c11464ca7d4eb3a6fd07f0cbb884605614793cee1
nginx sha256:144b24fd704def7924df78fac0fc838b95c576bdf332d36884b285eca2a010ad sha256:912af3c9c9073ec9f3f1dc45c7eda0c3ee21a862a87c52d4dc5260e049b6ee6c
redis:alpine sha256:784c64a831a6005c2f37c2a3442beb9713360aa91f4c8c89e85af2a0e8428c1d sha256:6ea2b218b52eb9da58909cd95a8e8ea240bee1eeac64b9f9554fc755dda9a2fa
redis sha256:2b35f3c18edf60c6c7ba74d3f1515c2bd975b1b7b67222d6f248f63bb123da7a sha256:8695b239f96f136181bcf55e3ce0bd2c11fd6ad23bf772699b6b65777ac30373
busybox sha256:60b3536cdae28c42a469bc8291dbedbf721fee7507b4ddb0f6e1b8a79e88e339 sha256:1acb596b865307322cc4686749b129381103dc5ad6137878be5d8f51d7683469
ubuntu sha256:59ece4bf6b7ecc5850550e13c2703fd252715fa4b0108bddb402651f68274c4c sha256:18607bf17d6139450ce4798af944cffff4914c349e3f950b015091d1e3eba6bb
ubuntu:24.04 sha256:2cdbdced2e493da98397988c0b9d4da21e8d4e4294a9bda51ee17d2df95e246a sha256:c06e6bc7799d269fbcdfec7705b38fd4ec7539865a2abc8e78560bb775f691c3
postgres sha256:d455254c50c665d80688ad9e17f061fcb1ce9c317a213ef8a3816022f10efd81 sha256:5749de7593762f0e2574b99390d161bcb7e16139c1d126bbf4388dd0bac0c79b
postgres:17-alpine sha256:a14efa697bb582f59212a4f2005ba9429e8d5d1211c0473420c5355b81413006 sha256:d8a028afd952435ee6b6da7b9a59c303dab8be50670b0241a4e776f072f7adfe
[exit 0]
```

## `for i in hello-world alpine:3.24 busybox; do docker tag $i old:1; docker rmi $i >/dev/null; docker tag alpine old:1; echo "$i $(curl -s -X POST --unix-socket /var/run/docker.sock http://localhost/v1.52/images/prune | jq -c .SpaceReclaimed)"; docker rmi old:1 >/dev/null; docker pull -q $i >/dev/null; done`

```text
hello-world 36936
alpine:3.24 97242
busybox 6814230
[exit 0]
```

## `cd /var/lib/docker/containerd/daemon/io.containerd.snapshotter.v1.overlayfs/snapshots/29/fs && for f in $(find .); do echo "$(stat -c "%b %F %s" $f) $f"; done`

The writable layer of the running `web`, in 512-byte blocks.

```text
8 directory 4096 .
16 directory 4096 ./etc
16 directory 4096 ./etc/nginx
16 directory 4096 ./etc/nginx/conf.d
8 regular file 1093 ./etc/nginx/conf.d/default.conf
16 directory 4096 ./var
16 directory 4096 ./var/cache
8 directory 4096 ./var/cache/nginx
8 directory 4096 ./var/cache/nginx/client_temp
8 directory 4096 ./var/cache/nginx/proxy_temp
8 directory 4096 ./var/cache/nginx/fastcgi_temp
8 directory 4096 ./var/cache/nginx/uwsgi_temp
8 directory 4096 ./var/cache/nginx/scgi_temp
8 directory 4096 ./run
8 regular file 2 ./run/nginx.pid
[exit 0]
```

## `getfattr -R -d -m - .`

In the same folder. The folders with 16 blocks are the ones with both notes.

```text
# file: .
trusted.overlay.impure="y"
trusted.overlay.uuid=0s36LngSO6QtaTc7yCrExo+Q==
# file: etc
trusted.overlay.impure="y"
trusted.overlay.origin=0sAPsdAAGYEzNAk+JFSYLp4kC70lpSoecBADvORg8=
# file: etc/nginx
trusted.overlay.impure="y"
trusted.overlay.origin=0sAPsdAAGYEzNAk+JFSYLp4kC70lpS/+ABAM8exy8=
# file: etc/nginx/conf.d
trusted.overlay.impure="y"
trusted.overlay.origin=0sAPsdAAGYEzNAk+JFSYLp4kC70lpSAOEBAHeSZGQ=
# file: var
trusted.overlay.impure="y"
trusted.overlay.origin=0sAPsdAAGYEzNAk+JFSYLp4kC70lpSkeYBAEfgfq4=
# file: var/cache
trusted.overlay.impure="y"
trusted.overlay.origin=0sAPsdAAGYEzNAk+JFSYLp4kC70lpSkuYBAIRsEOc=
# file: var/cache/nginx
trusted.overlay.origin=0sAPsdAAGYEzNAk+JFSYLp4kC70lpSueIBABy/9b0=
# file: run
trusted.overlay.origin=0sAPsdAAGYEzNAk+JFSYLp4kC70lpSlt8BAJnVRDc=
[exit 0]
```

## `docker run --name t1 alpine sh -c "echo y > /etc/profile.d/z.sh"; docker run --name t2 alpine sh -c "echo y > /etc/z"; docker run --name t3 alpine sh -c "echo y >> /etc/motd"; docker run --name t4 alpine sh -c "mkdir /etc/q"; docker inspect -s --format "{{.Name}} {{.SizeRw}}" t1 t2 t3 t4 web`

Run after `docker system prune -a -f` had removed `alpine`, so the first `docker run` pulled it again; the pull lines are left out.

```text
/t1 20480
/t2 12288
/t3 16384
/t4 12288
/web 81920
[exit 0]
```

## `docker exec hull-capture-engine2 sh -c 'docker images --format "{{.Repository}}:{{.Tag}}"; curl -s --unix-socket /var/run/docker.sock http://localhost/v1.52/system/df | jq -c "{LayersSize}"'`

The second engine later, holding the same five images as at the start of this file. `LayersSize` is the SIZE of the Images row: 123,065,856 bytes of layers and metadata plus 49,382 bytes of image indexes.

```text
alpine:latest
nginx:alpine
alpine:3.24
busybox:latest
hello-world:latest
{"LayersSize":123115238}
[exit 0]
```
