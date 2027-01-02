# Real output: What RUN does in a build

Recorded on 2 January 2027 with Docker client and engine 29.10.2 and buildx, in a separate engine that was made only for this. The terminal was 160 columns wide. Read [README.md](README.md) first for the known oddities. The times depend on the computer. `RUN` with npm, pip, go, apk, apt-get and the commands that make users, when they work and when they fail. Each name after `-f` is one of the files below.

## The files

`runs/a.txt`:

```text
hi
```

`runs/Apk`:

```text
FROM alpine
RUN apk add --no-cache curl
```

`runs/Apknope`:

```text
FROM alpine
RUN apk add nope
```

`runs/Apt`:

```text
FROM node:24-slim
RUN apt-get update && apt-get install -y curl
```

`runs/Aptno`:

```text
FROM node:24-slim
RUN apt-get install -y curl
```

`runs/Debfiles`:

```text
FROM node:24-slim
RUN useradd -m app
RUN useradd --create-home --shell /bin/bash bob
RUN groupadd -r grp && useradd -r -g grp svc
RUN mkdir /data && chown app:app /data && ls -ld /data
```

`runs/Execform`:

```text
FROM alpine
RUN ["foo", "a"]
```

`runs/Exit3`:

```text
FROM alpine
RUN exit 3
```

`runs/False`:

```text
FROM alpine
RUN echo before
RUN false
```

`runs/Files`:

```text
FROM alpine
RUN mkdir -p /data/in
RUN echo hi > /data/x
RUN adduser -D app
RUN addgroup -S grp && adduser -S -G grp svc
RUN chown -R app:app /data
RUN chmod 600 /data/x
RUN touch /data/y
USER app
WORKDIR /data
RUN echo more > z && ls -la
RUN echo no > /root/x
```

`runs/GoNone`:

```text
FROM golang:1.27-alpine
WORKDIR /src
RUN go build -o /hello .
```

`runs/Missing`:

```text
FROM alpine
WORKDIR /app
RUN foo --bar
```

`runs/MissingNode`:

```text
FROM node:24-slim
RUN foo --bar
```

`runs/Noperm`:

```text
FROM alpine
USER nobody
RUN mkdir /data
```

`runs/NpmAlpine`:

```text
FROM alpine
RUN npm ci
```

`runs/NpmCiNoLock`:

```text
FROM node:24-alpine
WORKDIR /app
COPY package.json .
RUN npm ci
```

`runs/NpmCiNoPkg`:

```text
FROM node:24-alpine
WORKDIR /app
RUN npm ci
```

`runs/NpmInstall`:

```text
FROM node:24-alpine
WORKDIR /app
COPY package.json .
RUN npm install
RUN ls -la
```

`runs/NpmNoPkg`:

```text
FROM node:24-alpine
WORKDIR /app
RUN npm install
```

`runs/NpmRun`:

```text
FROM node:24-alpine
WORKDIR /app
COPY package.json .
RUN npm run build
```

`runs/package.json`:

```text
{"name":"x","version":"1.0.0"}
```

`runs/Pip`:

```text
FROM python:3.14-slim
RUN pip install flask==3.1.2
```

`runs/PipNone`:

```text
FROM python:3.14-slim
RUN pip install -r requirements.txt
```

`runs/PipNope`:

```text
FROM python:3.14-slim
RUN pip install nope-not-a-package-xyz
```

`runs/Slash`:

```text
FROM alpine
RUN cat /nope
```

`runs/Versions`:

```text
FROM node:24-alpine
RUN node --version && npm --version && node -e "console.log(1+1)"
```

`lock/Dockerfile`:

```text
FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
```

`lock/Omit`:

```text
FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
RUN npm install --production
```

`lock/package.json`:

```text
{"name":"x","version":"1.0.0","dependencies":{"express":"^5.1.0"}}
```

`npm0/Dockerfile`:

```text
FROM node:24-alpine
WORKDIR /app
COPY package.json .
RUN npm install
RUN npm install
RUN ls -la . /root /root/.npm && cat package-lock.json
```

`npm0/package.json`:

```text
{"name":"x","version":"1.0.0"}
```

`pipreq/Dockerfile`:

```text
FROM python:3.14-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
RUN pip install -r requirements.txt
```

`pipreq/requirements.txt`:

```text
flask==3.1.2
```

`pipnone/Dockerfile`:

```text
FROM python:3.14-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
```

`pipnone/requirements.txt`:

```text

```

`piponly/Dockerfile`:

```text
FROM python:3.14-slim
RUN pip install flask
```

`goapp/bad.txt`:

```text
package main

import "fmt"

func main() {
	fmt.Printl("Hello from Go")
}
```

`goapp/Broken`:

```text
FROM golang:1.27-alpine
WORKDIR /src
COPY go.mod ./
COPY bad.txt main.go
RUN go build -o /hello .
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

`express/.dockerignore`:

```text
node_modules
```

`express/Dockerfile`:

```text
FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
EXPOSE 3000
CMD ["node", "server.js"]
```

`express/Dockerfile.install`:

```text
FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 3000
CMD ["node", "server.js"]
```

`express/package.json`:

```text
{
  "name": "hello",
  "version": "1.0.0",
  "dependencies": {
    "express": "^5.1.0"
  }
}
```

`express/server.js`:

```text
const http = require('node:http');

const server = http.createServer((request, response) => {
  response.end('Hello from Node.js\n');
});

server.listen(3000, () => {
  console.log('Listening on port 3000');
});
```

## `docker build --progress=plain -f Missing .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Missing
#1 transferring dockerfile:
#1 transferring dockerfile: 73B 0.1s done
#1 DONE 1.1s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.6s

#3 [internal] load .dockerignore
#3 transferring context:
#3 transferring context: 2B 0.1s done
#3 DONE 0.9s

#4 [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.4s done
#4 DONE 0.5s

#5 [2/3] WORKDIR /app
#5 CACHED

#6 [3/3] RUN foo --bar
#6 6.389 /bin/sh: line 0: foo: not found
#6 ERROR: process "/bin/sh -c foo --bar" did not complete successfully: exit code: 127
------
 > [3/3] RUN foo --bar:
line 0: foo: not found
------
Missing:3
--------------------
   1 |     FROM alpine
   2 |     WORKDIR /app
   3 | >>> RUN foo --bar
   4 |
--------------------
ERROR: failed to build: failed to solve: process "/bin/sh -c foo --bar" did not complete successfully: exit code: 127
[exit 1]
```

## `docker build -f Missing .`

```text

