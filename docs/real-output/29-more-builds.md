# Real output: More builds

Recorded on 2 January 2027 with Docker client and engine 29.10.2 and buildx, in a separate engine that was made only for this. The terminal was 160 columns wide. Read [README.md](README.md) first for the known oddities. The times depend on the computer. Files copied from an image, a stage on top of a stage, a step that fails in the middle, a base image that is not on the computer, what `RUN` sees, and unusual options. `timeout -s INT` did not reach these builds, so what Ctrl+C prints is not recorded.

## The files

The builds of `last/Cancel` at the end were stopped with Ctrl+C at each `^C`, after about six seconds. Of the list in a terminal only the last picture is kept.

`last/Cancel`:

```text
FROM alpine
RUN echo first
RUN sleep 31
RUN echo b > /b
```

`last/a.txt`:

```text
hello
```

`last/Env`:

```text
FROM alpine
ENV A=1
ARG B=2
RUN env
RUN hostname; ls -a /
```

`last/FromImage`:

```text
FROM alpine
COPY --from=nginx:alpine /etc/nginx/nginx.conf /nginx.conf
CMD ["ls"]
```

`last/Hist`:

```text
FROM nginx:alpine
EXPOSE 8080 53/udp
HEALTHCHECK --interval=3s CMD wget -qO- localhost || exit 1
ENTRYPOINT ["nginx"]
ARG NAME
COPY --chown=nginx:nginx a.txt /b/
RUN ["ls", "/b"]
SHELL ["/bin/sh", "-c"]
```

`last/Middle`:

```text
FROM alpine
RUN echo a > /a
RUN false
RUN echo b > /b
COPY a.txt /
CMD ls
```

`last/Near`:

```text
FROM alpine
ARG NOPEE=1
RUN ls
WORKDIR $NOPE
EXPOSE 3000-3002
```

`last/OnStage`:

```text
FROM alpine AS base
WORKDIR /app
RUN echo one > one

FROM base AS test
RUN echo two > two

FROM base
RUN echo three > three
CMD ["ls"]
```

`last/Pull`:

```text
FROM redis:alpine
RUN echo a > /a
```

`last/Slow`:

```text
FROM alpine
RUN sleep 30
RUN echo b > /b
```

## `cat FromImage; docker build --no-cache -t fromimage -f FromImage .`

```text
FROM alpine
COPY --from=nginx:alpine /etc/nginx/nginx.conf /nginx.conf
CMD ["ls"]
[+] Building 6.2s (8/8) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from FromImage                                                                                                        0.3s
 => => transferring dockerfile: 118B                                                                                                                       0.1s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.4s
 => [internal] load metadata for docker.io/library/nginx:alpine                                                                                            3.7s
 => [internal] load .dockerignore                                                                                                                          0.1s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED FROM docker.io/library/nginx:alpine@sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8                                     0.2s
 => => resolve docker.io/library/nginx:alpine@sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8                                      0.1s
 => CACHED [stage-0 1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                      0.2s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.2s
 => [stage-0 2/2] COPY --from=nginx:alpine /etc/nginx/nginx.conf /nginx.conf                                                                               0.2s
 => exporting to image                                                                                                                                     1.0s
 => => exporting layers                                                                                                                                    0.4s
 => => exporting manifest sha256:d5a1840ea81a3c037df7d6a47a5a4bdf47003daa18ebc8c766d0dc23646fb31c                                                          0.1s
 => => exporting config sha256:b31a83bf035074c4dfd018d1d1a9aa616238f076a24331b013a8dee3ff10bdf1                                                            0.1s
 => => exporting attestation manifest sha256:10460a2ebb6757d90932ed41a5f039ad1a69941b1d6391fcd9866247fbafe77b                                              0.1s
 => => exporting manifest list sha256:43a674dd0127f823cb3505f9dabd3e647395270ea60e109997e393df79e58e80                                                     0.0s
 => => naming to docker.io/library/fromimage:latest                                                                                                        0.0s
 => => unpacking to docker.io/library/fromimage:latest                                                                                                     0.1s
[exit 0]
```

## `docker build --progress=plain -t fromimage -f FromImage .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from FromImage
#1 transferring dockerfile: 118B 0.0s done
#1 DONE 0.1s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.1s

#3 [internal] load metadata for docker.io/library/nginx:alpine
#3 DONE 0.4s

#4 [internal] load .dockerignore
#4 transferring context: 2B done
#4 DONE 0.4s

#5 [stage-0 1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#5 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#5 ...

#6 FROM docker.io/library/nginx:alpine@sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8
#6 resolve docker.io/library/nginx:alpine@sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8 0.6s done
#6 DONE 0.6s

#5 [stage-0 1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#5 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.6s done
#5 DONE 0.6s

#7 [stage-0 2/2] COPY --from=nginx:alpine /etc/nginx/nginx.conf /nginx.conf
#7 CACHED

#8 exporting to image
#8 exporting layers done
#8 exporting manifest sha256:d5a1840ea81a3c037df7d6a47a5a4bdf47003daa18ebc8c766d0dc23646fb31c done
#8 exporting config sha256:b31a83bf035074c4dfd018d1d1a9aa616238f076a24331b013a8dee3ff10bdf1 done
#8 exporting attestation manifest sha256:c2aaf63bddd7e86f29c5289683c06731ea0169c414234d7c4808cdafb18306c6
#8 exporting attestation manifest sha256:c2aaf63bddd7e86f29c5289683c06731ea0169c414234d7c4808cdafb18306c6 0.1s done
#8 exporting manifest list sha256:7a9882547c87b46a68d63bfbbc3891d75e9ffb39964ed38b4c6be9356db9a457 0.1s done
#8 naming to docker.io/library/fromimage:latest
#8 naming to docker.io/library/fromimage:latest 0.0s done
#8 unpacking to docker.io/library/fromimage:latest 0.0s done
#8 DONE 0.3s
[exit 0]
```

## `docker history fromimage`

```text
IMAGE          CREATED         CREATED BY                                      SIZE      COMMENT
7a9882547c87   6 seconds ago   CMD ["ls"]                                      0B        buildkit.dockerfile.v0
<missing>      6 seconds ago   COPY /etc/nginx/nginx.conf /nginx.conf # bui…   8.19kB    buildkit.dockerfile.v0
<missing>      2 weeks ago     CMD ["/bin/sh"]                                 0B        buildkit.dockerfile.v0
<missing>      2 weeks ago     ADD alpine-minirootfs-3.25.1-x86_64.tar.gz /…   9.12MB    buildkit.dockerfile.v0
[exit 0]
```

## `cat OnStage; docker build -t onstage -f OnStage .`

```text
FROM alpine AS base
WORKDIR /app
RUN echo one > one

FROM base AS test
RUN echo two > two

