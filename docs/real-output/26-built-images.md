# Real output: Images you built yourself

Recorded on 2 January 2027 with Docker client and engine 29.10.2 and buildx, in a separate engine that was made only for this. The terminal was 160 columns wide. Read [README.md](README.md) first for the known oddities. The times depend on the computer. `ENTRYPOINT` and `CMD`, ports, health checks, `docker commit`, `save` and `load`, building again with the same tag, and the build cache in `docker system df` and the prune commands.

## The files

`entry/Cmdshell`:

```text
FROM alpine
CMD echo "$HOME"
```

`entry/Echo`:

```text
FROM alpine
ENTRYPOINT ["echo", "hi"]
CMD ["there"]
```

`entry/Full`:

```text
FROM alpine
ENV COLOR=blue SIZE="very large"
WORKDIR /srv
RUN adduser -D app
USER app
LABEL team=web "a b"=c
VOLUME /data
STOPSIGNAL SIGINT
SHELL ["/bin/sh", "-ec"]
CMD env
```

`entry/Nocmd`:

```text
FROM scratch
COPY Echo /
```

`entry/Ports`:

```text
FROM nginx:alpine
EXPOSE 8080 53/udp
```

`entry/Shellform`:

```text
FROM alpine
ENTRYPOINT echo hi
CMD ["there"]
```

`health/Bad`:

```text
FROM alpine
HEALTHCHECK --interval=2s --retries=2 --start-period=1s CMD echo broken; exit 1
CMD ["sleep", "300"]
```

`health/Good`:

```text
FROM alpine
HEALTHCHECK --interval=3s --timeout=2s --retries=2 CMD true
CMD ["sleep", "300"]
```

`health/Off`:

```text
FROM health:good
HEALTHCHECK NONE
```

`more/CopyUser`:

```text
FROM node:24-alpine
WORKDIR /app
COPY --chown=node:node a.txt .
USER node
RUN ls -l
```

`more/RelWork`:

```text
FROM alpine
WORKDIR /a
WORKDIR b
RUN pwd
```

`more/CopyDir`:

```text
FROM alpine
COPY src /app/src
COPY src/ /app/other/
COPY a.txt src/b.txt /app/
RUN ls -lR /app
```

`more/CopyRename`:

```text
FROM alpine
COPY a.txt /etc/new.txt
RUN cat /etc/new.txt
```

`more/CopyOver`:

```text
FROM alpine
COPY src a.txt
RUN ls -l / /a.txt
```

`more/CmdMissing`:

```text
FROM alpine
CMD ["nope"]
```

`more/Node20`:

```text
FROM alpine
RUN sleep 30
```

`more/NpmCmd`:

```text
FROM node:24-alpine
WORKDIR /app
COPY . .
CMD ["npm", "start"]
```

`more/ShellNode`:

```text
FROM node:24-alpine
WORKDIR /app
COPY server.js .
CMD node server.js
```

## `docker build -q -t echo -f Echo .`

```text
sha256:11fb6cb21c0d4f641b6b537d4367c8b27a20a90b92183b5a3732b08786d3ea56
[exit 0]
```

## `docker run --rm echo`

```text
hi there
[exit 0]
```

## `docker run --rm echo you all`

```text
hi you all
[exit 0]
```

## `docker run --rm --entrypoint ls echo /etc/apk`

```text
arch
keys
protected_paths.d
repositories
world
[exit 0]
```

## `docker run --rm --entrypoint ls echo`

```text
bin
dev
etc
home
lib
media
mnt
opt
proc
root
run
sbin
srv
sys
tmp
usr
var
[exit 0]
```

## `docker run --rm --entrypoint "" echo`

```text
docker: Error response from daemon: no command specified

Run 'docker run --help' for more information
[exit 125]
```

## `docker run --rm --entrypoint "" echo pwd`

```text
/
[exit 0]
```

## `docker run --rm --entrypoint nope echo`

```text
docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "nope": executable file not found in $PATH

Run 'docker run --help' for more information
[exit 127]
```

## `docker run -d --name ent --entrypoint sleep echo 100`

```text
69001196aa653f0560d392970d2e0d707c20ad4195947cbb5a5fee50e150fbd8
[exit 0]
```

## `docker ps --no-trunc --filter name=ent`

```text
CONTAINER ID                                                       IMAGE     COMMAND                            CREATED         STATUS         PORTS      NAMES
69001196aa653f0560d392970d2e0d707c20ad4195947cbb5a5fee50e150fbd8   echo      "sleep 100"                        4 seconds ago   Up 2 seconds              ent
1d6b485befa1e4230e6d2ca71fd4daa16ad87f5c65682cc9f60db9e69cc6555f   hello     "docker-entrypoint.sh npm start"   7 minutes ago   Up 7 minutes   3000/tcp   peaceful_roentgen
[exit 0]
```

## `docker inspect ent --format '{{json .Config.Entrypoint}} {{json .Config.Cmd}} {{json .Path}} {{json .Args}}'`

```text
["sleep"] ["100"] "sleep" ["100"]
[exit 0]
```

## `docker build -q -t shellform -f Shellform .`

```text
sha256:7f4d235b2121f3e6d6582cb4ee2e9035bcba7ad169e5170eaa2cb2702f06953e
[exit 0]
```

## `docker run --rm shellform a b`

```text
hi
[exit 0]
```

## `docker run -d --name shf shellform`

```text
58e0597ad2925d0e9a5eedd4dfb0f95cddca65de8f8ee54e667ea0f64391858a
[exit 0]
```

## `docker ps -a --no-trunc --filter name=shf`

```text
CONTAINER ID                                                       IMAGE       COMMAND                        CREATED         STATUS                    PORTS     NAMES
58e0597ad2925d0e9a5eedd4dfb0f95cddca65de8f8ee54e667ea0f64391858a   shellform   "/bin/sh -c 'echo hi' there"   3 seconds ago   Exited (0) 1 second ago             shf
[exit 0]
```

## `docker build -q -t cmdshell -f Cmdshell .`

```text
sha256:90aee2ab6bf078aaf1e759ed3a3398cb979ee9294aa067616b352a0220f5b4c9
[exit 0]
```

## `docker run --name cs cmdshell`

```text
/root
[exit 0]
```

## `docker ps -a --no-trunc --filter name=cs`

```text
CONTAINER ID                                                       IMAGE      COMMAND                         CREATED         STATUS                    PORTS     NAMES
8b52d06f8ccca3876e5065d0262c77ebac84e1c4de990d7a4454427c3a309527   cmdshell   "/bin/sh -c 'echo \"$HOME\"'"   6 seconds ago   Exited (0) 1 second ago             cs
[exit 0]
```

## `docker build -q -t nocmd -f Nocmd .`

```text
sha256:2b7f31f5196a9ca357977fb5cb25ab32ac811f6454ed26dfcd145d5242532e72
[exit 0]
```

## `docker run nocmd`

```text
docker: Error response from daemon: no command specified

Run 'docker run --help' for more information
[exit 125]
```

## `docker run nocmd ls`

```text
docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "ls": executable file not found in $PATH

Run 'docker run --help' for more information
[exit 127]
```

## `docker build -q -t ports -f Ports .`

```text
sha256:5dc050ef4bf4a14959579fcfd7b38743a00c843664bb1b9f366e020721a24764
[exit 0]
```

## `docker run -d -P --name pp ports`

```text
b34ab5c051a427f165db87cb54d2df012a65534a60f72227eb24cb59ad08fe7e
[exit 0]
```

## `docker ps --filter name=pp`

```text
CONTAINER ID   IMAGE     COMMAND                  CREATED         STATUS         PORTS                                                                                                                                 NAMES
b34ab5c051a4   ports     "/docker-entrypoint.…"   5 seconds ago   Up 4 seconds   0.0.0.0:32768->53/udp, [::]:32768->53/udp, 0.0.0.0:32768->80/tcp, [::]:32768->80/tcp, 0.0.0.0:32769->8080/tcp, [::]:32769->8080/tcp   pp
[exit 0]
```

## `docker port pp`

```text
53/udp -> 0.0.0.0:32768
53/udp -> [::]:32768
80/tcp -> 0.0.0.0:32768
80/tcp -> [::]:32768
8080/tcp -> 0.0.0.0:32769
8080/tcp -> [::]:32769
[exit 0]
```

## `docker build -t full -f Full .`

```text

[+] Building 18.3s (7/7) FINISHED                                                                                                                docker:default
 => [internal] load build definition from Full                                                                                                             0.6s
 => => transferring dockerfile: 206B                                                                                                                       0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           1.1s
 => [internal] load .dockerignore                                                                                                                          0.2s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              0.9s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.7s
 => [2/3] WORKDIR /srv                                                                                                                                     0.7s
 => [3/3] RUN adduser -D app                                                                                                                               3.6s
 => exporting to image                                                                                                                                     7.9s
 => => exporting layers                                                                                                                                    4.8s
 => => exporting manifest sha256:dc5bbaca6b7afe697603c0df60d6d924ebd3fd9333475065d777a4ec225ada4b                                                          0.3s
 => => exporting config sha256:c6d41179d6cc4b1469c7eb94f03eec7db051c984974dea5c3883355073494d1e                                                            0.3s
 => => exporting attestation manifest sha256:0f2bad4abf071461b0f235008a13046b4daf375165bf8dc568bee8e59172f394                                              0.6s
 => => exporting manifest list sha256:95c68ec8926ace107c017479189c3680b3f6eef9d088c666f9ed7f028b36679f                                                     0.6s
 => => naming to docker.io/library/full:latest                                                                                                             0.0s
 => => unpacking to docker.io/library/full:latest                                                                                                          0.4s
[exit 0]
```

## `docker history full`

```text
IMAGE          CREATED          CREATED BY                                      SIZE      COMMENT
95c68ec8926a   14 seconds ago   CMD ["/bin/sh" "-ec" "env"]                     0B        buildkit.dockerfile.v0
<missing>      14 seconds ago   SHELL [/bin/sh -ec]                             0B        buildkit.dockerfile.v0
<missing>      14 seconds ago   STOPSIGNAL SIGINT                               0B        buildkit.dockerfile.v0
<missing>      14 seconds ago   VOLUME [/data]                                  0B        buildkit.dockerfile.v0
<missing>      14 seconds ago   LABEL team=web a b=c                            0B        buildkit.dockerfile.v0
<missing>      14 seconds ago   USER app                                        0B        buildkit.dockerfile.v0
<missing>      14 seconds ago   RUN /bin/sh -c adduser -D app # buildkit        41kB      buildkit.dockerfile.v0
<missing>      18 seconds ago   WORKDIR /srv                                    4.1kB     buildkit.dockerfile.v0
<missing>      18 seconds ago   ENV COLOR=blue SIZE=very large                  0B        buildkit.dockerfile.v0
<missing>      2 weeks ago      CMD ["/bin/sh"]                                 0B        buildkit.dockerfile.v0
<missing>      2 weeks ago      ADD alpine-minirootfs-3.25.1-x86_64.tar.gz /…   9.12MB    buildkit.dockerfile.v0
[exit 0]
```

## `docker history --no-trunc full`

```text
IMAGE                                                                     CREATED          CREATED BY                                                SIZE      COMMENT
sha256:95c68ec8926ace107c017479189c3680b3f6eef9d088c666f9ed7f028b36679f   16 seconds ago   CMD ["/bin/sh" "-ec" "env"]                               0B        buildkit.dockerfile.v0
<missing>                                                                 16 seconds ago   SHELL [/bin/sh -ec]                                       0B        buildkit.dockerfile.v0
<missing>                                                                 16 seconds ago   STOPSIGNAL SIGINT                                         0B        buildkit.dockerfile.v0
<missing>                                                                 16 seconds ago   VOLUME [/data]                                            0B        buildkit.dockerfile.v0
<missing>                                                                 16 seconds ago   LABEL team=web a b=c                                      0B        buildkit.dockerfile.v0
<missing>                                                                 16 seconds ago   USER app                                                  0B        buildkit.dockerfile.v0
<missing>                                                                 16 seconds ago   RUN /bin/sh -c adduser -D app # buildkit                  41kB      buildkit.dockerfile.v0
<missing>                                                                 20 seconds ago   WORKDIR /srv                                              4.1kB     buildkit.dockerfile.v0
<missing>                                                                 20 seconds ago   ENV COLOR=blue SIZE=very large                            0B        buildkit.dockerfile.v0
<missing>                                                                 2 weeks ago      CMD ["/bin/sh"]                                           0B        buildkit.dockerfile.v0
<missing>                                                                 2 weeks ago      ADD alpine-minirootfs-3.25.1-x86_64.tar.gz / # buildkit   9.12MB    buildkit.dockerfile.v0
[exit 0]
```

## `docker run --name fl full`

```text
HOSTNAME=00c42428f6e9
SIZE=very large
SHLVL=1
HOME=/home/app
COLOR=blue
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
PWD=/srv
[exit 0]
```

## `docker run --rm full pwd`

```text
/srv
[exit 0]
```

## `docker run --rm full id`

```text
uid=1000(app) gid=1000(app) groups=1000(app)
[exit 0]
```

## `docker image inspect full --format '{{json .Config}}'`

```text
{"User":"app","Env":["PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin","COLOR=blue","SIZE=very large"],"Cmd":["/bin/sh","-ec","env"],"Volumes":{"/data":{}},"WorkingDir":"/srv","Labels":{"a b":"c","team":"web"},"StopSignal":"SIGINT","ArgsEscaped":true,"Shell":["/bin/sh","-ec"]}
[exit 0]
```

## `docker inspect fl --format '{{json .Config}}'`

```text
{"Hostname":"00c42428f6e9","Domainname":"","User":"app","AttachStdin":false,"AttachStdout":true,"AttachStderr":true,"Tty":false,"OpenStdin":false,"StdinOnce":false,"Env":["PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin","COLOR=blue","SIZE=very large"],"Cmd":["/bin/sh","-ec","env"],"Image":"full","Volumes":{"/data":{}},"WorkingDir":"/srv","Entrypoint":null,"Labels":{"a b":"c","team":"web"},"StopSignal":"SIGINT"}
[exit 0]
```

## `docker volume ls`

```text
DRIVER    VOLUME NAME
local     bfe22b4ca014a80b69d608c4b3b0882d28ad3c4450e2d395a83f3bd08ab0e1ed
[exit 0]
```

## `docker build -t health:good -f Good .`

```text

[+] Building 8.0s (5/5) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from Good                                                                                                             0.9s
 => => transferring dockerfile: 124B                                                                                                                       0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.4s
 => [internal] load .dockerignore                                                                                                                          0.6s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/1] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              0.8s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.7s
 => exporting to image                                                                                                                                     3.0s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:8e5d59ab98f3d12499cfed5cb08126799a00edbdf2d0397bec6f861070d07aba                                                          1.4s
 => => exporting config sha256:7f3348aeeac9590e3f928903502a536b913049dc81eaf1e11b32828e37434e84                                                            0.3s
 => => exporting attestation manifest sha256:1c113d2af8b4bd655f69551caeac017c32c6219a5f81c0edddefcaa13064c373                                              0.3s
 => => exporting manifest list sha256:2c6642b35adc9d99ac1bb8206a425f794ede21ef56259c8319453f71bac7f12d                                                     0.4s
 => => naming to docker.io/library/health:good                                                                                                             0.1s
 => => unpacking to docker.io/library/health:good                                                                                                          0.1s
[exit 0]
```

## `docker run -d --name hg health:good; docker ps --filter name=hg; sleep 5; docker ps --filter name=hg`

```text
c78778964eacf77a6f78fb125519c81d0cdf9b66798e3d5b377527eead427c9d
CONTAINER ID   IMAGE         COMMAND       CREATED         STATUS                           PORTS     NAMES
c78778964eac   health:good   "sleep 300"   4 seconds ago   Up 1 second (health: starting)             hg
CONTAINER ID   IMAGE         COMMAND       CREATED         STATUS                   PORTS     NAMES
c78778964eac   health:good   "sleep 300"   9 seconds ago   Up 6 seconds (healthy)             hg
[exit 0]
```

## `docker inspect hg --format '{{json .State.Health}}'`

```text
{"Status":"healthy","FailingStreak":0,"Log":[{"Start":"2027-01-02T00:54:46.021364639Z","End":"2027-01-02T00:54:46.407859273Z","ExitCode":0,"Output":""}]}
[exit 0]
```

## `docker inspect hg --format '{{json .Config.Healthcheck}}'`

```text
{"Test":["CMD-SHELL","true"],"Interval":3000000000,"Timeout":2000000000,"Retries":2}
[exit 0]
```

## `docker build -q -t health:bad -f Bad .`

```text
sha256:e92f514267861d6371713f377894d04a9465bf9c3b8917ccc3114b484fb10306
[exit 0]
```

## `docker run -d --name hb health:bad; docker ps --filter name=hb; sleep 9; docker ps --filter name=hb`

```text
1bb21c0344f73062554db68c228eee6bc011451cb3c29b0d6584e166a73cd311
CONTAINER ID   IMAGE        COMMAND       CREATED        STATUS                                     PORTS     NAMES
1bb21c0344f7   health:bad   "sleep 300"   1 second ago   Up Less than a second (health: starting)             hb
CONTAINER ID   IMAGE        COMMAND       CREATED          STATUS                      PORTS     NAMES
1bb21c0344f7   health:bad   "sleep 300"   10 seconds ago   Up 10 seconds (unhealthy)             hb
[exit 0]
```

## `docker inspect hb --format '{{json .State.Health}}'`

```text
{"Status":"unhealthy","FailingStreak":5,"Log":[{"Start":"2027-01-02T00:54:53.767143935Z","End":"2027-01-02T00:54:53.941589752Z","ExitCode":1,"Output":"broken\n"},{"Start":"2027-01-02T00:54:55.943053774Z","End":"2027-01-02T00:54:56.147740023Z","ExitCode":1,"Output":"broken\n"},{"Start":"2027-01-02T00:54:58.151317977Z","End":"2027-01-02T00:54:58.314478807Z","ExitCode":1,"Output":"broken\n"},{"Start":"2027-01-02T00:55:00.315542226Z","End":"2027-01-02T00:55:00.504477323Z","ExitCode":1,"Output":"broken\n"},{"Start":"2027-01-02T00:55:02.509854874Z","End":"2027-01-02T00:55:04.577049323Z","ExitCode":1,"Output":"broken\n"}]}
[exit 0]
```

## `docker ps --filter health=unhealthy`

```text
CONTAINER ID   IMAGE        COMMAND       CREATED          STATUS                      PORTS     NAMES
1bb21c0344f7   health:bad   "sleep 300"   19 seconds ago   Up 18 seconds (unhealthy)             hb
[exit 0]
```

## `docker stop -t 1 hg; docker ps -a --filter name=hg`

```text
hg
CONTAINER ID   IMAGE         COMMAND       CREATED          STATUS                                PORTS     NAMES
c78778964eac   health:good   "sleep 300"   36 seconds ago   Exited (137) Less than a second ago             hg
[exit 0]
```

## `docker run -d --name hn --no-healthcheck health:good; docker ps --filter name=hn`

```text
71b4ae9b6c5a0111200fa21218ea521d6e02c3ea311d1f8fc449271ca47735fc
CONTAINER ID   IMAGE         COMMAND       CREATED         STATUS         PORTS     NAMES
71b4ae9b6c5a   health:good   "sleep 300"   3 seconds ago   Up 2 seconds             hn
[exit 0]
```

## `docker build -q -t health:off -f Off .; docker image inspect health:off --format '{{json .Config.Healthcheck}}'`

```text
sha256:0bcd69dea54107d962a0ed2e2217d3957dae45dc20de0e60222e4f0c4c695a8a
{"Test":["NONE"]}
[exit 0]
```

## `docker rm -f hb hn hg ent pp`

```text
hb
hn
hg
ent
pp
[exit 0]
```

## `docker commit --help`

```text
Usage:  docker commit [OPTIONS] CONTAINER [REPOSITORY[:TAG]]

Create a new image from a container's changes

Aliases:
  docker container commit, docker commit

Options:
  -a, --author string    Author (e.g., "John Hannibal Smith <hannibal@a-team.com>")
  -c, --change list      Apply Dockerfile instruction to the created image
  -m, --message string   Commit message
      --no-pause         Disable pausing container during commit
[exit 0]
```

## `docker save --help`

```text
Usage:  docker save [OPTIONS] IMAGE [IMAGE...]

Save one or more images to a tar archive (streamed to STDOUT by default)

Aliases:
  docker image save, docker save

Options:
  -o, --output string      Write to a file, instead of STDOUT
      --platform strings   Save only the given platform(s). Formatted as a comma-separated list of "os[/arch[/variant]]" (e.g., "linux/amd64,linux/arm64/v8")
[exit 0]
```

## `docker load --help`

```text
Usage:  docker load [OPTIONS]

Load an image from a tar archive or STDIN

Aliases:
  docker image load, docker load

Options:
  -i, --input string       Read from tar archive file, instead of STDIN
      --platform strings   Load only the given platform(s). Formatted as a comma-separated list of "os[/arch[/variant]]" (e.g., "linux/amd64,linux/arm64/v8").
  -q, --quiet              Suppress the load output
[exit 0]
```

## `docker build --help`

```text
Usage:  docker buildx build [OPTIONS] PATH | URL | -

Start a build

Aliases:
  docker build, docker builder build, docker image build, docker buildx b

Options:
      --add-host strings              Add a custom host-to-IP mapping (format: "host:ip")
      --allow stringArray             Allow extra privileged entitlement (e.g., "network.host", "security.insecure", "device", "buildx.local.delete")
      --annotation stringArray        Add annotation to the image
      --attest stringArray            Attestation parameters (format: "type=sbom,generator=image")
      --build-arg stringArray         Set build-time variables
      --build-context stringArray     Additional build contexts (e.g., name=path)
      --builder string                Override the configured builder instance (default "default")
      --cache-from stringArray        External cache sources (e.g., "user/app:cache", "type=local,src=path/to/dir")
      --cache-to stringArray          Cache export destinations (e.g., "user/app:cache", "type=local,dest=path/to/dir")
      --call string                   Set method for evaluating build ("check", "outline", "targets") (default "build")
      --cgroup-parent string          Set the parent cgroup for the "RUN" instructions during build
      --check                         Shorthand for "--call=check"
  -D, --debug                         Enable debug logging
  -f, --file string                   Name of the Dockerfile (default: "PATH/Dockerfile")
      --iidfile string                Write the image ID to a file
      --label stringArray             Set metadata for an image
      --load                          Shorthand for "--output=type=docker"
      --metadata-file string          Write build result metadata to a file
      --network string                Set the networking mode for the "RUN" instructions during build (default "default")
      --no-cache                      Do not use cache when building the image
      --no-cache-filter stringArray   Do not cache specified stages
  -o, --output stringArray            Output destination (format: "type=local,dest=path")
      --platform stringArray          Set target platform for build
      --policy stringArray            Policy configuration (format:
                                      "filename=path[,filename=path][,reset=true|false][,disabled=true|false][,strict=true|false][,log-level=level]")
      --progress string               Set type of progress output ("auto", "none",  "plain", "quiet", "rawjson", "tty"). Use plain to show container
                                      output (default "auto")
      --provenance string             Shorthand for "--attest=type=provenance"
      --pull                          Always attempt to pull all referenced images
      --push                          Shorthand for "--output=type=registry,unpack=false"
  -q, --quiet                         Suppress the build output and print image ID on success
      --resource stringArray          Resource limits for build containers (format: "memory=2g", "cpu-quota=50000")
      --sbom string                   Shorthand for "--attest=type=sbom"
      --secret stringArray            Secret to expose to the build (format: "id=mysecret[,src=/local/secret]")
      --shm-size bytes                Shared memory size for build containers
      --ssh stringArray               SSH agent socket or keys to expose to the build (format: "default|<id>[=<socket>|<key>[,<key>]]")
  -t, --tag stringArray               Image identifier (format: "[registry/]repository[:tag]")
      --target string                 Set the target build stage to build
      --ulimit ulimit                 Ulimit options (default [])
[exit 0]
```

## `docker buildx build --help`

```text
Usage:  docker buildx build [OPTIONS] PATH | URL | -

Start a build

Aliases:
  docker build, docker builder build, docker image build, docker buildx b

Options:
      --add-host strings              Add a custom host-to-IP mapping (format: "host:ip")
      --allow stringArray             Allow extra privileged entitlement (e.g., "network.host", "security.insecure", "device", "buildx.local.delete")
      --annotation stringArray        Add annotation to the image
      --attest stringArray            Attestation parameters (format: "type=sbom,generator=image")
      --build-arg stringArray         Set build-time variables
      --build-context stringArray     Additional build contexts (e.g., name=path)
      --builder string                Override the configured builder instance
      --cache-from stringArray        External cache sources (e.g., "user/app:cache", "type=local,src=path/to/dir")
      --cache-to stringArray          Cache export destinations (e.g., "user/app:cache", "type=local,dest=path/to/dir")
      --call string                   Set method for evaluating build ("check", "outline", "targets") (default "build")
      --cgroup-parent string          Set the parent cgroup for the "RUN" instructions during build
      --check                         Shorthand for "--call=check"
  -D, --debug                         Enable debug logging
  -f, --file string                   Name of the Dockerfile (default: "PATH/Dockerfile")
      --iidfile string                Write the image ID to a file
      --label stringArray             Set metadata for an image
      --load                          Shorthand for "--output=type=docker"
      --metadata-file string          Write build result metadata to a file
      --network string                Set the networking mode for the "RUN" instructions during build (default "default")
      --no-cache                      Do not use cache when building the image
      --no-cache-filter stringArray   Do not cache specified stages
  -o, --output stringArray            Output destination (format: "type=local,dest=path")
      --platform stringArray          Set target platform for build
      --policy stringArray            Policy configuration (format:
                                      "filename=path[,filename=path][,reset=true|false][,disabled=true|false][,strict=true|false][,log-level=level]")
      --progress string               Set type of progress output ("auto", "none",  "plain", "quiet", "rawjson", "tty"). Use plain to show container
                                      output (default "auto")
      --provenance string             Shorthand for "--attest=type=provenance"
      --pull                          Always attempt to pull all referenced images
      --push                          Shorthand for "--output=type=registry,unpack=false"
  -q, --quiet                         Suppress the build output and print image ID on success
      --resource stringArray          Resource limits for build containers (format: "memory=2g", "cpu-quota=50000")
      --sbom string                   Shorthand for "--attest=type=sbom"
      --secret stringArray            Secret to expose to the build (format: "id=mysecret[,src=/local/secret]")
      --shm-size bytes                Shared memory size for build containers
      --ssh stringArray               SSH agent socket or keys to expose to the build (format: "default|<id>[=<socket>|<key>[,<key>]]")
  -t, --tag stringArray               Image identifier (format: "[registry/]repository[:tag]")
      --target string                 Set the target build stage to build
      --ulimit ulimit                 Ulimit options (default [])
[exit 0]
```

