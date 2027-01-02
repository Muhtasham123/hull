# Real output: Builds that work

Recorded on 2 January 2027 with Docker client and engine 29.10.2 and buildx, in a separate engine that was made only for this. The terminal was 160 columns wide. Read [README.md](README.md) first for the known oddities. The times depend on the computer. First and repeated builds of a small app, with Node.js and Go, several stages, build arguments, `--no-cache`, `--target` and two tags. Without a terminal the lines are those of `--progress=plain`.

## The files

`notes/.dockerignore`:

```text
node_modules
*.log
.git
```

`notes/Dockerfile`:

```text
FROM alpine:latest AS build
WORKDIR /app
COPY package.json .
RUN echo "installing dependencies" && sleep 1
COPY src ./src

FROM alpine:latest
WORKDIR /app
COPY --from=build /app .
USER nobody
HEALTHCHECK --interval=1s CMD true
CMD ["sleep", "300"]
```

`notes/package.json`:

```text
{"name":"notes"}
```

`first/Dockerfile`:

```text
FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
EXPOSE 3000
CMD ["node", "server.js"]
```

`first/package.json`:

```text
{
  "name": "hello",
  "version": "1.0.0",
  "scripts": {
    "start": "node server.js"
  }
}
```

`first/server.js`:

```text
const http = require('node:http');

const server = http.createServer((request, response) => {
  response.end('Hello from Node.js\n');
});

server.listen(3000, () => {
  console.log('Listening on port 3000');
});
```

`goapp/Dockerfile`:

```text
FROM golang:1.27-alpine AS build
WORKDIR /src
COPY go.mod ./
COPY . .
RUN go build -o /hello .

FROM alpine AS tools
RUN echo "never needed"

FROM alpine
COPY --from=build /hello /usr/local/bin/hello
CMD ["hello"]
```

`goapp/go.mod`:

```text
module example.com/hello

go 1.27
```

`goapp/main.go`:

```text
package main

import "fmt"

func main() {
	fmt.Println("Hello from Go")
}
```

`args/Dockerfile`:

```text
ARG VERSION=3.24
FROM alpine:${VERSION}
ARG GREETING=hello
ENV MESSAGE="${GREETING} world"
LABEL org.opencontainers.image.title="args"
RUN echo "$MESSAGE" > /message.txt
CMD ["cat", "/message.txt"]
```

## `docker build -t notes:1.0 .`

```text

[+] Building 9.6s (11/11) FINISHED                                                                                                               docker:default
 => [internal] load build definition from Dockerfile                                                                                                       0.3s
 => => transferring dockerfile: 287B                                                                                                                       0.1s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.1s
 => [internal] load .dockerignore                                                                                                                          0.1s
 => => transferring context: 64B                                                                                                                           0.0s
 => [build 1/5] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                               0.7s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.3s
 => [internal] load build context                                                                                                                          0.6s
 => => transferring context: 139B                                                                                                                          0.1s
 => [build 2/5] WORKDIR /app                                                                                                                               0.3s
 => [build 3/5] COPY package.json .                                                                                                                        0.2s
 => [build 4/5] RUN echo "installing dependencies" && sleep 1                                                                                              4.0s
 => [build 5/5] COPY src ./src                                                                                                                             0.4s
 => [stage-1 3/3] COPY --from=build /app .                                                                                                                 0.2s
 => exporting to image                                                                                                                                     1.7s
 => => exporting layers                                                                                                                                    0.6s
 => => exporting manifest sha256:86cbda9444024b9071756565614e665cd4e8a1945632c00c57f1abf05ef77193                                                          0.1s
 => => exporting config sha256:6c5a0dfe2efd4da76e30fba85f5ac98b1f16ee97fa94b07ab0cf0b8efaff980f                                                            0.1s
 => => exporting attestation manifest sha256:9c28a41496498c1a760fbb042aed39353573f68e750b0d264a5066988f9f3c38                                              0.2s
 => => exporting manifest list sha256:d20c88b36de135cfdb8222ce7441fe2aae106954e52a6e51cf08e48ff8ed3852                                                     0.1s
 => => naming to docker.io/library/notes:1.0                                                                                                               0.0s
 => => unpacking to docker.io/library/notes:1.0                                                                                                            0.4s
[exit 0]
```

## `docker build -t notes:1.0 .`

```text

[+] Building 10.7s (11/11) FINISHED                                                                                                              docker:default
 => [internal] load build definition from Dockerfile                                                                                                       0.4s
 => => transferring dockerfile: 287B                                                                                                                       0.1s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           1.0s
 => [internal] load .dockerignore                                                                                                                          0.3s
 => => transferring context: 64B                                                                                                                           0.0s
 => [internal] load build context                                                                                                                          0.4s
 => => transferring context: 87B                                                                                                                           0.0s
 => [build 1/5] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                               0.6s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.5s
 => CACHED [build 2/5] WORKDIR /app                                                                                                                        0.0s
 => CACHED [build 3/5] COPY package.json .                                                                                                                 0.0s
 => CACHED [build 4/5] RUN echo "installing dependencies" && sleep 1                                                                                       0.0s
 => CACHED [build 5/5] COPY src ./src                                                                                                                      0.0s
 => CACHED [stage-1 3/3] COPY --from=build /app .                                                                                                          0.0s
 => exporting to image                                                                                                                                     5.0s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:86cbda9444024b9071756565614e665cd4e8a1945632c00c57f1abf05ef77193                                                          0.1s
 => => exporting config sha256:6c5a0dfe2efd4da76e30fba85f5ac98b1f16ee97fa94b07ab0cf0b8efaff980f                                                            0.0s
 => => exporting attestation manifest sha256:a2aa98f494b837249dcc4b7a8a1e4b8f047bd832165395b5df356fa7bef732a9                                              2.8s
 => => exporting manifest list sha256:bc5e092f37b651adc13e936a24c458b0cb6ffe1fb029aaa7746d16a08c36e983                                                     0.7s
 => => naming to docker.io/library/notes:1.0                                                                                                               0.2s
 => => unpacking to docker.io/library/notes:1.0                                                                                                            0.2s
[exit 0]
```

