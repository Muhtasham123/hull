# Mistakes in a Dockerfile, warnings and .dockerignore

Recorded on 2 January 2027 with Docker Engine 29.10.2 and buildx, in a separate engine that was made only for this. The terminal was 160 columns wide. The files are in `a.txt` (`hi`) and `b.txt` (`there`). Most blocks print the Dockerfile with `cat` first. The times depend on the computer, and the digests of the attestation and the manifest list are new in every build.

The last builds use this folder: `index.js`, `README.md`, `.env`, `debug.log`, `keep.log`, `logs/deep.log`, `node_modules/a/big.js` (300 kB) and a Dockerfile with `FROM alpine`, `WORKDIR /app`, `COPY . .` and `RUN find . -type f | sort`. The first of them has no `.dockerignore`. The others have this one:

```text
# comment
node_modules
**/*.log
!keep.log
.env
*.md
```

## `docker build`

```text
ERROR: docker: 'docker buildx build' requires 1 argument

Usage:  docker buildx build [OPTIONS] PATH | URL | -

Run 'docker buildx build --help' for more information
[exit 1]
```

## `docker build nowhere`

```text

[+] Building 0.0s (0/0)                                                                                                                          docker:default
ERROR: failed to build: unable to prepare context: path "nowhere" not found
[exit 1]
```

## `docker build -t x nowhere`

```text

[+] Building 0.0s (0/0)                                                                                                                          docker:default
ERROR: failed to build: unable to prepare context: path "nowhere" not found
[exit 1]
```

## `docker build .`

```text

[+] Building 0.4s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Dockerfile                                                                                                       0.2s
 => => transferring dockerfile: 2B                                                                                                                         0.0s
ERROR: failed to build: failed to solve: failed to read dockerfile: open Dockerfile: no such file or directory
[exit 1]
```

## `docker build -t app .`

```text

[+] Building 0.5s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Dockerfile                                                                                                       0.1s
 => => transferring dockerfile: 2B                                                                                                                         0.0s
ERROR: failed to build: failed to solve: failed to read dockerfile: open Dockerfile: no such file or directory
[exit 1]
```

## `docker build a.txt`

```text

[+] Building 0.0s (0/0)                                                                                                                          docker:default
ERROR: failed to build: unable to prepare context: path "a.txt" not found
[exit 1]
```

## `docker build . .`

```text
ERROR: docker: 'docker buildx build' requires 1 argument

Usage:  docker buildx build [OPTIONS] PATH | URL | -

Run 'docker buildx build --help' for more information
[exit 1]
```

## `docker build --nope .`

```text
unknown flag: --nope

Usage:  docker buildx build [OPTIONS] PATH | URL | -

Run 'docker buildx build --help' for more information
[exit 125]
```

## `docker build -t`

```text
flag needs an argument: 't' in -t

Usage:  docker buildx build [OPTIONS] PATH | URL | -

Run 'docker buildx build --help' for more information
[exit 125]
```

## `docker build -t BAD -f FromScratch .`

```text

[+] Building 0.0s (0/0)                                                                                                                          docker:default
ERROR: failed to build: invalid tag "BAD": repository name must be lowercase
[exit 1]
```

## `docker build -t a:b:c -f FromScratch .`

```text

[+] Building 0.0s (0/0)                                                                                                                          docker:default
ERROR: failed to build: invalid tag "a:b:c": invalid reference format
[exit 1]
```

## `docker buildx build -t scratchy -f FromScratch .`

```text

[+] Building 6.6s (5/5) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from FromScratch                                                                                                      0.6s
 => => transferring dockerfile: 64B                                                                                                                        0.1s
 => [internal] load .dockerignore                                                                                                                          0.3s
 => => transferring context: 2B                                                                                                                            0.0s
 => [internal] load build context                                                                                                                          0.2s
 => => transferring context: 35B                                                                                                                           0.0s
 => [1/1] COPY a.txt /                                                                                                                                     0.1s
 => exporting to image                                                                                                                                     1.9s
 => => exporting layers                                                                                                                                    0.3s
 => => exporting manifest sha256:99f43f80e0e61e485f6d0d8fd3c3e171399b79e6d1c403622a47e8d8cc58b61d                                                          0.1s
 => => exporting config sha256:aa4c69804a08bd8b04b51f0b6387973e7cb2b2ebe2641b0ff40adf02551b4cd2                                                            0.1s
 => => exporting attestation manifest sha256:a8a505b872822cd6cc65f56e0e2f3e9f57feae848d69f7d19ef65be4a6e1b791                                              0.1s
 => => exporting manifest list sha256:a646fe34ea6537edf519ba3e00b3f1dcb80893464e381885968e21a5ddf46a4b                                                     0.4s
 => => naming to docker.io/library/scratchy:latest                                                                                                         0.1s
 => => unpacking to docker.io/library/scratchy:latest                                                                                                      0.5s
[exit 0]
```

## `docker build --build-arg -f FromScratch .`

```text
ERROR: docker: 'docker buildx build' requires 1 argument

Usage:  docker buildx build [OPTIONS] PATH | URL | -

Run 'docker buildx build --help' for more information
[exit 1]
```

## `cat Typo1; docker build -f Typo1 .`

```text
FROM alpine
RUNN echo hi
[+] Building 1.4s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Typo1                                                                                                            0.2s
 => => transferring dockerfile: 57B                                                                                                                        0.0s
Typo1:2
--------------------
   1 |     FROM alpine
   2 | >>> RUNN echo hi
   3 |
--------------------
ERROR: failed to build: failed to solve: dockerfile parse error on line 2: unknown instruction: RUNN (did you mean RUN?)
[exit 1]
```

## `cat Typo2; docker build -f Typo2 .`

```text
FROM alpine
COPPY a.txt .
[+] Building 2.1s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Typo2                                                                                                            0.2s
 => => transferring dockerfile: 58B                                                                                                                        0.0s
Typo2:2
--------------------
   1 |     FROM alpine
   2 | >>> COPPY a.txt .
   3 |
--------------------
ERROR: failed to build: failed to solve: dockerfile parse error on line 2: unknown instruction: COPPY (did you mean COPY?)
[exit 1]
```

## `cat Typo3; docker build -f Typo3 .`

```text
FROM alpine
HELLO there
[+] Building 3.2s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Typo3                                                                                                            0.4s
 => => transferring dockerfile: 56B                                                                                                                        0.1s
Typo3:2
--------------------
   1 |     FROM alpine
   2 | >>> HELLO there
   3 |
--------------------
ERROR: failed to build: failed to solve: dockerfile parse error on line 2: unknown instruction: HELLO (did you mean SHELL?)
[exit 1]
```

## `cat Typo4; docker build -f Typo4 .`

```text
FROM alpine
ENTRYPONT ["ls"]
[+] Building 2.6s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Typo4                                                                                                            0.4s
 => => transferring dockerfile: 61B                                                                                                                        0.0s
Typo4:2
--------------------
   1 |     FROM alpine
   2 | >>> ENTRYPONT ["ls"]
   3 |
--------------------
ERROR: failed to build: failed to solve: dockerfile parse error on line 2: unknown instruction: ENTRYPONT (did you mean ENTRYPOINT?)
[exit 1]
```

## `cat Typo5; docker build -f Typo5 .`

```text
FROM alpine

# comment
RUN echo a \
  && echo b
WORKDR /app
[+] Building 1.5s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Typo5                                                                                                            0.3s
 => => transferring dockerfile: 92B                                                                                                                        0.0s
Typo5:6
--------------------
   4 |     RUN echo a \
   5 |       && echo b
   6 | >>> WORKDR /app
   7 |
--------------------
ERROR: failed to build: failed to solve: dockerfile parse error on line 6: unknown instruction: WORKDR (did you mean WORKDIR?)
[exit 1]
```

## `cat NoFrom; docker build -f NoFrom .`

```text
RUN echo hi
[+] Building 1.3s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from NoFrom                                                                                                           0.3s
 => => transferring dockerfile: 45B                                                                                                                        0.1s
NoFrom:1
--------------------
   1 | >>> RUN echo hi
   2 |
--------------------
ERROR: failed to build: failed to solve: no build stage in current context
[exit 1]
```

## `cat Empty; docker build -f Empty .`

```text

[+] Building 1.6s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Empty                                                                                                            0.1s
 => => transferring dockerfile: 26B                                                                                                                        0.0s
ERROR: failed to build: failed to solve: the Dockerfile cannot be empty
[exit 1]
```

## `cat OnlyComment; docker build -f OnlyComment .`

```text
# nothing here
[+] Building 2.2s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from OnlyComment                                                                                                      0.3s
 => => transferring dockerfile: 53B                                                                                                                        0.0s
OnlyComment:1
--------------------
   1 | >>> # nothing here
   2 |
--------------------
ERROR: failed to build: failed to solve: file with no instructions
[exit 1]
```

## `cat FromNone; docker build -f FromNone .`

```text
FROM
[+] Building 2.8s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from FromNone                                                                                                         0.3s
 => => transferring dockerfile: 40B                                                                                                                        0.0s
FromNone:1
--------------------
   1 | >>> FROM
   2 |
--------------------
ERROR: failed to build: failed to solve: dockerfile parse error on line 1: FROM requires either one or three arguments
[exit 1]
```

## `cat FromTwo; docker build -f FromTwo .`

```text
FROM alpine build
[+] Building 1.9s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from FromTwo                                                                                                          0.5s
 => => transferring dockerfile: 52B                                                                                                                        0.0s
FromTwo:1
--------------------
   1 | >>> FROM alpine build
   2 |
--------------------
ERROR: failed to build: failed to solve: dockerfile parse error on line 1: FROM requires either one or three arguments
[exit 1]
```

## `cat FromAs; docker build -f FromAs .`

```text
FROM alpine AS
[+] Building 0.4s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from FromAs                                                                                                           0.1s
 => => transferring dockerfile: 48B                                                                                                                        0.0s
FromAs:1
--------------------
   1 | >>> FROM alpine AS
   2 |
--------------------
ERROR: failed to build: failed to solve: dockerfile parse error on line 1: FROM requires either one or three arguments
[exit 1]
```

## `cat FromBadName; docker build -f FromBadName .`

```text
FROM alpine AS 1st
[+] Building 0.5s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from FromBadName                                                                                                      0.1s
 => => transferring dockerfile: 57B                                                                                                                        0.1s
FromBadName:1
--------------------
   1 | >>> FROM alpine AS 1st
   2 |
--------------------
ERROR: failed to build: failed to solve: dockerfile parse error on line 1: invalid name for build stage: "1st", name can't start with a number or contain symbols
[exit 1]
```

## `cat CopyOne; docker build -f CopyOne .`

```text
FROM alpine
COPY a.txt
[+] Building 0.3s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from CopyOne                                                                                                          0.1s
 => => transferring dockerfile: 57B                                                                                                                        0.0s
CopyOne:2
--------------------
   1 |     FROM alpine
   2 | >>> COPY a.txt
   3 |
--------------------
ERROR: failed to build: failed to solve: dockerfile parse error on line 2: COPY requires at least two arguments, but only one was provided. Destination could not be determined
[exit 1]
```

## `cat CopyNoDir; docker build -f CopyNoDir .`

