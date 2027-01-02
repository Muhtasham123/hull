# Real output: Builds for the lessons about good Dockerfiles

Recorded on 2 January 2027 with Docker client and engine 29.10.2 and buildx. The terminal was 160 columns wide. Read [README.md](README.md) first for the known oddities. The times depend on the computer. A build argument that no `ARG` knows, `npm install` as a user who may not write into the folder, a build context with and without `node_modules`, and a `COPY` of a file that `.dockerignore` leaves out. Color codes were taken out.

## The files

`unused/Dockerfile`:

```text
FROM alpine
ARG COLOR=blue
RUN echo "$COLOR" > /color.txt
CMD ["cat", "/color.txt"]
```

`us/Dockerfile`:

```text
FROM node:24-alpine
WORKDIR /app
USER node
COPY package.json .
RUN npm install
```

`us/Owned`:

```text
FROM node:24-alpine
WORKDIR /app
RUN chown node:node /app
USER node
COPY --chown=node:node package.json .
RUN npm install
```

`us/package.json`:

```text
{
  "name": "shop",
  "version": "1.0.0",
  "dependencies": {
    "express": "^5.1.0"
  }
}
```

`modules/Dockerfile`:

```text
FROM node:24-alpine
WORKDIR /app
COPY package.json .
RUN npm install
COPY . .
CMD ["node", "server.js"]
```

`modules/package.json`:

```text
{
  "name": "shop",
  "version": "1.0.0",
  "dependencies": {
    "express": "^5.1.0"
  }
}
```

`modules/server.js`:

```text
console.log('shop');
```

`modules/.env`:

```text
DB_PASSWORD=not-for-everyone
```

`modules/node_modules` and `modules/package-lock.json` were made by `npm install` of Node.js 24 in the folder `modules`: 68 packages in 609 files, 2,476,617 bytes without the folders.

## `docker build --progress=plain --build-arg COLUR=red -t unused unused`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Dockerfile
#1 transferring dockerfile: 121B done
#1 DONE 0.0s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.0s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.0s

#4 [1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.0s done
#4 DONE 0.0s

#5 [2/2] RUN echo "blue" > /color.txt
#5 DONE 0.2s

#6 exporting to image
#6 exporting layers 0.1s done
#6 exporting manifest sha256:bd45ff80bf1ae4530c0b7ada9f22b9c8b16600fc6a8894ef5ea5070646584e7e 0.0s done
#6 exporting config sha256:70f51552d52b08d5fe9dd64f80aa400447e541d318ccc01eadee3fb31944af98 done
#6 exporting attestation manifest sha256:faffc391434752db08d89ae1c7b2120ec75359735f94aacbb725ed87b846d966
#6 exporting attestation manifest sha256:faffc391434752db08d89ae1c7b2120ec75359735f94aacbb725ed87b846d966 0.0s done
#6 exporting manifest list sha256:fe7f5e80eff761e55c6de9937d89417d1133f4dc2c43abf9eb72ba83e11fa161 0.0s done
#6 naming to docker.io/library/unused:latest done
#6 unpacking to docker.io/library/unused:latest 0.0s done
#6 DONE 0.2s
[exit 0]
```

## `docker build --build-arg COLUR=red -t unused unused`

```text

