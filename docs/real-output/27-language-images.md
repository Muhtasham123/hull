# Real output: The images for programming languages

Recorded from Docker client and engine 29.10.2 (build 57d3ebd), in an isolated `docker:29.10.2-dind` container, on 2 January 2027. `node:24-alpine`, `node:24-slim`, `python:3.14-slim` and `golang:1.27-alpine`: pulling them, what Docker says about them, their files and their programs. Read [README.md](README.md) first for the known oddities, and [09-image-files.md](09-image-files.md) for the form of the file lists. Here the list of folders is longer, with `/home/node`, `/usr/local`, `/opt`, `/srv` and `/go`.

The manifests come from the registry and hold the compressed size of each layer.

## `docker pull node:24-alpine`

```text
24-alpine: Pulling from library/node
83945018ef1d: Pulling fs layer
da0a1c98e295: Pulling fs layer
bb13f0333d2b: Pulling fs layer
b2c0fd336fa5: Pulling fs layer
d9902ad27010: Download complete
ca2f7377a0cf: Download complete
83945018ef1d: Download complete
b2c0fd336fa5: Download complete
da0a1c98e295: Download complete
da0a1c98e295: Pull complete
bb13f0333d2b: Download complete
bb13f0333d2b: Pull complete
83945018ef1d: Pull complete
b2c0fd336fa5: Pull complete
Digest: sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
Status: Downloaded newer image for node:24-alpine
docker.io/library/node:24-alpine
[exit 0]
```

## `docker pull node:24-slim`

```text
24-slim: Pulling from library/node
a2d57af1fc40: Pulling fs layer
6f708f0e62c1: Pulling fs layer
cc47635974ae: Pulling fs layer
4f533ded4139: Pulling fs layer
21ff4e041fa9: Pulling fs layer
a2d57af1fc40: Download complete
6f708f0e62c1: Download complete
21ff4e041fa9: Download complete
f6d7ac2eddbe: Download complete
7d21a6581d33: Download complete
4f533ded4139: Download complete
cc47635974ae: Download complete
4f533ded4139: Pull complete
21ff4e041fa9: Pull complete
cc47635974ae: Pull complete
6f708f0e62c1: Pull complete
a2d57af1fc40: Pull complete
Digest: sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202
Status: Downloaded newer image for node:24-slim
docker.io/library/node:24-slim
[exit 0]
```

## `docker pull python:3.14-slim`

```text
3.14-slim: Pulling from library/python
8641cd5e69a8: Pulling fs layer
95e67d9a68c4: Pulling fs layer
0106d3b891e0: Pulling fs layer
a3b198952726: Pulling fs layer
1b6c061de42d: Download complete
8641cd5e69a8: Download complete
2f8e811fe82b: Download complete
0106d3b891e0: Download complete
a3b198952726: Download complete
95e67d9a68c4: Download complete
95e67d9a68c4: Pull complete
0106d3b891e0: Pull complete
a3b198952726: Pull complete
8641cd5e69a8: Pull complete
Digest: sha256:6d1ef73b35eb9aa9e2e268517bc82e2e8ec7a74dbac397b46c70b020331084d0
Status: Downloaded newer image for python:3.14-slim
docker.io/library/python:3.14-slim
[exit 0]
```

## `docker pull golang:1.27-alpine`

```text
1.27-alpine: Pulling from library/golang
4f4fb700ef54: Pulling fs layer
da0a1c98e295: Pulling fs layer
529755a50dab: Pulling fs layer
690722e8f1df: Pulling fs layer
852e6a334608: Pulling fs layer
da0a1c98e295: Already exists
5fc1ca5de113: Download complete
9ecf1ab4c6a0: Download complete
4f4fb700ef54: Download complete
529755a50dab: Download complete
852e6a334608: Download complete
529755a50dab: Pull complete
690722e8f1df: Download complete
690722e8f1df: Pull complete
852e6a334608: Pull complete
4f4fb700ef54: Pull complete
Digest: sha256:8a75a689dd0c842764e6df05ff6d8a06fd2c2824f3668352f747bef28e6b39fa
Status: Downloaded newer image for golang:1.27-alpine
docker.io/library/golang:1.27-alpine
[exit 0]
```

## `for i in node:24-alpine node:24-slim python:3.14-slim golang:1.27-alpine; do echo "=== $i"; docker image inspect "$i"; done`

```text
=== node:24-alpine
[
    {
        "Id": "sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f",
        "RepoTags": [
            "node:24-alpine"
        ],
        "RepoDigests": [
            "node@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f"
        ],
        "Comment": "buildkit.dockerfile.v0",
        "Created": "2026-12-16T02:46:33.244365145Z",
        "Config": {
            "Env": [
                "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
                "NODE_VERSION=24.24.0",
                "YARN_VERSION=1.22.22"
            ],
            "Entrypoint": [
                "docker-entrypoint.sh"
            ],
            "Cmd": [
                "node"
            ],
            "WorkingDir": "/"
        },
        "Architecture": "amd64",
        "Os": "linux",
        "Size": 244079055,
        "RootFS": {
            "Type": "layers",
            "Layers": [
                "sha256:192ef72f2d77ba1ab2ecf129e48326122398b53a3b67f8b5301e97c807a02eb3",
                "sha256:981c693a9dd5bc18637669172fbfdd10893094bb3caf3ef4bf587a1955ffb2b8",
                "sha256:5ab4a75cdcb14bd083bbf4514ce07c639cfd3a4496996ec0b3f3271b4e6c0cbb",
                "sha256:ab1d4b61e1f9edbba2b38f820b473b61a254d83a3ca27f395fb31e2ec21470ae"
            ]
        },
        "Metadata": {
            "LastTagTime": "2027-01-01T23:26:30.691261959Z"
        },
        "Descriptor": {
            "mediaType": "application/vnd.oci.image.index.v1+json",
            "digest": "sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f",
            "size": 3866
        },
        "Identity": {
            "Pull": [
                {
                    "Repository": "docker.io/library/node"
                }
            ]
        }
    }
]
=== node:24-slim
[
    {
        "Id": "sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202",
        "RepoTags": [
            "node:24-slim"
        ],
        "RepoDigests": [
            "node@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202"
        ],
        "Comment": "buildkit.dockerfile.v0",
        "Created": "2026-12-19T02:45:21.152950973Z",
        "Config": {
            "Env": [
                "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
                "NODE_VERSION=24.24.0",
                "YARN_VERSION=1.22.22"
            ],
            "Entrypoint": [
                "docker-entrypoint.sh"
            ],
            "Cmd": [
                "node"
            ]
        },
        "Architecture": "amd64",
        "Os": "linux",
        "Size": 330765911,
        "RootFS": {
            "Type": "layers",
            "Layers": [
                "sha256:ec942b7e34ffedd8bc90eaa194d0b91defc1448e9ba4e797e025c7fcb0bbc7c2",
                "sha256:e30e0df2eac5f8d495f2d325d55f7cab6eea2db4f2673227285a4256473a92f5",
                "sha256:f2345991c2d691e26069b64262fcf5a2ed1935a9d38f62036ca20647380901e1",
                "sha256:24dc44f70919ec8256f01328063cb6b2e9c523d7e5ccf08482a3b3d806a72a81",
                "sha256:637e406e5d4c6031f12d106edc7e4ae244f96d77b93e400866c423a5ad58503f"
            ]
        },
        "Metadata": {
            "LastTagTime": "2027-01-01T23:35:39.38468483Z"
        },
        "Descriptor": {
            "mediaType": "application/vnd.oci.image.index.v1+json",
            "digest": "sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202",
            "size": 3929
        },
        "Identity": {
            "Pull": [
                {
                    "Repository": "docker.io/library/node"
                }
            ]
        }
    }
]
=== python:3.14-slim
[
    {
        "Id": "sha256:6d1ef73b35eb9aa9e2e268517bc82e2e8ec7a74dbac397b46c70b020331084d0",
        "RepoTags": [
            "python:3.14-slim"
        ],
        "RepoDigests": [
            "python@sha256:6d1ef73b35eb9aa9e2e268517bc82e2e8ec7a74dbac397b46c70b020331084d0"
        ],
        "Comment": "buildkit.dockerfile.v0",
        "Created": "2026-12-19T03:02:12.96066322Z",
        "Config": {
            "Env": [
                "PATH=/usr/local/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
                "LANG=C.UTF-8",
                "PYTHON_VERSION=3.14.11",
                "PYTHON_SHA256=700b6544c39dab58dcde2d9358e77a3408995aa1bf9fa6eb51105432fe4e6335"
            ],
            "Cmd": [
                "python3"
            ]
        },
        "Architecture": "amd64",
        "Os": "linux",
        "Size": 179530999,
        "RootFS": {
            "Type": "layers",
            "Layers": [
                "sha256:5b11032656790007429937b1b817bd11c005fbae30d9dc7733e7fadbe47c8f92",
                "sha256:2843cbd8949ef67867cafd694bdd4f90f96652ffcbc2e020a6255bfee7b146d6",
                "sha256:d3cee0c683357f9f95730aaca167d03dec44b2719c99070528c63e39e062d836",
                "sha256:774fafcea2aff9e15cbe41621d52c665bcbb89e3e82608a1c2cfd3730a115db7"
            ]
        },
        "Metadata": {
            "LastTagTime": "2027-01-01T23:32:21.024280037Z"
        },
        "Descriptor": {
            "mediaType": "application/vnd.oci.image.index.v1+json",
            "digest": "sha256:6d1ef73b35eb9aa9e2e268517bc82e2e8ec7a74dbac397b46c70b020331084d0",
            "size": 10373
        },
        "Identity": {
            "Pull": [
                {
                    "Repository": "docker.io/library/python"
                }
            ]
        }
    }
]
=== golang:1.27-alpine
[
    {
        "Id": "sha256:8a75a689dd0c842764e6df05ff6d8a06fd2c2824f3668352f747bef28e6b39fa",
        "RepoTags": [
            "golang:1.27-alpine"
        ],
        "RepoDigests": [
            "golang@sha256:8a75a689dd0c842764e6df05ff6d8a06fd2c2824f3668352f747bef28e6b39fa"
        ],
        "Comment": "buildkit.dockerfile.v0",
        "Created": "2026-12-16T02:34:54.115240266Z",
        "Config": {
            "Env": [
                "PATH=/go/bin:/usr/local/go/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
                "GOLANG_VERSION=1.27.5",
                "GOTOOLCHAIN=local",
                "GOPATH=/go"
            ],
            "Cmd": [
                "/bin/sh"
            ],
            "WorkingDir": "/go"
        },
        "Architecture": "amd64",
        "Os": "linux",
        "Size": 382040451,
        "RootFS": {
            "Type": "layers",
            "Layers": [
                "sha256:192ef72f2d77ba1ab2ecf129e48326122398b53a3b67f8b5301e97c807a02eb3",
                "sha256:a526f9232d7100bf60cddf531e7410974c75ccf131f096cd7f47f9aae04ee0c6",
                "sha256:c62b0148386f88f9c74f756825345851d7fd5983873fdf5b46e9c7b27207496f",
                "sha256:a40e4353e330be44c85d93055142108c4331d973ed7824eb7f93be767b48668c",
                "sha256:5f70bf18a086007016e948b04aed3b82103a36bea41755b6cddfaf10ace3c6ef"
            ]
        },
        "Metadata": {
            "LastTagTime": "2027-01-01T23:30:08.362533808Z"
        },
        "Descriptor": {
            "mediaType": "application/vnd.oci.image.index.v1+json",
            "digest": "sha256:8a75a689dd0c842764e6df05ff6d8a06fd2c2824f3668352f747bef28e6b39fa",
            "size": 10293
        },
        "Identity": {
            "Pull": [
                {
                    "Repository": "docker.io/library/golang"
                }
            ]
        }
    }
]
[exit 0]
```

## `for i in node:24-alpine node:24-slim python:3.14-slim golang:1.27-alpine; do echo "=== $i"; docker history --no-trunc --format '{{.CreatedAt}}|{{.Size}}|{{.CreatedBy}}|{{.Comment}}' "$i"; done`

```text
=== node:24-alpine
2026-12-16T02:46:33Z|0B|CMD ["node"]|buildkit.dockerfile.v0
2026-12-16T02:46:33Z|0B|ENTRYPOINT ["docker-entrypoint.sh"]|buildkit.dockerfile.v0
2026-12-16T02:46:33Z|20.5kB|COPY docker-entrypoint.sh /usr/local/bin/ # buildkit|buildkit.dockerfile.v0
2026-12-16T02:46:33Z|5.48MB|RUN /bin/sh -c apk add --no-cache --virtual .build-deps-yarn curl gnupg tar   && export GNUPGHOME="$(mktemp -d)"   && for key in     6A010C5166006599AA17F08146C2130DFD2497F5   ; do     { gpg --batch --keyserver hkps://keys.openpgp.org --recv-keys "$key" && gpg --batch --fingerprint "$key"; } ||     { gpg --batch --keyserver keyserver.ubuntu.com --recv-keys "$key" && gpg --batch --fingerprint "$key"; } ;   done   && curl -fsSLO --compressed "https://yarnpkg.com/downloads/$YARN_VERSION/yarn-v$YARN_VERSION.tar.gz"   && curl -fsSLO --compressed "https://yarnpkg.com/downloads/$YARN_VERSION/yarn-v$YARN_VERSION.tar.gz.asc"   && gpg --batch --verify yarn-v$YARN_VERSION.tar.gz.asc yarn-v$YARN_VERSION.tar.gz   && gpgconf --kill all   && rm -rf "$GNUPGHOME"   && mkdir -p /opt   && tar -xzf yarn-v$YARN_VERSION.tar.gz -C /opt/   && ln -s /opt/yarn-v$YARN_VERSION/bin/yarn /usr/local/bin/yarn   && ln -s /opt/yarn-v$YARN_VERSION/bin/yarnpkg /usr/local/bin/yarnpkg   && rm yarn-v$YARN_VERSION.tar.gz.asc yarn-v$YARN_VERSION.tar.gz   && apk del .build-deps-yarn   && yarn --version   && rm -rf /tmp/* # buildkit|buildkit.dockerfile.v0
2026-12-16T02:46:27Z|0B|ENV YARN_VERSION=1.22.22|buildkit.dockerfile.v0
2026-12-16T02:46:27Z|167MB|RUN /bin/sh -c addgroup -g 1000 node     && adduser -u 1000 -G node -s /bin/sh -D node     && apk add --no-cache         libatomic         libstdc++     && apk add --no-cache --virtual .build-deps         gnupg         curl     && ARCH= OPENSSL_ARCH='linux*' && alpineArch="$(apk --print-arch)"       && case "${alpineArch##*-}" in         x86_64) ARCH='x64' OPENSSL_ARCH=linux-x86_64;;         aarch64) OPENSSL_ARCH=linux-aarch64;;         s390x) OPENSSL_ARCH=linux-s390x;;         *) echo "unsupported architecture"; exit 1 ;;       esac     && export GNUPGHOME="$(mktemp -d)"     && set -ex     && for key in       5BE8A3F6C8A5C01D106C0AD820B1A390B168D356       DD792F5973C6DE52C432CBDAC77ABFA00DDBF2B7       CC68F5A3106FF448322E48ED27F5E38D5B0A215F       890C08DB8579162FEE0DF9DB8BEAB4DFCF555EF4       C82FA3AE1CBEDC6BE46B9360C43CEC45C17AB93C       108F52B48DB57BB0CC439B2997B01419BD92F80A       655F3B5C1FB3FA8D1A0CA6BDE4A7D232B936D2FD       A363A499291CBBC940DD62E41F10027AF002F8B0     ; do         { gpg --batch --keyserver hkps://keys.openpgp.org --recv-keys "$key" && gpg --batch --fingerprint "$key"; } ||         { gpg --batch --keyserver keyserver.ubuntu.com --recv-keys "$key" && gpg --batch --fingerprint "$key"; } ;     done   && if [ "$ARCH" = "x64" ]; then     curl -fsSLO --compressed "https://nodejs.org/dist/v$NODE_VERSION/node-v$NODE_VERSION-linux-$ARCH-musl.tar.xz"     && curl -fsSLO --compressed "https://nodejs.org/dist/v$NODE_VERSION/SHASUMS256.txt.asc"     && gpg --batch --decrypt --output SHASUMS256.txt SHASUMS256.txt.asc     && gpgconf --kill all     && rm -rf "$GNUPGHOME"     && grep " node-v$NODE_VERSION-linux-$ARCH-musl.tar.xz\$" SHASUMS256.txt | sha256sum -c -     && tar -xJf "node-v$NODE_VERSION-linux-$ARCH-musl.tar.xz" -C /usr/local --strip-components=1 --no-same-owner     && rm "node-v$NODE_VERSION-linux-$ARCH-musl.tar.xz" SHASUMS256.txt.asc SHASUMS256.txt     && ln -s /usr/local/bin/node /usr/local/bin/nodejs;   else     echo "Building from source"     && apk add --no-cache --virtual .build-deps-full         binutils-gold         g++         gcc         libgcc         linux-headers         make         python3         py-setuptools     && curl -fsSLO --compressed "https://nodejs.org/dist/v$NODE_VERSION/node-v$NODE_VERSION.tar.xz"     && curl -fsSLO --compressed "https://nodejs.org/dist/v$NODE_VERSION/SHASUMS256.txt.asc"     && gpg --batch --decrypt --output SHASUMS256.txt SHASUMS256.txt.asc     && gpgconf --kill all     && rm -rf "$GNUPGHOME"     && grep " node-v$NODE_VERSION.tar.xz\$" SHASUMS256.txt | sha256sum -c -     && tar -xf "node-v$NODE_VERSION.tar.xz"     && cd "node-v$NODE_VERSION"     && ./configure     && make -j$(getconf _NPROCESSORS_ONLN) V=     && make install     && apk del .build-deps-full     && cd ..     && rm -Rf "node-v$NODE_VERSION"     && rm "node-v$NODE_VERSION.tar.xz" SHASUMS256.txt.asc SHASUMS256.txt;   fi   && find /usr/local/include/node/openssl/archs -mindepth 1 -maxdepth 1 ! -name "$OPENSSL_ARCH" -exec rm -rf {} \;   && apk del .build-deps   && node --version   && npm --version   && rm -rf /tmp/* # buildkit|buildkit.dockerfile.v0
2026-12-16T02:46:27Z|0B|ENV NODE_VERSION=24.24.0|buildkit.dockerfile.v0
2026-12-16T01:13:48Z|0B|CMD ["/bin/sh"]|buildkit.dockerfile.v0
2026-12-16T01:13:48Z|9.12MB|ADD alpine-minirootfs-3.25.1-x86_64.tar.gz / # buildkit|buildkit.dockerfile.v0
=== node:24-slim
2026-12-19T02:45:21Z|0B|CMD ["node"]|buildkit.dockerfile.v0
2026-12-19T02:45:21Z|0B|ENTRYPOINT ["docker-entrypoint.sh"]|buildkit.dockerfile.v0
2026-12-19T02:45:21Z|20.5kB|COPY docker-entrypoint.sh /usr/local/bin/ # buildkit|buildkit.dockerfile.v0
2026-12-19T02:45:21Z|7.33MB|RUN /bin/sh -c set -ex   && savedAptMark="$(apt-mark showmanual)"   && apt-get update && apt-get install -y ca-certificates curl wget gnupg dirmngr --no-install-recommends   && rm -rf /var/lib/apt/lists/*   && export GNUPGHOME="$(mktemp -d)"   && for key in     6A010C5166006599AA17F08146C2130DFD2497F5   ; do     { gpg --batch --keyserver hkps://keys.openpgp.org --recv-keys "$key" && gpg --batch --fingerprint "$key"; } ||     { gpg --batch --keyserver keyserver.ubuntu.com --recv-keys "$key" && gpg --batch --fingerprint "$key"; } ;   done   && curl -fsSLO --compressed "https://yarnpkg.com/downloads/$YARN_VERSION/yarn-v$YARN_VERSION.tar.gz"   && curl -fsSLO --compressed "https://yarnpkg.com/downloads/$YARN_VERSION/yarn-v$YARN_VERSION.tar.gz.asc"   && gpg --batch --verify yarn-v$YARN_VERSION.tar.gz.asc yarn-v$YARN_VERSION.tar.gz   && gpgconf --kill all   && rm -rf "$GNUPGHOME"   && mkdir -p /opt   && tar -xzf yarn-v$YARN_VERSION.tar.gz -C /opt/   && ln -s /opt/yarn-v$YARN_VERSION/bin/yarn /usr/local/bin/yarn   && ln -s /opt/yarn-v$YARN_VERSION/bin/yarnpkg /usr/local/bin/yarnpkg   && rm yarn-v$YARN_VERSION.tar.gz.asc yarn-v$YARN_VERSION.tar.gz   && apt-mark auto '.*' > /dev/null   && { [ -z "$savedAptMark" ] || apt-mark manual $savedAptMark > /dev/null; }   && find /usr/local -type f -executable -exec ldd '{}' ';'     | awk '/=>/ { so = $(NF-1); if (index(so, "/usr/local/") == 1) { next }; gsub("^/(usr/)?", "", so); print so }'     | sort -u     | xargs -r dpkg-query --search     | cut -d: -f1     | sort -u     | xargs -r apt-mark manual   && apt-get purge -y --auto-remove -o APT::AutoRemove::RecommendsImportant=false   && yarn --version   && rm -rf /tmp/* # buildkit|buildkit.dockerfile.v0
2026-12-19T02:45:08Z|0B|ENV YARN_VERSION=1.22.22|buildkit.dockerfile.v0
2026-12-19T02:45:08Z|157MB|RUN /bin/sh -c ARCH= OPENSSL_ARCH= && dpkgArch="$(dpkg --print-architecture)"     && case "${dpkgArch##*-}" in       amd64) ARCH='x64' OPENSSL_ARCH='linux-x86_64';;       ppc64el) ARCH='ppc64le' OPENSSL_ARCH='linux-ppc64le';;       arm64) ARCH='arm64' OPENSSL_ARCH='linux-aarch64';;       *) echo "unsupported architecture"; exit 1 ;;     esac     && set -ex     && apt-get update && apt-get install -y ca-certificates curl wget gnupg dirmngr xz-utils libatomic1 --no-install-recommends     && rm -rf /var/lib/apt/lists/*     && export GNUPGHOME="$(mktemp -d)"     && for key in       5BE8A3F6C8A5C01D106C0AD820B1A390B168D356       DD792F5973C6DE52C432CBDAC77ABFA00DDBF2B7       CC68F5A3106FF448322E48ED27F5E38D5B0A215F       890C08DB8579162FEE0DF9DB8BEAB4DFCF555EF4       C82FA3AE1CBEDC6BE46B9360C43CEC45C17AB93C       108F52B48DB57BB0CC439B2997B01419BD92F80A       655F3B5C1FB3FA8D1A0CA6BDE4A7D232B936D2FD       A363A499291CBBC940DD62E41F10027AF002F8B0     ; do       { gpg --batch --keyserver hkps://keys.openpgp.org --recv-keys "$key" && gpg --batch --fingerprint "$key"; } ||       { gpg --batch --keyserver keyserver.ubuntu.com --recv-keys "$key" && gpg --batch --fingerprint "$key"; } ;     done     && curl -fsSLO --compressed "https://nodejs.org/dist/v$NODE_VERSION/node-v$NODE_VERSION-linux-$ARCH.tar.xz"     && curl -fsSLO --compressed "https://nodejs.org/dist/v$NODE_VERSION/SHASUMS256.txt.asc"     && gpg --batch --decrypt --output SHASUMS256.txt SHASUMS256.txt.asc     && gpgconf --kill all     && rm -rf "$GNUPGHOME"     && grep " node-v$NODE_VERSION-linux-$ARCH.tar.xz\$" SHASUMS256.txt | sha256sum -c -     && tar -xJf "node-v$NODE_VERSION-linux-$ARCH.tar.xz" -C /usr/local --strip-components=1 --no-same-owner     && rm "node-v$NODE_VERSION-linux-$ARCH.tar.xz" SHASUMS256.txt.asc SHASUMS256.txt     && find /usr/local/include/node/openssl/archs -mindepth 1 -maxdepth 1 ! -name "$OPENSSL_ARCH" -exec rm -rf {} \;     && apt-mark auto '.*' > /dev/null     && find /usr/local -type f -executable -exec ldd '{}' ';'       | awk '/=>/ { so = $(NF-1); if (index(so, "/usr/local/") == 1) { next }; gsub("^/(usr/)?", "", so); print so }'       | sort -u       | xargs -r dpkg-query --search       | cut -d: -f1       | sort -u       | xargs -r apt-mark manual     && apt-get purge -y --auto-remove -o APT::AutoRemove::RecommendsImportant=false     && ln -s /usr/local/bin/node /usr/local/bin/nodejs     && node --version     && npm --version     && rm -rf /tmp/* # buildkit|buildkit.dockerfile.v0
2026-12-19T02:45:08Z|0B|ENV NODE_VERSION=24.24.0|buildkit.dockerfile.v0
2026-12-19T02:44:48Z|69.6kB|RUN /bin/sh -c groupadd --gid 1000 node   && useradd --uid 1000 --gid node --shell /bin/bash --create-home node # buildkit|buildkit.dockerfile.v0
2026-12-18T00:00:00Z|85.3MB|# debian.sh --arch 'amd64' out/ 'bookworm' '@1797552000'|debuerreotype 0.18
=== python:3.14-slim
2026-12-19T03:02:12Z|0B|CMD ["python3"]|buildkit.dockerfile.v0
2026-12-19T03:02:12Z|16.4kB|RUN /bin/sh -c set -eux;  for src in idle3 pip3 pydoc3 python3 python3-config; do   dst="$(echo "$src" | tr -d 3)";   [ -s "/usr/local/bin/$src" ];   [ ! -e "/usr/local/bin/$dst" ];   ln -svT "$src" "/usr/local/bin/$dst";  done # buildkit|buildkit.dockerfile.v0
2026-12-19T03:02:12Z|43MB|RUN /bin/sh -c set -eux;   savedAptMark="$(apt-mark showmanual)";  apt-get update;  apt-get install -y --no-install-recommends   dpkg-dev   g++   gcc   gnupg   libbluetooth-dev   libbz2-dev   libc6-dev   libdb-dev   libffi-dev   libgdbm-dev   liblzma-dev   libncursesw5-dev   libreadline-dev   libsqlite3-dev   libssl-dev   libzstd-dev   make   tk-dev   uuid-dev   wget   xz-utils   zlib1g-dev  ;   wget -O python.tar.xz "https://www.python.org/ftp/python/${PYTHON_VERSION%%[a-z]*}/Python-$PYTHON_VERSION.tar.xz";  echo "$PYTHON_SHA256 *python.tar.xz" | sha256sum -c -;  mkdir -p /usr/src/python;  tar --extract --directory /usr/src/python --strip-components=1 --file python.tar.xz;  rm python.tar.xz;   cd /usr/src/python;  gnuArch="$(dpkg-architecture --query DEB_BUILD_GNU_TYPE)";  ./configure   --build="$gnuArch"   --enable-loadable-sqlite-extensions   --enable-optimizations   --enable-option-checking=fatal   --enable-shared   $(test "${gnuArch%%-*}" != 'riscv64' && echo '--with-lto')   --with-ensurepip  ;  nproc="$(nproc)";  EXTRA_CFLAGS="$(dpkg-buildflags --get CFLAGS)";  LDFLAGS="$(dpkg-buildflags --get LDFLAGS)";  LDFLAGS="${LDFLAGS:-} -Wl,--strip-all";  arch="$(dpkg --print-architecture)"; arch="${arch##*-}";  case "$arch" in   amd64|arm64)    EXTRA_CFLAGS="${EXTRA_CFLAGS:-} -fno-omit-frame-pointer -mno-omit-leaf-frame-pointer";    ;;   i386)    ;;   *)    EXTRA_CFLAGS="${EXTRA_CFLAGS:-} -fno-omit-frame-pointer";    ;;  esac;  make -j "$nproc"   "EXTRA_CFLAGS=${EXTRA_CFLAGS:-}"   "LDFLAGS=${LDFLAGS:-}"  ;  rm python;  make -j "$nproc"   "EXTRA_CFLAGS=${EXTRA_CFLAGS:-}"   "LDFLAGS=${LDFLAGS:-} -Wl,-rpath='\$\$ORIGIN/../lib'"   python  ;  make install;   cd /;  rm -rf /usr/src/python;   find /usr/local -depth   \(    \( -type d -a \( -name test -o -name tests -o -name idle_test \) \)    -o \( -type f -a \( -name '*.pyc' -o -name '*.pyo' -o -name 'libpython*.a' \) \)   \) -exec rm -rf '{}' +  ;   ldconfig;   apt-mark auto '.*' > /dev/null;  apt-mark manual $savedAptMark;  find /usr/local -type f -executable -not \( -name '*tkinter*' \) -exec ldd '{}' ';'   | awk '/=>/ { so = $(NF-1); if (index(so, "/usr/local/") == 1) { next }; gsub("^/(usr/)?", "", so); printf "*%s\n", so }'   | sort -u   | xargs -rt dpkg-query --search   | awk 'sub(":$", "", $1) { print $1 }'   | sort -u   | xargs -r apt-mark manual  ;  apt-get purge -y --auto-remove -o APT::AutoRemove::RecommendsImportant=false;  apt-get dist-clean;   export PYTHONDONTWRITEBYTECODE=1;  python3 --version;  pip3 --version # buildkit|buildkit.dockerfile.v0
2026-12-19T02:55:29Z|0B|ENV PYTHON_SHA256=700b6544c39dab58dcde2d9358e77a3408995aa1bf9fa6eb51105432fe4e6335|buildkit.dockerfile.v0
2026-12-19T02:55:29Z|0B|ENV PYTHON_VERSION=3.14.11|buildkit.dockerfile.v0
2026-12-19T02:55:29Z|4.79MB|RUN /bin/sh -c set -eux;  apt-get update;  apt-get install -y --no-install-recommends   ca-certificates   netbase   tzdata  ;  apt-get dist-clean # buildkit|buildkit.dockerfile.v0
2026-12-19T02:55:29Z|0B|ENV LANG=C.UTF-8|buildkit.dockerfile.v0
2026-12-19T02:55:29Z|0B|ENV PATH=/usr/local/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin|buildkit.dockerfile.v0
2026-12-18T00:00:00Z|88MB|# debian.sh --arch 'amd64' out/ 'trixie' '@1797552000'|debuerreotype 0.18
=== golang:1.27-alpine
2026-12-16T02:34:54Z|4.1kB|WORKDIR /go|buildkit.dockerfile.v0
2026-12-16T02:34:54Z|16.4kB|RUN /bin/sh -c mkdir -p "$GOPATH/src" "$GOPATH/bin" && chmod -R 1777 "$GOPATH" # buildkit|buildkit.dockerfile.v0
2026-12-16T02:34:51Z|296MB|COPY /target/ / # buildkit|buildkit.dockerfile.v0
2026-12-16T02:34:51Z|0B|ENV PATH=/go/bin:/usr/local/go/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin|buildkit.dockerfile.v0
2026-12-16T02:34:51Z|0B|ENV GOPATH=/go|buildkit.dockerfile.v0
2026-12-16T02:34:51Z|0B|ENV GOTOOLCHAIN=local|buildkit.dockerfile.v0
2026-12-16T02:34:51Z|0B|ENV GOLANG_VERSION=1.27.5|buildkit.dockerfile.v0
2026-12-16T02:34:44Z|1.22MB|RUN /bin/sh -c apk add --no-cache ca-certificates # buildkit|buildkit.dockerfile.v0
2026-12-16T01:13:48Z|0B|CMD ["/bin/sh"]|buildkit.dockerfile.v0
2026-12-16T01:13:48Z|9.12MB|ADD alpine-minirootfs-3.25.1-x86_64.tar.gz / # buildkit|buildkit.dockerfile.v0
[exit 0]
```