```text
FROM alpine
COPY a.txt b.txt target
[+] Building 4.6s (7/7) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from CopyNoDir                                                                                                        0.1s
 => => transferring dockerfile: 72B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.2s
 => [internal] load .dockerignore                                                                                                                          0.1s
 => => transferring context: 2B                                                                                                                            0.1s
 => [internal] load build context                                                                                                                          0.1s
 => => transferring context: 66B                                                                                                                           0.0s
 => CACHED [1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              1.5s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     1.4s
 => [2/2] COPY a.txt b.txt target                                                                                                                          0.3s
 => exporting to image                                                                                                                                     1.6s
 => => exporting layers                                                                                                                                    0.5s
 => => exporting manifest sha256:3db2ad6f5e9fb9a6fbb6035e1660102632d1aacac58b74ba8658f855c718539e                                                          0.1s
 => => exporting config sha256:e54385e5d0b14b0d895bfdb4cd2f178176d267e4e11618f78ab2cc1ac790f1e2                                                            0.2s
 => => exporting attestation manifest sha256:90606a08d3e9285a5556a00c6739d0bcff786c3a78eaab8db781b6fde68da1a4                                              0.2s
 => => exporting manifest list sha256:94bffabe703215d671ac14b6e7957ae2981b626dc471b26f72be1d05d987d54a                                                     0.1s
 => => naming to moby-dangling@sha256:94bffabe703215d671ac14b6e7957ae2981b626dc471b26f72be1d05d987d54a                                                     0.0s
 => => unpacking to moby-dangling@sha256:94bffabe703215d671ac14b6e7957ae2981b626dc471b26f72be1d05d987d54a                                                  0.1s
[exit 0]
```

## `cat CopyFlag; docker build -f CopyFlag .`

```text
FROM alpine
COPY --form=x a.txt .
[+] Building 0.4s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from CopyFlag                                                                                                         0.1s
 => => transferring dockerfile: 69B                                                                                                                        0.1s
CopyFlag:2
--------------------
   1 |     FROM alpine
   2 | >>> COPY --form=x a.txt .
   3 |
--------------------
ERROR: failed to build: failed to solve: dockerfile parse error on line 2: unknown flag: --form (did you mean from?)
[exit 1]
```

## `cat CopyFrom; docker build -f CopyFrom .`

```text
FROM alpine
COPY --from=nope /a /b
[+] Building 3.0s (3/3) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from CopyFrom                                                                                                         0.3s
 => => transferring dockerfile: 70B                                                                                                                        0.0s
 => ERROR [internal] load metadata for docker.io/library/nope:latest                                                                                       2.1s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           1.2s
------
 > [internal] load metadata for docker.io/library/nope:latest:
------
CopyFrom:2
--------------------
   1 |     FROM alpine
   2 | >>> COPY --from=nope /a /b
   3 |
--------------------
ERROR: failed to build: failed to solve: nope: failed to resolve source metadata for docker.io/library/nope:latest: pull access denied, repository does not exist or may require authorization: server message: insufficient_scope: authorization failed
[exit 1]
```

## `cat CopyFromMissing; docker build -f CopyFromMissing .`

```text
FROM alpine AS one
RUN true
FROM alpine
COPY --from=one /nope /b
[+] Building 2.5s (6/6) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from CopyFromMissing                                                                                                  0.1s
 => => transferring dockerfile: 107B                                                                                                                       0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.1s
 => [internal] load .dockerignore                                                                                                                          0.1s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [one 1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                          0.2s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.1s
 => [one 2/2] RUN true                                                                                                                                     1.5s
 => ERROR [stage-1 2/2] COPY --from=one /nope /b                                                                                                           0.0s
------
 > [stage-1 2/2] COPY --from=one /nope /b:
------
CopyFromMissing:4
--------------------
   2 |     RUN true
   3 |     FROM alpine
   4 | >>> COPY --from=one /nope /b
   5 |
--------------------
ERROR: failed to build: failed to solve: failed to compute cache key: failed to calculate checksum of ref z0rf5bbjapsspdzmrtryjr3tr::9yc7jrm8sw5xjqob7dezfz1tv: "/nope": not found
[exit 1]
```

## `cat CopyUp; docker build -f CopyUp .`

```text
FROM alpine
COPY ../nodeapp/server.js .
[+] Building 0.7s (6/6) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from CopyUp                                                                                                           0.1s
 => => transferring dockerfile: 73B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.1s
 => [internal] load .dockerignore                                                                                                                          0.1s
 => => transferring context: 2B                                                                                                                            0.0s
 => [internal] load build context                                                                                                                          0.1s
 => => transferring context: 2B                                                                                                                            0.0s
 => CANCELED [1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                            0.1s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.1s
 => ERROR [2/2] COPY ../nodeapp/server.js .                                                                                                                0.0s
------
 > [2/2] COPY ../nodeapp/server.js .:
------
CopyUp:2
--------------------
   1 |     FROM alpine
   2 | >>> COPY ../nodeapp/server.js .
   3 |
--------------------
ERROR: failed to build: failed to solve: failed to compute cache key: failed to calculate checksum of ref z0rf5bbjapsspdzmrtryjr3tr::zcksa4c5camw2hmhizl0zjnxt: "/nodeapp/server.js": not found
[exit 1]
```

## `cat CopyChown; docker build -f CopyChown .`

```text
FROM alpine
COPY --chown=nope a.txt .
[+] Building 10.5s (7/7) FINISHED                                                                                                                docker:default
 => [internal] load build definition from CopyChown                                                                                                        1.9s
 => => transferring dockerfile: 74B                                                                                                                        0.1s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           4.5s
 => [internal] load .dockerignore                                                                                                                          1.0s
 => => transferring context: 2B                                                                                                                            0.0s
 => [internal] load build context                                                                                                                          0.5s
 => => transferring context: 35B                                                                                                                           0.1s
 => CACHED [1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              0.6s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.5s
 => [2/2] COPY --chown=nope a.txt .                                                                                                                        0.7s
 => exporting to image                                                                                                                                     1.0s
 => => exporting layers                                                                                                                                    0.4s
 => => exporting manifest sha256:1f97c91f998efa76602f9f74751cce761e544878686a559866df6262942733d2                                                          0.1s
 => => exporting config sha256:d4e3df23c5e6a6a0d9d687b20a563fa3d9719607fa5cf8ede8feef51c8c32eef                                                            0.1s
 => => exporting attestation manifest sha256:bcc8656390c1251b6cc635f0c9f58c4f67e1792bfe92f8675e483e56a99eb05b                                              0.1s
 => => exporting manifest list sha256:515346e0284309d8aeaf7bd0db882aec54ff46978d7350a5dc6ae06477657d65                                                     0.1s
 => => naming to moby-dangling@sha256:515346e0284309d8aeaf7bd0db882aec54ff46978d7350a5dc6ae06477657d65                                                     0.0s
 => => unpacking to moby-dangling@sha256:515346e0284309d8aeaf7bd0db882aec54ff46978d7350a5dc6ae06477657d65                                                  0.2s
[exit 0]
```

## `cat CopyGlob; docker build -f CopyGlob .`

```text
FROM alpine
COPY *.zip ./
[+] Building 2.6s (7/7) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from CopyGlob                                                                                                         0.1s
 => => transferring dockerfile: 61B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.1s
 => [internal] load .dockerignore                                                                                                                          0.1s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              0.2s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.2s
 => [internal] load build context                                                                                                                          0.1s
 => => transferring context: 2B                                                                                                                            0.0s
 => [2/2] COPY *.zip ./                                                                                                                                    0.2s
 => exporting to image                                                                                                                                     1.2s
 => => exporting layers                                                                                                                                    0.6s
 => => exporting manifest sha256:dd62c2fe5a2cd3f40521a73b0ab99e1ee8916f69cc57923b48fdcfcf6c5149c0                                                          0.1s
 => => exporting config sha256:09ec4a971e5623e77ac88eb042e85072eda5f40d3d173a1659c0c798f0c739ae                                                            0.1s
 => => exporting attestation manifest sha256:c24b27d3b5647157270ff2344f1a190b8bd5924226d4c64bf317eec447d9e0c7                                              0.1s
 => => exporting manifest list sha256:6d4c8080fb1e4b03f3ccb5e5dc369d4ebcfefcb94388cc11c44fed2c6bd2aca5                                                     0.1s
 => => naming to moby-dangling@sha256:6d4c8080fb1e4b03f3ccb5e5dc369d4ebcfefcb94388cc11c44fed2c6bd2aca5                                                     0.0s
 => => unpacking to moby-dangling@sha256:6d4c8080fb1e4b03f3ccb5e5dc369d4ebcfefcb94388cc11c44fed2c6bd2aca5                                                  0.1s
[exit 0]
```

## `cat EnvOne; docker build -f EnvOne .`

```text
FROM alpine
ENV NAME
[+] Building 0.3s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from EnvOne                                                                                                           0.1s
 => => transferring dockerfile: 54B                                                                                                                        0.0s
EnvOne:2
--------------------
   1 |     FROM alpine
   2 | >>> ENV NAME
   3 |
--------------------
ERROR: failed to build: failed to solve: ENV must have two arguments
[exit 1]
```

## `cat EnvBad; docker build -f EnvBad .`

```text
FROM alpine
ENV a=1 b
[+] Building 0.4s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from EnvBad                                                                                                           0.1s
 => => transferring dockerfile: 55B                                                                                                                        0.0s
EnvBad:2
--------------------
   1 |     FROM alpine
   2 | >>> ENV a=1 b
   3 |
--------------------
ERROR: failed to build: failed to solve: Syntax error - can't find = in "b". Must be of the form: name=value
[exit 1]
```

## `cat ExposeBad; docker build -f ExposeBad .`

```text
FROM alpine
EXPOSE web
[+] Building 0.6s (3/3) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from ExposeBad                                                                                                        0.1s
 => => transferring dockerfile: 59B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.1s
 => [internal] load .dockerignore                                                                                                                          0.1s
 => => transferring context: 2B                                                                                                                            0.0s
ExposeBad:2
--------------------
   1 |     FROM alpine
   2 | >>> EXPOSE web
   3 |
--------------------
ERROR: failed to build: failed to solve: invalid containerPort: web
[exit 1]
```

## `cat RunEmpty; docker build -f RunEmpty .`

```text
FROM alpine
RUN
[+] Building 4.5s (6/6) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from RunEmpty                                                                                                         0.1s
 => => transferring dockerfile: 51B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.1s
 => [internal] load .dockerignore                                                                                                                          0.1s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              0.1s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.1s
 => [2/2] RUN                                                                                                                                              1.6s
 => exporting to image                                                                                                                                     1.0s
 => => exporting layers                                                                                                                                    0.4s
 => => exporting manifest sha256:c9c918dc73e77d8380d2ef42068c00e7e19a7488d7f7a81c41b36b6ea9d1033b                                                          0.1s
 => => exporting config sha256:f414e28ec3eb30612c91474fba767c87370858ca781678969112cd149ae8ccb6                                                            0.1s
 => => exporting attestation manifest sha256:1791af9769aece5df2f62a55b409cbbe44d21e9396b4b98c0cf195d99f6fb29b                                              0.1s
 => => exporting manifest list sha256:f2e6675ef8e0e6a04267353ff9850c59fbdf48175eb400eca1dee4237d1511b5                                                     0.1s
 => => naming to moby-dangling@sha256:f2e6675ef8e0e6a04267353ff9850c59fbdf48175eb400eca1dee4237d1511b5                                                     0.0s
 => => unpacking to moby-dangling@sha256:f2e6675ef8e0e6a04267353ff9850c59fbdf48175eb400eca1dee4237d1511b5                                                  0.1s
[exit 0]
```

## `cat WorkdirEmpty; docker build -f WorkdirEmpty .`

```text
FROM alpine
WORKDIR
[+] Building 0.3s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from WorkdirEmpty                                                                                                     0.1s
 => => transferring dockerfile: 59B                                                                                                                        0.0s
WorkdirEmpty:2
--------------------
   1 |     FROM alpine
   2 | >>> WORKDIR
   3 |
--------------------
ERROR: failed to build: failed to solve: dockerfile parse error on line 2: WORKDIR requires exactly one argument
[exit 1]
```