## `docker buildx --help`

```text
Usage:  docker buildx [OPTIONS] COMMAND

Extended build capabilities with BuildKit

Options:
      --builder string   Override the configured builder instance
  -D, --debug            Enable debug logging

Management Commands:
  dap         Start debug adapter protocol compatible debugger
  history     Commands to work on build records
  imagetools  Commands to work on images in registry
  policy      Commands for working with build policies
  replay      Replay a build from its provenance (EXPERIMENTAL)

Commands:
  bake        Build from a file
  build       Start a build
  create      Create a new builder instance
  dial-stdio  Proxy current stdio streams to builder instance
  du          Disk usage
  inspect     Inspect current builder instance
  ls          List builder instances
  prune       Remove build cache
  rm          Remove one or more builder instances
  stop        Stop builder instance
  use         Set the current builder instance
  version     Show buildx version information

Run 'docker buildx COMMAND --help' for more information on a command.

Experimental commands and flags are hidden. Set BUILDX_EXPERIMENTAL=1 to show them.
[exit 0]
```

## `docker builder --help`

```text
Usage:  docker buildx [OPTIONS] COMMAND

Extended build capabilities with BuildKit

Options:
      --builder string   Override the configured builder instance (default "default")
  -D, --debug            Enable debug logging

Management Commands:
  dap         Start debug adapter protocol compatible debugger
  history     Commands to work on build records
  imagetools  Commands to work on images in registry
  policy      Commands for working with build policies
  replay      Replay a build from its provenance (EXPERIMENTAL)

Commands:
  bake        Build from a file
  build       Start a build
  create      Create a new builder instance
  dial-stdio  Proxy current stdio streams to builder instance
  du          Disk usage
  inspect     Inspect current builder instance
  ls          List builder instances
  prune       Remove build cache
  rm          Remove one or more builder instances
  stop        Stop builder instance
  use         Set the current builder instance
  version     Show buildx version information

Run 'docker buildx COMMAND --help' for more information on a command.

Experimental commands and flags are hidden. Set BUILDX_EXPERIMENTAL=1 to show them.
[exit 0]
```

## `docker builder prune --help`

```text
Usage:  docker buildx prune

Remove build cache

Options:
  -a, --all                    Include internal/frontend images
      --builder string         Override the configured builder instance (default "default")
  -D, --debug                  Enable debug logging
      --filter filter          Provide filter values
  -f, --force                  Do not prompt for confirmation
      --max-used-space bytes   Maximum amount of disk space allowed to keep for cache
      --min-free-space bytes   Target amount of free disk space after pruning
      --reserved-space bytes   Amount of disk space always allowed to keep for cache
      --timeout duration       Override the default timeout for loading builder status (default 20s)
      --verbose                Provide a more verbose output
[exit 0]
```

## `docker run -d --name c1 alpine sleep 1000`

```text
fd14ff2f3d8f05e5309c51dd4d6778308c9a5815eb43334ce645395b59e5690f
[exit 0]
```

## `docker exec c1 sh -c 'echo note > /note.txt'`

```text
(no output)
[exit 0]
```

## `docker commit c1`

```text
sha256:df7ec0092c1ee47cc460fa2c86db622168e8ea74556a195017d1814431fbe9bf
[exit 0]
```

## `docker commit -m "Add a note" -a "Ann" c1 noted:1.0`

```text
sha256:41c10360ece634c99dbf6125c4b7a5480d64b9ea90e1a00d800038dd7fb7621e
[exit 0]
```

## `docker commit c1 BAD`

```text
invalid reference format: repository name (library/BAD) must be lowercase
[exit 1]
```

## `docker commit nope x`

```text
Error response from daemon: No such container: nope
[exit 1]
```

## `docker commit`

```text
docker: 'docker commit' requires at least 1 and at most 2 arguments

Usage:  docker commit [OPTIONS] CONTAINER [REPOSITORY[:TAG]]

Run 'docker commit --help' for more information
[exit 1]
```

## `docker history noted:1.0`

```text
IMAGE          CREATED         CREATED BY                                      SIZE      COMMENT
41c10360ece6   8 seconds ago   sleep 1000                                      8.19kB    Add a note
deacde40308b   2 weeks ago     CMD ["/bin/sh"]                                 0B        buildkit.dockerfile.v0
<missing>      2 weeks ago     ADD alpine-minirootfs-3.25.1-x86_64.tar.gz /…   9.12MB    buildkit.dockerfile.v0
[exit 0]
```

## `docker run --rm noted:1.0 cat /note.txt`

```text
note
[exit 0]
```

## `docker image inspect noted:1.0`

```text
[
    {
        "Architecture": "amd64",
        "Author": "Ann",
        "Comment": "Add a note",
        "Config": {
            "Cmd": [
                "sleep",
                "1000"
            ],
            "Env": [
                "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
            ],
            "WorkingDir": "/"
        },
        "Created": "2027-01-02T00:56:13.243568878Z",
        "Descriptor": {
            "digest": "sha256:41c10360ece634c99dbf6125c4b7a5480d64b9ea90e1a00d800038dd7fb7621e",
            "mediaType": "application/vnd.oci.image.manifest.v1+json",
            "size": 744
        },
        "Id": "sha256:41c10360ece634c99dbf6125c4b7a5480d64b9ea90e1a00d800038dd7fb7621e",
        "Metadata": {
            "LastTagTime": "2027-01-02T00:56:14.309461271Z"
        },
        "Os": "linux",
        "Parent": "sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e",
        "RepoDigests": [
            "noted@sha256:41c10360ece634c99dbf6125c4b7a5480d64b9ea90e1a00d800038dd7fb7621e"
        ],
        "RepoTags": [
            "noted:1.0"
        ],
        "RootFS": {
            "Layers": [
                "sha256:192ef72f2d77ba1ab2ecf129e48326122398b53a3b67f8b5301e97c807a02eb3",
                "sha256:bc63da809c4896ebe5ee5363c029d68e8d236b81420da57aafeacd3f045ce5ec"
            ],
            "Type": "layers"
        },
        "Size": 13025945
    }
]
[exit 0]
```

## `docker images`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE                ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:latest        deacde40308b       13.1MB         3.97MB    U
apk:latest           806dbcdf6b46       20.9MB         6.36MB
apt:latest           81c928b435dd        389MB          103MB
args:a               6dabbb3544be         13MB         3.86MB
args:b               6dabbb3544be         13MB         3.86MB
args:bye             5c88fcdb6604         13MB         3.86MB
args:latest          31a61a83bd49         13MB         3.86MB
args:old             d69d1093bf6f         13MB         3.86MB
cmdshell:latest      90aee2ab6bf0         13MB         3.88MB    U
debfiles:latest      b7acaf2e17f1        331MB         81.3MB
echo:latest          11fb6cb21c0d         13MB         3.88MB
express:latest       c2b74eb12a60        256MB         64.9MB
expressi:latest      c995d1844273        256MB         64.9MB
full:latest          95c68ec8926a         13MB         3.88MB    U
gobuild:latest       37e3589c0e9a        428MB         84.7MB
gohello:latest       2d8353a5e7b4       16.8MB         5.31MB
golang:1.27-alpine   8a75a689dd0c        382MB         75.7MB
health:bad           e92f51426786         13MB         3.88MB
health:good          2c6642b35adc         13MB         3.88MB
health:off           0bcd69dea541         13MB         3.88MB
hello:latest         f31f22b8871a        247MB         63.3MB    U
ign:latest           a8f3e24b9d11         13MB         3.88MB
nginx:alpine         25a0ee122bb0        103MB         29.7MB    U
nginx:latest         d7651a0bea49        244MB         66.9MB    U
nocmd:latest         2b7f31f5196a         11kB         2.84kB    U
node:24-alpine       deb5d6677935        244MB         63.2MB
node:24-slim         57701ab7c5e9        333MB         83.9MB
noted:1.0            41c10360ece6         13MB         3.88MB
notes:1.0            bc5e092f37b6         13MB         3.88MB
npmi:latest          e3d8b4a66142        247MB         63.3MB
pip:latest           1ca4bdb35e64        205MB         50.3MB
ports:latest         5dc050ef4bf4        102MB         28.8MB
pyhello:latest       3b6b08afdac8        202MB         49.4MB    U
python:3.14-slim     6d1ef73b35eb        182MB           46MB
scratchy:latest      a646fe34ea65         11kB          2.8kB
shellform:latest     7f4d235b2121         13MB         3.88MB    U
tools:latest         3ce7ef811686         13MB         3.88MB
w:latest             017c7a8c8bec         13MB         3.88MB
[exit 0]
```

## `docker save`

```text
docker: 'docker save' requires at least 1 argument

Usage:  docker save [OPTIONS] IMAGE [IMAGE...]

See 'docker save --help' for more information
[exit 1]
```

## `docker save alpine`

```text
cowardly refusing to save to a terminal. Use the -o flag or redirect
[exit 1]
```

## `docker save -o a.tar alpine noted:1.0`

```text
(no output)
[exit 0]
```

## `ls -l a.tar`

```text
-rw-------    1 root     root       3996160 Jan  2 00:56 a.tar
[exit 0]
```

## `docker save -o nowhere/a.tar alpine`

```text
failed to save image: invalid output path: stat nowhere: no such file or directory
[exit 1]
```

## `docker save -o b.tar nope`

```text
Error response from daemon: No such image: nope:latest
[exit 1]
```

## `docker save alpine > c.tar; ls -l c.tar`

```text
-rw-r--r--    1 root     root       3991552 Jan  2 00:56 c.tar
[exit 0]
```

## `docker rmi noted:1.0`

```text
Untagged: noted:1.0
Deleted: sha256:41c10360ece634c99dbf6125c4b7a5480d64b9ea90e1a00d800038dd7fb7621e
[exit 0]
```

## `docker load -i a.tar`

```text
Loaded image: alpine:latest
Loaded image: noted:1.0
[exit 0]
```

## `docker load < a.tar`

```text
Loaded image: alpine:latest
Loaded image: noted:1.0
[exit 0]
```

## `docker load -i nope.tar`

```text
open nope.tar: no such file or directory
[exit 1]
```

## `docker load`

```text
requested load from stdin, but stdin is empty
[exit 1]
```

## `docker load -i b1nope`

```text
open b1nope: no such file or directory
[exit 1]
```

## `echo hi > t.txt; docker load -i t.txt`

```text
unexpected EOF
[exit 1]
```

## `docker load -q -i a.tar`

```text
Loaded image: alpine:latest
Loaded image: noted:1.0
[exit 0]
```

## `docker build -q -t dang nodeapp; docker image inspect dang --format '{{.Id}}' > old.txt; echo 'console.log(2)' >> nodeapp/server.js; docker build -q -t dang nodeapp`

```text
sha256:ea048bffbcb3930b28b2717f4538c4dad4c816bd3e4225718870e79954905acb
sha256:da3094a2c496773d3646b351228ae389e4bd31ec1fc23609fff124d8f92e4aa8
[exit 0]
```

## `docker image inspect $(cat old.txt) --format '{{.Id}}'`

```text

Error response from daemon: No such image: sha256:ea048bffbcb3930b28b2717f4538c4dad4c816bd3e4225718870e79954905acb
[exit 1]
```

## `docker images --filter dangling=true`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE        ID             DISK USAGE   CONTENT SIZE   EXTRA
<untagged>   df7ec0092c1e         13MB         3.88MB
<untagged>   3925d02877d9        245MB         62.9MB
<untagged>   f2e6675ef8e0         13MB         3.88MB
<untagged>   6d4c8080fb1e         13MB         3.88MB
<untagged>   94dfd21dc289         13MB         3.88MB
<untagged>   515346e02843         13MB         3.88MB
<untagged>   94bffabe7032         13MB         3.88MB
<untagged>   2f912a8f7764       10.8kB         2.65kB
<untagged>   47d8f5b1886a         13MB         3.88MB
<untagged>   a8e677921031         13MB         3.88MB
<untagged>   2b5142d7b233         13MB         3.88MB
<untagged>   f25fda3e7105         13MB         3.88MB
<untagged>   248005516219         13MB         3.88MB
<untagged>   32cefc68c491         13MB         3.88MB
<untagged>   40482036eedd         13MB         3.88MB
[exit 0]
```

## `docker images -a --filter dangling=true`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE        ID             DISK USAGE   CONTENT SIZE   EXTRA
<untagged>   df7ec0092c1e         13MB         3.88MB
<untagged>   3925d02877d9        245MB         62.9MB
<untagged>   f2e6675ef8e0         13MB         3.88MB
<untagged>   94dfd21dc289         13MB         3.88MB
<untagged>   6d4c8080fb1e         13MB         3.88MB
<untagged>   515346e02843         13MB         3.88MB
<untagged>   94bffabe7032         13MB         3.88MB
<untagged>   2f912a8f7764       10.8kB         2.65kB
<untagged>   32cefc68c491         13MB         3.88MB
<untagged>   47d8f5b1886a         13MB         3.88MB
<untagged>   40482036eedd         13MB         3.88MB
<untagged>   f25fda3e7105         13MB         3.88MB
<untagged>   248005516219         13MB         3.88MB
<untagged>   2b5142d7b233         13MB         3.88MB
<untagged>   a8e677921031         13MB         3.88MB
[exit 0]
```

## `docker image prune -f`

```text
Deleted Images:
untagged: sha256:2b5142d7b2333381ae34ae26f1bd5e1a30062def6598aed2e773c13528092875
deleted: sha256:2b5142d7b2333381ae34ae26f1bd5e1a30062def6598aed2e773c13528092875
deleted: sha256:e96b7b91b3962b2562398966447177a6be5a05c76e094b82e97d8feb28917a9a
deleted: sha256:4955d01c07000581f81803432c81423ec02b1910830e27e1a6af6c418395d17d
untagged: sha256:a8e6779210315af2b24fc86f61476b022d7f233a1bb89a4d545e178dcde35308
deleted: sha256:a8e6779210315af2b24fc86f61476b022d7f233a1bb89a4d545e178dcde35308
deleted: sha256:316d7c645c24d396ce1b5bdc9d2989e845453789dc92272146d0a097a2f0f32f
deleted: sha256:02565494c52167c8970ff0f2347b2119821d888fbf0cb86e39648908eac8b2b0
untagged: sha256:df7ec0092c1ee47cc460fa2c86db622168e8ea74556a195017d1814431fbe9bf
deleted: sha256:df7ec0092c1ee47cc460fa2c86db622168e8ea74556a195017d1814431fbe9bf
untagged: sha256:24800551621991b34c508d98d4df6f50f8b096d921beaa163772092dff822176
deleted: sha256:24800551621991b34c508d98d4df6f50f8b096d921beaa163772092dff822176
deleted: sha256:eb023f6d841854b6a21d9e07e6d497da466058ecd715402d425bf8066112d84c
deleted: sha256:a17e837d48fc3b220059f6b7bf5dc50c336a7ef43ff701b06b5628f4788f910a
untagged: sha256:2f912a8f776431e6eb58c2bf0c92699b8e869904786e3365d6a52916e1175060
deleted: sha256:2f912a8f776431e6eb58c2bf0c92699b8e869904786e3365d6a52916e1175060
deleted: sha256:2e0f7b12e424038b24ee89302732b4589e52436e1f4c671e6db2b59ff52345a7
untagged: sha256:3925d02877d97dbd22d5c866d92bffafb991aea4b1c99f58c571eb2e1b219f9b
deleted: sha256:3925d02877d97dbd22d5c866d92bffafb991aea4b1c99f58c571eb2e1b219f9b
deleted: sha256:6b6e0f8b0eca36d47e5ad397a3b609649b86bb1cc0a011d8eb8e93f15aad71e9
deleted: sha256:f02f79f6a95b3372ee95b9b0559a01bd765a3dd765fe07c32e366d2672cf151e
untagged: sha256:94dfd21dc289ef0a4717e5239cde303677a686df1e44469d6f8cd7c5a204ba27
deleted: sha256:94dfd21dc289ef0a4717e5239cde303677a686df1e44469d6f8cd7c5a204ba27
deleted: sha256:988343ad704a0edd33e9ecc66599a2a9811c8b4552b6b6e4b884bd83a1a36899
untagged: sha256:f25fda3e7105fe5fa80e16fb0a719c9cd35ba3631f5a52e2ad352cf6262ef6b6
deleted: sha256:f25fda3e7105fe5fa80e16fb0a719c9cd35ba3631f5a52e2ad352cf6262ef6b6
deleted: sha256:78932e4052467d655668f0eecb03509bf590649ce79054d0649cb265c7ab4e4a
deleted: sha256:c59045dd7f25c8182a5aee398bfbf9d2c5ea4caf600f327ed340c6d492acac8c
untagged: sha256:f2e6675ef8e0e6a04267353ff9850c59fbdf48175eb400eca1dee4237d1511b5
deleted: sha256:f2e6675ef8e0e6a04267353ff9850c59fbdf48175eb400eca1dee4237d1511b5
deleted: sha256:c9c918dc73e77d8380d2ef42068c00e7e19a7488d7f7a81c41b36b6ea9d1033b
deleted: sha256:1791af9769aece5df2f62a55b409cbbe44d21e9396b4b98c0cf195d99f6fb29b
untagged: sha256:47d8f5b1886aee46f825619b41074fe33b72ca69a3aabb5fc1c3e08a9bf1f7be
deleted: sha256:47d8f5b1886aee46f825619b41074fe33b72ca69a3aabb5fc1c3e08a9bf1f7be
deleted: sha256:47dcb49b11bfbe37a8bd16159632e0be5244b7ccf4e188e398009ecb78be3b31
deleted: sha256:ab9bd3776327bd7333023b97b44be3f287664e5e50b676da71dd76e87c554c34
untagged: sha256:6d4c8080fb1e4b03f3ccb5e5dc369d4ebcfefcb94388cc11c44fed2c6bd2aca5
deleted: sha256:6d4c8080fb1e4b03f3ccb5e5dc369d4ebcfefcb94388cc11c44fed2c6bd2aca5
deleted: sha256:dd62c2fe5a2cd3f40521a73b0ab99e1ee8916f69cc57923b48fdcfcf6c5149c0
deleted: sha256:c24b27d3b5647157270ff2344f1a190b8bd5924226d4c64bf317eec447d9e0c7
untagged: sha256:94bffabe703215d671ac14b6e7957ae2981b626dc471b26f72be1d05d987d54a
deleted: sha256:94bffabe703215d671ac14b6e7957ae2981b626dc471b26f72be1d05d987d54a
deleted: sha256:3db2ad6f5e9fb9a6fbb6035e1660102632d1aacac58b74ba8658f855c718539e
deleted: sha256:90606a08d3e9285a5556a00c6739d0bcff786c3a78eaab8db781b6fde68da1a4
untagged: sha256:32cefc68c491a33ac6b7681ec18acb5fff18604937bccb5a4484b708a76f6212
deleted: sha256:32cefc68c491a33ac6b7681ec18acb5fff18604937bccb5a4484b708a76f6212
deleted: sha256:6496a141feba3298930564f5873e97c76cbbf5bcd951b4c06099881fe4f21b11
deleted: sha256:30c94cad47f7e4ad1419a20f58d046b5f90e94f55d42c6b008476a49c7cbbda4
untagged: sha256:40482036eedd1ff0d1d108d21907e4f2318754626bade67bcf942f6adf111289
deleted: sha256:40482036eedd1ff0d1d108d21907e4f2318754626bade67bcf942f6adf111289
deleted: sha256:42189aab0cce028121deb92db6a91b8c1cfbbf14272a994442159504864f2195
deleted: sha256:c7dc7cb24f33fb67b145cfbc2b459de179fc9d3b3bdc52f3b94111be8f62c175
untagged: sha256:515346e0284309d8aeaf7bd0db882aec54ff46978d7350a5dc6ae06477657d65
deleted: sha256:515346e0284309d8aeaf7bd0db882aec54ff46978d7350a5dc6ae06477657d65
deleted: sha256:1f97c91f998efa76602f9f74751cce761e544878686a559866df6262942733d2
deleted: sha256:bcc8656390c1251b6cc635f0c9f58c4f67e1792bfe92f8675e483e56a99eb05b

Total reclaimed space: 548.8kB
[exit 0]
```

## `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          38        9         1.566GB   177.6MB (11%)
Containers      12        4         503.8kB   294.9kB (58%)
Local Volumes   1         1         0B        0B
Build Cache     134       0         524.9MB   28.19MB
[exit 0]
```

## `docker system df -v`

```text
Images space usage:

REPOSITORY   TAG           IMAGE ID       CREATED              SIZE      SHARED SIZE   UNIQUE SIZE   CONTAINERS
dang         latest        da3094a2c496   About a minute ago   247MB     247.4MB       28.35kB       0
noted        1.0           41c10360ece6   2 minutes ago        3.88MB    13MB          -9.12e+06B    0
full         latest        95c68ec8926a   5 minutes ago        13MB      13MB          46.85kB       1
nocmd        latest        2b7f31f5196a   5 minutes ago        11kB      2B            11.03kB       1
pyhello      latest        3b6b08afdac8   15 minutes ago       202MB     179.5MB       22.94MB       1
expressi     latest        c995d1844273   17 minutes ago       256MB     244.1MB       11.96MB       0
express      latest        c2b74eb12a60   17 minutes ago       256MB     244.1MB       11.89MB       0
pip          latest        1ca4bdb35e64   20 minutes ago       205MB     179.5MB       25.23MB       0
npmi         latest        e3d8b4a66142   23 minutes ago       247MB     244.1MB       3.286MB       0
apt          latest        81c928b435dd   26 minutes ago       389MB     330.8MB       58.21MB       0
apk          latest        806dbcdf6b46   31 minutes ago       20.9MB    13MB          7.878MB       0
debfiles     latest        b7acaf2e17f1   32 minutes ago       331MB     330.8MB       224.5kB       0
ign          latest        a8f3e24b9d11   45 minutes ago       13MB      13MB          41.44kB       0
scratchy     latest        a646fe34ea65   57 minutes ago       11kB      2B            10.99kB       0
args         old           d69d1093bf6f   58 minutes ago       13MB      2B            12.95MB       0
args         bye           5c88fcdb6604   59 minutes ago       13MB      12.94MB       12.51kB       0
args         a             6dabbb3544be   59 minutes ago       13MB      12.95MB       2.084kB       0
args         latest        31a61a83bd49   59 minutes ago       13MB      12.95MB       1.95kB        0
tools        latest        3ce7ef811686   About an hour ago    13MB      13MB          3.558kB       0
gohello      latest        2d8353a5e7b4   About an hour ago    16.8MB    13MB          3.796MB       0
gobuild      latest        37e3589c0e9a   About an hour ago    428MB     382MB         45.71MB       0
hello        latest        f31f22b8871a   About an hour ago    247MB     247.4MB       28.34kB       1
notes        1.0           bc5e092f37b6   About an hour ago    13MB      13MB          25.08kB       0
python       3.14-slim     6d1ef73b35eb   13 days ago          182MB     179.5MB       2.211MB       0
node         24-slim       57701ab7c5e9   13 days ago          333MB     330.8MB       2.625MB       0
nginx        latest        d7651a0bea49   13 days ago          244MB     117.9MB       126MB         2
node         24-alpine     deb5d6677935   2 weeks ago          244MB     244.1MB       349.6kB       0
golang       1.27-alpine   8a75a689dd0c   2 weeks ago          382MB     382MB         230.8kB       0
shellform    latest        7f4d235b2121   2 weeks ago          13MB      13MB          3.391kB       1
health       bad           e92f51426786   2 weeks ago          13MB      13MB          3.545kB       0
health       off           0bcd69dea541   2 weeks ago          13MB      13MB          3.647kB       0
health       good          2c6642b35adc   2 weeks ago          13MB      13MB          3.512kB       0
echo         latest        11fb6cb21c0d   2 weeks ago          13MB      13MB          3.354kB       0
alpine       latest        deacde40308b   2 weeks ago          13.1MB    13MB          96.44kB       1
cmdshell     latest        90aee2ab6bf0   2 weeks ago          13MB      13MB          3.248kB       1
w            latest        017c7a8c8bec   2 weeks ago          13MB      13MB          3.364kB       0
nginx        alpine        25a0ee122bb0   3 weeks ago          103MB     102.1MB       908.1kB       2
ports        latest        5dc050ef4bf4   3 weeks ago          102MB     102.1MB       16.24kB       0

Containers space usage:

CONTAINER ID   IMAGE          COMMAND                   LOCAL VOLUMES   SIZE      CREATED             STATUS                           NAMES
fd14ff2f3d8f   alpine         "sleep 1000"              0               8.19kB    3 minutes ago       Up 2 minutes                     c1
00c42428f6e9   full           "/bin/sh -ec env"         1               8.19kB    5 minutes ago       Exited (0) 4 minutes ago         fl
17ee830cc582   nocmd          "ls"                      0               4.1kB     5 minutes ago       Created                          jovial_bhabha
8b52d06f8ccc   cmdshell       "/bin/sh -c 'echo \"$…"   0               4.1kB     6 minutes ago       Exited (0) 5 minutes ago         cs
58e0597ad292   shellform      "/bin/sh -c 'echo hi…"    0               4.1kB     6 minutes ago       Exited (0) 6 minutes ago         shf
1d6b485befa1   hello          "docker-entrypoint.s…"    0               28.7kB    14 minutes ago      Up 14 minutes                    peaceful_roentgen
8e51faa3fa31   pyhello        "python app.py"           0               115kB     14 minutes ago      Exited (137) 14 minutes ago      py
cbe415799120   088891ece620   "docker-entrypoint.s…"    0               4.1kB     About an hour ago   Exited (137) About an hour ago   app
f73b00ced7a4   nginx          "/docker-entrypoint.…"    0               77.8kB    About an hour ago   Exited (0) About an hour ago     once2
d453f49be478   nginx          "/docker-entrypoint.…"    0               86kB      About an hour ago   Up About an hour                 web2
3ee950df2bfd   nginx:alpine   "/docker-entrypoint.…"    0               77.8kB    About an hour ago   Exited (0) About an hour ago     once1
fab477d33a05   nginx:alpine   "/docker-entrypoint.…"    0               86kB      About an hour ago   Up About an hour                 web1

Local Volumes space usage:

VOLUME NAME                                                        LINKS     SIZE
bfe22b4ca014a80b69d608c4b3b0882d28ad3c4450e2d395a83f3bd08ab0e1ed   1         0B

Build cache usage: 524.9MB