[+] Building 0.2s (6/6) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Dockerfile                                                                                                       0.0s
 => => transferring dockerfile: 121B                                                                                                                       0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.0s
 => [internal] load .dockerignore                                                                                                                          0.0s
 => => transferring context: 2B                                                                                                                            0.0s
 => [1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.0s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.0s
 => CACHED [2/2] RUN echo "blue" > /color.txt                                                                                                              0.0s
 => exporting to image                                                                                                                                     0.1s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:bd45ff80bf1ae4530c0b7ada9f22b9c8b16600fc6a8894ef5ea5070646584e7e                                                          0.0s
 => => exporting config sha256:70f51552d52b08d5fe9dd64f80aa400447e541d318ccc01eadee3fb31944af98                                                            0.0s
 => => exporting attestation manifest sha256:7cc5f25f253bd79632c26b5c268d52a6dda110a2bb3310dca7a635bd4e34d6e0                                              0.0s
 => => exporting manifest list sha256:fa7ec80cbdca8e888e2a9a313e8ab03f7ffbcaa86ff1a2df5de3d77743058fd8                                                     0.0s
 => => naming to docker.io/library/unused:latest                                                                                                           0.0s
 => => unpacking to docker.io/library/unused:latest                                                                                                        0.0s
[exit 0]
```

## `docker run --rm unused`

```text
blue
[exit 0]
```

## `docker build --progress=plain us`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Dockerfile
#1 transferring dockerfile: 116B done
#1 DONE 0.0s

#2 [internal] load metadata for docker.io/library/node:24-alpine
#2 DONE 0.0s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.0s

#4 [internal] load build context
#4 transferring context: 131B done
#4 DONE 0.0s

#5 [1/4] FROM docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
#5 resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f 0.0s done
#5 DONE 0.1s

#6 [2/4] WORKDIR /app
#6 DONE 0.0s

#7 [3/4] COPY package.json .
#7 DONE 0.0s

#8 [4/4] RUN npm install
#8 1.729 npm error code EACCES
#8 1.729 npm error syscall mkdir
#8 1.729 npm error path /app/node_modules
#8 1.729 npm error errno -13
#8 1.730 npm error Error: EACCES: permission denied, mkdir '/app/node_modules'
#8 1.730 npm error     at async mkdir (node:internal/fs/promises:1571:10)
#8 1.730 npm error     at async /usr/local/lib/node_modules/npm/node_modules/@npmcli/arborist/lib/arborist/reify.js:624:20
#8 1.730 npm error     at async Promise.allSettled (index 0)
#8 1.730 npm error     at async #reifyPackages (/usr/local/lib/node_modules/npm/node_modules/@npmcli/arborist/lib/arborist/reify.js:353:11)
#8 1.730 npm error     at async Arborist.reify (/usr/local/lib/node_modules/npm/node_modules/@npmcli/arborist/lib/arborist/reify.js:139:7)
#8 1.730 npm error     at async Install.exec (/usr/local/lib/node_modules/npm/lib/commands/install.js:158:5)
#8 1.730 npm error     at async Npm.exec (/usr/local/lib/node_modules/npm/lib/npm.js:193:9)
#8 1.730 npm error     at async module.exports (/usr/local/lib/node_modules/npm/lib/cli/entry.js:67:5) {
#8 1.730 npm error   errno: -13,
#8 1.730 npm error   code: 'EACCES',
#8 1.730 npm error   syscall: 'mkdir',
#8 1.730 npm error   path: '/app/node_modules'
#8 1.730 npm error }
#8 1.731 npm error
#8 1.731 npm error The operation was rejected by your operating system.
#8 1.731 npm error It is likely you do not have the permissions to access this file as the current user
#8 1.731 npm error
#8 1.731 npm error If you believe this might be a permissions issue, please double-check the permissions of the file and its containing directories, or try running the command again as root/Administrator.
#8 1.732 npm notice
#8 1.732 npm notice New major version of npm available! 11.21.3 -> 12.2.3
#8 1.732 npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3
#8 1.732 npm notice To update run: npm install -g npm@12.2.3
#8 1.732 npm notice
#8 1.733 npm error A complete log of this run can be found in: /home/node/.npm/_logs/2027-01-02T12_01_45_143Z-debug-0.log
#8 ERROR: process "/bin/sh -c npm install" did not complete successfully: exit code: 243
------
 > [4/4] RUN npm install:
1.731 npm error The operation was rejected by your operating system.
1.731 npm error It is likely you do not have the permissions to access this file as the current user
1.731 npm error
1.731 npm error If you believe this might be a permissions issue, please double-check the permissions of the file and its containing directories, or try running the command again as root/Administrator.
1.732 npm notice
1.732 npm notice New major version of npm available! 11.21.3 -> 12.2.3
1.732 npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3
1.732 npm notice To update run: npm install -g npm@12.2.3
1.732 npm notice
1.733 npm error A complete log of this run can be found in: /home/node/.npm/_logs/2027-01-02T12_01_45_143Z-debug-0.log
------
Dockerfile:5
--------------------
   3 |     USER node
   4 |     COPY package.json .
   5 | >>> RUN npm install
   6 |
--------------------
ERROR: failed to build: failed to solve: process "/bin/sh -c npm install" did not complete successfully: exit code: 243
[exit 1]
```

## `docker build us`

```text

[+] Building 1.9s (8/8) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Dockerfile                                                                                                       0.0s
 => => transferring dockerfile: 116B                                                                                                                       0.0s
 => [internal] load metadata for docker.io/library/node:24-alpine                                                                                          0.0s
 => [internal] load .dockerignore                                                                                                                          0.0s
 => => transferring context: 2B                                                                                                                            0.0s
 => [1/4] FROM docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f                                    0.0s
 => => resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f                                    0.0s
 => [internal] load build context                                                                                                                          0.0s
 => => transferring context: 33B                                                                                                                           0.0s
 => CACHED [2/4] WORKDIR /app                                                                                                                              0.0s
 => CACHED [3/4] COPY package.json .                                                                                                                       0.0s
 => ERROR [4/4] RUN npm install                                                                                                                            1.8s
------
 > [4/4] RUN npm install:
1.495 npm error code EACCES
1.495 npm error syscall mkdir
1.496 npm error path /app/node_modules
1.496 npm error errno -13
1.497 npm error Error: EACCES: permission denied, mkdir '/app/node_modules'
1.497 npm error     at async mkdir (node:internal/fs/promises:1571:10)
1.497 npm error     at async /usr/local/lib/node_modules/npm/node_modules/@npmcli/arborist/lib/arborist/reify.js:624:20
1.497 npm error     at async Promise.allSettled (index 0)
1.497 npm error     at async #reifyPackages (/usr/local/lib/node_modules/npm/node_modules/@npmcli/arborist/lib/arborist/reify.js:353:11)
1.497 npm error     at async Arborist.reify (/usr/local/lib/node_modules/npm/node_modules/@npmcli/arborist/lib/arborist/reify.js:139:7)
1.497 npm error     at async Install.exec (/usr/local/lib/node_modules/npm/lib/commands/install.js:158:5)
1.497 npm error     at async Npm.exec (/usr/local/lib/node_modules/npm/lib/npm.js:193:9)
1.497 npm error     at async module.exports (/usr/local/lib/node_modules/npm/lib/cli/entry.js:67:5) {
1.497 npm error   errno: -13,
1.497 npm error   code: 'EACCES',
1.497 npm error   syscall: 'mkdir',
1.497 npm error   path: '/app/node_modules'
1.497 npm error }
1.498 npm error
1.498 npm error The operation was rejected by your operating system.
1.498 npm error It is likely you do not have the permissions to access this file as the current user
1.498 npm error
1.498 npm error If you believe this might be a permissions issue, please double-check the permissions of the file and its containing directories, or try running the command again as root/Administrator.
1.499 npm notice
1.499 npm notice New major version of npm available! 11.21.3 -> 12.2.3
1.499 npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3
1.499 npm notice To update run: npm install -g npm@12.2.3
1.499 npm notice
1.500 npm error A complete log of this run can be found in: /home/node/.npm/_logs/2027-01-02T12_01_47_399Z-debug-0.log
------
Dockerfile:5
--------------------
   3 |     USER node
   4 |     COPY package.json .
   5 | >>> RUN npm install
   6 |
--------------------
ERROR: failed to build: failed to solve: process "/bin/sh -c npm install" did not complete successfully: exit code: 243
[exit 1]
```

## `docker build --progress=plain -f us/Owned -t owned us`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Owned
#1 transferring dockerfile: 154B done
#1 DONE 0.0s

#2 [internal] load metadata for docker.io/library/node:24-alpine
#2 DONE 0.0s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.0s

#4 [1/5] FROM docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
#4 resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f 0.0s done
#4 DONE 0.0s

#5 [2/5] WORKDIR /app
#5 CACHED

#6 [internal] load build context
#6 transferring context: 33B done
#6 DONE 0.0s

#7 [3/5] RUN chown node:node /app
#7 DONE 0.2s

#8 [4/5] COPY --chown=node:node package.json .
#8 DONE 0.1s

#9 [5/5] RUN npm install
#9 1.936
#9 1.936 added 68 packages, and audited 69 packages in 2s
#9 1.936
#9 1.936 31 packages are looking for funding
#9 1.936   run `npm fund` for details
#9 1.938
#9 1.938 found 0 vulnerabilities
#9 1.939 npm notice
#9 1.939 npm notice New major version of npm available! 11.21.3 -> 12.2.3
#9 1.939 npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3
#9 1.939 npm notice To update run: npm install -g npm@12.2.3
#9 1.939 npm notice
#9 DONE 2.3s

#10 exporting to image
#10 exporting layers
#10 exporting layers 0.5s done
#10 exporting manifest sha256:a5cc303a2aa1a6e3358c25a0189bde5dd5d7718cd06ce243e7c617e9871758e8 0.0s done
#10 exporting config sha256:35888d602ecf77a69874f8c8819808062d0b2e6a51cd5206097127ffafc9dc06 0.0s done
#10 exporting attestation manifest sha256:c58174ad6756e7f60870a96fada6dbb4f53a6b7ef10015f2d7c45bc5519b8beb 0.0s done
#10 exporting manifest list sha256:7fabe423cb82b9e5996f378dc54f404b391a752c1df7d1c4e45846850b6235eb 0.0s done
#10 naming to docker.io/library/owned:latest done
#10 unpacking to docker.io/library/owned:latest
#10 unpacking to docker.io/library/owned:latest 0.4s done
#10 DONE 1.0s
[exit 0]
```

## `docker build --progress=plain -t modules modules`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Dockerfile
#1 transferring dockerfile: 141B done
#1 DONE 0.0s

#2 [internal] load metadata for docker.io/library/node:24-alpine
#2 DONE 0.0s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.0s

#4 [1/5] FROM docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
#4 resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f 0.0s done
#4 DONE 0.0s

#5 [internal] load build context
#5 transferring context: 2.56MB 0.1s done
#5 DONE 0.1s

#6 [2/5] WORKDIR /app
#6 CACHED

#7 [3/5] COPY package.json .
#7 CACHED

#8 [4/5] RUN npm install
#8 2.049
#8 2.049 added 68 packages, and audited 69 packages in 2s
#8 2.050
#8 2.050 31 packages are looking for funding
#8 2.050   run `npm fund` for details
#8 2.051
#8 2.051 found 0 vulnerabilities
#8 2.053 npm notice
#8 2.053 npm notice New major version of npm available! 11.21.3 -> 12.2.3
#8 2.053 npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3
#8 2.053 npm notice To update run: npm install -g npm@12.2.3
#8 2.053 npm notice
#8 DONE 2.8s

#9 [5/5] COPY . .
#9 DONE 0.3s

#10 exporting to image
#10 exporting layers
#10 exporting layers 0.5s done
#10 exporting manifest sha256:0a6efd1225630f7eab9c43eb50a2ea256183ccede3030bc80a6a7e43942e31a5 0.0s done
#10 exporting config sha256:d2c9075d8ee96ae649ece960444b0ddc67c13b7811b93e5161742808c6c1ebc1 done
#10 exporting attestation manifest sha256:8cb1dac69bcba13315ec12fedf1b55720dd374ad8fa0c4761b676e951dafa890 0.0s done
#10 exporting manifest list sha256:ee8793796103a347c123e0391e55ea3ffa687629017db5c41012e8dd16a580c3 0.0s done
#10 naming to docker.io/library/modules:latest done
#10 unpacking to docker.io/library/modules:latest
#10 unpacking to docker.io/library/modules:latest 0.5s done
#10 DONE 1.0s
[exit 0]
```

## `docker history modules`

```text
IMAGE          CREATED          CREATED BY                                      SIZE      COMMENT
ee8793796103   1 second ago     CMD ["node" "server.js"]                        0B        buildkit.dockerfile.v0
<missing>      1 second ago     COPY . . # buildkit                             4.85MB    buildkit.dockerfile.v0
<missing>      2 seconds ago    RUN /bin/sh -c npm install # buildkit           15.8MB    buildkit.dockerfile.v0
<missing>      13 seconds ago   COPY package.json . # buildkit                  12.3kB    buildkit.dockerfile.v0
<missing>      13 seconds ago   WORKDIR /app                                    8.19kB    buildkit.dockerfile.v0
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

## `docker run --rm modules ls -a`

```text
.
..
.env
Dockerfile
node_modules
package-lock.json
package.json
server.js
[exit 0]
```

Now with `modules/.dockerignore`:

`modules/.dockerignore`:

```text
node_modules
.env
```

## `docker build --progress=plain -t modules modules`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Dockerfile
#1 transferring dockerfile: 141B done
#1 DONE 0.0s

#2 [internal] load metadata for docker.io/library/node:24-alpine
#2 DONE 0.0s

#3 [internal] load .dockerignore
#3 transferring context: 58B done
#3 DONE 0.0s

#4 [1/5] FROM docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
#4 resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f 0.0s done
#4 DONE 0.0s

#5 [internal] load build context
#5 transferring context: 184B 0.0s done
#5 DONE 0.0s

#6 [3/5] COPY package.json .
#6 CACHED

#7 [2/5] WORKDIR /app
#7 CACHED

#8 [4/5] RUN npm install
#8 CACHED

#9 [5/5] COPY . .
#9 DONE 0.0s

#10 exporting to image
#10 exporting layers 0.1s done
#10 exporting manifest sha256:751d7203ba5386e7519029514d1b6079d7bf3c15cebb2657883a8864288ee804 0.0s done
#10 exporting config sha256:e62c2d765de68094e81f1a9a934c77d1570676d30671ee2bc38fad3917ae9fc7 0.0s done
#10 exporting attestation manifest sha256:f2235004c027fb33b86a9d3486352fe24989aa6982f40c304a8c28198df7fb85 0.0s done
#10 exporting manifest list sha256:b3cf66f66d260fa4042bc244fefc9326f87acea349869ed14b55b099fe2f87a0
#10 exporting manifest list sha256:b3cf66f66d260fa4042bc244fefc9326f87acea349869ed14b55b099fe2f87a0 0.0s done
#10 naming to docker.io/library/modules:latest done
#10 unpacking to docker.io/library/modules:latest 0.0s done
#10 DONE 0.2s
[exit 0]
```

## `docker history modules`

```text
IMAGE          CREATED                  CREATED BY                                      SIZE      COMMENT
b3cf66f66d26   Less than a second ago   CMD ["node" "server.js"]                        0B        buildkit.dockerfile.v0
<missing>      Less than a second ago   COPY . . # buildkit                             57.3kB    buildkit.dockerfile.v0
<missing>      3 seconds ago            RUN /bin/sh -c npm install # buildkit           15.8MB    buildkit.dockerfile.v0
<missing>      14 seconds ago           COPY package.json . # buildkit                  12.3kB    buildkit.dockerfile.v0
<missing>      14 seconds ago           WORKDIR /app                                    8.19kB    buildkit.dockerfile.v0
<missing>      2 weeks ago              CMD ["node"]                                    0B        buildkit.dockerfile.v0
<missing>      2 weeks ago              ENTRYPOINT ["docker-entrypoint.sh"]             0B        buildkit.dockerfile.v0
<missing>      2 weeks ago              COPY docker-entrypoint.sh /usr/local/bin/ # …   20.5kB    buildkit.dockerfile.v0
<missing>      2 weeks ago              RUN /bin/sh -c apk add --no-cache --virtual …   5.48MB    buildkit.dockerfile.v0
<missing>      2 weeks ago              ENV YARN_VERSION=1.22.22                        0B        buildkit.dockerfile.v0
<missing>      2 weeks ago              RUN /bin/sh -c addgroup -g 1000 node     && …   167MB     buildkit.dockerfile.v0
<missing>      2 weeks ago              ENV NODE_VERSION=24.24.0                        0B        buildkit.dockerfile.v0
<missing>      2 weeks ago              CMD ["/bin/sh"]                                 0B        buildkit.dockerfile.v0
<missing>      2 weeks ago              ADD alpine-minirootfs-3.25.1-x86_64.tar.gz /…   9.12MB    buildkit.dockerfile.v0
[exit 0]
```

## `docker run --rm modules ls -a`

```text
.
..
.dockerignore
Dockerfile
node_modules
package-lock.json
package.json
server.js
[exit 0]
```

`ignored/Dockerfile`:

```text
FROM alpine
WORKDIR /app
COPY menu.txt .
CMD ["cat", "menu.txt"]
```

`ignored/Several`:

```text
FROM alpine
WORKDIR /app
COPY Dockerfile menu.txt .
```

`ignored/Add`:

```text
FROM alpine
WORKDIR /app
ADD ./menu.txt .
```

`ignored/menu.txt`:

```text
Soup
Bread
```

`ignored/.dockerignore`:

```text
*.txt
```

## `docker build --progress=plain ignored`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Dockerfile
#1 transferring dockerfile: 102B done
#1 WARN: CopyIgnoredFile: Attempting to Copy file "menu.txt" that is excluded by .dockerignore (line 3)
#1 DONE 0.0s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.0s

#3 [internal] load .dockerignore
#3 transferring context: 46B done
#3 DONE 0.0s

#4 [internal] load build context
#4 transferring context: 2B done
#4 DONE 0.0s

#5 [2/3] WORKDIR /app
#5 CACHED

#6 [3/3] COPY menu.txt .
#6 ERROR: failed to calculate checksum of ref m6akykvwqjnuceid67aq75l9s::mbp9uqetkdk6z1dibg20vt5j4: "/menu.txt": not found

#7 [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#7 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e done
#7 CANCELED
------
 > [3/3] COPY menu.txt .:
------

 1 warning found (use docker --debug to expand):
 - CopyIgnoredFile: Attempting to Copy file "menu.txt" that is excluded by .dockerignore (line 3)
Dockerfile:3
--------------------
   1 |     FROM alpine
   2 |     WORKDIR /app
   3 | >>> COPY menu.txt .
   4 |     CMD ["cat", "menu.txt"]
   5 |
--------------------
ERROR: failed to build: failed to solve: failed to compute cache key: failed to calculate checksum of ref m6akykvwqjnuceid67aq75l9s::mbp9uqetkdk6z1dibg20vt5j4: "/menu.txt": not found
[exit 1]
```

## `docker build ignored`

```text

[+] Building 0.1s (7/7) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Dockerfile                                                                                                       0.0s
 => => transferring dockerfile: 102B                                                                                                                       0.0s
 => WARN: CopyIgnoredFile: Attempting to Copy file "menu.txt" that is excluded by .dockerignore (line 3)                                                   0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.0s
 => [internal] load .dockerignore                                                                                                                          0.0s
 => => transferring context: 46B                                                                                                                           0.0s
 => CANCELED [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                            0.0s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.0s
 => [internal] load build context                                                                                                                          0.0s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [2/3] WORKDIR /app                                                                                                                              0.0s
 => ERROR [3/3] COPY menu.txt .                                                                                                                            0.0s
------
 > [3/3] COPY menu.txt .:
------

 1 warning found (use docker --debug to expand):
 - CopyIgnoredFile: Attempting to Copy file "menu.txt" that is excluded by .dockerignore (line 3)
Dockerfile:3
--------------------
   1 |     FROM alpine
   2 |     WORKDIR /app
   3 | >>> COPY menu.txt .
   4 |     CMD ["cat", "menu.txt"]
   5 |
--------------------
ERROR: failed to build: failed to solve: failed to compute cache key: failed to calculate checksum of ref m6akykvwqjnuceid67aq75l9s::z7vl4uurnlf95jbd8aec1cy75: "/menu.txt": not found
[exit 1]
```

## `docker build --progress=plain -f ignored/Several ignored`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Several
#1 transferring dockerfile: 86B done
#1 WARN: CopyIgnoredFile: Attempting to Copy file "menu.txt" that is excluded by .dockerignore (line 3)
#1 DONE 0.0s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.0s

#3 [internal] load .dockerignore
#3 transferring context: 46B done
#3 DONE 0.0s

#4 [internal] load build context
#4 transferring context: 102B done
#4 DONE 0.0s

#5 [2/3] WORKDIR /app
#5 CACHED

#6 [3/3] COPY Dockerfile menu.txt .
#6 ERROR: failed to calculate checksum of ref m6akykvwqjnuceid67aq75l9s::25dcgu7e39gss66jfmyp07ft7: "/menu.txt": not found

#7 [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#7 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e done
#7 CANCELED
------
 > [3/3] COPY Dockerfile menu.txt .:
------

 1 warning found (use docker --debug to expand):
 - CopyIgnoredFile: Attempting to Copy file "menu.txt" that is excluded by .dockerignore (line 3)
Several:3
--------------------
   1 |     FROM alpine
   2 |     WORKDIR /app
   3 | >>> COPY Dockerfile menu.txt .
   4 |
--------------------
ERROR: failed to build: failed to solve: failed to compute cache key: failed to calculate checksum of ref m6akykvwqjnuceid67aq75l9s::25dcgu7e39gss66jfmyp07ft7: "/menu.txt": not found
[exit 1]
```

## `docker build --progress=plain -f ignored/Add ignored`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Add
#1 transferring dockerfile: 72B done
#1 WARN: CopyIgnoredFile: Attempting to Add file "menu.txt" that is excluded by .dockerignore (line 3)
#1 DONE 0.0s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.0s

#3 [internal] load .dockerignore
#3 transferring context: 46B done
#3 DONE 0.0s

#4 [internal] load build context
#4 transferring context: 2B done
#4 DONE 0.0s

#5 [2/3] WORKDIR /app
#5 CACHED

#6 [3/3] ADD ./menu.txt .
#6 ERROR: failed to calculate checksum of ref m6akykvwqjnuceid67aq75l9s::vfwy7en6mhox5r21z8dbh6yx3: "/menu.txt": not found

#7 [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#7 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e done
#7 CANCELED
------
 > [3/3] ADD ./menu.txt .:
------

 1 warning found (use docker --debug to expand):
 - CopyIgnoredFile: Attempting to Add file "menu.txt" that is excluded by .dockerignore (line 3)
Add:3
--------------------
   1 |     FROM alpine
   2 |     WORKDIR /app
   3 | >>> ADD ./menu.txt .
   4 |
--------------------
ERROR: failed to build: failed to solve: failed to compute cache key: failed to calculate checksum of ref m6akykvwqjnuceid67aq75l9s::vfwy7en6mhox5r21z8dbh6yx3: "/menu.txt": not found
[exit 1]
```

## `docker build -q ignored`

```text
Dockerfile:3
--------------------
   1 |     FROM alpine
   2 |     WORKDIR /app
   3 | >>> COPY menu.txt .
   4 |     CMD ["cat", "menu.txt"]
   5 |
--------------------
ERROR: failed to build: failed to solve: failed to compute cache key: failed to calculate checksum of ref m6akykvwqjnuceid67aq75l9s::vzs0b4v8xxr8slg00npm51mk1: "/menu.txt": not found
[exit 1]
```