## `docker build -t hello .`

```text

[+] Building 55.8s (10/10) FINISHED                                                                                                              docker:default
 => [internal] load build definition from Dockerfile                                                                                                       0.7s
 => => transferring dockerfile: 150B                                                                                                                       0.0s
 => [internal] load metadata for docker.io/library/node:24-alpine                                                                                          0.3s
 => [internal] load .dockerignore                                                                                                                          0.5s
 => => transferring context: 2B                                                                                                                            0.0s
 => [internal] load build context                                                                                                                          1.9s
 => => transferring context: 758B                                                                                                                          0.1s
 => [1/5] FROM docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f                                    3.0s
 => => resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f                                    1.1s
 => [2/5] WORKDIR /app                                                                                                                                     0.9s
 => [3/5] COPY package*.json ./                                                                                                                            1.2s
 => [4/5] RUN npm ci                                                                                                                                      35.0s
 => [5/5] COPY . .                                                                                                                                         0.9s
 => exporting to image                                                                                                                                    10.9s
 => => exporting layers                                                                                                                                    5.1s
 => => exporting manifest sha256:0d8508a3bd6ca13bdd860b71dbd1ba065d4e672e8cb9086be323d6355d068d97                                                          0.3s
 => => exporting config sha256:7a25fec1e6d2b4d9cee11bcce309f50c3eff6fe91379919fd5a5f55051405f6f                                                            0.5s
 => => exporting attestation manifest sha256:4147d40f9b8cb3f1c2354b8ec50e3b9d7dd5893bd79e836b1d797ad475c8b808                                              0.4s
 => => exporting manifest list sha256:a75b920ee06a59454775eb13e82d5278063185dd5d086b72a2dcc64ad0403da7                                                     0.4s
 => => naming to docker.io/library/hello:latest                                                                                                            0.1s
 => => unpacking to docker.io/library/hello:latest                                                                                                         3.5s
[exit 0]
```

## `docker build -t hello .`

```text

[+] Building 4.7s (10/10) FINISHED                                                                                                               docker:default
 => [internal] load build definition from Dockerfile                                                                                                       0.3s
 => => transferring dockerfile: 150B                                                                                                                       0.0s
 => [internal] load metadata for docker.io/library/node:24-alpine                                                                                          0.4s
 => [internal] load .dockerignore                                                                                                                          0.2s
 => => transferring context: 2B                                                                                                                            0.0s
 => [1/5] FROM docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f                                    0.5s
 => => resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f                                    0.5s
 => [internal] load build context                                                                                                                          0.3s
 => => transferring context: 128B                                                                                                                          0.1s
 => CACHED [2/5] WORKDIR /app                                                                                                                              0.0s
 => CACHED [3/5] COPY package*.json ./                                                                                                                     0.0s
 => CACHED [4/5] RUN npm ci                                                                                                                                0.0s
 => CACHED [5/5] COPY . .                                                                                                                                  0.0s
 => exporting to image                                                                                                                                     1.7s
 => => exporting layers                                                                                                                                    0.1s
 => => exporting manifest sha256:0d8508a3bd6ca13bdd860b71dbd1ba065d4e672e8cb9086be323d6355d068d97                                                          0.0s
 => => exporting config sha256:7a25fec1e6d2b4d9cee11bcce309f50c3eff6fe91379919fd5a5f55051405f6f                                                            0.1s
 => => exporting attestation manifest sha256:c23e1f3997b862fe60d51ecfb212e0de3c4b6a16445550c11a0ddf70885f239d                                              0.4s
 => => exporting manifest list sha256:43cafd9ace911a1e22e59ca0a5398df43b09d5e3a759b6d1b4b0e794d9c866de                                                     0.4s
 => => naming to docker.io/library/hello:latest                                                                                                            0.0s
 => => unpacking to docker.io/library/hello:latest                                                                                                         0.1s
[exit 0]
```

## `docker build --progress=plain --no-cache -t hello .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Dockerfile
#1 transferring dockerfile: 150B 0.0s done
#1 DONE 0.3s

#2 [internal] load metadata for docker.io/library/node:24-alpine
#2 DONE 0.5s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.2s

#4 [internal] load build context
#4 transferring context: 128B done
#4 DONE 0.2s

#5 [1/5] FROM docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
#5 resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
#5 resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f 0.3s done
#5 DONE 0.3s

#6 [2/5] WORKDIR /app
#6 CACHED

#7 [3/5] COPY package*.json ./
#7 DONE 0.7s