CACHE ID       CACHE TYPE     SIZE      CREATED              LAST USED            USAGE     SHARED
z7zohotufd0v   regular        12.3kB    About an hour ago    About an hour ago    1         false
qhppcdgi93hd   regular        8.19kB    About an hour ago    About an hour ago    1         false
eqrpefxptizo   regular        16.4kB    About an hour ago    About an hour ago    1         false
shy6h8122thz   source.local   16.4kB    About an hour ago    About an hour ago    2         false
tcetkwwgaopb   source.local   8.19kB    About an hour ago    About an hour ago    2         false
fc0ap8i5qomn   regular        20.7kB    About an hour ago    About an hour ago    2         true
wmmj3d5n6ogd   source.local   8.19kB    About an hour ago    About an hour ago    2         false
n11cj68y4bf4   regular        57.7MB    About an hour ago    About an hour ago    1         true
udzxzofy4amq   regular        1.26MB    About an hour ago    About an hour ago    1         true
zov7splcgngm   regular        3.27MB    About an hour ago    About an hour ago    1         false
67fj48a84rpi   regular        16.7kB    About an hour ago    About an hour ago    1         false
ie7la1nysg95   regular        25kB      About an hour ago    About an hour ago    2         false
3w5fa1w5nx07   regular        25kB      About an hour ago    About an hour ago    1         false
ujfdmuo0cywy   regular        16.7kB    About an hour ago    About an hour ago    1         true
u8pstr1c0p50   regular        244kB     About an hour ago    About an hour ago    1         true
8vj2cdgutp2i   regular        71.3MB    About an hour ago    About an hour ago    1         true
49j3ecs5fiut   regular        126B      About an hour ago    About an hour ago    1         true
i6vhfhxg7qid   regular        12.5kB    About an hour ago    About an hour ago    1         true
fsftnpxxdzkx   regular        20.9kB    About an hour ago    About an hour ago    1         true
3vd2tgwf1hor   regular        3.8MB     About an hour ago    About an hour ago    1         true
u120t6pyq2ss   regular        32B       About an hour ago    About an hour ago    1         true
o5gicyympjln   regular        45.6MB    About an hour ago    About an hour ago    2         true
5wfj9au0gtcx   regular        8.22kB    About an hour ago    About an hour ago    1         true
plfp1z9rnl0e   regular        12.4kB    59 minutes ago       59 minutes ago       1         true
k0rmr2pr0duk   regular        12.4kB    58 minutes ago       58 minutes ago       1         true
ov7fkvocy85m   regular        12.9MB    58 minutes ago       58 minutes ago       1         true
whc4k1g2xaoo   source.local   8.19kB    59 minutes ago       57 minutes ago       6         false
t3phx6widmw3   source.local   4.1kB     59 minutes ago       57 minutes ago       6         false
ltckh4h1zd4a   regular        12.4kB    59 minutes ago       57 minutes ago       4         true
xum3iuvs4d64   source.local   4.1kB     57 minutes ago       57 minutes ago       2         false
xxoha9ytxq8f   regular        8.3kB     55 minutes ago       55 minutes ago       1         false
icw8ezk72rfo   regular        8.3kB     55 minutes ago       55 minutes ago       1         false
s4lp44fkavjj   regular        8.22kB    54 minutes ago       54 minutes ago       1         true
t12a6mez8wey   regular        8.3kB     57 minutes ago       52 minutes ago       2         true
9yc7jrm8sw5x   regular        8.22kB    55 minutes ago       50 minutes ago       5         true
pkko8e6q6gzb   regular        8.22kB    49 minutes ago       49 minutes ago       1         true
z9wvd92bgj3g   regular        4.13kB    55 minutes ago       48 minutes ago       2         true
i94e6fgxs6w5   source.local   4.1kB     57 minutes ago       48 minutes ago       19        false
f8cblvf980g9   source.local   4.1kB     57 minutes ago       48 minutes ago       7         false
vzsx16x5d28d   source.local   8.19kB    57 minutes ago       48 minutes ago       54        false
unpxa8nth1yj   source.local   8.19kB    51 minutes ago       47 minutes ago       16        false
b8262tupvh4u   source.local   4.1kB     51 minutes ago       47 minutes ago       15        false
bj91huiy6ti9   regular        357kB     47 minutes ago       47 minutes ago       1         false
hgl567gjzkyv   regular        8.22kB    47 minutes ago       47 minutes ago       1         false
alohdaploobp   regular        33.1kB    47 minutes ago       46 minutes ago       1         false
cdsfnb0pt5pm   regular        8.22kB    47 minutes ago       45 minutes ago       4         false
n8t0kynwr822   source.local   8.19kB    47 minutes ago       45 minutes ago       6         false
aq2xpk0uoxu2   source.local   8.19kB    47 minutes ago       45 minutes ago       6         false
vwjxr5eavmrj   regular        33.1kB    45 minutes ago       45 minutes ago       1         true
mh5b0goq8n6p   regular        8.22kB    45 minutes ago       45 minutes ago       1         true
wa27q8j732wh   source.local   28.7kB    47 minutes ago       45 minutes ago       6         false
m2251h2kalpk   regular        8.29kB    About an hour ago    33 minutes ago       7         true
zyo4r5frmwfx   regular        28.3MB    33 minutes ago       33 minutes ago       1         true
u258w9ciu0pt   regular        3.31kB    33 minutes ago       33 minutes ago       1         true
cktohp6tj1lu   regular        51.3MB    33 minutes ago       33 minutes ago       1         true
4igvw95tfjzr   regular        1.71MB    33 minutes ago       33 minutes ago       1         true
lowx84v577i9   regular        8.19kB    33 minutes ago       33 minutes ago       1         false
gkdmpvtaz1uo   regular        16.4kB    33 minutes ago       33 minutes ago       1         false
7k1wyy3hwjfy   regular        4.1kB     33 minutes ago       33 minutes ago       1         false
78jdz6q7wlqq   regular        16.4kB    33 minutes ago       33 minutes ago       1         false
5deauq8tj74r   regular        16.4kB    33 minutes ago       33 minutes ago       1         false
gy8mzn4iy33a   regular        45.1kB    33 minutes ago       33 minutes ago       1         false
a559ge5wj5e8   regular        45.1kB    33 minutes ago       33 minutes ago       1         false
b1vxfqlh0mi4   regular        24.6kB    33 minutes ago       33 minutes ago       1         false
7gqaqzc3k2gy   regular        20.5kB    33 minutes ago       33 minutes ago       1         false
jpeqy3n8itbh   regular        12.3kB    33 minutes ago       33 minutes ago       1         false
6734lnhoo0k0   regular        12.4kB    32 minutes ago       32 minutes ago       1         true
3t2o46uu3ads   regular        85.3kB    32 minutes ago       32 minutes ago       1         true
sz49mmht9und   regular        85.3kB    33 minutes ago       32 minutes ago       1         true
ueev8w4x8zfx   regular        46.2kB    32 minutes ago       32 minutes ago       1         true
wwzcihjwy55i   regular        7.9MB     31 minutes ago       31 minutes ago       1         true
it783nt2bzrm   regular        58.3MB    26 minutes ago       25 minutes ago       1         true
83a2pb4bd5tz   regular        447B      33 minutes ago       25 minutes ago       4         true
bunnmvxfzjsr   regular        8.22kB    23 minutes ago       23 minutes ago       1         true
n2q95ia8k2aq   regular        3.27MB    23 minutes ago       23 minutes ago       1         true
vaa8b3cinum0   source.local   8.19kB    23 minutes ago       22 minutes ago       3         false
hqhozr1j5q6y   regular        12.5kB    23 minutes ago       22 minutes ago       3         true
v67ou3wuxf89   regular        29.9MB    22 minutes ago       22 minutes ago       1         true
zj4ag5ky1scp   regular        1.25MB    22 minutes ago       22 minutes ago       1         true
eltzo7jmzr8t   regular        12.6MB    22 minutes ago       22 minutes ago       1         true
wcb6vv86jc2u   regular        25.5MB    20 minutes ago       20 minutes ago       1         true
k87zi45j8b85   regular        573kB     20 minutes ago       20 minutes ago       1         false
z88ynjhr50nj   source.local   8.19kB    34 minutes ago       20 minutes ago       26        false
wittysmwe8dc   source.local   4.1kB     34 minutes ago       20 minutes ago       26        false
vdfegd98bte8   regular        444B      About an hour ago    20 minutes ago       2         true
ivl43qap72xo   regular        12.3kB    20 minutes ago       19 minutes ago       1         false
rxujt0gogsoy   regular        12.3kB    19 minutes ago       19 minutes ago       1         false
r1avmmhpm58q   source.local   8.19kB    About an hour ago    19 minutes ago       5         false
wkn0msji1w56   source.local   4.1kB     About an hour ago    19 minutes ago       4         false
ec6nzjt70hnk   source.local   12.3kB    About an hour ago    19 minutes ago       3         false
nmok9p00chbx   regular        8.28kB    About an hour ago    19 minutes ago       3         true
1wysj78fojlj   regular        11.9MB    17 minutes ago       17 minutes ago       1         true
6ak8d5pld386   regular        8.29kB    About an hour ago    17 minutes ago       7         true
dtmlw4ummr2w   regular        61.9kB    17 minutes ago       17 minutes ago       1         true
33ex87qy18iv   source.local   57.3kB    18 minutes ago       17 minutes ago       2         false
wleou4lepxae   regular        52.9kB    18 minutes ago       17 minutes ago       2         true
solwawiocxqj   regular        11.9MB    17 minutes ago       17 minutes ago       1         true
z8q1yyyavhef   regular        69.6kB    17 minutes ago       17 minutes ago       1         true
3l0otq2pivin   source.local   8.19kB    18 minutes ago       17 minutes ago       2         false
4xojl59lcawx   source.local   8.19kB    18 minutes ago       17 minutes ago       2         false
0i5b61aw3im6   regular        12.4kB    16 minutes ago       15 minutes ago       1         false
xrngz95u92vf   regular        249B      22 minutes ago       15 minutes ago       4         true
dxztekw2m0xg   regular        23.2MB    16 minutes ago       15 minutes ago       1         false
lptcxqrml0mf   regular        21kB      16 minutes ago       15 minutes ago       1         false
vuunnvzb694l   source.local   16.4kB    16 minutes ago       14 minutes ago       2         false
jady8dun9h09   regular        21kB      15 minutes ago       14 minutes ago       1         true
gbbrzis0hw9u   source.local   8.19kB    17 minutes ago       14 minutes ago       2         false
96latlmvq9k6   regular        8.29kB    16 minutes ago       14 minutes ago       2         true
vydbk5p7pnct   regular        12.4kB    15 minutes ago       14 minutes ago       1         true
utjd6km92u28   regular        23.2MB    15 minutes ago       14 minutes ago       1         true
6db3ubh6embk   source.local   4.1kB     16 minutes ago       14 minutes ago       2         false
p39yvmzyslii   source.local   8.19kB    6 minutes ago        5 minutes ago        1         false
ime515idzf5z   regular        8.35kB    5 minutes ago        5 minutes ago        1         true
ryo0utr2sb2h   regular        3.85MB    59 minutes ago       5 minutes ago        3         true
shzzwh0vs77y   regular        4.42MB    5 minutes ago        5 minutes ago        1         true
vww3qlcbsdsz   regular        629B      5 minutes ago        5 minutes ago        1         true
5m73wgx3bubo   regular        964B      5 minutes ago        5 minutes ago        1         true
xs0ad9iq78kw   regular        405B      5 minutes ago        5 minutes ago        1         true
lg7428gha1j4   regular        1.21kB    5 minutes ago        5 minutes ago        1         true
fxj5yuedb0hu   regular        1.4kB     5 minutes ago        5 minutes ago        1         true
zl7d74x13gcx   regular        20.5MB    5 minutes ago        5 minutes ago        1         true
xr9u8ts414ou   source.local   8.19kB    7 minutes ago        5 minutes ago        6         false
zlykmjjaevmi   source.local   4.1kB     7 minutes ago        5 minutes ago        6         false
f0wb8597xt3j   regular        4.13kB    5 minutes ago        5 minutes ago        1         true
zp6hgjrqiqxl   regular        46kB      5 minutes ago        5 minutes ago        1         true
uyyzrsyt7hyv   source.local   8.19kB    4 minutes ago        3 minutes ago        3         false
jdh0mr36mdbu   regular        3.87MB    About an hour ago    3 minutes ago        41        true
gvui34p2om1v   source.local   4.1kB     4 minutes ago        3 minutes ago        3         false
35nlzbzcfz3p   regular        25kB      About an hour ago    About a minute ago   2         true
ivg7g2hhaqsi   source.local   4.1kB     About an hour ago    49 seconds ago       6         false
8hag1yfh5bd2   regular        3.27MB    About an hour ago    49 seconds ago       3         true
ulq7k1ryveu3   source.local   20.5kB    About an hour ago    49 seconds ago       6         false
femt8szh10j1   regular        25kB      About a minute ago   49 seconds ago       1         true
s5i7ax2abeyy   source.local   8.19kB    About an hour ago    49 seconds ago       6         false
[exit 0]
```

## `docker builder prune --bogus`

```text
unknown flag: --bogus

Usage:  docker buildx prune

Run 'docker buildx prune --help' for more information
[exit 125]
```

## `echo n | docker builder prune`

```text
WARNING! This will remove all dangling build cache. Are you sure you want to continue? [y/N]
[exit 0]
```

## `docker builder prune -f`

```text
ID						RECLAIMABLE	SIZE		LAST ACCESSED
ulq7k1ryveu34td56mqqir1rc*              	true 		20.48kB   	About a minute ago
shy6h8122thz7lsec20dcks61*              	true 	16.38kB   	About an hour ago
ivg7g2hhaqsitw7m74z6tyx1r*              	true 	4.096kB   	About a minute ago
vaa8b3cinum008c84877xx96h*              	true 	8.192kB   	23 minutes ago
gvui34p2om1va8dxk7od2m5qq*              	true 	4.096kB   	3 minutes ago
wittysmwe8dc3l3vvex4ziyuf*              	true 	4.096kB   	20 minutes ago
ie7la1nysg95m5m6fez642b1x               	true 	24.98kB   	About an hour ago
lowx84v577i9qk3t03qir9vuj               	true 	8.192kB   	33 minutes ago
tcetkwwgaopbehpb7obxccm0m*              	true 	8.192kB   	About an hour ago
unpxa8nth1yjub4n9nug4mm0r*              	true 	8.192kB   	48 minutes ago
lptcxqrml0mf43nrzv6mycjnc               	true 	20.95kB   	16 minutes ago
4xojl59lcawx9u49j9bh0zidv*              	true 	8.192kB   	17 minutes ago
78jdz6q7wlqqui5ojxp8tpk2b               	true 	16.38kB   	33 minutes ago
zov7splcgngmlm2e772h6awb4               	true 	3.267MB   	About an hour ago
33ex87qy18ivog66pvru0q1gd*              	true 	57.34kB   	17 minutes ago
p39yvmzysliilg7h65chgwbj5*              	true 	8.192kB   	6 minutes ago
s5i7ax2abeyyp6gyxri2xd6yv*              	true 	8.192kB   	About a minute ago
eqrpefxptizohgej5qd21gfz5*              	true 	16.38kB   	About an hour ago
r1avmmhpm58qywdtz1m0bpa8j*              	true 	8.192kB   	19 minutes ago
xum3iuvs4d64w785u96j21kq0*              	true 	4.096kB   	57 minutes ago
uyyzrsyt7hyv2wzfl7kj6yia3*              	true 	8.192kB   	3 minutes ago
f8cblvf980g94300piawxbbwv*              	true 	4.096kB   	48 minutes ago
xxoha9ytxq8fj8v4yju2wkd3r               	true 	8.3kB     	56 minutes ago
hgl567gjzkyvhbf7sxbg0wael               	true 	8.224kB   	47 minutes ago
xr9u8ts414oum9okw1exy026j*              	true 	8.192kB   	5 minutes ago
wkn0msji1w56bm5ilg3jg2mrp*              	true 	4.096kB   	19 minutes ago
b8262tupvh4u3u4rxkuw08cn5*              	true 	4.096kB   	48 minutes ago
ec6nzjt70hnkbbla9f6he1bly*              	true 	12.29kB   	19 minutes ago
whc4k1g2xaooa4ofsoouenikp*              	true 	8.192kB   	58 minutes ago
i94e6fgxs6w5nvdijug3x406o*              	true 	4.096kB   	48 minutes ago
67fj48a84rpi18h4yjtkxko0c               	true 	16.67kB   	About an hour ago
7k1wyy3hwjfy5ujyf4h8gqcbx               	true 	4.096kB   	33 minutes ago
k87zi45j8b85zzvyuwm4dlsmk               	true 	573.2kB   	20 minutes ago
wmmj3d5n6ogd3pmkxkbxpdzj5*              	true 	8.192kB   	About an hour ago
3w5fa1w5nx070zugcdm5u2v37               	true 	24.98kB   	About an hour ago
3l0otq2pivincm1rug3f21evb*              	true 	8.192kB   	17 minutes ago
wa27q8j732wh4of7j79xb5gzm*              	true 	28.67kB   	45 minutes ago
z88ynjhr50njwj1rjwkiqf07x*              	true 	8.192kB   	20 minutes ago
t3phx6widmw3j325ofy4be0uy*              	true 	4.096kB   	58 minutes ago
bj91huiy6ti9z27y6sezftuns               	true 	357.2kB   	47 minutes ago
6db3ubh6embky614jp1yf4f6k*              	true 	4.096kB   	15 minutes ago
jpeqy3n8itbhl9dz5ra9twsxq               	true 	12.29kB   	33 minutes ago
n8t0kynwr822urqqnq2f7b780*              	true 	8.192kB   	45 minutes ago
rxujt0gogsoy88wkyo30yk7ja               	true 	12.29kB   	19 minutes ago
gbbrzis0hw9ugi8ravdwkryem*              	true 	8.192kB   	15 minutes ago
icw8ezk72rfo52yrmhi7i6r0u               	true 	8.297kB   	55 minutes ago
vuunnvzb694lrddlqwef6t9jd*              	true 	16.38kB   	15 minutes ago
aq2xpk0uoxu2xao9a0tjn5frh*              	true 	8.192kB   	45 minutes ago
cdsfnb0pt5pmx5ot8mhfff4nn               	true 	8.224kB   	46 minutes ago
dxztekw2m0xgzs5z25ur9rtkn               	true 	23.22MB   	16 minutes ago
qhppcdgi93hdnoj102pzjue89               	true 	8.192kB   	About an hour ago
alohdaploobpq3knalxnfx8iq               	true 	33.13kB   	47 minutes ago
7gqaqzc3k2gyykkdv75j8lq55               	true 	20.48kB   	33 minutes ago
0i5b61aw3im6esp3i6e6exnuz               	true 	12.45kB   	16 minutes ago
vzsx16x5d28dknjnz7mzwmfss*              	true 	8.192kB   	48 minutes ago
zlykmjjaevmi10g9py6apt21t*              	true 	4.096kB   	5 minutes ago
ivl43qap72xokfa2psbvxftgu               	true 	12.29kB   	19 minutes ago
z7zohotufd0v4it9gt5ookr40               	true 	12.29kB   	About an hour ago
b1vxfqlh0mi4rmat5elbcvq4x               	true 	24.58kB   	33 minutes ago
a559ge5wj5e8sd8phm8dao1sk               	true 	45.06kB   	33 minutes ago
gy8mzn4iy33aswllzgw3yaorl               	true 	45.06kB   	33 minutes ago
gkdmpvtaz1uogz7w116ioqyok               	true 	16.38kB   	33 minutes ago
5deauq8tj74rxyy6al2a90s2g               	true 	16.38kB   	33 minutes ago
Total:	28.19MB
[exit 0]
```

## `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          38        9         1.566GB   177.6MB (11%)
Containers      12        4         503.8kB   294.9kB (58%)
Local Volumes   1         1         0B        0B
Build Cache     71        0         496.7MB   0B
[exit 0]
```

## `echo n | docker builder prune -a`

```text
WARNING! This will remove all build cache. Are you sure you want to continue? [y/N]
[exit 0]
```

## `echo n | docker system prune`

```text
WARNING! This will remove:
  - all stopped containers
  - all networks not used by at least one container
  - all dangling images
  - unused build cache

Are you sure you want to continue? [y/N]
[exit 0]
```

## `echo n | docker system prune -a`

```text
WARNING! This will remove:
  - all stopped containers
  - all networks not used by at least one container
  - all images without at least one container associated to them
  - all build cache

Are you sure you want to continue? [y/N]
[exit 0]
```

## `docker builder prune -a -f`

```text
ID						RECLAIMABLE	SIZE		LAST ACCESSED
dtmlw4ummr2wwnsn6bffb92vt               	true 		61.91kB   	18 minutes ago
35nlzbzcfz3p1qmsm94r8d6uc               	true 	24.99kB   	2 minutes ago
3vd2tgwf1horuw1nzaocb4c7h               	true 	3.8MB     	About an hour ago
s4lp44fkavjjle6u6yasbvuz9               	true 	8.224kB   	56 minutes ago
k0rmr2pr0dukd9ulontb4x7ay               	true 	12.41kB   	59 minutes ago
9yc7jrm8sw5xjqob7dezfz1tv               	true 	8.224kB   	51 minutes ago
pkko8e6q6gzb7b4914l669ael               	true 	8.224kB   	50 minutes ago
zl7d74x13gcx5h8wg1ue54iux               	true 	20.51MB   	6 minutes ago
z9wvd92bgj3gsnvu843r4by1d               	true 	4.128kB   	49 minutes ago
wwzcihjwy55ixwpxc5ki73l8y               	true 	7.895MB   	32 minutes ago
5wfj9au0gtcx1ggplgb7p2igd               	true 	8.224kB   	About an hour ago
jady8dun9h09u7npu60uhdzeu               	true 	20.95kB   	16 minutes ago
ltckh4h1zd4aqk7c4pji83w97               	true 	12.41kB   	58 minutes ago
femt8szh10j1wd5we9zopq61x               	true 	24.99kB   	2 minutes ago
fxj5yuedb0hupwnro1xzqp61g               	true 	1.398kB   	7 minutes ago
plfp1z9rnl0eydgzfnsi43gjk               	true 	12.41kB   	About an hour ago
mh5b0goq8n6p5k5cnx1sxbfyh               	true 	8.224kB   	46 minutes ago
6734lnhoo0k0b85q95mphslja               	true 	12.38kB   	34 minutes ago
ov7fkvocy85mtz0j1ia0aqf6a               	true 	12.94MB   	59 minutes ago
z8q1yyyavhef0ywrrclbbbz1z               	true 	69.6kB    	18 minutes ago
utjd6km92u28qss2hd7qv0kl9               	true 	23.22MB   	16 minutes ago
lg7428gha1j4zm7d73motopoy               	true 	1.211kB   	7 minutes ago
8hag1yfh5bd2qd8mtigervuwh               	true 	3.266MB   	2 minutes ago
ueev8w4x8zfxrricyn7zkwo0o               	true 	46.23kB   	34 minutes ago
solwawiocxqjph5q6c829zh1x               	true 	11.89MB   	18 minutes ago
t12a6mez8wey0wzi8eo7s9w2l               	true 	8.297kB   	53 minutes ago
bunnmvxfzjsr16pkpp52fonk7               	true 	8.224kB   	24 minutes ago
vwjxr5eavmrjue4favbhgoxt6               	true 	33.15kB   	46 minutes ago
it783nt2bzrmgq75yjiva7uqn               	true 	58.3MB    	27 minutes ago
1wysj78fojljixnrbcxuge0xf               	true 	11.86MB   	19 minutes ago
ujfdmuo0cywypqrdseptymz6x               	true 	16.67kB   	About an hour ago
o5gicyympjln9t8kxzr9nbfun               	true 	45.64MB   	About an hour ago
ime515idzf5z7ymvuwy07kqxz               	true 	8.346kB   	7 minutes ago
fc0ap8i5qomnvtdrx2fyeg957               	true 	20.7kB    	About an hour ago
zp6hgjrqiqxlv3cnplgq2t7mh               	true 	46.01kB   	6 minutes ago
3t2o46uu3adslgxwnkhxb8olu               	true 	85.3kB    	34 minutes ago
wcb6vv86jc2up8dxuj3b1645z               	true 	25.55MB   	21 minutes ago
wleou4lepxae7yrr33xfzy87p               	true 	52.86kB   	18 minutes ago
n2q95ia8k2aqa9blreoo52zjh               	true 	3.271MB   	24 minutes ago
xs0ad9iq78kwj004k91xq9hyt               	true 	405B      	7 minutes ago
sz49mmht9undyt765vgb5aoy3               	true 	85.29kB   	34 minutes ago
hqhozr1j5q6ypbz8fdqvuwaaz               	true 	12.46kB   	24 minutes ago
f0wb8597xt3j6dp9fuewqg0ln               	true 	4.128kB   	6 minutes ago
fsftnpxxdzkx0geeaz48ifjyj               	true 	20.85kB   	About an hour ago
vydbk5p7pncttmule1rj8u8hn               	true 	12.45kB   	16 minutes ago
m2251h2kalpk51t9b7mmrnum7               	true 	8.285kB   	35 minutes ago
5m73wgx3bubodha58ja3w9phi               	true 	964B      	7 minutes ago
vww3qlcbsdszkli3ixfjc3mn0               	true 	629B      	7 minutes ago
6ak8d5pld386yqxya23yfhf77               	true 	8.285kB   	19 minutes ago
i6vhfhxg7qidsuaezma0h408b               	true 	12.45kB   	About an hour ago
83a2pb4bd5tz8eu4xor017jj3               	true 	447B      	26 minutes ago
96latlmvq9k6m7roiyouvy2q9               	true 	8.285kB   	16 minutes ago
vdfegd98bte8ywy44wste6wrx               	true 	444B      	21 minutes ago
xrngz95u92vffjpuyx54o6rk2               	true 	249B      	17 minutes ago
nmok9p00chbxg7uyp45u8oz6d               	true 	8.284kB   	20 minutes ago
4igvw95tfjzrzgryiorh1lll4               	true 	1.713MB   	35 minutes ago
shzzwh0vs77yide28yl7a65l7               	true 	4.422MB   	7 minutes ago
ryo0utr2sb2h25fc7by0zvbzf               	true 	3.854MB   	7 minutes ago
u120t6pyq2sspje2br9z4z3g4               	true 	32B       	About an hour ago
cktohp6tj1luq7pxvtiqo466x               	true 	51.31MB   	35 minutes ago
eltzo7jmzr8tk7e8op9wkzte1               	true 	12.63MB   	24 minutes ago
udzxzofy4amqg2atwhgwqzu1h               	true 	1.262MB   	About an hour ago
49j3ecs5fiutxb81m5xf50z2p               	true 	126B      	About an hour ago
zj4ag5ky1scpywtprf0694vvi               	true 	1.25MB    	24 minutes ago
u258w9ciu0pt16q3ttp47ehcu               	true 	3.31kB    	35 minutes ago
n11cj68y4bf4cqtfj4npbjweg               	true 	57.67MB   	About an hour ago
v67ou3wuxf89l323rvl7eabf3               	true 	29.93MB   	24 minutes ago
8vj2cdgutp2ibp98iqlm3ezaw               	true 	71.31MB   	About an hour ago
zyo4r5frmwfx9t0b6av6fqinl               	true 	28.25MB   	35 minutes ago
u8pstr1c0p504tggwtkt0hxfp               	true 	244.5kB   	About an hour ago
jdh0mr36mdbuaxop9ug2bfz1x               	true 	3.874MB   	5 minutes ago
Total:	496.7MB
[exit 0]
```

## `docker builder prune -a -f`

```text
Total:	0B
[exit 0]
```

## `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          38        9         1.566GB   177.6MB (11%)
Containers      12        4         503.8kB   294.9kB (58%)
Local Volumes   1         1         0B        0B
Build Cache     0         0         0B        0B
[exit 0]
```

## `docker build -t hello .`

```text