## `for i in node:24-alpine node:24-slim python:3.14-slim golang:1.27-alpine; do echo "=== $i"; docker history -H=false --format '{{.Size}}' "$i"; done`

```text
=== node:24-alpine
0
0
20480
5484544
0
166637568
0
0
9121792
=== node:24-slim
0
0
20480
7327744
0
156753920
0
69632
85303296
=== python:3.14-slim
0
16384
42950656
0
0
4788224
0
0
87961600
=== golang:1.27-alpine
4096
16384
296247296
0
0
0
0
1220608
0
9121792
[exit 0]
```

## `docker images --tree node:24-alpine`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE                   ID             DISK USAGE   CONTENT SIZE   EXTRA
node:24-alpine          deb5d6677935        244MB         63.2MB
├─ linux/amd64          315dfd2667ee        244MB         62.8MB
├─ linux/arm64/v8       d113b57989a9           0B             0B
└─ linux/s390x          074f05600235           0B             0B
[exit 0]
```

## `docker images --tree node:24-slim`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE                   ID             DISK USAGE   CONTENT SIZE   EXTRA
node:24-slim            57701ab7c5e9        333MB         83.9MB
├─ linux/amd64          1e2a191da7ef        331MB         81.3MB
├─ linux/arm64/v8       d7c0d0e26a08           0B             0B
└─ linux/ppc64le        ae049bd179e5           0B             0B
[exit 0]
```

## `docker images --tree python:3.14-slim`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE                   ID             DISK USAGE   CONTENT SIZE   EXTRA
python:3.14-slim        6d1ef73b35eb        182MB           46MB
├─ linux/amd64          8548aabd3961        180MB         43.8MB
├─ linux/arm/v5         2d2026f64de4           0B             0B
├─ linux/arm/v7         1f51f6605c12           0B             0B
├─ linux/arm64/v8       078a9749779e           0B             0B
├─ linux/386            7fcbf556c6f7           0B             0B
├─ linux/ppc64le        a4f65bb19ed2           0B             0B
├─ linux/riscv64        5ecfc291e2e8           0B             0B
└─ linux/s390x          c879a20b7a7a           0B             0B
[exit 0]
```

## `docker images --tree golang:1.27-alpine`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE                   ID             DISK USAGE   CONTENT SIZE   EXTRA
golang:1.27-alpine      8a75a689dd0c        382MB         75.7MB
├─ linux/amd64          bb0124fdd772        382MB         75.4MB
├─ linux/arm/v6         fadd10a1b1f7           0B             0B
├─ linux/arm/v7         386bf8cc4bd2           0B             0B
├─ linux/arm64/v8       03a6877afd64           0B             0B
├─ linux/386            0ceecdbdaae4           0B             0B
├─ linux/ppc64le        bb2b4ede60d6           0B             0B
├─ linux/riscv64        96e567ee7c54           0B             0B
└─ linux/s390x          4ce2bbab27f9           0B             0B
[exit 0]
```

## `docker run --rm -v /work/inputs:/in:ro --entrypoint sh node:24-alpine /in/list-files.sh`

```text
entry|/|drwxr-xr-x|root|root|4096|1798851920|1|
entry|/bin|drwxr-xr-x|root|root|4096|1797389192|1|
entry|/dev|drwxr-xr-x|root|root|340|1798851920|5|
entry|/etc|drwxr-xr-x|root|root|4096|1798851919|1|
entry|/home|drwxr-xr-x|root|root|4096|1797389175|1|
entry|/in|drwxr-xr-x|root|root|4096|1798851897|2|
entry|/lib|drwxr-xr-x|root|root|4096|1797335055|1|
entry|/media|drwxr-xr-x|root|root|4096|1797335055|5|
entry|/mnt|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/opt|drwxr-xr-x|root|root|4096|1797389192|1|
entry|/proc|dr-xr-xr-x|root|root|0|1798851920|194|
entry|/root|drwx------|root|root|4096|1797335055|2|
entry|/run|drwxr-xr-x|root|root|4096|1797335055|3|
entry|/sbin|drwxr-xr-x|root|root|4096|1797335056|2|
entry|/srv|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/sys|dr-xr-xr-x|root|root|0|1798851920|12|
entry|/tmp|drwxrwxrwt|root|root|4096|1797335055|2|
entry|/usr|drwxr-xr-x|root|root|4096|1797389192|1|
entry|/var|drwxr-xr-x|root|root|4096|1797335055|1|
entry|/etc|drwxr-xr-x|root|root|4096|1798851919|1|
entry|/etc/alpine-release|-rw-r--r--|root|root|7|1797334965|1|
entry|/etc/apk|drwxr-xr-x|root|root|4096|1797389192|1|
entry|/etc/busybox-paths.d|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/crontabs|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/fstab|-rw-r--r--|root|root|89|1795976648|1|
entry|/etc/group|-rw-r--r--|root|root|540|1797389175|1|
entry|/etc/group-|-rw-r--r--|root|root|536|1797389175|1|
entry|/etc/inittab|-rw-r--r--|root|root|570|1795976648|1|
entry|/etc/issue|-rw-r--r--|root|root|51|1797334965|1|
entry|/etc/logrotate.d|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/modprobe.d|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/modules|-rw-r--r--|root|root|15|1795976648|1|
entry|/etc/modules-load.d|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/motd|-rw-r--r--|root|root|284|1795976648|1|
entry|/etc/mtab|lrwxrwxrwx|root|root|12|1798851919|1|/proc/mounts
entry|/etc/network|drwxr-xr-x|root|root|4096|1797335055|8|
entry|/etc/nsswitch.conf|-rw-r--r--|root|root|205|1795976648|1|
entry|/etc/opt|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/os-release|lrwxrwxrwx|root|root|21|1797335055|1|../usr/lib/os-release
entry|/etc/passwd|-rw-r--r--|root|root|739|1797389175|1|
entry|/etc/passwd-|-rw-r--r--|root|root|702|1795976648|1|
entry|/etc/periodic|drwxr-xr-x|root|root|4096|1797335055|7|
entry|/etc/profile|-rw-r--r--|root|root|547|1795976648|1|
entry|/etc/profile.d|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/protocols|-rw-r--r--|root|root|3144|1795976648|1|
entry|/etc/secfixes.d|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/securetty|-rw-r--r--|root|root|156|1796118733|1|
entry|/etc/services|-rw-r--r--|root|root|12813|1795976648|1|
entry|/etc/shadow|-rw-r-----|root|shadow|286|1797389175|1|
entry|/etc/shadow-|-rw-r-----|root|shadow|260|1797335056|1|
entry|/etc/shells|-rw-r--r--|root|root|38|1795976648|1|
entry|/etc/ssl|drwxr-xr-x|root|root|4096|1797335055|4|
entry|/etc/ssl1.1|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/sysctl.conf|-rw-r--r--|root|root|53|1795976648|1|
entry|/etc/sysctl.d|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/udhcpc|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/tmp|drwxrwxrwt|root|root|4096|1797335055|2|
entry|/root|drwx------|root|root|4096|1797335055|2|
entry|/home|drwxr-xr-x|root|root|4096|1797389175|1|
entry|/home/node|drwxr-sr-x|node|node|4096|1797389175|2|
entry|/var|drwxr-xr-x|root|root|4096|1797335055|1|
entry|/var/cache|drwxr-xr-x|root|root|4096|1797335055|1|
entry|/var/empty|dr-xr-xr-x|root|root|4096|1797335055|2|
entry|/var/lib|drwxr-xr-x|root|root|4096|1797335055|3|
entry|/var/local|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/var/lock|lrwxrwxrwx|root|root|11|1797335055|1|../run/lock
entry|/var/log|drwxr-xr-x|root|root|4096|1797389175|1|
entry|/var/mail|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/var/opt|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/var/run|lrwxrwxrwx|root|root|6|1797335055|1|../run
entry|/var/spool|drwxr-xr-x|root|root|4096|1797335055|3|
entry|/var/tmp|drwxrwxrwt|root|root|4096|1797335055|2|
entry|/usr|drwxr-xr-x|root|root|4096|1797389192|1|
entry|/usr/bin|drwxr-xr-x|root|root|4096|1797389192|1|
entry|/usr/lib|drwxr-xr-x|root|root|4096|1797389187|1|
entry|/usr/local|drwxr-xr-x|root|root|4096|1797389186|1|
entry|/usr/sbin|drwxr-xr-x|root|root|4096|1797335056|2|
entry|/usr/share|drwxr-xr-x|root|root|4096|1797335055|5|
entry|/usr/local/bin|drwxr-xr-x|root|root|4096|1797389193|1|
entry|/usr/local/bin/corepack|lrwxrwxrwx|root|root|45|1797389186|1|../lib/node_modules/corepack/dist/corepack.js
entry|/usr/local/bin/docker-entrypoint.sh|-rwxr-xr-x|root|root|388|1797389175|1|
entry|/usr/local/bin/node|-rwxr-xr-x|root|root|132542344|1796665858|1|
entry|/usr/local/bin/nodejs|lrwxrwxrwx|root|root|19|1797389186|1|/usr/local/bin/node
entry|/usr/local/bin/npm|lrwxrwxrwx|root|root|38|1797389186|1|../lib/node_modules/npm/bin/npm-cli.js
entry|/usr/local/bin/npx|lrwxrwxrwx|root|root|38|1797389186|1|../lib/node_modules/npm/bin/npx-cli.js
entry|/usr/local/bin/yarn|lrwxrwxrwx|root|root|27|1797389192|1|/opt/yarn-v1.22.22/bin/yarn
entry|/usr/local/bin/yarnpkg|lrwxrwxrwx|root|root|30|1797389192|1|/opt/yarn-v1.22.22/bin/yarnpkg
entry|/run|drwxr-xr-x|root|root|4096|1797335055|3|
entry|/run/lock|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/run/lock|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/var/cache|drwxr-xr-x|root|root|4096|1797335055|1|
entry|/var/cache/apk|drwxr-xr-x|root|root|4096|1797389187|1|
entry|/var/cache/misc|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/var/run|lrwxrwxrwx|root|root|6|1797335055|1|../run
entry|/etc/profile.d|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/profile.d/20locale.sh|-rw-r--r--|root|root|97|1795976648|1|
entry|/etc/profile.d/README|-rw-r--r--|root|root|249|1795976648|1|
entry|/etc/profile.d/color_prompt.sh.disabled|-rw-r--r--|root|root|447|1795976648|1|
entry|/home/node|drwxr-sr-x|node|node|4096|1797389175|2|
entry|/usr/local|drwxr-xr-x|root|root|4096|1797389186|1|
entry|/usr/local/CHANGELOG.md|-rw-r--r--|root|root|896578|1796665871|1|
entry|/usr/local/LICENSE|-rw-r--r--|root|root|157609|1796665871|1|
entry|/usr/local/README.md|-rw-r--r--|root|root|41882|1796665871|1|
entry|/usr/local/bin|drwxr-xr-x|root|root|4096|1797389193|1|
entry|/usr/local/include|drwxr-xr-x|root|root|4096|1797389186|3|
entry|/usr/local/lib|drwxr-xr-x|root|root|4096|1797389186|1|
entry|/usr/local/share|drwxr-xr-x|root|root|4096|1797389186|1|
entry|/opt|drwxr-xr-x|root|root|4096|1797389192|1|
entry|/opt/yarn-v1.22.22|drwxr-xr-x|root|root|4096|1797389192|4|
entry|/srv|drwxr-xr-x|root|root|4096|1797335055|2|
content|/etc/os-release|TkFNRT0iQWxwaW5lIExpbnV4IgpJRD1hbHBpbmUKVkVSU0lPTl9JRD0zLjI1LjEKUFJFVFRZX05BTUU9IkFscGluZSBMaW51eCB2My4yNSIKSE9NRV9VUkw9Imh0dHBzOi8vYWxwaW5lbGludXgub3JnLyIKQlVHX1JFUE9SVF9VUkw9Imh0dHBzOi8vZ2l0bGFiLmFscGluZWxpbnV4Lm9yZy9hbHBpbmUvYXBvcnRzLy0vaXNzdWVzIgo=
content|/usr/lib/os-release|TkFNRT0iQWxwaW5lIExpbnV4IgpJRD1hbHBpbmUKVkVSU0lPTl9JRD0zLjI1LjEKUFJFVFRZX05BTUU9IkFscGluZSBMaW51eCB2My4yNSIKSE9NRV9VUkw9Imh0dHBzOi8vYWxwaW5lbGludXgub3JnLyIKQlVHX1JFUE9SVF9VUkw9Imh0dHBzOi8vZ2l0bGFiLmFscGluZWxpbnV4Lm9yZy9hbHBpbmUvYXBvcnRzLy0vaXNzdWVzIgo=
content|/etc/alpine-release|My4yNS4xCg==
content|/etc/issue|V2VsY29tZSB0byBBbHBpbmUgTGludXggMy4yNQpLZXJuZWwgXHIgb24gXG0gKFxsKQoK
content|/etc/motd|V2VsY29tZSB0byBBbHBpbmUhCgpUaGUgQWxwaW5lIFdpa2kgY29udGFpbnMgYSBsYXJnZSBhbW91bnQgb2YgaG93LXRvIGd1aWRlcyBhbmQgZ2VuZXJhbAppbmZvcm1hdGlvbiBhYm91dCBhZG1pbmlzdHJhdGluZyBBbHBpbmUgc3lzdGVtcy4KU2VlIDxodHRwczovL3dpa2kuYWxwaW5lbGludXgub3JnLz4uCgpZb3UgY2FuIHNldHVwIHRoZSBzeXN0ZW0gd2l0aCB0aGUgY29tbWFuZDogc2V0dXAtYWxwaW5lCgpZb3UgbWF5IGNoYW5nZSB0aGlzIG1lc3NhZ2UgYnkgZWRpdGluZyAvZXRjL21vdGQuCgo=
content|/etc/passwd|cm9vdDp4OjA6MDpyb290Oi9yb290Oi9iaW4vc2gKYmluOng6MToxOmJpbjovYmluOi9zYmluL25vbG9naW4KZGFlbW9uOng6MjoyOmRhZW1vbjovc2Jpbjovc2Jpbi9ub2xvZ2luCmxwOng6NDo3OmxwOi92YXIvc3Bvb2wvbHBkOi9zYmluL25vbG9naW4Kc3luYzp4OjU6MDpzeW5jOi9zYmluOi9iaW4vc3luYwpzaHV0ZG93bjp4OjY6MDpzaHV0ZG93bjovc2Jpbjovc2Jpbi9zaHV0ZG93bgpoYWx0Ong6NzowOmhhbHQ6L3NiaW46L3NiaW4vaGFsdAptYWlsOng6ODoxMjptYWlsOi92YXIvbWFpbDovc2Jpbi9ub2xvZ2luCm5ld3M6eDo5OjEzOm5ld3M6L3Vzci9saWIvbmV3czovc2Jpbi9ub2xvZ2luCnV1Y3A6eDoxMDoxNDp1dWNwOi92YXIvc3Bvb2wvdXVjcHB1YmxpYzovc2Jpbi9ub2xvZ2luCmNyb246eDoxNjoxNjpjcm9uOi92YXIvc3Bvb2wvY3Jvbjovc2Jpbi9ub2xvZ2luCmZ0cDp4OjIxOjIxOjovdmFyL2xpYi9mdHA6L3NiaW4vbm9sb2dpbgpzc2hkOng6MjI6MjI6c3NoZDovZGV2L251bGw6L3NiaW4vbm9sb2dpbgpnYW1lczp4OjM1OjM1OmdhbWVzOi91c3IvZ2FtZXM6L3NiaW4vbm9sb2dpbgpudHA6eDoxMjM6MTIzOk5UUDovdmFyL2VtcHR5Oi9zYmluL25vbG9naW4KZ3Vlc3Q6eDo0MDU6MTAwOmd1ZXN0Oi9kZXYvbnVsbDovc2Jpbi9ub2xvZ2luCm5vYm9keTp4OjY1NTM0OjY1NTM0Om5vYm9keTovOi9zYmluL25vbG9naW4Kbm9kZTp4OjEwMDA6MTAwMDo6L2hvbWUvbm9kZTovYmluL3NoCg==
content|/etc/group|cm9vdDp4OjA6cm9vdApiaW46eDoxOnJvb3QsYmluLGRhZW1vbgpkYWVtb246eDoyOnJvb3QsYmluLGRhZW1vbgpzeXM6eDozOnJvb3QsYmluCmFkbTp4OjQ6cm9vdCxkYWVtb24KdHR5Ong6NToKZGlzazp4OjY6cm9vdApscDp4Ojc6bHAKa21lbTp4Ojk6CndoZWVsOng6MTA6cm9vdApmbG9wcHk6eDoxMTpyb290Cm1haWw6eDoxMjptYWlsCm5ld3M6eDoxMzpuZXdzCnV1Y3A6eDoxNDp1dWNwCmNyb246eDoxNjpjcm9uCmF1ZGlvOng6MTg6CmNkcm9tOng6MTk6CmRpYWxvdXQ6eDoyMDpyb290CmZ0cDp4OjIxOgpzc2hkOng6MjI6CmlucHV0Ong6MjM6CnRhcGU6eDoyNjpyb290CnZpZGVvOng6Mjc6cm9vdApuZXRkZXY6eDoyODoKcmVuZGVyOng6Mjk6Cmt2bTp4OjM0Omt2bQpnYW1lczp4OjM1OgpzaGFkb3c6eDo0MjoKd3d3LWRhdGE6eDo4MjoKdXNlcnM6eDoxMDA6Z2FtZXMKbnRwOng6MTIzOgphYnVpbGQ6eDozMDA6CnV0bXA6eDo0MDY6CnBpbmc6eDo5OTk6Cm5vZ3JvdXA6eDo2NTUzMzoKbm9ib2R5Ong6NjU1MzQ6Cm5vZGU6eDoxMDAwOm5vZGUK
content|/usr/local/bin/docker-entrypoint.sh|IyEvYmluL3NoCnNldCAtZQoKIyBSdW4gY29tbWFuZCB3aXRoIG5vZGUgaWYgdGhlIGZpcnN0IGFyZ3VtZW50IGNvbnRhaW5zIGEgIi0iIG9yIGlzIG5vdCBhIHN5c3RlbSBjb21tYW5kLiBUaGUgbGFzdAojIHBhcnQgaW5zaWRlIHRoZSAie30iIGlzIGEgd29ya2Fyb3VuZCBmb3IgdGhlIGZvbGxvd2luZyBidWcgaW4gYXNoL2Rhc2g6CiMgaHR0cHM6Ly9idWdzLmRlYmlhbi5vcmcvY2dpLWJpbi9idWdyZXBvcnQuY2dpP2J1Zz04NzQyNjQKaWYgWyAiJHsxIy19IiAhPSAiJHsxfSIgXSB8fCBbIC16ICIkKGNvbW1hbmQgLXYgIiR7MX0iKSIgXSB8fCB7IFsgLWYgIiR7MX0iIF0gJiYgISBbIC14ICIkezF9IiBdOyB9OyB0aGVuCiAgc2V0IC0tIG5vZGUgIiRAIgpmaQoKZXhlYyAiJEAiCg==
[exit 0]
```