#8 [4/5] RUN npm ci
#8 13.87
#8 13.87 up to date, audited 1 package in 10s
#8 13.94
#8 13.94 found 0 vulnerabilities
#8 DONE 15.0s

#9 [5/5] COPY . .
#9 DONE 0.5s

#10 exporting to image
#10 exporting layers
#10 exporting layers 3.1s done
#10 exporting manifest sha256:912ba5f8f9fc6908ea854612d451af3b505fcefb50f89869cf00966cc2369ed9
#10 exporting manifest sha256:912ba5f8f9fc6908ea854612d451af3b505fcefb50f89869cf00966cc2369ed9 0.3s done
#10 exporting config sha256:da331f355ee7a2adfde05ac87a252f191f450359175fdc0e411d21bf8a5c9e02
#10 exporting config sha256:da331f355ee7a2adfde05ac87a252f191f450359175fdc0e411d21bf8a5c9e02 0.2s done
#10 exporting attestation manifest sha256:edff8b97cc4e70162d01300fa54c2bf713d750f5a63fe6a076c963e970256ae2
#10 exporting attestation manifest sha256:edff8b97cc4e70162d01300fa54c2bf713d750f5a63fe6a076c963e970256ae2 0.4s done
#10 exporting manifest list sha256:088891ece6202e73a2cd6d041b5744a1cddfd931365ea38774d6f9aa79231ebf
#10 exporting manifest list sha256:088891ece6202e73a2cd6d041b5744a1cddfd931365ea38774d6f9aa79231ebf 0.3s done
#10 naming to docker.io/library/hello:latest
#10 naming to docker.io/library/hello:latest 0.1s done
#10 unpacking to docker.io/library/hello:latest
#10 unpacking to docker.io/library/hello:latest 2.4s done
#10 DONE 7.5s
[exit 0]
```

## `docker images`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE                ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:latest        deacde40308b       13.1MB         3.97MB
golang:1.27-alpine   8a75a689dd0c        382MB         75.7MB
hello:latest         088891ece620        247MB         63.3MB
nginx:alpine         25a0ee122bb0        103MB         29.7MB    U
nginx:latest         d7651a0bea49        244MB         66.9MB    U
node:24-alpine       deb5d6677935        244MB         63.2MB
node:24-slim         57701ab7c5e9        333MB         83.9MB
notes:1.0            bc5e092f37b6         13MB         3.88MB
python:3.14-slim     6d1ef73b35eb        182MB           46MB
[exit 0]
```

## `docker history hello`

```text
IMAGE          CREATED              CREATED BY                                      SIZE      COMMENT
088891ece620   15 seconds ago       CMD ["node" "server.js"]                        0B        buildkit.dockerfile.v0
<missing>      15 seconds ago       EXPOSE 3000/tcp                                 0B        buildkit.dockerfile.v0
<missing>      15 seconds ago       COPY . . # buildkit                             16.4kB    buildkit.dockerfile.v0
<missing>      16 seconds ago       RUN /bin/sh -c npm ci # buildkit                2.73MB    buildkit.dockerfile.v0
<missing>      31 seconds ago       COPY package*.json ./ # buildkit                16.4kB    buildkit.dockerfile.v0
<missing>      About a minute ago   WORKDIR /app                                    8.19kB    buildkit.dockerfile.v0
<missing>      2 weeks ago          CMD ["node"]                                    0B        buildkit.dockerfile.v0
<missing>      2 weeks ago          ENTRYPOINT ["docker-entrypoint.sh"]             0B        buildkit.dockerfile.v0
<missing>      2 weeks ago          COPY docker-entrypoint.sh /usr/local/bin/ # …   20.5kB    buildkit.dockerfile.v0
<missing>      2 weeks ago          RUN /bin/sh -c apk add --no-cache --virtual …   5.48MB    buildkit.dockerfile.v0
<missing>      2 weeks ago          ENV YARN_VERSION=1.22.22                        0B        buildkit.dockerfile.v0
<missing>      2 weeks ago          RUN /bin/sh -c addgroup -g 1000 node     && …   167MB     buildkit.dockerfile.v0
<missing>      2 weeks ago          ENV NODE_VERSION=24.24.0                        0B        buildkit.dockerfile.v0
<missing>      2 weeks ago          CMD ["/bin/sh"]                                 0B        buildkit.dockerfile.v0
<missing>      2 weeks ago          ADD alpine-minirootfs-3.25.1-x86_64.tar.gz /…   9.12MB    buildkit.dockerfile.v0
[exit 0]
```

## `docker image inspect hello`