[+] Building 43.1s (10/10) FINISHED                                                                                                              docker:default
 => [internal] load build definition from Dockerfile                                                                                                       0.7s
 => => transferring dockerfile: 150B                                                                                                                       0.0s
 => [internal] load metadata for docker.io/library/node:24-alpine                                                                                          0.7s
 => [internal] load .dockerignore                                                                                                                          0.9s
 => => transferring context: 2B                                                                                                                            0.0s
 => [1/5] FROM docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f                                    3.3s
 => => resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f                                    0.8s
 => [internal] load build context                                                                                                                          1.7s
 => => transferring context: 780B                                                                                                                          0.1s
 => [2/5] WORKDIR /app                                                                                                                                     0.8s
 => [3/5] COPY package*.json ./                                                                                                                            1.0s
 => [4/5] RUN npm ci                                                                                                                                      15.7s
 => [5/5] COPY . .                                                                                                                                         0.9s
 => exporting to image                                                                                                                                    15.6s
 => => exporting layers                                                                                                                                    7.2s
 => => exporting manifest sha256:51de070997cf8e1153902c259e467852ea1c9ff15a86271dc4c6b564268ab47a                                                          0.9s
 => => exporting config sha256:4656289ab140dc64a025594d5fdc9cbad1e3b7e9cce3415120782a142245cccd                                                            0.6s
 => => exporting attestation manifest sha256:480278607593220f064fb51d78573b5ddb99270cf5791417ab986ee262d938e2                                              1.2s
 => => exporting manifest list sha256:33bcab648dbb34968beee183f5d7faac908b706821ee25e4ba62e7abee85bcac                                                     0.7s
 => => naming to docker.io/library/hello:latest                                                                                                            0.1s
 => => unpacking to docker.io/library/hello:latest                                                                                                         4.2s
[exit 0]
```

## `docker system prune -f`

```text
Deleted Containers:
00c42428f6e98bd949798020ad3ade8493bf26f105253920a708c12fceb46fcc
17ee830cc582acc4c8bacc320d616e9c412eb339298df6434273bdaf88602612
8b52d06f8ccca3876e5065d0262c77ebac84e1c4de990d7a4454427c3a309527
58e0597ad2925d0e9a5eedd4dfb0f95cddca65de8f8ee54e667ea0f64391858a
8e51faa3fa31932848a34af4e826f6b935ae71bb54d1a000f1e37578cd80a704
cbe41579912062a8dad76ba68b73ab5502ab90a3dda7e4fe606c844ad9f7c75b
f73b00ced7a429ef810e995145d736d751734cf8c9a4e42c0526172638e82614
3ee950df2bfdbbc1df6ce90197d8f32147c59d1a40e591057be75bd7ab58a8b3

Deleted build cache objects:
9p3cmm56fjzypgljear3k0l1w
ulp4i6h9jhwg3lp959lhqo0pc
6hflakkaynpgo38f8lh9ecknj

Total reclaimed space: 327.7kB
[exit 0]
```

## `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          38        3         1.569GB   207.2MB (13%)
Containers      4         4         208.9kB   0B (0%)
Local Volumes   1         0         0B        0B
Build Cache     8         0         66.12MB   0B
[exit 0]
```

## `cat CopyUser; docker build --progress=plain -f CopyUser .`

```text
FROM node:24-alpine
WORKDIR /app
COPY --chown=node:node a.txt .
USER node
RUN ls -l
#0 building with "default" instance using docker driver

#1 [internal] load build definition from CopyUser
#1 transferring dockerfile: 119B 0.0s done
#1 DONE 0.2s

#2 [internal] load metadata for docker.io/library/node:24-alpine
#2 DONE 0.3s

#3 [internal] load .dockerignore
#3 transferring context: 2B 0.0s done
#3 DONE 0.3s

#4 [internal] load build context
#4 DONE 0.0s

#5 [1/4] FROM docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
#5 resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
#5 resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f 0.3s done
#5 DONE 0.3s

#6 [2/4] WORKDIR /app
#6 CACHED

#4 [internal] load build context
#4 transferring context: 38B 0.0s done
#4 DONE 0.4s

#7 [3/4] COPY --chown=node:node a.txt .
#7 DONE 0.5s

#8 [4/4] RUN ls -l
#8 0.779 total 4
#8 0.779 -rwxr-xr-x    1 node     node             6 Jan  2 01:04 a.txt
#8 DONE 0.9s

#9 exporting to image
#9 exporting layers
#9 exporting layers 0.5s done
#9 exporting manifest sha256:e3648f48b1a7a54c80d3fc7b8212066b655c944daf827ff6bc0c4a1ee4236daf 0.0s done
#9 exporting config sha256:18d75f132c481c33a3d3735d678676ac7c3d5c1a9f6bb72416e3b69cadaf4b76 0.1s done
#9 exporting attestation manifest sha256:29da50204d0ff12a91244673fc4b5452620c150017bf687a41cefb05b2bafe48 0.1s done
#9 exporting manifest list sha256:7c67f2e4c264ce2ddbdeba07014edfd26188476cb2b6a3676ae7136e9f296a94
#9 exporting manifest list sha256:7c67f2e4c264ce2ddbdeba07014edfd26188476cb2b6a3676ae7136e9f296a94 0.0s done
#9 naming to moby-dangling@sha256:7c67f2e4c264ce2ddbdeba07014edfd26188476cb2b6a3676ae7136e9f296a94 done
#9 unpacking to moby-dangling@sha256:7c67f2e4c264ce2ddbdeba07014edfd26188476cb2b6a3676ae7136e9f296a94 0.1s done
#9 DONE 1.0s
[exit 0]
```

## `cat RelWork; docker build --progress=plain -f RelWork .`

```text
FROM alpine
WORKDIR /a
WORKDIR b
RUN pwd
#0 building with "default" instance using docker driver

#1 [internal] load build definition from RelWork
#1 transferring dockerfile: 75B 0.0s done
#1 DONE 0.0s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.1s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.0s

#4 [1/4] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.1s done
#4 CACHED

#5 [2/4] WORKDIR /a
#5 DONE 0.1s

#6 [3/4] WORKDIR b
#6 DONE 0.1s

#7 [4/4] RUN pwd
#7 0.534 /a/b
#7 DONE 0.6s

#8 exporting to image
#8 exporting layers
#8 exporting layers 1.3s done
#8 exporting manifest sha256:ea0b3a42c68f3c6ef5158c8c8f66e656b0510e14de7d72b5d0725457a7832881
#8 exporting manifest sha256:ea0b3a42c68f3c6ef5158c8c8f66e656b0510e14de7d72b5d0725457a7832881 0.6s done
#8 exporting config sha256:2fde752f713caede33aed6ac684c0deb36e4c9eb9f333e372de2960462ab4fec
#8 exporting config sha256:2fde752f713caede33aed6ac684c0deb36e4c9eb9f333e372de2960462ab4fec 0.1s done
#8 exporting attestation manifest sha256:f50f1711d6c9342bf4a038c01017ffce39be875a8391bd7c02d6e2757e73291c
#8 exporting attestation manifest sha256:f50f1711d6c9342bf4a038c01017ffce39be875a8391bd7c02d6e2757e73291c 0.7s done
#8 exporting manifest list sha256:b273303981e0780efbf144bf2237708537dcbf805fa5cb8b82c86898b3b4f52c 0.0s done
#8 naming to moby-dangling@sha256:b273303981e0780efbf144bf2237708537dcbf805fa5cb8b82c86898b3b4f52c
#8 naming to moby-dangling@sha256:b273303981e0780efbf144bf2237708537dcbf805fa5cb8b82c86898b3b4f52c 0.0s done
#8 unpacking to moby-dangling@sha256:b273303981e0780efbf144bf2237708537dcbf805fa5cb8b82c86898b3b4f52c
#8 unpacking to moby-dangling@sha256:b273303981e0780efbf144bf2237708537dcbf805fa5cb8b82c86898b3b4f52c 0.2s done
#8 DONE 3.0s
[exit 0]
```

## `cat CopyDir; docker build --progress=plain -t copydir -f CopyDir .`

```text
FROM alpine
COPY src /app/src
COPY src/ /app/other/
COPY a.txt src/b.txt /app/
RUN ls -lR /app
#0 building with "default" instance using docker driver

#1 [internal] load build definition from CopyDir
#1 transferring dockerfile: 129B done
#1 DONE 0.0s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.1s

#3 [internal] load .dockerignore
#3 transferring context: 2B 0.0s done
#3 DONE 0.1s

#4 [internal] load build context
#4 DONE 0.0s

#5 [1/5] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#5 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#5 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.2s done
#5 CACHED

#4 [internal] load build context
#4 transferring context: 166B 0.1s done
#4 DONE 0.2s

#6 [2/5] COPY src /app/src
#6 DONE 0.2s

#7 [3/5] COPY src/ /app/other/
#7 DONE 0.4s

#8 [4/5] COPY a.txt src/b.txt /app/
#8 DONE 0.2s

#9 [5/5] RUN ls -lR /app
#9 0.965 /app:
#9 0.978 total 16
#9 0.978 -rwxr-xr-x    1 root     root             6 Jan  2 01:04 a.txt
#9 0.978 -rwxr-xr-x    1 root     root             4 Jan  2 01:04 b.txt
#9 0.978 drwxr-xr-x    3 root     root          4096 Jan  2 01:04 other
#9 0.978 drwxr-xr-x    3 root     root          4096 Jan  2 01:04 src
#9 0.978
#9 0.978 /app/other:
#9 0.978 total 8
#9 0.978 -rwxr-xr-x    1 root     root             4 Jan  2 01:04 b.txt
#9 0.978 drwxr-xr-x    2 root     root          4096 Jan  2 01:04 deep
#9 0.978
#9 0.978 /app/other/deep:
#9 0.978 total 4
#9 0.978 -rwxr-xr-x    1 root     root             4 Jan  2 01:04 c.txt
#9 0.978
#9 0.978 /app/src:
#9 0.978 total 8
#9 0.978 -rwxr-xr-x    1 root     root             4 Jan  2 01:04 b.txt
#9 0.978 drwxr-xr-x    2 root     root          4096 Jan  2 01:04 deep
#9 0.978
#9 0.978 /app/src/deep:
#9 0.978 total 4
#9 0.978 -rwxr-xr-x    1 root     root             4 Jan  2 01:04 c.txt
#9 DONE 1.2s

#10 exporting to image
#10 exporting layers
#10 exporting layers 1.4s done
#10 exporting manifest sha256:389de5daadd5b28209ed7affddb8d91c8d920b993266cecad75e0ee76f1fa4a8
#10 exporting manifest sha256:389de5daadd5b28209ed7affddb8d91c8d920b993266cecad75e0ee76f1fa4a8 0.1s done
#10 exporting config sha256:b4c149a764699e7774f8eb8f8849a7471606c80b98554babc3fc26c24be1a3ed 0.0s done
#10 exporting attestation manifest sha256:2d99aa6f2499511ec8644cae52c4445293e2f25d2f8f6054f340674a9a25e9cc 0.0s done
#10 exporting manifest list sha256:4c9cb13d066114da866d598ec08b4f96ad971fd77b42efe25e734a030596e6e2
#10 exporting manifest list sha256:4c9cb13d066114da866d598ec08b4f96ad971fd77b42efe25e734a030596e6e2 0.1s done
#10 naming to docker.io/library/copydir:latest done
#10 unpacking to docker.io/library/copydir:latest
#10 unpacking to docker.io/library/copydir:latest 0.4s done
#10 DONE 2.2s
[exit 0]
```

## `docker history copydir`

```text
IMAGE          CREATED         CREATED BY                                      SIZE      COMMENT
4c9cb13d0661   3 seconds ago   RUN /bin/sh -c ls -lR /app # buildkit           4.1kB     buildkit.dockerfile.v0
<missing>      5 seconds ago   COPY a.txt src/b.txt /app/ # buildkit           16.4kB    buildkit.dockerfile.v0
<missing>      5 seconds ago   COPY src/ /app/other/ # buildkit                24.6kB    buildkit.dockerfile.v0
<missing>      5 seconds ago   COPY src /app/src # buildkit                    24.6kB    buildkit.dockerfile.v0
<missing>      2 weeks ago     CMD ["/bin/sh"]                                 0B        buildkit.dockerfile.v0
<missing>      2 weeks ago     ADD alpine-minirootfs-3.25.1-x86_64.tar.gz /…   9.12MB    buildkit.dockerfile.v0
[exit 0]
```

## `cat CopyRename; docker build --progress=plain -f CopyRename .`

```text
FROM alpine
COPY a.txt /etc/new.txt
RUN cat /etc/new.txt
#0 building with "default" instance using docker driver

#1 [internal] load build definition from CopyRename
#1 transferring dockerfile: 94B 0.0s done
#1 DONE 0.1s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.2s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.1s

#4 [internal] load build context
#4 DONE 0.0s

#5 [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#5 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#5 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.2s done
#5 DONE 0.3s

#5 [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#5 CACHED

#4 [internal] load build context
#4 transferring context: 26B 0.0s done
#4 DONE 0.3s

#6 [2/3] COPY a.txt /etc/new.txt
#6 DONE 0.5s

#7 [3/3] RUN cat /etc/new.txt
#7 1.449 hello
#7 DONE 1.7s

#8 exporting to image
#8 exporting layers
#8 exporting layers 1.7s done
#8 exporting manifest sha256:b5b0967fec5c325d1d4c6c8cf79980c3fcc1d16c0aa458fe746aca6e7912f600 0.1s done
#8 exporting config sha256:b0abc285ddd0ab979ad1b9e907fd76f4c491ba1898e252676ca0d0862575ba0c
#8 exporting config sha256:b0abc285ddd0ab979ad1b9e907fd76f4c491ba1898e252676ca0d0862575ba0c 0.1s done
#8 exporting attestation manifest sha256:839969d0f8abb9c0d8648c353a5610070d3eaa34614b2a68d6e6f388abf0c063
#8 exporting attestation manifest sha256:839969d0f8abb9c0d8648c353a5610070d3eaa34614b2a68d6e6f388abf0c063 0.2s done
#8 exporting manifest list sha256:51a83d6a3c89002c6dd2f3757d3f35c119194db6deaba89ca60fb489d23328a9
#8 exporting manifest list sha256:51a83d6a3c89002c6dd2f3757d3f35c119194db6deaba89ca60fb489d23328a9 0.1s done
#8 naming to moby-dangling@sha256:51a83d6a3c89002c6dd2f3757d3f35c119194db6deaba89ca60fb489d23328a9 0.0s done
#8 unpacking to moby-dangling@sha256:51a83d6a3c89002c6dd2f3757d3f35c119194db6deaba89ca60fb489d23328a9
#8 unpacking to moby-dangling@sha256:51a83d6a3c89002c6dd2f3757d3f35c119194db6deaba89ca60fb489d23328a9 0.2s done
#8 DONE 2.6s
[exit 0]
```

## `cat CopyOver; docker build --progress=plain -f CopyOver .`

```text
FROM alpine
COPY src a.txt
RUN ls -l / /a.txt
#0 building with "default" instance using docker driver

#1 [internal] load build definition from CopyOver
#1 transferring dockerfile:
#1 transferring dockerfile: 81B 0.0s done
#1 DONE 2.5s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 6.4s

#3 [internal] load .dockerignore
#3 transferring context: 2B 0.0s done
#3 DONE 0.2s

#4 [internal] load build context
#4 DONE 0.0s

#5 [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#5 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.1s done
#5 DONE 0.2s

#5 [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#5 CACHED

#4 [internal] load build context
#4 transferring context: 142B 0.0s done
#4 DONE 0.1s

#6 [2/3] COPY src a.txt
#6 DONE 0.4s

#7 [3/3] RUN ls -l / /a.txt
#7 2.508 /:
#7 2.511 total 60
#7 2.511 drwxr-xr-x    3 root     root          4096 Jan  2 01:04 a.txt
#7 2.511 drwxr-xr-x    2 root     root          4096 Dec 15 11:44 bin
#7 2.511 drwxr-xr-x    5 root     root           340 Jan  2 01:10 dev
#7 2.511 drwxr-xr-x    1 root     root          4096 Jan  2 01:10 etc
#7 2.511 drwxr-xr-x    2 root     root          4096 Dec 15 11:44 home
#7 2.511 drwxr-xr-x    6 root     root          4096 Dec 15 11:44 lib
#7 2.511 drwxr-xr-x    5 root     root          4096 Dec 15 11:44 media
#7 2.511 drwxr-xr-x    2 root     root          4096 Dec 15 11:44 mnt
#7 2.511 drwxr-xr-x    2 root     root          4096 Dec 15 11:44 opt
#7 2.511 dr-xr-xr-x  193 root     root             0 Jan  2 01:10 proc
#7 2.511 drwx------    2 root     root          4096 Dec 15 11:44 root
#7 2.511 drwxr-xr-x    3 root     root          4096 Dec 15 11:44 run
#7 2.511 drwxr-xr-x    2 root     root          4096 Dec 15 11:44 sbin
#7 2.511 drwxr-xr-x    2 root     root          4096 Dec 15 11:44 srv
#7 2.511 dr-xr-xr-x   12 root     root             0 Jan  2 01:10 sys
#7 2.511 drwxrwxrwt    2 root     root          4096 Dec 15 11:44 tmp
#7 2.511 drwxr-xr-x    7 root     root          4096 Dec 15 11:44 usr
#7 2.511 drwxr-xr-x   11 root     root          4096 Dec 15 11:44 var
#7 2.511
#7 2.511 /a.txt:
#7 2.511 total 8
#7 2.511 -rwxr-xr-x    1 root     root             4 Jan  2 01:04 b.txt
#7 2.511 drwxr-xr-x    2 root     root          4096 Jan  2 01:04 deep
#7 DONE 2.7s

#8 exporting to image
#8 exporting layers
#8 exporting layers 0.7s done
#8 exporting manifest sha256:9f9e63312f33525de5536f47bee359d0c718c1a0f708be184c591ebf51a2c5a7 0.1s done
#8 exporting config sha256:a46a1dc278257a3c454517f0da70bdaaa826817689a5e660fd5d574dd38feaea 0.1s done
#8 exporting attestation manifest sha256:260ca3116330ca4f3b4a8c77f9f565a285dc028791a9ef1e70f053b9e4b72b0c
#8 exporting attestation manifest sha256:260ca3116330ca4f3b4a8c77f9f565a285dc028791a9ef1e70f053b9e4b72b0c 0.2s done
#8 exporting manifest list sha256:2893ec5ab298beaccc868a66e0e7ca71888336e93a909d8d8ddbb075913b5b29
#8 exporting manifest list sha256:2893ec5ab298beaccc868a66e0e7ca71888336e93a909d8d8ddbb075913b5b29 0.1s done
#8 naming to moby-dangling@sha256:2893ec5ab298beaccc868a66e0e7ca71888336e93a909d8d8ddbb075913b5b29
#8 naming to moby-dangling@sha256:2893ec5ab298beaccc868a66e0e7ca71888336e93a909d8d8ddbb075913b5b29 0.0s done
#8 unpacking to moby-dangling@sha256:2893ec5ab298beaccc868a66e0e7ca71888336e93a909d8d8ddbb075913b5b29
#8 unpacking to moby-dangling@sha256:2893ec5ab298beaccc868a66e0e7ca71888336e93a909d8d8ddbb075913b5b29 0.2s done
#8 DONE 1.7s
[exit 0]
```

## `docker build -q -t cmdmissing -f CmdMissing .; docker run --rm cmdmissing`

```text
sha256:fd65138704e6a186da126c60349085bb284da7b0a2487fb3f4202bcb0a1e2dd5
docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "nope": executable file not found in $PATH

Run 'docker run --help' for more information
[exit 127]
```

## `docker build -t node20 -f Node20 . & sleep 8; kill -INT $!; wait $!; echo "exit code $?"`

```text