## `docker run --rm -v /work/inputs:/in:ro --entrypoint sh node:24-slim /in/list-files.sh`

```text
entry|/|drwxr-xr-x|root|root|4096|1798851924|1|
entry|/bin|lrwxrwxrwx|root|root|7|1797552000|1|usr/bin
entry|/boot|drwxr-xr-x|root|root|4096|1783019100|2|
entry|/dev|drwxr-xr-x|root|root|340|1798851924|5|
entry|/etc|drwxr-xr-x|root|root|4096|1798851923|1|
entry|/home|drwxr-xr-x|root|root|4096|1797648288|1|
entry|/in|drwxr-xr-x|root|root|4096|1798851897|2|
entry|/lib|lrwxrwxrwx|root|root|7|1797552000|1|usr/lib
entry|/lib64|lrwxrwxrwx|root|root|9|1797552000|1|usr/lib64
entry|/media|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/mnt|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/opt|drwxr-xr-x|root|root|4096|1797648317|1|
entry|/proc|dr-xr-xr-x|root|root|0|1798851924|194|
entry|/root|drwx------|root|root|4096|1797552000|2|
entry|/run|drwxr-xr-x|root|root|4096|1797552000|3|
entry|/sbin|lrwxrwxrwx|root|root|8|1797552000|1|usr/sbin
entry|/srv|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/sys|dr-xr-xr-x|root|root|0|1798851924|12|
entry|/tmp|drwxrwxrwt|root|root|4096|1797552000|2|
entry|/usr|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/var|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/etc|drwxr-xr-x|root|root|4096|1798851923|1|
entry|/etc/adduser.conf|-rw-r--r--|root|root|3040|1685030075|1|
entry|/etc/alternatives|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/apt|drwxr-xr-x|root|root|4096|1797552000|8|
entry|/etc/bash.bashrc|-rw-r--r--|root|root|1994|1778185982|1|
entry|/etc/bindresvport.blacklist|-rw-r--r--|root|root|367|1777320873|1|
entry|/etc/cron.d|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/cron.daily|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/debconf.conf|-rw-r--r--|root|root|2969|1673214651|1|
entry|/etc/debian_version|-rw-r--r--|root|root|6|1783019002|1|
entry|/etc/default|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/deluser.conf|-rw-r--r--|root|root|1706|1685030075|1|
entry|/etc/dpkg|drwxr-xr-x|root|root|4096|1797552000|4|
entry|/etc/e2scrub.conf|-rw-r--r--|root|root|685|1749229968|1|
entry|/etc/environment|-rw-r--r--|root|root|0|1797552000|1|
entry|/etc/fstab|-rw-r--r--|root|root|37|1797552000|1|
entry|/etc/gai.conf|-rw-r--r--|root|root|2584|1659132189|1|
entry|/etc/group|-rw-r--r--|root|root|447|1797648288|1|
entry|/etc/group-|-rw-r--r--|root|root|434|1797552000|1|
entry|/etc/gshadow|-rw-r-----|root|shadow|373|1797648288|1|
entry|/etc/gshadow-|-rw-r-----|root|shadow|364|1797552000|1|
entry|/etc/host.conf|-rw-r--r--|root|root|9|1154970849|1|
entry|/etc/init.d|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/issue|-rw-r--r--|root|root|27|1783019100|1|
entry|/etc/issue.net|-rw-r--r--|root|root|20|1783019100|1|
entry|/etc/kernel|drwxr-xr-x|root|root|4096|1685023897|3|
entry|/etc/ld.so.cache|-rw-r--r--|root|root|4523|1797648320|1|
entry|/etc/ld.so.conf|-rw-r--r--|root|root|34|1777320873|1|
entry|/etc/ld.so.conf.d|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/libaudit.conf|-rw-r--r--|root|root|191|1675935364|1|
entry|/etc/localtime|lrwxrwxrwx|root|root|27|1797552000|1|/usr/share/zoneinfo/Etc/UTC
entry|/etc/login.defs|-rw-r--r--|root|root|12569|1765720801|1|
entry|/etc/logrotate.d|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/mke2fs.conf|-rw-r--r--|root|root|782|1749229968|1|
entry|/etc/motd|-rw-r--r--|root|root|286|1783019100|1|
entry|/etc/mtab|lrwxrwxrwx|root|root|12|1798851923|1|/proc/mounts
entry|/etc/nsswitch.conf|-rw-r--r--|root|root|494|1777320873|1|
entry|/etc/opt|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/os-release|lrwxrwxrwx|root|root|21|1783019100|1|../usr/lib/os-release
entry|/etc/pam.conf|-rw-r--r--|root|root|552|1754841242|1|
entry|/etc/pam.d|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/passwd|-rw-r--r--|root|root|878|1797648288|1|
entry|/etc/passwd-|-rw-r--r--|root|root|839|1797552000|1|
entry|/etc/profile|-rw-r--r--|root|root|769|1618084800|1|
entry|/etc/profile.d|drwxr-xr-x|root|root|4096|1783019100|2|
entry|/etc/rc0.d|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/rc1.d|drwxr-xr-x|root|root|4096|1755716301|2|
entry|/etc/rc2.d|drwxr-xr-x|root|root|4096|1755716301|2|
entry|/etc/rc3.d|drwxr-xr-x|root|root|4096|1755716301|2|
entry|/etc/rc4.d|drwxr-xr-x|root|root|4096|1755716301|2|
entry|/etc/rc5.d|drwxr-xr-x|root|root|4096|1755716301|2|
entry|/etc/rc6.d|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/rcS.d|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/rmt|lrwxrwxrwx|root|root|13|1705742827|1|/usr/sbin/rmt
entry|/etc/security|drwxr-xr-x|root|root|4096|1797552000|4|
entry|/etc/selinux|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/shadow|-rw-r-----|root|shadow|500|1797648288|1|
entry|/etc/shadow-|-rw-r-----|root|shadow|474|1797552000|1|
entry|/etc/shells|-rw-r--r--|root|root|128|1797552000|1|
entry|/etc/skel|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/subgid|-rw-r--r--|root|root|18|1797648288|1|
entry|/etc/subgid-|-rw-r--r--|root|root|0|1797552000|1|
entry|/etc/subuid|-rw-r--r--|root|root|18|1797648288|1|
entry|/etc/subuid-|-rw-r--r--|root|root|0|1797552000|1|
entry|/etc/systemd|drwxr-xr-x|root|root|4096|1755716301|4|
entry|/etc/terminfo|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/timezone|-rw-r--r--|root|root|8|1797552000|1|
entry|/etc/update-motd.d|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/xattr.conf|-rw-r--r--|root|root|681|1673994878|1|
entry|/etc/.pwd.lock|-rw-------|root|root|0|1797552000|1|
entry|/etc/skel|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/skel/.bash_logout|-rw-r--r--|root|root|220|1778185982|1|
entry|/etc/skel/.bashrc|-rw-r--r--|root|root|3526|1778185982|1|
entry|/etc/skel/.profile|-rw-r--r--|root|root|807|1778185982|1|
entry|/tmp|drwxrwxrwt|root|root|4096|1797552000|2|
entry|/root|drwx------|root|root|4096|1797552000|2|
entry|/root/.bashrc|-rw-r--r--|root|root|571|1618084800|1|
entry|/root/.profile|-rw-r--r--|root|root|161|1562666750|1|
entry|/home|drwxr-xr-x|root|root|4096|1797648288|1|
entry|/home/node|drwxr-xr-x|node|node|4096|1797648288|2|
entry|/var|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/var/backups|drwxr-xr-x|root|root|4096|1783019100|2|
entry|/var/cache|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/var/lib|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/var/local|drwxrwsr-x|root|staff|4096|1783019100|2|
entry|/var/lock|lrwxrwxrwx|root|root|9|1797552000|1|/run/lock
entry|/var/log|drwxr-xr-x|root|root|4096|1797648293|1|
entry|/var/mail|drwxrwsr-x|root|mail|4096|1797552000|2|
entry|/var/opt|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/var/run|lrwxrwxrwx|root|root|4|1797552000|1|/run
entry|/var/spool|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/var/tmp|drwxrwxrwt|root|root|4096|1783019100|2|
entry|/usr|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/usr/bin|drwxr-xr-x|root|root|12288|1797552000|2|
entry|/usr/games|drwxr-xr-x|root|root|4096|1783019100|2|
entry|/usr/include|drwxr-xr-x|root|root|4096|1783019100|2|
entry|/usr/lib|drwxr-xr-x|root|root|4096|1797552000|13|
entry|/usr/lib64|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/usr/libexec|drwxr-xr-x|root|root|4096|1797552000|4|
entry|/usr/local|drwxr-xr-x|root|root|4096|1797648304|1|
entry|/usr/sbin|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/usr/share|drwxr-xr-x|root|root|4096|1797552000|33|
entry|/usr/src|drwxr-xr-x|root|root|4096|1783019100|2|
entry|/usr/local/bin|drwxr-xr-x|root|root|4096|1797648321|1|
entry|/usr/local/bin/corepack|lrwxrwxrwx|root|root|45|1796775875|1|../lib/node_modules/corepack/dist/corepack.js
entry|/usr/local/bin/docker-entrypoint.sh|-rwxr-xr-x|root|root|388|1797648287|1|
entry|/usr/local/bin/node|-rwxr-xr-x|root|root|126954960|1796775873|1|
entry|/usr/local/bin/nodejs|lrwxrwxrwx|root|root|19|1797648307|1|/usr/local/bin/node
entry|/usr/local/bin/npm|lrwxrwxrwx|root|root|38|1796775875|1|../lib/node_modules/npm/bin/npm-cli.js
entry|/usr/local/bin/npx|lrwxrwxrwx|root|root|38|1796775875|1|../lib/node_modules/npm/bin/npx-cli.js
entry|/usr/local/bin/yarn|lrwxrwxrwx|root|root|27|1797648317|1|/opt/yarn-v1.22.22/bin/yarn
entry|/usr/local/bin/yarnpkg|lrwxrwxrwx|root|root|30|1797648317|1|/opt/yarn-v1.22.22/bin/yarnpkg
entry|/run|drwxr-xr-x|root|root|4096|1797552000|3|
entry|/run/lock|drwxrwxrwt|root|root|4096|1797552000|2|
entry|/run/lock|drwxrwxrwt|root|root|4096|1797552000|2|
entry|/var/cache|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/var/cache/adduser|drwxr-xr-x|root|root|4096|1685030075|2|
entry|/var/cache/apt|drwxr-xr-x|root|root|4096|1797648289|1|
entry|/var/cache/debconf|drwxr-xr-x|root|root|4096|1797648320|1|
entry|/var/cache/ldconfig|drwx------|root|root|4096|1797648320|1|
entry|/var/run|lrwxrwxrwx|root|root|4|1797552000|1|/run
entry|/etc/profile.d|drwxr-xr-x|root|root|4096|1783019100|2|
entry|/home/node|drwxr-xr-x|node|node|4096|1797648288|2|
entry|/home/node/.bash_logout|-rw-r--r--|node|node|220|1778185982|1|
entry|/home/node/.bashrc|-rw-r--r--|node|node|3526|1778185982|1|
entry|/home/node/.profile|-rw-r--r--|node|node|807|1778185982|1|
entry|/usr/local|drwxr-xr-x|root|root|4096|1797648304|1|
entry|/usr/local/CHANGELOG.md|-rw-r--r--|root|root|896578|1796775878|1|
entry|/usr/local/LICENSE|-rw-r--r--|root|root|157609|1796775878|1|
entry|/usr/local/README.md|-rw-r--r--|root|root|41882|1796775878|1|
entry|/usr/local/bin|drwxr-xr-x|root|root|4096|1797648321|1|
entry|/usr/local/etc|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/usr/local/games|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/usr/local/include|drwxr-xr-x|root|root|4096|1796775875|1|
entry|/usr/local/lib|drwxr-xr-x|root|root|4096|1796775873|1|
entry|/usr/local/man|lrwxrwxrwx|root|root|9|1797552000|1|share/man
entry|/usr/local/sbin|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/usr/local/share|drwxr-xr-x|root|root|4096|1797648304|1|
entry|/usr/local/src|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/opt|drwxr-xr-x|root|root|4096|1797648317|1|
entry|/opt/yarn-v1.22.22|drwxr-xr-x|root|root|4096|1797648317|4|
entry|/srv|drwxr-xr-x|root|root|4096|1797552000|2|
content|/etc/skel/.bashrc|IyB+Ly5iYXNocmM6IGV4ZWN1dGVkIGJ5IGJhc2goMSkgZm9yIG5vbi1sb2dpbiBzaGVsbHMuCiMgc2VlIC91c3Ivc2hhcmUvZG9jL2Jhc2gvZXhhbXBsZXMvc3RhcnR1cC1maWxlcyAoaW4gdGhlIHBhY2thZ2UgYmFzaC1kb2MpCiMgZm9yIGV4YW1wbGVzCgojIElmIG5vdCBydW5uaW5nIGludGVyYWN0aXZlbHksIGRvbid0IGRvIGFueXRoaW5nCmNhc2UgJC0gaW4KICAgICppKikgOzsKICAgICAgKikgcmV0dXJuOzsKZXNhYwoKIyBkb24ndCBwdXQgZHVwbGljYXRlIGxpbmVzIG9yIGxpbmVzIHN0YXJ0aW5nIHdpdGggc3BhY2UgaW4gdGhlIGhpc3RvcnkuCiMgU2VlIGJhc2goMSkgZm9yIG1vcmUgb3B0aW9ucwpISVNUQ09OVFJPTD1pZ25vcmVib3RoCgojIGFwcGVuZCB0byB0aGUgaGlzdG9yeSBmaWxlLCBkb24ndCBvdmVyd3JpdGUgaXQKc2hvcHQgLXMgaGlzdGFwcGVuZAoKIyBmb3Igc2V0dGluZyBoaXN0b3J5IGxlbmd0aCBzZWUgSElTVFNJWkUgYW5kIEhJU1RGSUxFU0laRSBpbiBiYXNoKDEpCkhJU1RTSVpFPTEwMDAKSElTVEZJTEVTSVpFPTIwMDAKCiMgY2hlY2sgdGhlIHdpbmRvdyBzaXplIGFmdGVyIGVhY2ggY29tbWFuZCBhbmQsIGlmIG5lY2Vzc2FyeSwKIyB1cGRhdGUgdGhlIHZhbHVlcyBvZiBMSU5FUyBhbmQgQ09MVU1OUy4Kc2hvcHQgLXMgY2hlY2t3aW5zaXplCgojIElmIHNldCwgdGhlIHBhdHRlcm4gIioqIiB1c2VkIGluIGEgcGF0aG5hbWUgZXhwYW5zaW9uIGNvbnRleHQgd2lsbAojIG1hdGNoIGFsbCBmaWxlcyBhbmQgemVybyBvciBtb3JlIGRpcmVjdG9yaWVzIGFuZCBzdWJkaXJlY3Rvcmllcy4KI3Nob3B0IC1zIGdsb2JzdGFyCgojIG1ha2UgbGVzcyBtb3JlIGZyaWVuZGx5IGZvciBub24tdGV4dCBpbnB1dCBmaWxlcywgc2VlIGxlc3NwaXBlKDEpCiNbIC14IC91c3IvYmluL2xlc3NwaXBlIF0gJiYgZXZhbCAiJChTSEVMTD0vYmluL3NoIGxlc3NwaXBlKSIKCiMgc2V0IHZhcmlhYmxlIGlkZW50aWZ5aW5nIHRoZSBjaHJvb3QgeW91IHdvcmsgaW4gKHVzZWQgaW4gdGhlIHByb21wdCBiZWxvdykKaWYgWyAteiAiJHtkZWJpYW5fY2hyb290Oi19IiBdICYmIFsgLXIgL2V0Yy9kZWJpYW5fY2hyb290IF07IHRoZW4KICAgIGRlYmlhbl9jaHJvb3Q9JChjYXQgL2V0Yy9kZWJpYW5fY2hyb290KQpmaQoKIyBzZXQgYSBmYW5jeSBwcm9tcHQgKG5vbi1jb2xvciwgdW5sZXNzIHdlIGtub3cgd2UgIndhbnQiIGNvbG9yKQpjYXNlICIkVEVSTSIgaW4KICAgIHh0ZXJtLWNvbG9yfCotMjU2Y29sb3IpIGNvbG9yX3Byb21wdD15ZXM7Owplc2FjCgojIHVuY29tbWVudCBmb3IgYSBjb2xvcmVkIHByb21wdCwgaWYgdGhlIHRlcm1pbmFsIGhhcyB0aGUgY2FwYWJpbGl0eTsgdHVybmVkCiMgb2ZmIGJ5IGRlZmF1bHQgdG8gbm90IGRpc3RyYWN0IHRoZSB1c2VyOiB0aGUgZm9jdXMgaW4gYSB0ZXJtaW5hbCB3aW5kb3cKIyBzaG91bGQgYmUgb24gdGhlIG91dHB1dCBvZiBjb21tYW5kcywgbm90IG9uIHRoZSBwcm9tcHQKI2ZvcmNlX2NvbG9yX3Byb21wdD15ZXMKCmlmIFsgLW4gIiRmb3JjZV9jb2xvcl9wcm9tcHQiIF07IHRoZW4KICAgIGlmIFsgLXggL3Vzci9iaW4vdHB1dCBdICYmIHRwdXQgc2V0YWYgMSA+Ji9kZXYvbnVsbDsgdGhlbgoJIyBXZSBoYXZlIGNvbG9yIHN1cHBvcnQ7IGFzc3VtZSBpdCdzIGNvbXBsaWFudCB3aXRoIEVjbWEtNDgKCSMgKElTTy9JRUMtNjQyOSkuIChMYWNrIG9mIHN1Y2ggc3VwcG9ydCBpcyBleHRyZW1lbHkgcmFyZSwgYW5kIHN1Y2gKCSMgYSBjYXNlIHdvdWxkIHRlbmQgdG8gc3VwcG9ydCBzZXRmIHJhdGhlciB0aGFuIHNldGFmLikKCWNvbG9yX3Byb21wdD15ZXMKICAgIGVsc2UKCWNvbG9yX3Byb21wdD0KICAgIGZpCmZpCgppZiBbICIkY29sb3JfcHJvbXB0IiA9IHllcyBdOyB0aGVuCiAgICBQUzE9JyR7ZGViaWFuX2Nocm9vdDorKCRkZWJpYW5fY2hyb290KX1cW1wwMzNbMDE7MzJtXF1cdUBcaFxbXDAzM1swMG1cXTpcW1wwMzNbMDE7MzRtXF1cd1xbXDAzM1swMG1cXVwkICcKZWxzZQogICAgUFMxPScke2RlYmlhbl9jaHJvb3Q6KygkZGViaWFuX2Nocm9vdCl9XHVAXGg6XHdcJCAnCmZpCnVuc2V0IGNvbG9yX3Byb21wdCBmb3JjZV9jb2xvcl9wcm9tcHQKCiMgSWYgdGhpcyBpcyBhbiB4dGVybSBzZXQgdGhlIHRpdGxlIHRvIHVzZXJAaG9zdDpkaXIKY2FzZSAiJFRFUk0iIGluCnh0ZXJtKnxyeHZ0KikKICAgIFBTMT0iXFtcZV0wOyR7ZGViaWFuX2Nocm9vdDorKCRkZWJpYW5fY2hyb290KX1cdUBcaDogXHdcYVxdJFBTMSIKICAgIDs7CiopCiAgICA7Owplc2FjCgojIGVuYWJsZSBjb2xvciBzdXBwb3J0IG9mIGxzIGFuZCBhbHNvIGFkZCBoYW5keSBhbGlhc2VzCmlmIFsgLXggL3Vzci9iaW4vZGlyY29sb3JzIF07IHRoZW4KICAgIHRlc3QgLXIgfi8uZGlyY29sb3JzICYmIGV2YWwgIiQoZGlyY29sb3JzIC1iIH4vLmRpcmNvbG9ycykiIHx8IGV2YWwgIiQoZGlyY29sb3JzIC1iKSIKICAgIGFsaWFzIGxzPSdscyAtLWNvbG9yPWF1dG8nCiAgICAjYWxpYXMgZGlyPSdkaXIgLS1jb2xvcj1hdXRvJwogICAgI2FsaWFzIHZkaXI9J3ZkaXIgLS1jb2xvcj1hdXRvJwoKICAgICNhbGlhcyBncmVwPSdncmVwIC0tY29sb3I9YXV0bycKICAgICNhbGlhcyBmZ3JlcD0nZmdyZXAgLS1jb2xvcj1hdXRvJwogICAgI2FsaWFzIGVncmVwPSdlZ3JlcCAtLWNvbG9yPWF1dG8nCmZpCgojIGNvbG9yZWQgR0NDIHdhcm5pbmdzIGFuZCBlcnJvcnMKI2V4cG9ydCBHQ0NfQ09MT1JTPSdlcnJvcj0wMTszMTp3YXJuaW5nPTAxOzM1Om5vdGU9MDE7MzY6Y2FyZXQ9MDE7MzI6bG9jdXM9MDE6cXVvdGU9MDEnCgojIHNvbWUgbW9yZSBscyBhbGlhc2VzCiNhbGlhcyBsbD0nbHMgLWwnCiNhbGlhcyBsYT0nbHMgLUEnCiNhbGlhcyBsPSdscyAtQ0YnCgojIEFsaWFzIGRlZmluaXRpb25zLgojIFlvdSBtYXkgd2FudCB0byBwdXQgYWxsIHlvdXIgYWRkaXRpb25zIGludG8gYSBzZXBhcmF0ZSBmaWxlIGxpa2UKIyB+Ly5iYXNoX2FsaWFzZXMsIGluc3RlYWQgb2YgYWRkaW5nIHRoZW0gaGVyZSBkaXJlY3RseS4KIyBTZWUgL3Vzci9zaGFyZS9kb2MvYmFzaC1kb2MvZXhhbXBsZXMgaW4gdGhlIGJhc2gtZG9jIHBhY2thZ2UuCgppZiBbIC1mIH4vLmJhc2hfYWxpYXNlcyBdOyB0aGVuCiAgICAuIH4vLmJhc2hfYWxpYXNlcwpmaQoKIyBlbmFibGUgcHJvZ3JhbW1hYmxlIGNvbXBsZXRpb24gZmVhdHVyZXMgKHlvdSBkb24ndCBuZWVkIHRvIGVuYWJsZQojIHRoaXMsIGlmIGl0J3MgYWxyZWFkeSBlbmFibGVkIGluIC9ldGMvYmFzaC5iYXNocmMgYW5kIC9ldGMvcHJvZmlsZQojIHNvdXJjZXMgL2V0Yy9iYXNoLmJhc2hyYykuCmlmICEgc2hvcHQgLW9xIHBvc2l4OyB0aGVuCiAgaWYgWyAtZiAvdXNyL3NoYXJlL2Jhc2gtY29tcGxldGlvbi9iYXNoX2NvbXBsZXRpb24gXTsgdGhlbgogICAgLiAvdXNyL3NoYXJlL2Jhc2gtY29tcGxldGlvbi9iYXNoX2NvbXBsZXRpb24KICBlbGlmIFsgLWYgL2V0Yy9iYXNoX2NvbXBsZXRpb24gXTsgdGhlbgogICAgLiAvZXRjL2Jhc2hfY29tcGxldGlvbgogIGZpCmZpCg==
content|/etc/skel/.profile|IyB+Ly5wcm9maWxlOiBleGVjdXRlZCBieSB0aGUgY29tbWFuZCBpbnRlcnByZXRlciBmb3IgbG9naW4gc2hlbGxzLgojIFRoaXMgZmlsZSBpcyBub3QgcmVhZCBieSBiYXNoKDEpLCBpZiB+Ly5iYXNoX3Byb2ZpbGUgb3Igfi8uYmFzaF9sb2dpbgojIGV4aXN0cy4KIyBzZWUgL3Vzci9zaGFyZS9kb2MvYmFzaC9leGFtcGxlcy9zdGFydHVwLWZpbGVzIGZvciBleGFtcGxlcy4KIyB0aGUgZmlsZXMgYXJlIGxvY2F0ZWQgaW4gdGhlIGJhc2gtZG9jIHBhY2thZ2UuCgojIHRoZSBkZWZhdWx0IHVtYXNrIGlzIHNldCBpbiAvZXRjL3Byb2ZpbGU7IGZvciBzZXR0aW5nIHRoZSB1bWFzawojIGZvciBzc2ggbG9naW5zLCBpbnN0YWxsIGFuZCBjb25maWd1cmUgdGhlIGxpYnBhbS11bWFzayBwYWNrYWdlLgojdW1hc2sgMDIyCgojIGlmIHJ1bm5pbmcgYmFzaAppZiBbIC1uICIkQkFTSF9WRVJTSU9OIiBdOyB0aGVuCiAgICAjIGluY2x1ZGUgLmJhc2hyYyBpZiBpdCBleGlzdHMKICAgIGlmIFsgLWYgIiRIT01FLy5iYXNocmMiIF07IHRoZW4KCS4gIiRIT01FLy5iYXNocmMiCiAgICBmaQpmaQoKIyBzZXQgUEFUSCBzbyBpdCBpbmNsdWRlcyB1c2VyJ3MgcHJpdmF0ZSBiaW4gaWYgaXQgZXhpc3RzCmlmIFsgLWQgIiRIT01FL2JpbiIgXSA7IHRoZW4KICAgIFBBVEg9IiRIT01FL2JpbjokUEFUSCIKZmkKCiMgc2V0IFBBVEggc28gaXQgaW5jbHVkZXMgdXNlcidzIHByaXZhdGUgYmluIGlmIGl0IGV4aXN0cwppZiBbIC1kICIkSE9NRS8ubG9jYWwvYmluIiBdIDsgdGhlbgogICAgUEFUSD0iJEhPTUUvLmxvY2FsL2JpbjokUEFUSCIKZmkK
content|/etc/skel/.bash_logout|IyB+Ly5iYXNoX2xvZ291dDogZXhlY3V0ZWQgYnkgYmFzaCgxKSB3aGVuIGxvZ2luIHNoZWxsIGV4aXRzLgoKIyB3aGVuIGxlYXZpbmcgdGhlIGNvbnNvbGUgY2xlYXIgdGhlIHNjcmVlbiB0byBpbmNyZWFzZSBwcml2YWN5CgppZiBbICIkU0hMVkwiID0gMSBdOyB0aGVuCiAgICBbIC14IC91c3IvYmluL2NsZWFyX2NvbnNvbGUgXSAmJiAvdXNyL2Jpbi9jbGVhcl9jb25zb2xlIC1xCmZpCg==
content|/etc/os-release|UFJFVFRZX05BTUU9IkRlYmlhbiBHTlUvTGludXggMTIgKGJvb2t3b3JtKSIKTkFNRT0iRGViaWFuIEdOVS9MaW51eCIKVkVSU0lPTl9JRD0iMTIiClZFUlNJT049IjEyIChib29rd29ybSkiClZFUlNJT05fQ09ERU5BTUU9Ym9va3dvcm0KSUQ9ZGViaWFuCkhPTUVfVVJMPSJodHRwczovL3d3dy5kZWJpYW4ub3JnLyIKU1VQUE9SVF9VUkw9Imh0dHBzOi8vd3d3LmRlYmlhbi5vcmcvc3VwcG9ydCIKQlVHX1JFUE9SVF9VUkw9Imh0dHBzOi8vYnVncy5kZWJpYW4ub3JnLyIK
content|/usr/lib/os-release|UFJFVFRZX05BTUU9IkRlYmlhbiBHTlUvTGludXggMTIgKGJvb2t3b3JtKSIKTkFNRT0iRGViaWFuIEdOVS9MaW51eCIKVkVSU0lPTl9JRD0iMTIiClZFUlNJT049IjEyIChib29rd29ybSkiClZFUlNJT05fQ09ERU5BTUU9Ym9va3dvcm0KSUQ9ZGViaWFuCkhPTUVfVVJMPSJodHRwczovL3d3dy5kZWJpYW4ub3JnLyIKU1VQUE9SVF9VUkw9Imh0dHBzOi8vd3d3LmRlYmlhbi5vcmcvc3VwcG9ydCIKQlVHX1JFUE9SVF9VUkw9Imh0dHBzOi8vYnVncy5kZWJpYW4ub3JnLyIK
content|/etc/debian_version|MTIuMTUK
content|/etc/issue|RGViaWFuIEdOVS9MaW51eCAxMiBcbiBcbAoK
content|/etc/motd|ClRoZSBwcm9ncmFtcyBpbmNsdWRlZCB3aXRoIHRoZSBEZWJpYW4gR05VL0xpbnV4IHN5c3RlbSBhcmUgZnJlZSBzb2Z0d2FyZTsKdGhlIGV4YWN0IGRpc3RyaWJ1dGlvbiB0ZXJtcyBmb3IgZWFjaCBwcm9ncmFtIGFyZSBkZXNjcmliZWQgaW4gdGhlCmluZGl2aWR1YWwgZmlsZXMgaW4gL3Vzci9zaGFyZS9kb2MvKi9jb3B5cmlnaHQuCgpEZWJpYW4gR05VL0xpbnV4IGNvbWVzIHdpdGggQUJTT0xVVEVMWSBOTyBXQVJSQU5UWSwgdG8gdGhlIGV4dGVudApwZXJtaXR0ZWQgYnkgYXBwbGljYWJsZSBsYXcuCg==
content|/etc/passwd|cm9vdDp4OjA6MDpyb290Oi9yb290Oi9iaW4vYmFzaApkYWVtb246eDoxOjE6ZGFlbW9uOi91c3Ivc2JpbjovdXNyL3NiaW4vbm9sb2dpbgpiaW46eDoyOjI6YmluOi9iaW46L3Vzci9zYmluL25vbG9naW4Kc3lzOng6MzozOnN5czovZGV2Oi91c3Ivc2Jpbi9ub2xvZ2luCnN5bmM6eDo0OjY1NTM0OnN5bmM6L2JpbjovYmluL3N5bmMKZ2FtZXM6eDo1OjYwOmdhbWVzOi91c3IvZ2FtZXM6L3Vzci9zYmluL25vbG9naW4KbWFuOng6NjoxMjptYW46L3Zhci9jYWNoZS9tYW46L3Vzci9zYmluL25vbG9naW4KbHA6eDo3Ojc6bHA6L3Zhci9zcG9vbC9scGQ6L3Vzci9zYmluL25vbG9naW4KbWFpbDp4Ojg6ODptYWlsOi92YXIvbWFpbDovdXNyL3NiaW4vbm9sb2dpbgpuZXdzOng6OTo5Om5ld3M6L3Zhci9zcG9vbC9uZXdzOi91c3Ivc2Jpbi9ub2xvZ2luCnV1Y3A6eDoxMDoxMDp1dWNwOi92YXIvc3Bvb2wvdXVjcDovdXNyL3NiaW4vbm9sb2dpbgpwcm94eTp4OjEzOjEzOnByb3h5Oi9iaW46L3Vzci9zYmluL25vbG9naW4Kd3d3LWRhdGE6eDozMzozMzp3d3ctZGF0YTovdmFyL3d3dzovdXNyL3NiaW4vbm9sb2dpbgpiYWNrdXA6eDozNDozNDpiYWNrdXA6L3Zhci9iYWNrdXBzOi91c3Ivc2Jpbi9ub2xvZ2luCmxpc3Q6eDozODozODpNYWlsaW5nIExpc3QgTWFuYWdlcjovdmFyL2xpc3Q6L3Vzci9zYmluL25vbG9naW4KaXJjOng6Mzk6Mzk6aXJjZDovcnVuL2lyY2Q6L3Vzci9zYmluL25vbG9naW4KX2FwdDp4OjQyOjY1NTM0Ojovbm9uZXhpc3RlbnQ6L3Vzci9zYmluL25vbG9naW4Kbm9ib2R5Ong6NjU1MzQ6NjU1MzQ6bm9ib2R5Oi9ub25leGlzdGVudDovdXNyL3NiaW4vbm9sb2dpbgpub2RlOng6MTAwMDoxMDAwOjovaG9tZS9ub2RlOi9iaW4vYmFzaAo=
content|/etc/group|cm9vdDp4OjA6CmRhZW1vbjp4OjE6CmJpbjp4OjI6CnN5czp4OjM6CmFkbTp4OjQ6CnR0eTp4OjU6CmRpc2s6eDo2OgpscDp4Ojc6Cm1haWw6eDo4OgpuZXdzOng6OToKdXVjcDp4OjEwOgptYW46eDoxMjoKcHJveHk6eDoxMzoKa21lbTp4OjE1OgpkaWFsb3V0Ong6MjA6CmZheDp4OjIxOgp2b2ljZTp4OjIyOgpjZHJvbTp4OjI0OgpmbG9wcHk6eDoyNToKdGFwZTp4OjI2OgpzdWRvOng6Mjc6CmF1ZGlvOng6Mjk6CmRpcDp4OjMwOgp3d3ctZGF0YTp4OjMzOgpiYWNrdXA6eDozNDoKb3BlcmF0b3I6eDozNzoKbGlzdDp4OjM4OgppcmM6eDozOToKc3JjOng6NDA6CnNoYWRvdzp4OjQyOgp1dG1wOng6NDM6CnZpZGVvOng6NDQ6CnNhc2w6eDo0NToKcGx1Z2Rldjp4OjQ2OgpzdGFmZjp4OjUwOgpnYW1lczp4OjYwOgp1c2Vyczp4OjEwMDoKbm9ncm91cDp4OjY1NTM0Ogpub2RlOng6MTAwMDoK
content|/usr/local/bin/docker-entrypoint.sh|IyEvYmluL3NoCnNldCAtZQoKIyBSdW4gY29tbWFuZCB3aXRoIG5vZGUgaWYgdGhlIGZpcnN0IGFyZ3VtZW50IGNvbnRhaW5zIGEgIi0iIG9yIGlzIG5vdCBhIHN5c3RlbSBjb21tYW5kLiBUaGUgbGFzdAojIHBhcnQgaW5zaWRlIHRoZSAie30iIGlzIGEgd29ya2Fyb3VuZCBmb3IgdGhlIGZvbGxvd2luZyBidWcgaW4gYXNoL2Rhc2g6CiMgaHR0cHM6Ly9idWdzLmRlYmlhbi5vcmcvY2dpLWJpbi9idWdyZXBvcnQuY2dpP2J1Zz04NzQyNjQKaWYgWyAiJHsxIy19IiAhPSAiJHsxfSIgXSB8fCBbIC16ICIkKGNvbW1hbmQgLXYgIiR7MX0iKSIgXSB8fCB7IFsgLWYgIiR7MX0iIF0gJiYgISBbIC14ICIkezF9IiBdOyB9OyB0aGVuCiAgc2V0IC0tIG5vZGUgIiRAIgpmaQoKZXhlYyAiJEAiCg==
[exit 0]
```