## `cat UserEmpty; docker build -f UserEmpty .`

```text
FROM alpine
USER
[+] Building 0.4s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from UserEmpty                                                                                                        0.1s
 => => transferring dockerfile: 53B                                                                                                                        0.0s
UserEmpty:2
--------------------
   1 |     FROM alpine
   2 | >>> USER
   3 |
--------------------
ERROR: failed to build: failed to solve: dockerfile parse error on line 2: USER requires exactly one argument
[exit 1]
```

## `cat LabelBad; docker build -f LabelBad .`

```text
FROM alpine
LABEL x
[+] Building 0.4s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from LabelBad                                                                                                         0.1s
 => => transferring dockerfile: 55B                                                                                                                        0.0s
LabelBad:2
--------------------
   1 |     FROM alpine
   2 | >>> LABEL x
   3 |
--------------------
ERROR: failed to build: failed to solve: LABEL must have two arguments
[exit 1]
```

## `cat ShellBad; docker build -f ShellBad .`

```text
FROM alpine
SHELL bash -c
[+] Building 0.4s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from ShellBad                                                                                                         0.1s
 => => transferring dockerfile: 61B                                                                                                                        0.0s
ShellBad:2
--------------------
   1 |     FROM alpine
   2 | >>> SHELL bash -c
   3 |
--------------------
ERROR: failed to build: failed to solve: dockerfile parse error on line 2: SHELL requires the arguments to be in JSON form
[exit 1]
```

## `cat SignalBad; docker build -f SignalBad .`

```text
FROM alpine
STOPSIGNAL NOPE
[+] Building 1.2s (3/3) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from SignalBad                                                                                                        0.1s
 => => transferring dockerfile: 64B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.1s
 => [internal] load .dockerignore                                                                                                                          0.0s
 => => transferring context: 2B                                                                                                                            0.0s
SignalBad:2
--------------------
   1 |     FROM alpine
   2 | >>> STOPSIGNAL NOPE
   3 |
--------------------
ERROR: failed to build: failed to solve: invalid signal: NOPE
[exit 1]
```

## `cat HealthBad; docker build -f HealthBad .`

```text
FROM alpine
HEALTHCHECK PING localhost
[+] Building 0.3s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from HealthBad                                                                                                        0.1s
 => => transferring dockerfile: 75B                                                                                                                        0.0s
HealthBad:2
--------------------
   1 |     FROM alpine
   2 | >>> HEALTHCHECK PING localhost
   3 |
--------------------
ERROR: failed to build: failed to solve: dockerfile parse error on line 2: Unknown type "PING" in HEALTHCHECK (try CMD)
[exit 1]
```

## `cat HealthFlag; docker build -f HealthFlag .`

```text
FROM alpine
HEALTHCHECK --interval=abc CMD true
[+] Building 0.9s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from HealthFlag                                                                                                       0.1s
 => => transferring dockerfile: 85B                                                                                                                        0.0s
HealthFlag:2
--------------------
   1 |     FROM alpine
   2 | >>> HEALTHCHECK --interval=abc CMD true
   3 |
--------------------
ERROR: failed to build: failed to solve: dockerfile parse error on line 2: time: invalid duration "abc"
[exit 1]
```

## `cat HealthOnly; docker build -f HealthOnly .`

```text
FROM alpine
HEALTHCHECK --interval=5s
[+] Building 1.9s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from HealthOnly                                                                                                       0.3s
 => => transferring dockerfile: 75B                                                                                                                        0.0s
HealthOnly:2
--------------------
   1 |     FROM alpine
   2 | >>> HEALTHCHECK --interval=5s
   3 |
--------------------
ERROR: failed to build: failed to solve: dockerfile parse error on line 2: HEALTHCHECK requires at least one argument
[exit 1]
```

## `cat ArgEmpty; docker build -f ArgEmpty .`

```text
FROM alpine
ARG
[+] Building 1.5s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from ArgEmpty                                                                                                         0.3s
 => => transferring dockerfile: 51B                                                                                                                        0.0s
ArgEmpty:2
--------------------
   1 |     FROM alpine
   2 | >>> ARG
   3 |
--------------------
ERROR: failed to build: failed to solve: dockerfile parse error on line 2: ARG requires at least one argument
[exit 1]
```

## `cat CmdJson; docker build -f CmdJson .`

```text
FROM alpine
CMD ["ls", "-l"
[+] Building 1.5s (5/5) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from CmdJson                                                                                                          0.2s
 => => transferring dockerfile: 62B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.1s
 => [internal] load .dockerignore                                                                                                                          0.0s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/1] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              0.1s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.1s
 => exporting to image                                                                                                                                     0.5s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:78932e4052467d655668f0eecb03509bf590649ce79054d0649cb265c7ab4e4a                                                          0.1s
 => => exporting config sha256:c70b5f5f8909092fc39038702f577f6b74dd61910cf7546d214595d300cb9395                                                            0.1s
 => => exporting attestation manifest sha256:c59045dd7f25c8182a5aee398bfbf9d2c5ea4caf600f327ed340c6d492acac8c                                              0.1s
 => => exporting manifest list sha256:f25fda3e7105fe5fa80e16fb0a719c9cd35ba3631f5a52e2ad352cf6262ef6b6                                                     0.1s
 => => naming to moby-dangling@sha256:f25fda3e7105fe5fa80e16fb0a719c9cd35ba3631f5a52e2ad352cf6262ef6b6                                                     0.0s
 => => unpacking to moby-dangling@sha256:f25fda3e7105fe5fa80e16fb0a719c9cd35ba3631f5a52e2ad352cf6262ef6b6                                                  0.0s

 1 warning found (use docker --debug to expand):
 - JSONArgsRecommended: JSON arguments recommended for CMD to prevent unintended behavior related to OS signals (line 2)
[exit 0]
```

## `cat CmdSingle; docker build -f CmdSingle .`

```text
FROM alpine
CMD ['ls', '-l']
[+] Building 3.4s (5/5) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from CmdSingle                                                                                                        0.1s
 => => transferring dockerfile: 65B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.1s
 => [internal] load .dockerignore                                                                                                                          0.1s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/1] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              0.1s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.1s
 => exporting to image                                                                                                                                     1.1s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:e96b7b91b3962b2562398966447177a6be5a05c76e094b82e97d8feb28917a9a                                                          0.2s
 => => exporting config sha256:87df3b7a46215c94fbabe684e98c93d68f4862fbadf5e4f77239f1f5df7e7b06                                                            0.1s
 => => exporting attestation manifest sha256:4955d01c07000581f81803432c81423ec02b1910830e27e1a6af6c418395d17d                                              0.1s
 => => exporting manifest list sha256:2b5142d7b2333381ae34ae26f1bd5e1a30062def6598aed2e773c13528092875                                                     0.2s
 => => naming to moby-dangling@sha256:2b5142d7b2333381ae34ae26f1bd5e1a30062def6598aed2e773c13528092875                                                     0.1s
 => => unpacking to moby-dangling@sha256:2b5142d7b2333381ae34ae26f1bd5e1a30062def6598aed2e773c13528092875                                                  0.2s

 1 warning found (use docker --debug to expand):
 - JSONArgsRecommended: JSON arguments recommended for CMD to prevent unintended behavior related to OS signals (line 2)
[exit 0]
```

## `cat VolEmpty; docker build -f VolEmpty .`

```text
FROM alpine
VOLUME
[+] Building 2.7s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from VolEmpty                                                                                                         0.5s
 => => transferring dockerfile: 54B                                                                                                                        0.0s
VolEmpty:2
--------------------
   1 |     FROM alpine
   2 | >>> VOLUME
   3 |
--------------------
ERROR: failed to build: failed to solve: dockerfile parse error on line 2: VOLUME requires at least one argument
[exit 1]
```

## `cat ExposeEmpty; docker build -f ExposeEmpty .`

```text
FROM alpine
EXPOSE
[+] Building 2.1s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from ExposeEmpty                                                                                                      0.3s
 => => transferring dockerfile: 57B                                                                                                                        0.0s
ExposeEmpty:2
--------------------
   1 |     FROM alpine
   2 | >>> EXPOSE
   3 |
--------------------
ERROR: failed to build: failed to solve: dockerfile parse error on line 2: EXPOSE requires at least one argument
[exit 1]
```

## `cat CmdEmpty; docker build -f CmdEmpty .`

```text
FROM alpine
CMD
[+] Building 5.1s (5/5) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from CmdEmpty                                                                                                         0.3s
 => => transferring dockerfile: 51B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.4s
 => [internal] load .dockerignore                                                                                                                          0.2s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/1] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              0.4s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.3s
 => exporting to image                                                                                                                                     2.1s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:47dcb49b11bfbe37a8bd16159632e0be5244b7ccf4e188e398009ecb78be3b31                                                          0.3s
 => => exporting config sha256:bdcb2d727ba7e34b90be901b47f914a25c7832ca21e2cb2ae2d8beec587fed6b                                                            0.4s
 => => exporting attestation manifest sha256:ab9bd3776327bd7333023b97b44be3f287664e5e50b676da71dd76e87c554c34                                              0.5s
 => => exporting manifest list sha256:47d8f5b1886aee46f825619b41074fe33b72ca69a3aabb5fc1c3e08a9bf1f7be                                                     0.3s
 => => naming to moby-dangling@sha256:47d8f5b1886aee46f825619b41074fe33b72ca69a3aabb5fc1c3e08a9bf1f7be                                                     0.0s
 => => unpacking to moby-dangling@sha256:47d8f5b1886aee46f825619b41074fe33b72ca69a3aabb5fc1c3e08a9bf1f7be                                                  0.1s

 1 warning found (use docker --debug to expand):
 - JSONArgsRecommended: JSON arguments recommended for CMD to prevent unintended behavior related to OS signals (line 2)
[exit 0]
```

## `cat EntryEmpty; docker build -f EntryEmpty .`

```text
FROM alpine
ENTRYPOINT
[+] Building 8.8s (5/5) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from EntryEmpty                                                                                                       0.3s
 => => transferring dockerfile: 60B                                                                                                                        0.1s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           1.1s
 => [internal] load .dockerignore                                                                                                                          0.5s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/1] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              0.3s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.2s
 => exporting to image                                                                                                                                     3.5s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:6496a141feba3298930564f5873e97c76cbbf5bcd951b4c06099881fe4f21b11                                                          0.3s
 => => exporting config sha256:d29f46770bbde5a2e4d0a3306551847e96041addd12ffe4aae77803f7eac7662                                                            0.5s
 => => exporting attestation manifest sha256:30c94cad47f7e4ad1419a20f58d046b5f90e94f55d42c6b008476a49c7cbbda4                                              1.2s
 => => exporting manifest list sha256:32cefc68c491a33ac6b7681ec18acb5fff18604937bccb5a4484b708a76f6212                                                     0.4s
 => => naming to moby-dangling@sha256:32cefc68c491a33ac6b7681ec18acb5fff18604937bccb5a4484b708a76f6212                                                     0.0s
 => => unpacking to moby-dangling@sha256:32cefc68c491a33ac6b7681ec18acb5fff18604937bccb5a4484b708a76f6212                                                  0.1s

 1 warning found (use docker --debug to expand):
 - JSONArgsRecommended: JSON arguments recommended for ENTRYPOINT to prevent unintended behavior related to OS signals (line 2)
[exit 0]
```

## `cat AddOne; docker build -f AddOne .`