[+] Building 35.0s (6/6) FINISHED                                                                                                                docker:default
 => [internal] load build definition from Node20                                                                                                           0.1s
 => => transferring dockerfile: 58B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.2s
 => [internal] load .dockerignore                                                                                                                          0.0s
 => => transferring context: 2B                                                                                                                            0.0s
 => CACHED [1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                              0.1s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.1s
 => [2/2] RUN sleep 30                                                                                                                                    32.5s
 => exporting to image                                                                                                                                     1.4s
 => => exporting layers                                                                                                                                    0.7s
 => => exporting manifest sha256:f2eb24ebe2b067c2f3dea3558d755ca24037ae30f735413be09b7965367b9f18                                                          0.1s
 => => exporting config sha256:91c33479988f9b913e5979be6929a95b686a152bb53f4395b4a76513f01f6f75                                                            0.2s
 => => exporting attestation manifest sha256:642e1abe94754a01057e6e420764e4cd21cc48bd7cd96dc33831eed0794e9a9c                                              0.1s
 => => exporting manifest list sha256:5975eaf5efe71e6bf0b057603ec70cc6a27a04dd069f77a4250af9a7bfed18d7                                                     0.1s
 => => naming to docker.io/library/node20:latest                                                                                                           0.0s
 => => unpacking to docker.io/library/node20:latest                                                                                                        0.0s
exit code 0
[exit 0]
```

## `docker build --progress=plain -t node20 -f Node20 . & sleep 8; kill -INT $!; wait $!; echo "exit code $?"`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Node20
#1 transferring dockerfile: 58B done
#1 DONE 0.1s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 0.1s

#3 [internal] load .dockerignore
#3 transferring context: 2B done
#3 DONE 0.1s

#4 [1/2] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#4 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.2s done
#4 DONE 0.3s

#5 [2/2] RUN sleep 30
#5 CACHED

#6 exporting to image
#6 exporting layers 0.0s done
#6 exporting manifest sha256:f2eb24ebe2b067c2f3dea3558d755ca24037ae30f735413be09b7965367b9f18 0.0s done
#6 exporting config sha256:91c33479988f9b913e5979be6929a95b686a152bb53f4395b4a76513f01f6f75 0.0s done
#6 exporting attestation manifest sha256:7fd1175d7acc1fe567db9b72f9eafa92dc10bf663de52e4a0b8b2d5796a2ca8f
#6 exporting attestation manifest sha256:7fd1175d7acc1fe567db9b72f9eafa92dc10bf663de52e4a0b8b2d5796a2ca8f 0.5s done
#6 exporting manifest list sha256:a04c94036beed3a84afbd8150ad22b7fded48ca50185ec3413532e27644dcb2b
#6 exporting manifest list sha256:a04c94036beed3a84afbd8150ad22b7fded48ca50185ec3413532e27644dcb2b 0.1s done
#6 naming to docker.io/library/node20:latest
#6 naming to docker.io/library/node20:latest 0.0s done
#6 unpacking to docker.io/library/node20:latest 0.1s done
#6 DONE 1.3s
sh: can't kill pid 25343: No such process
exit code 0
[exit 0]
```

## `docker build --progress=bad .`

```text
ERROR: invalid progress mode bad
[exit 1]
```

## `docker build --push -f CopyRename -t local/x .`

```text

[+] Building 7.1s (8/8) FINISHED                                                                                                                 docker:default
 => [internal] load build definition from CopyRename                                                                                                       0.1s
 => => transferring dockerfile: 94B                                                                                                                        0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.1s
 => [internal] load .dockerignore                                                                                                                          0.3s
 => => transferring context: 2B                                                                                                                            0.0s
 => [internal] load build context                                                                                                                          0.1s
 => => transferring context: 38B                                                                                                                           0.0s
 => [1/3] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.2s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.2s
 => CACHED [2/3] COPY a.txt /etc/new.txt                                                                                                                   0.0s
 => CACHED [3/3] RUN cat /etc/new.txt                                                                                                                      0.0s
 => ERROR exporting to image                                                                                                                               5.1s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:b5b0967fec5c325d1d4c6c8cf79980c3fcc1d16c0aa458fe746aca6e7912f600                                                          0.0s
 => => exporting config sha256:b0abc285ddd0ab979ad1b9e907fd76f4c491ba1898e252676ca0d0862575ba0c                                                            0.0s
 => => exporting attestation manifest sha256:23cbf07458c130ddc63fa5507e0cf9c3c74f04d1bc97a11fc2f91a0965a808f4                                              0.1s
 => => exporting manifest list sha256:e6fde019b13955eeb7448ca4798df7e8f613efbe5fde7bba1288f0d428fe326f                                                     0.1s
 => => naming to docker.io/local/x:latest                                                                                                                  0.0s
 => => pushing layers                                                                                                                                      4.8s
------
 > exporting to image:
------
ERROR: failed to build: failed to solve: failed to push docker.io/local/x:latest: push access denied, repository does not exist or may require authorization: server message: insufficient_scope: authorization failed
[exit 1]
```

## `docker buildx`

```text
Usage:  docker buildx [OPTIONS] COMMAND

Extended build capabilities with BuildKit

Options:
      --builder string   Override the configured builder instance
  -D, --debug            Enable debug logging

Management Commands:
  dap         Start debug adapter protocol compatible debugger
  history     Commands to work on build records
  imagetools  Commands to work on images in registry
  policy      Commands for working with build policies
  replay      Replay a build from its provenance (EXPERIMENTAL)

Commands:
  bake        Build from a file
  build       Start a build
  create      Create a new builder instance
  dial-stdio  Proxy current stdio streams to builder instance
  du          Disk usage
  inspect     Inspect current builder instance
  ls          List builder instances
  prune       Remove build cache
  rm          Remove one or more builder instances
  stop        Stop builder instance
  use         Set the current builder instance
  version     Show buildx version information

Run 'docker buildx COMMAND --help' for more information on a command.

Experimental commands and flags are hidden. Set BUILDX_EXPERIMENTAL=1 to show them.
[exit 0]
```

## `docker builder`

```text
Usage:  docker buildx [OPTIONS] COMMAND

Extended build capabilities with BuildKit

Options:
      --builder string   Override the configured builder instance (default "default")
  -D, --debug            Enable debug logging

Management Commands:
  dap         Start debug adapter protocol compatible debugger
  history     Commands to work on build records
  imagetools  Commands to work on images in registry
  policy      Commands for working with build policies
  replay      Replay a build from its provenance (EXPERIMENTAL)

Commands:
  bake        Build from a file
  build       Start a build
  create      Create a new builder instance
  dial-stdio  Proxy current stdio streams to builder instance
  du          Disk usage
  inspect     Inspect current builder instance
  ls          List builder instances
  prune       Remove build cache
  rm          Remove one or more builder instances
  stop        Stop builder instance
  use         Set the current builder instance
  version     Show buildx version information

Run 'docker buildx COMMAND --help' for more information on a command.

Experimental commands and flags are hidden. Set BUILDX_EXPERIMENTAL=1 to show them.
[exit 0]
```

## `docker builder nope`

```text
Usage:  docker buildx [OPTIONS] COMMAND

Extended build capabilities with BuildKit

Options:
      --builder string   Override the configured builder instance (default "default")
  -D, --debug            Enable debug logging

Management Commands:
  dap         Start debug adapter protocol compatible debugger
  history     Commands to work on build records
  imagetools  Commands to work on images in registry
  policy      Commands for working with build policies
  replay      Replay a build from its provenance (EXPERIMENTAL)

Commands:
  bake        Build from a file
  build       Start a build
  create      Create a new builder instance
  dial-stdio  Proxy current stdio streams to builder instance
  du          Disk usage
  inspect     Inspect current builder instance
  ls          List builder instances
  prune       Remove build cache
  rm          Remove one or more builder instances
  stop        Stop builder instance
  use         Set the current builder instance
  version     Show buildx version information

Run 'docker buildx COMMAND --help' for more information on a command.

Experimental commands and flags are hidden. Set BUILDX_EXPERIMENTAL=1 to show them.
ERROR: unknown command: "nope"
[exit 1]
```

## `docker buildx prune --help`

```text
Usage:  docker buildx prune

Remove build cache

Options:
  -a, --all                    Include internal/frontend images
      --builder string         Override the configured builder instance
  -D, --debug                  Enable debug logging
      --filter filter          Provide filter values
  -f, --force                  Do not prompt for confirmation
      --max-used-space bytes   Maximum amount of disk space allowed to keep for cache
      --min-free-space bytes   Target amount of free disk space after pruning
      --reserved-space bytes   Amount of disk space always allowed to keep for cache
      --timeout duration       Override the default timeout for loading builder status (default 20s)
      --verbose                Provide a more verbose output
[exit 0]
```

## `docker builder build --help | head -12`

```text
Usage:  docker buildx build [OPTIONS] PATH | URL | -

Start a build

Aliases:
  docker build, docker builder build, docker image build, docker buildx b

Options:
      --add-host strings              Add a custom host-to-IP mapping (format: "host:ip")
      --allow stringArray             Allow extra privileged entitlement (e.g., "network.host", "security.insecure", "device", "buildx.local.delete")
      --annotation stringArray        Add annotation to the image
      --attest stringArray            Attestation parameters (format: "type=sbom,generator=image")
[exit 0]
```

## `docker build -q -t dang:1 .`

```text
sha256:69fb7c00c86269e31132a3ef602575e405d2ae635b1b1c7b8580fd767899437e
[exit 0]
```

## `docker run -d --name keep dang:1`

```text
db6849d2895c407897a0b1fc42ff923eafdfe7376df8a152cbdf96a9d538b531
[exit 0]
```

## `docker ps --filter name=keep`

```text
CONTAINER ID   IMAGE     COMMAND                  CREATED         STATUS        PORTS      NAMES
db6849d2895c   dang:1    "docker-entrypoint.s…"   2 seconds ago   Up 1 second   3000/tcp   keep
[exit 0]
```

## `docker images dang`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE         ID             DISK USAGE   CONTENT SIZE   EXTRA
dang:1        69fb7c00c862        247MB         63.3MB    U
dang:latest   da3094a2c496        247MB         63.3MB
[exit 0]
```

## `echo 'console.log(1)' >> server.js; docker build -q -t dang:1 .`

```text
sha256:f198640dadcc90cb55413835f1c2912584f5b4acd04457e69e032847289d01ae
[exit 0]
```

## `docker images -a | grep -E 'dang|untagged|IMAGE'`

```text
IMAGE                ID             DISK USAGE   CONTENT SIZE   EXTRA
dang:1               f198640dadcc        247MB         63.3MB
dang:latest          da3094a2c496        247MB         63.3MB
<untagged>           2893ec5ab298         13MB         3.88MB
<untagged>           0a407251ec98         13MB         3.88MB
<untagged>           51a83d6a3c89         13MB         3.88MB
<untagged>           b273303981e0         13MB         3.88MB
<untagged>           7c67f2e4c264        244MB         62.8MB
[exit 0]
```

## `docker images --filter dangling=true`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE        ID             DISK USAGE   CONTENT SIZE   EXTRA
<untagged>   2893ec5ab298         13MB         3.88MB
<untagged>   51a83d6a3c89         13MB         3.88MB
<untagged>   b273303981e0         13MB         3.88MB
<untagged>   7c67f2e4c264        244MB         62.8MB
<untagged>   0a407251ec98         13MB         3.88MB
[exit 0]
```

## `docker ps --filter name=keep`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED          STATUS          PORTS      NAMES
db6849d2895c   69fb7c00c862   "docker-entrypoint.s…"   19 seconds ago   Up 18 seconds   3000/tcp   keep
[exit 0]
```

## `docker inspect keep --format '{{.Image}}'`

```text
sha256:69fb7c00c86269e31132a3ef602575e405d2ae635b1b1c7b8580fd767899437e
[exit 0]
```

## `docker image inspect $(docker inspect keep --format '{{.Image}}') --format '{{.Id}}'`

```text

Error response from daemon: No such image: sha256:69fb7c00c86269e31132a3ef602575e405d2ae635b1b1c7b8580fd767899437e
[exit 1]
```

## `docker rm -f keep`

```text
keep
[exit 0]
```

## `docker images --filter dangling=true`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE        ID             DISK USAGE   CONTENT SIZE   EXTRA
<untagged>   2893ec5ab298         13MB         3.88MB
<untagged>   51a83d6a3c89         13MB         3.88MB
<untagged>   b273303981e0         13MB         3.88MB
<untagged>   7c67f2e4c264        244MB         62.8MB
<untagged>   0a407251ec98         13MB         3.88MB
[exit 0]
```

## `docker tag dang:1 dang:2; echo 'console.log(3)' >> server.js; docker build -q -t dang:1 .; docker images dang`

```text
sha256:2a74d488cc42fd5b76133aab5c05b2e32e77da566f25517000b39a8e88cce1cd
                                                                                                                                            i Info →   U  In Use
IMAGE         ID             DISK USAGE   CONTENT SIZE   EXTRA
dang:1        2a74d488cc42        247MB         63.3MB
dang:2        f198640dadcc        247MB         63.3MB
dang:latest   da3094a2c496        247MB         63.3MB
[exit 0]
```

## `docker build -q .`

```text
sha256:2675222caf2930a3f67f832cd0886f1dafd264271884b4bc44636dfc167f95af
[exit 0]
```

## `docker images --filter dangling=true`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE        ID             DISK USAGE   CONTENT SIZE   EXTRA
<untagged>   2675222caf29        247MB         63.3MB
<untagged>   2893ec5ab298         13MB         3.88MB
<untagged>   51a83d6a3c89         13MB         3.88MB
<untagged>   b273303981e0         13MB         3.88MB
<untagged>   7c67f2e4c264        244MB         62.8MB
<untagged>   0a407251ec98         13MB         3.88MB
[exit 0]
```

## `docker rmi dang:1 dang:2`

```text
Untagged: dang:1
Deleted: sha256:2a74d488cc42fd5b76133aab5c05b2e32e77da566f25517000b39a8e88cce1cd
Untagged: dang:2
Deleted: sha256:f198640dadcc90cb55413835f1c2912584f5b4acd04457e69e032847289d01ae
[exit 0]
```

## `docker build -q -t npmstart -f NpmCmd .; docker run -d --name ns -p 3100:3000 npmstart; sleep 4; docker logs ns; wget -qO- localhost:3100`

```text
sha256:49c36afb052c9385164c4bf4848751f60731592cd561ca8237924084e7f261a8
255a5cee2eb22bbcd2d54e845dedfbbf7a6ef7365af50f60b42f71071088fb6c
wget: error getting response: Connection reset by peer
[exit 1]
```

## `docker top ns`

```text
PID                 USER                TIME                COMMAND
26244               root                0:06                npm start
26307               root                0:00                {MainThread} node server.js
[exit 0]
```

## `docker exec ns ps`

```text
PID   USER     TIME  COMMAND
    1 root      0:06 npm start
   18 root      0:00 {MainThread} node server.js
   25 root      0:00 ps
[exit 0]
```

## `docker ps --no-trunc --filter name=ns`

```text
CONTAINER ID                                                       IMAGE      COMMAND                            CREATED          STATUS          PORTS                                         NAMES
255a5cee2eb22bbcd2d54e845dedfbbf7a6ef7365af50f60b42f71071088fb6c   npmstart   "docker-entrypoint.sh npm start"   11 seconds ago   Up 10 seconds   0.0.0.0:3100->3000/tcp, [::]:3100->3000/tcp   ns
[exit 0]
```

## `docker stop ns; docker ps -a --filter name=ns`

```text
ns
CONTAINER ID   IMAGE      COMMAND                  CREATED          STATUS                     PORTS     NAMES
255a5cee2eb2   npmstart   "docker-entrypoint.s…"   18 seconds ago   Exited (1) 2 seconds ago             ns
[exit 0]
```

## `docker build -q -t shellnode -f ShellNode .; docker run -d --name sn shellnode; sleep 2; docker top sn; docker exec sn ps; docker logs sn`

```text
sha256:e90ac5ed507af53668d524733582f8b1f653793f94c79b3ddabddf34a03cae35
74c7a2603cd5e0625588c74cfe54625250f0b13d4c61d258120ff7f1d4ac9b7f
PID                 USER                TIME                COMMAND
26559               root                0:01                {MainThread} node server.js
PID   USER     TIME  COMMAND
    1 root      0:01 {MainThread} node server.js
   14 root      0:00 ps
Listening on port 3000
[exit 0]
```

## `docker rm -f ns sn`

```text
ns
sn
[exit 0]
```

## `docker images`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE   ID             DISK USAGE   CONTENT SIZE   EXTRA
[exit 0]
```

## `docker build -t hello .`

```text

[+] Building 19.4s (10/10) FINISHED                                                                                                              docker:default
 => [internal] load build definition from Dockerfile                                                                                                       0.6s
 => => transferring dockerfile: 150B                                                                                                                       0.0s
 => [internal] load metadata for docker.io/library/node:24-alpine                                                                                          4.7s
 => [internal] load .dockerignore                                                                                                                          0.1s
 => => transferring context: 2B                                                                                                                            0.0s
 => [1/5] FROM docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f                                    0.6s
 => => resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f                                    0.1s
 => [internal] load build context                                                                                                                          0.2s
 => => transferring context: 758B                                                                                                                          0.0s
 => [2/5] WORKDIR /app                                                                                                                                     0.2s
 => [3/5] COPY package*.json ./                                                                                                                            0.4s
 => [4/5] RUN npm ci                                                                                                                                       8.5s
 => [5/5] COPY . .                                                                                                                                         0.4s
 => exporting to image                                                                                                                                     2.0s
 => => exporting layers                                                                                                                                    1.0s
 => => exporting manifest sha256:27a42235a87d437d3aad0b573115bd2aae805ad01042aa48cd42fea7eda520a8                                                          0.1s
 => => exporting config sha256:4a6abb42a7dc80c9470b56001d067b8e8a9553409df321547bf9eb518bc4c25b                                                            0.0s
 => => exporting attestation manifest sha256:39122860ba2c74015dca4d5b2a4c303a5c5c5161050d6e05647a62bd5b5070d7                                              0.0s
 => => exporting manifest list sha256:324cbd0467b4fb16a5f41e2dbc5fb0a28e1e72924952013482eb293343e94047                                                     0.0s
 => => naming to docker.io/library/hello:latest                                                                                                            0.0s
 => => unpacking to docker.io/library/hello:latest                                                                                                         0.7s
[exit 0]
```

## `docker images`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE          ID             DISK USAGE   CONTENT SIZE   EXTRA
hello:latest   324cbd0467b4        247MB         63.3MB
[exit 0]
```

## `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          7         0         250.8MB   6.731MB (2%)
Containers      0         0         0B        0B
Local Volumes   1         0         0B        0B
Build Cache     11        0         66.16MB   32.77kB
[exit 0]
```

## `docker system df -v`

```text
Images space usage:

REPOSITORY   TAG       IMAGE ID       CREATED         SIZE      SHARED SIZE   UNIQUE SIZE   CONTAINERS
hello        latest    324cbd0467b4   9 seconds ago   247MB     244.1MB       3.316MB       0
<none>       <none>    2675222caf29   3 minutes ago   247MB     244.1MB       3.307MB       0
<none>       <none>    2893ec5ab298   5 minutes ago   13MB      13MB          28.43kB       0
<none>       <none>    51a83d6a3c89   6 minutes ago   13MB      13MB          20.21kB       0
<none>       <none>    b273303981e0   6 minutes ago   13MB      13MB          28.8kB        0
<none>       <none>    7c67f2e4c264   6 minutes ago   244MB     244.1MB       27.36kB       0
<none>       <none>    0a407251ec98   2 weeks ago     13MB      13MB          3.161kB       0

Containers space usage:

CONTAINER ID   IMAGE     COMMAND   LOCAL VOLUMES   SIZE      CREATED   STATUS    NAMES

Local Volumes space usage:

VOLUME NAME                                                        LINKS     SIZE
bfe22b4ca014a80b69d608c4b3b0882d28ad3c4450e2d395a83f3bd08ab0e1ed   0         0B

Build cache usage: 66.16MB

CACHE ID       CACHE TYPE     SIZE      CREATED          LAST USED        USAGE     SHARED
2gh0uuugosxo   regular        3.87MB    18 seconds ago   18 seconds ago   1         true
584nandrwzg2   regular        57.7MB    18 seconds ago   18 seconds ago   1         true
vba9cjdg7rvh   regular        1.26MB    18 seconds ago   17 seconds ago   1         true
feeskt79wo44   regular        444B      18 seconds ago   4 seconds ago    1         true
i1zr65x01ag2   regular        8.29kB    17 seconds ago   4 seconds ago    1         true
ndf1s0jgiq1p   regular        3.27MB    8 seconds ago    4 seconds ago    1         true
ch12w3iaa9y5   regular        25kB      8 seconds ago    4 seconds ago    1         true
rzyj5ha2r3lw   source.local   8.19kB    23 seconds ago   4 seconds ago    1         false
qp5ygm1nkzc2   source.local   20.5kB    18 seconds ago   4 seconds ago    1         false
89ibpugjyho0   regular        16.7kB    17 seconds ago   4 seconds ago    1         true
r0yhlcoixj1r   source.local   4.1kB     18 seconds ago   4 seconds ago    1         false
[exit 0]
```

## `docker build -t hello .`

```text

[+] Building 4.8s (10/10) FINISHED                                                                                                               docker:default
 => [internal] load build definition from Dockerfile                                                                                                       0.2s
 => => transferring dockerfile: 150B                                                                                                                       0.0s
 => [internal] load metadata for docker.io/library/node:24-alpine                                                                                          1.1s
 => [internal] load .dockerignore                                                                                                                          0.9s
 => => transferring context: 2B                                                                                                                            0.0s
 => [1/5] FROM docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f                                    0.4s
 => => resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f                                    0.3s
 => [internal] load build context                                                                                                                          0.3s
 => => transferring context: 128B                                                                                                                          0.0s
 => CACHED [2/5] WORKDIR /app                                                                                                                              0.0s
 => CACHED [3/5] COPY package*.json ./                                                                                                                     0.0s
 => CACHED [4/5] RUN npm ci                                                                                                                                0.0s
 => CACHED [5/5] COPY . .                                                                                                                                  0.0s
 => exporting to image                                                                                                                                     1.0s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:27a42235a87d437d3aad0b573115bd2aae805ad01042aa48cd42fea7eda520a8                                                          0.1s
 => => exporting config sha256:4a6abb42a7dc80c9470b56001d067b8e8a9553409df321547bf9eb518bc4c25b                                                            0.1s
 => => exporting attestation manifest sha256:6d4c981f246584d64cfe3d572ef94b65dcb923825918aaed475d935ffaddaf4b                                              0.2s
 => => exporting manifest list sha256:ef6ce1b1fc730a0c2445cffa5cf6765683e169c1dde6e4d7fe8ef806cd7b8801                                                     0.2s
 => => naming to docker.io/library/hello:latest                                                                                                            0.0s
 => => unpacking to docker.io/library/hello:latest                                                                                                         0.0s
[exit 0]
```

## `docker builder prune -f`

```text
ID						RECLAIMABLE	SIZE		LAST ACCESSED
r0yhlcoixj1r3hg3uennpwfgy*              	true 		4.096kB   	2 seconds ago
rzyj5ha2r3lw6kf3243cw2ojc*              	true 	8.192kB   	2 seconds ago
qp5ygm1nkzc2x6n709xnng32z*              	true 	20.48kB   	2 seconds ago
Total:	32.77kB
[exit 0]
```

## `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          7         0         250.8MB   6.731MB (2%)
Containers      0         0         0B        0B
Local Volumes   1         0         0B        0B
Build Cache     8         0         66.12MB   0B
[exit 0]
```

## `docker builder prune -a -f`

```text
ID						RECLAIMABLE	SIZE		LAST ACCESSED
ch12w3iaa9y57agmv440xt8ms               	true 		24.98kB   	6 seconds ago
ndf1s0jgiq1pog1sy9esy7n6r               	true 	3.267MB   	20 seconds ago
89ibpugjyho05rs0hfxd082ol               	true 	16.66kB   	20 seconds ago
i1zr65x01ag2540ezb05gs0ix               	true 	8.285kB   	20 seconds ago
feeskt79wo44pcgbou7y3w4up               	true 	444B      	20 seconds ago
vba9cjdg7rvhuyztuvfj12rzc               	true 	1.262MB   	33 seconds ago
584nandrwzg2ncmkycq3r7d8b               	true 	57.67MB   	34 seconds ago
2gh0uuugosxoqf4hupnpgj92k               	true 	3.874MB   	34 seconds ago
Total:	66.12MB
[exit 0]
```

## `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          7         0         250.8MB   6.731MB (2%)
Containers      0         0         0B        0B
Local Volumes   1         0         0B        0B
Build Cache     0         0         0B        0B
[exit 0]
```

## `docker build -t hello .`

```text

[+] Building 14.4s (10/10) FINISHED                                                                                                              docker:default
 => [internal] load build definition from Dockerfile                                                                                                       0.7s
 => => transferring dockerfile: 150B                                                                                                                       0.0s
 => [internal] load metadata for docker.io/library/node:24-alpine                                                                                          2.7s
 => [internal] load .dockerignore                                                                                                                          0.3s
 => => transferring context: 2B                                                                                                                            0.0s
 => [1/5] FROM docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f                                    0.8s
 => => resolve docker.io/library/node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f                                    0.3s
 => [internal] load build context                                                                                                                          0.4s
 => => transferring context: 758B                                                                                                                          0.0s
 => [2/5] WORKDIR /app                                                                                                                                     0.7s
 => [3/5] COPY package*.json ./                                                                                                                            0.4s
 => [4/5] RUN npm ci                                                                                                                                       4.7s
 => [5/5] COPY . .                                                                                                                                         0.1s
 => exporting to image                                                                                                                                     2.7s
 => => exporting layers                                                                                                                                    1.6s
 => => exporting manifest sha256:7d5b1f2958cf1e4628b82b15332bf70f0d247c5ee1c085950aeb484f5072bdbb                                                          0.0s
 => => exporting config sha256:58a773a2a36990ae51305d53aa97c46c5ef4681378828a810156aa3efe51984d                                                            0.0s
 => => exporting attestation manifest sha256:4a268884cc71362147fbcebe98f80004451c5e113e2450be4527ba9ba9c23282                                              0.1s
 => => exporting manifest list sha256:2804c5cbfcac98fd860ad2c8b7670b1c34eb39bfca7e53620a40923fdfb25589                                                     0.1s
 => => naming to docker.io/library/hello:latest                                                                                                            0.0s
 => => unpacking to docker.io/library/hello:latest                                                                                                         0.8s
[exit 0]
```

## `docker rmi hello`

```text
Untagged: hello:latest
Deleted: sha256:2804c5cbfcac98fd860ad2c8b7670b1c34eb39bfca7e53620a40923fdfb25589
[exit 0]
```

## `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          6         0         247.5MB   3.415MB (1%)
Containers      0         0         0B        0B
Local Volumes   1         0         0B        0B
Build Cache     11        0         66.16MB   62.29MB
[exit 0]
```

## `docker builder prune -f`

```text
ID						RECLAIMABLE	SIZE		LAST ACCESSED
p1mspokdwd5m4gq2f5828b4wr               	true 		24.98kB   	3 seconds ago
0efbah4trsbx9ila3inynj2op*              	true 	4.096kB   	3 seconds ago
t3vp63f2abcf3esygfhka7i00*              	true 	8.192kB   	3 seconds ago
sx6okiilnt0ku2qtminqjs07o*              	true 	20.48kB   	3 seconds ago
kpsktsevsg5fy8oiz09vymhxl               	true 	3.271MB   	3 seconds ago
e3zn9vec6gwqnea6taoipjpwd               	true 	16.66kB   	3 seconds ago
jpapdeljz6wxwjjx3uut72mel               	true 	8.285kB   	3 seconds ago
ja4tee7yuqhar9nw90ae9c40q               	true 	444B      	3 seconds ago
e0itljh5mn2mvsly8k70o0rzf               	true 	1.262MB   	13 seconds ago
kosidnx72q8eoxmt4k0o1p08z               	true 	57.67MB   	13 seconds ago
Total:	62.29MB
[exit 0]
```

## `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          6         0         247.5MB   3.415MB (1%)
Containers      0         0         0B        0B
Local Volumes   1         0         0B        0B
Build Cache     1         0         3.874MB   0B
[exit 0]
```

## `docker builder prune -a -f`

```text
ID						RECLAIMABLE	SIZE		LAST ACCESSED
l01loarhwipno9cpnifrcjep1               	true 		3.874MB   	15 seconds ago
Total:	3.874MB
[exit 0]
```

## `docker build --progress=plain -t notes:1.0 .`

```text
#0 building with "default" instance using docker driver

#1 [internal] load build definition from Dockerfile
#1 transferring dockerfile: 287B 0.0s done
#1 DONE 0.1s

#2 [internal] load metadata for docker.io/library/alpine:latest
#2 DONE 3.3s

#3 [internal] load .dockerignore
#3 transferring context: 64B done
#3 DONE 0.1s

#4 [internal] load build context
#4 DONE 0.0s

#5 [build 1/5] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
#5 resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e 0.1s done
#5 DONE 0.2s

#6 [build 2/5] WORKDIR /app
#6 DONE 0.1s

#4 [internal] load build context
#4 transferring context: 139B 0.0s done
#4 DONE 0.1s

#7 [build 3/5] COPY package.json .
#7 DONE 0.1s

#8 [build 4/5] RUN echo "installing dependencies" && sleep 1
#8 0.612 installing dependencies
#8 DONE 1.7s

#9 [build 5/5] COPY src ./src
#9 DONE 0.1s

#10 [stage-1 3/3] COPY --from=build /app .
#10 DONE 0.2s

#11 exporting to image
#11 exporting layers
#11 exporting layers 0.7s done
#11 exporting manifest sha256:5b1d60ba40767fbe8e923161b0649bbcd199e35fcc89cf1811239e27ebfc6228
#11 exporting manifest sha256:5b1d60ba40767fbe8e923161b0649bbcd199e35fcc89cf1811239e27ebfc6228 0.1s done
#11 exporting config sha256:b2e13968ffc48067289322033370eae3b114e8835c8d819f50c91b7a2c5277f7 0.0s done
#11 exporting attestation manifest sha256:e856661174ed632780666c0c8a640a51395fe075a1695672b886b5b4b6848ef1 0.1s done
#11 exporting manifest list sha256:44cca94738193ea9cd4e320176dd5a16ffffc1a76226281b817cb09bec306dbd
#11 exporting manifest list sha256:44cca94738193ea9cd4e320176dd5a16ffffc1a76226281b817cb09bec306dbd 0.1s done
#11 naming to docker.io/library/notes:1.0 done
#11 unpacking to docker.io/library/notes:1.0 0.1s done
#11 DONE 1.2s
[exit 0]
```

## `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          7         0         247.5MB   3.449MB (1%)
Containers      0         0         0B        0B
Local Volumes   1         0         0B        0B
Build Cache     9         0         3.972MB   69.63kB
[exit 0]
```

## `docker pull alpine`

```text
Using default tag: latest
latest: Pulling from library/alpine
Digest: sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
Status: Downloaded newer image for alpine:latest
docker.io/library/alpine:latest
[exit 0]
```

## `docker build -t notes:1.0 .`

```text

[+] Building 1.0s (11/11) FINISHED                                                                                                               docker:default
 => [internal] load build definition from Dockerfile                                                                                                       0.1s
 => => transferring dockerfile: 287B                                                                                                                       0.0s
 => [internal] load metadata for docker.io/library/alpine:latest                                                                                           0.1s
 => [internal] load .dockerignore                                                                                                                          0.0s
 => => transferring context: 64B                                                                                                                           0.0s
 => [build 1/5] FROM docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                               0.1s
 => => resolve docker.io/library/alpine:latest@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e                                     0.1s
 => [internal] load build context                                                                                                                          0.0s
 => => transferring context: 87B                                                                                                                           0.0s
 => CACHED [build 2/5] WORKDIR /app                                                                                                                        0.0s
 => CACHED [build 3/5] COPY package.json .                                                                                                                 0.0s
 => CACHED [build 4/5] RUN echo "installing dependencies" && sleep 1                                                                                       0.0s
 => CACHED [build 5/5] COPY src ./src                                                                                                                      0.0s
 => CACHED [stage-1 3/3] COPY --from=build /app .                                                                                                          0.0s
 => exporting to image                                                                                                                                     0.3s
 => => exporting layers                                                                                                                                    0.0s
 => => exporting manifest sha256:5b1d60ba40767fbe8e923161b0649bbcd199e35fcc89cf1811239e27ebfc6228                                                          0.0s
 => => exporting config sha256:b2e13968ffc48067289322033370eae3b114e8835c8d819f50c91b7a2c5277f7                                                            0.0s
 => => exporting attestation manifest sha256:db9a577f8070f36af58e7492b0cf80d231f8a5ebffe091f06771df615aba050f                                              0.1s
 => => exporting manifest list sha256:fae14e4e82d7d45e5122e13e0ee65358cfe6fc30f02e2bb6f3d9d4d71408c9f6                                                     0.0s
 => => naming to docker.io/library/notes:1.0                                                                                                               0.0s
 => => unpacking to docker.io/library/notes:1.0                                                                                                            0.0s
[exit 0]
```

## `docker system df -v`

```text
Images space usage:

REPOSITORY   TAG       IMAGE ID       CREATED          SIZE      SHARED SIZE   UNIQUE SIZE   CONTAINERS
notes        1.0       fae14e4e82d7   12 seconds ago   13MB      13MB          33.37kB       0
<none>       <none>    2675222caf29   4 minutes ago    247MB     244.1MB       3.307MB       0
<none>       <none>    2893ec5ab298   6 minutes ago    13MB      13MB          28.43kB       0
<none>       <none>    51a83d6a3c89   7 minutes ago    13MB      13MB          20.21kB       0
<none>       <none>    b273303981e0   7 minutes ago    13MB      13MB          28.8kB        0
<none>       <none>    7c67f2e4c264   7 minutes ago    244MB     244.1MB       27.36kB       0
<none>       <none>    0a407251ec98   2 weeks ago      13MB      13MB          3.161kB       0
alpine       latest    deacde40308b   2 weeks ago      13.1MB    13MB          96.44kB       0

Containers space usage:

CONTAINER ID   IMAGE     COMMAND   LOCAL VOLUMES   SIZE      CREATED   STATUS    NAMES

Local Volumes space usage:

VOLUME NAME                                                        LINKS     SIZE
bfe22b4ca014a80b69d608c4b3b0882d28ad3c4450e2d395a83f3bd08ab0e1ed   0         0B

Build cache usage: 3.972MB

CACHE ID       CACHE TYPE     SIZE      CREATED          LAST USED        USAGE     SHARED
tgqeg1ftjby1   regular        3.87MB    14 seconds ago   10 seconds ago   1         true
nfaa0zovevo8   regular        8.29kB    14 seconds ago   10 seconds ago   1         true
fjo1cb4v1b1k   regular        12.3kB    14 seconds ago   10 seconds ago   1         false
72fll44n9x7c   regular        8.19kB    12 seconds ago   10 seconds ago   1         false
9ydapgbw6bsb   regular        16.4kB    12 seconds ago   10 seconds ago   1         false
xk901l3hk5l2   source.local   16.4kB    14 seconds ago   1 second ago     2         false
jn9swltmztxg   source.local   8.19kB    18 seconds ago   1 second ago     2         false
gkq1tzb4zd8l   source.local   8.19kB    15 seconds ago   1 second ago     2         false
rdsz8jq0su5v   regular        20.7kB    12 seconds ago   1 second ago     2         true
[exit 0]
```

## `docker system prune -f`

```text
Deleted Images:
untagged: sha256:7c67f2e4c264ce2ddbdeba07014edfd26188476cb2b6a3676ae7136e9f296a94
deleted: sha256:7c67f2e4c264ce2ddbdeba07014edfd26188476cb2b6a3676ae7136e9f296a94
deleted: sha256:e3648f48b1a7a54c80d3fc7b8212066b655c944daf827ff6bc0c4a1ee4236daf
deleted: sha256:29da50204d0ff12a91244673fc4b5452620c150017bf687a41cefb05b2bafe48
untagged: sha256:b273303981e0780efbf144bf2237708537dcbf805fa5cb8b82c86898b3b4f52c
deleted: sha256:b273303981e0780efbf144bf2237708537dcbf805fa5cb8b82c86898b3b4f52c
deleted: sha256:ea0b3a42c68f3c6ef5158c8c8f66e656b0510e14de7d72b5d0725457a7832881
deleted: sha256:f50f1711d6c9342bf4a038c01017ffce39be875a8391bd7c02d6e2757e73291c
untagged: sha256:0a407251ec986cd4c7f9970a709150ca740930e60947f5d1da712b8896e33983
deleted: sha256:0a407251ec986cd4c7f9970a709150ca740930e60947f5d1da712b8896e33983
deleted: sha256:f8633c0b3a9dc9a6b010cc977cd9907b3b5c8ba73c92b6a5c85cd62d7db2c232
deleted: sha256:0fa865450b8710faf1f71ba32b86d22e66b5c23aeff556b104207b7abe037819
untagged: sha256:2675222caf2930a3f67f832cd0886f1dafd264271884b4bc44636dfc167f95af
deleted: sha256:2675222caf2930a3f67f832cd0886f1dafd264271884b4bc44636dfc167f95af
deleted: sha256:42f376c35d6dde54ef867e9f6ca47e3095e463b344d2912fdfe5b24bf0e0c738
deleted: sha256:3f54d4a07a49089eeed0383de9d7e0fcdb1a31c94038451cfea0ae7a7909b170
untagged: sha256:2893ec5ab298beaccc868a66e0e7ca71888336e93a909d8d8ddbb075913b5b29
deleted: sha256:2893ec5ab298beaccc868a66e0e7ca71888336e93a909d8d8ddbb075913b5b29
deleted: sha256:9f9e63312f33525de5536f47bee359d0c718c1a0f708be184c591ebf51a2c5a7
deleted: sha256:260ca3116330ca4f3b4a8c77f9f565a285dc028791a9ef1e70f053b9e4b72b0c
untagged: sha256:51a83d6a3c89002c6dd2f3757d3f35c119194db6deaba89ca60fb489d23328a9
deleted: sha256:51a83d6a3c89002c6dd2f3757d3f35c119194db6deaba89ca60fb489d23328a9
deleted: sha256:b5b0967fec5c325d1d4c6c8cf79980c3fcc1d16c0aa458fe746aca6e7912f600
deleted: sha256:839969d0f8abb9c0d8648c353a5610070d3eaa34614b2a68d6e6f388abf0c063

Deleted build cache objects:
jn9swltmztxgfm2f63q6cbkje
xk901l3hk5l2q3ih4bofl7gps
gkq1tzb4zd8lagkxg34nk0wzd
9ydapgbw6bsbgwcke3uv6kkrw
72fll44n9x7ceci837gq4yrg9
fjo1cb4v1b1kdr8gi95o5hjte

Total reclaimed space: 234.6MB
[exit 0]
```

## `docker system prune -a -f`

```text
Deleted Images:
untagged: alpine:latest
deleted: sha256:614757873d93bbdde45e69e11b283aecbc5ead507eb1a0b48123bb19b0603c7e
untagged: notes:1.0
deleted: sha256:fae14e4e82d7d45e5122e13e0ee65358cfe6fc30f02e2bb6f3d9d4d71408c9f6
deleted: sha256:5b1d60ba40767fbe8e923161b0649bbcd199e35fcc89cf1811239e27ebfc6228
deleted: sha256:db9a577f8070f36af58e7492b0cf80d231f8a5ebffe091f06771df615aba050f

Deleted build cache objects:
rdsz8jq0su5vqss6plghra537
nfaa0zovevo8wfdu4pgvxch50
tgqeg1ftjby19pw3aq3hh6xml

Total reclaimed space: 4.032MB
[exit 0]
```

## `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          0         0         0B        0B
Containers      0         0         0B        0B
Local Volumes   1         0         0B        0B
Build Cache     0         0         0B        0B
[exit 0]
```

# Removing built images

Recorded later, with many images of other recordings in the same Docker. The build file:

`last/One`:

```text
FROM alpine
RUN echo one > /one
CMD ["sleep","300"]
```

## `docker build -q -f One .`

```text
sha256:d11ea99755979038c14ad00d1c56e2bf667e60b423524d3d389e73949f00f790
[exit 0]
```

## `docker images --filter dangling=true`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE        ID             DISK USAGE   CONTENT SIZE   EXTRA
<untagged>   d11ea9975597         13MB         3.88MB
<untagged>   6315c5641f99         13MB         3.88MB
<untagged>   8f3813771aa1         13MB         3.88MB
<untagged>   7d3f79c0382a         13MB         3.88MB
<untagged>   bac881c0ea14         13MB         3.88MB
<untagged>   f1e4b5b7febe         13MB         3.88MB
<untagged>   c8d5b06d8535         13MB         3.88MB
<untagged>   a8f8926a10e6         13MB         3.88MB
<untagged>   08dc0d1a6037         13MB         3.88MB
<untagged>   0443589c1bde         13MB         3.88MB
<untagged>   149c1dc792b6         13MB         3.88MB
<untagged>   7e963b45e2d5        247MB         63.4MB
[exit 0]
```

## `docker rmi $(docker images -q --filter dangling=true | head -1)`

```text
Deleted: sha256:d11ea99755979038c14ad00d1c56e2bf667e60b423524d3d389e73949f00f790
[exit 0]
```

## `docker build -q -t one -f One .`

```text
sha256:ca7246b3284b95aa040a81d14eb5754d2ea71edb846e582e71fc575a61cf10cc
[exit 0]
```

## `docker images --tree one`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE                ID             DISK USAGE   CONTENT SIZE   EXTRA
one:latest           ca7246b3284b         13MB         3.88MB
└─ linux/amd64       ef57fadc1182         13MB         3.88MB
[exit 0]
```

## `docker run -d --name uses one`

```text
f151d50ed02fb6b3ff26330b839e2bde8123280222bce4e93574b639bb3ff1dd
[exit 0]
```

## `docker rmi one`

```text
Error response from daemon: conflict: unable to delete one:latest (must be forced) - container f151d50ed02f is using its referenced image ca7246b3284b
[exit 1]
```

## `docker rmi -f one`

```text
Untagged: one:latest
[exit 0]
```

## `docker images -a`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE                ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:latest        deacde40308b       13.1MB         3.97MB
dup:latest           9ac2e042fab1         13MB         3.88MB
dup:two              9ac2e042fab1         13MB         3.88MB
exapp:latest         e08af46cd138        263MB         65.8MB    U
express:latest       5f267c612119        256MB         64.9MB    U
fromimage:latest     7a9882547c87         13MB         3.88MB
gobuild:latest       926f994631ae        428MB         84.7MB
golang:1.27-alpine   8a75a689dd0c        382MB         75.7MB
hello:latest         f4fed4ddf997        247MB         63.3MB    U
hist:latest          0c86ba30403e        102MB         28.8MB
near:latest          b17c9ab15020         13MB         3.88MB
node:24-alpine       deb5d6677935        244MB         63.2MB
node:24-slim         57701ab7c5e9        333MB         83.9MB
npm0:latest          6a0be3fa1759        247MB         63.3MB
onstage:latest       9f43a4ae4d2e         13MB         3.88MB
pipnone:latest       0068ac25d76e        195MB         47.7MB
piponly:latest       46ed74f6d072        205MB         50.3MB
pipreq:latest        3db02e61f8b5        203MB         49.4MB
pull1:latest         5497e9c981e2        182MB         45.4MB
python:3.14-slim     6d1ef73b35eb        182MB           46MB
s1:latest            58b4fb8fd5f1        252MB         65.3MB
s2:latest            7b629b021102        390MB         77.9MB
s3:latest            bb8012dc016f        389MB          103MB
s4:latest            d0e16802fba9        241MB         66.2MB
s5:latest            6fbd6c3aac12       20.9MB         6.36MB
servejs:latest       4a90f3ef5b5c        244MB         62.8MB    U
servepy:latest       5d01d167ad27        180MB         43.8MB
site:latest          e382826bc9f4        102MB         28.8MB    U
<untagged>           7e963b45e2d5        247MB         63.4MB
<untagged>           7d3f79c0382a         13MB         3.88MB
<untagged>           a8f8926a10e6         13MB         3.88MB
<untagged>           c8d5b06d8535         13MB         3.88MB
<untagged>           149c1dc792b6         13MB         3.88MB
<untagged>           ca7246b3284b         13MB         3.88MB    U
<untagged>           0443589c1bde         13MB         3.88MB
<untagged>           08dc0d1a6037         13MB         3.88MB
<untagged>           bac881c0ea14         13MB         3.88MB
<untagged>           f1e4b5b7febe         13MB         3.88MB
<untagged>           8f3813771aa1         13MB         3.88MB
<untagged>           6315c5641f99         13MB         3.88MB
[exit 0]
```

## `docker ps --filter name=uses`

```text
CONTAINER ID   IMAGE          COMMAND       CREATED         STATUS         PORTS     NAMES
f151d50ed02f   ca7246b3284b   "sleep 300"   4 seconds ago   Up 4 seconds             uses
[exit 0]
```

## `docker rmi $(docker inspect uses --format '{{.Image}}')`

```text
Error response from daemon: conflict: unable to delete ca7246b3284b (cannot be forced) - image is being used by running container f151d50ed02f
[exit 1]
```

## `docker rm -f uses`

```text
uses
[exit 0]
```

## `docker images -a`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE                ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:latest        deacde40308b       13.1MB         3.97MB
dup:latest           9ac2e042fab1         13MB         3.88MB
dup:two              9ac2e042fab1         13MB         3.88MB
exapp:latest         e08af46cd138        263MB         65.8MB    U
express:latest       5f267c612119        256MB         64.9MB    U
fromimage:latest     7a9882547c87         13MB         3.88MB
gobuild:latest       926f994631ae        428MB         84.7MB
golang:1.27-alpine   8a75a689dd0c        382MB         75.7MB
hello:latest         f4fed4ddf997        247MB         63.3MB    U
hist:latest          0c86ba30403e        102MB         28.8MB
near:latest          b17c9ab15020         13MB         3.88MB
node:24-alpine       deb5d6677935        244MB         63.2MB
node:24-slim         57701ab7c5e9        333MB         83.9MB
npm0:latest          6a0be3fa1759        247MB         63.3MB
onstage:latest       9f43a4ae4d2e         13MB         3.88MB
pipnone:latest       0068ac25d76e        195MB         47.7MB
piponly:latest       46ed74f6d072        205MB         50.3MB
pipreq:latest        3db02e61f8b5        203MB         49.4MB
pull1:latest         5497e9c981e2        182MB         45.4MB
python:3.14-slim     6d1ef73b35eb        182MB           46MB
s1:latest            58b4fb8fd5f1        252MB         65.3MB
s2:latest            7b629b021102        390MB         77.9MB
s3:latest            bb8012dc016f        389MB          103MB
s4:latest            d0e16802fba9        241MB         66.2MB
s5:latest            6fbd6c3aac12       20.9MB         6.36MB
servejs:latest       4a90f3ef5b5c        244MB         62.8MB    U
servepy:latest       5d01d167ad27        180MB         43.8MB
site:latest          e382826bc9f4        102MB         28.8MB    U
<untagged>           7e963b45e2d5        247MB         63.4MB
<untagged>           bac881c0ea14         13MB         3.88MB
<untagged>           a8f8926a10e6         13MB         3.88MB
<untagged>           f1e4b5b7febe         13MB         3.88MB
<untagged>           149c1dc792b6         13MB         3.88MB
<untagged>           ca7246b3284b         13MB         3.88MB
<untagged>           0443589c1bde         13MB         3.88MB
<untagged>           08dc0d1a6037         13MB         3.88MB
<untagged>           c8d5b06d8535         13MB         3.88MB
<untagged>           7d3f79c0382a         13MB         3.88MB
<untagged>           8f3813771aa1         13MB         3.88MB
<untagged>           6315c5641f99         13MB         3.88MB
[exit 0]
```

## `docker build -q -t one -f One .`

```text
sha256:5fa658ee78b211e92547c4e067662c065a15cf28c26c7ff8adf0bd362baef1ab
[exit 0]
```

## `docker tag one two:x`

```text
(no output)
[exit 0]
```

## `docker tag one one:y`

```text
(no output)
[exit 0]
```

## `docker rmi $(docker images -q one:y)`

```text
Error response from daemon: conflict: unable to delete 5fa658ee78b2 (must be forced) - image is referenced in multiple repositories
[exit 1]
```

## `docker rmi -f $(docker images -q one:y)`

```text
Untagged: one:latest
Untagged: one:y
Untagged: two:x
Deleted: sha256:5fa658ee78b211e92547c4e067662c065a15cf28c26c7ff8adf0bd362baef1ab
[exit 0]
```

## `docker build -q -t one -f One .`

```text
sha256:9747df6b6d8738fe50ff32b4a84841c3c4c165250c8aea6a74abac27ce280ea7
[exit 0]
```

## `docker tag one one:y`

```text
(no output)
[exit 0]
```

## `docker rmi $(docker images -q one:y)`

```text
Error response from daemon: conflict: unable to delete 9747df6b6d87 (must be forced) - image is referenced in multiple repositories
[exit 1]
```

## `docker build -q -t one:a -t one:b -f One .`

```text
sha256:530fda73a5b65db46dfe03a3c17123c0a2ca0a30bc57958ce2aced21bd2c2a82
[exit 0]
```

## `docker image prune -a -f`

```text
Deleted Images:
untagged: alpine:latest
untagged: dup:two
untagged: s3:latest
deleted: sha256:bb8012dc016fbb2f8ddab34599c710a2a8431e069d0d2a22671d382118c5f8d8
deleted: sha256:f361f45e6bcf21372f14f3b97c774ea1113bb4173abc88ba48e136daabcc581a
deleted: sha256:5089b064861a14f622028c66946b5adb0ed0ebd32119b0923e066a718164058b
untagged: sha256:0443589c1bde0b3986a3cc44b2ec1f67ba8a4b7404c633e9f490ada52158d5ec
deleted: sha256:0443589c1bde0b3986a3cc44b2ec1f67ba8a4b7404c633e9f490ada52158d5ec
deleted: sha256:10a5bb2fc3405b26a9394d29296f9b75e470dad373838491715c3d1da3a719ab
untagged: piponly:latest
deleted: sha256:46ed74f6d0729f44a9f52686cb1ce93d45593ce2ef71745657c3bead2642d960
deleted: sha256:cd4cab421ff941129624fdbb31d0aa32e791a32e422197f908d28af6300f6d46
deleted: sha256:dd617221cd8897d63a884af34c45aee4f59d846fb4930a66a7f6a9ea66775547
untagged: python:3.14-slim
deleted: sha256:6d1ef73b35eb9aa9e2e268517bc82e2e8ec7a74dbac397b46c70b020331084d0
deleted: sha256:8548aabd3961a19911cca28aabb3791b9301a018a99af27e5105b49db1b15b12
deleted: sha256:c3cdc3bdf93e349410502e9e1b4f112ab50c7afb34556722b10d3163080533e8
untagged: s2:latest
deleted: sha256:7b629b02110274dcf93b6b399cb32c849336b5a382dbb0cd9745286a85bc27f3
deleted: sha256:3b6cc64e00765001df9e7a6d310e62c67b890ca776f44c49146de0711ab3c869
deleted: sha256:833673412015a005b01bf71ca336452b8b33a9c1cc41926e445045f36c7cf329
untagged: sha256:f1e4b5b7febe7e15cddf81b77011e0f040300b38fdb8f2b0a23a455f139a5f47
deleted: sha256:f1e4b5b7febe7e15cddf81b77011e0f040300b38fdb8f2b0a23a455f139a5f47
deleted: sha256:e01615752324ac01d7fd8c532ff1703006374f40e827603cf3933564bdcaafb3
untagged: node:24-slim
deleted: sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202
deleted: sha256:1e2a191da7ef812346099744c3eabe9206ad21fdde53e9c2f5d2eaa76aeb60e0
deleted: sha256:4d4ffd7c78414c3018624f8b47ec8b89465cf2a49a53a1c76f9a46d717d8c514
untagged: s5:latest
deleted: sha256:6fbd6c3aac12cfb7ff769e71223ef9ba9b1ace93f2a957139cc311867875724b
deleted: sha256:d6299c46d69adb4891cfbaf44041eaaa319a9c941a7d34feda252cea9083e676
deleted: sha256:da1b83d105b04878af359a1bbdea858ee8b6973cfd0ab84553f99549bcb8af14
untagged: servepy:latest
deleted: sha256:5d01d167ad27f90c19ac0f9963fb0cded78e418e928418dd4a185f4df7d04f62
deleted: sha256:1463326379774ef002abd0394b84873e473334133d18f44e9187b448c6969efd
deleted: sha256:ecbe32868f551a5383e5a47b82a3f9d195b828febc7f68bddd2ed9a6c3863c8b
untagged: sha256:7d3f79c0382a2ee93d00385caadc1551eeab0078022a5e5a10d10d47ce699727
deleted: sha256:7d3f79c0382a2ee93d00385caadc1551eeab0078022a5e5a10d10d47ce699727
deleted: sha256:890a7ad96274de96082c4d4670537e1f5d686c0c0fa28c1ffb065375267836e6
untagged: sha256:c8d5b06d8535478156be14409f2bf29bc11ec38ecf50d27c82578ea8457c12ec
deleted: sha256:c8d5b06d8535478156be14409f2bf29bc11ec38ecf50d27c82578ea8457c12ec
deleted: sha256:3a5a20cf842e5243121360a3ec72bb2222e61e4c2de01479d73ca7a80c0270e4
untagged: golang:1.27-alpine
deleted: sha256:8a75a689dd0c842764e6df05ff6d8a06fd2c2824f3668352f747bef28e6b39fa
deleted: sha256:bb0124fdd77229d64a02467c0767f5b4f5909e3a16698c50044e5c9c972eddc5
deleted: sha256:43aaca290313ebd8eaef675f4521b2df7abe28d6db5dd3f8769075b10a1cfce0
untagged: hist:latest
deleted: sha256:0c86ba30403ecbd9ebb1921d96460cfcb986c54f8794cca0e0e48c4136319191
deleted: sha256:d4aac7939655d812e631b9ff7a3c447cfda8f6dbcdbf28c1d3a1631ef2ed03c7
deleted: sha256:2c8282ce921822593a5de27b0428eecd1a416bf9c3fa87a85cc0480793800eec
untagged: npm0:latest
deleted: sha256:6a0be3fa1759a353ec1b3ec86fa558f4de1f626354d252a291a33dca90842564
deleted: sha256:6302995fe0f57c2eb80a2a9dffeb4aa472b528bcca7e91f716e158d678edce45
deleted: sha256:7d8b893a0529a6318868a827b4234417303ef579aa13a8672341fca8771788d3
untagged: one:b
untagged: sha256:149c1dc792b66abf82a104b298699a1a797fac0418a11eeddd4df60b8f5a58d7
deleted: sha256:149c1dc792b66abf82a104b298699a1a797fac0418a11eeddd4df60b8f5a58d7
deleted: sha256:4f15da78d44778747b715dc8a7d7c2f0a3021d82842033896448f9123d9c45f7
deleted: sha256:cdf323ea969215ea91aeaa216fd3f71dea7ac78fa379b81632963461f3563904
untagged: sha256:8f3813771aa10cc86c07aa0fbf1620746b219b597704f459c5e22019009f0a5e
deleted: sha256:8f3813771aa10cc86c07aa0fbf1620746b219b597704f459c5e22019009f0a5e
deleted: sha256:163c3aa688b15b6a487bb4300a65d1a48af9996c97e6bd92c223e47273e21b44
deleted: sha256:4b7a502e9c9dadee1dcfde771ef02af9ac83f7d12684c5ae6fc4c2873a3d77a2
untagged: sha256:a8f8926a10e6066e16912358428067dd4e8ba0e48eb6d2e9fdc3dd124b71377a
deleted: sha256:a8f8926a10e6066e16912358428067dd4e8ba0e48eb6d2e9fdc3dd124b71377a
deleted: sha256:3705a52c15e47b33f8fba2a28f7b133f5dfa934545593b66a654b63936e956ff
deleted: sha256:321be5a3de77b022aa9ab6a463d3b6257f623bdaa7c2216f85df91c25ac80568
untagged: sha256:bac881c0ea14ecfd0a476033b44ed47071763180ae666d3d0f0e5c70a5cddc70
deleted: sha256:bac881c0ea14ecfd0a476033b44ed47071763180ae666d3d0f0e5c70a5cddc70
deleted: sha256:04b4022c11481b0f7d67795adfda6712afa5c99fb7f748ef9e24df6a3127b442
untagged: fromimage:latest
deleted: sha256:7a9882547c87b46a68d63bfbbc3891d75e9ffb39964ed38b4c6be9356db9a457
deleted: sha256:d5a1840ea81a3c037df7d6a47a5a4bdf47003daa18ebc8c766d0dc23646fb31c
deleted: sha256:c2aaf63bddd7e86f29c5289683c06731ea0169c414234d7c4808cdafb18306c6
untagged: gobuild:latest
deleted: sha256:926f994631aee8a7fe0f7a6b1103319bb2710b0e4d35988ba052b5ac4effd4fc
deleted: sha256:289cf3bac5997fc853064fcbd4cdb6fa1afd5f1b560932f96eb240890fdc6378
deleted: sha256:f1e90d4b0c65d573484a174f6086025ddd835178266c695728df81d6efcadf29
untagged: one:a
deleted: sha256:530fda73a5b65db46dfe03a3c17123c0a2ca0a30bc57958ce2aced21bd2c2a82
deleted: sha256:2b1080f9f8c49d2e690c2a7645c719716827c5060293236f57e2649beec33a94
untagged: dup:latest
deleted: sha256:9ac2e042fab1de12e27b842ff4bf6fdba7ffc40fe5f05e594172e0727589fa26
deleted: sha256:afa4ad49020835cf7192caea5b0e77c91818e18fa8bbb50a125726dfd08c40d1
untagged: near:latest
deleted: sha256:b17c9ab15020e6c471924b27537bbb53ca96d425ba4712140ec16a1644a30564
deleted: sha256:2276fd9560e85aba6a75a17a80f86bbeb55dc0607bb390e569bb9a9e981b65ec
deleted: sha256:6c6d070159c4303317118f66c168652ce9bf41bc00b32f6a5e42bf3c951b4d2f
untagged: one:latest
untagged: onstage:latest
deleted: sha256:9f43a4ae4d2efbc58100302e311d20650821f22667e3f1e0b78a926c5a566f0d
deleted: sha256:091ab9ec8faef73d4a2fc5684d2ab22393d6f3709bc64b948deb908384ce49c2
deleted: sha256:6acae8d13698bf60dc3f01189bc77e812de6d0d0db4752a2a6e8b61965ef04a2
untagged: pipreq:latest
deleted: sha256:3db02e61f8b58c3826cdefa379442a488d20c25387b1ad207519f255d5b5bdbc
deleted: sha256:c1ec53d9a888ebfae32289077ddbd88531bb65d634b27a4bf793ae25238e521a
deleted: sha256:e102ecf59a0e7e5dbd9ba6852a16a52e649a259d581e2c425a10610bfa255eff
untagged: pull1:latest
deleted: sha256:5497e9c981e2797178e70043fc0f8558dabdbdf08a9031cfcf2fa4165c95f08f
deleted: sha256:d335627d11d3292988a078f54380765fbd75d0468b5f6cb095ba7e96bec3a8fb
deleted: sha256:495c97fe87a5c3ff3f2c9027d3017d29dbba1ecd6c3b188c4188e0ba582c120f
untagged: sha256:6315c5641f995896912120fc1487b26dcb4c3a20972f0c4bd47c918535a0f52a
deleted: sha256:6315c5641f995896912120fc1487b26dcb4c3a20972f0c4bd47c918535a0f52a
deleted: sha256:56ab00b3d6dcce316266877a5441ae1bc45a7284ffaae8e1a0039dd2cbf4e000
deleted: sha256:414d0f412b16f70f273d8a831103d31db8c16f63dcda75add702c4887a2ac2d0
untagged: sha256:7e963b45e2d5ecb93e086ea372dab85045e084b6e31c245103880cf8fcf36694
deleted: sha256:7e963b45e2d5ecb93e086ea372dab85045e084b6e31c245103880cf8fcf36694
deleted: sha256:9c8f20db99b4a3b8c7ddf3e5eed16541068205f27898201f1339b7d863a1514c
deleted: sha256:bbd75cc14add3b0d858daa6c127689b0132d801d4af226a169aba655f70faa7b
untagged: pipnone:latest
deleted: sha256:0068ac25d76e3f517828549503d0ee76cdf1b2041969b4b8014f66af4d35b2a5
deleted: sha256:18d3067e4622caa4184c86a844ce46e748eb959b78445423673add188a843d54
deleted: sha256:1c5a669d2cd4501e3731e510c728053c8ba62ca41bb1e80bda1a7f9185891fd5
untagged: sha256:ca7246b3284b95aa040a81d14eb5754d2ea71edb846e582e71fc575a61cf10cc
deleted: sha256:ca7246b3284b95aa040a81d14eb5754d2ea71edb846e582e71fc575a61cf10cc
deleted: sha256:475e2b6fd9eaae5c4f2f5338c7d822624ce8b0461829ebe9b2a1a6cf62f85bf4
untagged: node:24-alpine
deleted: sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
deleted: sha256:315dfd2667ee8871f17e3ff68ceb3712a85c42f50356853103d1d341e7b5fb70
deleted: sha256:23ce4c0fe947d11d72fddcccd28428000c854a8acadef95d3e4c3c68d8225ca1
untagged: one:y
deleted: sha256:9747df6b6d8738fe50ff32b4a84841c3c4c165250c8aea6a74abac27ce280ea7
deleted: sha256:ef57fadc1182c225f0e48b9f3c8e001421eebb85235a659b55e5d759a3526617
deleted: sha256:d8c5443f52e9b9b8fcf08400c406595072affa05d27a6821ba35c19659ed9a43
untagged: s1:latest
deleted: sha256:58b4fb8fd5f16992e16c1ea3dca8dc1b61c579b034b607a8994dea94876d1cc4
deleted: sha256:a7da94ac033a78ddcc820ea822c7934b69aecda2544205a25744789c94aa84fe
deleted: sha256:12bd7cf907776561ad1c2007d8c68a06414d13ddbde56febcf832b413064e9ae
untagged: s4:latest
deleted: sha256:d0e16802fba9217311d6ab031f6669d74a5a3bf1b485de3f6d20b1b33a606131
deleted: sha256:e889873ba3147df3410be5e89541b81b44b5291660affeceb487635df4485efc
deleted: sha256:deb9b3e381a01ff937fc62f54971458b71670c72349bfecc3196500558155a67
untagged: sha256:08dc0d1a60373f76ce245569fee6ae9b8d399984e4fae0a85aa8ec9df61b220b
deleted: sha256:08dc0d1a60373f76ce245569fee6ae9b8d399984e4fae0a85aa8ec9df61b220b
deleted: sha256:4c2479726b4a3e45678eb28f3972e7d36e358abf8299125be074b9d839fc4eef
deleted: sha256:e37e299a98ec19c69141b2344d38b8b3ccc75da4c740d6cadbd0ad143fb159b7

Total reclaimed space: 1.144GB
[exit 0]
```

## `docker run --rm one:a echo hi`

```text
Unable to find image 'one:a' locally
docker: Error response from daemon: pull access denied for one, repository does not exist or may require 'docker login'

Run 'docker run --help' for more information
[exit 125]
```

## `docker history one:a`

```text
Error response from daemon: No such image: one:a
[exit 1]
```

# Images that lose their name

Recorded after everything was removed. `docker system df -v` lists an image with two names once.

## `docker build -q -t one -t one:y -f One .`

```text
sha256:edadcd693acbfe1404e4617dba3f4505ccb6811f3a49e2d26fad5120f7ea184e
[exit 0]
```

## `docker images --tree`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE                   ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:latest           deacde40308b       13.1MB         3.97MB
├─ linux/amd64          4982316723c1         13MB         3.88MB
├─ linux/arm/v6         8b9a409b7df5           0B             0B
├─ linux/arm/v7         b436c30db943           0B             0B
├─ linux/arm64/v8       b5ac4df5e996           0B             0B
├─ linux/386            1a661359594e           0B             0B
├─ linux/ppc64le        e94d26d050d2           0B             0B
├─ linux/riscv64        72343fead60c           0B             0B
└─ linux/s390x          b862f8f4429f           0B             0B

one:latest
one:y                   edadcd693acb         13MB         3.88MB
└─ linux/amd64          35ed098a38a4         13MB         3.88MB
[exit 0]
```

## `docker system df -v`

```text
Images space usage:

REPOSITORY   TAG       IMAGE ID       CREATED         SIZE      SHARED SIZE   UNIQUE SIZE   CONTAINERS
one          latest    edadcd693acb   5 seconds ago   13MB      13MB          12.04kB       0
alpine       latest    deacde40308b   2 weeks ago     13.1MB    13MB          96.44kB       0

Containers space usage:

CONTAINER ID   IMAGE     COMMAND   LOCAL VOLUMES   SIZE      CREATED   STATUS    NAMES

Local Volumes space usage:

VOLUME NAME                                                        LINKS     SIZE
bfe22b4ca014a80b69d608c4b3b0882d28ad3c4450e2d395a83f3bd08ab0e1ed   0         0B

Build cache usage: 3.898MB

CACHE ID       CACHE TYPE     SIZE      CREATED         LAST USED       USAGE     SHARED
33qvktj3so9h   source.local   8.19kB    7 seconds ago   3 seconds ago   1         false
as67i6f47npn   source.local   4.1kB     6 seconds ago   3 seconds ago   1         false
3xg1kcle3xl6   regular        3.87MB    6 seconds ago   3 seconds ago   1         true
oc6207cj6ky1   regular        12.4kB    5 seconds ago   3 seconds ago   1         true
[exit 0]
```

## `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          2         0         13.11MB   108.5kB (0%)
Containers      0         0         0B        0B
Local Volumes   1         0         0B        0B
Build Cache     4         0         3.898MB   12.29kB
[exit 0]
```

## `docker run --name old one true`

```text
(no output)
[exit 0]
```

## `docker rmi -f one one:y`

```text
Untagged: one:latest
Untagged: one:y
[exit 0]
```

## `docker image inspect $(docker images -q --filter dangling=true)`

```text
[
    {
        "Id": "sha256:edadcd693acbfe1404e4617dba3f4505ccb6811f3a49e2d26fad5120f7ea184e",
        "RepoTags": [],
        "RepoDigests": [],
        "Comment": "buildkit.dockerfile.v0",
        "Created": "2027-01-02T03:49:27.213770591Z",
        "Config": {
            "Env": [
                "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
            ],
            "Cmd": [
                "sleep",
                "300"
            ],
            "WorkingDir": "/",
            "ArgsEscaped": true
        },
        "Architecture": "amd64",
        "Os": "linux",
        "Size": 13005560,
        "RootFS": {
            "Type": "layers",
            "Layers": [
                "sha256:192ef72f2d77ba1ab2ecf129e48326122398b53a3b67f8b5301e97c807a02eb3",
                "sha256:1c6e28602fbadd6bc748382d2d12c1f66c655a2326d3f211d1c24f3366c96166"
            ]
        },
        "Metadata": {
            "LastTagTime": "2027-01-02T03:49:36.471510687Z"
        },
        "Descriptor": {
            "mediaType": "application/vnd.oci.image.index.v1+json",
            "digest": "sha256:edadcd693acbfe1404e4617dba3f4505ccb6811f3a49e2d26fad5120f7ea184e",
            "size": 855
        },
        "Identity": {
            "Build": [
                {
                    "Ref": "zyuf3yve0donzxtyzlgab60ts",
                    "CreatedAt": "2027-01-02T03:49:28.23806188Z"
                }
            ]
        }
    }
]
[exit 0]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE          COMMAND   CREATED         STATUS                     PORTS     NAMES
69c8250bf8d6   edadcd693acb   "true"    3 seconds ago   Exited (0) 2 seconds ago             old
[exit 0]
```

## `docker system df -v`

```text
Images space usage:

REPOSITORY   TAG       IMAGE ID       CREATED          SIZE      SHARED SIZE   UNIQUE SIZE   CONTAINERS
<none>       <none>    edadcd693acb   11 seconds ago   13MB      13MB          12.04kB       1
alpine       latest    deacde40308b   2 weeks ago      13.1MB    13MB          96.44kB       0

Containers space usage:

CONTAINER ID   IMAGE          COMMAND   LOCAL VOLUMES   SIZE      CREATED         STATUS                     NAMES
69c8250bf8d6   edadcd693acb   "true"    0               4.1kB     4 seconds ago   Exited (0) 2 seconds ago   old

Local Volumes space usage:

VOLUME NAME                                                        LINKS     SIZE
bfe22b4ca014a80b69d608c4b3b0882d28ad3c4450e2d395a83f3bd08ab0e1ed   0         0B

Build cache usage: 3.898MB

CACHE ID       CACHE TYPE     SIZE      CREATED          LAST USED       USAGE     SHARED
33qvktj3so9h   source.local   8.19kB    13 seconds ago   9 seconds ago   1         false
as67i6f47npn   source.local   4.1kB     13 seconds ago   9 seconds ago   1         false
3xg1kcle3xl6   regular        3.87MB    12 seconds ago   9 seconds ago   1         true
oc6207cj6ky1   regular        12.4kB    11 seconds ago   9 seconds ago   1         true
[exit 0]
```

## `docker rmi $(docker images -q --filter dangling=true)`

```text
Error response from daemon: conflict: unable to delete edadcd693acb (must be forced) - image is being used by stopped container 69c8250bf8d6
[exit 1]
```

## `docker rmi -f $(docker images -q --filter dangling=true)`

```text
Deleted: sha256:edadcd693acbfe1404e4617dba3f4505ccb6811f3a49e2d26fad5120f7ea184e
[exit 0]
```

## `docker images`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE           ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:latest   deacde40308b       13.1MB         3.97MB
[exit 0]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE          COMMAND   CREATED         STATUS                     PORTS     NAMES
69c8250bf8d6   edadcd693acb   "true"    7 seconds ago   Exited (0) 6 seconds ago             old
[exit 0]
```

## `docker start -a old`

```text
(no output)
[exit 0]
```

## `docker rm old`

```text
old
[exit 0]
```

## `docker build -q -t one -f One .`

```text
sha256:18fb1a2a202339338082c20e66df5a11244b36fce51364c0f53b7dbc4d3e4cf0
[exit 0]
```

## `docker run -d --name up one`

```text
9e8afb5a74f15c91a413f19cfd2c3bfdaeb55f6233e00aa53d9ebc85f05e8843
[exit 0]
```

## `docker rmi $(docker images -q one)`

```text
Error response from daemon: conflict: unable to delete 18fb1a2a2023 (cannot be forced) - image is being used by running container 9e8afb5a74f1
[exit 1]
```

## `docker rmi -f $(docker images -q one)`

```text
Error response from daemon: conflict: unable to delete 18fb1a2a2023 (cannot be forced) - image is being used by running container 9e8afb5a74f1
[exit 1]
```

## `docker images`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE           ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:latest   deacde40308b       13.1MB         3.97MB
one:latest      18fb1a2a2023         13MB         3.88MB    U
[exit 0]
```

## `docker rm -f up`

```text
up
[exit 0]
```

## `docker images`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE           ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:latest   deacde40308b       13.1MB         3.97MB
one:latest      18fb1a2a2023         13MB         3.88MB
[exit 0]
```

# More health checks

A check that Docker starts by itself, and what it writes down. The container `hr` has a start period, in which a failed check does not count.

`hc/Default`:

```text
FROM alpine
HEALTHCHECK CMD true
CMD ["sleep","300"]
```

`hc/Slow`:

```text
FROM alpine
HEALTHCHECK --interval=2s --timeout=1s --retries=1 CMD sleep 5
CMD ["sleep","300"]
```

`hc/Nope`:

```text
FROM alpine
HEALTHCHECK --interval=2s --retries=1 CMD ["nope"]
CMD ["sleep","300"]
```

`hc/Ready`:

```text
FROM alpine
HEALTHCHECK --interval=2s --start-period=30s --retries=1 CMD test -f /ready
CMD ["sleep","300"]
```

`hc/Web`:

```text
FROM node:24-alpine
WORKDIR /app
COPY server.js .
EXPOSE 3000
HEALTHCHECK --interval=2s CMD wget -qO- http://localhost:3000/ || exit 1
CMD ["node","server.js"]
```

`hc/Noweb`:

```text
FROM alpine
HEALTHCHECK --interval=2s --retries=1 CMD wget -qO- http://localhost:3000/ || exit 1
CMD ["sleep","300"]
```

`hc/server.js`:

```text
const http = require('http');
http.createServer((req, res) => { res.end('Hello from Node.js\n'); }).listen(3000, () => console.log('Listening on port 3000'));
```

## `docker build -q -t hdef -f Default .`

```text
sha256:1a55e3784d8153ab3d2d48efbb5e91ee7a600a4f9efb042f2e5fca6bc3a69111
[exit 0]
```

## `docker history hdef --no-trunc --format '{{.CreatedBy}}' | head -2`

```text
CMD ["sleep" "300"]
HEALTHCHECK {Test:[CMD-SHELL true] Interval:0s Timeout:0s StartPeriod:0s StartInterval:0s Retries:0}
[exit 0]
```

## `docker image inspect hdef --format '{{json .Config.Healthcheck}}'`

```text
{"Test":["CMD-SHELL","true"]}
[exit 0]
```

## `docker run -d --name hd hdef; docker inspect hd --format '{{json .State.Health}} {{.State.Health.Status}}'`

```text
44aa3daafad66495bb7d7c8f7cd2e0bff80a726c039ac7df851eb985069c4ae2
{"Status":"starting","FailingStreak":0,"Log":[]} starting
[exit 0]
```

## `docker inspect hd --format '{{json .State}}'`

```text
{"Status":"running","Running":true,"Paused":false,"Restarting":false,"OOMKilled":false,"Dead":false,"Pid":44701,"ExitCode":0,"Error":"","StartedAt":"2027-01-02T04:04:53.565196108Z","FinishedAt":"0001-01-01T00:00:00Z","Health":{"Status":"starting","FailingStreak":0,"Log":[]}}
[exit 0]
```

## `docker inspect hd --format '{{json .Config}}'`

```text
{"Hostname":"44aa3daafad6","Domainname":"","User":"","AttachStdin":false,"AttachStdout":false,"AttachStderr":false,"Tty":false,"OpenStdin":false,"StdinOnce":false,"Env":["PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"],"Cmd":["sleep","300"],"Healthcheck":{"Test":["CMD-SHELL","true"]},"Image":"hdef","Volumes":null,"WorkingDir":"/","Entrypoint":null,"Labels":{}}
[exit 0]
```

## `docker build -q -t hslow -f Slow .`

```text
sha256:a658ece51c126f4b22ee93654bd36dcfb05bb35d18902016341255ddba8cefcf
[exit 0]
```

## `docker run -d --name hs hslow; sleep 5; docker ps --filter name=hs; docker inspect hs --format '{{json .State.Health}}'`

```text
f04c9b36c7a48c06b55585af38316c7fba0c7942d6560fcac2b41817a32cc2b1
CONTAINER ID   IMAGE     COMMAND       CREATED         STATUS                     PORTS     NAMES
f04c9b36c7a4   hslow     "sleep 300"   6 seconds ago   Up 5 seconds (unhealthy)             hs
{"Status":"unhealthy","FailingStreak":1,"Log":[{"Start":"2027-01-02T04:05:03.377193919Z","End":"2027-01-02T04:05:04.701789179Z","ExitCode":-1,"Output":"Health check exceeded timeout (1s)"}]}
[exit 0]
```

## `docker build -q -t hnope -f Nope .`

```text
sha256:654de0b1878ea3e169a8d54e16bcf40d86c7c43ff9971e95151a7decf95a21ac
[exit 0]
```

## `docker run -d --name hx hnope; sleep 4; docker ps --filter name=hx; docker inspect hx --format '{{json .State.Health}}'`

```text
d84bdc5e9adafb562444e6c24ca087af1c2a9f4ed4bbd409a3e1da497a2dc410
CONTAINER ID   IMAGE     COMMAND       CREATED         STATUS                     PORTS     NAMES
d84bdc5e9ada   hnope     "sleep 300"   7 seconds ago   Up 6 seconds (unhealthy)             hx
{"Status":"unhealthy","FailingStreak":1,"Log":[{"Start":"2027-01-02T04:05:13.82058545Z","End":"2027-01-02T04:05:14.193347198Z","ExitCode":-1,"Output":"OCI runtime exec failed: exec failed: unable to start container process: exec: \"nope\": executable file not found in $PATH"}]}
[exit 0]
```

## `docker build -q -t hready -f Ready .`

```text
sha256:5ea02988af8ecb22bbc0f3a5830ad6f6735a6bff54e93aab2de47b779e52ed00
[exit 0]
```

## `docker run -d --name hr hready; sleep 5; docker ps --filter name=hr; docker inspect hr --format '{{json .State.Health}}'`

```text
4eb86270e406ef1aac7e4746ec48318575540febfe77a3f5418cfdd90a38e0b6
CONTAINER ID   IMAGE     COMMAND       CREATED         STATUS                            PORTS     NAMES
4eb86270e406   hready    "sleep 300"   7 seconds ago   Up 5 seconds (health: starting)             hr
{"Status":"starting","FailingStreak":0,"Log":[]}
[exit 0]
```

## `docker exec hr touch /ready; sleep 3; docker ps --filter name=hr; docker inspect hr --format '{{.State.Health.Status}} {{.State.Health.FailingStreak}}'`

```text
CONTAINER ID   IMAGE     COMMAND       CREATED          STATUS                             PORTS     NAMES
4eb86270e406   hready    "sleep 300"   12 seconds ago   Up 10 seconds (health: starting)             hr
starting 0
[exit 0]
```

## `docker exec hr rm /ready; sleep 3; docker ps --filter name=hr; docker inspect hr --format '{{json .State.Health}}'`

```text
CONTAINER ID   IMAGE     COMMAND       CREATED          STATUS                      PORTS     NAMES
4eb86270e406   hready    "sleep 300"   16 seconds ago   Up 15 seconds (unhealthy)             hr
{"Status":"unhealthy","FailingStreak":1,"Log":[{"Start":"2027-01-02T04:05:28.263556912Z","End":"2027-01-02T04:05:28.560681216Z","ExitCode":1,"Output":""},{"Start":"2027-01-02T04:05:33.569665431Z","End":"2027-01-02T04:05:34.240879351Z","ExitCode":0,"Output":""},{"Start":"2027-01-02T04:05:36.243411781Z","End":"2027-01-02T04:05:36.441454211Z","ExitCode":1,"Output":""}]}
[exit 0]
```

## `docker restart -t 1 hr; docker ps --filter name=hr; docker inspect hr --format '{{json .State.Health}}'`

```text
hr
CONTAINER ID   IMAGE     COMMAND       CREATED          STATUS                                     PORTS     NAMES
4eb86270e406   hready    "sleep 300"   20 seconds ago   Up Less than a second (health: starting)             hr
{"Status":"starting","FailingStreak":0,"Log":[{"Start":"2027-01-02T04:05:28.263556912Z","End":"2027-01-02T04:05:28.560681216Z","ExitCode":1,"Output":""},{"Start":"2027-01-02T04:05:33.569665431Z","End":"2027-01-02T04:05:34.240879351Z","ExitCode":0,"Output":""},{"Start":"2027-01-02T04:05:36.243411781Z","End":"2027-01-02T04:05:36.441454211Z","ExitCode":1,"Output":""},{"Start":"2027-01-02T04:05:38.444177949Z","End":"2027-01-02T04:05:39.494172218Z","ExitCode":1,"Output":""}]}
[exit 0]
```

## `docker pause hr; docker ps --filter name=hr; docker unpause hr`

```text
hr
CONTAINER ID   IMAGE     COMMAND       CREATED          STATUS                  PORTS     NAMES
4eb86270e406   hready    "sleep 300"   21 seconds ago   Up 2 seconds (Paused)             hr
hr
[exit 0]
```

## `docker stop -t 1 hr; docker inspect hr --format '{{json .State.Health}}'`

```text
hr
{"Status":"unhealthy","FailingStreak":0,"Log":[{"Start":"2027-01-02T04:05:28.263556912Z","End":"2027-01-02T04:05:28.560681216Z","ExitCode":1,"Output":""},{"Start":"2027-01-02T04:05:33.569665431Z","End":"2027-01-02T04:05:34.240879351Z","ExitCode":0,"Output":""},{"Start":"2027-01-02T04:05:36.243411781Z","End":"2027-01-02T04:05:36.441454211Z","ExitCode":1,"Output":""},{"Start":"2027-01-02T04:05:38.444177949Z","End":"2027-01-02T04:05:39.494172218Z","ExitCode":1,"Output":""}]}
[exit 0]
```

## `docker build -q -t hweb -f Web .`

```text
sha256:96797fd450a9e0efa1a13518e267600a6b02cd491d50556045bd20346a24294d
[exit 0]
```

## `docker run -d --name hw hweb; sleep 4; docker ps --filter name=hw; docker inspect hw --format '{{json .State.Health}}'; docker logs hw`

```text
6f656c3bee2fbd1ec242eafdb9eb30cf1222168dfc0bd27ad1f9350a2b15e950
CONTAINER ID   IMAGE     COMMAND                  CREATED         STATUS                   PORTS      NAMES
6f656c3bee2f   hweb      "docker-entrypoint.s…"   7 seconds ago   Up 5 seconds (healthy)   3000/tcp   hw
{"Status":"healthy","FailingStreak":0,"Log":[{"Start":"2027-01-02T04:07:48.746136763Z","End":"2027-01-02T04:07:49.003460857Z","ExitCode":0,"Output":"Hello from Node.js\n"}]}
Listening on port 3000
[exit 0]
```

## `docker build -q -t hnoweb -f Noweb .`

```text
sha256:6cde1946a74032b03f28a082acfc497ab0e1cf194229a9f93b1fe569e63f70c3
[exit 0]
```

## `docker run -d --name hnw hnoweb; sleep 4; docker ps --filter name=hnw; docker inspect hnw --format '{{json .State.Health}}'`

```text
ef45f02ffff9b0418b88fac17d91268162417185fa5308da060c599b70876e27
CONTAINER ID   IMAGE     COMMAND       CREATED         STATUS                     PORTS     NAMES
ef45f02ffff9   hnoweb    "sleep 300"   6 seconds ago   Up 5 seconds (unhealthy)             hnw
{"Status":"unhealthy","FailingStreak":1,"Log":[{"Start":"2027-01-02T04:08:01.300897915Z","End":"2027-01-02T04:08:01.650672169Z","ExitCode":1,"Output":"wget: can't connect to remote host: Connection refused\n"}]}
[exit 0]
```

## `docker ps --filter health=healthy --format '{{.Names}} {{.Status}}'`

```text
hw Up 18 seconds (healthy)
hd Up 3 minutes (healthy)
[exit 0]
```

## `docker ps --filter health=starting --format '{{.Names}} {{.Status}}'`

```text
(no output)
[exit 0]
```

## `docker ps -a --filter health=none --format '{{.Names}} {{.Status}}'`

```text
(no output)
[exit 0]
```

## `docker ps --filter health=bad`

```text
Error response from daemon: invalid filter 'health=bad': invalid value for health (bad): must be one of none, starting, healthy, unhealthy
[exit 1]
```

## `docker run -d --name hnc --no-healthcheck hdef; docker inspect hnc --format '{{json .Config.Healthcheck}} {{json .State.Health}}'; docker inspect hnc --format '{{.State.Health.Status}}'`

```text
2f075f7be5ba228630890ce0f5ab9f7b7351489baefb90bb1a4cfb114ccc8a16
{"Test":["NONE"]} null

template parsing error: template: :1:8: executing "" at <.State.Health.Status>: map has no entry for key "Health"
[exit 1]
```

## `docker create --name hcr hdef; docker ps -a --filter name=hcr; docker inspect hcr --format '{{json .State.Health}}'`

```text
cbf85ee866004b4144b0581ff94c3937c638702ee099b795a30e231ce3f7c4e3
CONTAINER ID   IMAGE     COMMAND       CREATED        STATUS    PORTS     NAMES
cbf85ee86600   hdef      "sleep 300"   1 second ago   Created             hcr
null
[exit 0]
```

## `docker rm -f hd hs hx hr hw hnw hnc hcr`

```text
hd
hs
hx
hr
hw
hnw
hnc
hcr
[exit 0]
```

# The build cache and the images

Recorded in an engine without images, in the folder `last`. An image that a build started from is kept by the build cache: a prune takes its name away, but lists nothing as deleted and frees nothing. The size of a base layer in the cache is its compressed copy, and with the unpacked files when the build downloaded it itself.

## `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          0         0         0B        0B
Containers      0         0         0B        0B
Local Volumes   0         0         0B        0B
Build Cache     0         0         0B        0B
[exit 0]
```

## `docker pull -q alpine`

```text
docker.io/library/alpine:latest
[exit 0]
```

## `docker build -q -t one -f One .`

```text
sha256:c0ac0759b8da71ba9fa0ad47a21c5ba51c8031441c253610d5958f1f1642a178
[exit 0]
```

## `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          2         0         13.11MB   108.3kB (0%)
Containers      0         0         0B        0B
Local Volumes   0         0         0B        0B
Build Cache     4         0         3.898MB   12.29kB
[exit 0]
```

## `docker system df -v`

```text
Images space usage:

REPOSITORY   TAG       IMAGE ID       CREATED         SIZE      SHARED SIZE   UNIQUE SIZE   CONTAINERS
one          latest    c0ac0759b8da   3 seconds ago   13MB      13MB          11.9kB        0
alpine       latest    deacde40308b   2 weeks ago     13.1MB    13MB          96.44kB       0

Containers space usage:

CONTAINER ID   IMAGE     COMMAND   LOCAL VOLUMES   SIZE      CREATED   STATUS    NAMES

Local Volumes space usage:

VOLUME NAME   LINKS     SIZE

Build cache usage: 3.898MB

CACHE ID       CACHE TYPE     SIZE      CREATED         LAST USED      USAGE     SHARED
m10g2ybusu5x   source.local   8.19kB    5 seconds ago   1 second ago   1         false
yea0c1346je2   source.local   4.1kB     5 seconds ago   1 second ago   1         false
jj3yno2kx7hs   regular        3.87MB    4 seconds ago   1 second ago   1         true
ssb433g8f56h   regular        12.4kB    3 seconds ago   1 second ago   1         true
[exit 0]
```

## `docker rmi one`

```text
Untagged: one:latest
Deleted: sha256:c0ac0759b8da71ba9fa0ad47a21c5ba51c8031441c253610d5958f1f1642a178
[exit 0]
```

## `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          1         0         13.1MB    13.09MB (99%)
Containers      0         0         0B        0B
Local Volumes   0         0         0B        0B
Build Cache     4         0         3.898MB   24.68kB
[exit 0]
```

## `docker rmi alpine`

```text
Untagged: alpine:latest
Deleted: sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
[exit 0]
```

## `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          0         0         0B        0B
Containers      0         0         0B        0B
Local Volumes   0         0         0B        0B
Build Cache     4         0         3.898MB   3.898MB
[exit 0]
```

## `docker system df -v`

```text
Images space usage:

REPOSITORY   TAG       IMAGE ID   CREATED   SIZE      SHARED SIZE   UNIQUE SIZE   CONTAINERS

Containers space usage:

CONTAINER ID   IMAGE     COMMAND   LOCAL VOLUMES   SIZE      CREATED   STATUS    NAMES

Local Volumes space usage:

VOLUME NAME   LINKS     SIZE

Build cache usage: 3.898MB

CACHE ID       CACHE TYPE     SIZE      CREATED         LAST USED       USAGE     SHARED
m10g2ybusu5x   source.local   8.19kB    9 seconds ago   5 seconds ago   1         false
yea0c1346je2   source.local   4.1kB     9 seconds ago   5 seconds ago   1         false
jj3yno2kx7hs   regular        3.87MB    8 seconds ago   5 seconds ago   1         false
ssb433g8f56h   regular        12.4kB    7 seconds ago   5 seconds ago   1         false
[exit 0]
```

## `docker builder prune -f`

```text
ID						RECLAIMABLE	SIZE		LAST ACCESSED
ssb433g8f56h5pyh8hfr7mmao               	true 		12.39kB   	7 seconds ago
yea0c1346je2hcxffjw4xidyc*              	true 	4.096kB   	7 seconds ago
m10g2ybusu5xfyrk0jya3qpe9*              	true 	8.192kB   	7 seconds ago
jj3yno2kx7hs5vnvp06sy5u62               	true 	3.874MB   	7 seconds ago
Total:	3.898MB
[exit 0]
```

## `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          0         0         0B        0B
Containers      0         0         0B        0B
Local Volumes   0         0         0B        0B
Build Cache     0         0         0B        0B
[exit 0]
```

## `docker pull -q alpine`

```text
docker.io/library/alpine:latest
[exit 0]
```

## `docker build -q -t one -f One .`

```text
sha256:f1e9a89fefd08f298d02ff127e8756f2d383bd0b52dc908c06e4939b116d1c01
[exit 0]
```

## `docker image prune -a -f`

```text
Deleted Images:
untagged: alpine:latest
untagged: one:latest
deleted: sha256:f1e9a89fefd08f298d02ff127e8756f2d383bd0b52dc908c06e4939b116d1c01
deleted: sha256:98aea9a27b7822b7c83ff7f94cc3dcd67a17d757c74c8c7ce07dd8c21522d1b1
deleted: sha256:439c624605845deb6d9a1ef29d986327740b60630ec39fa9bc6cb383494f42a8

Total reclaimed space: 12.65kB
[exit 0]
```

## `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          0         0         0B        0B
Containers      0         0         0B        0B
Local Volumes   0         0         0B        0B
Build Cache     4         0         3.898MB   3.898MB
[exit 0]
```

## `docker system prune -f`

```text
Deleted build cache objects:
sh7tlpcqupw89t6iyiddn6om0
h3ffr9x0bv2d8q2smcru894fx
ak5m00t1vald9armmakch3rzb
k251gpwcfadrgg5k5x2w8uh82

Total reclaimed space: 3.898MB
[exit 0]
```

## `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          0         0         0B        0B
Containers      0         0         0B        0B
Local Volumes   0         0         0B        0B
Build Cache     0         0         0B        0B
[exit 0]
```

## `docker pull -q alpine`

```text
docker.io/library/alpine:latest
[exit 0]
```

## `docker build -q -t one -f One .`

```text
sha256:b13a8c1da4bdd78eb70acf42b72cdffcc51acd5db0a0b1d38eeb10ef20616f7b
[exit 0]
```

## `docker system prune -a -f`

```text
Deleted Images:
untagged: alpine:latest
untagged: one:latest
deleted: sha256:b13a8c1da4bdd78eb70acf42b72cdffcc51acd5db0a0b1d38eeb10ef20616f7b
deleted: sha256:1b67db9c98f9092a03eb0d4832c7b46b005dbd777219f1c73e0f2e94f86ea4b3
deleted: sha256:e2d1a5c8b3fead1233cf8d54568b1dd14b669738e346191a3315e8e5852a1591

Deleted build cache objects:
jnkkc7s5ah3llx41ubgw28dqg
lkspt6brq8tbvo3p61nt2j849
mk543dx815qrb1mznffb10ntw
nb8xls79wf8f3jwgtwvb0rwal

Total reclaimed space: 3.911MB
[exit 0]
```

## `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          0         0         0B        0B
Containers      0         0         0B        0B
Local Volumes   0         0         0B        0B
Build Cache     0         0         0B        0B
[exit 0]
```

## `docker pull -q alpine`

```text
docker.io/library/alpine:latest
[exit 0]
```

## `docker build -q -t one -f One .`

```text
sha256:036f651ed84498cba93185915d99129c854287e73b659117106bd96e0f0675a1
[exit 0]
```

## `docker builder prune -a -f`

```text
ID						RECLAIMABLE	SIZE		LAST ACCESSED
yaqwmn2c1fkq5an68yznrg2z2               	true 		12.39kB   	1 second ago
iw2y16v8zd8hfbyftihsvh544*              	true 	4.096kB   	1 second ago
iti74uu8pvqds4me3iphoeard*              	true 	8.192kB   	2 seconds ago
ru2k0t4mkl6mzx0az8mefmzl6               	true 	3.874MB   	2 seconds ago
Total:	3.898MB
[exit 0]
```

## `docker image prune -a -f`

```text
Deleted Images:
untagged: alpine:latest
deleted: sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
deleted: sha256:4982316723c1242097cdb63f1362899011d8f95168da8a619a774453b7d9e1c1
deleted: sha256:614757873d93bbdde45e69e11b283aecbc5ead507eb1a0b48123bb19b0603c7e
untagged: one:latest
deleted: sha256:036f651ed84498cba93185915d99129c854287e73b659117106bd96e0f0675a1
deleted: sha256:95fa520f26c203afe7ddcfb0fb76135a5e3eead445508754c9a9c84735fd350e
deleted: sha256:b73e3206e42766a40865cc1c95d6eb5dcd74f255a9b3e854d38ee8611a3218bb

Total reclaimed space: 13.11MB
[exit 0]
```

## `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          0         0         0B        0B
Containers      0         0         0B        0B
Local Volumes   0         0         0B        0B
Build Cache     0         0         0B        0B
[exit 0]
```

## `docker build -q -t one -f One .`

```text
sha256:ca5166db360aad5d9c046dfe70b32bad3ebb1fa8e688a1591549863da997d844
[exit 0]
```

## `docker system df -v`

```text
Images space usage:

REPOSITORY   TAG       IMAGE ID       CREATED         SIZE      SHARED SIZE   UNIQUE SIZE   CONTAINERS
one          latest    ca5166db360a   5 seconds ago   13MB      0B            13.01MB       0

Containers space usage:

CONTAINER ID   IMAGE     COMMAND   LOCAL VOLUMES   SIZE      CREATED   STATUS    NAMES

Local Volumes space usage:

VOLUME NAME   LINKS     SIZE

Build cache usage: 13.02MB

CACHE ID       CACHE TYPE     SIZE      CREATED          LAST USED       USAGE     SHARED
yreglq52gml5   source.local   8.19kB    16 seconds ago   2 seconds ago   1         false
sk7gha9j5933   source.local   4.1kB     12 seconds ago   2 seconds ago   1         false
ltsz14rjxlvw   regular        13MB      12 seconds ago   2 seconds ago   1         true
ujqxs3ryfed3   regular        12.4kB    5 seconds ago    2 seconds ago   1         true
[exit 0]
```

## `echo y | docker builder prune`

```text
WARNING! This will remove all dangling build cache. Are you sure you want to continue? [y/N] ID						RECLAIMABLE	SIZE		LAST ACCESSED
yreglq52gml5d2wmtditugo0s*              	true 		8.192kB   	9 seconds ago
sk7gha9j5933mxvhxmnaraukb*              	true 	4.096kB   	11 seconds ago
Total:	12.29kB
[exit 0]
```

## `echo y | docker builder prune -a`

```text
WARNING! This will remove all build cache. Are you sure you want to continue? [y/N] ID						RECLAIMABLE	SIZE		LAST ACCESSED
ujqxs3ryfed399r8qnb3b1gg4               	true 		12.39kB   	13 seconds ago
ltsz14rjxlvwqp8aqxclyytrb               	true 	13MB      	13 seconds ago
Total:	13.01MB
[exit 0]
```

## `docker builder prune --all --force`

```text
Total:	0B
[exit 0]
```

## `docker buildx prune -f`

```text
Total:	0B
[exit 0]
```

## `docker rmi one`

```text
Untagged: one:latest
Deleted: sha256:ca5166db360aad5d9c046dfe70b32bad3ebb1fa8e688a1591549863da997d844
[exit 0]
```

## `docker builder prune extra`

```text
ERROR: docker: 'docker buildx prune' accepts no arguments

Usage:  docker buildx prune

Run 'docker buildx prune --help' for more information
[exit 1]
```

# More about commit, save and load

Recorded with an image `one`, built from `last/One`, and `alpine`. Giving a name to a second image leaves the first without one, as prune shows later.

## `docker run --name c1 alpine sh -c 'echo note > /note.txt; rm /etc/motd'`

```text
(no output)
[exit 0]
```

## `docker commit -m "Add a note" -a "Ann" c1 noted`

```text
sha256:16a421800a4b53b39f761452f484e815d33220e61b99253a85fcbb6d2e28ed43
[exit 0]
```

## `docker images --tree`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE                   ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:latest           deacde40308b       13.1MB         3.97MB    U
├─ linux/amd64          4982316723c1         13MB         3.88MB    U
├─ linux/arm/v6         8b9a409b7df5           0B             0B
├─ linux/arm/v7         b436c30db943           0B             0B
├─ linux/arm64/v8       b5ac4df5e996           0B             0B
├─ linux/386            1a661359594e           0B             0B
├─ linux/ppc64le        e94d26d050d2           0B             0B
├─ linux/riscv64        72343fead60c           0B             0B
└─ linux/s390x          b862f8f4429f           0B             0B

noted:latest            16a421800a4b         13MB         3.88MB
└─ linux/amd64          16a421800a4b         13MB         3.88MB

one:latest              120b098b049e         13MB         3.88MB
└─ linux/amd64          1e60bc540411         13MB         3.88MB
[exit 0]
```

## `docker history noted`

```text
IMAGE          CREATED         CREATED BY                                      SIZE      COMMENT
16a421800a4b   2 seconds ago   sh -c echo note > /note.txt; rm /etc/motd       12.3kB    Add a note
deacde40308b   2 weeks ago     CMD ["/bin/sh"]                                 0B        buildkit.dockerfile.v0
<missing>      2 weeks ago     ADD alpine-minirootfs-3.25.1-x86_64.tar.gz /…   9.12MB    buildkit.dockerfile.v0
[exit 0]
```

## `docker system df -v`

```text
Images space usage:

REPOSITORY   TAG       IMAGE ID       CREATED         SIZE      SHARED SIZE   UNIQUE SIZE   CONTAINERS
noted        latest    16a421800a4b   3 seconds ago   13MB      13MB          34.56kB       0
one          latest    120b098b049e   8 seconds ago   13MB      13MB          11.9kB        0
alpine       latest    deacde40308b   2 weeks ago     13.1MB    13MB          96.44kB       1

Containers space usage:

CONTAINER ID   IMAGE     COMMAND                  LOCAL VOLUMES   SIZE      CREATED         STATUS                     NAMES
fe270eb94ca0   alpine    "sh -c 'echo note > …"   0               12.3kB    5 seconds ago   Exited (0) 3 seconds ago   c1

Local Volumes space usage:

VOLUME NAME   LINKS     SIZE

Build cache usage: 3.898MB

CACHE ID       CACHE TYPE     SIZE      CREATED         LAST USED       USAGE     SHARED
u0qc3in9iyk8   regular        3.87MB    8 seconds ago   5 seconds ago   1         true
awv0u2ah6lgv   regular        12.4kB    7 seconds ago   5 seconds ago   1         true
oq40pyyvraa7   source.local   8.19kB    8 seconds ago   5 seconds ago   1         false
jepi1srm97u2   source.local   4.1kB     8 seconds ago   5 seconds ago   1         false
[exit 0]
```

## `docker rmi noted`

```text
Untagged: noted:latest
Deleted: sha256:16a421800a4b53b39f761452f484e815d33220e61b99253a85fcbb6d2e28ed43
[exit 0]
```

## `docker commit c1`

```text
sha256:95370866671437dde4b40c9caf145f9f82afd6a2d40f7fbea8401387b79bd7f0
[exit 0]
```

## `docker image prune -f`

```text
Deleted Images:
untagged: sha256:95370866671437dde4b40c9caf145f9f82afd6a2d40f7fbea8401387b79bd7f0
deleted: sha256:95370866671437dde4b40c9caf145f9f82afd6a2d40f7fbea8401387b79bd7f0

Total reclaimed space: 14.03kB
[exit 0]
```

## `docker run -d --name c2 -e COLOR=red -p 8080:80 -w /srv --label team=web one`

```text
459b67cabcbdc0e429279161e57df29fab2375648d3eef8362ac70827797636f
[exit 0]
```

## `docker commit c2 two`

```text
sha256:e6e1a406d87c3aff59a018feed7fb3681f02c170135c927f39b1545919ea5d65
[exit 0]
```

## `docker image inspect two`

```text
[
    {
        "Architecture": "amd64",
        "Config": {
            "Cmd": [
                "sleep",
                "300"
            ],
            "Env": [
                "COLOR=red",
                "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
            ],
            "ExposedPorts": {
                "80/tcp": {}
            },
            "Labels": {
                "team": "web"
            },
            "WorkingDir": "/srv"
        },
        "Created": "2027-01-02T04:51:05.0529155Z",
        "Descriptor": {
            "digest": "sha256:e6e1a406d87c3aff59a018feed7fb3681f02c170135c927f39b1545919ea5d65",
            "mediaType": "application/vnd.oci.image.manifest.v1+json",
            "size": 745
        },
        "Id": "sha256:e6e1a406d87c3aff59a018feed7fb3681f02c170135c927f39b1545919ea5d65",
        "Metadata": {
            "LastTagTime": "2027-01-02T04:51:05.210166654Z"
        },
        "Os": "linux",
        "Parent": "sha256:120b098b049ef8dbb2ce010168a4395fd580c6920688e85b3949b87fabc6b201",
        "RepoDigests": [
            "two@sha256:e6e1a406d87c3aff59a018feed7fb3681f02c170135c927f39b1545919ea5d65"
        ],
        "RepoTags": [
            "two:latest"
        ],
        "RootFS": {
            "Layers": [
                "sha256:192ef72f2d77ba1ab2ecf129e48326122398b53a3b67f8b5301e97c807a02eb3",
                "sha256:84285cd30e89b0d0979a5a0ab24552e3ff8b58c7158ac032dc74517f0476f396"
            ],
            "Type": "layers"
        },
        "Size": 13005772
    }
]
[exit 0]
```

## `docker history two`

```text
IMAGE          CREATED          CREATED BY                                      SIZE      COMMENT
e6e1a406d87c   1 second ago     sleep 300                                       0B
120b098b049e   14 seconds ago   CMD ["sleep" "300"]                             0B        buildkit.dockerfile.v0
<missing>      14 seconds ago   RUN /bin/sh -c echo one > /one # buildkit       8.19kB    buildkit.dockerfile.v0
<missing>      2 weeks ago      CMD ["/bin/sh"]                                 0B        buildkit.dockerfile.v0
<missing>      2 weeks ago      ADD alpine-minirootfs-3.25.1-x86_64.tar.gz /…   9.12MB    buildkit.dockerfile.v0
[exit 0]
```

## `docker commit c2 two`

```text
sha256:003523ab9e236859cd54503602959fc56356cdccad0784e97e94ba573837d1c8
[exit 0]
```

## `docker images`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE           ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:latest   deacde40308b       13.1MB         3.97MB    U
one:latest      120b098b049e         13MB         3.88MB    U
two:latest      003523ab9e23         13MB         3.88MB
[exit 0]
```

## `docker run --rm two env`

```text
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
HOSTNAME=aee6a4ff0e31
COLOR=red
HOME=/root
[exit 0]
```

## `docker commit --change 'CMD ["ls"]' c2 three`

```text
sha256:c0d8d69943095ab59019e88a6a7b4dec5d5a28595092b25f5615991dd5d7949c
[exit 0]
```

## `docker commit --message "Only a note" c2 three`

```text
sha256:02d0783f4dfd1b28e29af7c8ad280a46197c4dd27b744526b9edd59a1b4f94ed
[exit 0]
```

## `docker commit c2 three:`

```text
invalid reference format
[exit 1]
```

## `docker commit c2 a b`

```text
docker: 'docker commit' requires at least 1 and at most 2 arguments

Usage:  docker commit [OPTIONS] CONTAINER [REPOSITORY[:TAG]]

Run 'docker commit --help' for more information
[exit 1]
```

## `docker save -o one.tar one`

```text
(no output)
[exit 0]
```

## `docker save -o two.tar two`

```text
(no output)
[exit 0]
```

## `docker save -o both.tar one alpine`

```text
(no output)
[exit 0]
```

## `ls -l one.tar two.tar both.tar`

```text
-rw-------    1 root     root       4002304 Jan  2 04:51 both.tar
-rw-------    1 root     root       3890176 Jan  2 04:51 one.tar
-rw-------    1 root     root       3884544 Jan  2 04:51 two.tar
[exit 0]
```

## `docker save -o /work alpine`

```text
failed to save image: cannot write to a directory
[exit 1]
```

## `docker save -o id.tar $(docker images -q one)`

```text
(no output)
[exit 0]
```

## `docker rm -f c2 c1`

```text
c2
c1
[exit 0]
```

## `docker rmi one alpine`

```text
Untagged: one:latest
Deleted: sha256:120b098b049ef8dbb2ce010168a4395fd580c6920688e85b3949b87fabc6b201
Untagged: alpine:latest
Deleted: sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
[exit 0]
```

## `docker load -i both.tar`

```text
Loaded image: one:latest
Loaded image: alpine:latest
[exit 0]
```

## `docker load -i id.tar`

```text
Loaded image ID: sha256:120b098b049ef8dbb2ce010168a4395fd580c6920688e85b3949b87fabc6b201
[exit 0]
```

## `docker images`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE           ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:latest   deacde40308b       13.1MB         3.97MB
one:latest      120b098b049e         13MB         3.88MB
three:latest    02d0783f4dfd         13MB         3.88MB
two:latest      003523ab9e23         13MB         3.88MB
[exit 0]
```

## `docker rmi one`

```text
Untagged: one:latest
Deleted: sha256:120b098b049ef8dbb2ce010168a4395fd580c6920688e85b3949b87fabc6b201
[exit 0]
```

## `docker load -i id.tar`

```text
Loaded image ID: sha256:120b098b049ef8dbb2ce010168a4395fd580c6920688e85b3949b87fabc6b201
[exit 0]
```

## `docker images --tree`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE                   ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:latest           deacde40308b       13.1MB         3.97MB
├─ linux/amd64          4982316723c1         13MB         3.88MB
├─ linux/arm/v6         8b9a409b7df5           0B             0B
├─ linux/arm/v7         b436c30db943           0B             0B
├─ linux/arm64/v8       b5ac4df5e996           0B             0B
├─ linux/386            1a661359594e           0B             0B
├─ linux/ppc64le        e94d26d050d2           0B             0B
├─ linux/riscv64        72343fead60c           0B             0B
└─ linux/s390x          b862f8f4429f           0B             0B

three:latest            02d0783f4dfd         13MB         3.88MB
└─ linux/amd64          02d0783f4dfd         13MB         3.88MB

two:latest              003523ab9e23         13MB         3.88MB
└─ linux/amd64          003523ab9e23         13MB         3.88MB
[exit 0]
```

## `docker image prune -f`

```text
Deleted Images:
untagged: sha256:120b098b049ef8dbb2ce010168a4395fd580c6920688e85b3949b87fabc6b201
deleted: sha256:120b098b049ef8dbb2ce010168a4395fd580c6920688e85b3949b87fabc6b201
deleted: sha256:1e60bc540411f2268459393d13b5720d3da80c8fa0723aa5becd72a831af6d34
deleted: sha256:b5c29ab084260cbbb0056cc595fb4e5382f444abe4af1d54661cb23a21300683
untagged: sha256:c0d8d69943095ab59019e88a6a7b4dec5d5a28595092b25f5615991dd5d7949c
deleted: sha256:c0d8d69943095ab59019e88a6a7b4dec5d5a28595092b25f5615991dd5d7949c
untagged: sha256:e6e1a406d87c3aff59a018feed7fb3681f02c170135c927f39b1545919ea5d65
deleted: sha256:e6e1a406d87c3aff59a018feed7fb3681f02c170135c927f39b1545919ea5d65

Total reclaimed space: 8.185kB
[exit 0]
```

## `docker load -i one.tar`

```text
Loaded image: one:latest
[exit 0]
```

## `docker history one`

```text
IMAGE          CREATED          CREATED BY                                      SIZE      COMMENT
120b098b049e   39 seconds ago   CMD ["sleep" "300"]                             0B        buildkit.dockerfile.v0
<missing>      39 seconds ago   RUN /bin/sh -c echo one > /one # buildkit       8.19kB    buildkit.dockerfile.v0
<missing>      2 weeks ago      CMD ["/bin/sh"]                                 0B        buildkit.dockerfile.v0
<missing>      2 weeks ago      ADD alpine-minirootfs-3.25.1-x86_64.tar.gz /…   9.12MB    buildkit.dockerfile.v0
[exit 0]
```

## `docker image inspect one`

```text
[
    {
        "Id": "sha256:120b098b049ef8dbb2ce010168a4395fd580c6920688e85b3949b87fabc6b201",
        "RepoTags": [
            "one:latest"
        ],
        "RepoDigests": [
            "one@sha256:120b098b049ef8dbb2ce010168a4395fd580c6920688e85b3949b87fabc6b201"
        ],
        "Comment": "buildkit.dockerfile.v0",
        "Created": "2027-01-02T04:50:52.711102977Z",
        "Config": {
            "Env": [
                "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
            ],
            "Cmd": [
                "sleep",
                "300"
            ],
            "WorkingDir": "/",
            "ArgsEscaped": true
        },
        "Architecture": "amd64",
        "Os": "linux",
        "Size": 13005561,
        "RootFS": {
            "Type": "layers",
            "Layers": [
                "sha256:192ef72f2d77ba1ab2ecf129e48326122398b53a3b67f8b5301e97c807a02eb3",
                "sha256:84285cd30e89b0d0979a5a0ab24552e3ff8b58c7158ac032dc74517f0476f396"
            ]
        },
        "Metadata": {
            "LastTagTime": "2027-01-02T04:51:30.723276908Z"
        },
        "Descriptor": {
            "mediaType": "application/vnd.oci.image.index.v1+json",
            "digest": "sha256:120b098b049ef8dbb2ce010168a4395fd580c6920688e85b3949b87fabc6b201",
            "size": 855,
            "annotations": {
                "io.containerd.image.name": "docker.io/library/one:latest",
                "org.opencontainers.image.ref.name": "latest"
            }
        }
    }
]
[exit 0]
```

## `docker build -q -t one -f One .`

```text
sha256:726846b76b211e60a6b28df28b6c7fd71548832d3f65185951898727d3b79338
[exit 0]
```

## `docker load -i one.tar`

```text
Loaded image: one:latest
[exit 0]
```

## `docker images`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE           ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:latest   deacde40308b       13.1MB         3.97MB
one:latest      120b098b049e         13MB         3.88MB
three:latest    02d0783f4dfd         13MB         3.88MB
two:latest      003523ab9e23         13MB         3.88MB
[exit 0]
```

## `docker save one alpine | docker load`

```text
Loaded image: one:latest
Loaded image: alpine:latest
[exit 0]
```

## `docker load --input two.tar --quiet`

```text
Loaded image: two:latest
[exit 0]
```

## `docker image save`

```text
docker: 'docker image save' requires at least 1 argument

Usage:  docker image save [OPTIONS] IMAGE [IMAGE...]

See 'docker image save --help' for more information
[exit 1]
```

## `docker image load extra`

```text
docker: 'docker image load' accepts no arguments

Usage:  docker image load [OPTIONS]

Run 'docker image load --help' for more information
[exit 1]
```

## `docker container commit`

```text
docker: 'docker container commit' requires at least 1 and at most 2 arguments

Usage:  docker container commit [OPTIONS] CONTAINER [REPOSITORY[:TAG]]

Run 'docker container commit --help' for more information
[exit 1]
```

## `docker pull -q nginx:alpine`

```text
docker.io/library/nginx:alpine
[exit 0]
```

## `docker save -o n.tar nginx:alpine`

```text
(no output)
[exit 0]
```

## `docker pull -q node:24-alpine`

```text
docker.io/library/node:24-alpine
[exit 0]
```

## `docker save -o node.tar node:24-alpine`

```text
(no output)
[exit 0]
```

## `docker pull -q hello-world`

```text
docker.io/library/hello-world:latest
[exit 0]
```

## `docker save -o h.tar hello-world`

```text
(no output)
[exit 0]
```

## `ls -l n.tar node.tar h.tar`

```text
-rw-------    1 root     root         31232 Jan  2 04:53 h.tar
-rw-------    1 root     root      29727232 Jan  2 04:52 n.tar
-rw-------    1 root     root      63173120 Jan  2 04:53 node.tar
[exit 0]
```

## `docker images`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE                ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:latest        deacde40308b       13.1MB         3.97MB
hello-world:latest   8c1bdbe92e92       25.9kB         9.49kB
nginx:alpine         25a0ee122bb0        103MB         29.7MB
node:24-alpine       deb5d6677935        244MB         63.2MB
one:latest           120b098b049e         13MB         3.88MB
three:latest         02d0783f4dfd         13MB         3.88MB
two:latest           003523ab9e23         13MB         3.88MB
[exit 0]
```