## `docker run --rm -v /work/inputs:/in:ro --entrypoint sh python:3.14-slim /in/list-files.sh`

```text
entry|/|drwxr-xr-x|root|root|4096|1798851930|1|
entry|/bin|lrwxrwxrwx|root|root|7|1794169200|1|usr/bin
entry|/boot|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/dev|drwxr-xr-x|root|root|340|1798851930|5|
entry|/etc|drwxr-xr-x|root|root|4096|1798851929|1|
entry|/home|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/in|drwxr-xr-x|root|root|4096|1798851897|2|
entry|/lib|lrwxrwxrwx|root|root|7|1794169200|1|usr/lib
entry|/lib64|lrwxrwxrwx|root|root|9|1794169200|1|usr/lib64
entry|/media|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/mnt|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/opt|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/proc|dr-xr-xr-x|root|root|0|1798851930|194|
entry|/root|drwx------|root|root|4096|1797649117|1|
entry|/run|drwxr-xr-x|root|root|4096|1797552000|3|
entry|/sbin|lrwxrwxrwx|root|root|8|1794169200|1|usr/sbin
entry|/srv|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/sys|dr-xr-xr-x|root|root|0|1798851930|12|
entry|/tmp|drwxrwxrwt|root|root|4096|1797552000|2|
entry|/usr|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/var|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/etc|drwxr-xr-x|root|root|4096|1798851929|1|
entry|/etc/adduser.conf|-rw-r--r--|root|root|3981|1746555946|1|
entry|/etc/alternatives|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/apt|drwxr-xr-x|root|root|4096|1797552000|8|
entry|/etc/bash.bashrc|-rw-r--r--|root|root|1997|1783875501|1|
entry|/etc/bindresvport.blacklist|-rw-r--r--|root|root|367|1791654999|1|
entry|/etc/ca-certificates|drwxr-xr-x|root|root|4096|1797648927|3|
entry|/etc/ca-certificates.conf|-rw-r--r--|root|root|6349|1797648928|1|
entry|/etc/cron.daily|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/debconf.conf|-rw-r--r--|root|root|2967|1741608435|1|
entry|/etc/debian_version|-rw-r--r--|root|root|5|1794169200|1|
entry|/etc/default|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/deluser.conf|-rw-r--r--|root|root|1706|1746555946|1|
entry|/etc/dpkg|drwxr-xr-x|root|root|4096|1797552000|4|
entry|/etc/environment|-rw-r--r--|root|root|0|1797552000|1|
entry|/etc/ethertypes|-rw-r--r--|root|root|1936|1742080810|1|
entry|/etc/fstab|-rw-r--r--|root|root|37|1797552000|1|
entry|/etc/gai.conf|-rw-r--r--|root|root|2584|1738085493|1|
entry|/etc/group|-rw-r--r--|root|root|434|1797552000|1|
entry|/etc/group-|-rw-r--r--|root|root|434|1797552000|1|
entry|/etc/gshadow|-rw-r-----|root|shadow|364|1797552000|1|
entry|/etc/host.conf|-rw-r--r--|root|root|9|1794169200|1|
entry|/etc/inputrc|-rw-r--r--|root|root|1875|1734096674|1|
entry|/etc/issue|-rw-r--r--|root|root|27|1794169200|1|
entry|/etc/issue.net|-rw-r--r--|root|root|20|1794169200|1|
entry|/etc/kernel|drwxr-xr-x|root|root|4096|1793626894|3|
entry|/etc/ld.so.cache|-rw-r--r--|root|root|4751|1797649331|1|
entry|/etc/ld.so.conf|-rw-r--r--|root|root|34|1791654999|1|
entry|/etc/ld.so.conf.d|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/libaudit.conf|-rw-r--r--|root|root|191|1787993676|1|
entry|/etc/localtime|lrwxrwxrwx|root|root|27|1797552000|1|/usr/share/zoneinfo/Etc/UTC
entry|/etc/login.defs|-rw-r--r--|root|root|5939|1745058028|1|
entry|/etc/logrotate.d|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/motd|-rw-r--r--|root|root|286|1794169200|1|
entry|/etc/mtab|lrwxrwxrwx|root|root|12|1798851929|1|/proc/mounts
entry|/etc/networks|-rw-r--r--|root|root|60|1797648927|1|
entry|/etc/nsswitch.conf|-rw-r--r--|root|root|494|1791654999|1|
entry|/etc/opt|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/os-release|lrwxrwxrwx|root|root|21|1794169200|1|../usr/lib/os-release
entry|/etc/pam.conf|-rw-r--r--|root|root|552|1751218846|1|
entry|/etc/pam.d|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/passwd|-rw-r--r--|root|root|839|1797552000|1|
entry|/etc/passwd-|-rw-------|root|root|839|1797552000|1|
entry|/etc/profile|-rw-r--r--|root|root|828|1794169200|1|
entry|/etc/profile.d|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/etc/protocols|-rw-r--r--|root|root|3144|1666045145|1|
entry|/etc/rc0.d|drwxr-xr-x|root|root|4096|1755697141|2|
entry|/etc/rc1.d|drwxr-xr-x|root|root|4096|1755697141|2|
entry|/etc/rc2.d|drwxr-xr-x|root|root|4096|1755697141|2|
entry|/etc/rc3.d|drwxr-xr-x|root|root|4096|1755697141|2|
entry|/etc/rc4.d|drwxr-xr-x|root|root|4096|1755697141|2|
entry|/etc/rc5.d|drwxr-xr-x|root|root|4096|1755697141|2|
entry|/etc/rc6.d|drwxr-xr-x|root|root|4096|1755697141|2|
entry|/etc/rcS.d|drwxr-xr-x|root|root|4096|1755697141|2|
entry|/etc/rmt|lrwxrwxrwx|root|root|13|1734532634|1|/usr/sbin/rmt
entry|/etc/rpc|-rw-r--r--|root|root|911|1666045462|1|
entry|/etc/security|drwxr-xr-x|root|root|4096|1797552000|4|
entry|/etc/selinux|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/services|-rw-r--r--|root|root|12990|1742079322|1|
entry|/etc/shadow|-rw-r-----|root|shadow|474|1797552000|1|
entry|/etc/shells|-rw-r--r--|root|root|118|1797552000|1|
entry|/etc/skel|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/ssl|drwxr-xr-x|root|root|4096|1797648927|4|
entry|/etc/subgid|-rw-r--r--|root|root|0|1797552000|1|
entry|/etc/subuid|-rw-r--r--|root|root|0|1797552000|1|
entry|/etc/systemd|drwxr-xr-x|root|root|4096|1755697141|4|
entry|/etc/terminfo|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/update-motd.d|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/xattr.conf|-rw-r--r--|root|root|681|1740133751|1|
entry|/etc/.pwd.lock|-rw-------|root|root|0|1797552000|1|
entry|/etc/skel|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/skel/.bash_logout|-rw-r--r--|root|root|220|1783875501|1|
entry|/etc/skel/.bashrc|-rw-r--r--|root|root|3526|1783875501|1|
entry|/etc/skel/.profile|-rw-r--r--|root|root|807|1783875501|1|
entry|/tmp|drwxrwxrwt|root|root|4096|1797552000|2|
entry|/root|drwx------|root|root|4096|1797649117|1|
entry|/root/.bashrc|-rw-r--r--|root|root|607|1794169200|1|
entry|/root/.profile|-rw-r--r--|root|root|132|1794169200|1|
entry|/root/.python_history|-rw-------|root|root|0|1797649117|1|
entry|/root/.wget-hsts|-rw-r--r--|root|root|169|1797648949|1|
entry|/home|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/var|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/var/backups|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/var/cache|drwxr-xr-x|root|root|4096|1797648935|1|
entry|/var/lib|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/var/local|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/var/lock|lrwxrwxrwx|root|root|9|1797552000|1|/run/lock
entry|/var/log|drwxr-xr-x|root|root|4096|1797648946|1|
entry|/var/mail|drwxrwsr-x|root|mail|4096|1797552000|2|
entry|/var/opt|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/var/run|lrwxrwxrwx|root|root|4|1797552000|1|/run
entry|/var/spool|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/var/tmp|drwxrwxrwt|root|root|4096|1794169200|2|
entry|/usr|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/usr/bin|drwxr-xr-x|root|root|4096|1797648927|1|
entry|/usr/games|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/usr/include|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/usr/lib|drwxr-xr-x|root|root|4096|1797649330|1|
entry|/usr/lib64|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/usr/libexec|drwxr-xr-x|root|root|4096|1797552000|4|
entry|/usr/local|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/usr/sbin|drwxr-xr-x|root|root|4096|1797648935|1|
entry|/usr/share|drwxr-xr-x|root|root|4096|1797649331|1|
entry|/usr/src|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/usr/local/bin|drwxr-xr-x|root|root|4096|1797649332|1|
entry|/usr/local/bin/idle|lrwxrwxrwx|root|root|5|1797649332|1|idle3
entry|/usr/local/bin/idle3|lrwxrwxrwx|root|root|8|1797649319|1|idle3.14
entry|/usr/local/bin/idle3.14|-rwxr-xr-x|root|root|100|1797649319|1|
entry|/usr/local/bin/pip|lrwxrwxrwx|root|root|4|1797649332|1|pip3
entry|/usr/local/bin/pip3|-rwxr-xr-x|root|root|176|1797649321|1|
entry|/usr/local/bin/pip3.14|-rwxr-xr-x|root|root|176|1797649321|1|
entry|/usr/local/bin/pydoc|lrwxrwxrwx|root|root|6|1797649332|1|pydoc3
entry|/usr/local/bin/pydoc3|lrwxrwxrwx|root|root|9|1797649319|1|pydoc3.14
entry|/usr/local/bin/pydoc3.14|-rwxr-xr-x|root|root|85|1797649319|1|
entry|/usr/local/bin/python|lrwxrwxrwx|root|root|7|1797649332|1|python3
entry|/usr/local/bin/python-config|lrwxrwxrwx|root|root|14|1797649332|1|python3-config
entry|/usr/local/bin/python3|lrwxrwxrwx|root|root|10|1797649319|1|python3.14
entry|/usr/local/bin/python3-config|lrwxrwxrwx|root|root|17|1797649319|1|python3.14-config
entry|/usr/local/bin/python3.14|-rwxr-xr-x|root|root|14472|1797649312|1|
entry|/usr/local/bin/python3.14-config|-rwxr-xr-x|root|root|3590|1797649319|1|
entry|/run|drwxr-xr-x|root|root|4096|1797552000|3|
entry|/run/lock|drwxrwxrwt|root|root|4096|1797552000|2|
entry|/run/lock|drwxrwxrwt|root|root|4096|1797552000|2|
entry|/var/cache|drwxr-xr-x|root|root|4096|1797648935|1|
entry|/var/cache/adduser|drwxr-xr-x|root|root|4096|1746555946|2|
entry|/var/cache/apt|drwxr-xr-x|root|root|4096|1797648926|1|
entry|/var/cache/debconf|drwxr-xr-x|root|root|4096|1797649331|1|
entry|/var/cache/ldconfig|drwx------|root|root|4096|1797649331|1|
entry|/var/run|lrwxrwxrwx|root|root|4|1797552000|1|/run
entry|/etc/profile.d|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/usr/local|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/usr/local/bin|drwxr-xr-x|root|root|4096|1797649332|1|
entry|/usr/local/etc|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/usr/local/games|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/usr/local/include|drwxr-xr-x|root|root|4096|1797649318|1|
entry|/usr/local/lib|drwxr-xr-x|root|root|4096|1797649319|1|
entry|/usr/local/libexec|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/usr/local/man|lrwxrwxrwx|root|root|9|1797552000|1|share/man
entry|/usr/local/sbin|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/usr/local/share|drwxr-xr-x|root|root|4096|1797649331|1|
entry|/usr/local/src|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/opt|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/srv|drwxr-xr-x|root|root|4096|1797552000|2|
content|/etc/skel/.bashrc|IyB+Ly5iYXNocmM6IGV4ZWN1dGVkIGJ5IGJhc2goMSkgZm9yIG5vbi1sb2dpbiBzaGVsbHMuCiMgc2VlIC91c3Ivc2hhcmUvZG9jL2Jhc2gvZXhhbXBsZXMvc3RhcnR1cC1maWxlcyAoaW4gdGhlIHBhY2thZ2UgYmFzaC1kb2MpCiMgZm9yIGV4YW1wbGVzCgojIElmIG5vdCBydW5uaW5nIGludGVyYWN0aXZlbHksIGRvbid0IGRvIGFueXRoaW5nCmNhc2UgJC0gaW4KICAgICppKikgOzsKICAgICAgKikgcmV0dXJuOzsKZXNhYwoKIyBkb24ndCBwdXQgZHVwbGljYXRlIGxpbmVzIG9yIGxpbmVzIHN0YXJ0aW5nIHdpdGggc3BhY2UgaW4gdGhlIGhpc3RvcnkuCiMgU2VlIGJhc2goMSkgZm9yIG1vcmUgb3B0aW9ucwpISVNUQ09OVFJPTD1pZ25vcmVib3RoCgojIGFwcGVuZCB0byB0aGUgaGlzdG9yeSBmaWxlLCBkb24ndCBvdmVyd3JpdGUgaXQKc2hvcHQgLXMgaGlzdGFwcGVuZAoKIyBmb3Igc2V0dGluZyBoaXN0b3J5IGxlbmd0aCBzZWUgSElTVFNJWkUgYW5kIEhJU1RGSUxFU0laRSBpbiBiYXNoKDEpCkhJU1RTSVpFPTEwMDAKSElTVEZJTEVTSVpFPTIwMDAKCiMgY2hlY2sgdGhlIHdpbmRvdyBzaXplIGFmdGVyIGVhY2ggY29tbWFuZCBhbmQsIGlmIG5lY2Vzc2FyeSwKIyB1cGRhdGUgdGhlIHZhbHVlcyBvZiBMSU5FUyBhbmQgQ09MVU1OUy4Kc2hvcHQgLXMgY2hlY2t3aW5zaXplCgojIElmIHNldCwgdGhlIHBhdHRlcm4gIioqIiB1c2VkIGluIGEgcGF0aG5hbWUgZXhwYW5zaW9uIGNvbnRleHQgd2lsbAojIG1hdGNoIGFsbCBmaWxlcyBhbmQgemVybyBvciBtb3JlIGRpcmVjdG9yaWVzIGFuZCBzdWJkaXJlY3Rvcmllcy4KI3Nob3B0IC1zIGdsb2JzdGFyCgojIG1ha2UgbGVzcyBtb3JlIGZyaWVuZGx5IGZvciBub24tdGV4dCBpbnB1dCBmaWxlcywgc2VlIGxlc3NwaXBlKDEpCiNbIC14IC91c3IvYmluL2xlc3NwaXBlIF0gJiYgZXZhbCAiJChTSEVMTD0vYmluL3NoIGxlc3NwaXBlKSIKCiMgc2V0IHZhcmlhYmxlIGlkZW50aWZ5aW5nIHRoZSBjaHJvb3QgeW91IHdvcmsgaW4gKHVzZWQgaW4gdGhlIHByb21wdCBiZWxvdykKaWYgWyAteiAiJHtkZWJpYW5fY2hyb290Oi19IiBdICYmIFsgLXIgL2V0Yy9kZWJpYW5fY2hyb290IF07IHRoZW4KICAgIGRlYmlhbl9jaHJvb3Q9JChjYXQgL2V0Yy9kZWJpYW5fY2hyb290KQpmaQoKIyBzZXQgYSBmYW5jeSBwcm9tcHQgKG5vbi1jb2xvciwgdW5sZXNzIHdlIGtub3cgd2UgIndhbnQiIGNvbG9yKQpjYXNlICIkVEVSTSIgaW4KICAgIHh0ZXJtLWNvbG9yfCotMjU2Y29sb3IpIGNvbG9yX3Byb21wdD15ZXM7Owplc2FjCgojIHVuY29tbWVudCBmb3IgYSBjb2xvcmVkIHByb21wdCwgaWYgdGhlIHRlcm1pbmFsIGhhcyB0aGUgY2FwYWJpbGl0eTsgdHVybmVkCiMgb2ZmIGJ5IGRlZmF1bHQgdG8gbm90IGRpc3RyYWN0IHRoZSB1c2VyOiB0aGUgZm9jdXMgaW4gYSB0ZXJtaW5hbCB3aW5kb3cKIyBzaG91bGQgYmUgb24gdGhlIG91dHB1dCBvZiBjb21tYW5kcywgbm90IG9uIHRoZSBwcm9tcHQKI2ZvcmNlX2NvbG9yX3Byb21wdD15ZXMKCmlmIFsgLW4gIiRmb3JjZV9jb2xvcl9wcm9tcHQiIF07IHRoZW4KICAgIGlmIFsgLXggL3Vzci9iaW4vdHB1dCBdICYmIHRwdXQgc2V0YWYgMSA+Ji9kZXYvbnVsbDsgdGhlbgoJIyBXZSBoYXZlIGNvbG9yIHN1cHBvcnQ7IGFzc3VtZSBpdCdzIGNvbXBsaWFudCB3aXRoIEVjbWEtNDgKCSMgKElTTy9JRUMtNjQyOSkuIChMYWNrIG9mIHN1Y2ggc3VwcG9ydCBpcyBleHRyZW1lbHkgcmFyZSwgYW5kIHN1Y2gKCSMgYSBjYXNlIHdvdWxkIHRlbmQgdG8gc3VwcG9ydCBzZXRmIHJhdGhlciB0aGFuIHNldGFmLikKCWNvbG9yX3Byb21wdD15ZXMKICAgIGVsc2UKCWNvbG9yX3Byb21wdD0KICAgIGZpCmZpCgppZiBbICIkY29sb3JfcHJvbXB0IiA9IHllcyBdOyB0aGVuCiAgICBQUzE9JyR7ZGViaWFuX2Nocm9vdDorKCRkZWJpYW5fY2hyb290KX1cW1wwMzNbMDE7MzJtXF1cdUBcaFxbXDAzM1swMG1cXTpcW1wwMzNbMDE7MzRtXF1cd1xbXDAzM1swMG1cXVwkICcKZWxzZQogICAgUFMxPScke2RlYmlhbl9jaHJvb3Q6KygkZGViaWFuX2Nocm9vdCl9XHVAXGg6XHdcJCAnCmZpCnVuc2V0IGNvbG9yX3Byb21wdCBmb3JjZV9jb2xvcl9wcm9tcHQKCiMgSWYgdGhpcyBpcyBhbiB4dGVybSBzZXQgdGhlIHRpdGxlIHRvIHVzZXJAaG9zdDpkaXIKY2FzZSAiJFRFUk0iIGluCnh0ZXJtKnxyeHZ0KikKICAgIFBTMT0iXFtcZV0wOyR7ZGViaWFuX2Nocm9vdDorKCRkZWJpYW5fY2hyb290KX1cdUBcaDogXHdcYVxdJFBTMSIKICAgIDs7CiopCiAgICA7Owplc2FjCgojIGVuYWJsZSBjb2xvciBzdXBwb3J0IG9mIGxzIGFuZCBhbHNvIGFkZCBoYW5keSBhbGlhc2VzCmlmIFsgLXggL3Vzci9iaW4vZGlyY29sb3JzIF07IHRoZW4KICAgIHRlc3QgLXIgfi8uZGlyY29sb3JzICYmIGV2YWwgIiQoZGlyY29sb3JzIC1iIH4vLmRpcmNvbG9ycykiIHx8IGV2YWwgIiQoZGlyY29sb3JzIC1iKSIKICAgIGFsaWFzIGxzPSdscyAtLWNvbG9yPWF1dG8nCiAgICAjYWxpYXMgZGlyPSdkaXIgLS1jb2xvcj1hdXRvJwogICAgI2FsaWFzIHZkaXI9J3ZkaXIgLS1jb2xvcj1hdXRvJwoKICAgICNhbGlhcyBncmVwPSdncmVwIC0tY29sb3I9YXV0bycKICAgICNhbGlhcyBmZ3JlcD0nZmdyZXAgLS1jb2xvcj1hdXRvJwogICAgI2FsaWFzIGVncmVwPSdlZ3JlcCAtLWNvbG9yPWF1dG8nCmZpCgojIGNvbG9yZWQgR0NDIHdhcm5pbmdzIGFuZCBlcnJvcnMKI2V4cG9ydCBHQ0NfQ09MT1JTPSdlcnJvcj0wMTszMTp3YXJuaW5nPTAxOzM1Om5vdGU9MDE7MzY6Y2FyZXQ9MDE7MzI6bG9jdXM9MDE6cXVvdGU9MDEnCgojIHNvbWUgbW9yZSBscyBhbGlhc2VzCiNhbGlhcyBsbD0nbHMgLWwnCiNhbGlhcyBsYT0nbHMgLUEnCiNhbGlhcyBsPSdscyAtQ0YnCgojIEFsaWFzIGRlZmluaXRpb25zLgojIFlvdSBtYXkgd2FudCB0byBwdXQgYWxsIHlvdXIgYWRkaXRpb25zIGludG8gYSBzZXBhcmF0ZSBmaWxlIGxpa2UKIyB+Ly5iYXNoX2FsaWFzZXMsIGluc3RlYWQgb2YgYWRkaW5nIHRoZW0gaGVyZSBkaXJlY3RseS4KIyBTZWUgL3Vzci9zaGFyZS9kb2MvYmFzaC1kb2MvZXhhbXBsZXMgaW4gdGhlIGJhc2gtZG9jIHBhY2thZ2UuCgppZiBbIC1mIH4vLmJhc2hfYWxpYXNlcyBdOyB0aGVuCiAgICAuIH4vLmJhc2hfYWxpYXNlcwpmaQoKIyBlbmFibGUgcHJvZ3JhbW1hYmxlIGNvbXBsZXRpb24gZmVhdHVyZXMgKHlvdSBkb24ndCBuZWVkIHRvIGVuYWJsZQojIHRoaXMsIGlmIGl0J3MgYWxyZWFkeSBlbmFibGVkIGluIC9ldGMvYmFzaC5iYXNocmMgYW5kIC9ldGMvcHJvZmlsZQojIHNvdXJjZXMgL2V0Yy9iYXNoLmJhc2hyYykuCmlmICEgc2hvcHQgLW9xIHBvc2l4OyB0aGVuCiAgaWYgWyAtZiAvdXNyL3NoYXJlL2Jhc2gtY29tcGxldGlvbi9iYXNoX2NvbXBsZXRpb24gXTsgdGhlbgogICAgLiAvdXNyL3NoYXJlL2Jhc2gtY29tcGxldGlvbi9iYXNoX2NvbXBsZXRpb24KICBlbGlmIFsgLWYgL2V0Yy9iYXNoX2NvbXBsZXRpb24gXTsgdGhlbgogICAgLiAvZXRjL2Jhc2hfY29tcGxldGlvbgogIGZpCmZpCg==
content|/etc/skel/.profile|IyB+Ly5wcm9maWxlOiBleGVjdXRlZCBieSB0aGUgY29tbWFuZCBpbnRlcnByZXRlciBmb3IgbG9naW4gc2hlbGxzLgojIFRoaXMgZmlsZSBpcyBub3QgcmVhZCBieSBiYXNoKDEpLCBpZiB+Ly5iYXNoX3Byb2ZpbGUgb3Igfi8uYmFzaF9sb2dpbgojIGV4aXN0cy4KIyBzZWUgL3Vzci9zaGFyZS9kb2MvYmFzaC9leGFtcGxlcy9zdGFydHVwLWZpbGVzIGZvciBleGFtcGxlcy4KIyB0aGUgZmlsZXMgYXJlIGxvY2F0ZWQgaW4gdGhlIGJhc2gtZG9jIHBhY2thZ2UuCgojIHRoZSBkZWZhdWx0IHVtYXNrIGlzIHNldCBpbiAvZXRjL3Byb2ZpbGU7IGZvciBzZXR0aW5nIHRoZSB1bWFzawojIGZvciBzc2ggbG9naW5zLCBpbnN0YWxsIGFuZCBjb25maWd1cmUgdGhlIGxpYnBhbS11bWFzayBwYWNrYWdlLgojdW1hc2sgMDIyCgojIGlmIHJ1bm5pbmcgYmFzaAppZiBbIC1uICIkQkFTSF9WRVJTSU9OIiBdOyB0aGVuCiAgICAjIGluY2x1ZGUgLmJhc2hyYyBpZiBpdCBleGlzdHMKICAgIGlmIFsgLWYgIiRIT01FLy5iYXNocmMiIF07IHRoZW4KCS4gIiRIT01FLy5iYXNocmMiCiAgICBmaQpmaQoKIyBzZXQgUEFUSCBzbyBpdCBpbmNsdWRlcyB1c2VyJ3MgcHJpdmF0ZSBiaW4gaWYgaXQgZXhpc3RzCmlmIFsgLWQgIiRIT01FL2JpbiIgXSA7IHRoZW4KICAgIFBBVEg9IiRIT01FL2JpbjokUEFUSCIKZmkKCiMgc2V0IFBBVEggc28gaXQgaW5jbHVkZXMgdXNlcidzIHByaXZhdGUgYmluIGlmIGl0IGV4aXN0cwppZiBbIC1kICIkSE9NRS8ubG9jYWwvYmluIiBdIDsgdGhlbgogICAgUEFUSD0iJEhPTUUvLmxvY2FsL2JpbjokUEFUSCIKZmkK
content|/etc/skel/.bash_logout|IyB+Ly5iYXNoX2xvZ291dDogZXhlY3V0ZWQgYnkgYmFzaCgxKSB3aGVuIGxvZ2luIHNoZWxsIGV4aXRzLgoKIyB3aGVuIGxlYXZpbmcgdGhlIGNvbnNvbGUgY2xlYXIgdGhlIHNjcmVlbiB0byBpbmNyZWFzZSBwcml2YWN5CgppZiBbICIkU0hMVkwiID0gMSBdOyB0aGVuCiAgICBbIC14IC91c3IvYmluL2NsZWFyX2NvbnNvbGUgXSAmJiAvdXNyL2Jpbi9jbGVhcl9jb25zb2xlIC1xCmZpCg==
content|/etc/os-release|UFJFVFRZX05BTUU9IkRlYmlhbiBHTlUvTGludXggMTMgKHRyaXhpZSkiCk5BTUU9IkRlYmlhbiBHTlUvTGludXgiClZFUlNJT05fSUQ9IjEzIgpWRVJTSU9OPSIxMyAodHJpeGllKSIKVkVSU0lPTl9DT0RFTkFNRT10cml4aWUKREVCSUFOX1ZFUlNJT05fRlVMTD0xMy44CklEPWRlYmlhbgpIT01FX1VSTD0iaHR0cHM6Ly93d3cuZGViaWFuLm9yZy8iClNVUFBPUlRfVVJMPSJodHRwczovL3d3dy5kZWJpYW4ub3JnL3N1cHBvcnQiCkJVR19SRVBPUlRfVVJMPSJodHRwczovL2J1Z3MuZGViaWFuLm9yZy8iCg==
content|/usr/lib/os-release|UFJFVFRZX05BTUU9IkRlYmlhbiBHTlUvTGludXggMTMgKHRyaXhpZSkiCk5BTUU9IkRlYmlhbiBHTlUvTGludXgiClZFUlNJT05fSUQ9IjEzIgpWRVJTSU9OPSIxMyAodHJpeGllKSIKVkVSU0lPTl9DT0RFTkFNRT10cml4aWUKREVCSUFOX1ZFUlNJT05fRlVMTD0xMy44CklEPWRlYmlhbgpIT01FX1VSTD0iaHR0cHM6Ly93d3cuZGViaWFuLm9yZy8iClNVUFBPUlRfVVJMPSJodHRwczovL3d3dy5kZWJpYW4ub3JnL3N1cHBvcnQiCkJVR19SRVBPUlRfVVJMPSJodHRwczovL2J1Z3MuZGViaWFuLm9yZy8iCg==
content|/etc/debian_version|MTMuOAo=
content|/etc/issue|RGViaWFuIEdOVS9MaW51eCAxMyBcbiBcbAoK
content|/etc/motd|ClRoZSBwcm9ncmFtcyBpbmNsdWRlZCB3aXRoIHRoZSBEZWJpYW4gR05VL0xpbnV4IHN5c3RlbSBhcmUgZnJlZSBzb2Z0d2FyZTsKdGhlIGV4YWN0IGRpc3RyaWJ1dGlvbiB0ZXJtcyBmb3IgZWFjaCBwcm9ncmFtIGFyZSBkZXNjcmliZWQgaW4gdGhlCmluZGl2aWR1YWwgZmlsZXMgaW4gL3Vzci9zaGFyZS9kb2MvKi9jb3B5cmlnaHQuCgpEZWJpYW4gR05VL0xpbnV4IGNvbWVzIHdpdGggQUJTT0xVVEVMWSBOTyBXQVJSQU5UWSwgdG8gdGhlIGV4dGVudApwZXJtaXR0ZWQgYnkgYXBwbGljYWJsZSBsYXcuCg==
content|/etc/passwd|cm9vdDp4OjA6MDpyb290Oi9yb290Oi9iaW4vYmFzaApkYWVtb246eDoxOjE6ZGFlbW9uOi91c3Ivc2JpbjovdXNyL3NiaW4vbm9sb2dpbgpiaW46eDoyOjI6YmluOi9iaW46L3Vzci9zYmluL25vbG9naW4Kc3lzOng6MzozOnN5czovZGV2Oi91c3Ivc2Jpbi9ub2xvZ2luCnN5bmM6eDo0OjY1NTM0OnN5bmM6L2JpbjovYmluL3N5bmMKZ2FtZXM6eDo1OjYwOmdhbWVzOi91c3IvZ2FtZXM6L3Vzci9zYmluL25vbG9naW4KbWFuOng6NjoxMjptYW46L3Zhci9jYWNoZS9tYW46L3Vzci9zYmluL25vbG9naW4KbHA6eDo3Ojc6bHA6L3Zhci9zcG9vbC9scGQ6L3Vzci9zYmluL25vbG9naW4KbWFpbDp4Ojg6ODptYWlsOi92YXIvbWFpbDovdXNyL3NiaW4vbm9sb2dpbgpuZXdzOng6OTo5Om5ld3M6L3Zhci9zcG9vbC9uZXdzOi91c3Ivc2Jpbi9ub2xvZ2luCnV1Y3A6eDoxMDoxMDp1dWNwOi92YXIvc3Bvb2wvdXVjcDovdXNyL3NiaW4vbm9sb2dpbgpwcm94eTp4OjEzOjEzOnByb3h5Oi9iaW46L3Vzci9zYmluL25vbG9naW4Kd3d3LWRhdGE6eDozMzozMzp3d3ctZGF0YTovdmFyL3d3dzovdXNyL3NiaW4vbm9sb2dpbgpiYWNrdXA6eDozNDozNDpiYWNrdXA6L3Zhci9iYWNrdXBzOi91c3Ivc2Jpbi9ub2xvZ2luCmxpc3Q6eDozODozODpNYWlsaW5nIExpc3QgTWFuYWdlcjovdmFyL2xpc3Q6L3Vzci9zYmluL25vbG9naW4KaXJjOng6Mzk6Mzk6aXJjZDovcnVuL2lyY2Q6L3Vzci9zYmluL25vbG9naW4KX2FwdDp4OjQyOjY1NTM0Ojovbm9uZXhpc3RlbnQ6L3Vzci9zYmluL25vbG9naW4Kbm9ib2R5Ong6NjU1MzQ6NjU1MzQ6bm9ib2R5Oi9ub25leGlzdGVudDovdXNyL3NiaW4vbm9sb2dpbgo=
content|/etc/group|cm9vdDp4OjA6CmRhZW1vbjp4OjE6CmJpbjp4OjI6CnN5czp4OjM6CmFkbTp4OjQ6CnR0eTp4OjU6CmRpc2s6eDo2OgpscDp4Ojc6Cm1haWw6eDo4OgpuZXdzOng6OToKdXVjcDp4OjEwOgptYW46eDoxMjoKcHJveHk6eDoxMzoKa21lbTp4OjE1OgpkaWFsb3V0Ong6MjA6CmZheDp4OjIxOgp2b2ljZTp4OjIyOgpjZHJvbTp4OjI0OgpmbG9wcHk6eDoyNToKdGFwZTp4OjI2OgpzdWRvOng6Mjc6CmF1ZGlvOng6Mjk6CmRpcDp4OjMwOgp3d3ctZGF0YTp4OjMzOgpiYWNrdXA6eDozNDoKb3BlcmF0b3I6eDozNzoKbGlzdDp4OjM4OgppcmM6eDozOToKc3JjOng6NDA6CnNoYWRvdzp4OjQyOgp1dG1wOng6NDM6CnZpZGVvOng6NDQ6CnNhc2w6eDo0NToKcGx1Z2Rldjp4OjQ2OgpzdGFmZjp4OjUwOgpnYW1lczp4OjYwOgp1c2Vyczp4OjEwMDoKbm9ncm91cDp4OjY1NTM0Ogo=
[exit 0]
```