[+] Building 5.9s (6/6) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Missing                                                                                                          0.3s
 => => transferring dockerfile: 73B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           1.2s
 => [internal] load .dockerignore                                                                                                                          0.3s
 => => transferring context: 2B                                                                                                                            0.0s
 => [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.5s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.4s
 => CACHED [2/3] WORKDIR /app                                                                                                                              0.0s
 => ERROR [3/3] RUN foo --bar                                                                                                                              2.2s
------
 > [3/3] RUN foo --bar:
1.888 /bin/sh: line 0: foo: not found
------
Missing:3
--------------------
   1 |     FROM alpine
   2 |     WORKDIR /app
   3 | >>> RUN foo --bar
   4 |
--------------------
ERROR: failed to build: failed to solve: process "/bin/sh -c foo --bar" did not complete successfully: exit code: 127
[exit 1]
```

## `docker build --progress=plain -f MissingNode .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from MissingNode
#1 transferring dockerfile: 70B 0.0s done
#1 DONE 0.2s

#2 [internal] load metadata for docker.io/library/node:24-slim
#2 DONE 0.1s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.2s

#4 [1/2] FROM docker.io/library/node:24-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202
#4 resolve docker.io/library/node:24-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202
#4 resolve docker.io/library/node:24-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202 0.2s done
#4 DONE 1.7s

#5 [2/2] RUN foo --bar
#5 1.699 /bin/sh: 1: foo: not found
#5 ERROR: process "/bin/sh -c foo --bar" did not complete successfully: exit code: 127
------
 > [2/2] RUN foo --bar:
1.699 /bin/sh: 1: foo: not found
------
MissingNode:2
--------------------
   1 |     FROM node:24-slim
   2 | >>> RUN foo --bar
   3 |
--------------------
ERROR: failed to build: failed to solve: process "/bin/sh -c foo --bar" did not complete successfully: exit code: 127
[exit 1]
```

## `docker build -f Exit3 .`

```text

[+] Building 2.2s (5/5) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Exit3                                                                                                            0.3s
 => => transferring dockerfile: 55B                                                                                                                        0.1s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.7s
 => [internal] load .dockerignore                                                                                                                          0.1s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              0.1s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.1s
 => ERROR [2/2] RUN exit 3                                                                                                                                 0.7s
------
 > [2/2] RUN exit 3:
------
Exit3:2
--------------------
   1 |     FROM alpine
   2 | >>> RUN exit 3
   3 |
--------------------
ERROR: failed to build: failed to solve: process "/bin/sh -c exit 3" did not complete successfully: exit code: 3
[exit 1]
```

## `docker build -f False .`

```text

[+] Building 2.0s (6/6) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from False                                                                                                            0.0s
 => => transferring dockerfile: 70B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.1s
 => [internal] load .dockerignore                                                                                                                          0.0s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              0.1s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.1s
 => [2/3] RUN echo before                                                                                                                                  0.7s
 => ERROR [3/3] RUN false                                                                                                                                  0.8s
------
 > [3/3] RUN false:
------
False:3
--------------------
   1 |     FROM alpine
   2 |     RUN echo before
   3 | >>> RUN false
   4 |
--------------------
ERROR: failed to build: failed to solve: process "/bin/sh -c false" did not complete successfully: exit code: 1
[exit 1]
```

## `docker build -f Execform .`

```text

[+] Building 1.3s (5/5) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Execform                                                                                                         0.1s
 => => transferring dockerfile: 64B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.1s
 => [internal] load .dockerignore                                                                                                                          0.1s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              0.1s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.1s
 => ERROR [2/2] RUN ["foo", "a"]                                                                                                                           0.7s
------
 > [2/2] RUN ["foo", "a"]:
0.586 runc run failed: unable to start container process: error during container init: exec: "foo": executable file not found in $PATH
------
Execform:2
--------------------
   1 |     FROM alpine
   2 | >>> RUN ["foo", "a"]
   3 |
--------------------
ERROR: failed to build: failed to solve: process "foo a" did not complete successfully: exit code: 1
[exit 1]
```

## `docker build --progress=plain -t files -f Files .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Files
#1 transferring dockerfile: 294B 0.0s done
#1 DONE 0.1s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.1s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.3s

#4 [ 1/11] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.4s done
#4 DONE 0.4s

#4 [ 1/11] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 CACHED

#5 [ 2/11] RUN mkdir -p /data/in
#5 DONE 3.6s

#6 [ 3/11] RUN echo hi > /data/x
#6 DONE 2.0s

#7 [ 4/11] RUN adduser -D app
#7 DONE 2.8s

#8 [ 5/11] RUN addgroup -S grp && adduser -S -G grp svc
#8 DONE 0.7s

#9 [ 6/11] RUN chown -R app:app /data
#9 DONE 0.8s

#10 [ 7/11] RUN chmod 600 /data/x
#10 DONE 1.2s

#11 [ 8/11] RUN touch /data/y
#11 DONE 1.2s

#12 [ 9/11] WORKDIR /data
#12 DONE 0.2s

#13 [10/11] RUN echo more > z && ls -la
#13 0.485 total 20
#13 0.488 drwxr-xr-x    1 app      app           4096 Jan  2 00:25 .
#13 0.488 drwxr-xr-x    1 root     root          4096 Jan  2 00:25 ..
#13 0.488 drwxr-xr-x    1 app      app           4096 Jan  2 00:25 in
#13 0.488 -rw-------    1 app      app              3 Jan  2 00:25 x
#13 0.488 -rw-r--r--    1 root     root             0 Jan  2 00:25 y
#13 0.488 -rw-r--r--    1 app      app              5 Jan  2 00:25 z
#13 DONE 0.6s

#14 [11/11] RUN echo no > /root/x
#14 1.966 /bin/sh: line 0: can't create /root/x: Permission denied
#14 ERROR: process "/bin/sh -c echo no > /root/x" did not complete successfully: exit code: 1
------
 > [11/11] RUN echo no > /root/x:
1.966 /bin/sh: line 0: can't create /root/x: Permission denied
------
Files:12
--------------------
  10 |     WORKDIR /data
  11 |     RUN echo more > z && ls -la
  12 | >>> RUN echo no > /root/x
  13 |
--------------------
ERROR: failed to build: failed to solve: process "/bin/sh -c echo no > /root/x" did not complete successfully: exit code: 1
[exit 1]
```

## `docker build --progress=plain -t debfiles -f Debfiles .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Debfiles
#1 transferring dockerfile: 222B 0.0s done
#1 DONE 0.1s

#2 [internal] load metadata for docker.io/library/node:24-slim
#2 DONE 0.1s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.0s

#4 [1/5] FROM docker.io/library/node:24-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202
#4 resolve docker.io/library/node:24-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202 0.1s done
#4 CACHED

#5 [2/5] RUN useradd -m app
#5 DONE 0.9s

#6 [3/5] RUN useradd --create-home --shell /bin/bash bob
#6 DONE 1.0s

#7 [4/5] RUN groupadd -r grp && useradd -r -g grp svc
#7 DONE 0.8s

#8 [5/5] RUN mkdir /data && chown app:app /data && ls -ld /data
#8 0.661 drwxr-xr-x 2 app app 4096 Jan  2 00:25 /data
#8 DONE 0.7s

#9 exporting to image
#9 exporting layers
#9 exporting layers 0.7s done
#9 exporting manifest sha256:dcb693554875581bf81933fbf20def27c44604dfb6565368771cc949dccdd0a3 0.1s done
#9 exporting config sha256:b58b9de45c040161b96b4e614174f9456229c9fb721395c1ec50326688fd193d 0.0s done
#9 exporting attestation manifest sha256:8feb6d4bf84161ee8453283b159c3607242305d1c3069e07b84d899592570502
#9 exporting attestation manifest sha256:8feb6d4bf84161ee8453283b159c3607242305d1c3069e07b84d899592570502 0.1s done
#9 exporting manifest list sha256:b7acaf2e17f18b9885e2fe8c452fcca5500c5b1a0ff307e4ee9789d2cb2a9e84 0.1s done
#9 naming to docker.io/library/debfiles:latest
#9 naming to docker.io/library/debfiles:latest done
#9 unpacking to docker.io/library/debfiles:latest
#9 unpacking to docker.io/library/debfiles:latest 0.3s done
#9 DONE 1.4s
[exit 0]
```

## `docker history debfiles`

```text
IMAGE          CREATED         CREATED BY                                      SIZE      COMMENT
b7acaf2e17f1   6 seconds ago   RUN /bin/sh -c mkdir /data && chown app:app …   8.19kB    buildkit.dockerfile.v0
<missing>      7 seconds ago   RUN /bin/sh -c groupadd -r grp && useradd -r…   41kB      buildkit.dockerfile.v0
<missing>      7 seconds ago   RUN /bin/sh -c useradd --create-home --shell…   77.8kB    buildkit.dockerfile.v0
<missing>      8 seconds ago   RUN /bin/sh -c useradd -m app # buildkit        77.8kB    buildkit.dockerfile.v0
<missing>      13 days ago     CMD ["node"]                                    0B        buildkit.dockerfile.v0
<missing>      13 days ago     ENTRYPOINT ["docker-entrypoint.sh"]             0B        buildkit.dockerfile.v0
<missing>      13 days ago     COPY docker-entrypoint.sh /usr/local/bin/ # …   20.5kB    buildkit.dockerfile.v0
<missing>      13 days ago     RUN /bin/sh -c set -ex   && savedAptMark="$(…   7.33MB    buildkit.dockerfile.v0
<missing>      13 days ago     ENV YARN_VERSION=1.22.22                        0B        buildkit.dockerfile.v0
<missing>      13 days ago     RUN /bin/sh -c ARCH= OPENSSL_ARCH= && dpkgAr…   157MB     buildkit.dockerfile.v0
<missing>      13 days ago     ENV NODE_VERSION=24.24.0                        0B        buildkit.dockerfile.v0
<missing>      13 days ago     RUN /bin/sh -c groupadd --gid 1000 node   &&…   69.6kB    buildkit.dockerfile.v0
<missing>      2 weeks ago     # debian.sh --arch 'amd64' out/ 'bookworm' '…   85.3MB    debuerreotype 0.18
[exit 0]
```

## `docker build -f Slash .`

```text

[+] Building 4.4s (5/5) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Slash                                                                                                            0.2s
 => => transferring dockerfile: 58B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.2s
 => [internal] load .dockerignore                                                                                                                          0.1s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              0.1s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.1s
 => ERROR [2/2] RUN cat /nope                                                                                                                              2.2s
------
 > [2/2] RUN cat /nope:
1.781 cat: can't open '/nope': No such file or directory
------
Slash:2
--------------------
   1 |     FROM alpine
   2 | >>> RUN cat /nope
   3 |
--------------------
ERROR: failed to build: failed to solve: process "/bin/sh -c cat /nope" did not complete successfully: exit code: 1
[exit 1]
```

## `docker build -f Noperm .`

```text

[+] Building 11.4s (5/5) FINISHED                                                                                                                docker:default
 => [internal] load build definition from Noperm                                                                                                           0.3s
 => => transferring dockerfile: 73B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.6s
 => [internal] load .dockerignore                                                                                                                          0.2s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              0.4s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.4s
 => ERROR [2/2] RUN mkdir /data                                                                                                                            3.6s
------
 > [2/2] RUN mkdir /data:
2.714 mkdir: can't create directory '/data': Permission denied
------
Noperm:3
--------------------
   1 |     FROM alpine
   2 |     USER nobody
   3 | >>> RUN mkdir /data
   4 |
--------------------
ERROR: failed to build: failed to solve: process "/bin/sh -c mkdir /data" did not complete successfully: exit code: 1
[exit 1]
```

## `docker build --progress=plain -t apk -f Apk .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Apk
#1 transferring dockerfile:
#1 transferring dockerfile: 70B 0.1s done
#1 DONE 0.4s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.5s

#3 [internal] load .dockerignore
#3 transferring context: 2B 0.0s done
#3 DONE 0.3s

#4 [1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 1.1s done
#4 DONE 1.2s

#4 [1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 CACHED

#5 [2/2] RUN apk add --no-cache curl
#5 20.43 (1/9) Installing brotli-libs (1.2.1-r0)
#5 23.63 (2/9) Installing c-ares (1.34.9-r0)
#5 23.95 (3/9) Installing libunistring (1.4.2-r0)
#5 25.30 (4/9) Installing libidn2 (2.3.8-r0)
#5 25.64 (5/9) Installing nghttp2-libs (1.71.0-r0)
#5 25.92 (6/9) Installing libpsl (0.21.5-r3)
#5 26.26 (7/9) Installing zstd-libs (1.6.0-r1)
#5 29.65 (8/9) Installing libcurl (8.24.0-r0)
#5 30.42 (9/9) Installing curl (8.24.0-r0)
#5 30.96 Executing busybox-1.38.0-r9.trigger
#5 31.09 OK: 13.1 MiB in 25 packages
#5 DONE 31.6s

#6 exporting to image
#6 exporting layers
#6 exporting layers 2.1s done
#6 exporting manifest sha256:21cce91e63ae608eadb35830558da869510b106a510935d13055f0c1b5c29a3e
#6 exporting manifest sha256:21cce91e63ae608eadb35830558da869510b106a510935d13055f0c1b5c29a3e 0.3s done
#6 exporting config sha256:c74493f96ab01c72e86d427ca8402d38035e49948b7031315db1d17555044d3b
#6 exporting config sha256:c74493f96ab01c72e86d427ca8402d38035e49948b7031315db1d17555044d3b 0.5s done
#6 exporting attestation manifest sha256:6a94f4cfa97e8c6500f20bbb0948a88c9e1e9de898a5c3c5710e9b467bd0cfd8
#6 exporting attestation manifest sha256:6a94f4cfa97e8c6500f20bbb0948a88c9e1e9de898a5c3c5710e9b467bd0cfd8 0.8s done
#6 exporting manifest list sha256:806dbcdf6b460a2b50db759c468c2c821f2bc7d7a8597251fdda0b87cfdb0801
#6 exporting manifest list sha256:806dbcdf6b460a2b50db759c468c2c821f2bc7d7a8597251fdda0b87cfdb0801 0.3s done
#6 naming to docker.io/library/apk:latest
#6 naming to docker.io/library/apk:latest 0.0s done
#6 unpacking to docker.io/library/apk:latest
#6 unpacking to docker.io/library/apk:latest 1.9s done
#6 DONE 6.6s
[exit 0]
```

## `docker history apk`

```text
IMAGE          CREATED          CREATED BY                                      SIZE      COMMENT
806dbcdf6b46   10 seconds ago   RUN /bin/sh -c apk add --no-cache curl # bui…   5.39MB    buildkit.dockerfile.v0
<missing>      2 weeks ago      CMD ["/bin/sh"]                                 0B        buildkit.dockerfile.v0
<missing>      2 weeks ago      ADD alpine-minirootfs-3.25.1-x86_64.tar.gz /…   9.12MB    buildkit.dockerfile.v0
[exit 0]
```

## `docker build -f Apknope .`

```text

[+] Building 30.1s (5/5) FINISHED                                                                                                                docker:default
 => [internal] load build definition from Apknope                                                                                                          0.3s
 => => transferring dockerfile: 63B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.4s
 => [internal] load .dockerignore                                                                                                                          0.3s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              0.6s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.5s
 => ERROR [2/2] RUN apk add nope                                                                                                                          28.2s
------
 > [2/2] RUN apk add nope:
27.99 ERROR: unable to select packages:
27.99   nope (no such package):
27.99     required by: world[nope]
------
Apknope:2
--------------------
   1 |     FROM alpine
   2 | >>> RUN apk add nope
   3 |
--------------------
ERROR: failed to build: failed to solve: process "/bin/sh -c apk add nope" did not complete successfully: exit code: 1
[exit 1]
```

## `docker build --progress=plain -t apt -f Apt .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Apt
#1 transferring dockerfile: 94B done
#1 DONE 0.0s

#2 [internal] load metadata for docker.io/library/node:24-slim
#2 DONE 0.1s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.0s

#4 [1/2] FROM docker.io/library/node:24-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202
#4 resolve docker.io/library/node:24-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202 0.1s done
#4 CACHED

#5 [2/2] RUN apt-get update && apt-get install -y curl
#5 6.697 Get:1 http://deb.debian.org/debian bookworm InRelease [151 kB]
#5 7.633 Get:2 http://deb.debian.org/debian bookworm-updates InRelease [55.4 kB]
#5 7.909 Get:3 http://deb.debian.org/debian-security bookworm-security InRelease [34.8 kB]
#5 9.323 Get:4 http://deb.debian.org/debian bookworm/main amd64 Packages [8790 kB]
#5 34.52 Get:5 http://deb.debian.org/debian bookworm-updates/main amd64 Packages [6924 B]
#5 34.55 Get:6 http://deb.debian.org/debian-security bookworm-security/main amd64 Packages [395 kB]
#5 49.92 Fetched 9434 kB in 42s (222 kB/s)
#5 49.92 Reading package lists...
#5 62.54 Reading package lists...
#5 70.30 Building dependency tree...
#5 72.10 Reading state information...
#5 76.74 The following additional packages will be installed:
#5 76.74   ca-certificates krb5-locales libbrotli1 libcurl4 libgssapi-krb5-2
#5 76.74   libk5crypto3 libkeyutils1 libkrb5-3 libkrb5support0 libldap-2.5-0
#5 76.75   libldap-common libnghttp2-14 libpsl5 librtmp1 libsasl2-2 libsasl2-modules
#5 76.75   libsasl2-modules-db libssh2-1 libssl3 openssl publicsuffix
#5 76.87 Suggested packages:
#5 76.87   krb5-doc krb5-user libsasl2-modules-gssapi-mit
#5 76.87   | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp
#5 76.87   libsasl2-modules-sql
#5 78.13 The following NEW packages will be installed:
#5 78.14   ca-certificates curl krb5-locales libbrotli1 libcurl4 libgssapi-krb5-2
#5 78.14   libk5crypto3 libkeyutils1 libkrb5-3 libkrb5support0 libldap-2.5-0
#5 78.14   libldap-common libnghttp2-14 libpsl5 librtmp1 libsasl2-2 libsasl2-modules
#5 78.14   libsasl2-modules-db libssh2-1 libssl3 openssl publicsuffix
#5 79.92 0 upgraded, 22 newly installed, 0 to remove and 0 not upgraded.
#5 79.92 Need to get 6132 kB of archives.
#5 79.92 After this operation, 15.8 MB of additional disk space will be used.
#5 79.92 Get:1 http://deb.debian.org/debian-security bookworm-security/main amd64 libssl3 amd64 3.0.22-1~deb12u2 [2040 kB]
#5 90.14 Get:2 http://deb.debian.org/debian-security bookworm-security/main amd64 openssl amd64 3.0.22-1~deb12u2 [1442 kB]
#5 96.20 Get:3 http://deb.debian.org/debian-security bookworm-security/main amd64 ca-certificates all 20250419~deb12u2 [161 kB]
#5 96.77 Get:4 http://deb.debian.org/debian bookworm/main amd64 krb5-locales all 1.20.1-2+deb12u5 [63.5 kB]
#5 97.42 Get:5 http://deb.debian.org/debian-security bookworm-security/main amd64 libbrotli1 amd64 1.0.9-2+deb12u1 [275 kB]
#5 98.94 Get:6 http://deb.debian.org/debian bookworm/main amd64 libkrb5support0 amd64 1.20.1-2+deb12u5 [33.2 kB]
#5 99.32 Get:7 http://deb.debian.org/debian bookworm/main amd64 libk5crypto3 amd64 1.20.1-2+deb12u5 [79.7 kB]
#5 99.58 Get:8 http://deb.debian.org/debian bookworm/main amd64 libkeyutils1 amd64 1.6.3-2 [8808 B]
#5 99.59 Get:9 http://deb.debian.org/debian bookworm/main amd64 libkrb5-3 amd64 1.20.1-2+deb12u5 [332 kB]
#5 101.2 Get:10 http://deb.debian.org/debian bookworm/main amd64 libgssapi-krb5-2 amd64 1.20.1-2+deb12u5 [135 kB]
#5 102.6 Get:11 http://deb.debian.org/debian-security bookworm-security/main amd64 libsasl2-modules-db amd64 2.1.28+dfsg-10+deb12u1 [20.5 kB]
#5 102.6 Get:12 http://deb.debian.org/debian-security bookworm-security/main amd64 libsasl2-2 amd64 2.1.28+dfsg-10+deb12u1 [59.9 kB]
#5 102.9 Get:13 http://deb.debian.org/debian bookworm/main amd64 libldap-2.5-0 amd64 2.5.13+dfsg-5 [183 kB]
#5 103.5 Get:14 http://deb.debian.org/debian bookworm/main amd64 libnghttp2-14 amd64 1.52.0-1+deb12u3 [72.4 kB]
#5 103.6 Get:15 http://deb.debian.org/debian bookworm/main amd64 libpsl5 amd64 0.21.2-1 [58.7 kB]
#5 103.7 Get:16 http://deb.debian.org/debian bookworm/main amd64 librtmp1 amd64 2.4+20151223.gitfa8646d.1-2+b2 [60.8 kB]
#5 103.8 Get:17 http://deb.debian.org/debian-security bookworm-security/main amd64 libssh2-1 amd64 1.10.0-3+deb12u1 [176 kB]
#5 104.3 Get:18 http://deb.debian.org/debian bookworm/main amd64 libcurl4 amd64 7.88.1-10+deb12u15 [392 kB]
#5 106.1 Get:19 http://deb.debian.org/debian bookworm/main amd64 curl amd64 7.88.1-10+deb12u15 [316 kB]
#5 107.7 Get:20 http://deb.debian.org/debian bookworm/main amd64 libldap-common all 2.5.13+dfsg-5 [29.3 kB]
#5 107.9 Get:21 http://deb.debian.org/debian-security bookworm-security/main amd64 libsasl2-modules amd64 2.1.28+dfsg-10+deb12u1 [66.9 kB]
#5 108.1 Get:22 http://deb.debian.org/debian bookworm/main amd64 publicsuffix all 20230209.2326-1 [126 kB]
#5 126.2 debconf: delaying package configuration, since apt-utils is not installed
#5 127.5 Fetched 6132 kB in 29s (210 kB/s)
#5 129.3 Selecting previously unselected package libssl3:amd64.
(Reading database ... 6096 files and directories currently installed.)
#5 130.2 Preparing to unpack .../00-libssl3_3.0.22-1~deb12u2_amd64.deb ...
#5 130.5 Unpacking libssl3:amd64 (3.0.22-1~deb12u2) ...
#5 133.9 Selecting previously unselected package openssl.
#5 133.9 Preparing to unpack .../01-openssl_3.0.22-1~deb12u2_amd64.deb ...
#5 134.1 Unpacking openssl (3.0.22-1~deb12u2) ...
#5 137.9 Selecting previously unselected package ca-certificates.
#5 137.9 Preparing to unpack .../02-ca-certificates_20250419~deb12u2_all.deb ...
#5 138.0 Unpacking ca-certificates (20250419~deb12u2) ...
#5 142.1 Selecting previously unselected package krb5-locales.
#5 142.1 Preparing to unpack .../03-krb5-locales_1.20.1-2+deb12u5_all.deb ...
#5 142.4 Unpacking krb5-locales (1.20.1-2+deb12u5) ...
#5 144.2 Selecting previously unselected package libbrotli1:amd64.
#5 144.2 Preparing to unpack .../04-libbrotli1_1.0.9-2+deb12u1_amd64.deb ...
#5 144.4 Unpacking libbrotli1:amd64 (1.0.9-2+deb12u1) ...
#5 145.7 Selecting previously unselected package libkrb5support0:amd64.
#5 145.7 Preparing to unpack .../05-libkrb5support0_1.20.1-2+deb12u5_amd64.deb ...
#5 145.8 Unpacking libkrb5support0:amd64 (1.20.1-2+deb12u5) ...
#5 147.3 Selecting previously unselected package libk5crypto3:amd64.
#5 147.3 Preparing to unpack .../06-libk5crypto3_1.20.1-2+deb12u5_amd64.deb ...
#5 147.5 Unpacking libk5crypto3:amd64 (1.20.1-2+deb12u5) ...
#5 149.8 Selecting previously unselected package libkeyutils1:amd64.
#5 149.8 Preparing to unpack .../07-libkeyutils1_1.6.3-2_amd64.deb ...
#5 150.4 Unpacking libkeyutils1:amd64 (1.6.3-2) ...
#5 152.5 Selecting previously unselected package libkrb5-3:amd64.
#5 152.5 Preparing to unpack .../08-libkrb5-3_1.20.1-2+deb12u5_amd64.deb ...
#5 152.7 Unpacking libkrb5-3:amd64 (1.20.1-2+deb12u5) ...
#5 154.7 Selecting previously unselected package libgssapi-krb5-2:amd64.
#5 154.7 Preparing to unpack .../09-libgssapi-krb5-2_1.20.1-2+deb12u5_amd64.deb ...
#5 156.9 Unpacking libgssapi-krb5-2:amd64 (1.20.1-2+deb12u5) ...
#5 158.7 Selecting previously unselected package libsasl2-modules-db:amd64.
#5 158.7 Preparing to unpack .../10-libsasl2-modules-db_2.1.28+dfsg-10+deb12u1_amd64.deb ...
#5 159.2 Unpacking libsasl2-modules-db:amd64 (2.1.28+dfsg-10+deb12u1) ...
#5 161.1 Selecting previously unselected package libsasl2-2:amd64.
#5 161.1 Preparing to unpack .../11-libsasl2-2_2.1.28+dfsg-10+deb12u1_amd64.deb ...
#5 161.2 Unpacking libsasl2-2:amd64 (2.1.28+dfsg-10+deb12u1) ...
#5 162.5 Selecting previously unselected package libldap-2.5-0:amd64.
#5 162.5 Preparing to unpack .../12-libldap-2.5-0_2.5.13+dfsg-5_amd64.deb ...
#5 162.7 Unpacking libldap-2.5-0:amd64 (2.5.13+dfsg-5) ...
#5 165.1 Selecting previously unselected package libnghttp2-14:amd64.
#5 165.1 Preparing to unpack .../13-libnghttp2-14_1.52.0-1+deb12u3_amd64.deb ...
#5 165.2 Unpacking libnghttp2-14:amd64 (1.52.0-1+deb12u3) ...
#5 168.6 Selecting previously unselected package libpsl5:amd64.
#5 168.6 Preparing to unpack .../14-libpsl5_0.21.2-1_amd64.deb ...
#5 168.8 Unpacking libpsl5:amd64 (0.21.2-1) ...
#5 170.0 Selecting previously unselected package librtmp1:amd64.
#5 170.0 Preparing to unpack .../15-librtmp1_2.4+20151223.gitfa8646d.1-2+b2_amd64.deb ...
#5 170.2 Unpacking librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2+b2) ...
#5 171.9 Selecting previously unselected package libssh2-1:amd64.
#5 172.0 Preparing to unpack .../16-libssh2-1_1.10.0-3+deb12u1_amd64.deb ...
#5 172.2 Unpacking libssh2-1:amd64 (1.10.0-3+deb12u1) ...
#5 174.4 Selecting previously unselected package libcurl4:amd64.
#5 174.4 Preparing to unpack .../17-libcurl4_7.88.1-10+deb12u15_amd64.deb ...
#5 174.8 Unpacking libcurl4:amd64 (7.88.1-10+deb12u15) ...
#5 177.2 Selecting previously unselected package curl.
#5 177.2 Preparing to unpack .../18-curl_7.88.1-10+deb12u15_amd64.deb ...
#5 177.6 Unpacking curl (7.88.1-10+deb12u15) ...
#5 179.6 Selecting previously unselected package libldap-common.
#5 179.6 Preparing to unpack .../19-libldap-common_2.5.13+dfsg-5_all.deb ...
#5 179.8 Unpacking libldap-common (2.5.13+dfsg-5) ...
#5 182.5 Selecting previously unselected package libsasl2-modules:amd64.
#5 182.5 Preparing to unpack .../20-libsasl2-modules_2.1.28+dfsg-10+deb12u1_amd64.deb ...
#5 183.0 Unpacking libsasl2-modules:amd64 (2.1.28+dfsg-10+deb12u1) ...
#5 184.0 Selecting previously unselected package publicsuffix.
#5 184.0 Preparing to unpack .../21-publicsuffix_20230209.2326-1_all.deb ...
#5 184.2 Unpacking publicsuffix (20230209.2326-1) ...
#5 185.8 Setting up libkeyutils1:amd64 (1.6.3-2) ...
#5 186.8 Setting up libpsl5:amd64 (0.21.2-1) ...
#5 187.3 Setting up libbrotli1:amd64 (1.0.9-2+deb12u1) ...
#5 187.9 Setting up libssl3:amd64 (3.0.22-1~deb12u2) ...
#5 188.5 Setting up libnghttp2-14:amd64 (1.52.0-1+deb12u3) ...
#5 189.4 Setting up krb5-locales (1.20.1-2+deb12u5) ...
#5 190.3 Setting up libldap-common (2.5.13+dfsg-5) ...
#5 191.0 Setting up libkrb5support0:amd64 (1.20.1-2+deb12u5) ...
#5 192.1 Setting up libsasl2-modules-db:amd64 (2.1.28+dfsg-10+deb12u1) ...
#5 193.1 Setting up librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2+b2) ...
#5 194.2 Setting up libk5crypto3:amd64 (1.20.1-2+deb12u5) ...
#5 196.1 Setting up libsasl2-2:amd64 (2.1.28+dfsg-10+deb12u1) ...
#5 197.1 Setting up libssh2-1:amd64 (1.10.0-3+deb12u1) ...
#5 197.8 Setting up libkrb5-3:amd64 (1.20.1-2+deb12u5) ...
#5 199.4 Setting up openssl (3.0.22-1~deb12u2) ...
#5 200.3 Setting up publicsuffix (20230209.2326-1) ...
#5 200.8 Setting up libsasl2-modules:amd64 (2.1.28+dfsg-10+deb12u1) ...
#5 201.4 Setting up libldap-2.5-0:amd64 (2.5.13+dfsg-5) ...
#5 202.0 Setting up ca-certificates (20250419~deb12u2) ...
#5 204.9 debconf: unable to initialize frontend: Dialog
#5 204.9 debconf: (TERM is not set, so the dialog frontend is not usable.)
#5 204.9 debconf: falling back to frontend: Readline
#5 204.9 debconf: unable to initialize frontend: Readline
#5 204.9 debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC contains: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.36.0 /usr/local/share/perl/5.36.0 /usr/lib/x86_64-linux-gnu/perl5/5.36 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.36 /usr/share/perl/5.36 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 7.)
#5 204.9 debconf: falling back to frontend: Teletype
#5 226.8 Updating certificates in /etc/ssl/certs...
#5 243.7 148 added, 0 removed; done.
#5 244.9 Setting up libgssapi-krb5-2:amd64 (1.20.1-2+deb12u5) ...
#5 245.4 Setting up libcurl4:amd64 (7.88.1-10+deb12u15) ...
#5 246.1 Setting up curl (7.88.1-10+deb12u15) ...
#5 247.1 Processing triggers for libc-bin (2.36-9+deb12u15) ...
#5 248.7 Processing triggers for ca-certificates (20250419~deb12u2) ...
#5 249.0 Updating certificates in /etc/ssl/certs...
#5 258.3 0 added, 0 removed; done.
#5 258.3 Running hooks in /etc/ca-certificates/update.d...
#5 258.4 done.
#5 DONE 260.2s

#6 exporting to image
#6 exporting layers
#6 exporting layers 40.3s done
#6 exporting manifest sha256:ab2e11aa7dd6f96b76ad4a92c94fe2857ba5c1c07ec3c0315ee08991ca79b546
#6 exporting manifest sha256:ab2e11aa7dd6f96b76ad4a92c94fe2857ba5c1c07ec3c0315ee08991ca79b546 0.8s done
#6 exporting config sha256:55d1ac717e7fe1e00b4e083e4944302339d4c8036e7e92564572ff3835ab15ef
#6 exporting config sha256:55d1ac717e7fe1e00b4e083e4944302339d4c8036e7e92564572ff3835ab15ef 0.7s done
#6 exporting attestation manifest sha256:0bbd1406304b0f7db423eca0156b1139b8d09484a05afbfb78794ac3c267a644
#6 exporting attestation manifest sha256:0bbd1406304b0f7db423eca0156b1139b8d09484a05afbfb78794ac3c267a644 1.1s done
#6 exporting manifest list sha256:81c928b435dd313bd52ea405663a6e24d04856cda9060b22b8513cac16c50e0e
#6 exporting manifest list sha256:81c928b435dd313bd52ea405663a6e24d04856cda9060b22b8513cac16c50e0e 0.7s done
#6 naming to docker.io/library/apt:latest
#6 naming to docker.io/library/apt:latest 0.2s done
#6 unpacking to docker.io/library/apt:latest
#6 unpacking to docker.io/library/apt:latest 15.0s done
#6 DONE 59.8s
[exit 0]
```

## `docker history apt`

```text
IMAGE          CREATED              CREATED BY                                      SIZE      COMMENT
81c928b435dd   About a minute ago   RUN /bin/sh -c apt-get update && apt-get ins…   36.8MB    buildkit.dockerfile.v0
<missing>      13 days ago          CMD ["node"]                                    0B        buildkit.dockerfile.v0
<missing>      13 days ago          ENTRYPOINT ["docker-entrypoint.sh"]             0B        buildkit.dockerfile.v0
<missing>      13 days ago          COPY docker-entrypoint.sh /usr/local/bin/ # …   20.5kB    buildkit.dockerfile.v0
<missing>      13 days ago          RUN /bin/sh -c set -ex   && savedAptMark="$(…   7.33MB    buildkit.dockerfile.v0
<missing>      13 days ago          ENV YARN_VERSION=1.22.22                        0B        buildkit.dockerfile.v0
<missing>      13 days ago          RUN /bin/sh -c ARCH= OPENSSL_ARCH= && dpkgAr…   157MB     buildkit.dockerfile.v0
<missing>      13 days ago          ENV NODE_VERSION=24.24.0                        0B        buildkit.dockerfile.v0
<missing>      13 days ago          RUN /bin/sh -c groupadd --gid 1000 node   &&…   69.6kB    buildkit.dockerfile.v0
<missing>      2 weeks ago          # debian.sh --arch 'amd64' out/ 'bookworm' '…   85.3MB    debuerreotype 0.18
[exit 0]
```

## `docker build --progress=plain -f Aptno .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Aptno
#1 transferring dockerfile:
#1 transferring dockerfile: 78B 0.0s done
#1 DONE 0.2s

#2 [internal] load metadata for docker.io/library/node:24-slim
#2 DONE 0.3s

#3 [internal] load .dockerignore
#3 transferring context: 2B 0.0s done
#3 DONE 0.2s

#4 [1/2] FROM docker.io/library/node:24-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202
#4 resolve docker.io/library/node:24-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202
#4 resolve docker.io/library/node:24-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202 0.6s done
#4 CACHED

#5 [2/2] RUN apt-get install -y curl
#5 3.169 Reading package lists...
#5 3.345 Building dependency tree...
#5 3.356 Reading state information...
#5 3.416 E: Unable to locate package curl
#5 ERROR: process "/bin/sh -c apt-get install -y curl" did not complete successfully: exit code: 100
------
 > [2/2] RUN apt-get install -y curl:

3.345 Building dependency tree...
3.356 Reading state information...
3.416 E: Unable to locate package curl
------
Aptno:2
--------------------
   1 |     FROM node:24-slim
   2 | >>> RUN apt-get install -y curl
   3 |
--------------------
ERROR: failed to build: failed to solve: process "/bin/sh -c apt-get install -y curl" did not complete successfully: exit code: 100
[exit 1]
```

## `docker build --progress=plain -f NpmNoPkg .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from NpmNoPkg
#1 transferring dockerfile: 84B 0.0s done
#1 DONE 0.1s

#2 [internal] load metadata for docker.io/library/node:24-alpine
#2 DONE 0.3s

#3 [internal] load .dockerignore
#3 transferring context: 2B 0.0s done
#3 DONE 0.2s

#4 [1/3] FROM docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
#4 resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
#4 resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f 0.3s done
#4 DONE 0.3s

#5 [2/3] WORKDIR /app
#5 CACHED

#6 [3/3] RUN npm install
#6 16.22 npm error code ENOENT
#6 16.23 npm error syscall open
#6 16.23 npm error path /app/package.json
#6 16.25 npm error errno -2
#6 16.25 npm error enoent Could not read package.json: Error: ENOENT: no such file or directory, open '/app/package.json'
#6 16.25 npm error enoent This is related to npm not being able to find a file.
#6 16.25 npm error enoent
#6 16.27 npm error A complete log of this run can be found in: /root/.npm/_logs/2027-01-02T00_34_00_587Z-debug-0.log
#6 ERROR: process "/bin/sh -c npm install" did not complete successfully: exit code: 254
------
 > [3/3] RUN npm install:
16.22 npm error code ENOENT
16.23 npm error syscall open
16.23 npm error path /app/package.json
16.25 npm error errno -2
16.25 npm error enoent Could not read package.json: Error: ENOENT: no such file or directory, open '/app/package.json'
16.25 npm error enoent This is related to npm not being able to find a file.
16.25 npm error enoent
16.27 npm error A complete log of this run can be found in: /root/.npm/_logs/2027-01-02T00_34_00_587Z-debug-0.log
------
NpmNoPkg:3
--------------------
   1 |     FROM node:24-alpine
   2 |     WORKDIR /app
   3 | >>> RUN npm install
   4 |
--------------------
ERROR: failed to build: failed to solve: process "/bin/sh -c npm install" did not complete successfully: exit code: 254
[exit 1]
```

## `docker build --progress=plain -f NpmCiNoPkg .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from NpmCiNoPkg
#1 transferring dockerfile: 81B 0.0s done
#1 DONE 0.2s

#2 [internal] load metadata for docker.io/library/node:24-alpine
#2 DONE 0.7s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.1s

#4 [1/3] FROM docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
#4 resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
#4 resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f 0.2s done
#4 DONE 0.2s

#5 [2/3] WORKDIR /app
#5 CACHED

#6 [3/3] RUN npm ci
#6 10.06 npm error code EUSAGE
#6 10.26 npm error
#6 10.26 npm error The `npm ci` command can only install with an existing package-lock.json or
#6 10.26 npm error npm-shrinkwrap.json with lockfileVersion >= 1. Run an install with npm@5 or
#6 10.26 npm error later to generate a package-lock.json file, then try again.
#6 10.26 npm error
#6 10.26 npm error Clean install a project
#6 10.26 npm error
#6 10.26 npm error Usage:
#6 10.26 npm error npm ci
#6 10.26 npm error
#6 10.26 npm error Options:
#6 10.26 npm error [--install-strategy <hoisted|nested|shallow|linked>] [--legacy-bundling]
#6 10.26 npm error [--global-style] [--omit <dev|optional|peer> [--omit <dev|optional|peer> ...]]
#6 10.26 npm error [--include <prod|dev|optional|peer> [--include <prod|dev|optional|peer> ...]]
#6 10.26 npm error [--strict-peer-deps] [--foreground-scripts] [--ignore-scripts]
#6 10.26 npm error [--allow-directory <all|none|root>] [--allow-file <all|none|root>]
#6 10.26 npm error [--allow-git <all|none|root>] [--allow-remote <all|none|root>]
#6 10.26 npm error [--allow-scripts <package-list> [--allow-scripts <package-list> ...]]
#6 10.26 npm error [--strict-allow-scripts] [--dangerously-allow-all-scripts] [--no-audit]
#6 10.26 npm error [--no-bin-links] [--no-fund] [--dry-run]
#6 10.26 npm error [-w|--workspace <workspace-name> [-w|--workspace <workspace-name> ...]]
#6 10.26 npm error [--workspaces] [--include-workspace-root] [--install-links]
#6 10.26 npm error
#6 10.26 npm error   --install-strategy
#6 10.26 npm error     Sets the strategy for installing packages in node_modules.
#6 10.26 npm error
#6 10.26 npm error   --legacy-bundling
#6 10.26 npm error     Instead of hoisting package installs in `node_modules`, install packages
#6 10.26 npm error
#6 10.26 npm error   --global-style
#6 10.26 npm error     Only install direct dependencies in the top level `node_modules`,
#6 10.26 npm error
#6 10.26 npm error   --omit
#6 10.26 npm error     Dependency types to omit from the installation tree on disk.
#6 10.26 npm error
#6 10.26 npm error   --include
#6 10.26 npm error     Option that allows for defining which types of dependencies to install.
#6 10.26 npm error
#6 10.26 npm error   --strict-peer-deps
#6 10.26 npm error     If set to `true`, and `--legacy-peer-deps` is not set, then _any_
#6 10.26 npm error
#6 10.26 npm error   --foreground-scripts
#6 10.26 npm error     Run all build scripts (ie, `preinstall`, `install`, and
#6 10.26 npm error
#6 10.26 npm error   --ignore-scripts
#6 10.26 npm error     If true, npm does not run scripts specified in package.json files.
#6 10.26 npm error
#6 10.26 npm error   --allow-directory
#6 10.26 npm error     Limits the ability for npm to install dependencies from directories.
#6 10.26 npm error
#6 10.26 npm error   --allow-file
#6 10.26 npm error     Limits the ability for npm to install dependencies from tarball files.
#6 10.26 npm error
#6 10.26 npm error   --allow-git
#6 10.26 npm error     Limits the ability for npm to fetch dependencies from git references.
#6 10.26 npm error
#6 10.26 npm error   --allow-remote
#6 10.26 npm error     Limits the ability for npm to fetch dependencies from urls.
#6 10.26 npm error
#6 10.26 npm error   --allow-scripts
#6 10.26 npm error     Comma-separated list of packages whose install-time lifecycle scripts
#6 10.26 npm error
#6 10.26 npm error   --strict-allow-scripts
#6 10.26 npm error     If `true`, turn the install-script policy from a warning into a hard
#6 10.26 npm error
#6 10.26 npm error   --dangerously-allow-all-scripts
#6 10.26 npm error     If `true`, bypass the `allowScripts` policy entirely and run every
#6 10.26 npm error
#6 10.26 npm error   --audit
#6 10.26 npm error     When "true" submit audit reports alongside the current npm command to the
#6 10.26 npm error
#6 10.26 npm error   --bin-links
#6 10.26 npm error     Tells npm to create symlinks (or `.cmd` shims on Windows) for package
#6 10.26 npm error
#6 10.26 npm error   --fund
#6 10.26 npm error     When "true" displays the message at the end of each `npm install`
#6 10.26 npm error
#6 10.26 npm error   --dry-run
#6 10.26 npm error     Indicates that you don't want npm to make any changes and that it should
#6 10.26 npm error
#6 10.26 npm error   -w|--workspace
#6 10.26 npm error     Enable running a command in the context of the configured workspaces of the
#6 10.26 npm error
#6 10.26 npm error   --workspaces
#6 10.26 npm error     Set to true to run the command in the context of **all** configured
#6 10.26 npm error
#6 10.26 npm error   --include-workspace-root
#6 10.26 npm error     Include the workspace root when workspaces are enabled for a command.
#6 10.26 npm error
#6 10.26 npm error   --install-links
#6 10.26 npm error     When set file: protocol dependencies will be packed and installed as
#6 10.26 npm error
#6 10.26 npm error
#6 10.26 npm error aliases: clean-install, ic, install-clean, isntall-clean
#6 10.26 npm error
#6 10.26 npm error Run "npm help ci" for more info
#6 10.29 npm error A complete log of this run can be found in: /root/.npm/_logs/2027-01-02T00_34_28_450Z-debug-0.log
#6 ERROR: process "/bin/sh -c npm ci" did not complete successfully: exit code: 1
------
 > [3/3] RUN npm ci:
10.26 npm error     Include the workspace root when workspaces are enabled for a command.
10.26 npm error
10.26 npm error   --install-links
10.26 npm error     When set file: protocol dependencies will be packed and installed as
10.26 npm error
10.26 npm error
10.26 npm error aliases: clean-install, ic, install-clean, isntall-clean
10.26 npm error
10.26 npm error Run "npm help ci" for more info
10.29 npm error A complete log of this run can be found in: /root/.npm/_logs/2027-01-02T00_34_28_450Z-debug-0.log
------
NpmCiNoPkg:3
--------------------
   1 |     FROM node:24-alpine
   2 |     WORKDIR /app
   3 | >>> RUN npm ci
   4 |
--------------------
ERROR: failed to build: failed to solve: process "/bin/sh -c npm ci" did not complete successfully: exit code: 1
[exit 1]
```

## `docker build -f NpmCiNoPkg .`

```text

[+] Building 17.6s (6/6) FINISHED                                                                                                                docker:default
 => [internal] load build definition from NpmCiNoPkg                                                                                                       0.1s
 => => transferring dockerfile: 81B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/node:24-alpine                                                                                          0.3s
 => [internal] load .dockerignore                                                                                                                          0.1s
 => => transferring context: 2B                                                                                                                            0.0s
 => [1/3] FROM docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f                                    0.4s
 => => resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f                                    0.3s
 => CACHED [2/3] WORKDIR /app                                                                                                                              0.0s
 => ERROR [3/3] RUN npm ci                                                                                                                                15.0s
------
 > [3/3] RUN npm ci:
13.61 npm error code EUSAGE
13.75 npm error
13.75 npm error The `npm ci` command can only install with an existing package-lock.json or
13.75 npm error npm-shrinkwrap.json with lockfileVersion >= 1. Run an install with npm@5 or
13.75 npm error later to generate a package-lock.json file, then try again.
13.75 npm error
13.75 npm error Clean install a project
13.75 npm error
13.75 npm error Usage:
13.75 npm error npm ci
13.75 npm error
13.75 npm error Options:
13.75 npm error [--install-strategy <hoisted|nested|shallow|linked>] [--legacy-bundling]
13.75 npm error [--global-style] [--omit <dev|optional|peer> [--omit <dev|optional|peer> ...]]
13.75 npm error [--include <prod|dev|optional|peer> [--include <prod|dev|optional|peer> ...]]
13.75 npm error [--strict-peer-deps] [--foreground-scripts] [--ignore-scripts]
13.75 npm error [--allow-directory <all|none|root>] [--allow-file <all|none|root>]
13.75 npm error [--allow-git <all|none|root>] [--allow-remote <all|none|root>]
13.75 npm error [--allow-scripts <package-list> [--allow-scripts <package-list> ...]]
13.75 npm error [--strict-allow-scripts] [--dangerously-allow-all-scripts] [--no-audit]
13.75 npm error [--no-bin-links] [--no-fund] [--dry-run]
13.75 npm error [-w|--workspace <workspace-name> [-w|--workspace <workspace-name> ...]]
13.75 npm error [--workspaces] [--include-workspace-root] [--install-links]
13.75 npm error
13.75 npm error   --install-strategy
13.75 npm error     Sets the strategy for installing packages in node_modules.
13.75 npm error
13.75 npm error   --legacy-bundling
13.75 npm error     Instead of hoisting package installs in `node_modules`, install packages
13.75 npm error
13.75 npm error   --global-style
13.75 npm error     Only install direct dependencies in the top level `node_modules`,
13.75 npm error
13.75 npm error   --omit
13.75 npm error     Dependency types to omit from the installation tree on disk.
13.75 npm error
13.75 npm error   --include
13.75 npm error     Option that allows for defining which types of dependencies to install.
13.75 npm error
13.75 npm error   --strict-peer-deps
13.75 npm error     If set to `true`, and `--legacy-peer-deps` is not set, then _any_
13.75 npm error
13.75 npm error   --foreground-scripts
13.75 npm error     Run all build scripts (ie, `preinstall`, `install`, and
13.75 npm error
13.75 npm error   --ignore-scripts
13.75 npm error     If true, npm does not run scripts specified in package.json files.
13.75 npm error
13.75 npm error   --allow-directory
13.75 npm error     Limits the ability for npm to install dependencies from directories.
13.75 npm error
13.75 npm error   --allow-file
13.75 npm error     Limits the ability for npm to install dependencies from tarball files.
13.75 npm error
13.75 npm error   --allow-git
13.75 npm error     Limits the ability for npm to fetch dependencies from git references.
13.75 npm error
13.75 npm error   --allow-remote
13.75 npm error     Limits the ability for npm to fetch dependencies from urls.
13.75 npm error
13.75 npm error   --allow-scripts
13.75 npm error     Comma-separated list of packages whose install-time lifecycle scripts
13.75 npm error
13.75 npm error   --strict-allow-scripts
13.75 npm error     If `true`, turn the install-script policy from a warning into a hard
13.75 npm error
13.75 npm error   --dangerously-allow-all-scripts
13.75 npm error     If `true`, bypass the `allowScripts` policy entirely and run every
13.75 npm error
13.75 npm error   --audit
13.75 npm error     When "true" submit audit reports alongside the current npm command to the
13.75 npm error
13.75 npm error   --bin-links
13.75 npm error     Tells npm to create symlinks (or `.cmd` shims on Windows) for package
13.75 npm error
13.75 npm error   --fund
13.75 npm error     When "true" displays the message at the end of each `npm install`
13.75 npm error
13.75 npm error   --dry-run
13.75 npm error     Indicates that you don't want npm to make any changes and that it should
13.75 npm error
13.75 npm error   -w|--workspace
13.75 npm error     Enable running a command in the context of the configured workspaces of the
13.75 npm error
13.75 npm error   --workspaces
13.75 npm error     Set to true to run the command in the context of **all** configured
13.75 npm error
13.75 npm error   --include-workspace-root
13.75 npm error     Include the workspace root when workspaces are enabled for a command.
13.75 npm error
13.75 npm error   --install-links
13.75 npm error     When set file: protocol dependencies will be packed and installed as
13.75 npm error
13.75 npm error
13.75 npm error aliases: clean-install, ic, install-clean, isntall-clean
13.75 npm error
13.75 npm error Run "npm help ci" for more info
13.79 npm error A complete log of this run can be found in: /root/.npm/_logs/2027-01-02T00_34_45_975Z-debug-0.log
------
NpmCiNoPkg:3
--------------------
   1 |     FROM node:24-alpine
   2 |     WORKDIR /app
   3 | >>> RUN npm ci
   4 |
--------------------
ERROR: failed to build: failed to solve: process "/bin/sh -c npm ci" did not complete successfully: exit code: 1
[exit 1]
```

## `docker build --progress=plain -f NpmCiNoLock .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from NpmCiNoLock
#1 transferring dockerfile: 102B 0.0s done
#1 DONE 0.1s

#2 [internal] load metadata for docker.io/library/node:24-alpine
#2 DONE 0.3s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.2s

#4 [internal] load build context
#4 DONE 0.0s

#5 [1/4] FROM docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
#5 resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
#5 resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f 0.2s done
#5 DONE 0.2s

#6 [2/4] WORKDIR /app
#6 CACHED

#4 [internal] load build context
#4 transferring context: 70B 0.0s done
#4 DONE 0.5s

#7 [3/4] COPY package.json .
#7 DONE 0.6s

#8 [4/4] RUN npm ci
#8 8.965 npm error code EUSAGE
#8 9.000 npm error
#8 9.000 npm error The `npm ci` command can only install with an existing package-lock.json or
#8 9.000 npm error npm-shrinkwrap.json with lockfileVersion >= 1. Run an install with npm@5 or
#8 9.000 npm error later to generate a package-lock.json file, then try again.
#8 9.000 npm error
#8 9.000 npm error Clean install a project
#8 9.000 npm error
#8 9.000 npm error Usage:
#8 9.000 npm error npm ci
#8 9.000 npm error
#8 9.000 npm error Options:
#8 9.000 npm error [--install-strategy <hoisted|nested|shallow|linked>] [--legacy-bundling]
#8 9.000 npm error [--global-style] [--omit <dev|optional|peer> [--omit <dev|optional|peer> ...]]
#8 9.000 npm error [--include <prod|dev|optional|peer> [--include <prod|dev|optional|peer> ...]]
#8 9.000 npm error [--strict-peer-deps] [--foreground-scripts] [--ignore-scripts]
#8 9.000 npm error [--allow-directory <all|none|root>] [--allow-file <all|none|root>]
#8 9.000 npm error [--allow-git <all|none|root>] [--allow-remote <all|none|root>]
#8 9.000 npm error [--allow-scripts <package-list> [--allow-scripts <package-list> ...]]
#8 9.000 npm error [--strict-allow-scripts] [--dangerously-allow-all-scripts] [--no-audit]
#8 9.000 npm error [--no-bin-links] [--no-fund] [--dry-run]
#8 9.000 npm error [-w|--workspace <workspace-name> [-w|--workspace <workspace-name> ...]]
#8 9.000 npm error [--workspaces] [--include-workspace-root] [--install-links]
#8 9.000 npm error
#8 9.000 npm error   --install-strategy
#8 9.000 npm error     Sets the strategy for installing packages in node_modules.
#8 9.000 npm error
#8 9.000 npm error   --legacy-bundling
#8 9.000 npm error     Instead of hoisting package installs in `node_modules`, install packages
#8 9.000 npm error
#8 9.000 npm error   --global-style
#8 9.000 npm error     Only install direct dependencies in the top level `node_modules`,
#8 9.000 npm error
#8 9.000 npm error   --omit
#8 9.000 npm error     Dependency types to omit from the installation tree on disk.
#8 9.000 npm error
#8 9.000 npm error   --include
#8 9.000 npm error     Option that allows for defining which types of dependencies to install.
#8 9.000 npm error
#8 9.000 npm error   --strict-peer-deps
#8 9.000 npm error     If set to `true`, and `--legacy-peer-deps` is not set, then _any_
#8 9.000 npm error
#8 9.000 npm error   --foreground-scripts
#8 9.000 npm error     Run all build scripts (ie, `preinstall`, `install`, and
#8 9.000 npm error
#8 9.000 npm error   --ignore-scripts
#8 9.000 npm error     If true, npm does not run scripts specified in package.json files.
#8 9.000 npm error
#8 9.000 npm error   --allow-directory
#8 9.000 npm error     Limits the ability for npm to install dependencies from directories.
#8 9.000 npm error
#8 9.000 npm error   --allow-file
#8 9.000 npm error     Limits the ability for npm to install dependencies from tarball files.
#8 9.000 npm error
#8 9.000 npm error   --allow-git
#8 9.000 npm error     Limits the ability for npm to fetch dependencies from git references.
#8 9.000 npm error
#8 9.000 npm error   --allow-remote
#8 9.000 npm error     Limits the ability for npm to fetch dependencies from urls.
#8 9.000 npm error
#8 9.000 npm error   --allow-scripts
#8 9.000 npm error     Comma-separated list of packages whose install-time lifecycle scripts
#8 9.000 npm error
#8 9.000 npm error   --strict-allow-scripts
#8 9.000 npm error     If `true`, turn the install-script policy from a warning into a hard
#8 9.000 npm error
#8 9.000 npm error   --dangerously-allow-all-scripts
#8 9.000 npm error     If `true`, bypass the `allowScripts` policy entirely and run every
#8 9.000 npm error
#8 9.000 npm error   --audit
#8 9.000 npm error     When "true" submit audit reports alongside the current npm command to the
#8 9.000 npm error
#8 9.000 npm error   --bin-links
#8 9.000 npm error     Tells npm to create symlinks (or `.cmd` shims on Windows) for package
#8 9.000 npm error
#8 9.000 npm error   --fund
#8 9.000 npm error     When "true" displays the message at the end of each `npm install`
#8 9.000 npm error
#8 9.000 npm error   --dry-run
#8 9.000 npm error     Indicates that you don't want npm to make any changes and that it should
#8 9.000 npm error
#8 9.000 npm error   -w|--workspace
#8 9.000 npm error     Enable running a command in the context of the configured workspaces of the
#8 9.000 npm error
#8 9.000 npm error   --workspaces
#8 9.000 npm error     Set to true to run the command in the context of **all** configured
#8 9.000 npm error
#8 9.000 npm error   --include-workspace-root
#8 9.000 npm error     Include the workspace root when workspaces are enabled for a command.
#8 9.000 npm error
#8 9.000 npm error   --install-links
#8 9.000 npm error     When set file: protocol dependencies will be packed and installed as
#8 9.000 npm error
#8 9.000 npm error
#8 9.000 npm error aliases: clean-install, ic, install-clean, isntall-clean
#8 9.000 npm error
#8 9.000 npm error Run "npm help ci" for more info
#8 9.013 npm error A complete log of this run can be found in: /root/.npm/_logs/2027-01-02T00_35_08_715Z-debug-0.log
#8 ERROR: process "/bin/sh -c npm ci" did not complete successfully: exit code: 1
------
 > [4/4] RUN npm ci:
9.000 npm error     Include the workspace root when workspaces are enabled for a command.
9.000 npm error
9.000 npm error   --install-links
9.000 npm error     When set file: protocol dependencies will be packed and installed as
9.000 npm error
9.000 npm error
9.000 npm error aliases: clean-install, ic, install-clean, isntall-clean
9.000 npm error
9.000 npm error Run "npm help ci" for more info
9.013 npm error A complete log of this run can be found in: /root/.npm/_logs/2027-01-02T00_35_08_715Z-debug-0.log
------
NpmCiNoLock:4
--------------------
   2 |     WORKDIR /app
   3 |     COPY package.json .
   4 | >>> RUN npm ci
   5 |
--------------------
ERROR: failed to build: failed to solve: process "/bin/sh -c npm ci" did not complete successfully: exit code: 1
[exit 1]
```

## `docker build --progress=plain -t npmi -f NpmInstall .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from NpmInstall
#1 transferring dockerfile: 117B 0.0s done
#1 DONE 0.1s

#2 [internal] load metadata for docker.io/library/node:24-alpine
#2 DONE 1.1s

#3 [internal] load .dockerignore
#3 transferring context: 2B 0.0s done
#3 DONE 0.3s

#4 [internal] load build context
#4 DONE 0.0s

#5 [1/5] FROM docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
#5 resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
#5 resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f 0.3s done
#5 DONE 0.4s

#4 [internal] load build context
#4 transferring context: 33B 0.0s done
#4 DONE 0.2s

#6 [2/5] WORKDIR /app
#6 CACHED

#7 [3/5] COPY package.json .
#7 CACHED

#8 [4/5] RUN npm install
#8 11.14
#8 11.14 up to date, audited 1 package in 7s
#8 11.16
#8 11.16 found 0 vulnerabilities
#8 11.19 npm notice
#8 11.19 npm notice New major version of npm available! 11.21.3 -> 12.2.3
#8 11.19 npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3
#8 11.19 npm notice To update run: npm install -g npm@12.2.3
#8 11.19 npm notice
#8 DONE 12.5s

#9 [5/5] RUN ls -la
#9 2.964 total 16
#9 2.968 drwxr-xr-x    1 root     root          4096 Jan  2 00:35 .
#9 2.968 drwxr-xr-x    1 root     root          4096 Jan  2 00:35 ..
#9 2.968 -rw-r--r--    1 root     root           165 Jan  2 00:35 package-lock.json
#9 2.968 -rwxr-xr-x    1 root     root            31 Jan  2 00:23 package.json
#9 DONE 3.3s

#10 exporting to image
#10 exporting layers
#10 exporting layers 5.6s done
#10 exporting manifest sha256:46a21b3729dec6ffa8f77bac0a30085427336c7e7fabce5f4905f6b51ff831e8
#10 exporting manifest sha256:46a21b3729dec6ffa8f77bac0a30085427336c7e7fabce5f4905f6b51ff831e8 0.7s done
#10 exporting config sha256:f9e5eef0b43084fe2304755dd39113fb288f6efa935775b36e309a338495e15e
#10 exporting config sha256:f9e5eef0b43084fe2304755dd39113fb288f6efa935775b36e309a338495e15e 0.7s done
#10 exporting attestation manifest sha256:d199fbbb05e2d0d393a9c42fffe6d61c60369de71703756eae72b3add34c7a94
#10 exporting attestation manifest sha256:d199fbbb05e2d0d393a9c42fffe6d61c60369de71703756eae72b3add34c7a94 0.5s done
#10 exporting manifest list sha256:e3d8b4a66142bcdd0f114f02296b52dd8a2aeba63dbe65d6c8c8640600b0264c
#10 exporting manifest list sha256:e3d8b4a66142bcdd0f114f02296b52dd8a2aeba63dbe65d6c8c8640600b0264c 0.2s done
#10 naming to docker.io/library/npmi:latest
#10 naming to docker.io/library/npmi:latest 0.0s done
#10 unpacking to docker.io/library/npmi:latest
#10 unpacking to docker.io/library/npmi:latest 2.3s done
#10 DONE 11.0s
[exit 0]
```

## `docker history npmi`

```text
IMAGE          CREATED          CREATED BY                                      SIZE      COMMENT
e3d8b4a66142   14 seconds ago   RUN /bin/sh -c ls -la # buildkit                4.1kB     buildkit.dockerfile.v0
<missing>      18 seconds ago   RUN /bin/sh -c npm install # buildkit           2.73MB    buildkit.dockerfile.v0
<missing>      46 seconds ago   COPY package.json . # buildkit                  12.3kB    buildkit.dockerfile.v0
<missing>      44 minutes ago   WORKDIR /app                                    8.19kB    buildkit.dockerfile.v0
<missing>      2 weeks ago      CMD ["node"]                                    0B        buildkit.dockerfile.v0
<missing>      2 weeks ago      ENTRYPOINT ["docker-entrypoint.sh"]             0B        buildkit.dockerfile.v0
<missing>      2 weeks ago      COPY docker-entrypoint.sh /usr/local/bin/ # …   20.5kB    buildkit.dockerfile.v0
<missing>      2 weeks ago      RUN /bin/sh -c apk add --no-cache --virtual …   5.48MB    buildkit.dockerfile.v0
<missing>      2 weeks ago      ENV YARN_VERSION=1.22.22                        0B        buildkit.dockerfile.v0
<missing>      2 weeks ago      RUN /bin/sh -c addgroup -g 1000 node     && …   167MB     buildkit.dockerfile.v0
<missing>      2 weeks ago      ENV NODE_VERSION=24.24.0                        0B        buildkit.dockerfile.v0
<missing>      2 weeks ago      CMD ["/bin/sh"]                                 0B        buildkit.dockerfile.v0
<missing>      2 weeks ago      ADD alpine-minirootfs-3.25.1-x86_64.tar.gz /…   9.12MB    buildkit.dockerfile.v0
[exit 0]
```

## `docker build --progress=plain -f NpmRun .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from NpmRun
#1 transferring dockerfile: 104B 0.0s done
#1 DONE 0.6s

#2 [internal] load metadata for docker.io/library/node:24-alpine
#2 DONE 1.1s

#3 [internal] load .dockerignore
#3 transferring context:
#3 transferring context: 2B 0.0s done
#3 DONE 0.2s

#4 [internal] load build context
#4 DONE 0.0s

#5 [1/4] FROM docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
#5 resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
#5 resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f 0.3s done
#5 DONE 0.3s

#4 [internal] load build context
#4 transferring context: 33B 0.0s done
#4 DONE 0.1s

#6 [2/4] WORKDIR /app
#6 CACHED

#7 [3/4] COPY package.json .
#7 CACHED

#8 [4/4] RUN npm run build
#8 5.827 npm error Missing script: "build"
#8 5.827 npm error
#8 5.827 npm error To see a list of scripts, run:
#8 5.827 npm error   npm run
#8 5.849 npm error A complete log of this run can be found in: /root/.npm/_logs/2027-01-02T00_35_58_562Z-debug-0.log
#8 ERROR: process "/bin/sh -c npm run build" did not complete successfully: exit code: 1
------
 > [4/4] RUN npm run build:
5.827 npm error Missing script: "build"
5.827 npm error
5.827 npm error To see a list of scripts, run:
5.827 npm error   npm run
5.849 npm error A complete log of this run can be found in: /root/.npm/_logs/2027-01-02T00_35_58_562Z-debug-0.log
------
NpmRun:4
--------------------
   2 |     WORKDIR /app
   3 |     COPY package.json .
   4 | >>> RUN npm run build
   5 |
--------------------
ERROR: failed to build: failed to solve: process "/bin/sh -c npm run build" did not complete successfully: exit code: 1
[exit 1]
```

## `docker build --progress=plain -f NpmAlpine .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from NpmAlpine
#1 transferring dockerfile: 59B 0.0s done
#1 DONE 0.2s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.5s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.1s

#4 [1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.2s done
#4 DONE 0.2s

#4 [1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 CACHED

#5 [2/2] RUN npm ci
#5 1.257 /bin/sh: line 0: npm: not found
#5 ERROR: process "/bin/sh -c npm ci" did not complete successfully: exit code: 127
------
 > [2/2] RUN npm ci:
1.257 /bin/sh: line 0: npm: not found
------
NpmAlpine:2
--------------------
   1 |     FROM alpine
   2 | >>> RUN npm ci
   3 |
--------------------
ERROR: failed to build: failed to solve: process "/bin/sh -c npm ci" did not complete successfully: exit code: 127
[exit 1]
```

## `docker build --progress=plain -f PipNone .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from PipNone
#1 transferring dockerfile: 26B
#1 transferring dockerfile: 92B 0.0s done
#1 DONE 0.3s

#2 [internal] load metadata for docker.io/library/python:3.14-slim
#2 DONE 0.5s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.4s

#4 [1/2] FROM docker.io/library/python:3.14-slim@sha256:6d1ef73b35eb9aa9e2e268517bc82e2e8ec7a74dbac397b46c70b020331084d0
#4 resolve docker.io/library/python:3.14-slim@sha256:6d1ef73b35eb9aa9e2e268517bc82e2e8ec7a74dbac397b46c70b020331084d0
#4 resolve docker.io/library/python:3.14-slim@sha256:6d1ef73b35eb9aa9e2e268517bc82e2e8ec7a74dbac397b46c70b020331084d0 0.4s done
#4 DONE 1.6s

#5 [2/2] RUN pip install -r requirements.txt
#5 26.57
#5 26.57 [notice] A new release of pip is available: 26.3 -> 26.3.1
#5 26.57 [notice] To update, run: pip install --upgrade pip
#5 26.59 ERROR: Could not open requirements file: [Errno 2] No such file or directory: 'requirements.txt'
#5 ERROR: process "/bin/sh -c pip install -r requirements.txt" did not complete successfully: exit code: 1
------
 > [2/2] RUN pip install -r requirements.txt:
26.57
26.57 [notice] A new release of pip is available: 26.3 -> 26.3.1
26.57 [notice] To update, run: pip install --upgrade pip
26.59 ERROR: Could not open requirements file: [Errno 2] No such file or directory: 'requirements.txt'
------
PipNone:2
--------------------
   1 |     FROM python:3.14-slim
   2 | >>> RUN pip install -r requirements.txt
   3 |
--------------------
ERROR: failed to build: failed to solve: process "/bin/sh -c pip install -r requirements.txt" did not complete successfully: exit code: 1
[exit 1]
```

## `docker build --progress=plain -f PipNope .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from PipNope
#1 transferring dockerfile: 95B 0.0s done
#1 DONE 0.2s

#2 [internal] load metadata for docker.io/library/python:3.14-slim
#2 DONE 0.4s

#3 [internal] load .dockerignore
#3 transferring context: 2B 0.0s done
#3 DONE 0.1s

#4 [1/2] FROM docker.io/library/python:3.14-slim@sha256:6d1ef73b35eb9aa9e2e268517bc82e2e8ec7a74dbac397b46c70b020331084d0
#4 resolve docker.io/library/python:3.14-slim@sha256:6d1ef73b35eb9aa9e2e268517bc82e2e8ec7a74dbac397b46c70b020331084d0
#4 resolve docker.io/library/python:3.14-slim@sha256:6d1ef73b35eb9aa9e2e268517bc82e2e8ec7a74dbac397b46c70b020331084d0 0.4s done
#4 CACHED

#5 [2/2] RUN pip install nope-not-a-package-xyz
#5 22.71 ERROR: Could not find a version that satisfies the requirement nope-not-a-package-xyz (from versions: none)
#5 22.88
#5 22.88 [notice] A new release of pip is available: 26.3 -> 26.3.1
#5 22.88 [notice] To update, run: pip install --upgrade pip
#5 22.89 ERROR: No matching distribution found for nope-not-a-package-xyz
#5 ERROR: process "/bin/sh -c pip install nope-not-a-package-xyz" did not complete successfully: exit code: 1
------
 > [2/2] RUN pip install nope-not-a-package-xyz:
22.71 ERROR: Could not find a version that satisfies the requirement nope-not-a-package-xyz (from versions: none)
22.88
22.88 [notice] A new release of pip is available: 26.3 -> 26.3.1
22.88 [notice] To update, run: pip install --upgrade pip
22.89 ERROR: No matching distribution found for nope-not-a-package-xyz
------
PipNope:2
--------------------
   1 |     FROM python:3.14-slim
   2 | >>> RUN pip install nope-not-a-package-xyz
   3 |
--------------------
ERROR: failed to build: failed to solve: process "/bin/sh -c pip install nope-not-a-package-xyz" did not complete successfully: exit code: 1
[exit 1]
```

## `docker build --progress=plain -t pip -f Pip .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Pip
#1 transferring dockerfile: 81B 0.1s done
#1 DONE 0.3s

#2 [internal] load metadata for docker.io/library/python:3.14-slim
#2 DONE 0.6s

#3 [internal] load .dockerignore
#3 transferring context: 2B 0.0s done
#3 DONE 0.3s

#4 [1/2] FROM docker.io/library/python:3.14-slim@sha256:6d1ef73b35eb9aa9e2e268517bc82e2e8ec7a74dbac397b46c70b020331084d0
#4 resolve docker.io/library/python:3.14-slim@sha256:6d1ef73b35eb9aa9e2e268517bc82e2e8ec7a74dbac397b46c70b020331084d0
#4 resolve docker.io/library/python:3.14-slim@sha256:6d1ef73b35eb9aa9e2e268517bc82e2e8ec7a74dbac397b46c70b020331084d0 0.2s done
#4 DONE 0.2s

#4 [1/2] FROM docker.io/library/python:3.14-slim@sha256:6d1ef73b35eb9aa9e2e268517bc82e2e8ec7a74dbac397b46c70b020331084d0
#4 CACHED

#5 [2/2] RUN pip install flask==3.1.2
#5 18.85 Collecting flask==3.1.2
#5 20.06   Downloading flask-3.1.2-py3-none-any.whl.metadata (3.2 kB)
#5 20.58 Collecting blinker>=1.9.0 (from flask==3.1.2)
#5 20.81   Downloading blinker-1.9.0-py3-none-any.whl.metadata (1.6 kB)
#5 21.47 Collecting click>=8.1.3 (from flask==3.1.2)
#5 21.68   Downloading click-8.5.1-py3-none-any.whl.metadata (2.6 kB)
#5 22.16 Collecting itsdangerous>=2.2.0 (from flask==3.1.2)
#5 22.36   Downloading itsdangerous-2.2.0-py3-none-any.whl.metadata (1.9 kB)
#5 23.11 Collecting jinja2>=3.1.2 (from flask==3.1.2)
#5 23.33   Downloading jinja2-3.1.6-py3-none-any.whl.metadata (2.9 kB)
#5 25.38 Collecting markupsafe>=2.1.1 (from flask==3.1.2)
#5 25.61   Downloading markupsafe-3.0.4-cp314-cp314-manylinux2014_x86_64.manylinux_2_17_x86_64.manylinux_2_28_x86_64.whl.metadata (2.7 kB)
#5 26.64 Collecting werkzeug>=3.1.0 (from flask==3.1.2)
#5 26.92   Downloading werkzeug-3.1.9-py3-none-any.whl.metadata (4.1 kB)
#5 27.43 Downloading flask-3.1.2-py3-none-any.whl (103 kB)
#5 28.20 Downloading blinker-1.9.0-py3-none-any.whl (8.5 kB)
#5 28.59 Downloading click-8.5.1-py3-none-any.whl (126 kB)
#5 29.23 Downloading itsdangerous-2.2.0-py3-none-any.whl (16 kB)
#5 29.71 Downloading jinja2-3.1.6-py3-none-any.whl (134 kB)
#5 30.36 Downloading markupsafe-3.0.4-cp314-cp314-manylinux2014_x86_64.manylinux_2_17_x86_64.manylinux_2_28_x86_64.whl (23 kB)
#5 30.96 Downloading werkzeug-3.1.9-py3-none-any.whl (228 kB)
#5 35.82 Installing collected packages: markupsafe, itsdangerous, click, blinker, werkzeug, jinja2, flask
#5 44.12
#5 44.15 Successfully installed blinker-1.9.0 click-8.5.1 flask-3.1.2 itsdangerous-2.2.0 jinja2-3.1.6 markupsafe-3.0.4 werkzeug-3.1.9
#5 44.16 WARNING: Running pip as the 'root' user can result in broken permissions and conflicting behaviour with the system package manager, possibly rendering your system unusable. It is recommended to use a virtual environment instead: https://pip.pypa.io/warnings/venv. Use the --root-user-action option if you know what you are doing and want to suppress this warning.
#5 44.17
#5 44.17 [notice] A new release of pip is available: 26.3 -> 26.3.1
#5 44.17 [notice] To update, run: pip install --upgrade pip
#5 DONE 46.3s

#6 exporting to image
#6 exporting layers
#6 exporting layers 16.2s done
#6 exporting manifest sha256:5230206084cd8a58d7c84c377ade54dea639dcad340265cbb1ffc450ceb97553
#6 exporting manifest sha256:5230206084cd8a58d7c84c377ade54dea639dcad340265cbb1ffc450ceb97553 0.6s done
#6 exporting config sha256:dc579d293ee529ca5cf2a0cdee4ab9e397df1752540eaa144af214d6afe77a97
#6 exporting config sha256:dc579d293ee529ca5cf2a0cdee4ab9e397df1752540eaa144af214d6afe77a97 0.4s done
#6 exporting attestation manifest sha256:1010fad0546469d6a773ad7035dcb579d2554b67f19a0ce53df3a233d80a38d2
#6 exporting attestation manifest sha256:1010fad0546469d6a773ad7035dcb579d2554b67f19a0ce53df3a233d80a38d2 0.2s done
#6 exporting manifest list sha256:1ca4bdb35e64654479b2ce332f5609a330ef4153781718b28cb65ad231b331eb
#6 exporting manifest list sha256:1ca4bdb35e64654479b2ce332f5609a330ef4153781718b28cb65ad231b331eb 0.2s done
#6 naming to docker.io/library/pip:latest
#6 naming to docker.io/library/pip:latest 0.0s done
#6 unpacking to docker.io/library/pip:latest
#6 unpacking to docker.io/library/pip:latest 4.8s done
#6 DONE 22.8s
[exit 0]
```

## `docker build --progress=plain -f GoNone .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from GoNone
#1 transferring dockerfile:
#1 transferring dockerfile: 95B done
#1 DONE 2.2s

#2 [internal] load metadata for docker.io/library/golang:1.27-alpine
#2 DONE 0.1s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.0s

#4 [1/3] FROM docker.io/library/golang:1.27-alpine@sha256:8a75a689dd0c842764e6df05ff6d8a06fd2c2824f3668352f747bef28e6b39fa
#4 resolve docker.io/library/golang:1.27-alpine@sha256:8a75a689dd0c842764e6df05ff6d8a06fd2c2824f3668352f747bef28e6b39fa 0.1s done
#4 DONE 0.1s

#5 [2/3] WORKDIR /src
#5 CACHED

#6 [3/3] RUN go build -o /hello .
#6 1.484 go: go.mod file not found in current directory or any parent directory; see 'go help modules'
#6 ERROR: process "/bin/sh -c go build -o /hello ." did not complete successfully: exit code: 1
------
 > [3/3] RUN go build -o /hello .:
1.484 go: go.mod file not found in current directory or any parent directory; see 'go help modules'
------
GoNone:3
--------------------
   1 |     FROM golang:1.27-alpine
   2 |     WORKDIR /src
   3 | >>> RUN go build -o /hello .
   4 |
--------------------
ERROR: failed to build: failed to solve: process "/bin/sh -c go build -o /hello ." did not complete successfully: exit code: 1
[exit 1]
```

## `docker build --progress=plain -f Versions .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Versions
#1 transferring dockerfile: 121B 0.0s done
#1 DONE 0.1s

#2 [internal] load metadata for docker.io/library/node:24-alpine
#2 DONE 0.1s

#3 [internal] load .dockerignore
#3 transferring context: 2B 0.0s done
#3 DONE 0.1s

#4 [1/2] FROM docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
#4 resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
#4 resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f 0.2s done
#4 DONE 0.2s

#4 [1/2] FROM docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
#4 CACHED

#5 [2/2] RUN node --version && npm --version && node -e "console.log(1+1)"
#5 0.951 v24.24.0
#5 1.722 11.21.3
#5 2.059 2
#5 DONE 2.2s

#6 exporting to image
#6 exporting layers
#6 exporting layers 0.5s done
#6 exporting manifest sha256:6b6e0f8b0eca36d47e5ad397a3b609649b86bb1cc0a011d8eb8e93f15aad71e9 0.1s done
#6 exporting config sha256:746fa054a409655c739cb67923f76578af4270a9e3bad6f079f633cbcf36443a 0.1s done
#6 exporting attestation manifest sha256:f02f79f6a95b3372ee95b9b0559a01bd765a3dd765fe07c32e366d2672cf151e
#6 exporting attestation manifest sha256:f02f79f6a95b3372ee95b9b0559a01bd765a3dd765fe07c32e366d2672cf151e 0.2s done
#6 exporting manifest list sha256:3925d02877d97dbd22d5c866d92bffafb991aea4b1c99f58c571eb2e1b219f9b
#6 exporting manifest list sha256:3925d02877d97dbd22d5c866d92bffafb991aea4b1c99f58c571eb2e1b219f9b 0.1s done
#6 naming to moby-dangling@sha256:3925d02877d97dbd22d5c866d92bffafb991aea4b1c99f58c571eb2e1b219f9b
#6 naming to moby-dangling@sha256:3925d02877d97dbd22d5c866d92bffafb991aea4b1c99f58c571eb2e1b219f9b 0.0s done
#6 unpacking to moby-dangling@sha256:3925d02877d97dbd22d5c866d92bffafb991aea4b1c99f58c571eb2e1b219f9b
#6 unpacking to moby-dangling@sha256:3925d02877d97dbd22d5c866d92bffafb991aea4b1c99f58c571eb2e1b219f9b 0.5s done
#6 DONE 1.7s
[exit 0]
```

## `docker build --progress=plain -f Broken .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Broken
#1 transferring dockerfile: 131B 0.0s done
#1 DONE 0.1s

#2 [internal] load metadata for docker.io/library/golang:1.27-alpine
#2 DONE 0.1s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.1s

#4 [internal] load build context
#4 DONE 0.0s

#5 [1/5] FROM docker.io/library/golang:1.27-alpine@sha256:8a75a689dd0c842764e6df05ff6d8a06fd2c2824f3668352f747bef28e6b39fa
#5 resolve docker.io/library/golang:1.27-alpine@sha256:8a75a689dd0c842764e6df05ff6d8a06fd2c2824f3668352f747bef28e6b39fa 0.1s done
#5 DONE 0.1s

#4 [internal] load build context
#4 transferring context: 176B 0.0s done
#4 DONE 0.1s

#6 [2/5] WORKDIR /src
#6 CACHED

#7 [3/5] COPY go.mod ./
#7 DONE 0.3s

#8 [4/5] COPY bad.txt main.go
#8 DONE 0.2s

#9 [5/5] RUN go build -o /hello .
#9 45.25 # example.com/hello
#9 45.25 ./main.go:6:6: undefined: fmt.Printl
#9 ERROR: process "/bin/sh -c go build -o /hello ." did not complete successfully: exit code: 1
------
 > [5/5] RUN go build -o /hello .:
45.25 # example.com/hello
45.25 ./main.go:6:6: undefined: fmt.Printl
------
Broken:5
--------------------
   3 |     COPY go.mod ./
   4 |     COPY bad.txt main.go
   5 | >>> RUN go build -o /hello .
   6 |
--------------------
ERROR: failed to build: failed to solve: process "/bin/sh -c go build -o /hello ." did not complete successfully: exit code: 1
[exit 1]
```

## `docker build --progress=plain -t express .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Dockerfile
#1 transferring dockerfile:
#1 transferring dockerfile: 150B 0.0s done
#1 DONE 0.9s

#2 [internal] load metadata for docker.io/library/node:24-alpine
#2 DONE 0.7s

#3 [internal] load .dockerignore
#3 transferring context:
#3 transferring context: 53B 0.0s done
#3 DONE 1.1s

#4 [internal] load build context
#4 ...

#5 [1/5] FROM docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
#5 resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f 1.2s done
#5 DONE 1.2s

#4 [internal] load build context
#4 transferring context: 32.06kB 0.0s done
#4 DONE 1.9s

#6 [2/5] WORKDIR /app
#6 CACHED

#7 [3/5] COPY package*.json ./
#7 DONE 1.9s

#8 [4/5] RUN npm ci
#8 36.60
#8 36.60 added 68 packages, and audited 69 packages in 33s
#8 36.60
#8 36.60 31 packages are looking for funding
#8 36.60   run `npm fund` for details
#8 36.61
#8 36.61 found 0 vulnerabilities
#8 36.63 npm notice
#8 36.63 npm notice New major version of npm available! 11.21.3 -> 12.2.3
#8 36.63 npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3
#8 36.63 npm notice To update run: npm install -g npm@12.2.3
#8 36.63 npm notice
#8 DONE 37.5s

#9 [5/5] COPY . .
#9 DONE 0.3s

#10 exporting to image
#10 exporting layers
#10 exporting layers 2.9s done
#10 exporting manifest sha256:0a3b54a3f5d014f43da598afaafb2435eaf12adf00d97ef088811f33cc0cd542 0.0s done
#10 exporting config sha256:903adf895652b13d4726b622ac41e4b8a96d3593719c4765d7fca34fc4b77930 0.0s done
#10 exporting attestation manifest sha256:e186ce46bbf303180d040d85948021faf7b20024e75c04142ac0a159b75afa56
#10 exporting attestation manifest sha256:e186ce46bbf303180d040d85948021faf7b20024e75c04142ac0a159b75afa56 0.0s done
#10 exporting manifest list sha256:c2b74eb12a60db5674adeedfd13bfb28640722dd64cc5a118cb76c391df33f5a 0.0s done
#10 naming to docker.io/library/express:latest done
#10 unpacking to docker.io/library/express:latest
#10 unpacking to docker.io/library/express:latest 2.1s done
#10 DONE 5.3s
[exit 0]
```

## `docker history express`

```text
IMAGE          CREATED          CREATED BY                                      SIZE      COMMENT
c2b74eb12a60   6 seconds ago    CMD ["node" "server.js"]                        0B        buildkit.dockerfile.v0
<missing>      6 seconds ago    EXPOSE 3000/tcp                                 0B        buildkit.dockerfile.v0
<missing>      6 seconds ago    COPY . . # buildkit                             24.6kB    buildkit.dockerfile.v0
<missing>      7 seconds ago    RUN /bin/sh -c npm ci # buildkit                9.81MB    buildkit.dockerfile.v0
<missing>      44 seconds ago   COPY package*.json ./ # buildkit                45.1kB    buildkit.dockerfile.v0
<missing>      49 minutes ago   WORKDIR /app                                    8.19kB    buildkit.dockerfile.v0
<missing>      2 weeks ago      CMD ["node"]                                    0B        buildkit.dockerfile.v0
<missing>      2 weeks ago      ENTRYPOINT ["docker-entrypoint.sh"]             0B        buildkit.dockerfile.v0
<missing>      2 weeks ago      COPY docker-entrypoint.sh /usr/local/bin/ # …   20.5kB    buildkit.dockerfile.v0
<missing>      2 weeks ago      RUN /bin/sh -c apk add --no-cache --virtual …   5.48MB    buildkit.dockerfile.v0
<missing>      2 weeks ago      ENV YARN_VERSION=1.22.22                        0B        buildkit.dockerfile.v0
<missing>      2 weeks ago      RUN /bin/sh -c addgroup -g 1000 node     && …   167MB     buildkit.dockerfile.v0
<missing>      2 weeks ago      ENV NODE_VERSION=24.24.0                        0B        buildkit.dockerfile.v0
<missing>      2 weeks ago      CMD ["/bin/sh"]                                 0B        buildkit.dockerfile.v0
<missing>      2 weeks ago      ADD alpine-minirootfs-3.25.1-x86_64.tar.gz /…   9.12MB    buildkit.dockerfile.v0
[exit 0]
```

## `docker build --progress=plain -t expressi -f Dockerfile.install .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Dockerfile.install
#1 transferring dockerfile: 163B 0.0s done
#1 DONE 0.0s

#2 [internal] load metadata for docker.io/library/node:24-alpine
#2 DONE 0.1s

#3 [internal] load .dockerignore
#3 transferring context: 53B 0.0s done
#3 DONE 0.0s

#4 [internal] load build context
#4 transferring context: 198B 0.0s done
#4 DONE 0.1s

#5 [1/5] FROM docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
#5 resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f 0.1s done
#5 DONE 0.1s

#6 [2/5] WORKDIR /app
#6 CACHED

#7 [3/5] COPY package*.json ./
#7 CACHED

#8 [4/5] RUN npm install
#8 9.208
#8 9.208 added 68 packages, and audited 69 packages in 8s
#8 9.210
#8 9.212 31 packages are looking for funding
#8 9.213   run `npm fund` for details
#8 9.227
#8 9.227 found 0 vulnerabilities
#8 9.236 npm notice
#8 9.236 npm notice New major version of npm available! 11.21.3 -> 12.2.3
#8 9.236 npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3
#8 9.236 npm notice To update run: npm install -g npm@12.2.3
#8 9.236 npm notice
#8 DONE 9.7s

#9 [5/5] COPY . .
#9 DONE 0.2s

#10 exporting to image
#10 exporting layers
#10 exporting layers 2.0s done
#10 exporting manifest sha256:4e5756999f45a57b3e391b4ad5ea66afd16bf85c7e381754b0954f14b0942bba
#10 exporting manifest sha256:4e5756999f45a57b3e391b4ad5ea66afd16bf85c7e381754b0954f14b0942bba 0.1s done
#10 exporting config sha256:deef521e48a43f90c5e113f1a51d30025d47f75adc8747ee7e48c2ab58fd2e64 0.1s done
#10 exporting attestation manifest sha256:1de2fcd05592bac0b047a700640c7d8fb863833ff11f6783b1709e81dfe13206 0.1s done
#10 exporting manifest list sha256:c995d18442734b8032cf38f8834b4949c045029dc16e439908c5659bc3ba2c81
#10 exporting manifest list sha256:c995d18442734b8032cf38f8834b4949c045029dc16e439908c5659bc3ba2c81 0.1s done
#10 naming to docker.io/library/expressi:latest done
#10 unpacking to docker.io/library/expressi:latest
#10 unpacking to docker.io/library/expressi:latest 8.7s done
#10 DONE 11.5s
[exit 0]
```

## `docker run --rm express ls node_modules`

```text
accepts
async-function
async-generator-function
body-parser
bytes
call-bind-apply-helpers
call-bound
content-disposition
content-type
cookie
cookie-signature
debug
depd
dunder-proto
ee-first
encodeurl
es-define-property
es-errors
es-object-atoms
escape-html
etag
express
finalhandler
forwarded
fresh
function-bind
generator-function
get-intrinsic
get-proto
gopd
has-symbols
hasown
http-errors
iconv-lite
inherits
ipaddr.js
is-promise
math-intrinsics
media-typer
merge-descriptors
mime-db
mime-types
ms
negotiator
object-inspect
on-finished
once
parseurl
path-to-regexp
proxy-addr
qs
range-parser
raw-body
router
safer-buffer
send
serve-static
setprototypeof
side-channel
side-channel-list
side-channel-map
side-channel-weakmap
statuses
toidentifier
type-is
unpipe
vary
wrappy
[exit 0]
```

## `docker build -t pyhello .`

```text

[+] Building 75.4s (10/10) FINISHED                                                                                                              docker:default
 => [internal] load build definition from Dockerfile                                                                                                       0.8s
 => => transferring dockerfile: 195B                                                                                                                       0.1s
 => [internal] load metadata for docker.io/library/python:3.14-slim                                                                                        0.5s
 => [internal] load .dockerignore                                                                                                                          1.0s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/5] FROM docker.io/library/python:3.14-slim@sha256:6d1ef73b35eb9aa9e2e268517bc82e2e8ec7a74dbac397b46c70b020331084d0                           1.8s
 => => resolve docker.io/library/python:3.14-slim@sha256:6d1ef73b35eb9aa9e2e268517bc82e2e8ec7a74dbac397b46c70b020331084d0                                  1.7s
 => [internal] load build context                                                                                                                          2.1s
 => => transferring context: 614B                                                                                                                          0.1s
 => [2/5] WORKDIR /app                                                                                                                                     0.8s
 => [3/5] COPY requirements.txt .                                                                                                                          0.7s
 => [4/5] RUN pip install --no-cache-dir -r requirements.txt                                                                                              45.7s
 => [5/5] COPY . .                                                                                                                                         1.4s
 => exporting to image                                                                                                                                    19.4s
 => => exporting layers                                                                                                                                   11.3s
 => => exporting manifest sha256:16c0ee923a076e9efa4b98769a483a76f697e08a4ef03565848a10768aa47df3                                                          0.2s
 => => exporting config sha256:5bcfd4dbc6012831fb0740be7f98e000209220a2fcf01567a8f061b56cede8ef                                                            0.2s
 => => exporting attestation manifest sha256:c8f6e2a88607325d00bb2e444b36661be7d9a970cdc034e7d705880e694ac02c                                              0.3s
 => => exporting manifest list sha256:04696f8bf126f6c27edd09c64d8d995cfd02ac91c6c96b876d8f090ba8ad27f3                                                     0.2s
 => => naming to docker.io/library/pyhello:latest                                                                                                          0.0s
 => => unpacking to docker.io/library/pyhello:latest                                                                                                       6.6s
[exit 0]
```

## `docker build --progress=plain --no-cache -t pyhello .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Dockerfile
#1 transferring dockerfile: 195B 0.0s done
#1 DONE 0.2s

#2 [internal] load metadata for docker.io/library/python:3.14-slim
#2 DONE 0.3s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.1s

#4 [internal] load build context
#4 transferring context: 93B done
#4 DONE 0.2s

#5 [1/5] FROM docker.io/library/python:3.14-slim@sha256:6d1ef73b35eb9aa9e2e268517bc82e2e8ec7a74dbac397b46c70b020331084d0
#5 resolve docker.io/library/python:3.14-slim@sha256:6d1ef73b35eb9aa9e2e268517bc82e2e8ec7a74dbac397b46c70b020331084d0
#5 resolve docker.io/library/python:3.14-slim@sha256:6d1ef73b35eb9aa9e2e268517bc82e2e8ec7a74dbac397b46c70b020331084d0 0.3s done
#5 DONE 0.4s

#6 [2/5] WORKDIR /app
#6 CACHED

#7 [3/5] COPY requirements.txt .
#7 DONE 1.0s

#8 [4/5] RUN pip install --no-cache-dir -r requirements.txt
#8 24.36 Collecting flask==3.1.2 (from -r requirements.txt (line 1))
#8 25.30   Downloading flask-3.1.2-py3-none-any.whl.metadata (3.2 kB)
#8 25.52 Collecting blinker>=1.9.0 (from flask==3.1.2->-r requirements.txt (line 1))
#8 25.72   Downloading blinker-1.9.0-py3-none-any.whl.metadata (1.6 kB)
#8 25.98 Collecting click>=8.1.3 (from flask==3.1.2->-r requirements.txt (line 1))
#8 26.17   Downloading click-8.5.1-py3-none-any.whl.metadata (2.6 kB)
#8 26.39 Collecting itsdangerous>=2.2.0 (from flask==3.1.2->-r requirements.txt (line 1))
#8 26.58   Downloading itsdangerous-2.2.0-py3-none-any.whl.metadata (1.9 kB)
#8 26.83 Collecting jinja2>=3.1.2 (from flask==3.1.2->-r requirements.txt (line 1))
#8 27.03   Downloading jinja2-3.1.6-py3-none-any.whl.metadata (2.9 kB)
#8 27.69 Collecting markupsafe>=2.1.1 (from flask==3.1.2->-r requirements.txt (line 1))
#8 27.90   Downloading markupsafe-3.0.4-cp314-cp314-manylinux2014_x86_64.manylinux_2_17_x86_64.manylinux_2_28_x86_64.whl.metadata (2.7 kB)
#8 28.18 Collecting werkzeug>=3.1.0 (from flask==3.1.2->-r requirements.txt (line 1))
#8 28.38   Downloading werkzeug-3.1.9-py3-none-any.whl.metadata (4.1 kB)
#8 28.62 Downloading flask-3.1.2-py3-none-any.whl (103 kB)
#8 29.09 Downloading blinker-1.9.0-py3-none-any.whl (8.5 kB)
#8 29.33 Downloading click-8.5.1-py3-none-any.whl (126 kB)
#8 29.63 Downloading itsdangerous-2.2.0-py3-none-any.whl (16 kB)
#8 29.84 Downloading jinja2-3.1.6-py3-none-any.whl (134 kB)
#8 30.25 Downloading markupsafe-3.0.4-cp314-cp314-manylinux2014_x86_64.manylinux_2_17_x86_64.manylinux_2_28_x86_64.whl (23 kB)
#8 30.48 Downloading werkzeug-3.1.9-py3-none-any.whl (228 kB)
#8 31.43 Installing collected packages: markupsafe, itsdangerous, click, blinker, werkzeug, jinja2, flask
#8 33.89
#8 33.90 Successfully installed blinker-1.9.0 click-8.5.1 flask-3.1.2 itsdangerous-2.2.0 jinja2-3.1.6 markupsafe-3.0.4 werkzeug-3.1.9
#8 33.90 WARNING: Running pip as the 'root' user can result in broken permissions and conflicting behaviour with the system package manager, possibly rendering your system unusable. It is recommended to use a virtual environment instead: https://pip.pypa.io/warnings/venv. Use the --root-user-action option if you know what you are doing and want to suppress this warning.
#8 33.91
#8 33.91 [notice] A new release of pip is available: 26.3 -> 26.3.1
#8 33.91 [notice] To update, run: pip install --upgrade pip
#8 DONE 34.7s

#9 [5/5] COPY . .
#9 DONE 0.2s

#10 exporting to image
#10 exporting layers
#10 exporting layers 2.3s done
#10 exporting manifest sha256:6b31bfc8210bc6ca7619e0fd8ac075f7c572e8fb183e59dcb8742a2b5e821698 0.0s done
#10 exporting config sha256:a0a2bae474837f8f75a21f68764acab466516bb90e8e04a05aded869bc2f7e3b 0.0s done
#10 exporting attestation manifest sha256:73ac61f8c3cb33d406f442b3a7aafea84bf40bf4c3e575f98d4fb4774aa9a847
#10 exporting attestation manifest sha256:73ac61f8c3cb33d406f442b3a7aafea84bf40bf4c3e575f98d4fb4774aa9a847 0.1s done
#10 exporting manifest list sha256:3b6b08afdac88d0764b83283962cffb1d8b9bd3c54263a52e157e72cd8c66b9a 0.1s done
#10 naming to docker.io/library/pyhello:latest
#10 naming to docker.io/library/pyhello:latest 0.0s done
#10 unpacking to docker.io/library/pyhello:latest
#10 unpacking to docker.io/library/pyhello:latest 1.9s done
#10 DONE 4.6s
[exit 0]
```

## `docker history pyhello`

```text
IMAGE          CREATED              CREATED BY                                      SIZE      COMMENT
3b6b08afdac8   6 seconds ago        CMD ["python" "app.py"]                         0B        buildkit.dockerfile.v0
<missing>      6 seconds ago        EXPOSE 8000/tcp                                 0B        buildkit.dockerfile.v0
<missing>      6 seconds ago        COPY . . # buildkit                             16.4kB    buildkit.dockerfile.v0
<missing>      6 seconds ago        RUN /bin/sh -c pip install --no-cache-dir -r…   17.3MB    buildkit.dockerfile.v0
<missing>      41 seconds ago       COPY requirements.txt . # buildkit              12.3kB    buildkit.dockerfile.v0
<missing>      About a minute ago   WORKDIR /app                                    8.19kB    buildkit.dockerfile.v0
<missing>      13 days ago          CMD ["python3"]                                 0B        buildkit.dockerfile.v0
<missing>      13 days ago          RUN /bin/sh -c set -eux;  for src in idle3 p…   16.4kB    buildkit.dockerfile.v0
<missing>      13 days ago          RUN /bin/sh -c set -eux;   savedAptMark="$(a…   43MB      buildkit.dockerfile.v0
<missing>      13 days ago          ENV PYTHON_SHA256=700b6544c39dab58dcde2d9358…   0B        buildkit.dockerfile.v0
<missing>      13 days ago          ENV PYTHON_VERSION=3.14.11                      0B        buildkit.dockerfile.v0
<missing>      13 days ago          RUN /bin/sh -c set -eux;  apt-get update;  a…   4.79MB    buildkit.dockerfile.v0
<missing>      13 days ago          ENV LANG=C.UTF-8                                0B        buildkit.dockerfile.v0
<missing>      13 days ago          ENV PATH=/usr/local/bin:/usr/local/sbin:/usr…   0B        buildkit.dockerfile.v0
<missing>      2 weeks ago          # debian.sh --arch 'amd64' out/ 'trixie' '@1…   88MB      debuerreotype 0.18
[exit 0]
```

## `docker image inspect pyhello --format '{{json .Config}}'`

```text
{"ExposedPorts":{"8000/tcp":{}},"Env":["PATH=/usr/local/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin","LANG=C.UTF-8","PYTHON_VERSION=3.14.11","PYTHON_SHA256=700b6544c39dab58dcde2d9358e77a3408995aa1bf9fa6eb51105432fe4e6335"],"Cmd":["python","app.py"],"WorkingDir":"/app","ArgsEscaped":true}
[exit 0]
```

## `docker run -d --name py -p 8000:8000 pyhello`

```text
8e51faa3fa31932848a34af4e826f6b935ae71bb54d1a000f1e37578cd80a704
[exit 0]
```

## `sleep 2; wget -qO- localhost:8000; docker logs py`

```text
Hello from Python
Listening on port 8000
172.18.0.1 - - [02/Jan/2027 00:44:04] "GET / HTTP/1.1" 200 -
[exit 0]
```

## `docker stop py`

```text
py
[exit 0]
```

## `docker ps -a --filter name=py`

```text
CONTAINER ID   IMAGE     COMMAND           CREATED          STATUS                      PORTS     NAMES
8e51faa3fa31   pyhello   "python app.py"   17 seconds ago   Exited (137) 1 second ago             py
[exit 0]
```

## `docker run -d --name files1 -p 8001:8000 -w /srv python:3.14-slim python -m http.server 8000`

```text
e911a9e2bcccc65a23e5e4df407b19fdfdbb42901831906fc74b73012c48cad3
[exit 0]
```

## `sleep 2; wget -qO- localhost:8001; docker logs files1`

```text
<!DOCTYPE HTML>
<html lang="en">
<head>
<meta charset="utf-8">
<style type="text/css">
:root {
color-scheme: light dark;
}
</style>
<title>Directory listing for /</title>
</head>
<body>
<h1>Directory listing for /</h1>
<hr>
<ul>
</ul>
<hr>
</body>
</html>
172.18.0.1 - - [02/Jan/2027 00:44:22] "GET / HTTP/1.1" 200 -
[exit 0]
```

## `docker rm -f files1`

```text
files1
[exit 0]
```

## `docker build -q -t s1 -f Apknode .; docker history s1 | head -3`

```text
sha256:58b4fb8fd5f16992e16c1ea3dca8dc1b61c579b034b607a8994dea94876d1cc4
IMAGE          CREATED         CREATED BY                                      SIZE      COMMENT
58b4fb8fd5f1   4 seconds ago   RUN /bin/sh -c apk add --no-cache curl # bui…   5.4MB     buildkit.dockerfile.v0
<missing>      2 weeks ago     CMD ["node"]                                    0B        buildkit.dockerfile.v0
[exit 0]
```

## `docker build -q -t s2 -f Apkgo .; docker history s2 | head -3`

```text
sha256:7b629b02110274dcf93b6b399cb32c849336b5a382dbb0cd9745286a85bc27f3
IMAGE          CREATED          CREATED BY                                      SIZE      COMMENT
7b629b021102   10 seconds ago   RUN /bin/sh -c apk add --no-cache curl # bui…   5.41MB    buildkit.dockerfile.v0
<missing>      2 weeks ago      WORKDIR /go                                     4.1kB     buildkit.dockerfile.v0
[exit 0]
```

## `docker build -q -t s3 -f Aptnode .; docker history s3 | head -3`

```text
sha256:bb8012dc016fbb2f8ddab34599c710a2a8431e069d0d2a22671d382118c5f8d8
IMAGE          CREATED         CREATED BY                                      SIZE      COMMENT
bb8012dc016f   7 seconds ago   RUN /bin/sh -c apt-get update && apt-get ins…   36.8MB    buildkit.dockerfile.v0
<missing>      13 days ago     CMD ["node"]                                    0B        buildkit.dockerfile.v0
[exit 0]
```

## `docker build -q -t s4 -f Aptcurl .; docker history s4 | head -3`

```text
sha256:d0e16802fba9217311d6ab031f6669d74a5a3bf1b485de3f6d20b1b33a606131
IMAGE          CREATED          CREATED BY                                      SIZE      COMMENT
d0e16802fba9   14 seconds ago   RUN /bin/sh -c apt-get update && apt-get ins…   38.8MB    buildkit.dockerfile.v0
<missing>      13 days ago      CMD ["python3"]                                 0B        buildkit.dockerfile.v0
[exit 0]
```

## `docker build -q -t s5 -f Apkalpine .; docker history s5 | head -3`

```text
sha256:6fbd6c3aac12cfb7ff769e71223ef9ba9b1ace93f2a957139cc311867875724b
IMAGE          CREATED         CREATED BY                                      SIZE      COMMENT
6fbd6c3aac12   3 seconds ago   RUN /bin/sh -c apk add --no-cache curl # bui…   5.39MB    buildkit.dockerfile.v0
<missing>      2 weeks ago     CMD ["/bin/sh"]                                 0B        buildkit.dockerfile.v0
[exit 0]
```

## `docker build --progress=plain .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Dockerfile
#1 transferring dockerfile:
#1 transferring dockerfile: 103B 0.0s done
#1 DONE 1.0s

#2 [internal] load metadata for docker.io/library/node:24-alpine
#2 DONE 3.1s

#3 [internal] load .dockerignore
#3 transferring context:
#3 transferring context: 2B 0.0s done
#3 DONE 0.6s

#4 [internal] load build context
#4 DONE 0.0s

#5 [1/4] FROM docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
#5 resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
#5 resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f 0.3s done
#5 DONE 0.3s

#4 [internal] load build context
#4 transferring context: 327B 0.0s done
#4 DONE 0.6s

#6 [2/4] WORKDIR /app
#6 CACHED

#7 [3/4] COPY package*.json ./
#7 DONE 0.5s

#8 [4/4] RUN npm ci
#8 33.70 npm error code EUSAGE
#8 33.74 npm error
#8 33.74 npm error `npm ci` can only install packages when your package.json and package-lock.json or npm-shrinkwrap.json are in sync. Please update your lock file with `npm install` before continuing.
#8 33.74 npm error
#8 33.74 npm error Missing: express@5.3.0 from lock file
#8 33.74 npm error Missing: accepts@2.0.0 from lock file
#8 33.74 npm error Missing: body-parser@2.4.0 from lock file
#8 33.74 npm error Missing: content-disposition@2.0.1 from lock file
#8 33.74 npm error Missing: content-type@2.1.0 from lock file
#8 33.74 npm error Missing: cookie@0.7.2 from lock file
#8 33.74 npm error Missing: cookie-signature@1.2.2 from lock file
#8 33.74 npm error Missing: debug@4.4.3 from lock file
#8 33.74 npm error Missing: depd@2.0.0 from lock file
#8 33.74 npm error Missing: encodeurl@2.0.3 from lock file
#8 33.74 npm error Missing: escape-html@1.0.3 from lock file
#8 33.74 npm error Missing: etag@1.8.1 from lock file
#8 33.74 npm error Missing: finalhandler@2.1.1 from lock file
#8 33.74 npm error Missing: fresh@2.0.0 from lock file
#8 33.74 npm error Missing: http-errors@2.0.1 from lock file
#8 33.74 npm error Missing: merge-descriptors@2.0.0 from lock file
#8 33.74 npm error Missing: mime-types@3.0.2 from lock file
#8 33.74 npm error Missing: on-finished@2.4.2 from lock file
#8 33.74 npm error Missing: once@1.4.0 from lock file
#8 33.74 npm error Missing: parseurl@1.3.3 from lock file
#8 33.74 npm error Missing: proxy-addr@2.0.8 from lock file
#8 33.74 npm error Missing: qs@6.17.2 from lock file
#8 33.74 npm error Missing: range-parser@1.3.0 from lock file
#8 33.74 npm error Missing: router@2.3.0 from lock file
#8 33.74 npm error Missing: send@1.2.1 from lock file
#8 33.74 npm error Missing: serve-static@2.2.1 from lock file
#8 33.74 npm error Missing: statuses@2.0.2 from lock file
#8 33.74 npm error Missing: type-is@2.1.0 from lock file
#8 33.74 npm error Missing: vary@1.1.2 from lock file
#8 33.74 npm error Missing: negotiator@1.1.0 from lock file
#8 33.74 npm error Missing: bytes@3.1.2 from lock file
#8 33.74 npm error Missing: iconv-lite@0.7.4 from lock file
#8 33.74 npm error Missing: raw-body@3.0.2 from lock file
#8 33.74 npm error Missing: ms@2.1.3 from lock file
#8 33.74 npm error Missing: inherits@2.0.4 from lock file
#8 33.74 npm error Missing: setprototypeof@1.2.0 from lock file
#8 33.74 npm error Missing: toidentifier@1.0.1 from lock file
#8 33.74 npm error Missing: safer-buffer@2.1.2 from lock file
#8 33.74 npm error Missing: mime-db@1.54.0 from lock file
#8 33.74 npm error Missing: ee-first@1.1.1 from lock file
#8 33.74 npm error Missing: wrappy@1.0.2 from lock file
#8 33.74 npm error Missing: forwarded@0.2.0 from lock file
#8 33.74 npm error Missing: ipaddr.js@1.9.1 from lock file
#8 33.74 npm error Missing: es-define-property@1.0.1 from lock file
#8 33.74 npm error Missing: side-channel@1.1.1 from lock file
#8 33.74 npm error Missing: unpipe@1.0.0 from lock file
#8 33.74 npm error Missing: is-promise@4.0.0 from lock file
#8 33.74 npm error Missing: path-to-regexp@8.4.2 from lock file
#8 33.74 npm error Missing: es-errors@1.3.0 from lock file
#8 33.74 npm error Missing: object-inspect@1.14.0 from lock file
#8 33.74 npm error Missing: side-channel-list@1.0.1 from lock file
#8 33.74 npm error Missing: side-channel-map@1.0.1 from lock file
#8 33.74 npm error Missing: side-channel-weakmap@1.0.2 from lock file
#8 33.74 npm error Missing: call-bound@1.0.4 from lock file
#8 33.74 npm error Missing: get-intrinsic@1.3.2 from lock file
#8 33.74 npm error Missing: call-bind-apply-helpers@1.0.2 from lock file
#8 33.74 npm error Missing: function-bind@1.1.2 from lock file
#8 33.74 npm error Missing: async-function@1.0.0 from lock file
#8 33.74 npm error Missing: async-generator-function@1.0.0 from lock file
#8 33.74 npm error Missing: es-object-atoms@1.1.2 from lock file
#8 33.74 npm error Missing: generator-function@2.0.1 from lock file
#8 33.74 npm error Missing: get-proto@1.0.1 from lock file
#8 33.74 npm error Missing: gopd@1.2.0 from lock file
#8 33.74 npm error Missing: has-symbols@1.1.0 from lock file
#8 33.74 npm error Missing: hasown@2.0.4 from lock file
#8 33.74 npm error Missing: math-intrinsics@1.1.0 from lock file
#8 33.74 npm error Missing: dunder-proto@1.0.1 from lock file
#8 33.74 npm error Missing: media-typer@1.1.1 from lock file
#8 33.74 npm error
#8 33.74 npm error Clean install a project
#8 33.74 npm error
#8 33.74 npm error Usage:
#8 33.74 npm error npm ci
#8 33.74 npm error
#8 33.74 npm error Options:
#8 33.74 npm error [--install-strategy <hoisted|nested|shallow|linked>] [--legacy-bundling]
#8 33.74 npm error [--global-style] [--omit <dev|optional|peer> [--omit <dev|optional|peer> ...]]
#8 33.74 npm error [--include <prod|dev|optional|peer> [--include <prod|dev|optional|peer> ...]]
#8 33.74 npm error [--strict-peer-deps] [--foreground-scripts] [--ignore-scripts]
#8 33.74 npm error [--allow-directory <all|none|root>] [--allow-file <all|none|root>]
#8 33.74 npm error [--allow-git <all|none|root>] [--allow-remote <all|none|root>]
#8 33.74 npm error [--allow-scripts <package-list> [--allow-scripts <package-list> ...]]
#8 33.74 npm error [--strict-allow-scripts] [--dangerously-allow-all-scripts] [--no-audit]
#8 33.74 npm error [--no-bin-links] [--no-fund] [--dry-run]
#8 33.74 npm error [-w|--workspace <workspace-name> [-w|--workspace <workspace-name> ...]]
#8 33.74 npm error [--workspaces] [--include-workspace-root] [--install-links]
#8 33.74 npm error
#8 33.74 npm error   --install-strategy
#8 33.74 npm error     Sets the strategy for installing packages in node_modules.
#8 33.74 npm error
#8 33.74 npm error   --legacy-bundling
#8 33.74 npm error     Instead of hoisting package installs in `node_modules`, install packages
#8 33.74 npm error
#8 33.74 npm error   --global-style
#8 33.74 npm error     Only install direct dependencies in the top level `node_modules`,
#8 33.74 npm error
#8 33.74 npm error   --omit
#8 33.74 npm error     Dependency types to omit from the installation tree on disk.
#8 33.74 npm error
#8 33.74 npm error   --include
#8 33.74 npm error     Option that allows for defining which types of dependencies to install.
#8 33.74 npm error
#8 33.74 npm error   --strict-peer-deps
#8 33.74 npm error     If set to `true`, and `--legacy-peer-deps` is not set, then _any_
#8 33.74 npm error
#8 33.74 npm error   --foreground-scripts
#8 33.74 npm error     Run all build scripts (ie, `preinstall`, `install`, and
#8 33.74 npm error
#8 33.74 npm error   --ignore-scripts
#8 33.74 npm error     If true, npm does not run scripts specified in package.json files.
#8 33.74 npm error
#8 33.74 npm error   --allow-directory
#8 33.74 npm error     Limits the ability for npm to install dependencies from directories.
#8 33.74 npm error
#8 33.74 npm error   --allow-file
#8 33.74 npm error     Limits the ability for npm to install dependencies from tarball files.
#8 33.74 npm error
#8 33.74 npm error   --allow-git
#8 33.74 npm error     Limits the ability for npm to fetch dependencies from git references.
#8 33.74 npm error
#8 33.74 npm error   --allow-remote
#8 33.74 npm error     Limits the ability for npm to fetch dependencies from urls.
#8 33.74 npm error
#8 33.74 npm error   --allow-scripts
#8 33.74 npm error     Comma-separated list of packages whose install-time lifecycle scripts
#8 33.74 npm error
#8 33.74 npm error   --strict-allow-scripts
#8 33.74 npm error     If `true`, turn the install-script policy from a warning into a hard
#8 33.74 npm error
#8 33.74 npm error   --dangerously-allow-all-scripts
#8 33.74 npm error     If `true`, bypass the `allowScripts` policy entirely and run every
#8 33.74 npm error
#8 33.74 npm error   --audit
#8 33.74 npm error     When "true" submit audit reports alongside the current npm command to the
#8 33.74 npm error
#8 33.74 npm error   --bin-links
#8 33.74 npm error     Tells npm to create symlinks (or `.cmd` shims on Windows) for package
#8 33.74 npm error
#8 33.74 npm error   --fund
#8 33.74 npm error     When "true" displays the message at the end of each `npm install`
#8 33.74 npm error
#8 33.74 npm error   --dry-run
#8 33.74 npm error     Indicates that you don't want npm to make any changes and that it should
#8 33.74 npm error
#8 33.74 npm error   -w|--workspace
#8 33.74 npm error     Enable running a command in the context of the configured workspaces of the
#8 33.74 npm error
#8 33.74 npm error   --workspaces
#8 33.74 npm error     Set to true to run the command in the context of **all** configured
#8 33.74 npm error
#8 33.74 npm error   --include-workspace-root
#8 33.74 npm error     Include the workspace root when workspaces are enabled for a command.
#8 33.74 npm error
#8 33.74 npm error   --install-links
#8 33.74 npm error     When set file: protocol dependencies will be packed and installed as
#8 33.74 npm error
#8 33.74 npm error
#8 33.74 npm error aliases: clean-install, ic, install-clean, isntall-clean
#8 33.74 npm error
#8 33.74 npm error Run "npm help ci" for more info
#8 33.75 npm notice
#8 33.75 npm notice New major version of npm available! 11.21.3 -> 12.2.3
#8 33.75 npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3
#8 33.75 npm notice To update run: npm install -g npm@12.2.3
#8 33.75 npm notice
#8 33.75 npm error A complete log of this run can be found in: /root/.npm/_logs/2027-01-02T01_35_12_002Z-debug-0.log
#8 ERROR: process "/bin/sh -c npm ci" did not complete successfully: exit code: 1
------
 > [4/4] RUN npm ci:
33.74 npm error
33.74 npm error aliases: clean-install, ic, install-clean, isntall-clean
33.74 npm error
33.74 npm error Run "npm help ci" for more info
33.75 npm notice
33.75 npm notice New major version of npm available! 11.21.3 -> 12.2.3
33.75 npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3
33.75 npm notice To update run: npm install -g npm@12.2.3
33.75 npm notice
33.75 npm error A complete log of this run can be found in: /root/.npm/_logs/2027-01-02T01_35_12_002Z-debug-0.log
------
Dockerfile:4
--------------------
   2 |     WORKDIR /app
   3 |     COPY package*.json ./
   4 | >>> RUN npm ci
   5 |
--------------------
ERROR: failed to build: failed to solve: process "/bin/sh -c npm ci" did not complete successfully: exit code: 1
[exit 1]
```

## `docker build --progress=plain -f ../lock/Omit .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Omit
#1 transferring dockerfile: 137B 0.0s done
#1 DONE 0.1s

#2 [internal] load metadata for docker.io/library/node:24-alpine
#2 DONE 0.9s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.1s

#4 [internal] load build context
#4 DONE 0.0s

#5 [1/5] FROM docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
#5 resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f 0.1s done
#5 DONE 0.1s

#4 [internal] load build context
#4 transferring context: 354B 0.0s done
#4 DONE 0.1s

#6 [2/5] WORKDIR /app
#6 CACHED

#7 [3/5] COPY package*.json ./
#7 DONE 0.1s

#8 [4/5] RUN npm ci --omit=dev
#8 3.027
#8 3.027 up to date, audited 1 package in 2s
#8 3.035
#8 3.035 found 0 vulnerabilities
#8 DONE 3.6s

#9 [5/5] RUN npm install --production
#9 0.933 npm warn config production Use `--omit=dev` instead.
#9 2.209
#9 2.209 up to date, audited 1 package in 1s
#9 2.227
#9 2.227 found 0 vulnerabilities
#9 DONE 2.3s

#10 exporting to image
#10 exporting layers
#10 exporting layers 1.0s done
#10 exporting manifest sha256:9c8f20db99b4a3b8c7ddf3e5eed16541068205f27898201f1339b7d863a1514c 0.0s done
#10 exporting config sha256:e1497015d27c7540d5f79ae50474a44d70b62141b8506cb639e316be752768ce 0.0s done
#10 exporting attestation manifest sha256:bbd75cc14add3b0d858daa6c127689b0132d801d4af226a169aba655f70faa7b
#10 exporting attestation manifest sha256:bbd75cc14add3b0d858daa6c127689b0132d801d4af226a169aba655f70faa7b 0.0s done
#10 exporting manifest list sha256:7e963b45e2d5ecb93e086ea372dab85045e084b6e31c245103880cf8fcf36694 0.0s done
#10 naming to moby-dangling@sha256:7e963b45e2d5ecb93e086ea372dab85045e084b6e31c245103880cf8fcf36694 done
#10 unpacking to moby-dangling@sha256:7e963b45e2d5ecb93e086ea372dab85045e084b6e31c245103880cf8fcf36694
#10 unpacking to moby-dangling@sha256:7e963b45e2d5ecb93e086ea372dab85045e084b6e31c245103880cf8fcf36694 0.5s done
#10 DONE 1.7s
[exit 0]
```

## `docker run --rm node:24-alpine id node`

```text
uid=1000(node) gid=1000(node) groups=1000(node),1000(node)
[exit 0]
```

## `docker run --rm -u node node:24-alpine sh -c 'id; pwd; echo $HOME; whoami'`

```text
uid=1000(node) gid=1000(node) groups=1000(node),1000(node)
/
/home/node
node
[exit 0]
```

## `docker run --rm -u nobody alpine sh -c 'id; echo $HOME'`

```text
Unable to find image 'alpine:latest' locally
latest: Pulling from library/alpine
Digest: sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
Status: Downloaded newer image for alpine:latest
uid=65534(nobody) gid=65534(nobody) groups=65534(nobody)
/
[exit 0]
```

## `docker run --rm -u 1000 alpine sh -c 'id; whoami; echo $HOME'`

```text
uid=1000 gid=0(root) groups=0(root)
whoami: unknown uid 1000
/
[exit 0]
```

## `docker run --rm node:24-slim sh -c 'adduser --disabled-password --gecos "" app; useradd -m bob; groupadd -r ops; id app; id bob; tail -3 /etc/passwd; tail -3 /etc/group'`

```text
Unable to find image 'node:24-slim' locally
24-slim: Pulling from library/node
Digest: sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202
Status: Downloaded newer image for node:24-slim
Adding user `app' ...
Adding new group `app' (1001) ...
Adding new user `app' (1001) with group `app (1001)' ...
Creating home directory `/home/app' ...
Copying files from `/etc/skel' ...
Adding new user `app' to supplemental / extra groups `users' ...
Adding user `app' to group `users' ...
uid=1001(app) gid=1001(app) groups=1001(app),100(users)
uid=1002(bob) gid=1002(bob) groups=1002(bob)
node:x:1000:1000::/home/node:/bin/bash
app:x:1001:1001:,,,:/home/app:/bin/bash
bob:x:1002:1002::/home/bob:/bin/sh
app:x:1001:
bob:x:1002:
ops:x:999:
[exit 0]
```

## `docker run --rm alpine sh -c 'adduser -D app; addgroup -S ops; adduser -S -G ops web; id app; id web; tail -2 /etc/passwd; tail -3 /etc/group; ls -la /home; chown app /tmp; ls -ld /tmp; chown nope /tmp; chmod +x /etc/hostname; chmod 600 /etc/hostname; ls -l /etc/hostname; adduser -D app; addgroup ops'`

```text
uid=1000(app) gid=1000(app) groups=1000(app)
uid=100(web) gid=101(ops) groups=101(ops),101(ops)
app:x:1000:1000::/home/app:/bin/sh
web:x:100:101::/home/web:/sbin/nologin
nobody:x:65534:
app:x:1000:
ops:x:101:web
total 16
drwxr-xr-x    1 root     root          4096 Jan  2 01:36 .
drwxr-xr-x    1 root     root          4096 Jan  2 01:36 ..
drwxr-sr-x    2 app      app           4096 Jan  2 01:36 app
drwxr-sr-x    2 web      ops           4096 Jan  2 01:36 web
drwxrwxrwt    1 app      root          4096 Dec 15 11:44 /tmp
chown: unknown user nope
-rw-------    1 root     root            13 Jan  2 01:36 /etc/hostname
adduser: user 'app' in use
addgroup: group 'ops' in use
[exit 1]
```

## `docker run --rm alpine sh -c 'mkdir -p /app/a; touch /app/a/f; chown -R nobody:nobody /app; ls -lR /app; chown -R nope:nope /app; chmod -R 755 /app; ls -l /app; chmod 999 /app; chmod u+w,g-r /app/a/f; ls -l /app/a/f; chown 1000:1000 /app/a/f; ls -ln /app/a/f'`

```text
/app:
total 4
drwxr-xr-x    2 nobody   nobody        4096 Jan  2 01:36 a

/app/a:
total 0
-rw-r--r--    1 nobody   nobody           0 Jan  2 01:36 f
chown: unknown user/group nope:nope
total 4
drwxr-xr-x    2 nobody   nobody        4096 Jan  2 01:36 a
chmod: invalid mode '999'
-rwx--xr-x    1 nobody   nobody           0 Jan  2 01:36 /app/a/f
-rwx--xr-x    1 1000     1000             0 Jan  2 01:36 /app/a/f
[exit 0]
```

## `docker run --rm exapp sh -c 'ls -la; ls -la node_modules | head -8; cat node_modules/express/package.json | head -5; ls -la /root /root/.npm; du -s -k node_modules /root/.npm; tail -12 package-lock.json; head -14 package-lock.json'`

```text
total 56
drwxr-xr-x    1 root     root          4096 Jan  2 01:39 .
drwxr-xr-x    1 root     root          4096 Jan  2 01:46 ..
-rwxr-xr-x    1 root     root           118 Jan  2 01:39 Dockerfile
drwxr-xr-x   70 root     root          4096 Jan  2 01:39 node_modules
-rw-r--r--    1 root     root         31250 Jan  2 01:39 package-lock.json
-rwxr-xr-x    1 root     root            93 Jan  2 01:38 package.json
-rwxr-xr-x    1 root     root           338 Jan  2 01:39 server.js
total 312
drwxr-xr-x   70 root     root          4096 Jan  2 01:39 .
drwxr-xr-x    1 root     root          4096 Jan  2 01:39 ..
-rw-r--r--    1 root     root         31124 Jan  2 01:39 .package-lock.json
drwxr-xr-x    2 root     root          4096 Jan  2 01:39 accepts
drwxr-xr-x    4 root     root          4096 Jan  2 01:39 async-function
drwxr-xr-x    4 root     root          4096 Jan  2 01:39 async-generator-function
drwxr-xr-x    3 root     root          4096 Jan  2 01:39 body-parser
{
  "name": "express",
  "description": "Fast, unopinionated, minimalist web framework",
  "version": "5.3.0",
  "author": "TJ Holowaychuk <tj@vision-media.ca>",
/root:
total 12
drwx------    1 root     root          4096 Jan  2 01:39 .
drwxr-xr-x    1 root     root          4096 Jan  2 01:46 ..
drwxr-xr-x    4 root     root          4096 Jan  2 01:39 .npm

/root/.npm:
total 16
drwxr-xr-x    4 root     root          4096 Jan  2 01:39 .
drwx------    1 root     root          4096 Jan  2 01:39 ..
drwxr-xr-x    5 root     root          4096 Jan  2 01:39 _cacache
drwxr-xr-x    2 root     root          4096 Jan  2 01:39 _logs
-rw-r--r--    1 root     root             0 Jan  2 01:39 _update-notifier-last-checked
4684	node_modules
8080	/root/.npm
      "engines": {
        "node": ">= 0.8"
      }
    },
    "node_modules/wrappy": {
      "version": "1.0.2",
      "resolved": "https://registry.npmjs.org/wrappy/-/wrappy-1.0.2.tgz",
      "integrity": "sha512-l4Sp/DRseor9wL6EvV2+TuQn63dMkPjZ/sp9XkghTEbV9KlPS1xUsZ3u7/IQO4wxtcFB4bgpQPRcR3QCvezPcQ==",
      "license": "ISC"
    }
  }
}
{
  "name": "hello",
  "version": "1.0.0",
  "lockfileVersion": 3,
  "requires": true,
  "packages": {
    "": {
      "name": "hello",
      "version": "1.0.0",
      "dependencies": {
        "express": "^5.1.0"
      }
    },
    "node_modules/accepts": {
[exit 0]
```

## `docker build --progress=plain . 2>&1 | grep '^#8'`

```text
#8 [4/4] RUN npm ci
#8 32.34 npm error code EUSAGE
#8 32.37 npm error
#8 32.37 npm error `npm ci` can only install packages when your package.json and package-lock.json or npm-shrinkwrap.json are in sync. Please update your lock file with `npm install` before continuing.
#8 32.37 npm error
#8 32.37 npm error Missing: express@5.3.0 from lock file
#8 32.37 npm error Missing: accepts@2.0.0 from lock file
#8 32.37 npm error Missing: body-parser@2.4.0 from lock file
#8 32.37 npm error Missing: content-disposition@2.0.1 from lock file
#8 32.37 npm error Missing: content-type@2.1.0 from lock file
#8 32.37 npm error Missing: cookie@0.7.2 from lock file
#8 32.37 npm error Missing: cookie-signature@1.2.2 from lock file
#8 32.37 npm error Missing: debug@4.4.3 from lock file
#8 32.37 npm error Missing: depd@2.0.0 from lock file
#8 32.37 npm error Missing: encodeurl@2.0.3 from lock file
#8 32.37 npm error Missing: escape-html@1.0.3 from lock file
#8 32.37 npm error Missing: etag@1.8.1 from lock file
#8 32.37 npm error Missing: finalhandler@2.1.1 from lock file
#8 32.37 npm error Missing: fresh@2.0.0 from lock file
#8 32.37 npm error Missing: http-errors@2.0.1 from lock file
#8 32.37 npm error Missing: merge-descriptors@2.0.0 from lock file
#8 32.37 npm error Missing: mime-types@3.0.2 from lock file
#8 32.37 npm error Missing: on-finished@2.4.2 from lock file
#8 32.37 npm error Missing: once@1.4.0 from lock file
#8 32.37 npm error Missing: parseurl@1.3.3 from lock file
#8 32.37 npm error Missing: proxy-addr@2.0.8 from lock file
#8 32.37 npm error Missing: qs@6.17.2 from lock file
#8 32.37 npm error Missing: range-parser@1.3.0 from lock file
#8 32.37 npm error Missing: router@2.3.0 from lock file
#8 32.37 npm error Missing: send@1.2.1 from lock file
#8 32.37 npm error Missing: serve-static@2.2.1 from lock file
#8 32.37 npm error Missing: statuses@2.0.2 from lock file
#8 32.37 npm error Missing: type-is@2.1.0 from lock file
#8 32.37 npm error Missing: vary@1.1.2 from lock file
#8 32.37 npm error Missing: negotiator@1.1.0 from lock file
#8 32.37 npm error Missing: bytes@3.1.2 from lock file
#8 32.37 npm error Missing: iconv-lite@0.7.4 from lock file
#8 32.37 npm error Missing: raw-body@3.0.2 from lock file
#8 32.37 npm error Missing: ms@2.1.3 from lock file
#8 32.37 npm error Missing: inherits@2.0.4 from lock file
#8 32.37 npm error Missing: setprototypeof@1.2.0 from lock file
#8 32.37 npm error Missing: toidentifier@1.0.1 from lock file
#8 32.37 npm error Missing: safer-buffer@2.1.2 from lock file
#8 32.37 npm error Missing: mime-db@1.54.0 from lock file
#8 32.37 npm error Missing: ee-first@1.1.1 from lock file
#8 32.37 npm error Missing: wrappy@1.0.2 from lock file
#8 32.37 npm error Missing: forwarded@0.2.0 from lock file
#8 32.37 npm error Missing: ipaddr.js@1.9.1 from lock file
#8 32.37 npm error Missing: es-define-property@1.0.1 from lock file
#8 32.37 npm error Missing: side-channel@1.1.1 from lock file
#8 32.37 npm error Missing: unpipe@1.0.0 from lock file
#8 32.37 npm error Missing: is-promise@4.0.0 from lock file
#8 32.37 npm error Missing: path-to-regexp@8.4.2 from lock file
#8 32.37 npm error Missing: es-errors@1.3.0 from lock file
#8 32.37 npm error Missing: object-inspect@1.14.0 from lock file
#8 32.37 npm error Missing: side-channel-list@1.0.1 from lock file
#8 32.37 npm error Missing: side-channel-map@1.0.1 from lock file
#8 32.37 npm error Missing: side-channel-weakmap@1.0.2 from lock file
#8 32.37 npm error Missing: call-bound@1.0.4 from lock file
#8 32.37 npm error Missing: get-intrinsic@1.3.2 from lock file
#8 32.37 npm error Missing: call-bind-apply-helpers@1.0.2 from lock file
#8 32.37 npm error Missing: function-bind@1.1.2 from lock file
#8 32.37 npm error Missing: async-function@1.0.0 from lock file
#8 32.37 npm error Missing: async-generator-function@1.0.0 from lock file
#8 32.37 npm error Missing: es-object-atoms@1.1.2 from lock file
#8 32.37 npm error Missing: generator-function@2.0.1 from lock file
#8 32.37 npm error Missing: get-proto@1.0.1 from lock file
#8 32.37 npm error Missing: gopd@1.2.0 from lock file
#8 32.37 npm error Missing: has-symbols@1.1.0 from lock file
#8 32.37 npm error Missing: hasown@2.0.4 from lock file
#8 32.37 npm error Missing: math-intrinsics@1.1.0 from lock file
#8 32.37 npm error Missing: dunder-proto@1.0.1 from lock file
#8 32.37 npm error Missing: media-typer@1.1.1 from lock file
#8 32.37 npm error
#8 32.37 npm error Clean install a project
#8 32.37 npm error
#8 32.37 npm error Usage:
#8 32.37 npm error npm ci
#8 32.37 npm error
#8 32.37 npm error Options:
#8 32.37 npm error [--install-strategy <hoisted|nested|shallow|linked>] [--legacy-bundling]
#8 32.37 npm error [--global-style] [--omit <dev|optional|peer> [--omit <dev|optional|peer> ...]]
#8 32.37 npm error [--include <prod|dev|optional|peer> [--include <prod|dev|optional|peer> ...]]
#8 32.37 npm error [--strict-peer-deps] [--foreground-scripts] [--ignore-scripts]
#8 32.37 npm error [--allow-directory <all|none|root>] [--allow-file <all|none|root>]
#8 32.37 npm error [--allow-git <all|none|root>] [--allow-remote <all|none|root>]
#8 32.37 npm error [--allow-scripts <package-list> [--allow-scripts <package-list> ...]]
#8 32.37 npm error [--strict-allow-scripts] [--dangerously-allow-all-scripts] [--no-audit]
#8 32.37 npm error [--no-bin-links] [--no-fund] [--dry-run]
#8 32.37 npm error [-w|--workspace <workspace-name> [-w|--workspace <workspace-name> ...]]
#8 32.37 npm error [--workspaces] [--include-workspace-root] [--install-links]
#8 32.37 npm error
#8 32.37 npm error   --install-strategy
#8 32.37 npm error     Sets the strategy for installing packages in node_modules.
#8 32.37 npm error
#8 32.37 npm error   --legacy-bundling
#8 32.37 npm error     Instead of hoisting package installs in `node_modules`, install packages
#8 32.37 npm error
#8 32.37 npm error   --global-style
#8 32.37 npm error     Only install direct dependencies in the top level `node_modules`,
#8 32.37 npm error
#8 32.37 npm error   --omit
#8 32.37 npm error     Dependency types to omit from the installation tree on disk.
#8 32.37 npm error
#8 32.37 npm error   --include
#8 32.37 npm error     Option that allows for defining which types of dependencies to install.
#8 32.37 npm error
#8 32.37 npm error   --strict-peer-deps
#8 32.37 npm error     If set to `true`, and `--legacy-peer-deps` is not set, then _any_
#8 32.37 npm error
#8 32.37 npm error   --foreground-scripts
#8 32.37 npm error     Run all build scripts (ie, `preinstall`, `install`, and
#8 32.37 npm error
#8 32.37 npm error   --ignore-scripts
#8 32.37 npm error     If true, npm does not run scripts specified in package.json files.
#8 32.37 npm error
#8 32.37 npm error   --allow-directory
#8 32.37 npm error     Limits the ability for npm to install dependencies from directories.
#8 32.37 npm error
#8 32.37 npm error   --allow-file
#8 32.37 npm error     Limits the ability for npm to install dependencies from tarball files.
#8 32.37 npm error
#8 32.37 npm error   --allow-git
#8 32.37 npm error     Limits the ability for npm to fetch dependencies from git references.
#8 32.37 npm error
#8 32.37 npm error   --allow-remote
#8 32.37 npm error     Limits the ability for npm to fetch dependencies from urls.
#8 32.37 npm error
#8 32.37 npm error   --allow-scripts
#8 32.37 npm error     Comma-separated list of packages whose install-time lifecycle scripts
#8 32.37 npm error
#8 32.37 npm error   --strict-allow-scripts
#8 32.37 npm error     If `true`, turn the install-script policy from a warning into a hard
#8 32.37 npm error
#8 32.37 npm error   --dangerously-allow-all-scripts
#8 32.37 npm error     If `true`, bypass the `allowScripts` policy entirely and run every
#8 32.37 npm error
#8 32.37 npm error   --audit
#8 32.37 npm error     When "true" submit audit reports alongside the current npm command to the
#8 32.37 npm error
#8 32.37 npm error   --bin-links
#8 32.37 npm error     Tells npm to create symlinks (or `.cmd` shims on Windows) for package
#8 32.37 npm error
#8 32.37 npm error   --fund
#8 32.37 npm error     When "true" displays the message at the end of each `npm install`
#8 32.37 npm error
#8 32.37 npm error   --dry-run
#8 32.37 npm error     Indicates that you don't want npm to make any changes and that it should
#8 32.37 npm error
#8 32.37 npm error   -w|--workspace
#8 32.37 npm error     Enable running a command in the context of the configured workspaces of the
#8 32.37 npm error
#8 32.37 npm error   --workspaces
#8 32.37 npm error     Set to true to run the command in the context of **all** configured
#8 32.37 npm error
#8 32.37 npm error   --include-workspace-root
#8 32.37 npm error     Include the workspace root when workspaces are enabled for a command.
#8 32.37 npm error
#8 32.37 npm error   --install-links
#8 32.37 npm error     When set file: protocol dependencies will be packed and installed as
#8 32.37 npm error
#8 32.37 npm error
#8 32.37 npm error aliases: clean-install, ic, install-clean, isntall-clean
#8 32.37 npm error
#8 32.37 npm error Run "npm help ci" for more info
#8 32.38 npm notice
#8 32.38 npm notice New major version of npm available! 11.21.3 -> 12.2.3
#8 32.38 npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3
#8 32.38 npm notice To update run: npm install -g npm@12.2.3
#8 32.38 npm notice
#8 32.39 npm error A complete log of this run can be found in: /root/.npm/_logs/2027-01-02T01_46_40_949Z-debug-0.log
#8 ERROR: process "/bin/sh -c npm ci" did not complete successfully: exit code: 1
[exit 0]
```

## `docker build --progress=plain -t pipreq . ; docker history pipreq | head -6`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Dockerfile
#1 transferring dockerfile:
#1 transferring dockerfile: 185B 0.0s done
#1 DONE 0.6s

#2 [internal] load metadata for docker.io/library/python:3.14-slim
#2 DONE 0.5s

#3 [internal] load .dockerignore
#3 transferring context:
#3 transferring context: 2B done
#3 DONE 0.6s

#4 [internal] load build context
#4 DONE 0.0s

#5 [1/5] FROM docker.io/library/python:3.14-slim@sha256:6d1ef73b35eb9aa9e2e268517bc82e2e8ec7a74dbac397b46c70b020331084d0
#5 resolve docker.io/library/python:3.14-slim@sha256:6d1ef73b35eb9aa9e2e268517bc82e2e8ec7a74dbac397b46c70b020331084d0
#5 resolve docker.io/library/python:3.14-slim@sha256:6d1ef73b35eb9aa9e2e268517bc82e2e8ec7a74dbac397b46c70b020331084d0 1.8s done
#5 DONE 1.9s

#6 [2/5] WORKDIR /app
#6 CACHED

#4 [internal] load build context
#4 transferring context: 56B done
#4 DONE 1.1s

#7 [3/5] COPY requirements.txt .
#7 DONE 1.2s

#8 [4/5] RUN pip install --no-cache-dir -r requirements.txt
#8 14.44 Collecting flask==3.1.2 (from -r requirements.txt (line 1))
#8 15.42   Downloading flask-3.1.2-py3-none-any.whl.metadata (3.2 kB)
#8 15.68 Collecting blinker>=1.9.0 (from flask==3.1.2->-r requirements.txt (line 1))
#8 15.87   Downloading blinker-1.9.0-py3-none-any.whl.metadata (1.6 kB)
#8 16.39 Collecting click>=8.1.3 (from flask==3.1.2->-r requirements.txt (line 1))
#8 16.62   Downloading click-8.5.1-py3-none-any.whl.metadata (2.6 kB)
#8 16.87 Collecting itsdangerous>=2.2.0 (from flask==3.1.2->-r requirements.txt (line 1))
#8 17.06   Downloading itsdangerous-2.2.0-py3-none-any.whl.metadata (1.9 kB)
#8 17.36 Collecting jinja2>=3.1.2 (from flask==3.1.2->-r requirements.txt (line 1))
#8 17.60   Downloading jinja2-3.1.6-py3-none-any.whl.metadata (2.9 kB)
#8 18.26 Collecting markupsafe>=2.1.1 (from flask==3.1.2->-r requirements.txt (line 1))
#8 18.44   Downloading markupsafe-3.0.4-cp314-cp314-manylinux2014_x86_64.manylinux_2_17_x86_64.manylinux_2_28_x86_64.whl.metadata (2.7 kB)
#8 18.81 Collecting werkzeug>=3.1.0 (from flask==3.1.2->-r requirements.txt (line 1))
#8 19.01   Downloading werkzeug-3.1.9-py3-none-any.whl.metadata (4.1 kB)
#8 19.23 Downloading flask-3.1.2-py3-none-any.whl (103 kB)
#8 19.68 Downloading blinker-1.9.0-py3-none-any.whl (8.5 kB)
#8 19.87 Downloading click-8.5.1-py3-none-any.whl (126 kB)
#8 20.16 Downloading itsdangerous-2.2.0-py3-none-any.whl (16 kB)
#8 20.37 Downloading jinja2-3.1.6-py3-none-any.whl (134 kB)
#8 20.73 Downloading markupsafe-3.0.4-cp314-cp314-manylinux2014_x86_64.manylinux_2_17_x86_64.manylinux_2_28_x86_64.whl (23 kB)
#8 20.93 Downloading werkzeug-3.1.9-py3-none-any.whl (228 kB)
#8 21.69 Installing collected packages: markupsafe, itsdangerous, click, blinker, werkzeug, jinja2, flask
#8 23.17
#8 23.18 Successfully installed blinker-1.9.0 click-8.5.1 flask-3.1.2 itsdangerous-2.2.0 jinja2-3.1.6 markupsafe-3.0.4 werkzeug-3.1.9
#8 23.18 WARNING: Running pip as the 'root' user can result in broken permissions and conflicting behaviour with the system package manager, possibly rendering your system unusable. It is recommended to use a virtual environment instead: https://pip.pypa.io/warnings/venv. Use the --root-user-action option if you know what you are doing and want to suppress this warning.
#8 23.19
#8 23.19 [notice] A new release of pip is available: 26.3 -> 26.3.1
#8 23.19 [notice] To update, run: pip install --upgrade pip
#8 DONE 23.8s

#9 [5/5] RUN pip install -r requirements.txt
#9 3.835 Requirement already satisfied: flask==3.1.2 in /usr/local/lib/python3.14/site-packages (from -r requirements.txt (line 1)) (3.1.2)
#9 3.850 Requirement already satisfied: blinker>=1.9.0 in /usr/local/lib/python3.14/site-packages (from flask==3.1.2->-r requirements.txt (line 1)) (1.9.0)
#9 3.853 Requirement already satisfied: click>=8.1.3 in /usr/local/lib/python3.14/site-packages (from flask==3.1.2->-r requirements.txt (line 1)) (8.5.1)
#9 3.855 Requirement already satisfied: itsdangerous>=2.2.0 in /usr/local/lib/python3.14/site-packages (from flask==3.1.2->-r requirements.txt (line 1)) (2.2.0)
#9 3.857 Requirement already satisfied: jinja2>=3.1.2 in /usr/local/lib/python3.14/site-packages (from flask==3.1.2->-r requirements.txt (line 1)) (3.1.6)
#9 3.859 Requirement already satisfied: markupsafe>=2.1.1 in /usr/local/lib/python3.14/site-packages (from flask==3.1.2->-r requirements.txt (line 1)) (3.0.4)
#9 3.861 Requirement already satisfied: werkzeug>=3.1.0 in /usr/local/lib/python3.14/site-packages (from flask==3.1.2->-r requirements.txt (line 1)) (3.1.9)
#9 3.947 WARNING: Running pip as the 'root' user can result in broken permissions and conflicting behaviour with the system package manager, possibly rendering your system unusable. It is recommended to use a virtual environment instead: https://pip.pypa.io/warnings/venv. Use the --root-user-action option if you know what you are doing and want to suppress this warning.
#9 3.953
#9 3.953 [notice] A new release of pip is available: 26.3 -> 26.3.1
#9 3.953 [notice] To update, run: pip install --upgrade pip
#9 DONE 5.0s

#10 exporting to image
#10 exporting layers
#10 exporting layers 2.3s done
#10 exporting manifest sha256:c1ec53d9a888ebfae32289077ddbd88531bb65d634b27a4bf793ae25238e521a 0.1s done
#10 exporting config sha256:a900574e029a2397684f6df6d9aea2ffd22f010b77a09655db1e91b313db2517 0.0s done
#10 exporting attestation manifest sha256:e102ecf59a0e7e5dbd9ba6852a16a52e649a259d581e2c425a10610bfa255eff 0.0s done
#10 exporting manifest list sha256:3db02e61f8b58c3826cdefa379442a488d20c25387b1ad207519f255d5b5bdbc 0.0s done
#10 naming to docker.io/library/pipreq:latest
#10 naming to docker.io/library/pipreq:latest 0.0s done
#10 unpacking to docker.io/library/pipreq:latest
#10 unpacking to docker.io/library/pipreq:latest 1.7s done
#10 DONE 4.3s
IMAGE          CREATED          CREATED BY                                      SIZE      COMMENT
3db02e61f8b5   5 seconds ago    RUN /bin/sh -c pip install -r requirements.t…   94.2kB    buildkit.dockerfile.v0
<missing>      10 seconds ago   RUN /bin/sh -c pip install --no-cache-dir -r…   17.3MB    buildkit.dockerfile.v0
<missing>      34 seconds ago   COPY requirements.txt . # buildkit              12.3kB    buildkit.dockerfile.v0
<missing>      11 minutes ago   WORKDIR /app                                    8.19kB    buildkit.dockerfile.v0
<missing>      13 days ago      CMD ["python3"]                                 0B        buildkit.dockerfile.v0
[exit 0]
```

## `docker build --progress=plain -t pipnone . ; docker history pipnone | head -4`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Dockerfile
#1 transferring dockerfile: 147B 0.0s done
#1 DONE 0.1s

#2 [internal] load metadata for docker.io/library/python:3.14-slim
#2 DONE 0.1s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.1s

#4 [internal] load build context
#4 DONE 0.0s

#5 [1/4] FROM docker.io/library/python:3.14-slim@sha256:6d1ef73b35eb9aa9e2e268517bc82e2e8ec7a74dbac397b46c70b020331084d0
#5 resolve docker.io/library/python:3.14-slim@sha256:6d1ef73b35eb9aa9e2e268517bc82e2e8ec7a74dbac397b46c70b020331084d0 0.1s done
#5 DONE 0.1s

#4 [internal] load build context
#4 transferring context: 37B done
#4 DONE 0.1s

#6 [2/4] WORKDIR /app
#6 CACHED

#7 [3/4] COPY requirements.txt .
#7 DONE 0.3s

#8 [4/4] RUN pip install --no-cache-dir -r requirements.txt
#8 7.152 WARNING: Running pip as the 'root' user can result in broken permissions and conflicting behaviour with the system package manager, possibly rendering your system unusable. It is recommended to use a virtual environment instead: https://pip.pypa.io/warnings/venv. Use the --root-user-action option if you know what you are doing and want to suppress this warning.
#8 7.167
#8 7.167 [notice] A new release of pip is available: 26.3 -> 26.3.1
#8 7.167 [notice] To update, run: pip install --upgrade pip
#8 DONE 7.6s

#9 exporting to image
#9 exporting layers
#9 exporting layers 1.9s done
#9 exporting manifest sha256:18d3067e4622caa4184c86a844ce46e748eb959b78445423673add188a843d54 0.1s done
#9 exporting config sha256:095e21be9ac0f37499b3dbb59e5195764edb494dd9e1ab6d8b160cc02b2ce4d3 0.0s done
#9 exporting attestation manifest sha256:1c5a669d2cd4501e3731e510c728053c8ba62ca41bb1e80bda1a7f9185891fd5
#9 exporting attestation manifest sha256:1c5a669d2cd4501e3731e510c728053c8ba62ca41bb1e80bda1a7f9185891fd5 0.1s done
#9 exporting manifest list sha256:0068ac25d76e3f517828549503d0ee76cdf1b2041969b4b8014f66af4d35b2a5 0.1s done
#9 naming to docker.io/library/pipnone:latest
#9 naming to docker.io/library/pipnone:latest 0.0s done
#9 unpacking to docker.io/library/pipnone:latest
#9 unpacking to docker.io/library/pipnone:latest 1.0s done
#9 DONE 3.2s
IMAGE          CREATED          CREATED BY                                      SIZE      COMMENT
0068ac25d76e   4 seconds ago    RUN /bin/sh -c pip install --no-cache-dir -r…   11.2MB    buildkit.dockerfile.v0
<missing>      12 seconds ago   COPY requirements.txt . # buildkit              8.19kB    buildkit.dockerfile.v0
<missing>      11 minutes ago   WORKDIR /app                                    8.19kB    buildkit.dockerfile.v0
[exit 0]
```

## `docker build --progress=plain -t piponly . | grep "^#5"; docker history piponly | head -3`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Dockerfile
#1 transferring dockerfile: 81B 0.0s done
#1 DONE 0.1s

#2 [internal] load metadata for docker.io/library/python:3.14-slim
#2 DONE 0.1s

#3 [internal] load .dockerignore
#3 transferring context:
#3 transferring context: 2B done
#3 DONE 0.1s

#4 [1/2] FROM docker.io/library/python:3.14-slim@sha256:6d1ef73b35eb9aa9e2e268517bc82e2e8ec7a74dbac397b46c70b020331084d0
#4 resolve docker.io/library/python:3.14-slim@sha256:6d1ef73b35eb9aa9e2e268517bc82e2e8ec7a74dbac397b46c70b020331084d0 0.1s done
#4 CACHED

#5 [2/2] RUN pip install flask
#5 7.395 Collecting flask
#5 8.016   Downloading flask-3.1.3-py3-none-any.whl.metadata (3.2 kB)
#5 8.313 Collecting blinker>=1.9.0 (from flask)
#5 8.509   Downloading blinker-1.9.0-py3-none-any.whl.metadata (1.6 kB)
#5 8.832 Collecting click>=8.1.3 (from flask)
#5 9.039   Downloading click-8.5.1-py3-none-any.whl.metadata (2.6 kB)
#5 9.332 Collecting itsdangerous>=2.2.0 (from flask)
#5 9.514   Downloading itsdangerous-2.2.0-py3-none-any.whl.metadata (1.9 kB)
#5 9.817 Collecting jinja2>=3.1.2 (from flask)
#5 10.48   Downloading jinja2-3.1.6-py3-none-any.whl.metadata (2.9 kB)
#5 11.99 Collecting markupsafe>=2.1.1 (from flask)
#5 12.24   Downloading markupsafe-3.0.4-cp314-cp314-manylinux2014_x86_64.manylinux_2_17_x86_64.manylinux_2_28_x86_64.whl.metadata (2.7 kB)
#5 12.56 Collecting werkzeug>=3.1.0 (from flask)
#5 12.76   Downloading werkzeug-3.1.9-py3-none-any.whl.metadata (4.1 kB)
#5 13.03 Downloading flask-3.1.3-py3-none-any.whl (103 kB)
#5 13.59 Downloading blinker-1.9.0-py3-none-any.whl (8.5 kB)
#5 14.05 Downloading click-8.5.1-py3-none-any.whl (126 kB)
#5 14.99 Downloading itsdangerous-2.2.0-py3-none-any.whl (16 kB)
#5 15.57 Downloading jinja2-3.1.6-py3-none-any.whl (134 kB)
#5 17.24 Downloading markupsafe-3.0.4-cp314-cp314-manylinux2014_x86_64.manylinux_2_17_x86_64.manylinux_2_28_x86_64.whl (23 kB)
#5 17.74 Downloading werkzeug-3.1.9-py3-none-any.whl (228 kB)
#5 20.12 Installing collected packages: markupsafe, itsdangerous, click, blinker, werkzeug, jinja2, flask
#5 23.28
#5 23.31 WARNING: Running pip as the 'root' user can result in broken permissions and conflicting behaviour with the system package manager, possibly rendering your system unusable. It is recommended to use a virtual environment instead: https://pip.pypa.io/warnings/venv. Use the --root-user-action option if you know what you are doing and want to suppress this warning.
#5 23.31
#5 23.31 [notice] A new release of pip is available: 26.3 -> 26.3.1
#5 23.31 [notice] To update, run: pip install --upgrade pip
#5 23.31 Successfully installed blinker-1.9.0 click-8.5.1 flask-3.1.3 itsdangerous-2.2.0 jinja2-3.1.6 markupsafe-3.0.4 werkzeug-3.1.9
#5 DONE 24.7s

#6 exporting to image
#6 exporting layers
#6 exporting layers 4.3s done
#6 exporting manifest sha256:cd4cab421ff941129624fdbb31d0aa32e791a32e422197f908d28af6300f6d46
#6 exporting manifest sha256:cd4cab421ff941129624fdbb31d0aa32e791a32e422197f908d28af6300f6d46 0.1s done
#6 exporting config sha256:3bdfeaae564081068a277c1b97fde591d877870c63e5ddc2c0e8ddd65bd3bad7 0.1s done
#6 exporting attestation manifest sha256:dd617221cd8897d63a884af34c45aee4f59d846fb4930a66a7f6a9ea66775547 0.1s done
#6 exporting manifest list sha256:46ed74f6d0729f44a9f52686cb1ce93d45593ce2ef71745657c3bead2642d960
#6 exporting manifest list sha256:46ed74f6d0729f44a9f52686cb1ce93d45593ce2ef71745657c3bead2642d960 0.1s done
#6 naming to docker.io/library/piponly:latest
#6 naming to docker.io/library/piponly:latest 0.0s done
#6 unpacking to docker.io/library/piponly:latest
#6 unpacking to docker.io/library/piponly:latest 2.7s done
#6 DONE 7.8s
IMAGE          CREATED         CREATED BY                                      SIZE      COMMENT
46ed74f6d072   9 seconds ago   RUN /bin/sh -c pip install flask # buildkit     18.8MB    buildkit.dockerfile.v0
<missing>      13 days ago     CMD ["python3"]                                 0B        buildkit.dockerfile.v0
[exit 0]
```

## `docker run --rm pipreq sh -c 'ls -la /usr/local/lib/python3.14/site-packages /root | cut -c1-110; du -s -k /usr/local/lib/python3.14/site-packages/* /root/.cache; ls /usr/local/bin'`

```text
/root:
total 24
drwx------ 1 root root 4096 Jan  2 01:48 .
drwxr-xr-x 1 root root 4096 Jan  2 01:49 ..
-rw-r--r-- 1 root root  607 Nov  8 20:20 .bashrc
drwxr-xr-x 3 root root 4096 Jan  2 01:48 .cache
-rw-r--r-- 1 root root  132 Nov  8 20:20 .profile
-rw------- 1 root root    0 Dec 19 02:58 .python_history
-rw-r--r-- 1 root root  169 Dec 19 02:55 .wget-hsts

/usr/local/lib/python3.14/site-packages:
total 76
drwxr-xr-x 1 root root 4096 Jan  2 01:48 .
drwxr-xr-x 1 root root 4096 Dec 19 03:02 ..
-rw-r--r-- 1 root root  119 Dec 19 03:01 README.txt
drwxr-xr-x 3 root root 4096 Jan  2 01:48 blinker
drwxr-xr-x 2 root root 4096 Jan  2 01:48 blinker-1.9.0.dist-info
drwxr-xr-x 3 root root 4096 Jan  2 01:48 click
drwxr-xr-x 3 root root 4096 Jan  2 01:48 click-8.5.1.dist-info
drwxr-xr-x 5 root root 4096 Jan  2 01:48 flask
drwxr-xr-x 3 root root 4096 Jan  2 01:48 flask-3.1.2.dist-info
drwxr-xr-x 3 root root 4096 Jan  2 01:48 itsdangerous
drwxr-xr-x 2 root root 4096 Jan  2 01:48 itsdangerous-2.2.0.dist-info
drwxr-xr-x 3 root root 4096 Jan  2 01:48 jinja2
drwxr-xr-x 3 root root 4096 Jan  2 01:48 jinja2-3.1.6.dist-info
drwxr-xr-x 3 root root 4096 Jan  2 01:48 markupsafe
drwxr-xr-x 3 root root 4096 Jan  2 01:48 markupsafe-3.0.4.dist-info
drwxr-xr-x 1 root root 4096 Dec 19 03:02 pip
drwxr-xr-x 3 root root 4096 Dec 19 03:02 pip-26.3.dist-info
drwxr-xr-x 9 root root 4096 Jan  2 01:48 werkzeug
drwxr-xr-x 3 root root 4096 Jan  2 01:48 werkzeug-3.1.9.dist-info
4	/usr/local/lib/python3.14/site-packages/README.txt
72	/usr/local/lib/python3.14/site-packages/blinker
24	/usr/local/lib/python3.14/site-packages/blinker-1.9.0.dist-info
1096	/usr/local/lib/python3.14/site-packages/click
28	/usr/local/lib/python3.14/site-packages/click-8.5.1.dist-info
868	/usr/local/lib/python3.14/site-packages/flask
32	/usr/local/lib/python3.14/site-packages/flask-3.1.2.dist-info
136	/usr/local/lib/python3.14/site-packages/itsdangerous
24	/usr/local/lib/python3.14/site-packages/itsdangerous-2.2.0.dist-info
1392	/usr/local/lib/python3.14/site-packages/jinja2
32	/usr/local/lib/python3.14/site-packages/jinja2-3.1.6.dist-info
116	/usr/local/lib/python3.14/site-packages/markupsafe
32	/usr/local/lib/python3.14/site-packages/markupsafe-3.0.4.dist-info
12884	/usr/local/lib/python3.14/site-packages/pip
320	/usr/local/lib/python3.14/site-packages/pip-26.3.dist-info
2068	/usr/local/lib/python3.14/site-packages/werkzeug
36	/usr/local/lib/python3.14/site-packages/werkzeug-3.1.9.dist-info
84	/root/.cache
flask
idle
idle3
idle3.14
pip
pip3
pip3.14
pydoc
pydoc3
pydoc3.14
python
python-config
python3
python3-config
python3.14
python3.14-config
[exit 0]
```

## `docker build --progress=plain -t npm0 . ; docker history npm0 | head -5`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Dockerfile
#1 transferring dockerfile: 179B 0.0s done
#1 DONE 0.1s

#2 [internal] load metadata for docker.io/library/node:24-alpine
#2 DONE 0.1s

#3 [internal] load .dockerignore
#3 transferring context:
#3 transferring context: 2B done
#3 DONE 0.2s

#4 [internal] load build context
#4 DONE 0.0s

#5 [1/6] FROM docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
#5 resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f 0.1s done
#5 DONE 0.1s

#6 [2/6] WORKDIR /app
#6 CACHED

#4 [internal] load build context
#4 transferring context: 70B done
#4 DONE 0.1s

#7 [3/6] COPY package.json .
#7 DONE 0.1s

#8 [4/6] RUN npm install
#8 6.284
#8 6.284 up to date, audited 1 package in 5s
#8 6.306
#8 6.306 found 0 vulnerabilities
#8 DONE 6.8s

#9 [5/6] RUN npm install
#9 3.294
#9 3.294 up to date, audited 1 package in 2s
#9 3.310
#9 3.310 found 0 vulnerabilities
#9 DONE 3.5s

#10 [6/6] RUN ls -la . /root /root/.npm && cat package-lock.json
#10 0.824 .:
#10 0.826 total 20
#10 0.826 drwxr-xr-x    1 root     root          4096 Jan  2 01:49 .
#10 0.826 drwxr-xr-x    1 root     root          4096 Jan  2 01:49 ..
#10 0.826 -rw-r--r--    1 root     root           165 Jan  2 01:49 package-lock.json
#10 0.826 -rwxr-xr-x    1 root     root            31 Jan  2 01:47 package.json
#10 0.826
#10 0.826 /root:
#10 0.826 total 20
#10 0.826 drwx------    1 root     root          4096 Jan  2 01:49 .
#10 0.826 drwxr-xr-x    1 root     root          4096 Jan  2 01:49 ..
#10 0.826 drwxr-xr-x    1 root     root          4096 Jan  2 01:49 .npm
#10 0.826
#10 0.826 /root/.npm:
#10 0.826 total 20
#10 0.826 drwxr-xr-x    1 root     root          4096 Jan  2 01:49 .
#10 0.826 drwx------    1 root     root          4096 Jan  2 01:49 ..
#10 0.826 drwxr-xr-x    1 root     root          4096 Jan  2 01:49 _logs
#10 0.826 -rw-r--r--    1 root     root             0 Jan  2 01:49 _update-notifier-last-checked
#10 0.830 {
#10 0.830   "name": "x",
#10 0.830   "version": "1.0.0",
#10 0.830   "lockfileVersion": 3,
#10 0.830   "requires": true,
#10 0.830   "packages": {
#10 0.830     "": {
#10 0.830       "name": "x",
#10 0.830       "version": "1.0.0"
#10 0.830     }
#10 0.830   }
#10 0.830 }
#10 DONE 0.9s

#11 exporting to image
#11 exporting layers
#11 exporting layers 1.4s done
#11 exporting manifest sha256:6302995fe0f57c2eb80a2a9dffeb4aa472b528bcca7e91f716e158d678edce45 0.1s done
#11 exporting config sha256:e9d03875e6aa7e3fdc147c8909e49f1a9434623f7c7cfd16cf62334f23ab24ed 0.1s done
#11 exporting attestation manifest sha256:7d8b893a0529a6318868a827b4234417303ef579aa13a8672341fca8771788d3 0.0s done
#11 exporting manifest list sha256:6a0be3fa1759a353ec1b3ec86fa558f4de1f626354d252a291a33dca90842564 0.1s done
#11 naming to docker.io/library/npm0:latest 0.0s done
#11 unpacking to docker.io/library/npm0:latest
#11 unpacking to docker.io/library/npm0:latest 1.0s done
#11 DONE 2.8s
IMAGE          CREATED          CREATED BY                                      SIZE      COMMENT
6a0be3fa1759   4 seconds ago    RUN /bin/sh -c ls -la . /root /root/.npm && …   4.1kB     buildkit.dockerfile.v0
<missing>      5 seconds ago    RUN /bin/sh -c npm install # buildkit           28.7kB    buildkit.dockerfile.v0
<missing>      9 seconds ago    RUN /bin/sh -c npm install # buildkit           2.73MB    buildkit.dockerfile.v0
<missing>      15 seconds ago   COPY package.json . # buildkit                  12.3kB    buildkit.dockerfile.v0
[exit 0]
```

## `docker build -q --target build -t gobuild .; docker history gobuild | head -6`

```text
sha256:926f994631aee8a7fe0f7a6b1103319bb2710b0e4d35988ba052b5ac4effd4fc
IMAGE          CREATED          CREATED BY                                      SIZE      COMMENT
926f994631ae   10 seconds ago   RUN /bin/sh -c go build -o /hello . # buildk…   36.4MB    buildkit.dockerfile.v0
<missing>      59 seconds ago   COPY . . # buildkit                             24.6kB    buildkit.dockerfile.v0
<missing>      59 seconds ago   COPY go.mod ./ # buildkit                       12.3kB    buildkit.dockerfile.v0
<missing>      59 seconds ago   WORKDIR /src                                    8.19kB    buildkit.dockerfile.v0
<missing>      2 weeks ago      WORKDIR /go                                     4.1kB     buildkit.dockerfile.v0
[exit 0]
```

## `docker run --rm gobuild sh -c 'ls -la / /src /root /go; ls -la /hello; /hello; go run .; go run main.go; go vet; go mod tidy; go version; ls -la /root/.cache /go/pkg; du -sk /root/.cache /root/.config /go'`

```text
/:
total 2360
drwxr-xr-x    1 root     root          4096 Jan  2 01:51 .
drwxr-xr-x    1 root     root          4096 Jan  2 01:51 ..
-rwxr-xr-x    1 root     root             0 Jan  2 01:51 .dockerenv
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 bin
drwxr-xr-x    5 root     root           340 Jan  2 01:51 dev
drwxr-xr-x    1 root     root          4096 Jan  2 01:51 etc
drwxrwxrwt    4 root     root          4096 Dec 16 02:34 go
-rwxr-xr-x    1 root     root       2342257 Jan  2 01:50 hello
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 home
drwxr-xr-x    1 root     root          4096 Dec 15 11:44 lib
drwxr-xr-x    5 root     root          4096 Dec 15 11:44 media
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 mnt
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 opt
dr-xr-xr-x  201 root     root             0 Jan  2 01:51 proc
drwx------    1 root     root          4096 Jan  2 01:50 root
drwxr-xr-x    3 root     root          4096 Dec 15 11:44 run
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 sbin
drwxr-xr-x    1 root     root          4096 Jan  2 01:50 src
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 srv
dr-xr-xr-x   12 root     root             0 Jan  2 01:51 sys
drwxrwxrwt    2 root     root          4096 Dec 15 11:44 tmp
drwxr-xr-x    1 root     root          4096 Dec  4 21:51 usr
drwxr-xr-x    1 root     root          4096 Dec 15 11:44 var

/go:
total 16
drwxrwxrwt    4 root     root          4096 Dec 16 02:34 .
drwxr-xr-x    1 root     root          4096 Jan  2 01:51 ..
drwxrwxrwt    2 root     root          4096 Dec 16 02:34 bin
drwxrwxrwt    2 root     root          4096 Dec 16 02:34 src

/root:
total 16
drwx------    1 root     root          4096 Jan  2 01:50 .
drwxr-xr-x    1 root     root          4096 Jan  2 01:51 ..
drwxr-xr-x    3 root     root          4096 Jan  2 01:50 .cache
drwxr-xr-x    3 root     root          4096 Jan  2 01:50 .config

/src:
total 28
drwxr-xr-x    1 root     root          4096 Jan  2 01:50 .
drwxr-xr-x    1 root     root          4096 Jan  2 01:51 ..
-rwxr-xr-x    1 root     root            98 Jan  2 00:23 Broken
-rwxr-xr-x    1 root     root           214 Jan  1 23:43 Dockerfile
-rwxr-xr-x    1 root     root            73 Jan  2 00:23 bad.txt
-rwxr-xr-x    1 root     root            34 Jan  1 23:43 go.mod
-rwxr-xr-x    1 root     root            74 Jan  1 23:43 main.go
-rwxr-xr-x    1 root     root       2342257 Jan  2 01:50 /hello
Hello from Go
Hello from Go
Hello from Go
go version go1.27.5 linux/amd64
/go/pkg:
total 12
drwxr-xr-x    3 root     root          4096 Jan  2 01:51 .
drwxrwxrwt    1 root     root          4096 Jan  2 01:51 ..
drwxr-xr-x    3 root     root          4096 Jan  2 01:51 mod

/root/.cache:
total 24
drwxr-xr-x    1 root     root          4096 Jan  2 01:50 .
drwx------    1 root     root          4096 Jan  2 01:50 ..
drwxr-xr-x    1 root     root          4096 Jan  2 01:51 go-build
38760	/root/.cache
112	/root/.config
24	/go
[exit 0]
```

## `docker run --rm -u nobody alpine sh -c 'touch /x; mkdir /y; mkdir -p /y/z; echo a > /z; echo b >> /etc/passwd; rm /etc/passwd; rm -f /etc/passwd; rm -r /etc/apk; cp /etc/passwd /p; mv /etc/passwd /p; touch /etc/passwd; cat /etc/shadow; ls /root; cd /root; rmdir /srv'`

```text
touch: /x: Permission denied
mkdir: can't create directory '/y': Permission denied
mkdir: can't create directory '/y/': Permission denied
sh: line 0: can't create /z: Permission denied
sh: line 0: can't create /etc/passwd: Permission denied
rm: can't remove '/etc/passwd': Permission denied
rm: can't remove '/etc/passwd': Permission denied
rm: can't remove '/etc/apk/world': Permission denied
rm: can't remove '/etc/apk/keys/alpine-devel@lists.alpinelinux.org-6165ee59.rsa.pub': Permission denied
rm: can't remove '/etc/apk/keys/alpine-devel@lists.alpinelinux.org-4a6a0840.rsa.pub': Permission denied
rm: can't remove '/etc/apk/keys/alpine-devel@lists.alpinelinux.org-5261cecb.rsa.pub': Permission denied
rm: can't remove '/etc/apk/arch': Permission denied
rm: can't remove '/etc/apk/repositories': Permission denied
rm: can't remove '/etc/apk/protected_paths.d': Permission denied
cp: can't create '/p': Permission denied
mv: can't rename '/etc/passwd': Permission denied
touch: /etc/passwd: Permission denied
cat: can't open '/etc/shadow': Permission denied
ls: can't open '/root': Permission denied
sh: cd: line 0: can't cd to /root: Permission denied
rmdir: '/srv': Permission denied
[exit 1]
```

## `docker run --rm -u node node:24-slim sh -c 'touch /x; mkdir /y; mkdir -p /y/z; echo a > /z; echo b >> /etc/passwd; rm /etc/hostname; rm -f /etc/passwd; rm -r /etc/apt; cp /etc/passwd /p; mv /etc/passwd /p; touch /etc/passwd; cat /etc/shadow; ls /root; cd /root; rmdir /srv'`

```text
touch: cannot touch '/x': Permission denied
mkdir: cannot create directory '/y': Permission denied
mkdir: cannot create directory '/y': Permission denied
sh: 1: cannot create /z: Permission denied
sh: 1: cannot create /etc/passwd: Permission denied
rm: cannot remove '/etc/hostname': Permission denied
rm: cannot remove '/etc/passwd': Permission denied
rm: cannot remove '/etc/apt/keyrings': Permission denied
rm: cannot remove '/etc/apt/apt.conf.d/docker-gzip-indexes': Permission denied
rm: cannot remove '/etc/apt/apt.conf.d/docker-clean': Permission denied
rm: cannot remove '/etc/apt/apt.conf.d/docker-autoremove-suggests': Permission denied
rm: cannot remove '/etc/apt/apt.conf.d/docker-no-languages': Permission denied
rm: cannot remove '/etc/apt/apt.conf.d/01autoremove': Permission denied
rm: cannot remove '/etc/apt/apt.conf.d/70debconf': Permission denied
rm: cannot remove '/etc/apt/sources.list.d/debian.sources': Permission denied
rm: cannot remove '/etc/apt/auth.conf.d': Permission denied
rm: cannot remove '/etc/apt/preferences.d': Permission denied
rm: cannot remove '/etc/apt/trusted.gpg.d/debian-archive-trixie-automatic.asc': Permission denied
rm: cannot remove '/etc/apt/trusted.gpg.d/debian-archive-bookworm-security-automatic.asc': Permission denied
rm: cannot remove '/etc/apt/trusted.gpg.d/debian-archive-trixie-security-automatic.asc': Permission denied
rm: cannot remove '/etc/apt/trusted.gpg.d/debian-archive-bullseye-automatic.asc': Permission denied
rm: cannot remove '/etc/apt/trusted.gpg.d/debian-archive-trixie-stable.asc': Permission denied
rm: cannot remove '/etc/apt/trusted.gpg.d/debian-archive-bookworm-automatic.asc': Permission denied
rm: cannot remove '/etc/apt/trusted.gpg.d/debian-archive-bookworm-stable.asc': Permission denied
rm: cannot remove '/etc/apt/trusted.gpg.d/debian-archive-bullseye-stable.asc': Permission denied
rm: cannot remove '/etc/apt/trusted.gpg.d/debian-archive-bullseye-security-automatic.asc': Permission denied
cp: cannot create regular file '/p': Permission denied
mv: cannot move '/etc/passwd' to '/p': Permission denied
touch: cannot touch '/etc/passwd': Permission denied
cat: /etc/shadow: Permission denied
ls: cannot open directory '/root': Permission denied
sh: 1: cd: can't cd to /root
rmdir: failed to remove '/srv': Permission denied
[exit 1]
```

## `docker run --rm -u node node:24-slim bash -c 'echo a > /z; cd /root'`

```text
bash: line 1: /z: Permission denied
bash: line 1: cd: /root: Permission denied
[exit 1]
```

## `docker run --rm alpine sh -c 'mkdir /data; touch /data/x; ls -ld /data; ls -d /data; ls -d /data/*; ls -la -d /data /etc/passwd; ls -ld /nope'`

```text
drwxr-xr-x    2 root     root          4096 Jan  2 02:59 /data
/data
/data/x
drwxr-xr-x    2 root     root          4096 Jan  2 02:59 /data
-rw-r--r--    1 root     root           702 Nov 29 18:24 /etc/passwd
ls: /nope: No such file or directory
[exit 1]
```

## `docker run --rm node:24-slim sh -c 'mkdir /data; touch /data/x; ls -ld /data; ls -d /data; ls -d /data/*; ls -ld /nope'`

```text
drwxr-xr-x 2 root root 4096 Jan  2 02:59 /data
/data
/data/x
ls: cannot access '/nope': No such file or directory
[exit 2]
```

## `docker run --rm alpine sh -c 'echo one >&2; echo two 1>&2; ls /nope 2>/dev/null; echo three > /dev/null; echo ${NOPE:-x} ${HOME:-y}; echo ${NOPE-z} ${HOME:+set}'`

```text
one
two
x /root
z set
[exit 0]
```