```text
FROM alpine
ADD a.txt
[+] Building 0.6s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from AddOne                                                                                                           0.1s
 => => transferring dockerfile: 55B                                                                                                                        0.0s
AddOne:2
--------------------
   1 |     FROM alpine
   2 | >>> ADD a.txt
   3 |
--------------------
ERROR: failed to build: failed to solve: dockerfile parse error on line 2: ADD requires at least two arguments, but only one was provided. Destination could not be determined
[exit 1]
```

## `cat NoImage; docker build -f NoImage .`

```text
FROM alpne
[+] Building 6.9s (2/2) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from NoImage                                                                                                          0.4s
 => => transferring dockerfile: 45B                                                                                                                        0.0s
 => ERROR [internal] load metadata for docker.io/library/alpne:latest                                                                                      4.9s
------
 > [internal] load metadata for docker.io/library/alpne:latest:
------
NoImage:1
--------------------
   1 | >>> FROM alpne
   2 |
--------------------
ERROR: failed to build: failed to solve: alpne: failed to resolve source metadata for docker.io/library/alpne:latest: pull access denied, repository does not exist or may require authorization: server message: insufficient_scope: authorization failed (did you mean alpine?)
[exit 1]
```

## `cat NoTag; docker build -f NoTag .`

```text
FROM alpine:3.42
[+] Building 4.9s (2/2) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from NoTag                                                                                                            0.4s
 => => transferring dockerfile: 49B                                                                                                                        0.0s
 => ERROR [internal] load metadata for docker.io/library/alpine:3.42                                                                                       2.4s
------
 > [internal] load metadata for docker.io/library/alpine:3.42:
------
NoTag:1
--------------------
   1 | >>> FROM alpine:3.42
   2 |
--------------------
ERROR: failed to build: failed to solve: alpine:3.42: failed to resolve source metadata for docker.io/library/alpine:3.42: docker.io/library/alpine:3.42: not found
[exit 1]
```

## `cat BadImage; docker build -f BadImage .`

```text
FROM Alpine
[+] Building 2.4s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from BadImage                                                                                                         0.3s
 => => transferring dockerfile: 47B                                                                                                                        0.0s

 1 warning found (use docker --debug to expand):
 - InvalidDefaultArgInFrom: Default value for ARG Alpine results in empty or invalid base image name (line 1)
BadImage:1
--------------------
   1 | >>> FROM Alpine
   2 |
--------------------
ERROR: failed to build: failed to solve: failed to parse stage name "Alpine": invalid reference format: repository name (library/Alpine) must be lowercase
[exit 1]
```

## `cat EmptyVar; docker build -f EmptyVar .`

```text
FROM ${BASE}
[+] Building 2.5s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from EmptyVar                                                                                                         0.4s
 => => transferring dockerfile: 48B                                                                                                                        0.0s

 2 warnings found (use docker --debug to expand):
 - InvalidDefaultArgInFrom: Default value for ARG ${BASE} results in empty or invalid base image name (line 1)
 - UndefinedArgInFrom: FROM argument 'BASE' is not declared (line 1)
EmptyVar:1
--------------------
   1 | >>> FROM ${BASE}
   2 |
--------------------
ERROR: failed to build: failed to solve: base name (${BASE}) should not be blank
[exit 1]
```

## `cat ArgBefore; docker build -f ArgBefore .`

```text
ARG A=1
RUN echo hi
[+] Building 1.9s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from ArgBefore                                                                                                        0.4s
 => => transferring dockerfile: 56B                                                                                                                        0.0s
ArgBefore:2
--------------------
   1 |     ARG A=1
   2 | >>> RUN echo hi
   3 |
--------------------
ERROR: failed to build: failed to solve: no build stage in current context
[exit 1]
```

## `cat WdEmptyVar; docker build -f WdEmptyVar .`

```text
FROM alpine
WORKDIR $NOPE
[+] Building 7.6s (5/5) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from WdEmptyVar                                                                                                       0.2s
 => => transferring dockerfile: 63B                                                                                                                        0.1s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.3s
 => [internal] load .dockerignore                                                                                                                          0.2s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              0.4s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.3s
 => exporting to image                                                                                                                                     2.5s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:316d7c645c24d396ce1b5bdc9d2989e845453789dc92272146d0a097a2f0f32f                                                          0.2s
 => => exporting config sha256:7d6520e6615f90a5db8abbd5a917b71626d1b1c599a2d6ab6ba3b9d498a15f0a                                                            0.4s
 => => exporting attestation manifest sha256:02565494c52167c8970ff0f2347b2119821d888fbf0cb86e39648908eac8b2b0                                              0.4s
 => => exporting manifest list sha256:a8e6779210315af2b24fc86f61476b022d7f233a1bb89a4d545e178dcde35308                                                     0.7s
 => => naming to moby-dangling@sha256:a8e6779210315af2b24fc86f61476b022d7f233a1bb89a4d545e178dcde35308                                                     0.1s
 => => unpacking to moby-dangling@sha256:a8e6779210315af2b24fc86f61476b022d7f233a1bb89a4d545e178dcde35308                                                  0.1s

 2 warnings found (use docker --debug to expand):
 - UndefinedVar: Usage of undefined variable '$NOPE' (line 2)
 - WorkdirRelativePath: Relative workdir "" can have unexpected results if the base image changes (line 2)
[exit 0]
```

## `cat TwoErr; docker build -f TwoErr .`

```text
FROM alpine
RUN foo \
  bar
EXPOSE 99999
[+] Building 3.1s (3/3) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from TwoErr                                                                                                           0.5s
 => => transferring dockerfile: 74B                                                                                                                        0.1s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.7s
 => [internal] load .dockerignore                                                                                                                          0.1s
 => => transferring context: 2B                                                                                                                            0.0s
TwoErr:4
--------------------
   2 |     RUN foo \
   3 |       bar
   4 | >>> EXPOSE 99999
   5 |
--------------------
ERROR: failed to build: failed to solve: invalid containerPort: 99999
[exit 1]
```

## `cat FromScratch; docker build -f FromScratch .`

```text
FROM scratch
COPY a.txt /
[+] Building 9.8s (5/5) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from FromScratch                                                                                                      0.5s
 => => transferring dockerfile: 64B                                                                                                                        0.0s
 => [internal] load .dockerignore                                                                                                                          0.5s
 => => transferring context: 2B                                                                                                                            0.0s
 => [internal] load build context                                                                                                                          0.4s
 => => transferring context: 35B                                                                                                                           0.0s
 => CACHED [1/1] COPY a.txt /                                                                                                                              0.0s
 => exporting to image                                                                                                                                     2.7s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:99f43f80e0e61e485f6d0d8fd3c3e171399b79e6d1c403622a47e8d8cc58b61d                                                          0.1s
 => => exporting config sha256:aa4c69804a08bd8b04b51f0b6387973e7cb2b2ebe2641b0ff40adf02551b4cd2                                                            0.1s
 => => exporting attestation manifest sha256:2e0f7b12e424038b24ee89302732b4589e52436e1f4c671e6db2b59ff52345a7                                              0.7s
 => => exporting manifest list sha256:2f912a8f776431e6eb58c2bf0c92699b8e869904786e3365d6a52916e1175060                                                     0.6s
 => => naming to moby-dangling@sha256:2f912a8f776431e6eb58c2bf0c92699b8e869904786e3365d6a52916e1175060                                                     0.1s
 => => unpacking to moby-dangling@sha256:2f912a8f776431e6eb58c2bf0c92699b8e869904786e3365d6a52916e1175060                                                  0.1s
[exit 0]
```

## `cat OnBuild; docker build -f OnBuild .`

```text
FROM alpine
ONBUILD RUN echo
[+] Building 12.9s (5/5) FINISHED                                                                                                                docker:default
 => [internal] load build definition from OnBuild                                                                                                          0.8s
 => => transferring dockerfile: 63B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           1.5s
 => [internal] load .dockerignore                                                                                                                          0.4s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/1] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              0.7s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.7s
 => exporting to image                                                                                                                                     3.6s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:eb023f6d841854b6a21d9e07e6d497da466058ecd715402d425bf8066112d84c                                                          1.5s
 => => exporting config sha256:e01030727a342188e1c4049f471a9ed3aeb7c3e23cbf9716f7b3bc2063828e11                                                            0.4s
 => => exporting attestation manifest sha256:a17e837d48fc3b220059f6b7bf5dc50c336a7ef43ff701b06b5628f4788f910a                                              0.5s
 => => exporting manifest list sha256:24800551621991b34c508d98d4df6f50f8b096d921beaa163772092dff822176                                                     0.4s
 => => naming to moby-dangling@sha256:24800551621991b34c508d98d4df6f50f8b096d921beaa163772092dff822176                                                     0.0s
 => => unpacking to moby-dangling@sha256:24800551621991b34c508d98d4df6f50f8b096d921beaa163772092dff822176                                                  0.2s
[exit 0]
```

## `cat Maintainer; docker build -f Maintainer .`

```text
FROM alpine
MAINTAINER me
[+] Building 7.9s (5/5) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Maintainer                                                                                                       0.2s
 => => transferring dockerfile: 63B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.2s
 => [internal] load .dockerignore                                                                                                                          0.2s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/1] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              1.8s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     1.6s
 => exporting to image                                                                                                                                     3.4s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:42189aab0cce028121deb92db6a91b8c1cfbbf14272a994442159504864f2195                                                          0.6s
 => => exporting config sha256:95cb1d60ab53cedef1ac1de999e3ba01d89fdc9a4b5c81f78dfeb42a7ce86b07                                                            0.7s
 => => exporting attestation manifest sha256:c7dc7cb24f33fb67b145cfbc2b459de179fc9d3b3bdc52f3b94111be8f62c175                                              0.4s
 => => exporting manifest list sha256:40482036eedd1ff0d1d108d21907e4f2318754626bade67bcf942f6adf111289                                                     0.5s
 => => naming to moby-dangling@sha256:40482036eedd1ff0d1d108d21907e4f2318754626bade67bcf942f6adf111289                                                     0.0s
 => => unpacking to moby-dangling@sha256:40482036eedd1ff0d1d108d21907e4f2318754626bade67bcf942f6adf111289                                                  0.2s

 1 warning found (use docker --debug to expand):
 - MaintainerDeprecated: Maintainer instruction is deprecated in favor of using label (line 2)
[exit 0]
```

## `cat CmdShell; docker build -t w -f CmdShell .`

```text
FROM alpine
CMD sleep 300
[+] Building 2.4s (5/5) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from CmdShell                                                                                                         0.2s
 => => transferring dockerfile: 61B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.1s
 => [internal] load .dockerignore                                                                                                                          0.3s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/1] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              0.2s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.2s
 => exporting to image                                                                                                                                     0.9s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:bfcd48615d8537db8d5288f3948aa3457a132e496de87fa872ff8d1c61afc674                                                          0.3s
 => => exporting config sha256:b3e3a819954946260eb30507a9d335b48292e9ec8056cecf471102ac68059a36                                                            0.1s
 => => exporting attestation manifest sha256:88d648e6e9b9421e9c4628a7fe927d72ab985011ce10819c4ebc9511d1870755                                              0.1s
 => => exporting manifest list sha256:c6c8a565bfa79c6a079982ab1557c08a852e8cf5ac7da1d9acff6cb3fd365f09                                                     0.1s
 => => naming to docker.io/library/w:latest                                                                                                                0.0s
 => => unpacking to docker.io/library/w:latest                                                                                                             0.0s

 1 warning found (use docker --debug to expand):
 - JSONArgsRecommended: JSON arguments recommended for CMD to prevent unintended behavior related to OS signals (line 2)
[exit 0]
```

## `cat EntryShell; docker build -t w -f EntryShell .`