```text
[
    {
        "Id": "sha256:088891ece6202e73a2cd6d041b5744a1cddfd931365ea38774d6f9aa79231ebf",
        "RepoTags": [
            "hello:latest"
        ],
        "RepoDigests": [
            "hello@sha256:088891ece6202e73a2cd6d041b5744a1cddfd931365ea38774d6f9aa79231ebf"
        ],
        "Comment": "buildkit.dockerfile.v0",
        "Created": "2027-01-01T23:52:57.00579376Z",
        "Config": {
            "ExposedPorts": {
                "3000/tcp": {}
            },
            "Env": [
                "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
                "NODE_VERSION=24.24.0",
                "YARN_VERSION=1.22.22"
            ],
            "Entrypoint": [
                "docker-entrypoint.sh"
            ],
            "Cmd": [
                "node",
                "server.js"
            ],
            "WorkingDir": "/app",
            "ArgsEscaped": true
        },
        "Architecture": "amd64",
        "Os": "linux",
        "Size": 247384245,
        "RootFS": {
            "Type": "layers",
            "Layers": [
                "sha256:192ef72f2d77ba1ab2ecf129e48326122398b53a3b67f8b5301e97c807a02eb3",
                "sha256:981c693a9dd5bc18637669172fbfdd10893094bb3caf3ef4bf587a1955ffb2b8",
                "sha256:5ab4a75cdcb14bd083bbf4514ce07c639cfd3a4496996ec0b3f3271b4e6c0cbb",
                "sha256:ab1d4b61e1f9edbba2b38f820b473b61a254d83a3ca27f395fb31e2ec21470ae",
                "sha256:992f0ab2bc0f171f5f297850e7d883d2e5304b8ce99f526868b95511355d1198",
                "sha256:4a649d2c557fb1461c82bfe8c9339e70e27a3f573c88c01eadb3ed8dcc6fa0f3",
                "sha256:259231de0414aeda88c3e88a26f9c33f890e91457f25f2bd98e8f52d1f831d51",
                "sha256:566f3ee171ada3282e75adfa94a107ca88b023b1099925febe712de6aaea853b"
            ]
        },
        "Metadata": {
            "LastTagTime": "2027-01-01T23:53:01.844539516Z"
        },
        "Descriptor": {
            "mediaType": "application/vnd.oci.image.index.v1+json",
            "digest": "sha256:088891ece6202e73a2cd6d041b5744a1cddfd931365ea38774d6f9aa79231ebf",
            "size": 856
        },
        "Identity": {
            "Build": [
                {
                    "Ref": "gkmn2qblerv0kvvis1f2zc0nk",
                    "CreatedAt": "2027-01-01T23:53:04.396660744Z"
                }
            ]
        }
    }
]
[exit 0]
```

## `docker run -d --name app -p 3000:3000 hello`

```text
cbe41579912062a8dad76ba68b73ab5502ab90a3dda7e4fe606c844ad9f7c75b
[exit 0]
```

## `sleep 1; docker logs app`

```text
Listening on port 3000
[exit 0]
```

## `wget -qO- localhost:3000`

```text
Hello from Node.js
[exit 0]
```

## `docker ps`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED          STATUS          PORTS                                         NAMES
cbe415799120   hello          "docker-entrypoint.s…"   21 seconds ago   Up 12 seconds   0.0.0.0:3000->3000/tcp, [::]:3000->3000/tcp   app
d453f49be478   nginx          "/docker-entrypoint.…"   13 minutes ago   Up 13 minutes   80/tcp                                        web2
fab477d33a05   nginx:alpine   "/docker-entrypoint.…"   13 minutes ago   Up 13 minutes   80/tcp                                        web1
[exit 0]
```

## `docker inspect app --format '{{json .Config}}'`

```text
{"Hostname":"cbe415799120","Domainname":"","User":"","AttachStdin":false,"AttachStdout":false,"AttachStderr":false,"ExposedPorts":{"3000/tcp":{}},"Tty":false,"OpenStdin":false,"StdinOnce":false,"Env":["PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin","NODE_VERSION=24.24.0","YARN_VERSION=1.22.22"],"Cmd":["node","server.js"],"Image":"hello","Volumes":null,"WorkingDir":"/app","Entrypoint":["docker-entrypoint.sh"],"Labels":{}}
[exit 0]
```

## `docker build -t hello .`

```text

[+] Building 19.0s (10/10) FINISHED                                                                                                              docker:default
 => [internal] load build definition from Dockerfile                                                                                                       0.3s
 => => transferring dockerfile: 150B                                                                                                                       0.1s
 => [internal] load metadata for docker.io/library/node:24-alpine                                                                                          0.6s
 => [internal] load .dockerignore                                                                                                                          0.3s
 => => transferring context: 2B                                                                                                                            0.0s
 => [1/5] FROM docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f                                    0.8s
 => => resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f                                    0.7s
 => [internal] load build context                                                                                                                          0.5s
 => => transferring context: 358B                                                                                                                          0.0s
 => CACHED [2/5] WORKDIR /app                                                                                                                              0.0s
 => CACHED [3/5] COPY package*.json ./                                                                                                                     0.0s
 => CACHED [4/5] RUN npm ci                                                                                                                                0.0s
 => [5/5] COPY . .                                                                                                                                         1.5s
 => exporting to image                                                                                                                                    11.7s
 => => exporting layers                                                                                                                                    4.7s
 => => exporting manifest sha256:b29a88f3a6c58db8ce137c69d383569f252b0a40e5dd582218feddd1f77459e0                                                          3.0s
 => => exporting config sha256:bfc016760b34bdf7be2b9a457e2fd34341b56f3698f3160b3c6effb2b13ff537                                                            1.5s
 => => exporting attestation manifest sha256:b0941478a4bf739d681d78c13b2041ef28c58b10f419463a3e2979a192f6da22                                              0.7s
 => => exporting manifest list sha256:f31f22b8871a7eeac66b2269dea8767969c6ce135e0983763e9daa9b3c2ae884                                                     0.6s
 => => naming to docker.io/library/hello:latest                                                                                                            0.0s
 => => unpacking to docker.io/library/hello:latest                                                                                                         0.5s