FROM base
RUN echo three > three
CMD ["ls"]
[+] Building 5.1s (8/8) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from OnStage                                                                                                          0.0s
 => => transferring dockerfile: 171B                                                                                                                       0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.1s
 => [internal] load .dockerignore                                                                                                                          0.0s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [base 1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                         0.1s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.1s
 => [base 2/3] WORKDIR /app                                                                                                                                0.1s
 => [base 3/3] RUN echo one > one                                                                                                                          1.8s
 => [stage-2 1/1] RUN echo three > three                                                                                                                   0.9s
 => exporting to image                                                                                                                                     1.5s
 => => exporting layers                                                                                                                                    0.9s
 => => exporting manifest sha256:7130fc72238581f2da8426c148c97971c57136f5a03ea6b71b34319d62403ee8                                                          0.1s
 => => exporting config sha256:144d46d8b53bfcdf5aa95e3c57e6a69f7e3fd0965f85d7879795e04a530f6f57                                                            0.0s
 => => exporting attestation manifest sha256:060cb8bd3dd5f3dc854e50d5cf1caf71d27051a5ec148e12833485f43b6bcc59                                              0.0s
 => => exporting manifest list sha256:34448de0ed3075408be469dae64cf28750400e19e8ecd9bdaf61943e28445c5b                                                     0.0s
 => => naming to docker.io/library/onstage:latest                                                                                                          0.0s
 => => unpacking to docker.io/library/onstage:latest                                                                                                       0.2s
[exit 0]
```

## `docker build --no-cache --progress=plain -t onstage -f OnStage .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from OnStage
#1 transferring dockerfile: 171B done
#1 DONE 0.0s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.1s

#3 [internal] load .dockerignore
#3 transferring context: 2B 0.0s done
#3 DONE 0.0s

#4 [base 1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.1s done
#4 DONE 0.1s

#5 [base 2/3] WORKDIR /app
#5 CACHED

#6 [base 3/3] RUN echo one > one
#6 DONE 0.6s

#7 [stage-2 1/1] RUN echo three > three
#7 DONE 0.7s

#8 exporting to image
#8 exporting layers
#8 exporting layers 0.4s done
#8 exporting manifest sha256:091ab9ec8faef73d4a2fc5684d2ab22393d6f3709bc64b948deb908384ce49c2 0.1s done
#8 exporting config sha256:2c1778f23330c065d6bcef1bd706ab3abc28c992a0cbbdf98aa29de4149713ee 0.1s done
#8 exporting attestation manifest sha256:6acae8d13698bf60dc3f01189bc77e812de6d0d0db4752a2a6e8b61965ef04a2 0.1s done
#8 exporting manifest list sha256:9f43a4ae4d2efbc58100302e311d20650821f22667e3f1e0b78a926c5a566f0d
#8 exporting manifest list sha256:9f43a4ae4d2efbc58100302e311d20650821f22667e3f1e0b78a926c5a566f0d 0.1s done
#8 naming to docker.io/library/onstage:latest done
#8 unpacking to docker.io/library/onstage:latest 0.9s done
#8 DONE 2.3s
[exit 0]
```

## `docker build --target test -f OnStage .`

```text

[+] Building 2.2s (8/8) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from OnStage                                                                                                          0.0s
 => => transferring dockerfile: 171B                                                                                                                       0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.1s
 => [internal] load .dockerignore                                                                                                                          0.0s
 => => transferring context: 2B                                                                                                                            0.0s
 => [base 1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                0.1s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.1s
 => CACHED [base 2/3] WORKDIR /app                                                                                                                         0.0s
 => CACHED [base 3/3] RUN echo one > one                                                                                                                   0.0s
 => [test 1/1] RUN echo two > two                                                                                                                          0.7s
 => exporting to image                                                                                                                                     0.6s
 => => exporting layers                                                                                                                                    0.2s
 => => exporting manifest sha256:4f15da78d44778747b715dc8a7d7c2f0a3021d82842033896448f9123d9c45f7                                                          0.0s
 => => exporting config sha256:bac282ec5471de9c6d2d01be589903d9038b983ff27fff948f9bc34d749631cb                                                            0.0s
 => => exporting attestation manifest sha256:cdf323ea969215ea91aeaa216fd3f71dea7ac78fa379b81632963461f3563904                                              0.1s
 => => exporting manifest list sha256:149c1dc792b66abf82a104b298699a1a797fac0418a11eeddd4df60b8f5a58d7                                                     0.1s
 => => naming to moby-dangling@sha256:149c1dc792b66abf82a104b298699a1a797fac0418a11eeddd4df60b8f5a58d7                                                     0.0s
 => => unpacking to moby-dangling@sha256:149c1dc792b66abf82a104b298699a1a797fac0418a11eeddd4df60b8f5a58d7                                                  0.1s
[exit 0]
```

## `cat Middle; docker build -f Middle .`

```text
FROM alpine
RUN echo a > /a
RUN false
RUN echo b > /b
COPY a.txt /
CMD ls
[+] Building 1.7s (7/9)                                                                                                                          docker:default
 => [internal] load build definition from Middle                                                                                                           0.1s
 => => transferring dockerfile: 107B                                                                                                                       0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.1s
 => [internal] load .dockerignore                                                                                                                          0.0s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/5] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              0.1s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.1s
 => [internal] load build context                                                                                                                          0.1s
 => => transferring context: 38B                                                                                                                           0.0s
 => [2/5] RUN echo a > /a                                                                                                                                  0.6s
 => ERROR [3/5] RUN false                                                                                                                                  0.7s
------
 > [3/5] RUN false:
------

 1 warning found (use docker --debug to expand):
 - JSONArgsRecommended: JSON arguments recommended for CMD to prevent unintended behavior related to OS signals (line 6)
Middle:3
--------------------
   1 |     FROM alpine
   2 |     RUN echo a > /a
   3 | >>> RUN false
   4 |     RUN echo b > /b
   5 |     COPY a.txt /
--------------------
ERROR: failed to build: failed to solve: process "/bin/sh -c false" did not complete successfully: exit code: 1
[exit 1]
```

## `cat Slow; timeout -s INT 6 docker build -f Slow .`

```text
FROM alpine
RUN sleep 30
RUN echo b > /b
[+] Building 34.1s (7/7) FINISHED                                                                                                                docker:default
 => [internal] load build definition from Slow                                                                                                             0.1s
 => => transferring dockerfile: 72B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.1s
 => [internal] load .dockerignore                                                                                                                          0.0s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              0.1s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.1s
 => [2/3] RUN sleep 30                                                                                                                                    31.9s
 => [3/3] RUN echo b > /b                                                                                                                                  0.6s
 => exporting to image                                                                                                                                     0.8s
 => => exporting layers                                                                                                                                    0.3s
 => => exporting manifest sha256:4c2479726b4a3e45678eb28f3972e7d36e358abf8299125be074b9d839fc4eef                                                          0.1s
 => => exporting config sha256:b3eb7c35c436e3381f0d0c66a04ddadf438b4c511f3e862b5d4ad282f1c25334                                                            0.0s
 => => exporting attestation manifest sha256:e37e299a98ec19c69141b2344d38b8b3ccc75da4c740d6cadbd0ad143fb159b7                                              0.1s
 => => exporting manifest list sha256:08dc0d1a60373f76ce245569fee6ae9b8d399984e4fae0a85aa8ec9df61b220b                                                     0.0s
 => => naming to moby-dangling@sha256:08dc0d1a60373f76ce245569fee6ae9b8d399984e4fae0a85aa8ec9df61b220b                                                     0.0s
 => => unpacking to moby-dangling@sha256:08dc0d1a60373f76ce245569fee6ae9b8d399984e4fae0a85aa8ec9df61b220b                                                  0.1s
[exit 0]
```

## `timeout -s INT 6 docker build --progress=plain -f Slow .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Slow
#1 transferring dockerfile:
#1 transferring dockerfile: 72B 0.0s done
#1 DONE 0.4s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.6s

#3 [internal] load .dockerignore
#3 transferring context: 0.0s
#3 transferring context: 2B 0.1s done
#3 DONE 0.4s

#4 [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.3s done
#4 DONE 0.4s

#5 [2/3] RUN sleep 30
#5 CACHED

#6 [3/3] RUN echo b > /b
#6 CACHED

#7 exporting to image
#7 exporting layers 0.0s done
#7 exporting manifest sha256:4c2479726b4a3e45678eb28f3972e7d36e358abf8299125be074b9d839fc4eef 0.0s done
#7 exporting config sha256:b3eb7c35c436e3381f0d0c66a04ddadf438b4c511f3e862b5d4ad282f1c25334 0.0s done
#7 exporting attestation manifest sha256:10a5bb2fc3405b26a9394d29296f9b75e470dad373838491715c3d1da3a719ab
#7 exporting attestation manifest sha256:10a5bb2fc3405b26a9394d29296f9b75e470dad373838491715c3d1da3a719ab 0.2s done
#7 exporting manifest list sha256:0443589c1bde0b3986a3cc44b2ec1f67ba8a4b7404c633e9f490ada52158d5ec
#7 exporting manifest list sha256:0443589c1bde0b3986a3cc44b2ec1f67ba8a4b7404c633e9f490ada52158d5ec 0.1s done
#7 naming to moby-dangling@sha256:0443589c1bde0b3986a3cc44b2ec1f67ba8a4b7404c633e9f490ada52158d5ec 0.0s done
#7 unpacking to moby-dangling@sha256:0443589c1bde0b3986a3cc44b2ec1f67ba8a4b7404c633e9f490ada52158d5ec 0.0s done
#7 DONE 0.6s
[exit 0]
```

## `cat Pull; docker build -t pull1 -f Pull .`

```text
FROM redis:alpine
RUN echo a > /a
[+] Building 79.2s (6/6) FINISHED                                                                                                                docker:default
 => [internal] load build definition from Pull                                                                                                             0.1s
 => => transferring dockerfile: 65B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/redis:alpine                                                                                            4.7s
 => [internal] load .dockerignore                                                                                                                          0.1s
 => => transferring context: 2B                                                                                                                            0.0s
 => [1/2] FROM docker.io/library/redis:alpine@sha256:7c001f908c1ff6b7cb87fabf75dce17abea4de0f4a4a1e26d94a43a7c2a4ddb2                                     72.6s
 => => resolve docker.io/library/redis:alpine@sha256:7c001f908c1ff6b7cb87fabf75dce17abea4de0f4a4a1e26d94a43a7c2a4ddb2                                      0.1s
 => => sha256:ca5e9f77f69e208f7f023a7f6072fbc6d938ca3ec42a21d33a17cc594282ecdc 2.18kB / 2.18kB                                                             0.5s
 => => sha256:fab26aba83d987a58b47d9980f2ceb18ccbd74a605d520d315b5583fdf914a01 41.36MB / 41.36MB                                                          40.2s
 => => sha256:be6911281b5840decf257ce0b56e60cd2de2cde2723b196918f41653fcbcd186 201.05kB / 201.05kB                                                         1.8s
 => => sha256:541e7115be5c2694238a7dc39c287a630fff37471817cbefa005a02a29429461 949B / 949B                                                                 1.2s
 => => sha256:f576f7c3a9cf04994ee6420464417bf3a08ec6cfa754ec27f93d3d5ee87b51f2 99B / 99B                                                                   0.8s
 => => sha256:74c614fb2c68574f50c582dcc9c18c46618bd6ff2019768190aacfb861ce51d2 3.85MB / 3.85MB                                                             6.0s
 => => extracting sha256:74c614fb2c68574f50c582dcc9c18c46618bd6ff2019768190aacfb861ce51d2                                                                  3.6s
 => => extracting sha256:541e7115be5c2694238a7dc39c287a630fff37471817cbefa005a02a29429461                                                                  0.5s
 => => extracting sha256:be6911281b5840decf257ce0b56e60cd2de2cde2723b196918f41653fcbcd186                                                                  2.4s
 => => extracting sha256:fab26aba83d987a58b47d9980f2ceb18ccbd74a605d520d315b5583fdf914a01                                                                 25.4s
 => => extracting sha256:f576f7c3a9cf04994ee6420464417bf3a08ec6cfa754ec27f93d3d5ee87b51f2                                                                  5.1s
 => => extracting sha256:4f4fb700ef54461cfa02571ae0db9a0dc1e0cdb5577484a6d75e68dc38e8acc1                                                                  1.4s
 => => extracting sha256:ca5e9f77f69e208f7f023a7f6072fbc6d938ca3ec42a21d33a17cc594282ecdc                                                                  0.1s
 => [2/2] RUN echo a > /a                                                                                                                                  0.6s
 => exporting to image                                                                                                                                     0.7s
 => => exporting layers                                                                                                                                    0.3s
 => => exporting manifest sha256:4345bd904047210928f5e68894e907e93bccb2c9667d812bf43165074faecc50                                                          0.0s
 => => exporting config sha256:cecdccb786fb9cfe4c48fdb2e3def48eee2288b7021ab094d69882bb4a5d4f4b                                                            0.0s
 => => exporting attestation manifest sha256:77e920d5794ac9c4a7668400671ac381b98cf37fa3169c6af72f8cb259e2dcc1                                              0.0s
 => => exporting manifest list sha256:089d6c6706e0503d5ef034ff7986287193db199518dac6734ec0c7b24e0329dd                                                     0.0s
 => => naming to docker.io/library/pull1:latest                                                                                                            0.0s
 => => unpacking to docker.io/library/pull1:latest                                                                                                         0.1s
[exit 0]
```

## `docker builder prune -a -f`

```text
ID						RECLAIMABLE	SIZE		LAST ACCESSED
f3z9wnz0ofibo4jv4gk3j3gae               	true 		16.52kB   	2 minutes ago
fv9h574hgrxazuv9gxjd1mn56*              	true 	8.192kB   	About an hour ago
jq6xeo8jvxjnyeiqb9i3jdvuy               	true 	12.39kB   	2 seconds ago
4crtcdus3dzzyl7lv1rjj3le3               	true 	7.913MB   	About an hour ago
ir9de3x79p34l15pwjjaf6ejz*              	true 	20.48kB   	About an hour ago
8eub78e6qdcypskbc23v8dktm               	true 	12.29kB   	2 minutes ago
4b6iz9l65ypkt8k9ksod1ibsa               	true 	72.58kB   	About an hour ago
eehpc107ma4e278828j8ayujn               	true 	7.895MB   	About an hour ago
xfp04px2e7gtnaak3atkzyebo               	true 	25.55MB   	47 minutes ago
fkhcqbz77e0xoydt81pvudfug               	true 	16.51kB   	2 minutes ago
h8u20bki1c6rxq0e8exg61gin*              	true 	16.38kB   	57 minutes ago
ffamcsb48jx0m5j98ua18fb7m               	true 	16.52kB   	2 minutes ago
2sm26sa5kzx7ncli3msqk78t5               	true 	62.29MB   	About an hour ago
7pzuwxrt3p22bw4hjmt96b6y0*              	true 	40.96kB   	About an hour ago
e3uk1navlt762dcg0jtxmqwk1*              	true 	8.192kB   	57 minutes ago
7izw2ny6vds4coacyai50nfjs*              	true 	8.192kB   	48 minutes ago
mi4x4qwni8faxdxw6kllr4kb6               	true 	45.64MB   	46 minutes ago
rsq35xqix6b9wnvis0sj21s7f*              	true 	8.192kB   	About an hour ago
ayc3h6axaec8idvgp83tv61rr*              	true 	4.096kB   	About an hour ago
b10ccxo4yi1t6s10hscxow2uo               	true 	8.638kB   	2 minutes ago
t39xbscg5r67tvulh0al2mj76               	true 	3.267MB   	About an hour ago
rltwm8ub7ywlv3myh39sehdc9*              	true 	24.58kB   	46 minutes ago
gbutjtjykbhzsoigxwv8kco0o               	true 	16.52kB   	2 minutes ago
n9wcqnz5hjaz8echycokriems               	true 	15.37MB   	48 minutes ago
vru29xa0962r93dqrsaj46alf*              	true 	4.096kB   	About an hour ago
0fg0zw1d5wl0k07iy2sl9w3yx*              	true 	4.096kB   	48 minutes ago
6nlhjyvvnmhpnupaojpv4026m               	true 	37.08kB   	About an hour ago
tbsztcnq0cyr7lqqmh4mvkyxz*              	true 	8.192kB   	46 minutes ago
aoitp1pujqul4p8suw0z483ab               	true 	24.99kB   	About an hour ago
rpigq3w7k7ujsj858tuva2xhv               	true 	143.4kB   	48 minutes ago
o4rm4el1n9vsvd93r1uk3ke8u*              	true 	4.096kB   	48 minutes ago
itcf8d39708cpr7fipvxwglgy*              	true 	8.192kB   	About an hour ago
310t3pwb80vr1z163jpmd04py*              	true 	4.096kB   	46 minutes ago
y1ujhdw84vxsnwpvpjsdueffi               	true 	12.38kB   	About a minute ago
isc0hqzz260o80o5lgh3bnr36               	true 	26.76kB   	3 seconds ago
y6xyq4o055w40m56hj0r4d99n*              	true 	8.192kB   	50 minutes ago
lqhlvm9l6poguaha9pisp0h6n*              	true 	8.192kB   	47 minutes ago
wxntrbfv3ukqx1pgia80pzu33*              	true 	8.192kB   	2 minutes ago
8qr2c9ohe1pfom36vcjnt6jnk               	true 	3.266MB   	About an hour ago
kfg5qr3v193eomh4zv5k06wx0               	true 	29.12kB   	46 minutes ago
waww47gbtmo4i5wats7xurv0m*              	true 	8.192kB   	About an hour ago
b79b4uitpacx9k8gt6uj6n3r2               	true 	46.22kB   	About an hour ago
uekkldpl6eggy3nky52mj00kx               	true 	8.224kB   	47 minutes ago
hyq99841k8zmoc1nj066fzpdc*              	true 	4.096kB   	57 minutes ago
0n3ag3peeddya21aicbr3c3qx*              	true 	8.192kB   	48 minutes ago
xh43r96aceq6d3v7m1cb57moy               	true 	8.324kB   	48 minutes ago
fj7yuu8enk9364uk28of0shwt               	true 	72.84MB   	2 minutes ago
6ppwmee0sjh8w8vhzidl62x8w*              	true 	8.192kB   	47 minutes ago
9tbusqisyequbs57t8xb1xrxv               	true 	16.67kB   	About an hour ago
yijswiiaqrvw69w7l0uzaaqep               	true 	16.52kB   	2 minutes ago
p5mcsz2cv8bh08sbsf5o0a6mh               	true 	17.78kB   	About an hour ago
mrbjz5bjk1yvey9c66e8mxv3h*              	true 	8.192kB   	About an hour ago
88822pooz45xfegilysw5aria*              	true 	12.29kB   	50 minutes ago
s0dijxtmz04o04a32k0533sbc*              	true 	4.096kB   	48 minutes ago
xqi8yth5aud68p7bebx29hg9e               	true 	58.3MB    	About an hour ago
g3am4jpssww20itp2grhkvn5c*              	true 	4.096kB   	47 minutes ago
swtdyjwe3eh5js31wfikirqxc*              	true 	4.096kB   	4 seconds ago
uqmzfyd1mxz3046gyucria90c*              	true 	8.192kB   	About an hour ago
t7lhaw58m5uxtfe0cxsbxcm4e               	true 	61.91kB   	About an hour ago
l7m453o7uzoz9ska53ikmg907*              	true 	4.096kB   	50 minutes ago
yv01vreslc7jj60b29q2eis38               	true 	11.86MB   	About an hour ago
aubnd4mu3086mnxhc3iibgpot               	true 	13.5kB    	About an hour ago
w00b55ensdzm9h7xho3zy462w*              	true 	4.096kB   	About an hour ago
nnzvfmnmdtvzymjlthf0io6ku*              	true 	57.34kB   	About an hour ago
lshizr9s2btqyiy0a1hx7wvix               	true 	16.38kB   	50 minutes ago
qzdfhiz7lmemnm782hqvvo43c               	true 	46.22kB   	About an hour ago
zk47epbz9ft5c3djt7r4ptw10               	true 	20.93kB   	57 minutes ago
m4c8nj1atb6a8cvt38nkjvago*              	true 	8.192kB   	47 minutes ago
06vh8clph60ho6103m736ckek*              	true 	4.096kB   	47 minutes ago
teqbjudsjeggqn60sji1hhvkv               	true 	7.919MB   	About an hour ago
ghqc7ub6sa1vl7m312j3czdo9*              	true 	8.192kB   	48 minutes ago
aurbwmebgm2ktx012wcigf0l3               	true 	23.22MB   	48 minutes ago
fcgvs506ls8af5pduplyy5jt1*              	true 	8.192kB   	6 seconds ago
9kjmean6bmsnqsnxuhfair6of               	true 	8.224kB   	About a minute ago
1wcxbo291eqavbid49ehsy2oc               	true 	45.77kB   	47 minutes ago
os27nhfyuiv5upjxfdrmlo2tx               	true 	18.83MB   	57 minutes ago
2ixa9kzvvs8ifyi00fafb0c8l               	true 	12.69kB   	About an hour ago
qcbcw9paignskvmhpg6hlxbir               	true 	4.128kB   	About a minute ago
dpi849rmc4sqjl1gzxtmblcp4               	true 	20.93kB   	About an hour ago
a0whwnl1e4c4u0hkqr0pl2el4               	true 	12.45kB   	46 minutes ago
xmunsvfgdkl6kporbrgydn8wp               	true 	3.266MB   	47 minutes ago
zje0gw2dzuwocygbgkkdmfdp0               	true 	12.44kB   	48 minutes ago
q67xvpfdrcib33ucvlx9q1vp6               	true 	13.25kB   	About an hour ago
6rcinmybdfsw6oandwtyn4i13               	true 	8.284kB   	46 minutes ago
xskwogh06krip7dftev8zhxbj               	true 	8.291kB   	About a minute ago
0tv9sn1sma47uu8n4j45pu85l               	true 	8.285kB   	2 minutes ago
75jh1pl61rtpqe4o3l4ilhb5n               	true 	52.86kB   	About an hour ago
p26z9wuuy9q8oneshocfpw98e               	true 	12.5kB    	57 minutes ago
1rijl3h4cpd9jc42194qj7kzg               	true 	9.041MB   	About an hour ago
wkaeyfc0wpdms5me2o24ezhap               	true 	8.821kB   	About an hour ago
johl5emr4rwojlqgaf5ae1opq               	true 	8.285kB   	48 minutes ago
zd9ndr3ohz3ne6ycgce1c5aux               	true 	4.128kB   	46 minutes ago
hprg6qm42nwozcmtycplls8dl               	true 	167.3MB   	About a minute ago
47g9kdqf074luhtkbb3yca3o1               	true 	208.1MB   	About an hour ago
q2ugl7sb2aanbw3n9q067god9               	true 	12.45kB   	47 minutes ago
9zqzo1a5uv6rzqohd5q3a9qaj               	true 	8.285kB   	47 minutes ago
09ueomfva9kg3jnc9az7vjkp1               	true 	16.3MB    	About an hour ago
mv0bxryrokgyxf3wtvyf531tc               	true 	16.63kB   	47 minutes ago
5tvvhb8czk87mjavfbg00zy4i               	true 	1.95MB    	About a minute ago
hsa2i3bwk45c2kycbjdmqi5cn               	true 	16.51kB   	About an hour ago
38qdxxlihmsfazjf9492fp9kz               	true 	72.94kB   	About an hour ago
a5xcj4fc2cq1wxb83pen2w7db               	true 	20.92kB   	About an hour ago
kgqmp2fjus78ci8qb9rlqzu70               	true 	367.6MB   	About an hour ago
gm0zdt13lh5900tq410et1adb               	true 	12.94MB   	About an hour ago
e2o1jvzv8boq9q5pk8mx4dbwb               	true 	113.6MB   	About an hour ago
dk7x4o60bsx9zix1yolykomn1               	true 	41.91kB   	About a minute ago
35r7bv74b6r0pvw8ryvm5xd55               	true 	55.58MB   	About an hour ago
pjojboay73fex5agdj0og7qpc               	true 	12.94MB   	About a minute ago
b1mzdxx2zd9vutjiox9knj19o               	true 	6.747MB   	About an hour ago
jg3gcx2tpahpdoa0ahbncm5l5               	true 	1.465MB   	About an hour ago
vazix29zsnkpqmpeuh1ln070r               	true 	6.038MB   	About an hour ago
z3dto89t75phj9ezddll5isbg               	true 	224.3MB   	About an hour ago
yzkmx40icwffe4btcvfdd7hum               	true 	117.9MB   	About an hour ago
yik2lrlm7sbd6olkxfm5yg94e               	true 	13MB      	About a minute ago
Total:	1.704GB
[exit 0]
```

## `docker build --progress=plain -t pull1 -f Pull .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Pull
#1 transferring dockerfile: 65B done
#1 DONE 0.1s

#2 [internal] load metadata for docker.io/library/redis:alpine
#2 DONE 2.4s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.1s

#4 [1/2] FROM docker.io/library/redis:alpine@sha256:7c001f908c1ff6b7cb87fabf75dce17abea4de0f4a4a1e26d94a43a7c2a4ddb2
#4 resolve docker.io/library/redis:alpine@sha256:7c001f908c1ff6b7cb87fabf75dce17abea4de0f4a4a1e26d94a43a7c2a4ddb2 0.1s done
#4 DONE 0.1s

#4 [1/2] FROM docker.io/library/redis:alpine@sha256:7c001f908c1ff6b7cb87fabf75dce17abea4de0f4a4a1e26d94a43a7c2a4ddb2
#4 DONE 0.4s

#5 [2/2] RUN echo a > /a
#5 DONE 0.8s

#6 exporting to image
#6 exporting layers
#6 exporting layers 0.3s done
#6 exporting manifest sha256:d335627d11d3292988a078f54380765fbd75d0468b5f6cb095ba7e96bec3a8fb 0.1s done
#6 exporting config sha256:f26b948f0bc3e69f9452eae0ed7c371acd38a54d109d83e405fc41fb1a3adcf9 0.0s done
#6 exporting attestation manifest sha256:495c97fe87a5c3ff3f2c9027d3017d29dbba1ecd6c3b188c4188e0ba582c120f
#6 exporting attestation manifest sha256:495c97fe87a5c3ff3f2c9027d3017d29dbba1ecd6c3b188c4188e0ba582c120f 0.1s done
#6 exporting manifest list sha256:5497e9c981e2797178e70043fc0f8558dabdbdf08a9031cfcf2fa4165c95f08f 0.0s done
#6 naming to docker.io/library/pull1:latest
#6 naming to docker.io/library/pull1:latest done
#6 unpacking to docker.io/library/pull1:latest 0.1s done
#6 DONE 0.8s
[exit 0]
```

## `docker images redis`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE   ID             DISK USAGE   CONTENT SIZE   EXTRA
[exit 0]
```

## `cat Env; docker build --progress=plain -f Env .`

```text
FROM alpine
ENV A=1
ARG B=2
RUN env
RUN hostname; ls -a /
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Env
#1 transferring dockerfile: 88B 0.0s done
#1 DONE 0.0s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.1s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.0s

#4 [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.1s done
#4 DONE 0.1s

#4 [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 DONE 0.2s

#5 [2/3] RUN env
#5 0.527 SHLVL=1
#5 0.527 HOME=/root
#5 0.527 A=1
#5 0.527 PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
#5 0.527 B=2
#5 0.527 PWD=/
#5 DONE 0.6s

#6 [3/3] RUN hostname; ls -a /
#6 0.758 buildkitsandbox
#6 0.776 .
#6 0.776 ..
#6 0.776 bin
#6 0.776 dev
#6 0.776 etc
#6 0.776 home
#6 0.776 lib
#6 0.776 media
#6 0.776 mnt
#6 0.776 opt
#6 0.776 proc
#6 0.776 root
#6 0.776 run
#6 0.776 sbin
#6 0.776 srv
#6 0.776 sys
#6 0.776 tmp
#6 0.776 usr
#6 0.776 var
#6 DONE 0.8s

#7 exporting to image
#7 exporting layers
#7 exporting layers 0.4s done
#7 exporting manifest sha256:3705a52c15e47b33f8fba2a28f7b133f5dfa934545593b66a654b63936e956ff 0.0s done
#7 exporting config sha256:f0be8fc9f740e136093edd7a689555b33b356a5828a3a749a16c611c85fc15a8 0.0s done
#7 exporting attestation manifest sha256:321be5a3de77b022aa9ab6a463d3b6257f623bdaa7c2216f85df91c25ac80568
#7 exporting attestation manifest sha256:321be5a3de77b022aa9ab6a463d3b6257f623bdaa7c2216f85df91c25ac80568 0.1s done
#7 exporting manifest list sha256:a8f8926a10e6066e16912358428067dd4e8ba0e48eb6d2e9fdc3dd124b71377a 0.0s done
#7 naming to moby-dangling@sha256:a8f8926a10e6066e16912358428067dd4e8ba0e48eb6d2e9fdc3dd124b71377a done
#7 unpacking to moby-dangling@sha256:a8f8926a10e6066e16912358428067dd4e8ba0e48eb6d2e9fdc3dd124b71377a 0.1s done
#7 DONE 0.7s
[exit 0]
```

## `cat Hist; docker build -t hist -f Hist .`

```text
FROM nginx:alpine
EXPOSE 8080 53/udp
HEALTHCHECK --interval=3s CMD wget -qO- localhost || exit 1
ENTRYPOINT ["nginx"]
ARG NAME
COPY --chown=nginx:nginx a.txt /b/
RUN ["ls", "/b"]
SHELL ["/bin/sh", "-c"]
[+] Building 21.3s (8/8) FINISHED                                                                                                                docker:default
 => [internal] load build definition from Hist                                                                                                             0.1s
 => => transferring dockerfile: 236B                                                                                                                       0.0s
 => [internal] load metadata for docker.io/library/nginx:alpine                                                                                            3.4s
 => [internal] load .dockerignore                                                                                                                          0.0s
 => => transferring context: 2B                                                                                                                            0.0s
 => [internal] load build context                                                                                                                          2.7s
 => => transferring context: 38B                                                                                                                           0.0s
 => [1/3] FROM docker.io/library/nginx:alpine@sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8                                      5.6s
 => => resolve docker.io/library/nginx:alpine@sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8                                      0.1s
 => [2/3] COPY --chown=nginx:nginx a.txt /b/                                                                                                               1.6s
 => [3/3] RUN ["ls", "/b"]                                                                                                                                 5.3s
 => exporting to image                                                                                                                                     4.3s
 => => exporting layers                                                                                                                                    1.3s
 => => exporting manifest sha256:d4aac7939655d812e631b9ff7a3c447cfda8f6dbcdbf28c1d3a1631ef2ed03c7                                                          0.4s
 => => exporting config sha256:f6ea953e8224c01d9e9518c892400b928006cdcf592b3afd2542f262038fe850                                                            0.4s
 => => exporting attestation manifest sha256:2c8282ce921822593a5de27b0428eecd1a416bf9c3fa87a85cc0480793800eec                                              0.2s
 => => exporting manifest list sha256:0c86ba30403ecbd9ebb1921d96460cfcb986c54f8794cca0e0e48c4136319191                                                     0.2s
 => => naming to docker.io/library/hist:latest                                                                                                             0.1s
 => => unpacking to docker.io/library/hist:latest                                                                                                          1.1s
[exit 0]
```

## `docker history --no-trunc hist | head -9 | cut -c1-230`

```text
IMAGE                                                                     CREATED          CREATED BY
sha256:0c86ba30403ecbd9ebb1921d96460cfcb986c54f8794cca0e0e48c4136319191   6 seconds ago    SHELL [/bin/sh -c]
<missing>                                                                 6 seconds ago    RUN |1 NAME= ls /b # buildkit
<missing>                                                                 12 seconds ago   COPY --chown=nginx:nginx a.txt /b/ # buildkit
<missing>                                                                 12 seconds ago   ARG NAME
<missing>                                                                 12 seconds ago   ENTRYPOINT ["nginx"]
<missing>                                                                 12 seconds ago   HEALTHCHECK {Test:[CMD-SHELL wget -qO- localhost || exit 1] Interval:3s Timeout:0s StartPeriod:0s StartInterval:0s Retries:0}
<missing>                                                                 12 seconds ago   EXPOSE 53/udp 8080/tcp
<missing>                                                                 3 weeks ago      RUN /bin/sh -c set -x     && apkArch="$(cat /etc/apk/arch)"     && nginxPackages="         nginx=${NGINX_VERSION}-r${PKG_RELEASE}         n
[exit 0]
```

## `cat Near; docker build -t near -f Near .`

```text
FROM alpine
ARG NOPEE=1
RUN ls
WORKDIR $NOPE
EXPOSE 3000-3002
[+] Building 1.9s (6/6) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Near                                                                                                             0.0s
 => => transferring dockerfile: 93B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.1s
 => [internal] load .dockerignore                                                                                                                          0.0s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              0.1s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.1s
 => [2/3] RUN ls                                                                                                                                           0.6s
 => exporting to image                                                                                                                                     0.7s
 => => exporting layers                                                                                                                                    0.2s
 => => exporting manifest sha256:2276fd9560e85aba6a75a17a80f86bbeb55dc0607bb390e569bb9a9e981b65ec                                                          0.1s
 => => exporting config sha256:01ed37ae39299f2c5c683857a647606bfbf6ef8b4b8a3fab9027bf757e69b20f                                                            0.0s
 => => exporting attestation manifest sha256:6c6d070159c4303317118f66c168652ce9bf41bc00b32f6a5e42bf3c951b4d2f                                              0.1s
 => => exporting manifest list sha256:b17c9ab15020e6c471924b27537bbb53ca96d425ba4712140ec16a1644a30564                                                     0.1s
 => => naming to docker.io/library/near:latest                                                                                                             0.0s
 => => unpacking to docker.io/library/near:latest                                                                                                          0.0s

 2 warnings found (use docker --debug to expand):
 - UndefinedVar: Usage of undefined variable '$NOPE' (did you mean $NOPEE?) (line 4)
 - WorkdirRelativePath: Relative workdir "" can have unexpected results if the base image changes (line 4)
[exit 0]
```

## `docker history near | head -6`

```text
IMAGE          CREATED        CREATED BY                                      SIZE      COMMENT
b17c9ab15020   1 second ago   EXPOSE 3000/tcp 3001/tcp 3002/tcp               0B        buildkit.dockerfile.v0
<missing>      1 second ago   WORKDIR /                                       0B        buildkit.dockerfile.v0
<missing>      1 second ago   RUN |1 NOPEE=1 /bin/sh -c ls # buildkit         4.1kB     buildkit.dockerfile.v0
<missing>      1 second ago   ARG NOPEE=1                                     0B        buildkit.dockerfile.v0
<missing>      2 weeks ago    CMD ["/bin/sh"]                                 0B        buildkit.dockerfile.v0
[exit 0]
```

## `docker build -t near -q -f Nothing .`

```text
ERROR: failed to build: failed to solve: failed to read dockerfile: open Nothing: no such file or directory
[exit 1]
```

## `docker build -q -f Middle .`

```text
Middle:3
--------------------
   1 |     FROM alpine
   2 |     RUN echo a > /a
   3 | >>> RUN false
   4 |     RUN echo b > /b
   5 |     COPY a.txt /
--------------------
ERROR: failed to build: failed to solve: process "/bin/sh -c false" did not complete successfully: exit code: 1
[exit 1]
```

## `docker build -q nowhere`

```text
ERROR: failed to build: unable to prepare context: path "nowhere" not found
[exit 1]
```

## `docker build -`

```text
(no output)
[exit 143]
```

## `docker build --progress=plain -f nodir/Dockerfile .`

```text
ERROR: failed to build: resolve : lstat nodir: no such file or directory
[exit 1]
```

## `docker build -f nodir/Dockerfile .`

```text

[+] Building 0.0s (0/0)                                                                                                                          docker:default
ERROR: failed to build: resolve : lstat nodir: no such file or directory
[exit 1]
```

## `docker build -t dup -t dup -t dup:two -f Near .`

```text

[+] Building 1.4s (6/6) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Near                                                                                                             0.0s
 => => transferring dockerfile: 93B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.1s
 => [internal] load .dockerignore                                                                                                                          0.0s
 => => transferring context: 2B                                                                                                                            0.0s
 => [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.1s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.1s
 => CACHED [2/3] RUN ls                                                                                                                                    0.0s
 => exporting to image                                                                                                                                     0.7s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:2276fd9560e85aba6a75a17a80f86bbeb55dc0607bb390e569bb9a9e981b65ec                                                          0.0s
 => => exporting config sha256:01ed37ae39299f2c5c683857a647606bfbf6ef8b4b8a3fab9027bf757e69b20f                                                            0.0s
 => => exporting attestation manifest sha256:cc32564c5779121a83cc1a58e45a802faa7fa1780894777c453a0a004b26ab2c                                              0.0s
 => => exporting manifest list sha256:6be89cdabc228b84bd162b11fed667b5e97ed4cc5ec530d805033a96097bcdb8                                                     0.1s
 => => naming to docker.io/library/dup:latest                                                                                                              0.0s
 => => unpacking to docker.io/library/dup:latest                                                                                                           0.1s
 => => naming to docker.io/library/dup:two                                                                                                                 0.0s
 => => unpacking to docker.io/library/dup:two                                                                                                              0.2s

 2 warnings found (use docker --debug to expand):
 - UndefinedVar: Usage of undefined variable '$NOPE' (did you mean $NOPEE?) (line 4)
 - WorkdirRelativePath: Relative workdir "" can have unexpected results if the base image changes (line 4)
[exit 0]
```

## `docker build --progress=plain -t dup -t dup:two -f Near .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Near
#1 transferring dockerfile: 93B 0.0s done
#1 DONE 0.1s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.1s

#3 [internal] load .dockerignore
#3 transferring context: 2B 0.0s done
#3 DONE 0.1s

#4 [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.1s done
#4 DONE 0.1s

#5 [2/3] RUN ls
#5 CACHED

#6 exporting to image
#6 exporting layers done
#6 exporting manifest sha256:2276fd9560e85aba6a75a17a80f86bbeb55dc0607bb390e569bb9a9e981b65ec done
#6 exporting config sha256:01ed37ae39299f2c5c683857a647606bfbf6ef8b4b8a3fab9027bf757e69b20f 0.0s done
#6 exporting attestation manifest sha256:afa4ad49020835cf7192caea5b0e77c91818e18fa8bbb50a125726dfd08c40d1
#6 exporting attestation manifest sha256:afa4ad49020835cf7192caea5b0e77c91818e18fa8bbb50a125726dfd08c40d1 0.1s done
#6 exporting manifest list sha256:9ac2e042fab1de12e27b842ff4bf6fdba7ffc40fe5f05e594172e0727589fa26
#6 exporting manifest list sha256:9ac2e042fab1de12e27b842ff4bf6fdba7ffc40fe5f05e594172e0727589fa26 0.1s done
#6 naming to docker.io/library/dup:latest 0.0s done
#6 unpacking to docker.io/library/dup:latest 0.0s done
#6 naming to docker.io/library/dup:two done
#6 unpacking to docker.io/library/dup:two 0.0s done
#6 DONE 0.5s

 2 warnings found (use docker --debug to expand):
 - UndefinedVar: Usage of undefined variable '$NOPE' (did you mean $NOPEE?) (line 4)
 - WorkdirRelativePath: Relative workdir "" can have unexpected results if the base image changes (line 4)
[exit 0]
```

## `docker build -q --target "" -f Near .`

```text
sha256:f1e4b5b7febe7e15cddf81b77011e0f040300b38fdb8f2b0a23a455f139a5f47
[exit 0]
```

## `docker build -q --build-arg NOTHING -f Near .`

```text
sha256:c8d5b06d8535478156be14409f2bf29bc11ec38ecf50d27c82578ea8457c12ec
[exit 0]
```

## `docker build -q --build-arg UNUSED=1 -f Near .`

```text
sha256:7d3f79c0382a2ee93d00385caadc1551eeab0078022a5e5a10d10d47ce699727
[exit 0]
```

## `docker build --build-arg UNUSED=1 -f Near .`

```text

[+] Building 2.3s (6/6) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Near                                                                                                             0.1s
 => => transferring dockerfile: 93B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.1s
 => [internal] load .dockerignore                                                                                                                          0.1s
 => => transferring context: 2B                                                                                                                            0.0s
 => [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.2s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.1s
 => CACHED [2/3] RUN ls                                                                                                                                    0.0s
 => exporting to image                                                                                                                                     1.3s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:2276fd9560e85aba6a75a17a80f86bbeb55dc0607bb390e569bb9a9e981b65ec                                                          0.0s
 => => exporting config sha256:01ed37ae39299f2c5c683857a647606bfbf6ef8b4b8a3fab9027bf757e69b20f                                                            0.0s
 => => exporting attestation manifest sha256:04b4022c11481b0f7d67795adfda6712afa5c99fb7f748ef9e24df6a3127b442                                              0.8s
 => => exporting manifest list sha256:bac881c0ea14ecfd0a476033b44ed47071763180ae666d3d0f0e5c70a5cddc70                                                     0.2s
 => => naming to moby-dangling@sha256:bac881c0ea14ecfd0a476033b44ed47071763180ae666d3d0f0e5c70a5cddc70                                                     0.0s
 => => unpacking to moby-dangling@sha256:bac881c0ea14ecfd0a476033b44ed47071763180ae666d3d0f0e5c70a5cddc70                                                  0.1s

 2 warnings found (use docker --debug to expand):
 - UndefinedVar: Usage of undefined variable '$NOPE' (did you mean $NOPEE?) (line 4)
 - WorkdirRelativePath: Relative workdir "" can have unexpected results if the base image changes (line 4)
[exit 0]
```

## `printf 'FROM alpine\nRUN echo $HOME ${NOPE} ${NOPE:-x} "$NOPE"\nRUN sleep 2 && echo one && echo two >&2\n' > Names; docker build -f Names .`

```text

[+] Building 7.6s (7/7) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Names                                                                                                            0.1s
 => => transferring dockerfile: 126B                                                                                                                       0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.2s
 => [internal] load .dockerignore                                                                                                                          0.1s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              0.2s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.1s
 => [2/3] RUN echo $HOME ${NOPE} ${NOPE:-x} "$NOPE"                                                                                                        1.2s
 => [3/3] RUN sleep 2 && echo one && echo two >&2                                                                                                          3.4s
 => exporting to image                                                                                                                                     1.4s
 => => exporting layers                                                                                                                                    0.5s
 => => exporting manifest sha256:163c3aa688b15b6a487bb4300a65d1a48af9996c97e6bd92c223e47273e21b44                                                          0.1s
 => => exporting config sha256:2585ea023959fc59a4ca5cdf07eb38940ae18ad3299817996478acb9f35bf254                                                            0.1s
 => => exporting attestation manifest sha256:4b7a502e9c9dadee1dcfde771ef02af9ac83f7d12684c5ae6fc4c2873a3d77a2                                              0.1s
 => => exporting manifest list sha256:8f3813771aa10cc86c07aa0fbf1620746b219b597704f459c5e22019009f0a5e                                                     0.4s
 => => naming to moby-dangling@sha256:8f3813771aa10cc86c07aa0fbf1620746b219b597704f459c5e22019009f0a5e                                                     0.0s
 => => unpacking to moby-dangling@sha256:8f3813771aa10cc86c07aa0fbf1620746b219b597704f459c5e22019009f0a5e                                                  0.1s
[exit 0]
```

## `docker build --no-cache --progress=plain -f Names .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Names
#1 transferring dockerfile: 126B 0.0s done
#1 DONE 0.1s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.1s

#3 [internal] load .dockerignore
#3 transferring context: 2B 0.0s done
#3 DONE 0.0s

#4 [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.1s done
#4 CACHED

#5 [2/3] RUN echo $HOME ${NOPE} ${NOPE:-x} "$NOPE"
#5 2.219 /root x
#5 DONE 2.4s

#6 [3/3] RUN sleep 2 && echo one && echo two >&2
#6 3.004 one
#6 3.006 two
#6 DONE 3.1s

#7 exporting to image
#7 exporting layers
#7 exporting layers 0.5s done
#7 exporting manifest sha256:56ab00b3d6dcce316266877a5441ae1bc45a7284ffaae8e1a0039dd2cbf4e000
#7 exporting manifest sha256:56ab00b3d6dcce316266877a5441ae1bc45a7284ffaae8e1a0039dd2cbf4e000 0.1s done
#7 exporting config sha256:3b1049acf85a1a5aeb7b8beec5c3f87df17ca6951302f24ac346056179a25da9 0.1s done
#7 exporting attestation manifest sha256:414d0f412b16f70f273d8a831103d31db8c16f63dcda75add702c4887a2ac2d0 0.1s done
#7 exporting manifest list sha256:6315c5641f995896912120fc1487b26dcb4c3a20972f0c4bd47c918535a0f52a
#7 exporting manifest list sha256:6315c5641f995896912120fc1487b26dcb4c3a20972f0c4bd47c918535a0f52a 0.1s done
#7 naming to moby-dangling@sha256:6315c5641f995896912120fc1487b26dcb4c3a20972f0c4bd47c918535a0f52a 0.0s done
#7 unpacking to moby-dangling@sha256:6315c5641f995896912120fc1487b26dcb4c3a20972f0c4bd47c918535a0f52a
#7 unpacking to moby-dangling@sha256:6315c5641f995896912120fc1487b26dcb4c3a20972f0c4bd47c918535a0f52a 0.1s done
#7 DONE 1.1s
[exit 0]
```

## `docker build --progress=plain -f Cancel .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Cancel
#1 transferring dockerfile: 89B 0.0s done
#1 DONE 0.1s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.7s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.0s

#4 [1/4] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.9s done
#4 CACHED

#5 [2/4] RUN echo first
#5 1.419 first
#5 DONE 1.6s

#6 [3/4] RUN sleep 31
^C#6 CANCELED
ERROR: failed to build: failed to solve: Canceled: context canceled
[exit 130]
```

## `docker build -f Cancel .`

```text
^C
[+] Building 6.2s (6/7)                                                                                                                          docker:default
 => [internal] load build definition from Cancel                                                                                                           0.1s
 => => transferring dockerfile: 89B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.1s
 => [internal] load .dockerignore                                                                                                                          0.1s
 => => transferring context: 2B                                                                                                                            0.0s
 => [1/4] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.1s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.1s
 => CACHED [2/4] RUN echo first                                                                                                                            0.0s
 => CANCELED [3/4] RUN sleep 31                                                                                                                            5.8s
ERROR: failed to build: failed to solve: Canceled: context canceled
[exit 130]
```

## `docker build -q -f Cancel .`

```text
^CERROR: failed to build: failed to solve: Canceled: context canceled
[exit 130]
```