```text
FROM alpine
ENTRYPOINT echo hi
CMD echo ho
[+] Building 8.5s (5/5) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from EntryShell                                                                                                       0.2s
 => => transferring dockerfile: 80B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           1.4s
 => [internal] load .dockerignore                                                                                                                          0.3s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/1] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              1.4s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.9s
 => exporting to image                                                                                                                                     3.2s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:81d747660f26ff3c25e280ac79678d0744071c0e9b42b9f55273038bc92832e6                                                          0.8s
 => => exporting config sha256:ff17e4d6c8d801bc2aa91007a5ece25d1697e66d9635a7ae1c352dea4a0ed858                                                            0.6s
 => => exporting attestation manifest sha256:e04716198ee9082c7ffec967131df0cb8a55bd777c2ec2c6dcf2bcd9cfaa347a                                              0.5s
 => => exporting manifest list sha256:7fd5fdb993db7861394201169765b1395fda2fd0d6b06a04ee61f0f32523f29d                                                     0.3s
 => => naming to docker.io/library/w:latest                                                                                                                0.0s
 => => unpacking to docker.io/library/w:latest                                                                                                             0.1s

 2 warnings found (use docker --debug to expand):
 - JSONArgsRecommended: JSON arguments recommended for ENTRYPOINT to prevent unintended behavior related to OS signals (line 2)
 - JSONArgsRecommended: JSON arguments recommended for CMD to prevent unintended behavior related to OS signals (line 3)
[exit 0]
```

## `cat AsCasing; docker build -t w -f AsCasing .`

```text
FROM alpine as base
RUN true
[+] Building 9.4s (6/6) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from AsCasing                                                                                                         0.1s
 => => transferring dockerfile: 64B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.5s
 => [internal] load .dockerignore                                                                                                                          0.1s
 => => transferring context: 2B                                                                                                                            0.0s
 => [1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.6s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.5s
 => CACHED [2/2] RUN true                                                                                                                                  0.0s
 => exporting to image                                                                                                                                     4.1s
 => => exporting layers                                                                                                                                    1.9s
 => => exporting manifest sha256:61b08efbde2a05946aa85a563e523d7edacc0b51c3baa9e2bbed52b4b6764817                                                          0.2s
 => => exporting config sha256:c1b2bf0ce1c1cd10c4d8fc2778f3a974b0b64be59978668195d116d1bb735f4f                                                            0.1s
 => => exporting attestation manifest sha256:57d7c5b0b47196dd7d1782ef095478966ac1f7c6732236c8d75f2cf3bd101855                                              0.8s
 => => exporting manifest list sha256:74a07376d5282f9ecc61c5f9e6a9fa380ea93e9fa51e4e28ed39e0b6de848792                                                     0.3s
 => => naming to docker.io/library/w:latest                                                                                                                0.1s
 => => unpacking to docker.io/library/w:latest                                                                                                             0.1s

 1 warning found (use docker --debug to expand):
 - FromAsCasing: 'as' and 'FROM' keywords' casing do not match (line 1)
[exit 0]
```

## `cat Secrets; docker build -t w -f Secrets .`

```text
FROM alpine
ARG API_TOKEN
ENV DB_PASSWORD=secret
[+] Building 4.9s (5/5) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Secrets                                                                                                          0.1s
 => => transferring dockerfile: 83B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.2s
 => [internal] load .dockerignore                                                                                                                          0.1s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/1] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              0.1s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.1s
 => exporting to image                                                                                                                                     2.8s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:931a2620f541e605b397765995f8883a42e23e68e65de191a27c8d891a4969f6                                                          0.4s
 => => exporting config sha256:312f8c55b8c0991ba6e5854d57891ba5269b2b5e66d9a128290d006077e624b4                                                            0.3s
 => => exporting attestation manifest sha256:305cb987c04e4d688885ee2f9bef7b996001ef37171ddd0f5fcfa066e8bf6b05                                              0.6s
 => => exporting manifest list sha256:3fff2b464b3f771ee7b4a4be45c3ed6365d641fbc3a28789e0097dcb2673f7fc                                                     0.5s
 => => naming to docker.io/library/w:latest                                                                                                                0.1s
 => => unpacking to docker.io/library/w:latest                                                                                                             0.1s

 2 warnings found (use docker --debug to expand):
 - SecretsUsedInArgOrEnv: Do not use ARG or ENV instructions for sensitive data (ARG "API_TOKEN") (line 2)
 - SecretsUsedInArgOrEnv: Do not use ARG or ENV instructions for sensitive data (ENV "DB_PASSWORD") (line 3)
[exit 0]
```

## `cat Lower; docker build -t w -f Lower .`

```text
from alpine
RUN true
[+] Building 2.2s (6/6) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Lower                                                                                                            0.1s
 => => transferring dockerfile: 53B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.1s
 => [internal] load .dockerignore                                                                                                                          0.1s
 => => transferring context: 2B                                                                                                                            0.0s
 => [1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.8s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.8s
 => CACHED [2/2] RUN true                                                                                                                                  0.0s
 => exporting to image                                                                                                                                     0.6s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:61b08efbde2a05946aa85a563e523d7edacc0b51c3baa9e2bbed52b4b6764817                                                          0.0s
 => => exporting config sha256:c1b2bf0ce1c1cd10c4d8fc2778f3a974b0b64be59978668195d116d1bb735f4f                                                            0.0s
 => => exporting attestation manifest sha256:7f9903f3633054354898c5ba31d4c088f4050acfb12b84b5944f317f38f191e4                                              0.2s
 => => exporting manifest list sha256:44a9cfdee4f521ac4843ca7ff7513d55cb8c04bfbf2c3ef2319cd1c5a75a3a0a                                                     0.1s
 => => naming to docker.io/library/w:latest                                                                                                                0.1s
 => => unpacking to docker.io/library/w:latest                                                                                                             0.0s

 1 warning found (use docker --debug to expand):
 - ConsistentInstructionCasing: Command 'from' should match the case of the command majority (uppercase) (line 1)
[exit 0]
```

## `cat Legacy; docker build -t w -f Legacy .`

```text
FROM alpine
ENV NAME value
[+] Building 0.9s (5/5) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Legacy                                                                                                           0.1s
 => => transferring dockerfile: 60B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.1s
 => [internal] load .dockerignore                                                                                                                          0.0s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/1] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              0.1s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.1s
 => exporting to image                                                                                                                                     0.4s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:6b937472d9f137e0a9740b08eabf8150aacff8b6f9e5aa26e84e69795686cfdf                                                          0.1s
 => => exporting config sha256:e2b8978e5a8e53c7d800b725a7917fbfd95996c40ea663ae76f3c653abccf2b7                                                            0.0s
 => => exporting attestation manifest sha256:0ab47da0935fb920cc1c32b744ddb148e6406c6dab854a4e440874aaa7b3d655                                              0.1s
 => => exporting manifest list sha256:97686f5d489c87bc39e6bf73a7edd19ee5ed5a85a5488416785f8ef4b95599b0                                                     0.0s
 => => naming to docker.io/library/w:latest                                                                                                                0.0s
 => => unpacking to docker.io/library/w:latest                                                                                                             0.0s

 1 warning found (use docker --debug to expand):
 - LegacyKeyValueFormat: "ENV key=value" should be used instead of legacy "ENV key value" format (line 2)
[exit 0]
```

## `cat TwoCmd; docker build -t w -f TwoCmd .`

```text
FROM alpine
CMD ["ls"]
CMD ["pwd"]
[+] Building 0.9s (5/5) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from TwoCmd                                                                                                           0.1s
 => => transferring dockerfile: 68B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.1s
 => [internal] load .dockerignore                                                                                                                          0.0s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/1] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              0.1s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.1s
 => exporting to image                                                                                                                                     0.3s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:59d6d926fed4645af35ba458f3b95500c4b4952a3a7eb3c982f6366da6fa2974                                                          0.0s
 => => exporting config sha256:6a263f8f8454e54b8919454a8ced0abb85b7cb25eb9b61cda28d053e34129ad6                                                            0.0s
 => => exporting attestation manifest sha256:81dd97813daa5ed0903d51934522b2687f0747bc684088b194a442dfcf65aace                                              0.0s
 => => exporting manifest list sha256:55d520b91bb3aee4b239468fe17decab43dd51bd9a889cf9e22db87f1f114c16                                                     0.0s
 => => naming to docker.io/library/w:latest                                                                                                                0.0s
 => => unpacking to docker.io/library/w:latest                                                                                                             0.0s

 1 warning found (use docker --debug to expand):
 - MultipleInstructionsDisallowed: Multiple CMD instructions should not be used in the same stage because only the last one will be used (line 2)
[exit 0]
```

## `cat Undefined; docker build -t w -f Undefined .`

```text
FROM alpine
RUN true
ENV X=$NOPE
[+] Building 7.1s (6/6) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Undefined                                                                                                        0.4s
 => => transferring dockerfile: 69B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           1.1s
 => [internal] load .dockerignore                                                                                                                          0.3s
 => => transferring context: 2B                                                                                                                            0.0s
 => [1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.7s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.6s
 => CACHED [2/2] RUN true                                                                                                                                  0.0s
 => exporting to image                                                                                                                                     2.7s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:7208efa4ad836ff77cf3179b4252f77d7b207c8f5ad3f12185af5e4fe44dff50                                                          0.5s
 => => exporting config sha256:cce00724dbac1bca236ea260473bf2687a421abbdbc07450f75c18e474986fa7                                                            0.5s
 => => exporting attestation manifest sha256:eec989d25b2fb39d98bf33e31ef46345e4584171e38184577019fcfe41c81843                                              0.4s
 => => exporting manifest list sha256:7bbcda88c77538e712a22781f981814d325a75b5f41925e82aa65be13f30c9c9                                                     0.3s
 => => naming to docker.io/library/w:latest                                                                                                                0.1s
 => => unpacking to docker.io/library/w:latest                                                                                                             0.2s

 1 warning found (use docker --debug to expand):
 - UndefinedVar: Usage of undefined variable '$NOPE' (line 3)
[exit 0]
```

## `cat StageCase; docker build -t w -f StageCase .`

```text
FROM alpine AS Base
RUN true
[+] Building 5.8s (6/6) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from StageCase                                                                                                        0.2s
 => => transferring dockerfile: 65B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.5s
 => [internal] load .dockerignore                                                                                                                          0.2s
 => => transferring context: 2B                                                                                                                            0.0s
 => [1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.4s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.3s
 => CACHED [2/2] RUN true                                                                                                                                  0.0s
 => exporting to image                                                                                                                                     2.4s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:61b08efbde2a05946aa85a563e523d7edacc0b51c3baa9e2bbed52b4b6764817                                                          0.1s
 => => exporting config sha256:c1b2bf0ce1c1cd10c4d8fc2778f3a974b0b64be59978668195d116d1bb735f4f                                                            0.1s
 => => exporting attestation manifest sha256:403b72a9e3f424d0ea3f9a279a2bf0485a88adc4bfe71e2ab8f1c7ab77cea829                                              0.8s
 => => exporting manifest list sha256:56e90dc108ab8a230f5ad0cbb6887e37c8fcf1bebf9d184ee8675c6bb1deac1d                                                     0.5s
 => => naming to docker.io/library/w:latest                                                                                                                0.1s
 => => unpacking to docker.io/library/w:latest                                                                                                             0.1s

 1 warning found (use docker --debug to expand):
 - StageNameCasing: Stage name 'Base' should be lowercase (line 1)
[exit 0]
```

## `cat Relative; docker build -t w -f Relative .`