[exit 0]
```

## `docker images`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE                ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:latest        deacde40308b       13.1MB         3.97MB
golang:1.27-alpine   8a75a689dd0c        382MB         75.7MB
hello:latest         f31f22b8871a        247MB         63.3MB
nginx:alpine         25a0ee122bb0        103MB         29.7MB    U
nginx:latest         d7651a0bea49        244MB         66.9MB    U
node:24-alpine       deb5d6677935        244MB         63.2MB
node:24-slim         57701ab7c5e9        333MB         83.9MB
notes:1.0            bc5e092f37b6         13MB         3.88MB
python:3.14-slim     6d1ef73b35eb        182MB           46MB
[exit 0]
```

## `docker images -a`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE                ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:latest        deacde40308b       13.1MB         3.97MB
golang:1.27-alpine   8a75a689dd0c        382MB         75.7MB
hello:latest         f31f22b8871a        247MB         63.3MB
nginx:alpine         25a0ee122bb0        103MB         29.7MB    U
nginx:latest         d7651a0bea49        244MB         66.9MB    U
node:24-alpine       deb5d6677935        244MB         63.2MB
node:24-slim         57701ab7c5e9        333MB         83.9MB
notes:1.0            bc5e092f37b6         13MB         3.88MB
python:3.14-slim     6d1ef73b35eb        182MB           46MB
[exit 0]
```

## `docker ps`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED              STATUS              PORTS                                         NAMES
cbe415799120   088891ece620   "docker-entrypoint.s…"   About a minute ago   Up About a minute   0.0.0.0:3000->3000/tcp, [::]:3000->3000/tcp   app
d453f49be478   nginx          "/docker-entrypoint.…"   14 minutes ago       Up 14 minutes       80/tcp                                        web2
fab477d33a05   nginx:alpine   "/docker-entrypoint.…"   14 minutes ago       Up 14 minutes       80/tcp                                        web1
[exit 0]
```

## `docker stop app`

```text
app
[exit 0]
```

## `docker logs app`

```text
Listening on port 3000
[exit 0]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED              STATUS                       PORTS     NAMES
cbe415799120   088891ece620   "docker-entrypoint.s…"   About a minute ago   Exited (137) 2 seconds ago             app
f73b00ced7a4   nginx          "/docker-entrypoint.…"   13 minutes ago       Exited (0) 13 minutes ago              once2
d453f49be478   nginx          "/docker-entrypoint.…"   14 minutes ago       Up 14 minutes                80/tcp    web2
3ee950df2bfd   nginx:alpine   "/docker-entrypoint.…"   14 minutes ago       Exited (0) 14 minutes ago              once1
fab477d33a05   nginx:alpine   "/docker-entrypoint.…"   14 minutes ago       Up 14 minutes                80/tcp    web1
[exit 0]
```

## `docker build -t gohello .`

```text

[+] Building 160.7s (13/13) FINISHED                                                                                                             docker:default
 => [internal] load build definition from Dockerfile                                                                                                       0.2s
 => => transferring dockerfile: 253B                                                                                                                       0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.3s
 => [internal] load metadata for docker.io/library/golang:1.27-alpine                                                                                      0.3s
 => [internal] load .dockerignore                                                                                                                          0.3s
 => => transferring context: 2B                                                                                                                            0.0s
 => [build 1/5] FROM docker.io/library/golang:1.27-alpine@sha256:8a75a689dd0c842764e6df05ff6d8a06fd2c2824f3668352f747bef28e6b39fa                          1.4s
 => => resolve docker.io/library/golang:1.27-alpine@sha256:8a75a689dd0c842764e6df05ff6d8a06fd2c2824f3668352f747bef28e6b39fa                                0.3s
 => CACHED [stage-2 1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                      0.3s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.3s
 => [internal] load build context                                                                                                                          0.6s
 => => transferring context: 432B                                                                                                                          0.0s
 => [build 2/5] WORKDIR /src                                                                                                                               0.3s
 => [build 3/5] COPY go.mod ./                                                                                                                             0.3s
 => [build 4/5] COPY . .                                                                                                                                   0.4s
 => [build 5/5] RUN go build -o /hello .                                                                                                                 132.6s
 => [stage-2 2/2] COPY --from=build /hello /usr/local/bin/hello                                                                                            0.9s
 => exporting to image                                                                                                                                     5.7s
 => => exporting layers                                                                                                                                    2.8s
 => => exporting manifest sha256:905f02c84500ab7d13fe1bb814eb439a0c444937576f203f4ed7f9b2331d517b                                                          0.4s
 => => exporting config sha256:20c5432494c40f05d87d2c06817d1c1af94600e81f6e602c8ba95db0008c5f98                                                            0.2s
 => => exporting attestation manifest sha256:13be20e001ba01a5d01da08d0229b58266fa8768d20fa11f2093c9cacdd6bed5                                              0.8s
 => => exporting manifest list sha256:2d8353a5e7b4bfc7c316932d1ec7aea789975d64c884438d1a9f122ba1ac03dc                                                     0.2s
 => => naming to docker.io/library/gohello:latest                                                                                                          0.0s
 => => unpacking to docker.io/library/gohello:latest                                                                                                       0.7s
[exit 0]
```