## `docker run --rm -v /work/inputs:/in:ro --entrypoint sh golang:1.27-alpine /in/list-files.sh`

```text
entry|/|drwxr-xr-x|root|root|4096|1798851935|1|
entry|/bin|drwxr-xr-x|root|root|4096|1797335056|2|
entry|/dev|drwxr-xr-x|root|root|340|1798851935|5|
entry|/etc|drwxr-xr-x|root|root|4096|1798851934|1|
entry|/go|drwxrwxrwt|root|root|4096|1797388492|4|
entry|/home|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/in|drwxr-xr-x|root|root|4096|1798851897|2|
entry|/lib|drwxr-xr-x|root|root|4096|1797335055|1|
entry|/media|drwxr-xr-x|root|root|4096|1797335055|5|
entry|/mnt|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/opt|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/proc|dr-xr-xr-x|root|root|0|1798851935|194|
entry|/root|drwx------|root|root|4096|1797335055|2|
entry|/run|drwxr-xr-x|root|root|4096|1797335055|3|
entry|/sbin|drwxr-xr-x|root|root|4096|1797335056|2|
entry|/srv|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/sys|dr-xr-xr-x|root|root|0|1798851935|12|
entry|/tmp|drwxrwxrwt|root|root|4096|1797335055|2|
entry|/usr|drwxr-xr-x|root|root|4096|1796421087|1|
entry|/var|drwxr-xr-x|root|root|4096|1797335055|1|
entry|/etc|drwxr-xr-x|root|root|4096|1798851934|1|
entry|/etc/alpine-release|-rw-r--r--|root|root|7|1797334965|1|
entry|/etc/apk|drwxr-xr-x|root|root|4096|1797388484|1|
entry|/etc/busybox-paths.d|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/ca-certificates|drwxr-xr-x|root|root|4096|1797388484|3|
entry|/etc/ca-certificates.conf|-rw-r--r--|root|root|4784|1792509150|1|
entry|/etc/crontabs|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/fstab|-rw-r--r--|root|root|89|1795976648|1|
entry|/etc/group|-rw-r--r--|root|root|523|1795976648|1|
entry|/etc/inittab|-rw-r--r--|root|root|570|1795976648|1|
entry|/etc/issue|-rw-r--r--|root|root|51|1797334965|1|
entry|/etc/logrotate.d|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/modprobe.d|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/modules|-rw-r--r--|root|root|15|1795976648|1|
entry|/etc/modules-load.d|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/motd|-rw-r--r--|root|root|284|1795976648|1|
entry|/etc/mtab|lrwxrwxrwx|root|root|12|1798851934|1|/proc/mounts
entry|/etc/network|drwxr-xr-x|root|root|4096|1797335055|8|
entry|/etc/nsswitch.conf|-rw-r--r--|root|root|205|1795976648|1|
entry|/etc/opt|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/os-release|lrwxrwxrwx|root|root|21|1797335055|1|../usr/lib/os-release
entry|/etc/passwd|-rw-r--r--|root|root|702|1795976648|1|
entry|/etc/periodic|drwxr-xr-x|root|root|4096|1797335055|7|
entry|/etc/profile|-rw-r--r--|root|root|547|1795976648|1|
entry|/etc/profile.d|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/protocols|-rw-r--r--|root|root|3144|1795976648|1|
entry|/etc/secfixes.d|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/securetty|-rw-r--r--|root|root|156|1796118733|1|
entry|/etc/services|-rw-r--r--|root|root|12813|1795976648|1|
entry|/etc/shadow|-rw-r-----|root|shadow|260|1797335056|1|
entry|/etc/shells|-rw-r--r--|root|root|38|1795976648|1|
entry|/etc/ssl|drwxr-xr-x|root|root|4096|1797335055|1|
entry|/etc/ssl1.1|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/sysctl.conf|-rw-r--r--|root|root|53|1795976648|1|
entry|/etc/sysctl.d|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/udhcpc|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/tmp|drwxrwxrwt|root|root|4096|1797335055|2|
entry|/root|drwx------|root|root|4096|1797335055|2|
entry|/home|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/var|drwxr-xr-x|root|root|4096|1797335055|1|
entry|/var/cache|drwxr-xr-x|root|root|4096|1797335055|4|
entry|/var/empty|dr-xr-xr-x|root|root|4096|1797335055|2|
entry|/var/lib|drwxr-xr-x|root|root|4096|1797335055|3|
entry|/var/local|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/var/lock|lrwxrwxrwx|root|root|11|1797335055|1|../run/lock
entry|/var/log|drwxr-xr-x|root|root|4096|1797388483|1|
entry|/var/mail|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/var/opt|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/var/run|lrwxrwxrwx|root|root|6|1797335055|1|../run
entry|/var/spool|drwxr-xr-x|root|root|4096|1797335055|3|
entry|/var/tmp|drwxrwxrwt|root|root|4096|1797335055|2|
entry|/usr|drwxr-xr-x|root|root|4096|1796421087|1|
entry|/usr/bin|drwxr-xr-x|root|root|4096|1797388484|1|
entry|/usr/lib|drwxr-xr-x|root|root|4096|1797335055|6|
entry|/usr/local|drwxr-xr-x|root|root|4096|1796421087|1|
entry|/usr/sbin|drwxr-xr-x|root|root|4096|1797388484|1|
entry|/usr/share|drwxr-xr-x|root|root|4096|1797388484|1|
entry|/usr/local/bin|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/run|drwxr-xr-x|root|root|4096|1797335055|3|
entry|/run/lock|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/run/lock|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/var/cache|drwxr-xr-x|root|root|4096|1797335055|4|
entry|/var/cache/apk|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/var/cache/misc|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/var/run|lrwxrwxrwx|root|root|6|1797335055|1|../run
entry|/etc/profile.d|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/profile.d/20locale.sh|-rw-r--r--|root|root|97|1795976648|1|
entry|/etc/profile.d/README|-rw-r--r--|root|root|249|1795976648|1|
entry|/etc/profile.d/color_prompt.sh.disabled|-rw-r--r--|root|root|447|1795976648|1|
entry|/usr/local|drwxr-xr-x|root|root|4096|1796421087|1|
entry|/usr/local/bin|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/usr/local/go|drwxr-xr-x|root|root|4096|1796421087|10|
entry|/usr/local/lib|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/usr/local/share|drwxr-xr-x|root|root|4096|1797388484|1|
entry|/opt|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/srv|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/go|drwxrwxrwt|root|root|4096|1797388492|4|
entry|/go/bin|drwxrwxrwt|root|root|4096|1797388492|2|
entry|/go/src|drwxrwxrwt|root|root|4096|1797388492|2|
entry|/go/bin|drwxrwxrwt|root|root|4096|1797388492|2|
entry|/go/src|drwxrwxrwt|root|root|4096|1797388492|2|
content|/etc/os-release|TkFNRT0iQWxwaW5lIExpbnV4IgpJRD1hbHBpbmUKVkVSU0lPTl9JRD0zLjI1LjEKUFJFVFRZX05BTUU9IkFscGluZSBMaW51eCB2My4yNSIKSE9NRV9VUkw9Imh0dHBzOi8vYWxwaW5lbGludXgub3JnLyIKQlVHX1JFUE9SVF9VUkw9Imh0dHBzOi8vZ2l0bGFiLmFscGluZWxpbnV4Lm9yZy9hbHBpbmUvYXBvcnRzLy0vaXNzdWVzIgo=
content|/usr/lib/os-release|TkFNRT0iQWxwaW5lIExpbnV4IgpJRD1hbHBpbmUKVkVSU0lPTl9JRD0zLjI1LjEKUFJFVFRZX05BTUU9IkFscGluZSBMaW51eCB2My4yNSIKSE9NRV9VUkw9Imh0dHBzOi8vYWxwaW5lbGludXgub3JnLyIKQlVHX1JFUE9SVF9VUkw9Imh0dHBzOi8vZ2l0bGFiLmFscGluZWxpbnV4Lm9yZy9hbHBpbmUvYXBvcnRzLy0vaXNzdWVzIgo=
content|/etc/alpine-release|My4yNS4xCg==
content|/etc/issue|V2VsY29tZSB0byBBbHBpbmUgTGludXggMy4yNQpLZXJuZWwgXHIgb24gXG0gKFxsKQoK
content|/etc/motd|V2VsY29tZSB0byBBbHBpbmUhCgpUaGUgQWxwaW5lIFdpa2kgY29udGFpbnMgYSBsYXJnZSBhbW91bnQgb2YgaG93LXRvIGd1aWRlcyBhbmQgZ2VuZXJhbAppbmZvcm1hdGlvbiBhYm91dCBhZG1pbmlzdHJhdGluZyBBbHBpbmUgc3lzdGVtcy4KU2VlIDxodHRwczovL3dpa2kuYWxwaW5lbGludXgub3JnLz4uCgpZb3UgY2FuIHNldHVwIHRoZSBzeXN0ZW0gd2l0aCB0aGUgY29tbWFuZDogc2V0dXAtYWxwaW5lCgpZb3UgbWF5IGNoYW5nZSB0aGlzIG1lc3NhZ2UgYnkgZWRpdGluZyAvZXRjL21vdGQuCgo=
content|/etc/passwd|cm9vdDp4OjA6MDpyb290Oi9yb290Oi9iaW4vc2gKYmluOng6MToxOmJpbjovYmluOi9zYmluL25vbG9naW4KZGFlbW9uOng6MjoyOmRhZW1vbjovc2Jpbjovc2Jpbi9ub2xvZ2luCmxwOng6NDo3OmxwOi92YXIvc3Bvb2wvbHBkOi9zYmluL25vbG9naW4Kc3luYzp4OjU6MDpzeW5jOi9zYmluOi9iaW4vc3luYwpzaHV0ZG93bjp4OjY6MDpzaHV0ZG93bjovc2Jpbjovc2Jpbi9zaHV0ZG93bgpoYWx0Ong6NzowOmhhbHQ6L3NiaW46L3NiaW4vaGFsdAptYWlsOng6ODoxMjptYWlsOi92YXIvbWFpbDovc2Jpbi9ub2xvZ2luCm5ld3M6eDo5OjEzOm5ld3M6L3Vzci9saWIvbmV3czovc2Jpbi9ub2xvZ2luCnV1Y3A6eDoxMDoxNDp1dWNwOi92YXIvc3Bvb2wvdXVjcHB1YmxpYzovc2Jpbi9ub2xvZ2luCmNyb246eDoxNjoxNjpjcm9uOi92YXIvc3Bvb2wvY3Jvbjovc2Jpbi9ub2xvZ2luCmZ0cDp4OjIxOjIxOjovdmFyL2xpYi9mdHA6L3NiaW4vbm9sb2dpbgpzc2hkOng6MjI6MjI6c3NoZDovZGV2L251bGw6L3NiaW4vbm9sb2dpbgpnYW1lczp4OjM1OjM1OmdhbWVzOi91c3IvZ2FtZXM6L3NiaW4vbm9sb2dpbgpudHA6eDoxMjM6MTIzOk5UUDovdmFyL2VtcHR5Oi9zYmluL25vbG9naW4KZ3Vlc3Q6eDo0MDU6MTAwOmd1ZXN0Oi9kZXYvbnVsbDovc2Jpbi9ub2xvZ2luCm5vYm9keTp4OjY1NTM0OjY1NTM0Om5vYm9keTovOi9zYmluL25vbG9naW4K
content|/etc/group|cm9vdDp4OjA6cm9vdApiaW46eDoxOnJvb3QsYmluLGRhZW1vbgpkYWVtb246eDoyOnJvb3QsYmluLGRhZW1vbgpzeXM6eDozOnJvb3QsYmluCmFkbTp4OjQ6cm9vdCxkYWVtb24KdHR5Ong6NToKZGlzazp4OjY6cm9vdApscDp4Ojc6bHAKa21lbTp4Ojk6CndoZWVsOng6MTA6cm9vdApmbG9wcHk6eDoxMTpyb290Cm1haWw6eDoxMjptYWlsCm5ld3M6eDoxMzpuZXdzCnV1Y3A6eDoxNDp1dWNwCmNyb246eDoxNjpjcm9uCmF1ZGlvOng6MTg6CmNkcm9tOng6MTk6CmRpYWxvdXQ6eDoyMDpyb290CmZ0cDp4OjIxOgpzc2hkOng6MjI6CmlucHV0Ong6MjM6CnRhcGU6eDoyNjpyb290CnZpZGVvOng6Mjc6cm9vdApuZXRkZXY6eDoyODoKcmVuZGVyOng6Mjk6Cmt2bTp4OjM0Omt2bQpnYW1lczp4OjM1OgpzaGFkb3c6eDo0MjoKd3d3LWRhdGE6eDo4MjoKdXNlcnM6eDoxMDA6Z2FtZXMKbnRwOng6MTIzOgphYnVpbGQ6eDozMDA6CnV0bXA6eDo0MDY6CnBpbmc6eDo5OTk6Cm5vZ3JvdXA6eDo2NTUzMzoKbm9ib2R5Ong6NjU1MzQ6Cg==
[exit 0]
```