```text
FROM alpine
WORKDIR app
[+] Building 5.8s (6/6) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Relative                                                                                                         0.2s
 => => transferring dockerfile: 59B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.4s
 => [internal] load .dockerignore                                                                                                                          0.4s
 => => transferring context: 2B                                                                                                                            0.0s
 => [1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.3s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.2s
 => CACHED [2/2] WORKDIR app                                                                                                                               0.0s
 => exporting to image                                                                                                                                     2.6s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:823940ba646eb769dded48a6cbb55c45c2a0b0868812365cb3045304a8b00872                                                          0.3s
 => => exporting config sha256:d20d90c769368ad3552ba487c170466c414e6547d27ed0c2c7a9f5ea69ca1739                                                            0.4s
 => => exporting attestation manifest sha256:1632bfdc9a6e5d7f1be0d5cdc2eaafd7ce8c42c735bc8119ca48e93e51a5865f                                              0.5s
 => => exporting manifest list sha256:4fcc81603360353730db5ab29f8240d293df409f3dda26d0f4b7682d4728f1f7                                                     0.6s
 => => naming to docker.io/library/w:latest                                                                                                                0.0s
 => => unpacking to docker.io/library/w:latest                                                                                                             0.1s

 1 warning found (use docker --debug to expand):
 - WorkdirRelativePath: Relative workdir "app" can have unexpected results if the base image changes (line 2)
[exit 0]
```

## `cat SameStage; docker build -t w -f SameStage .`

```text
FROM alpine AS one
FROM alpine AS one
[+] Building 13.3s (5/5) FINISHED                                                                                                                docker:default
 => [internal] load build definition from SameStage                                                                                                        2.3s
 => => transferring dockerfile: 74B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           3.7s
 => [internal] load .dockerignore                                                                                                                          0.3s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [one 1/1] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                          0.4s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.4s
 => exporting to image                                                                                                                                     3.3s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:783dcda05322e90773b63767c1253b24cce70350ce89744eb61ada1a5ac7c142                                                          0.8s
 => => exporting config sha256:846446f1570e732233d3026bfa80b922f2b2dee4a2bc9f0bf57825171ef9bd49                                                            0.1s
 => => exporting attestation manifest sha256:f5558755cbff782e9146e326bcba0cad3bff8fff7a4aae44e0d08a08590abafc                                              0.6s
 => => exporting manifest list sha256:31c7a2625490f9fc1d7c13626732b205d8ac27de8dc1c63a806101508a8f8584                                                     0.6s
 => => naming to docker.io/library/w:latest                                                                                                                0.0s
 => => unpacking to docker.io/library/w:latest                                                                                                             0.2s

 1 warning found (use docker --debug to expand):
 - DuplicateStageName: Duplicate stage name "one", stage names should be unique (line 2)
[exit 0]
```

## `cat EmptyCont; docker build -t w -f EmptyCont .`

```text
FROM alpine
RUN echo a && \

  echo b
[+] Building 10.4s (6/6) FINISHED                                                                                                                docker:default
 => [internal] load build definition from EmptyCont                                                                                                        0.3s
 => => transferring dockerfile: 74B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.4s
 => [internal] load .dockerignore                                                                                                                          0.2s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              0.3s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.3s
 => [2/2] RUN echo a &&   echo b                                                                                                                           2.1s
 => exporting to image                                                                                                                                     3.8s
 => => exporting layers                                                                                                                                    1.0s
 => => exporting manifest sha256:01a185a9aeb8e32eea66d91d834431577b966d81b380f0c8c0d3718bfcdd0a84                                                          0.2s
 => => exporting config sha256:debef9a56a4c25922aaffceb791c8e4f9f364fd957460d8f704158dda3eba5bf                                                            0.6s
 => => exporting attestation manifest sha256:75cc425e2eff52298484388f8ba61a18a8fc655022f4bda36dbd423117f131e6                                              0.5s
 => => exporting manifest list sha256:79377867fa2a689c567deb9bf3eb47c550e58a62137aa0c7744c02c499c78ede                                                     0.6s
 => => naming to docker.io/library/w:latest                                                                                                                0.0s
 => => unpacking to docker.io/library/w:latest                                                                                                             0.1s

 1 warning found (use docker --debug to expand):
 - NoEmptyContinuation: Empty continuation line (line 4)
[exit 0]
```

## `cat ArgFrom; docker build -t w -f ArgFrom .`

```text
FROM alpine:${TAG}
[+] Building 2.4s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from ArgFrom                                                                                                          0.3s
 => => transferring dockerfile: 53B                                                                                                                        0.0s

 2 warnings found (use docker --debug to expand):
 - InvalidDefaultArgInFrom: Default value for ARG alpine:${TAG} results in empty or invalid base image name (line 1)
 - UndefinedArgInFrom: FROM argument 'TAG' is not declared (line 1)
ArgFrom:1
--------------------
   1 | >>> FROM alpine:${TAG}
   2 |
--------------------
ERROR: failed to build: failed to solve: failed to parse stage name "alpine:": invalid reference format
[exit 1]
```

## `cat Mixed; docker build -t w -f Mixed .`

```text
FROM alpine as base
ENV API_KEY=1
CMD sleep 300
[+] Building 12.7s (5/5) FINISHED                                                                                                                docker:default
 => [internal] load build definition from Mixed                                                                                                            0.4s
 => => transferring dockerfile: 80B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.6s
 => [internal] load .dockerignore                                                                                                                          0.4s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/1] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              1.0s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.8s
 => exporting to image                                                                                                                                     5.9s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:81a93e54f330cd7fc5dca73bb7a1a746da581d170ef93cce72db64bd70bcd999                                                          1.0s
 => => exporting config sha256:ef0ee0de4ad1cfeb6b910547942efefd5a1712fecfe11d47764e83b4cce2104e                                                            1.4s
 => => exporting attestation manifest sha256:e93fd458202f4c3d35c6140ab2ca11867063a43a3f692e19c269891af9f5c6e8                                              1.0s
 => => exporting manifest list sha256:901650a301c84244d8ce6d3e05edfc76e91113b7d30aada9826a4fd642bcddc8                                                     0.7s
 => => naming to docker.io/library/w:latest                                                                                                                0.1s
 => => unpacking to docker.io/library/w:latest                                                                                                             0.2s

 3 warnings found (use docker --debug to expand):
 - FromAsCasing: 'as' and 'FROM' keywords' casing do not match (line 1)
 - SecretsUsedInArgOrEnv: Do not use ARG or ENV instructions for sensitive data (ENV "API_KEY") (line 2)
 - JSONArgsRecommended: JSON arguments recommended for CMD to prevent unintended behavior related to OS signals (line 3)
[exit 0]
```

## `docker build --progress=plain -t w -f Mixed .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Mixed
#1 transferring dockerfile:
#1 transferring dockerfile: 80B 0.0s done
#1 DONE 0.4s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.9s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.6s

#4 [1/1] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.7s done
#4 CACHED

#5 exporting to image
#5 exporting layers done
#5 exporting manifest sha256:81a93e54f330cd7fc5dca73bb7a1a746da581d170ef93cce72db64bd70bcd999 0.1s done
#5 exporting config sha256:ef0ee0de4ad1cfeb6b910547942efefd5a1712fecfe11d47764e83b4cce2104e
#5 exporting config sha256:ef0ee0de4ad1cfeb6b910547942efefd5a1712fecfe11d47764e83b4cce2104e 0.1s done
#5 exporting attestation manifest sha256:157b303a6965923ac21afac9ed7cde594d5df1000a38cd46d13cbfc21d39a09c
#5 exporting attestation manifest sha256:157b303a6965923ac21afac9ed7cde594d5df1000a38cd46d13cbfc21d39a09c 2.1s done
#5 exporting manifest list sha256:017c7a8c8bec057c5c7dbabbe2ed328f763858ead61e61263b5efa080518f694
#5 exporting manifest list sha256:017c7a8c8bec057c5c7dbabbe2ed328f763858ead61e61263b5efa080518f694 0.6s done
#5 naming to docker.io/library/w:latest
#5 naming to docker.io/library/w:latest 0.2s done
#5 unpacking to docker.io/library/w:latest
#5 unpacking to docker.io/library/w:latest 0.2s done
#5 DONE 4.2s

 3 warnings found (use docker --debug to expand):
 - FromAsCasing: 'as' and 'FROM' keywords' casing do not match (line 1)
 - SecretsUsedInArgOrEnv: Do not use ARG or ENV instructions for sensitive data (ENV "API_KEY") (line 2)
 - JSONArgsRecommended: JSON arguments recommended for CMD to prevent unintended behavior related to OS signals (line 3)
[exit 0]
```

## `docker build --progress=plain -f Typo1 .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Typo1
#1 transferring dockerfile: 57B 0.0s done
#1 DONE 0.7s
Typo1:2
--------------------
   1 |     FROM alpine
   2 | >>> RUNN echo hi
   3 |
--------------------
ERROR: failed to build: failed to solve: dockerfile parse error on line 2: unknown instruction: RUNN (did you mean RUN?)
[exit 1]
```

## `docker build --progress=plain -f CopyGlob .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from CopyGlob
#1 transferring dockerfile: 61B 0.0s done
#1 DONE 0.3s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 1.1s

#3 [internal] load .dockerignore
#3 transferring context:
#3 transferring context: 2B 0.6s done
#3 DONE 1.3s

#4 [internal] load build context
#4 transferring context: 2B 0.0s done
#4 DONE 0.4s

#5 [1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#5 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#5 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.5s done
#5 DONE 0.6s

#6 [2/2] COPY *.zip ./
#6 CACHED

#7 exporting to image
#7 exporting layers
#7 exporting layers done
#7 exporting manifest sha256:dd62c2fe5a2cd3f40521a73b0ab99e1ee8916f69cc57923b48fdcfcf6c5149c0 0.1s done
#7 exporting config sha256:09ec4a971e5623e77ac88eb042e85072eda5f40d3d173a1659c0c798f0c739ae 0.0s done
#7 exporting attestation manifest sha256:988343ad704a0edd33e9ecc66599a2a9811c8b4552b6b6e4b884bd83a1a36899
#7 exporting attestation manifest sha256:988343ad704a0edd33e9ecc66599a2a9811c8b4552b6b6e4b884bd83a1a36899 0.7s done
#7 exporting manifest list sha256:94dfd21dc289ef0a4717e5239cde303677a686df1e44469d6f8cd7c5a204ba27
#7 exporting manifest list sha256:94dfd21dc289ef0a4717e5239cde303677a686df1e44469d6f8cd7c5a204ba27 0.6s done
#7 naming to moby-dangling@sha256:94dfd21dc289ef0a4717e5239cde303677a686df1e44469d6f8cd7c5a204ba27
#7 naming to moby-dangling@sha256:94dfd21dc289ef0a4717e5239cde303677a686df1e44469d6f8cd7c5a204ba27 0.1s done
#7 unpacking to moby-dangling@sha256:94dfd21dc289ef0a4717e5239cde303677a686df1e44469d6f8cd7c5a204ba27 0.1s done
#7 DONE 2.6s
[exit 0]
```

## `docker build --check -f Typo1 .`

```text

[+] Building 0.5s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Typo1                                                                                                            0.3s
 => => transferring dockerfile: 57B                                                                                                                        0.0s
ERROR: dockerfile parse error on line 2: unknown instruction: RUNN (did you mean RUN?)
Typo1:2
--------------------
   1 |     FROM alpine
   2 | >>> RUNN echo hi
   3 |
--------------------
[exit 1]
```

## `docker build --check -f Mixed .`

```text

[+] Building 1.9s (3/3) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Mixed                                                                                                            0.5s
 => => transferring dockerfile: 80B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.7s
 => [internal] load .dockerignore                                                                                                                          0.3s
 => => transferring context: 2B                                                                                                                            0.0s