## `docker run --rm gohello`

```text
Hello from Go
[exit 0]
```

## `docker build --progress=plain --target build -t gobuild .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Dockerfile
#1 transferring dockerfile:
#1 transferring dockerfile: 253B 0.0s done
#1 DONE 0.3s

#2 [internal] load metadata for docker.io/library/golang:1.27-alpine
#2 DONE 0.6s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.4s

#4 [internal] load build context
#4 DONE 0.0s

#5 [build 1/5] FROM docker.io/library/golang:1.27-alpine@sha256:8a75a689dd0c842764e6df05ff6d8a06fd2c2824f3668352f747bef28e6b39fa
#5 resolve docker.io/library/golang:1.27-alpine@sha256:8a75a689dd0c842764e6df05ff6d8a06fd2c2824f3668352f747bef28e6b39fa
#5 resolve docker.io/library/golang:1.27-alpine@sha256:8a75a689dd0c842764e6df05ff6d8a06fd2c2824f3668352f747bef28e6b39fa 1.0s done
#5 DONE 1.1s

#4 [internal] load build context
#4 transferring context: 83B 0.0s done
#4 DONE 0.2s

#6 [build 4/5] COPY . .
#6 CACHED

#7 [build 2/5] WORKDIR /src
#7 CACHED

#8 [build 3/5] COPY go.mod ./
#8 CACHED

#9 [build 5/5] RUN go build -o /hello .
#9 CACHED

#10 exporting to image
#10 exporting layers
#10 exporting layers 19.4s done
#10 exporting manifest sha256:b789e5dd5915260175abdd69c96eb6d41df75741289cdfdd2439256b760816d6
#10 exporting manifest sha256:b789e5dd5915260175abdd69c96eb6d41df75741289cdfdd2439256b760816d6 0.4s done
#10 exporting config sha256:ea09158b1410771a68e2e231b5505450e3df6f3c72a3d82cb7828ce8da9fabf0
#10 exporting config sha256:ea09158b1410771a68e2e231b5505450e3df6f3c72a3d82cb7828ce8da9fabf0 0.5s done
#10 exporting attestation manifest sha256:7b46e1f7bc933db610f6ef96160bd6373e1ceb379d025d7d85feae485d7165d1
#10 exporting attestation manifest sha256:7b46e1f7bc933db610f6ef96160bd6373e1ceb379d025d7d85feae485d7165d1 0.3s done
#10 exporting manifest list sha256:37e3589c0e9aa6d77a94e740f3175310fe7f3457e938c2fa00d49198efba3744
#10 exporting manifest list sha256:37e3589c0e9aa6d77a94e740f3175310fe7f3457e938c2fa00d49198efba3744 0.2s done
#10 naming to docker.io/library/gobuild:latest
#10 naming to docker.io/library/gobuild:latest 0.0s done
#10 unpacking to docker.io/library/gobuild:latest
#10 unpacking to docker.io/library/gobuild:latest 6.9s done
#10 DONE 28.4s
[exit 0]
```

## `docker build --target nope .`

```text

[+] Building 2.2s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Dockerfile                                                                                                       0.3s
 => => transferring dockerfile: 253B                                                                                                                       0.0s
ERROR: failed to build: failed to solve: target stage "nope" could not be found
[exit 1]
```

## `docker build --target TOOLS -t tools .`

```text