## `docker run --rm -v /work/inputs:/in:ro --entrypoint sh node:24-alpine /in/commands.sh`

```text
[ [[ acpid add-shell addgroup adduser adjtimex apk arch arp arping ash awk base64 basename bbconfig bc beep blkdiscard blkid blockdev brctl bunzip2 busybox bzcat bzip2 cal cat chattr chgrp chmod chown chpasswd chroot chvt cksum clear cmp comm corepack cp cpio crond crontab cryptpw cttyhack cut date dc dd deallocvt delgroup deluser depmod df diff dirname dmesg dnsdomainname docker-entrypoint.sh dos2unix du dumpkmap echo egrep eject env ether-wake expand expr factor fallocate false fatattr fbset fbsplash fdflush fdisk fgrep find findfs flock fold free fsck fstrim fsync fuser getconf getent getopt getty grep groups gunzip gzip halt hd head hexdump hostid hostname hwclock iconv id ifconfig ifdown ifenslave ifup init inotifyd insmod install ionice iostat ip ipaddr ipcalc ipcrm ipcs iplink ipneigh iproute iprule iptunnel kbd_mode kill killall killall5 klogd last ldconfig ldd less link linux32 linux64 ln loadfont loadkmap logger login logread losetup ls lsattr lsblk lsmod lsof lsusb lzcat lzma lzop lzopcat makemime md5sum mdev mesg microcom mkdir mkdosfs mkfifo mkfs.vfat mknod mkpasswd mkswap mktemp modinfo modprobe more mount mountpoint mpstat mv nameif nanddump nandwrite nbd-client nc netstat nice nl nmeter node nodejs nohup nologin npm nproc npx nsenter nslookup ntpd od openvt partprobe passwd paste pgrep pidof pinentry ping ping6 pipe_progress pivot_root pkill pmap poweroff printenv printf ps pscan pstree pwd pwdx raidautorun rdate rdev readahead readlink realpath reboot reformime remove-shell renice reset resize rev rfkill rm rmdir rmmod route run-parts scanelf sed sendmail seq setconsole setfont setkeycodes setlogcons setpriv setserial setsid sh sha1sum sha256sum sha384sum sha3sum sha512sum showkey shred shuf slattach sleep sort split ssl_client stat strings stty su sum swapoff swapon switch_root sync sysctl syslogd tac tail tar tee test time timeout top touch tr traceroute traceroute6 tree true truncate tty ttysize tunctl udhcpc udhcpc6 umount uname unexpand uniq unix2dos unlink unlzma unlzop unshare unxz unzip uptime usleep uudecode uuencode uuidgen vconfig vi vlock vmstat volname watch watchdog wc wget which who whoami whois xargs xxd xzcat yarn yarnpkg yes zcat zcip
[exit 0]
```

## `docker run --rm -v /work/inputs:/in:ro --entrypoint sh node:24-slim /in/commands.sh`

```text
[ add-shell addgroup addpart adduser agetty apt apt-cache apt-cdrom apt-config apt-get apt-key apt-mark arch awk b2sum badblocks base32 base64 basename basenc bash bashbug blkdiscard blkid blkzone blockdev captoinfo cat chage chattr chcon chcpu chfn chgpasswd chgrp chmem chmod choom chown chpasswd chroot chrt chsh cksum clear clear_console cmp comm corepack cp cpgr cppw csplit ctrlaltdel cut dash date dd deb-systemd-helper deb-systemd-invoke debconf debconf-apt-progress debconf-communicate debconf-copydb debconf-escape debconf-set-selections debconf-show debugfs delgroup delpart deluser df diff diff3 dir dircolors dirname dmesg dnsdomainname docker-entrypoint.sh domainname dpkg dpkg-deb dpkg-divert dpkg-fsys-usrunmess dpkg-maintscript-helper dpkg-preconfigure dpkg-query dpkg-realpath dpkg-reconfigure dpkg-split dpkg-statoverride dpkg-trigger du dumpe2fs e2freefrag e2fsck e2image e2label e2mmpstatus e2scrub e2scrub_all e2undo e4crypt e4defrag echo egrep env expand expiry expr factor faillock faillog fallocate false fgrep filefrag fincore find findfs findmnt flock fmt fold fsck fsck.cramfs fsck.ext2 fsck.ext3 fsck.ext4 fsck.minix fsfreeze fstab-decode fstrim getconf getent getopt getty gpasswd gpgv grep groupadd groupdel groupmems groupmod groups grpck grpconv grpunconv gunzip gzexe gzip hardlink head hostid hostname hwclock i386 iconv iconvconfig id infocmp infotocap install installkernel invoke-rc.d ionice ipcmk ipcrm ipcs ischroot isosize join killall5 last lastb lastlog ld.so ldattach ldconfig ldd link linux32 linux64 ln locale localedef logger login logname logsave losetup ls lsattr lsblk lscpu lsfd lsipc lsirq lslocks lslogins lsmem lsns mawk mcookie md5sum md5sum.textutils mesg mkdir mke2fs mkfifo mkfs mkfs.bfs mkfs.cramfs mkfs.ext2 mkfs.ext3 mkfs.ext4 mkfs.minix mkhomedir_helper mklost+found mknod mkswap mktemp more mount mountpoint mv namei nawk newgrp newusers nice nisdomainname nl node nodejs nohup nologin npm nproc npx nsenter numfmt od pager pam-auth-update pam_getenv pam_namespace_helper pam_timestamp_check partx passwd paste pathchk perl perl5.36.0 pidof pinky pivot_root pldd policy-rc.d pr printenv printf prlimit ptx pwck pwconv pwd pwhistory_helper pwunconv rbash readlink readprofile realpath remove-shell rename.ul renice reset resize2fs resizepart rev rgrep rm rmdir rmt rmt-tar rtcwake run-parts runcon runuser savelog script scriptlive scriptreplay sdiff sed seq service setarch setpriv setsid setterm sg sh sha1sum sha224sum sha256sum sha384sum sha512sum shadowconfig shred shuf sleep sort split start-stop-daemon stat stdbuf stty su sulogin sum swaplabel swapoff swapon switch_root sync tabs tac tail tar tarcat taskset tee tempfile test tic timeout toe touch tput tr true truncate tset tsort tty tune2fs tzselect uclampset umount uname uncompress unexpand uniq unix_chkpwd unix_update unlink unshare update-alternatives update-passwd update-rc.d update-shells useradd userdel usermod users utmpdump vdir vigr vipw wall wc wdctl whereis which which.debianutils who whoami wipefs x86_64 xargs yarn yarnpkg yes ypdomainname zcat zcmp zdiff zdump zegrep zfgrep zforce zgrep zic zless zmore znew zramctl
[exit 0]
```

## `docker run --rm -v /work/inputs:/in:ro --entrypoint sh python:3.14-slim /in/commands.sh`

```text
[ add-shell addgroup adduser agetty apt apt-cache apt-cdrom apt-config apt-get apt-mark arch awk b2sum base32 base64 basename basenc bash bashbug blkdiscard blkid blkzone blockdev c_rehash captoinfo cat chage chcon chcpu chfn chgpasswd chgrp chmem chmod choom chown chpasswd chroot chrt chsh cksum clear clear_console cmp comm cp csplit cut dash date dd deb-systemd-helper deb-systemd-invoke debconf debconf-apt-progress debconf-communicate debconf-copydb debconf-escape debconf-set-selections debconf-show delgroup deluser df diff diff3 dir dircolors dirname dmesg dnsdomainname domainname dpkg dpkg-deb dpkg-divert dpkg-maintscript-helper dpkg-preconfigure dpkg-query dpkg-realpath dpkg-reconfigure dpkg-split dpkg-statoverride dpkg-trigger du echo egrep env expand expiry expr factor faillock fallocate false fgrep find findfs findmnt flock fmt fold fsck fsfreeze fstab-decode fstrim getconf getent getopt getty gpasswd grep groupadd groupdel groupmod groups grpck grpconv grpunconv gunzip gzexe gzip hardlink head hostid hostname i386 iconv iconvconfig id idle idle3 idle3.14 infocmp infotocap install installkernel invoke-rc.d ionice ipcmk ipcrm ipcs ischroot isosize join killall5 ld.so ldattach ldconfig ldd link linux32 linux64 ln locale localedef logger login logname losetup ls lsblk lscpu lsipc lslocks lslogins lsmem lsns mawk mcookie md5sum mkdir mkfifo mkfs mkhomedir_helper mknod mkswap mktemp more mount mountpoint mv namei nawk newgrp newusers nice nisdomainname nl nohup nologin nproc nsenter numfmt od openssl pager pam-auth-update pam_getenv pam_namespace_helper pam_timestamp_check partx passwd paste pathchk perl perl5.40.1 pidof pinky pip pip3 pip3.14 pivot_root pldd policy-rc.d pr printenv printf prlimit ptx pwck pwconv pwd pwhistory_helper pwunconv pydoc pydoc3 pydoc3.14 python python-config python3 python3-config python3.14 python3.14-config rbash readlink readprofile realpath remove-shell rename.ul renice reset rev rgrep rm rmdir rmt rmt-tar rtcwake run-parts runcon runuser savelog script scriptlive scriptreplay sdiff sed seq service setarch setpriv setsid setterm sg sh sha1sum sha224sum sha256sum sha384sum sha512sum shadowconfig shred shuf sleep sort split sqv start-stop-daemon stat stdbuf stty su sulogin sum swaplabel swapoff swapon switch_root sync tabs tac tail tar tarcat taskset tee tempfile test tic timeout toe touch tput tr true truncate tset tsort tty tzselect uclampset umount uname uncompress unexpand uniq unix_chkpwd unix_update unlink unshare update-alternatives update-ca-certificates update-passwd update-rc.d update-shells useradd userdel usermod users vdir vigr vipw wall wc wdctl whereis which which.debianutils who whoami wipefs x86_64 xargs yes ypdomainname zcat zcmp zdiff zdump zegrep zfgrep zforce zgrep zic zless zmore znew zramctl
[exit 0]
```

## `docker run --rm -v /work/inputs:/in:ro --entrypoint sh golang:1.27-alpine /in/commands.sh`

```text
[ [[ acpid add-shell addgroup adduser adjtimex apk arch arp arping ash awk base64 basename bbconfig bc beep blkdiscard blkid blockdev brctl bunzip2 busybox bzcat bzip2 c_rehash cal cat chattr chgrp chmod chown chpasswd chroot chvt cksum clear cmp comm cp cpio crond crontab cryptpw cttyhack cut date dc dd deallocvt delgroup deluser depmod df diff dirname dmesg dnsdomainname dos2unix du dumpkmap echo egrep eject env ether-wake expand expr factor fallocate false fatattr fbset fbsplash fdflush fdisk fgrep find findfs flock fold free fsck fstrim fsync fuser getconf getent getopt getty go gofmt grep groups gunzip gzip halt hd head hexdump hostid hostname hwclock iconv id ifconfig ifdown ifenslave ifup init inotifyd insmod install ionice iostat ip ipaddr ipcalc ipcrm ipcs iplink ipneigh iproute iprule iptunnel kbd_mode kill killall killall5 klogd last ldconfig ldd less link linux32 linux64 ln loadfont loadkmap logger login logread losetup ls lsattr lsblk lsmod lsof lsusb lzcat lzma lzop lzopcat makemime md5sum mdev mesg microcom mkdir mkdosfs mkfifo mkfs.vfat mknod mkpasswd mkswap mktemp modinfo modprobe more mount mountpoint mpstat mv nameif nanddump nandwrite nbd-client nc netstat nice nl nmeter nohup nologin nproc nsenter nslookup ntpd od openvt partprobe passwd paste pgrep pidof ping ping6 pipe_progress pivot_root pkill pmap poweroff printenv printf ps pscan pstree pwd pwdx raidautorun rdate rdev readahead readlink realpath reboot reformime remove-shell renice reset resize rev rfkill rm rmdir rmmod route run-parts scanelf sed sendmail seq setconsole setfont setkeycodes setlogcons setpriv setserial setsid sh sha1sum sha256sum sha384sum sha3sum sha512sum showkey shred shuf slattach sleep sort split ssl_client stat strings stty su sum swapoff swapon switch_root sync sysctl syslogd tac tail tar tee test time timeout top touch tr traceroute traceroute6 tree true truncate tty ttysize tunctl udhcpc udhcpc6 umount uname unexpand uniq unix2dos unlink unlzma unlzop unshare unxz unzip update-ca-certificates uptime usleep uudecode uuencode uuidgen vconfig vi vlock vmstat volname watch watchdog wc wget which who whoami whois xargs xxd xzcat yes zcat zcip
[exit 0]
```

## `for i in node:24-alpine node:24-slim python:3.14-slim golang:1.27-alpine; do echo "=== $i"; docker run --rm --entrypoint sh $i -c 'for p in ps top ping wget curl nslookup ip apk apt-get psql redis-cli node python python3 bash; do command -v $p >/dev/null || echo missing $p; done'; done`

```text
=== node:24-alpine
missing curl
missing apt-get
missing psql
missing redis-cli
missing python
missing python3
missing bash
=== node:24-slim
missing ps
missing top
missing ping
missing wget
missing curl
missing nslookup
missing ip
missing apk
missing psql
missing redis-cli
missing python
missing python3
=== python:3.14-slim
missing ps
missing top
missing ping
missing wget
missing curl
missing nslookup
missing ip
missing apk
missing psql
missing redis-cli
missing node
=== golang:1.27-alpine
missing curl
missing apt-get
missing psql
missing redis-cli
missing node
missing python
missing python3
missing bash
[exit 0]
```

## `docker run -d --name n1 node:24-alpine sleep 1000; docker run -d --name n2 node:24-slim sleep 1000; docker run -d --name n3 python:3.14-slim sleep 1000; docker run -d --name n4 golang:1.27-alpine sleep 1000`

```text
7c4e4ee0ca6bcf1eed116ba7d4fbd1e1d40a9816f920b77664fa68cd99535b3a
f232eaa003bd84f32c20e9dff07a8932016b84d975b2b00ec2083c147237fcef
d2d9d6dffe8b25c138d1e7416a242050c661d160a32c06481a196b6fccf924ff
36f719c6e96ccab3b9802477aea3474a4217ae42a078b5c0de9536606dcfb53f
[exit 0]
```

## `for i in 1 2 3 4; do docker exec n$i sh -c 'echo $0; env; id; pwd'; done`

```text
sh
NODE_VERSION=24.24.0
HOSTNAME=7c4e4ee0ca6b
YARN_VERSION=1.22.22
SHLVL=1
HOME=/root
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
PWD=/
uid=0(root) gid=0(root) groups=0(root),0(root),1(bin),2(daemon),3(sys),4(adm),6(disk),10(wheel),11(floppy),20(dialout),26(tape),27(video)
/
sh
NODE_VERSION=24.24.0
HOSTNAME=f232eaa003bd
YARN_VERSION=1.22.22
HOME=/root
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
PWD=/
uid=0(root) gid=0(root) groups=0(root)
/
sh
HOSTNAME=d2d9d6dffe8b
HOME=/root
PYTHON_SHA256=700b6544c39dab58dcde2d9358e77a3408995aa1bf9fa6eb51105432fe4e6335
PATH=/usr/local/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
LANG=C.UTF-8
PYTHON_VERSION=3.14.11
PWD=/
uid=0(root) gid=0(root) groups=0(root)
/
sh
HOSTNAME=36f719c6e96c
SHLVL=1
HOME=/root
GOTOOLCHAIN=local
PATH=/go/bin:/usr/local/go/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
GOPATH=/go
PWD=/go
GOLANG_VERSION=1.27.5
uid=0(root) gid=0(root) groups=0(root),0(root),1(bin),2(daemon),3(sys),4(adm),6(disk),10(wheel),11(floppy),20(dialout),26(tape),27(video)
/go
[exit 0]
```

## `docker exec n1 apk add --no-cache curl; docker diff n1; docker exec n1 curl --version`

```text
(1/9) Installing brotli-libs (1.2.1-r0)
(2/9) Installing c-ares (1.34.9-r0)
(3/9) Installing libunistring (1.4.2-r0)
(4/9) Installing libidn2 (2.3.8-r0)
(5/9) Installing nghttp2-libs (1.71.0-r0)
(6/9) Installing libpsl (0.21.5-r3)
(7/9) Installing zstd-libs (1.6.0-r1)
(8/9) Installing libcurl (8.24.0-r0)
(9/9) Installing curl (8.24.0-r0)
Executing busybox-1.38.0-r9.trigger
OK: 16.0 MiB in 28 packages
C /usr
C /usr/bin
A /usr/bin/wcurl
A /usr/bin/curl
C /usr/lib
A /usr/lib/libbrotlicommon.so.1
A /usr/lib/libcurl.so.4
A /usr/lib/libpsl.so.5
A /usr/lib/libunistring.so.5
A /usr/lib/libbrotlidec.so.1
A /usr/lib/libbrotlienc.so.1.2.1
A /usr/lib/libcurl.so.4.8.0
A /usr/lib/libunistring.so.5.2.1
A /usr/lib/libbrotlicommon.so.1.2.1
A /usr/lib/libnghttp2.so.14
A /usr/lib/libpsl.so.5.3.5
A /usr/lib/libcares.so.2
A /usr/lib/libzstd.so.1
A /usr/lib/libbrotlidec.so.1.2.1
A /usr/lib/libbrotlienc.so.1
A /usr/lib/libnghttp2.so.14.30.0
A /usr/lib/libcares.so.2.19.8
A /usr/lib/libidn2.so.0
A /usr/lib/libidn2.so.0.4.0
A /usr/lib/libzstd.so.1.6.0
C /var
C /var/log
C /var/log/apk.log
C /etc
C /etc/apk
C /etc/apk/world
C /lib
C /lib/apk
C /lib/apk/db
C /lib/apk/db/installed
C /lib/apk/db/scripts.tar.gz
C /lib/apk/db/triggers
curl 8.24.0 (x86_64-alpine-linux-musl) libcurl/8.24.0 OpenSSL/3.5.10 zlib/1.4 brotli/1.2.1 zstd/1.6.0 c-ares/1.34.9 libidn2/2.3.8 libpsl/0.21.5 nghttp2/1.71.0
Release-Date: 2026-12-09
Protocols: dict file ftp ftps gopher gophers http https imap imaps ipfs ipns mqtt mqtts pop3 pop3s rtsp smtp smtps telnet tftp ws wss
Features: alt-svc AsynchDNS brotli HSTS HTTP2 HTTPS-proxy IDN IPv6 Largefile libz PSL SSL threadsafe UnixSockets zstd
[exit 0]
```