Check complete, 3 warnings have been found!

WARNING: FromAsCasing - https://docs.docker.com/go/dockerfile/rule/from-as-casing/
'as' and 'FROM' keywords' casing do not match
Mixed:1
--------------------
   1 | >>> FROM alpine as base
   2 |     ENV API_KEY=1
   3 |     CMD sleep 300
--------------------

WARNING: SecretsUsedInArgOrEnv - https://docs.docker.com/go/dockerfile/rule/secrets-used-in-arg-or-env/
Do not use ARG or ENV instructions for sensitive data (ENV "API_KEY")
Mixed:2
--------------------
   1 |     FROM alpine as base
   2 | >>> ENV API_KEY=1
   3 |     CMD sleep 300
   4 |
--------------------

WARNING: JSONArgsRecommended - https://docs.docker.com/go/dockerfile/rule/json-args-recommended/
JSON arguments recommended for CMD to prevent unintended behavior related to OS signals
Mixed:3
--------------------
   1 |     FROM alpine as base
   2 |     ENV API_KEY=1
   3 | >>> CMD sleep 300
   4 |
--------------------
[exit 1]
```

## `docker build --progress=plain -t ign .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Dockerfile
#1 transferring dockerfile:
#1 transferring dockerfile: 97B 0.0s done
#1 DONE 1.2s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.8s

#3 [internal] load .dockerignore
#3 transferring context:
#3 transferring context: 2B 0.0s done
#3 DONE 1.2s

#4 [internal] load build context
#4 DONE 0.0s

#5 [1/4] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#5 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#5 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.7s done
#5 DONE 0.7s

#6 [2/4] WORKDIR /app
#6 CACHED

#4 [internal] load build context
#4 transferring context: 300.65kB 0.5s done
#4 DONE 1.8s

#7 [3/4] COPY . .
#7 DONE 2.1s

#8 [4/4] RUN find . -type f | sort
#8 4.241 ./.dockerignore.off
#8 4.241 ./.env
#8 4.241 ./Dockerfile
#8 4.241 ./README.md
#8 4.241 ./debug.log
#8 4.241 ./index.js
#8 4.241 ./keep.log
#8 4.241 ./logs/deep.log
#8 4.241 ./node_modules/a/big.js
#8 DONE 4.8s

#9 exporting to image
#9 exporting layers
#9 exporting layers 5.8s done
#9 exporting manifest sha256:ff3bc4ec042c8db11eb6af5c7c98c452718889c375d08fccde60c3a3da2dcfab
#9 exporting manifest sha256:ff3bc4ec042c8db11eb6af5c7c98c452718889c375d08fccde60c3a3da2dcfab 1.1s done
#9 exporting config sha256:a0826d8a8a42c6f05917864dacc90bed79572330c6354c9fffab729515907520
#9 exporting config sha256:a0826d8a8a42c6f05917864dacc90bed79572330c6354c9fffab729515907520 0.7s done
#9 exporting attestation manifest sha256:9c4de33b84b4cc0c587ca6cd2b4ecde4729d7b84d305f529b47028a5906756f2
#9 exporting attestation manifest sha256:9c4de33b84b4cc0c587ca6cd2b4ecde4729d7b84d305f529b47028a5906756f2 0.5s done
#9 exporting manifest list sha256:81bb2a2e99f954cef3bf1e4c49aae637ce0fcc538fb2e609b41e10f2ce31b06b
#9 exporting manifest list sha256:81bb2a2e99f954cef3bf1e4c49aae637ce0fcc538fb2e609b41e10f2ce31b06b 0.7s done
#9 naming to docker.io/library/ign:latest
#9 naming to docker.io/library/ign:latest 0.1s done
#9 unpacking to docker.io/library/ign:latest
#9 unpacking to docker.io/library/ign:latest 2.2s done
#9 DONE 12.2s
[exit 0]
```

## `docker build --progress=plain -t ign .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Dockerfile
#1 transferring dockerfile:
#1 transferring dockerfile: 97B 0.0s done
#1 DONE 0.7s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.5s

#3 [internal] load .dockerignore
#3 transferring context:
#3 transferring context: 92B 0.0s done
#3 DONE 0.4s

#4 [internal] load build context
#4 DONE 0.0s

#5 [1/4] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#5 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#5 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.9s done
#5 DONE 1.0s

#4 [internal] load build context
#4 transferring context: 235B 0.0s done
#4 DONE 0.4s

#6 [2/4] WORKDIR /app
#6 CACHED

#7 [3/4] COPY . .
#7 DONE 1.2s

#8 [4/4] RUN find . -type f | sort
#8 3.215 ./.dockerignore
#8 3.215 ./.dockerignore.off
#8 3.215 ./Dockerfile
#8 3.215 ./index.js
#8 3.215 ./keep.log
#8 DONE 3.8s

#9 exporting to image
#9 exporting layers
#9 exporting layers 7.8s done
#9 exporting manifest sha256:fb79475ab1f19c8f87ad0932240a008f65ff290b8b21a627f4f6723f08a5a060
#9 exporting manifest sha256:fb79475ab1f19c8f87ad0932240a008f65ff290b8b21a627f4f6723f08a5a060 1.0s done
#9 exporting config sha256:85db9127235fa3177ca4d2a9e079f764d71e5d56530321b4744ea5e5883567a0
#9 exporting config sha256:85db9127235fa3177ca4d2a9e079f764d71e5d56530321b4744ea5e5883567a0 0.9s done
#9 exporting attestation manifest sha256:d1946c04bee87fe91d3cb701946d290a915d405d6c72e5a1bb53a40a37a0af87
#9 exporting attestation manifest sha256:d1946c04bee87fe91d3cb701946d290a915d405d6c72e5a1bb53a40a37a0af87 0.8s done
#9 exporting manifest list sha256:c99a05bd16d73a3e56f92befaa7afddc349fee0183fd779c2d7a8ff7581ae2a9
#9 exporting manifest list sha256:c99a05bd16d73a3e56f92befaa7afddc349fee0183fd779c2d7a8ff7581ae2a9 1.4s done
#9 naming to docker.io/library/ign:latest
#9 naming to docker.io/library/ign:latest 0.2s done
#9 unpacking to docker.io/library/ign:latest
#9 unpacking to docker.io/library/ign:latest 1.5s done
#9 DONE 14.6s
[exit 0]
```

## `docker build -t ign .`

```text

[+] Building 12.5s (9/9) FINISHED                                                                                                                docker:default
 => [internal] load build definition from Dockerfile                                                                                                       0.9s
 => => transferring dockerfile: 97B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.8s
 => [internal] load .dockerignore                                                                                                                          0.7s
 => => transferring context: 92B                                                                                                                           0.0s
 => [1/4] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.8s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.6s
 => [internal] load build context                                                                                                                          0.4s
 => => transferring context: 177B                                                                                                                          0.0s
 => CACHED [2/4] WORKDIR /app                                                                                                                              0.0s
 => CACHED [3/4] COPY . .                                                                                                                                  0.0s
 => CACHED [4/4] RUN find . -type f | sort                                                                                                                 0.0s
 => exporting to image                                                                                                                                     2.7s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:fb79475ab1f19c8f87ad0932240a008f65ff290b8b21a627f4f6723f08a5a060                                                          0.1s
 => => exporting config sha256:85db9127235fa3177ca4d2a9e079f764d71e5d56530321b4744ea5e5883567a0                                                            0.1s
 => => exporting attestation manifest sha256:c497d1a390ee599ca0df4bafdd1cce9460d1b823eb1596eca4bfa673d1eb6781                                              0.7s
 => => exporting manifest list sha256:139a2e263458a7c1b16a37d96b087f1c9878c0b74ae49ac7834a4a1e43106fda                                                     0.6s
 => => naming to docker.io/library/ign:latest                                                                                                              0.1s
 => => unpacking to docker.io/library/ign:latest                                                                                                           0.2s
[exit 0]
```

## `touch index.js; docker build -t ign .`

```text

[+] Building 11.3s (9/9) FINISHED                                                                                                                docker:default
 => [internal] load build definition from Dockerfile                                                                                                       0.9s
 => => transferring dockerfile: 97B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.9s
 => [internal] load .dockerignore                                                                                                                          0.4s
 => => transferring context: 92B                                                                                                                           0.0s
 => [internal] load build context                                                                                                                          0.3s
 => => transferring context: 189B                                                                                                                          0.0s
 => [1/4] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.6s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.5s
 => CACHED [2/4] WORKDIR /app                                                                                                                              0.0s
 => CACHED [3/4] COPY . .                                                                                                                                  0.0s
 => CACHED [4/4] RUN find . -type f | sort                                                                                                                 0.0s
 => exporting to image                                                                                                                                     2.6s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:fb79475ab1f19c8f87ad0932240a008f65ff290b8b21a627f4f6723f08a5a060                                                          0.1s
 => => exporting config sha256:85db9127235fa3177ca4d2a9e079f764d71e5d56530321b4744ea5e5883567a0                                                            0.1s
 => => exporting attestation manifest sha256:5ed9b8dfbfa7a5117d669f12b684f99601b536f9d90c2dbacc3f272143574372                                              0.7s
 => => exporting manifest list sha256:6ab65c3dc03195e6619d06ae04a2219299371f8d24cc29f034ee279ceced6c11                                                     0.5s
 => => naming to docker.io/library/ign:latest                                                                                                              0.1s
 => => unpacking to docker.io/library/ign:latest                                                                                                           0.3s
[exit 0]
```

## `echo more >> debug.log; docker build -t ign .`

```text

[+] Building 12.2s (9/9) FINISHED                                                                                                                docker:default
 => [internal] load build definition from Dockerfile                                                                                                       0.5s
 => => transferring dockerfile: 97B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.6s
 => [internal] load .dockerignore                                                                                                                          0.3s
 => => transferring context: 92B                                                                                                                           0.0s
 => [1/4] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.8s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.7s
 => [internal] load build context                                                                                                                          1.8s
 => => transferring context: 177B                                                                                                                          0.0s
 => CACHED [2/4] WORKDIR /app                                                                                                                              0.0s
 => CACHED [3/4] COPY . .                                                                                                                                  0.0s
 => CACHED [4/4] RUN find . -type f | sort                                                                                                                 0.0s
 => exporting to image                                                                                                                                     4.8s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:fb79475ab1f19c8f87ad0932240a008f65ff290b8b21a627f4f6723f08a5a060                                                          0.2s
 => => exporting config sha256:85db9127235fa3177ca4d2a9e079f764d71e5d56530321b4744ea5e5883567a0                                                            0.2s
 => => exporting attestation manifest sha256:8f2c0fbcb2e65fd07694561764901b5d8b1b91df9c12843d757bd84b2f91e8e0                                              1.2s
 => => exporting manifest list sha256:77af0e516e6eb5460f40f67a1b59c0706e3f52a4131f6333237b17ec36e42f54                                                     1.6s
 => => naming to docker.io/library/ign:latest                                                                                                              0.1s
 => => unpacking to docker.io/library/ign:latest                                                                                                           0.2s
[exit 0]
```

## `echo more >> keep.log; docker build -t ign .`

```text