[+] Building 20.9s (6/6) FINISHED                                                                                                                docker:default
 => [internal] load build definition from Dockerfile                                                                                                       1.1s
 => => transferring dockerfile: 253B                                                                                                                       0.1s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.5s
 => [internal] load .dockerignore                                                                                                                          0.2s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [tools 1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                        0.3s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.2s
 => [tools 2/2] RUN echo "never needed"                                                                                                                   11.1s
 => exporting to image                                                                                                                                     4.3s
 => => exporting layers                                                                                                                                    1.7s
 => => exporting manifest sha256:e17410cc70cecf5c7d9bdfb5a7b75840965cdf7a21736a2b74cfb814c6448c6c                                                          0.3s
 => => exporting config sha256:14a9d2ee2c55d682a500db0858b7710a5f4e9a6650b1ccea2a0c6b3626dcb5c4                                                            0.3s
 => => exporting attestation manifest sha256:c3788a491044be271d809f1a3edce3ef6460317e944130cbe8163532edecca80                                              0.6s
 => => exporting manifest list sha256:3ce7ef8116862f159f9960546e124a5b64fe53d8f0dcaf033dec63d88e06f87b                                                     0.3s
 => => naming to docker.io/library/tools:latest                                                                                                            0.0s
 => => unpacking to docker.io/library/tools:latest                                                                                                         0.4s
[exit 0]
```

## `docker images`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE                ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:latest        deacde40308b       13.1MB         3.97MB
gobuild:latest       37e3589c0e9a        428MB         84.7MB
gohello:latest       2d8353a5e7b4       16.8MB         5.31MB
golang:1.27-alpine   8a75a689dd0c        382MB         75.7MB
hello:latest         f31f22b8871a        247MB         63.3MB
nginx:alpine         25a0ee122bb0        103MB         29.7MB    U
nginx:latest         d7651a0bea49        244MB         66.9MB    U
node:24-alpine       deb5d6677935        244MB         63.2MB
node:24-slim         57701ab7c5e9        333MB         83.9MB
notes:1.0            bc5e092f37b6         13MB         3.88MB
python:3.14-slim     6d1ef73b35eb        182MB           46MB
tools:latest         3ce7ef811686         13MB         3.88MB
[exit 0]
```

## `docker build -t args .`

```text

[+] Building 20.2s (6/6) FINISHED                                                                                                                docker:default
 => [internal] load build definition from Dockerfile                                                                                                       1.4s
 => => transferring dockerfile: 237B                                                                                                                       0.0s
 => [internal] load metadata for docker.io/library/alpine:3.24                                                                                             7.1s
 => [internal] load .dockerignore                                                                                                                          0.7s
 => => transferring context: 2B                                                                                                                            0.0s
 => [1/2] FROM docker.io/library/alpine:3.24@sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf                                       1.1s
 => => resolve docker.io/library/alpine:3.24@sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf                                       0.6s
 => [2/2] RUN echo "hello world" > /message.txt                                                                                                            2.6s
 => exporting to image                                                                                                                                     4.5s
 => => exporting layers                                                                                                                                    1.8s
 => => exporting manifest sha256:81bb7c47b7183666fd97066a72f4f28e1e0a75eb688ab3bf0ae5ff818c343cb3                                                          0.5s
 => => exporting config sha256:f838d23e1c2b6678687dae2e06d3dd1fd1cd218b18c087ab284c7fc7c306de53                                                            0.3s
 => => exporting attestation manifest sha256:a53af9dfc54857d3bafd5c53a52f5327c9b3270e1463b37fa168fccb85515587                                              0.5s
 => => exporting manifest list sha256:42c743c94eb43396602623c00324a0b3f34d2b6a1838b58102f6a173e83b9006                                                     0.3s
 => => naming to docker.io/library/args:latest                                                                                                             0.1s
 => => unpacking to docker.io/library/args:latest                                                                                                          0.4s
[exit 0]
```

## `docker run --rm args`

```text
hello world
[exit 0]
```

## `docker build --build-arg GREETING=bye -t args:bye .`

```text

[+] Building 9.2s (6/6) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Dockerfile                                                                                                       0.2s
 => => transferring dockerfile: 237B                                                                                                                       0.0s
 => [internal] load metadata for docker.io/library/alpine:3.24                                                                                             0.6s
 => [internal] load .dockerignore                                                                                                                          0.2s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/2] FROM docker.io/library/alpine:3.24@sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf                                0.3s
 => => resolve docker.io/library/alpine:3.24@sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf                                       0.3s
 => [2/2] RUN echo "bye world" > /message.txt                                                                                                              3.1s
 => exporting to image                                                                                                                                     3.3s
 => => exporting layers                                                                                                                                    0.9s
 => => exporting manifest sha256:faa062dddae142f750af80544d5d2d661248112ae0330dab4f0c1700c279d07e                                                          0.3s
 => => exporting config sha256:b8d5bdf66bbc40d3d651d81e83b863c0847435d5d20bb740bc4ed9318034eee0                                                            0.4s
 => => exporting attestation manifest sha256:60fe8d18f72a778bd85a58b520c679353577b69ca8f1382a23c3a1fe7fdaeaf7                                              0.4s
 => => exporting manifest list sha256:5c88fcdb6604d97c15fa035d1fb7427189835dae63883fe74be618b49fcbb0e7                                                     0.3s
 => => naming to docker.io/library/args:bye                                                                                                                0.0s
 => => unpacking to docker.io/library/args:bye                                                                                                             0.3s
[exit 0]
```

## `docker run --rm args:bye`

```text
bye world
[exit 0]
```

## `docker build --build-arg VERSION=3.23 -t args:old .`

```text

[+] Building 47.0s (6/6) FINISHED                                                                                                                docker:default
 => [internal] load build definition from Dockerfile                                                                                                       0.5s
 => => transferring dockerfile: 237B                                                                                                                       0.1s
 => [internal] load metadata for docker.io/library/alpine:3.23                                                                                            13.6s
 => [internal] load .dockerignore                                                                                                                          2.0s
 => => transferring context: 2B                                                                                                                            0.0s
 => [1/2] FROM docker.io/library/alpine:3.23@sha256:469c9ea410b9215eaee7976ba6c0639039b444be8e5d638f7abbada189971eb2                                      18.6s
 => => resolve docker.io/library/alpine:3.23@sha256:469c9ea410b9215eaee7976ba6c0639039b444be8e5d638f7abbada189971eb2                                       2.7s
 => => sha256:74c614fb2c68574f50c582dcc9c18c46618bd6ff2019768190aacfb861ce51d2 3.85MB / 3.85MB                                                            12.0s
 => => extracting sha256:74c614fb2c68574f50c582dcc9c18c46618bd6ff2019768190aacfb861ce51d2                                                                  2.6s
 => [2/2] RUN echo "hello world" > /message.txt                                                                                                            3.7s
 => exporting to image                                                                                                                                     4.5s
 => => exporting layers                                                                                                                                    2.4s
 => => exporting manifest sha256:988c63dc37101ad8e9410057fa9126b5bd7a167b9262efffdda8394625fd06f9                                                          0.3s
 => => exporting config sha256:e15db7bd499bc7a63c99fa4834bc114288e1f522e7a0433ba190f27cc9e435a9                                                            0.3s
 => => exporting attestation manifest sha256:239ad98ae953e71317dc82b446515a72db5d15f3a3b8f0f376435ca8ea0a27d3                                              0.3s
 => => exporting manifest list sha256:d69d1093bf6f4750710b579fbf781f45d146a5e091eeb5fb09223045e28d0069                                                     0.4s
 => => naming to docker.io/library/args:old                                                                                                                0.0s
 => => unpacking to docker.io/library/args:old                                                                                                             0.4s
[exit 0]
```

## `docker build --build-arg NOPE=1 -t args .`

```text

[+] Building 5.5s (6/6) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Dockerfile                                                                                                       0.2s
 => => transferring dockerfile: 237B                                                                                                                       0.0s
 => [internal] load metadata for docker.io/library/alpine:3.24                                                                                             1.6s
 => [internal] load .dockerignore                                                                                                                          0.2s
 => => transferring context: 2B                                                                                                                            0.0s
 => [1/2] FROM docker.io/library/alpine:3.24@sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf                                       0.3s
 => => resolve docker.io/library/alpine:3.24@sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf                                       0.3s
 => CACHED [2/2] RUN echo "hello world" > /message.txt                                                                                                     0.0s
 => exporting to image                                                                                                                                     1.3s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:81bb7c47b7183666fd97066a72f4f28e1e0a75eb688ab3bf0ae5ff818c343cb3                                                          0.0s
 => => exporting config sha256:f838d23e1c2b6678687dae2e06d3dd1fd1cd218b18c087ab284c7fc7c306de53                                                            0.1s
 => => exporting attestation manifest sha256:c57bcfb4af5140ac6aeb730d531dc25216908ba07282b7bcad4a64f90cfbe01e                                              0.4s
 => => exporting manifest list sha256:7218666b76299bdff94694c691dd0c5c76bd8984450f4ab93ec721ebc89146cb                                                     0.3s
 => => naming to docker.io/library/args:latest                                                                                                             0.0s
 => => unpacking to docker.io/library/args:latest                                                                                                          0.1s
[exit 0]
```

## `docker history args`

```text
IMAGE          CREATED              CREATED BY                                      SIZE      COMMENT
7218666b7629   About a minute ago   CMD ["cat" "/message.txt"]                      0B        buildkit.dockerfile.v0
<missing>      About a minute ago   RUN |1 GREETING=hello /bin/sh -c echo "$MESS…   8.19kB    buildkit.dockerfile.v0
<missing>      About a minute ago   LABEL org.opencontainers.image.title=args       0B        buildkit.dockerfile.v0
<missing>      About a minute ago   ENV MESSAGE=hello world                         0B        buildkit.dockerfile.v0
<missing>      About a minute ago   ARG GREETING=hello                              0B        buildkit.dockerfile.v0
<missing>      8 weeks ago          CMD ["/bin/sh"]                                 0B        buildkit.dockerfile.v0
<missing>      8 weeks ago          ADD alpine-minirootfs-3.24.4-x86_64.tar.gz /…   9.09MB    buildkit.dockerfile.v0
[exit 0]
```

## `docker image inspect args --format '{{json .Config}}'`

```text
{"Env":["PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin","MESSAGE=hello world"],"Cmd":["cat","/message.txt"],"WorkingDir":"/","Labels":{"org.opencontainers.image.title":"args"},"ArgsEscaped":true}
[exit 0]
```

## `docker build -t args:a -t args:b .`

```text

[+] Building 9.4s (6/6) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Dockerfile                                                                                                       0.9s
 => => transferring dockerfile: 237B                                                                                                                       0.0s
 => [internal] load metadata for docker.io/library/alpine:3.24                                                                                             1.0s
 => [internal] load .dockerignore                                                                                                                          0.4s
 => => transferring context: 2B                                                                                                                            0.0s
 => [1/2] FROM docker.io/library/alpine:3.24@sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf                                       1.3s
 => => resolve docker.io/library/alpine:3.24@sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf                                       0.9s
 => CACHED [2/2] RUN echo "hello world" > /message.txt                                                                                                     0.0s
 => exporting to image                                                                                                                                     4.3s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:81bb7c47b7183666fd97066a72f4f28e1e0a75eb688ab3bf0ae5ff818c343cb3                                                          0.1s
 => => exporting config sha256:f838d23e1c2b6678687dae2e06d3dd1fd1cd218b18c087ab284c7fc7c306de53                                                            0.1s
 => => exporting attestation manifest sha256:54e087c19a38bb829695f164476ac67743635a6c6c8f7bbd5feec77ceb89c47d                                              0.9s
 => => exporting manifest list sha256:6dabbb3544be20c3f902edea8c6ed19d922ed35873c940a2740bdae47b6d6754                                                     0.7s
 => => naming to docker.io/library/args:a                                                                                                                  0.3s
 => => unpacking to docker.io/library/args:a                                                                                                               0.7s
 => => naming to docker.io/library/args:b                                                                                                                  0.2s
 => => unpacking to docker.io/library/args:b                                                                                                               0.2s
[exit 0]
```

## `docker build -q -t args .`

```text
sha256:31a61a83bd49d8b105ff09acbaf6d6c43782da116ac93ec1fbe4d7552420cf71
[exit 0]
```