## `docker exec n4 apk add --no-cache curl; docker diff n4`

```text
(1/9) Installing brotli-libs (1.2.1-r0)
(2/9) Installing c-ares (1.34.9-r0)
(3/9) Installing libunistring (1.4.2-r0)
(4/9) Installing libidn2 (2.3.8-r0)
(5/9) Installing nghttp2-libs (1.71.0-r0)
(6/9) Installing libpsl (0.21.5-r3)
(7/9) Installing zstd-libs (1.6.0-r1)
(8/9) Installing libcurl (8.24.0-r0)
(9/9) Installing curl (8.24.0-r0)
Executing busybox-1.38.0-r9.trigger
OK: 13.3 MiB in 26 packages
C /lib
C /lib/apk
C /lib/apk/db
C /lib/apk/db/installed
C /lib/apk/db/scripts.tar.gz
C /lib/apk/db/triggers
C /var
C /var/log
C /var/log/apk.log
C /root
A /root/.config
A /root/.config/go
A /root/.config/go/telemetry
A /root/.config/go/telemetry/local
A /root/.config/go/telemetry/local/go@go1.27.5-go1.27.5-linux-amd64-2027-01-02.v1.count
A /root/.config/go/telemetry/local/upload.token
A /root/.config/go/telemetry/local/weekends
A /root/.config/go/telemetry/upload
C /etc
C /etc/apk
C /etc/apk/world
C /usr
C /usr/bin
A /usr/bin/wcurl
A /usr/bin/curl
C /usr/lib
A /usr/lib/libbrotlicommon.so.1
A /usr/lib/libbrotlicommon.so.1.2.1
A /usr/lib/libcurl.so.4.8.0
A /usr/lib/libnghttp2.so.14.30.0
A /usr/lib/libbrotlidec.so.1
A /usr/lib/libbrotlidec.so.1.2.1
A /usr/lib/libnghttp2.so.14
A /usr/lib/libzstd.so.1
A /usr/lib/libbrotlienc.so.1
A /usr/lib/libunistring.so.5.2.1
A /usr/lib/libcares.so.2.19.8
A /usr/lib/libidn2.so.0.4.0
A /usr/lib/libpsl.so.5
A /usr/lib/libzstd.so.1.6.0
A /usr/lib/libbrotlienc.so.1.2.1
A /usr/lib/libcurl.so.4
A /usr/lib/libcares.so.2
A /usr/lib/libpsl.so.5.3.5
A /usr/lib/libunistring.so.5
A /usr/lib/libidn2.so.0
[exit 0]
```

## `docker exec n1 apk add --no-cache curl`

```text
OK: 16.0 MiB in 28 packages
[exit 0]
```

## `docker exec n1 apk update`

```text
v3.25.1-148-g43f5570bc37 [https://cdn.alpinelinux.org/v3.25/main]
v3.25.1-152-gee525bf2651 [https://cdn.alpinelinux.org/v3.25/community]
OK: 28652 distinct packages available
[exit 0]
```

## `docker buildx imagetools inspect --raw node:24-alpine`

```text
{"manifests":[{"annotations":{"com.docker.official-images.bashbrew.arch":"amd64","org.opencontainers.image.base.digest":"sha256:4982316723c1242097cdb63f1362899011d8f95168da8a619a774453b7d9e1c1","org.opencontainers.image.base.name":"alpine:3.25","org.opencontainers.image.created":"2026-12-16T02:46:13Z","org.opencontainers.image.revision":"b2c4882ec26580c99b471818debd76e04aac40d7","org.opencontainers.image.source":"https:\/\/github.com\/nodejs\/docker-node.git#b2c4882ec26580c99b471818debd76e04aac40d7:24\/alpine3.25","org.opencontainers.image.url":"https:\/\/hub.docker.com\/_\/node","org.opencontainers.image.version":"24-alpine"},"digest":"sha256:315dfd2667ee8871f17e3ff68ceb3712a85c42f50356853103d1d341e7b5fb70","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"amd64","os":"linux"},"size":1720},{"annotations":{"com.docker.official-images.bashbrew.arch":"amd64","vnd.docker.reference.digest":"sha256:315dfd2667ee8871f17e3ff68ceb3712a85c42f50356853103d1d341e7b5fb70","vnd.docker.reference.type":"attestation-manifest"},"digest":"sha256:23ce4c0fe947d11d72fddcccd28428000c854a8acadef95d3e4c3c68d8225ca1","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"unknown","os":"unknown"},"size":840},{"annotations":{"com.docker.official-images.bashbrew.arch":"arm64v8","org.opencontainers.image.base.digest":"sha256:b5ac4df5e99669dffdfe70f57cf3002dc86c84de66424814811c8c035428ed4a","org.opencontainers.image.base.name":"alpine:3.25","org.opencontainers.image.created":"2026-12-16T02:47:33Z","org.opencontainers.image.revision":"b2c4882ec26580c99b471818debd76e04aac40d7","org.opencontainers.image.source":"https:\/\/github.com\/nodejs\/docker-node.git#b2c4882ec26580c99b471818debd76e04aac40d7:24\/alpine3.25","org.opencontainers.image.url":"https:\/\/hub.docker.com\/_\/node","org.opencontainers.image.version":"24-alpine"},"digest":"sha256:d113b57989a96e3d0815c7ac54fd3f86d3e65abfb60bba336fd39f9a7db1a31c","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"arm64","os":"linux","variant":"v8"},"size":1722},{"annotations":{"com.docker.official-images.bashbrew.arch":"arm64v8","vnd.docker.reference.digest":"sha256:d113b57989a96e3d0815c7ac54fd3f86d3e65abfb60bba336fd39f9a7db1a31c","vnd.docker.reference.type":"attestation-manifest"},"digest":"sha256:4a73eb51bb11eb08305881ee3c9e17c474aee9269b38415d29887d47349fcb99","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"unknown","os":"unknown"},"size":840},{"annotations":{"com.docker.official-images.bashbrew.arch":"s390x","org.opencontainers.image.base.digest":"sha256:b862f8f4429fa1278b31b19558c198f8dfa54378a4a85fbbb7ff7694406f7d78","org.opencontainers.image.base.name":"alpine:3.25","org.opencontainers.image.created":"2026-12-16T04:19:02Z","org.opencontainers.image.revision":"b2c4882ec26580c99b471818debd76e04aac40d7","org.opencontainers.image.source":"https:\/\/github.com\/nodejs\/docker-node.git#b2c4882ec26580c99b471818debd76e04aac40d7:24\/alpine3.25","org.opencontainers.image.url":"https:\/\/hub.docker.com\/_\/node","org.opencontainers.image.version":"24-alpine"},"digest":"sha256:074f05600235c9c983972210b59ba15dcba4154d0013dcbb3e7c96fb0e1d0537","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"s390x","os":"linux"},"size":1720},{"annotations":{"com.docker.official-images.bashbrew.arch":"s390x","vnd.docker.reference.digest":"sha256:074f05600235c9c983972210b59ba15dcba4154d0013dcbb3e7c96fb0e1d0537","vnd.docker.reference.type":"attestation-manifest"},"digest":"sha256:78e58ce21c836ec6c5344cb0789888cbaef06c0f37a6270ac02a66ed4e93e83c","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"unknown","os":"unknown"},"size":840}],"mediaType":"application\/vnd.oci.image.index.v1+json","schemaVersion":2}
[exit 0]
```

## `docker buildx imagetools inspect --raw node:24-slim`

```text
{"manifests":[{"annotations":{"com.docker.official-images.bashbrew.arch":"amd64","org.opencontainers.image.base.digest":"sha256:89752e4ca018819124905ecbc6990f385c0e2aab3b7cf7ccb104d7ad3fc5ab5b","org.opencontainers.image.base.name":"debian:bookworm-slim","org.opencontainers.image.created":"2026-12-19T02:44:45Z","org.opencontainers.image.revision":"b2c4882ec26580c99b471818debd76e04aac40d7","org.opencontainers.image.source":"https:\/\/github.com\/nodejs\/docker-node.git#b2c4882ec26580c99b471818debd76e04aac40d7:24\/bookworm-slim","org.opencontainers.image.url":"https:\/\/hub.docker.com\/_\/node","org.opencontainers.image.version":"24-bookworm-slim"},"digest":"sha256:1e2a191da7ef812346099744c3eabe9206ad21fdde53e9c2f5d2eaa76aeb60e0","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"amd64","os":"linux"},"size":1929},{"annotations":{"com.docker.official-images.bashbrew.arch":"amd64","vnd.docker.reference.digest":"sha256:1e2a191da7ef812346099744c3eabe9206ad21fdde53e9c2f5d2eaa76aeb60e0","vnd.docker.reference.type":"attestation-manifest"},"digest":"sha256:4d4ffd7c78414c3018624f8b47ec8b89465cf2a49a53a1c76f9a46d717d8c514","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"unknown","os":"unknown"},"size":841},{"annotations":{"com.docker.official-images.bashbrew.arch":"arm64v8","org.opencontainers.image.base.digest":"sha256:898b9f95fe67a02cfcc6bf94ad4876c4294e434edc9052e858cb430c2af40ec5","org.opencontainers.image.base.name":"debian:bookworm-slim","org.opencontainers.image.created":"2026-12-19T02:48:58Z","org.opencontainers.image.revision":"b2c4882ec26580c99b471818debd76e04aac40d7","org.opencontainers.image.source":"https:\/\/github.com\/nodejs\/docker-node.git#b2c4882ec26580c99b471818debd76e04aac40d7:24\/bookworm-slim","org.opencontainers.image.url":"https:\/\/hub.docker.com\/_\/node","org.opencontainers.image.version":"24-bookworm-slim"},"digest":"sha256:d7c0d0e26a08caae4633b9be54935402065f0fa12746fbeabc4ce59a2e19c365","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"arm64","os":"linux","variant":"v8"},"size":1931},{"annotations":{"com.docker.official-images.bashbrew.arch":"arm64v8","vnd.docker.reference.digest":"sha256:d7c0d0e26a08caae4633b9be54935402065f0fa12746fbeabc4ce59a2e19c365","vnd.docker.reference.type":"attestation-manifest"},"digest":"sha256:5a6470cb27f6c751b37809dbbfeaa584a67edf15c421b0d4570ddfae22e8b6c0","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"unknown","os":"unknown"},"size":841},{"annotations":{"com.docker.official-images.bashbrew.arch":"ppc64le","org.opencontainers.image.base.digest":"sha256:aee73559c440cc12146afa8869036a29dbff0fa5bfdef531f823e872d44d7a08","org.opencontainers.image.base.name":"debian:bookworm-slim","org.opencontainers.image.created":"2026-12-19T04:55:44Z","org.opencontainers.image.revision":"b2c4882ec26580c99b471818debd76e04aac40d7","org.opencontainers.image.source":"https:\/\/github.com\/nodejs\/docker-node.git#b2c4882ec26580c99b471818debd76e04aac40d7:24\/bookworm-slim","org.opencontainers.image.url":"https:\/\/hub.docker.com\/_\/node","org.opencontainers.image.version":"24-bookworm-slim"},"digest":"sha256:ae049bd179e519790e89ef9bf9bef00034e2be3137ca96a903634c9489860943","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"ppc64le","os":"linux"},"size":1931},{"annotations":{"com.docker.official-images.bashbrew.arch":"ppc64le","vnd.docker.reference.digest":"sha256:ae049bd179e519790e89ef9bf9bef00034e2be3137ca96a903634c9489860943","vnd.docker.reference.type":"attestation-manifest"},"digest":"sha256:ddf587246af90045391230e89f0f2a6ed723bd437766f36250e30bdccb6a5c81","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"unknown","os":"unknown"},"size":841}],"mediaType":"application\/vnd.oci.image.index.v1+json","schemaVersion":2}
[exit 0]
```

## `docker buildx imagetools inspect --raw python:3.14-slim`

```text
{"manifests":[{"annotations":{"com.docker.official-images.bashbrew.arch":"amd64","org.opencontainers.image.base.digest":"sha256:110eb7328fd5fe79e6ffe98b9049db1d444f645f6978f5b3575aefdf998d4dea","org.opencontainers.image.base.name":"debian:trixie-slim","org.opencontainers.image.created":"2026-12-19T02:55:22Z","org.opencontainers.image.revision":"9992a90f27bad0eb30bbcacb184aecd202fcb699","org.opencontainers.image.source":"https:\/\/github.com\/docker-library\/python.git#9992a90f27bad0eb30bbcacb184aecd202fcb699:3.14\/slim-trixie","org.opencontainers.image.url":"https:\/\/hub.docker.com\/_\/python","org.opencontainers.image.version":"3.14.11-slim-trixie"},"digest":"sha256:8548aabd3961a19911cca28aabb3791b9301a018a99af27e5105b49db1b15b12","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"amd64","os":"linux"},"size":1746},{"annotations":{"com.docker.official-images.bashbrew.arch":"amd64","vnd.docker.reference.digest":"sha256:8548aabd3961a19911cca28aabb3791b9301a018a99af27e5105b49db1b15b12","vnd.docker.reference.type":"attestation-manifest"},"digest":"sha256:c3cdc3bdf93e349410502e9e1b4f112ab50c7afb34556722b10d3163080533e8","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"unknown","os":"unknown"},"size":841},{"annotations":{"com.docker.official-images.bashbrew.arch":"arm32v5","org.opencontainers.image.base.digest":"sha256:cec6ce49e276cc628ed46204c412861bcaf6afdd15148422f221770441ae02de","org.opencontainers.image.base.name":"debian:trixie-slim","org.opencontainers.image.created":"2026-12-19T02:52:37Z","org.opencontainers.image.revision":"9992a90f27bad0eb30bbcacb184aecd202fcb699","org.opencontainers.image.source":"https:\/\/github.com\/docker-library\/python.git#9992a90f27bad0eb30bbcacb184aecd202fcb699:3.14\/slim-trixie","org.opencontainers.image.url":"https:\/\/hub.docker.com\/_\/python","org.opencontainers.image.version":"3.14.11-slim-trixie"},"digest":"sha256:2d2026f64de41210dea2673470c1cf12f5596aa7104c4a7a08cde1fbaab3c2b7","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"arm","os":"linux","variant":"v5"},"size":1748},{"annotations":{"com.docker.official-images.bashbrew.arch":"arm32v5","vnd.docker.reference.digest":"sha256:2d2026f64de41210dea2673470c1cf12f5596aa7104c4a7a08cde1fbaab3c2b7","vnd.docker.reference.type":"attestation-manifest"},"digest":"sha256:653fd3acd1cabb894e169c0762f3ad91ac77ea59955806dffbe62984ca8eea0c","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"unknown","os":"unknown"},"size":841},{"annotations":{"com.docker.official-images.bashbrew.arch":"arm32v7","org.opencontainers.image.base.digest":"sha256:81b0fac16f2f42607cc84e1c6d7523921702862e6d87940e3bcdde606c740ab1","org.opencontainers.image.base.name":"debian:trixie-slim","org.opencontainers.image.created":"2026-12-19T03:35:00Z","org.opencontainers.image.revision":"9992a90f27bad0eb30bbcacb184aecd202fcb699","org.opencontainers.image.source":"https:\/\/github.com\/docker-library\/python.git#9992a90f27bad0eb30bbcacb184aecd202fcb699:3.14\/slim-trixie","org.opencontainers.image.url":"https:\/\/hub.docker.com\/_\/python","org.opencontainers.image.version":"3.14.11-slim-trixie"},"digest":"sha256:1f51f6605c129bc67228e44da6bc13b6d1a438fb9e3d6c7c66928d8730849316","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"arm","os":"linux","variant":"v7"},"size":1748},{"annotations":{"com.docker.official-images.bashbrew.arch":"arm32v7","vnd.docker.reference.digest":"sha256:1f51f6605c129bc67228e44da6bc13b6d1a438fb9e3d6c7c66928d8730849316","vnd.docker.reference.type":"attestation-manifest"},"digest":"sha256:a30be4eaf41386f92e7f85c05c5d4f10c513c0f6d1d38eabf8f7102654b9da33","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"unknown","os":"unknown"},"size":841},{"annotations":{"com.docker.official-images.bashbrew.arch":"arm64v8","org.opencontainers.image.base.digest":"sha256:ce37a7687975666b0c8a9df65d81d466f03c8bc7296f4e1d36ecc5e4a592e0e7","org.opencontainers.image.base.name":"debian:trixie-slim","org.opencontainers.image.created":"2026-12-19T03:00:37Z","org.opencontainers.image.revision":"9992a90f27bad0eb30bbcacb184aecd202fcb699","org.opencontainers.image.source":"https:\/\/github.com\/docker-library\/python.git#9992a90f27bad0eb30bbcacb184aecd202fcb699:3.14\/slim-trixie","org.opencontainers.image.url":"https:\/\/hub.docker.com\/_\/python","org.opencontainers.image.version":"3.14.11-slim-trixie"},"digest":"sha256:078a9749779e596fb8de1df43eec3501f730393f537766141fddf557b376d179","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"arm64","os":"linux","variant":"v8"},"size":1748},{"annotations":{"com.docker.official-images.bashbrew.arch":"arm64v8","vnd.docker.reference.digest":"sha256:078a9749779e596fb8de1df43eec3501f730393f537766141fddf557b376d179","vnd.docker.reference.type":"attestation-manifest"},"digest":"sha256:ec9e5566824996c81eacc67a3cf69a4e7b235d9e3634a6c1b59bc388950e5c1e","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"unknown","os":"unknown"},"size":841},{"annotations":{"com.docker.official-images.bashbrew.arch":"i386","org.opencontainers.image.base.digest":"sha256:4e7ef04cc1b3a53f7c4ddfb86fdf6dee912d19213d568d45a496a7268be7d9fe","org.opencontainers.image.base.name":"debian:trixie-slim","org.opencontainers.image.created":"2026-12-19T02:50:00Z","org.opencontainers.image.revision":"9992a90f27bad0eb30bbcacb184aecd202fcb699","org.opencontainers.image.source":"https:\/\/github.com\/docker-library\/python.git#9992a90f27bad0eb30bbcacb184aecd202fcb699:3.14\/slim-trixie","org.opencontainers.image.url":"https:\/\/hub.docker.com\/_\/python","org.opencontainers.image.version":"3.14.11-slim-trixie"},"digest":"sha256:7fcbf556c6f7b90df09c8b23829c16808fb47c6ea7805db65c9e3d8415014659","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"386","os":"linux"},"size":1745},{"annotations":{"com.docker.official-images.bashbrew.arch":"i386","vnd.docker.reference.digest":"sha256:7fcbf556c6f7b90df09c8b23829c16808fb47c6ea7805db65c9e3d8415014659","vnd.docker.reference.type":"attestation-manifest"},"digest":"sha256:88b11f36915f6c9982ec750d2b0dea017857ba2cfaa5305e1a15296089746516","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"unknown","os":"unknown"},"size":841},{"annotations":{"com.docker.official-images.bashbrew.arch":"ppc64le","org.opencontainers.image.base.digest":"sha256:728b0b7791588925ed12347204ec0b6275a12abe5caf687c891668769955e1a1","org.opencontainers.image.base.name":"debian:trixie-slim","org.opencontainers.image.created":"2026-12-19T07:02:49Z","org.opencontainers.image.revision":"9992a90f27bad0eb30bbcacb184aecd202fcb699","org.opencontainers.image.source":"https:\/\/github.com\/docker-library\/python.git#9992a90f27bad0eb30bbcacb184aecd202fcb699:3.14\/slim-trixie","org.opencontainers.image.url":"https:\/\/hub.docker.com\/_\/python","org.opencontainers.image.version":"3.14.11-slim-trixie"},"digest":"sha256:a4f65bb19ed2a62e5c671873a84eca8cd9690fbcd75217b4334ed769ae60251f","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"ppc64le","os":"linux"},"size":1748},{"annotations":{"com.docker.official-images.bashbrew.arch":"ppc64le","vnd.docker.reference.digest":"sha256:a4f65bb19ed2a62e5c671873a84eca8cd9690fbcd75217b4334ed769ae60251f","vnd.docker.reference.type":"attestation-manifest"},"digest":"sha256:5f688986930e76e8f10292174e72302fd2f33e85a347d40229bb9c288070f505","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"unknown","os":"unknown"},"size":841},{"annotations":{"com.docker.official-images.bashbrew.arch":"riscv64","org.opencontainers.image.base.digest":"sha256:e80ec8948745d20aceb13c503b8d28fd213603643bba98e4911767d431584224","org.opencontainers.image.base.name":"debian:trixie-slim","org.opencontainers.image.created":"2026-12-23T11:09:42Z","org.opencontainers.image.revision":"9992a90f27bad0eb30bbcacb184aecd202fcb699","org.opencontainers.image.source":"https:\/\/github.com\/docker-library\/python.git#9992a90f27bad0eb30bbcacb184aecd202fcb699:3.14\/slim-trixie","org.opencontainers.image.url":"https:\/\/hub.docker.com\/_\/python","org.opencontainers.image.version":"3.14.11-slim-trixie"},"digest":"sha256:5ecfc291e2e86edd1047010cdef272bdcad6c053905f2e72cee62c48017c2bb3","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"riscv64","os":"linux"},"size":1748},{"annotations":{"com.docker.official-images.bashbrew.arch":"riscv64","vnd.docker.reference.digest":"sha256:5ecfc291e2e86edd1047010cdef272bdcad6c053905f2e72cee62c48017c2bb3","vnd.docker.reference.type":"attestation-manifest"},"digest":"sha256:4b86a9c6629dab833e64ce0f77f9301219a20ef508942098736f34dadf691708","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"unknown","os":"unknown"},"size":841},{"annotations":{"com.docker.official-images.bashbrew.arch":"s390x","org.opencontainers.image.base.digest":"sha256:4d9479e14aca9cef835a0001c1748edb3a25457832a0ee8a9657e04a89fa0208","org.opencontainers.image.base.name":"debian:trixie-slim","org.opencontainers.image.created":"2026-12-19T03:50:31Z","org.opencontainers.image.revision":"9992a90f27bad0eb30bbcacb184aecd202fcb699","org.opencontainers.image.source":"https:\/\/github.com\/docker-library\/python.git#9992a90f27bad0eb30bbcacb184aecd202fcb699:3.14\/slim-trixie","org.opencontainers.image.url":"https:\/\/hub.docker.com\/_\/python","org.opencontainers.image.version":"3.14.11-slim-trixie"},"digest":"sha256:c879a20b7a7ace012497ffd46c8ddce488b84a11a67dcad0324c958cd1611421","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"s390x","os":"linux"},"size":1746},{"annotations":{"com.docker.official-images.bashbrew.arch":"s390x","vnd.docker.reference.digest":"sha256:c879a20b7a7ace012497ffd46c8ddce488b84a11a67dcad0324c958cd1611421","vnd.docker.reference.type":"attestation-manifest"},"digest":"sha256:1a1288a739aee843ad4e4b7b55a22c609470d630a5ea8749a628a506d4da643d","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"unknown","os":"unknown"},"size":841}],"mediaType":"application\/vnd.oci.image.index.v1+json","schemaVersion":2}
[exit 0]
```

## `docker buildx imagetools inspect --raw golang:1.27-alpine`