[+] Building 25.0s (9/9) FINISHED                                                                                                                docker:default
 => [internal] load build definition from Dockerfile                                                                                                       1.2s
 => => transferring dockerfile: 97B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.6s
 => [internal] load .dockerignore                                                                                                                          0.4s
 => => transferring context: 92B                                                                                                                           0.0s
 => [1/4] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.8s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.6s
 => [internal] load build context                                                                                                                          0.4s
 => => transferring context: 194B                                                                                                                          0.0s
 => CACHED [2/4] WORKDIR /app                                                                                                                              0.0s
 => [3/4] COPY . .                                                                                                                                         1.2s
 => [4/4] RUN find . -type f | sort                                                                                                                        4.9s
 => exporting to image                                                                                                                                    10.5s
 => => exporting layers                                                                                                                                    3.7s
 => => exporting manifest sha256:6ebfa31d20df08d252d938bfc5e1154bf82ef81e60f4212d09b4e5965d267bbb                                                          1.2s
 => => exporting config sha256:9736dbf4f4ed81264ecb8637ea680aafb1e3d30605c7cb5e46ddbe47491e32f4                                                            1.7s
 => => exporting attestation manifest sha256:428a2755fb13ebe036293e7032d58aebc4ff92a18dd4ba4a32572bcce2ff5d98                                              0.6s
 => => exporting manifest list sha256:a8f3e24b9d110f4c2ba031adb8b868f60df395e62b449dbbf2b1493f65fe9f0b                                                     0.8s
 => => naming to docker.io/library/ign:latest                                                                                                              0.1s
 => => unpacking to docker.io/library/ign:latest                                                                                                           1.4s
[exit 0]
```

## `cat HealthCmdEmpty; docker build -f HealthCmdEmpty .`

```text
FROM alpine
HEALTHCHECK CMD
[+] Building 2.5s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from HealthCmdEmpty                                                                                                   0.6s
 => => transferring dockerfile: 69B                                                                                                                        0.0s
HealthCmdEmpty:2
--------------------
   1 |     FROM alpine
   2 | >>> HEALTHCHECK CMD
   3 |
--------------------
ERROR: failed to build: failed to solve: dockerfile parse error on line 2: Missing command after HEALTHCHECK CMD
[exit 1]
```

## `cat HealthNoneX; docker build -f HealthNoneX .`

```text
FROM alpine
HEALTHCHECK NONE x
[+] Building 0.9s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from HealthNoneX                                                                                                      0.1s
 => => transferring dockerfile: 69B                                                                                                                        0.0s
HealthNoneX:2
--------------------
   1 |     FROM alpine
   2 | >>> HEALTHCHECK NONE x
   3 |
--------------------
ERROR: failed to build: failed to solve: dockerfile parse error on line 2: HEALTHCHECK NONE takes no arguments
[exit 1]
```

## `cat HealthRetries; docker build -f HealthRetries .`

```text
FROM alpine
HEALTHCHECK --retries=0 CMD true
[+] Building 3.6s (5/5) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from HealthRetries                                                                                                    0.1s
 => => transferring dockerfile: 85B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.1s
 => [internal] load .dockerignore                                                                                                                          0.2s
 => => transferring context: 2B                                                                                                                            0.0s
 => [1/1] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.2s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.1s
 => exporting to image                                                                                                                                     2.5s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:f8633c0b3a9dc9a6b010cc977cd9907b3b5c8ba73c92b6a5c85cd62d7db2c232                                                          0.2s
 => => exporting config sha256:da42e3c7399de9eecaf563b79873f31c582f45a9425e675c582117950a003b53                                                            1.3s
 => => exporting attestation manifest sha256:0fa865450b8710faf1f71ba32b86d22e66b5c23aeff556b104207b7abe037819                                              0.2s
 => => exporting manifest list sha256:0a407251ec986cd4c7f9970a709150ca740930e60947f5d1da712b8896e33983                                                     0.5s
 => => naming to moby-dangling@sha256:0a407251ec986cd4c7f9970a709150ca740930e60947f5d1da712b8896e33983                                                     0.1s
 => => unpacking to moby-dangling@sha256:0a407251ec986cd4c7f9970a709150ca740930e60947f5d1da712b8896e33983                                                  0.0s
[exit 0]
```

## `cat HealthRetriesBad; docker build -f HealthRetriesBad .`

```text
FROM alpine
HEALTHCHECK --retries=x CMD true
[+] Building 0.2s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from HealthRetriesBad                                                                                                 0.0s
 => => transferring dockerfile: 88B                                                                                                                        0.0s
HealthRetriesBad:2
--------------------
   1 |     FROM alpine
   2 | >>> HEALTHCHECK --retries=x CMD true
   3 |
--------------------
ERROR: failed to build: failed to solve: dockerfile parse error on line 2: strconv.ParseInt: parsing "x": invalid syntax
[exit 1]
```

## `cat EnvEmpty; docker build -f EnvEmpty .`

```text
FROM alpine
ENV
[+] Building 3.7s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from EnvEmpty                                                                                                         0.2s
 => => transferring dockerfile: 51B                                                                                                                        0.0s
EnvEmpty:2
--------------------
   1 |     FROM alpine
   2 | >>> ENV
   3 |
--------------------
ERROR: failed to build: failed to solve: dockerfile parse error on line 2: ENV requires at least one argument
[exit 1]
```

## `cat LabelEmpty; docker build -f LabelEmpty .`

```text
FROM alpine
LABEL
[+] Building 1.8s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from LabelEmpty                                                                                                       0.2s
 => => transferring dockerfile: 55B                                                                                                                        0.0s
LabelEmpty:2
--------------------
   1 |     FROM alpine
   2 | >>> LABEL
   3 |
--------------------
ERROR: failed to build: failed to solve: dockerfile parse error on line 2: LABEL requires at least one argument
[exit 1]
```

## `cat CopyEmpty; docker build -f CopyEmpty .`

```text
FROM alpine
COPY
[+] Building 1.3s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from CopyEmpty                                                                                                        0.2s
 => => transferring dockerfile: 53B                                                                                                                        0.0s
CopyEmpty:2
--------------------
   1 |     FROM alpine
   2 | >>> COPY
   3 |
--------------------
ERROR: failed to build: failed to solve: dockerfile parse error on line 2: COPY requires at least two arguments, but only one was provided. Destination could not be determined
[exit 1]
```

## `cat Order; docker build -f Order .`

```text
FROM alpine
EXPOSE
RUNN ls
[+] Building 0.5s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Order                                                                                                            0.1s
 => => transferring dockerfile: 59B                                                                                                                        0.0s
Order:2
--------------------
   1 |     FROM alpine
   2 | >>> EXPOSE
   3 |     RUNN ls
   4 |
--------------------
ERROR: failed to build: failed to solve: dockerfile parse error on line 2: EXPOSE requires at least one argument
[exit 1]
```

## `cat Order2; docker build -f Order2 .`

```text
FROM alpine
COPY a
RUNN ls
[+] Building 0.3s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Order2                                                                                                           0.1s
 => => transferring dockerfile: 60B                                                                                                                        0.0s
Order2:2
--------------------
   1 |     FROM alpine
   2 | >>> COPY a
   3 |     RUNN ls
   4 |
--------------------
ERROR: failed to build: failed to solve: dockerfile parse error on line 2: COPY requires at least two arguments, but only one was provided. Destination could not be determined
[exit 1]
```

## `cat Quote; docker build -f Quote .`

```text
FROM alpine
ENV A="x
[+] Building 0.4s (3/3) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Quote                                                                                                            0.1s
 => => transferring dockerfile: 53B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.1s
 => [internal] load .dockerignore                                                                                                                          0.0s
 => => transferring context: 2B                                                                                                                            0.0s
Quote:2
--------------------
   1 |     FROM alpine
   2 | >>> ENV A="x
   3 |
--------------------
ERROR: failed to build: failed to solve: failed to process "\"x": unexpected end of statement while looking for matching double-quote
[exit 1]
```

## `cat QuoteLabel; docker build -f QuoteLabel .`

```text
FROM alpine
LABEL a='x
RUN ls
[+] Building 0.4s (3/3) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from QuoteLabel                                                                                                       0.0s
 => => transferring dockerfile: 67B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.1s
 => [internal] load .dockerignore                                                                                                                          0.0s
 => => transferring context: 2B                                                                                                                            0.0s
QuoteLabel:2
--------------------
   1 |     FROM alpine
   2 | >>> LABEL a='x
   3 |     RUN ls
   4 |
--------------------
ERROR: failed to build: failed to solve: failed to process "'x": unexpected end of statement while looking for matching single-quote
[exit 1]
```

## `cat Subst; docker build -f Subst .`

```text
FROM alpine
ENV A=${
RUN ls
[+] Building 0.3s (3/3) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Subst                                                                                                            0.1s
 => => transferring dockerfile: 60B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.1s
 => [internal] load .dockerignore                                                                                                                          0.0s
 => => transferring context: 2B                                                                                                                            0.0s
Subst:2
--------------------
   1 |     FROM alpine
   2 | >>> ENV A=${
   3 |     RUN ls
   4 |
--------------------
ERROR: failed to build: failed to solve: failed to process "${": syntax error: missing '}'
[exit 1]
```

## `cat Subst2; docker build -f Subst2 .`

```text
FROM alpine
WORKDIR ${A
[+] Building 0.4s (3/3) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Subst2                                                                                                           0.1s
 => => transferring dockerfile: 57B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.1s
 => [internal] load .dockerignore                                                                                                                          0.0s
 => => transferring context: 2B                                                                                                                            0.0s
Subst2:2
--------------------
   1 |     FROM alpine
   2 | >>> WORKDIR ${A
   3 |
--------------------
ERROR: failed to build: failed to solve: failed to process "${A": unsupported modifier (�) in substitution
[exit 1]
```

## `cat FromPlat; docker build -f FromPlat .`

```text
FROM --plat=linux/amd64 alpine
[+] Building 0.3s (1/1) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from FromPlat                                                                                                         0.0s
 => => transferring dockerfile: 66B                                                                                                                        0.0s
FromPlat:1
--------------------
   1 | >>> FROM --plat=linux/amd64 alpine
   2 |
--------------------
ERROR: failed to build: failed to solve: dockerfile parse error on line 1: unknown flag: --plat
[exit 1]
```

## `cat UserMissing; docker build -f UserMissing .`

```text
FROM alpine
USER nobodyhere
RUN id
[+] Building 1.1s (5/5) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from UserMissing                                                                                                      0.0s
 => => transferring dockerfile: 73B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.1s
 => [internal] load .dockerignore                                                                                                                          0.0s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              0.1s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.1s
 => ERROR [2/2] RUN id                                                                                                                                     0.2s
------
 > [2/2] RUN id:
------
UserMissing:3
--------------------
   1 |     FROM alpine
   2 |     USER nobodyhere
   3 | >>> RUN id
   4 |
--------------------
ERROR: failed to build: failed to solve: process "/bin/sh -c id" did not complete successfully: unable to find user nobodyhere: no matching entries in passwd file
[exit 1]
```

## `cat UserNode; docker build -f UserNode .`

```text
FROM node:24-alpine
USER node
RUN id && touch /x
[+] Building 5.5s (5/5) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from UserNode                                                                                                         0.1s
 => => transferring dockerfile: 84B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/node:24-alpine                                                                                          0.1s
 => [internal] load .dockerignore                                                                                                                          0.0s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/2] FROM docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f                             0.1s
 => => resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f                                    0.1s
 => ERROR [2/2] RUN id && touch /x                                                                                                                         3.6s
------
 > [2/2] RUN id && touch /x:
3.085 uid=1000(node) gid=1000(node) groups=1000(node)
3.098 touch: /x: Permission denied
------
UserNode:3
--------------------
   1 |     FROM node:24-alpine
   2 |     USER node
   3 | >>> RUN id && touch /x
   4 |
--------------------
ERROR: failed to build: failed to solve: process "/bin/sh -c id && touch /x" did not complete successfully: exit code: 1
[exit 1]
```