```text
{"manifests":[{"annotations":{"com.docker.official-images.bashbrew.arch":"amd64","org.opencontainers.image.base.digest":"sha256:4982316723c1242097cdb63f1362899011d8f95168da8a619a774453b7d9e1c1","org.opencontainers.image.base.name":"alpine:3.25","org.opencontainers.image.created":"2026-12-16T02:34:40Z","org.opencontainers.image.revision":"6a281cfd65917e30ce60ab1398cf98e1e661c124","org.opencontainers.image.source":"https:\/\/github.com\/docker-library\/golang.git#6a281cfd65917e30ce60ab1398cf98e1e661c124:1.27\/alpine3.25","org.opencontainers.image.url":"https:\/\/hub.docker.com\/_\/golang","org.opencontainers.image.version":"1.27.5-alpine3.25"},"digest":"sha256:bb0124fdd77229d64a02467c0767f5b4f5909e3a16698c50044e5c9c972eddc5","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"amd64","os":"linux"},"size":1921},{"annotations":{"com.docker.official-images.bashbrew.arch":"amd64","vnd.docker.reference.digest":"sha256:bb0124fdd77229d64a02467c0767f5b4f5909e3a16698c50044e5c9c972eddc5","vnd.docker.reference.type":"attestation-manifest"},"digest":"sha256:43aaca290313ebd8eaef675f4521b2df7abe28d6db5dd3f8769075b10a1cfce0","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"unknown","os":"unknown"},"size":840},{"annotations":{"com.docker.official-images.bashbrew.arch":"arm32v6","org.opencontainers.image.base.digest":"sha256:8b9a409b7df58c7071168a19dd0e9f0ced02902b5c3a079b0c9c3dfc0d545dfe","org.opencontainers.image.base.name":"alpine:3.25","org.opencontainers.image.created":"2026-12-16T02:37:37Z","org.opencontainers.image.revision":"6a281cfd65917e30ce60ab1398cf98e1e661c124","org.opencontainers.image.source":"https:\/\/github.com\/docker-library\/golang.git#6a281cfd65917e30ce60ab1398cf98e1e661c124:1.27\/alpine3.25","org.opencontainers.image.url":"https:\/\/hub.docker.com\/_\/golang","org.opencontainers.image.version":"1.27.5-alpine3.25"},"digest":"sha256:fadd10a1b1f7b33382c2520d9b85d8eaf0fabf95fb8c52a964762976ddd51ac6","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"arm","os":"linux","variant":"v6"},"size":1923},{"annotations":{"com.docker.official-images.bashbrew.arch":"arm32v6","vnd.docker.reference.digest":"sha256:fadd10a1b1f7b33382c2520d9b85d8eaf0fabf95fb8c52a964762976ddd51ac6","vnd.docker.reference.type":"attestation-manifest"},"digest":"sha256:e3863e78cbe7955f236502629e84f7edbc457025f92938f518db32e98676e900","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"unknown","os":"unknown"},"size":567},{"annotations":{"com.docker.official-images.bashbrew.arch":"arm32v7","org.opencontainers.image.base.digest":"sha256:b436c30db9439eb14e01f2bc03d221ef9d0ecca4b82fa33255e84119ef9a0d29","org.opencontainers.image.base.name":"alpine:3.25","org.opencontainers.image.created":"2026-12-16T02:42:29Z","org.opencontainers.image.revision":"6a281cfd65917e30ce60ab1398cf98e1e661c124","org.opencontainers.image.source":"https:\/\/github.com\/docker-library\/golang.git#6a281cfd65917e30ce60ab1398cf98e1e661c124:1.27\/alpine3.25","org.opencontainers.image.url":"https:\/\/hub.docker.com\/_\/golang","org.opencontainers.image.version":"1.27.5-alpine3.25"},"digest":"sha256:386bf8cc4bd2b1a8277606ca3203cfe29108bf17153b8f413379db8df4a39808","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"arm","os":"linux","variant":"v7"},"size":1923},{"annotations":{"com.docker.official-images.bashbrew.arch":"arm32v7","vnd.docker.reference.digest":"sha256:386bf8cc4bd2b1a8277606ca3203cfe29108bf17153b8f413379db8df4a39808","vnd.docker.reference.type":"attestation-manifest"},"digest":"sha256:59cc4808923a76394d37c39af79c2ab00e60c6fbd0fb97ebf328273b7c05a4f0","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"unknown","os":"unknown"},"size":840},{"annotations":{"com.docker.official-images.bashbrew.arch":"arm64v8","org.opencontainers.image.base.digest":"sha256:b5ac4df5e99669dffdfe70f57cf3002dc86c84de66424814811c8c035428ed4a","org.opencontainers.image.base.name":"alpine:3.25","org.opencontainers.image.created":"2026-12-16T02:36:12Z","org.opencontainers.image.revision":"6a281cfd65917e30ce60ab1398cf98e1e661c124","org.opencontainers.image.source":"https:\/\/github.com\/docker-library\/golang.git#6a281cfd65917e30ce60ab1398cf98e1e661c124:1.27\/alpine3.25","org.opencontainers.image.url":"https:\/\/hub.docker.com\/_\/golang","org.opencontainers.image.version":"1.27.5-alpine3.25"},"digest":"sha256:03a6877afd64ab8dc5732dacba689a6a696f7463a1a71efee71fec74084025d1","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"arm64","os":"linux","variant":"v8"},"size":1923},{"annotations":{"com.docker.official-images.bashbrew.arch":"arm64v8","vnd.docker.reference.digest":"sha256:03a6877afd64ab8dc5732dacba689a6a696f7463a1a71efee71fec74084025d1","vnd.docker.reference.type":"attestation-manifest"},"digest":"sha256:595526fae1457218b5d1df181001e76fc16e071d9b982b4d0be2a6f8e5e0f539","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"unknown","os":"unknown"},"size":840},{"annotations":{"com.docker.official-images.bashbrew.arch":"i386","org.opencontainers.image.base.digest":"sha256:1a661359594e5cb6acc2e7a4197f10dd9aeb44766faca66f25a5a7432b4711b2","org.opencontainers.image.base.name":"alpine:3.25","org.opencontainers.image.created":"2026-12-16T01:29:09Z","org.opencontainers.image.revision":"6a281cfd65917e30ce60ab1398cf98e1e661c124","org.opencontainers.image.source":"https:\/\/github.com\/docker-library\/golang.git#6a281cfd65917e30ce60ab1398cf98e1e661c124:1.27\/alpine3.25","org.opencontainers.image.url":"https:\/\/hub.docker.com\/_\/golang","org.opencontainers.image.version":"1.27.5-alpine3.25"},"digest":"sha256:0ceecdbdaae44af837f745349957ff096887f7e49e34bebe1a3716d33fe72586","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"386","os":"linux"},"size":1920},{"annotations":{"com.docker.official-images.bashbrew.arch":"i386","vnd.docker.reference.digest":"sha256:0ceecdbdaae44af837f745349957ff096887f7e49e34bebe1a3716d33fe72586","vnd.docker.reference.type":"attestation-manifest"},"digest":"sha256:b2f85d67bd5fe55dd32f2b8f77bed74ec1d57ed69ebbeef8bd1e8413ddd5200a","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"unknown","os":"unknown"},"size":840},{"annotations":{"com.docker.official-images.bashbrew.arch":"ppc64le","org.opencontainers.image.base.digest":"sha256:e94d26d050d2f186ea19123caf3aebc7157f940ad61158318799371c846aade2","org.opencontainers.image.base.name":"alpine:3.25","org.opencontainers.image.created":"2026-12-16T04:19:55Z","org.opencontainers.image.revision":"6a281cfd65917e30ce60ab1398cf98e1e661c124","org.opencontainers.image.source":"https:\/\/github.com\/docker-library\/golang.git#6a281cfd65917e30ce60ab1398cf98e1e661c124:1.27\/alpine3.25","org.opencontainers.image.url":"https:\/\/hub.docker.com\/_\/golang","org.opencontainers.image.version":"1.27.5-alpine3.25"},"digest":"sha256:bb2b4ede60d6cba1778a7cd3952ffad536b49a7a4fd0fc0086cc1ed1ea4671f2","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"ppc64le","os":"linux"},"size":1923},{"annotations":{"com.docker.official-images.bashbrew.arch":"ppc64le","vnd.docker.reference.digest":"sha256:bb2b4ede60d6cba1778a7cd3952ffad536b49a7a4fd0fc0086cc1ed1ea4671f2","vnd.docker.reference.type":"attestation-manifest"},"digest":"sha256:56e96e2724dbbc7d55e57a29f7088d8f52a1855f9dc978e200b363b9e3704020","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"unknown","os":"unknown"},"size":840},{"annotations":{"com.docker.official-images.bashbrew.arch":"riscv64","org.opencontainers.image.base.digest":"sha256:72343fead60cdbaf638056a7c38cc04c40bde212ba10d4d128b283541e8227a4","org.opencontainers.image.base.name":"alpine:3.25","org.opencontainers.image.created":"2026-12-17T18:56:01Z","org.opencontainers.image.revision":"6a281cfd65917e30ce60ab1398cf98e1e661c124","org.opencontainers.image.source":"https:\/\/github.com\/docker-library\/golang.git#6a281cfd65917e30ce60ab1398cf98e1e661c124:1.27\/alpine3.25","org.opencontainers.image.url":"https:\/\/hub.docker.com\/_\/golang","org.opencontainers.image.version":"1.27.5-alpine3.25"},"digest":"sha256:96e567ee7c54036309fe83d748f2bbb6dcf3ff72f83371dddc8646967c38f42f","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"riscv64","os":"linux"},"size":1923},{"annotations":{"com.docker.official-images.bashbrew.arch":"riscv64","vnd.docker.reference.digest":"sha256:96e567ee7c54036309fe83d748f2bbb6dcf3ff72f83371dddc8646967c38f42f","vnd.docker.reference.type":"attestation-manifest"},"digest":"sha256:35aac2326d05f9b89526b834bed522dc9027a848388ab69f82766dfa345d1c53","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"unknown","os":"unknown"},"size":840},{"annotations":{"com.docker.official-images.bashbrew.arch":"s390x","org.opencontainers.image.base.digest":"sha256:b862f8f4429fa1278b31b19558c198f8dfa54378a4a85fbbb7ff7694406f7d78","org.opencontainers.image.base.name":"alpine:3.25","org.opencontainers.image.created":"2026-12-16T04:06:16Z","org.opencontainers.image.revision":"6a281cfd65917e30ce60ab1398cf98e1e661c124","org.opencontainers.image.source":"https:\/\/github.com\/docker-library\/golang.git#6a281cfd65917e30ce60ab1398cf98e1e661c124:1.27\/alpine3.25","org.opencontainers.image.url":"https:\/\/hub.docker.com\/_\/golang","org.opencontainers.image.version":"1.27.5-alpine3.25"},"digest":"sha256:4ce2bbab27f9baa19fa109bc062df9eb02131c8b7f1bde4717b3caeba0920b78","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"s390x","os":"linux"},"size":1921},{"annotations":{"com.docker.official-images.bashbrew.arch":"s390x","vnd.docker.reference.digest":"sha256:4ce2bbab27f9baa19fa109bc062df9eb02131c8b7f1bde4717b3caeba0920b78","vnd.docker.reference.type":"attestation-manifest"},"digest":"sha256:2633ba4b06d3f5822e802fc1e60769e88b256069a0b80d95141b3302fb2e42a5","mediaType":"application\/vnd.oci.image.manifest.v1+json","platform":{"architecture":"unknown","os":"unknown"},"size":840}],"mediaType":"application\/vnd.oci.image.index.v1+json","schemaVersion":2}
[exit 0]
```

## `docker buildx imagetools inspect --raw node@sha256:315dfd2667ee8871f17e3ff68ceb3712a85c42f50356853103d1d341e7b5fb70`

```text
{
  "schemaVersion": 2,
  "mediaType": "application/vnd.oci.image.manifest.v1+json",
  "config": {
    "mediaType": "application/vnd.oci.image.config.v1+json",
    "digest": "sha256:a014356ac290deb1b3b77b4fc574dee9fe24f6dda5edca85aaf6dbaf19d3d5d8",
    "size": 6676
  },
  "layers": [
    {
      "mediaType": "application/vnd.oci.image.layer.v1.tar+gzip",
      "digest": "sha256:da0a1c98e295b19bf90c5840431e659b00b7b814a34fb0f154b38040131cf2a1",
      "size": 3873817
    },
    {
      "mediaType": "application/vnd.oci.image.layer.v1.tar+gzip",
      "digest": "sha256:bb13f0333d2bfd72be96f30fd646a54050c49a5dd5dfbf7bc34c1dd99df56b64",
      "size": 57669609
    },
    {
      "mediaType": "application/vnd.oci.image.layer.v1.tar+gzip",
      "digest": "sha256:b2c0fd336fa55771e605f285876d0d87bfe532815a216c1ffd967d2d3f0d10c6",
      "size": 1262405
    },
    {
      "mediaType": "application/vnd.oci.image.layer.v1.tar+gzip",
      "digest": "sha256:83945018ef1d3aa4549cb1365427798691677d6ba0daa9f8b92a7d7860987dbd",
      "size": 444
    }
  ],
  "annotations": {
    "com.docker.official-images.bashbrew.arch": "amd64",
    "org.opencontainers.image.base.digest": "sha256:4982316723c1242097cdb63f1362899011d8f95168da8a619a774453b7d9e1c1",
    "org.opencontainers.image.base.name": "alpine:3.25",
    "org.opencontainers.image.created": "2026-12-16T02:46:13Z",
    "org.opencontainers.image.revision": "b2c4882ec26580c99b471818debd76e04aac40d7",
    "org.opencontainers.image.source": "https://github.com/nodejs/docker-node.git#b2c4882ec26580c99b471818debd76e04aac40d7:24/alpine3.25",
    "org.opencontainers.image.url": "https://hub.docker.com/_/node",
    "org.opencontainers.image.version": "24-alpine"
  }
}
[exit 0]
```

## `docker buildx imagetools inspect --raw node@sha256:23ce4c0fe947d11d72fddcccd28428000c854a8acadef95d3e4c3c68d8225ca1`

```text
{
  "schemaVersion": 2,
  "mediaType": "application/vnd.oci.image.manifest.v1+json",
  "config": {
    "mediaType": "application/vnd.oci.image.config.v1+json",
    "digest": "sha256:bc80f0ff78bcc215b8781cc5227f40d421e88852ea4aa2a593d3403746a2e193",
    "size": 241
  },
  "layers": [
    {
      "mediaType": "application/vnd.in-toto+json",
      "digest": "sha256:d9902ad2701085e0c0cd065e6e9af734f7bf67611c5c8f37e21bf26843a7067f",
      "size": 314594,
      "annotations": {
        "in-toto.io/predicate-type": "https://spdx.dev/Document"
      }
    },
    {
      "mediaType": "application/vnd.in-toto+json",
      "digest": "sha256:ca2f7377a0cf270890358e77827b7591ad3ee60623ace44ffa7e0531db91c21c",
      "size": 25513,
      "annotations": {
        "in-toto.io/predicate-type": "https://slsa.dev/provenance/v0.2"
      }
    }
  ]
}
[exit 0]
```

## `docker buildx imagetools inspect --raw node@sha256:1e2a191da7ef812346099744c3eabe9206ad21fdde53e9c2f5d2eaa76aeb60e0`

```text
{
  "schemaVersion": 2,
  "mediaType": "application/vnd.oci.image.manifest.v1+json",
  "config": {
    "mediaType": "application/vnd.oci.image.config.v1+json",
    "digest": "sha256:98f9bb5782a822b7a796239bc6f7d3d649566e92eaa07bdd0ba0abbd7539b634",
    "size": 6715
  },
  "layers": [
    {
      "mediaType": "application/vnd.oci.image.layer.v1.tar+gzip",
      "digest": "sha256:4f533ded413922a274cb1da49863b31e97ccade8007d1238b7644a7534bc3200",
      "size": 28253783
    },
    {
      "mediaType": "application/vnd.oci.image.layer.v1.tar+gzip",
      "digest": "sha256:21ff4e041fa993ea35ea558c0d0783fb437633975d687cb2d714d11efeb38169",
      "size": 3310
    },
    {
      "mediaType": "application/vnd.oci.image.layer.v1.tar+gzip",
      "digest": "sha256:cc47635974ae4b586f273eb7cc56676c81b742cc6d2bec0e1e69496749c9847b",
      "size": 51311606
    },
    {
      "mediaType": "application/vnd.oci.image.layer.v1.tar+gzip",
      "digest": "sha256:6f708f0e62c1c673baa71af0a1dca281e4132ffe0a54caf100c31fd5b2f92389",
      "size": 1713049
    },
    {
      "mediaType": "application/vnd.oci.image.layer.v1.tar+gzip",
      "digest": "sha256:a2d57af1fc400d862562c5903536c9449853363937c899bd13d7e7730fb61a0c",
      "size": 447
    }
  ],
  "annotations": {
    "com.docker.official-images.bashbrew.arch": "amd64",
    "org.opencontainers.image.base.digest": "sha256:89752e4ca018819124905ecbc6990f385c0e2aab3b7cf7ccb104d7ad3fc5ab5b",
    "org.opencontainers.image.base.name": "debian:bookworm-slim",
    "org.opencontainers.image.created": "2026-12-19T02:44:45Z",
    "org.opencontainers.image.revision": "b2c4882ec26580c99b471818debd76e04aac40d7",
    "org.opencontainers.image.source": "https://github.com/nodejs/docker-node.git#b2c4882ec26580c99b471818debd76e04aac40d7:24/bookworm-slim",
    "org.opencontainers.image.url": "https://hub.docker.com/_/node",
    "org.opencontainers.image.version": "24-bookworm-slim"
  }
}
[exit 0]
```

## `docker buildx imagetools inspect --raw node@sha256:4d4ffd7c78414c3018624f8b47ec8b89465cf2a49a53a1c76f9a46d717d8c514`

```text
{
  "schemaVersion": 2,
  "mediaType": "application/vnd.oci.image.manifest.v1+json",
  "config": {
    "mediaType": "application/vnd.oci.image.config.v1+json",
    "digest": "sha256:643ace3048106016e479ca71e3e6ecb36542f12469132c1e016f652ff7b1da33",
    "size": 241
  },
  "layers": [
    {
      "mediaType": "application/vnd.in-toto+json",
      "digest": "sha256:f6d7ac2eddbeb8032c2aae3df02a187356fd278b8a62007d35ee1028a55d9b03",
      "size": 2588519,
      "annotations": {
        "in-toto.io/predicate-type": "https://spdx.dev/Document"
      }
    },
    {
      "mediaType": "application/vnd.in-toto+json",
      "digest": "sha256:7d21a6581d3334361bbc1a758f98e08b73c3d07a52e28226c3b6d6f0350260a8",
      "size": 26356,
      "annotations": {
        "in-toto.io/predicate-type": "https://slsa.dev/provenance/v0.2"
      }
    }
  ]
}
[exit 0]
```

## `docker buildx imagetools inspect --raw python@sha256:8548aabd3961a19911cca28aabb3791b9301a018a99af27e5105b49db1b15b12`

```text
{
  "schemaVersion": 2,
  "mediaType": "application/vnd.oci.image.manifest.v1+json",
  "config": {
    "mediaType": "application/vnd.oci.image.config.v1+json",
    "digest": "sha256:a99c02734fa49f927511fed6a1a2783574127e7d4b58958e547cdf004a7f0bec",
    "size": 5087
  },
  "layers": [
    {
      "mediaType": "application/vnd.oci.image.layer.v1.tar+gzip",
      "digest": "sha256:95e67d9a68c49a4851abf3fb57c4ce47e2062edebb16dd0a4bd711b40f37a13b",
      "size": 29929815
    },
    {
      "mediaType": "application/vnd.oci.image.layer.v1.tar+gzip",
      "digest": "sha256:0106d3b891e0cf24fec4bf632efbf60767fbb9b17e0335ddc3b8f066e4a8a95f",
      "size": 1249887
    },
    {
      "mediaType": "application/vnd.oci.image.layer.v1.tar+gzip",
      "digest": "sha256:a3b198952726727f2a9c0b4d26ea0e998f09278af440c1f94ae6c778cb8594a7",
      "size": 12627351
    },
    {
      "mediaType": "application/vnd.oci.image.layer.v1.tar+gzip",
      "digest": "sha256:8641cd5e69a8dd3cc3022279e6cb03004c2e020a823a2838c0bfa2f4b17a1f38",
      "size": 249
    }
  ],
  "annotations": {
    "com.docker.official-images.bashbrew.arch": "amd64",
    "org.opencontainers.image.base.digest": "sha256:110eb7328fd5fe79e6ffe98b9049db1d444f645f6978f5b3575aefdf998d4dea",
    "org.opencontainers.image.base.name": "debian:trixie-slim",
    "org.opencontainers.image.created": "2026-12-19T02:55:22Z",
    "org.opencontainers.image.revision": "9992a90f27bad0eb30bbcacb184aecd202fcb699",
    "org.opencontainers.image.source": "https://github.com/docker-library/python.git#9992a90f27bad0eb30bbcacb184aecd202fcb699:3.14/slim-trixie",
    "org.opencontainers.image.url": "https://hub.docker.com/_/python",
    "org.opencontainers.image.version": "3.14.11-slim-trixie"
  }
}
[exit 0]
```

## `docker buildx imagetools inspect --raw python@sha256:c3cdc3bdf93e349410502e9e1b4f112ab50c7afb34556722b10d3163080533e8`

```text
{
  "schemaVersion": 2,
  "mediaType": "application/vnd.oci.image.manifest.v1+json",
  "config": {
    "mediaType": "application/vnd.oci.image.config.v1+json",
    "digest": "sha256:48cfef841df5edf6e29a8a92cbeb7aae8950c03ad4000b8d312d9d796e9ebfe4",
    "size": 241
  },
  "layers": [
    {
      "mediaType": "application/vnd.in-toto+json",
      "digest": "sha256:2f8e811fe82bf80be1f1e8aba03523b242c3ff90beaf8f7f582b36c8f52f8cc2",
      "size": 2178809,
      "annotations": {
        "in-toto.io/predicate-type": "https://spdx.dev/Document"
      }
    },
    {
      "mediaType": "application/vnd.in-toto+json",
      "digest": "sha256:1b6c061de42d66b9815ec58990900e4cd22db68a289ee439d5d4c34ba1956290",
      "size": 23849,
      "annotations": {
        "in-toto.io/predicate-type": "https://slsa.dev/provenance/v0.2"
      }
    }
  ]
}
[exit 0]
```

## `docker buildx imagetools inspect --raw golang@sha256:bb0124fdd77229d64a02467c0767f5b4f5909e3a16698c50044e5c9c972eddc5`

```text
{
  "schemaVersion": 2,
  "mediaType": "application/vnd.oci.image.manifest.v1+json",
  "config": {
    "mediaType": "application/vnd.oci.image.config.v1+json",
    "digest": "sha256:4446251c4078a7f4e9fe39d49e3c09057adb6b72288dcf640103d85ec8f2d3d8",
    "size": 2193
  },
  "layers": [
    {
      "mediaType": "application/vnd.oci.image.layer.v1.tar+gzip",
      "digest": "sha256:da0a1c98e295b19bf90c5840431e659b00b7b814a34fb0f154b38040131cf2a1",
      "size": 3873817
    },
    {
      "mediaType": "application/vnd.oci.image.layer.v1.tar+gzip",
      "digest": "sha256:529755a50dabfd72137e4ded7c6cd0cb7e973a80653d457c7b95d19883c2e659",
      "size": 244473
    },
    {
      "mediaType": "application/vnd.oci.image.layer.v1.tar+gzip",
      "digest": "sha256:690722e8f1df5048295007d73ea58a54f9aa14d3b57620d0c399b4aea0e5ad19",
      "size": 71307713
    },
    {
      "mediaType": "application/vnd.oci.image.layer.v1.tar+gzip",
      "digest": "sha256:852e6a3346083c22030da3d28792cb920a32718361f00f7a5a353c1012462881",
      "size": 126
    },
    {
      "mediaType": "application/vnd.oci.image.layer.v1.tar+gzip",
      "digest": "sha256:4f4fb700ef54461cfa02571ae0db9a0dc1e0cdb5577484a6d75e68dc38e8acc1",
      "size": 32
    }
  ],
  "annotations": {
    "com.docker.official-images.bashbrew.arch": "amd64",
    "org.opencontainers.image.base.digest": "sha256:4982316723c1242097cdb63f1362899011d8f95168da8a619a774453b7d9e1c1",
    "org.opencontainers.image.base.name": "alpine:3.25",
    "org.opencontainers.image.created": "2026-12-16T02:34:40Z",
    "org.opencontainers.image.revision": "6a281cfd65917e30ce60ab1398cf98e1e661c124",
    "org.opencontainers.image.source": "https://github.com/docker-library/golang.git#6a281cfd65917e30ce60ab1398cf98e1e661c124:1.27/alpine3.25",
    "org.opencontainers.image.url": "https://hub.docker.com/_/golang",
    "org.opencontainers.image.version": "1.27.5-alpine3.25"
  }
}
[exit 0]
```

## `docker buildx imagetools inspect --raw golang@sha256:43aaca290313ebd8eaef675f4521b2df7abe28d6db5dd3f8769075b10a1cfce0`

```text
{
  "schemaVersion": 2,
  "mediaType": "application/vnd.oci.image.manifest.v1+json",
  "config": {
    "mediaType": "application/vnd.oci.image.config.v1+json",
    "digest": "sha256:7d5bed1c8d94fa1498d89cb43e178ccbf94791a0739bf2ea76af1437b05c11f0",
    "size": 241
  },
  "layers": [
    {
      "mediaType": "application/vnd.in-toto+json",
      "digest": "sha256:9ecf1ab4c6a059855a4736ee5bbc57868a1fcaa41ee8ab6c67f5bf3adc2e35ff",
      "size": 199560,
      "annotations": {
        "in-toto.io/predicate-type": "https://spdx.dev/Document"
      }
    },
    {
      "mediaType": "application/vnd.in-toto+json",
      "digest": "sha256:5fc1ca5de1134db98f915626bd7c757e5053798cf53740a4820735d9fcfe6f25",
      "size": 26027,
      "annotations": {
        "in-toto.io/predicate-type": "https://slsa.dev/provenance/v0.2"
      }
    }
  ]
}
[exit 0]
```
