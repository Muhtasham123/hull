# Real Docker output

These files are the ground truth for the simulated shell. They were recorded by running real commands, so nobody has to guess what Docker prints.

| File | Covers |
|---|---|
| [01-images-containers-volumes-networks.md](01-images-containers-volumes-networks.md) | Pull, run, ps, logs, exec, rm, volumes, networks, common errors |
| [02-compose.md](02-compose.md) | Compose up, ps, logs, stop, down, config, invalid files |
| [03-build-and-advanced.md](03-build-and-advanced.md) | Builds with and without cache, build failures, health checks, limits, pause, version, Swarm |
| [04-registry-and-errors.md](04-registry-and-errors.md) | Private registry push and pull, inspection, exit codes, mistakes in flags |
| [05-shells.md](05-shells.md) | Bash on the simulated host: files and folders, variables, syntax errors, text filters, `curl`, `help`, `clear`; `sh` in Alpine, `bash` in Ubuntu, a shell in nginx |
| [06-help-and-flags.md](06-help-and-flags.md) | Every `--help` text of phase 1, flag and argument errors, unknown commands, prune prompts, which stream each text goes to |
| [07-images.md](07-images.md) | Pulls of every catalogue image, `images` with each option, `history`, `inspect`, `tag`, `rmi`, `image prune`, `system df` |
| [08-containers.md](08-containers.md) | `run`, `create`, `ps`, `logs`, `exec`, `top`, `stats`, `port`, `diff`, `cp`, `update`, `inspect`, the life cycle commands and their errors, catalogue images at work |
| [09-image-files.md](09-image-files.md) | Files inside each catalogue image: names, owners, sizes, times, link counts and the text of a few files, as data for the catalogue |
| [10-inspect.md](10-inspect.md) | `docker inspect` of containers that are created, running, paused and exited, with and without published ports and `run` options; template errors; images with two names; each catalogue image's manifest descriptor |
| [11-container-tools.md](11-container-tools.md) | `diff`, `top`, `stats`, `port`, `cp` and `update` for every catalogue image and their errors; the files nginx writes when it starts; `cp` sizes in a terminal |
| [12-disk-usage.md](12-disk-usage.md) | `container prune`, `image prune`, `system prune` and `system df` from a known start, container and image sizes byte by byte, and the rules behind them |
| [13-inside-containers.md](13-inside-containers.md) | Which programs each image has, `ping`, `nslookup`, `wget` and `curl` between containers, `psql`, `redis-cli`, `ps` and `/usr/lib/os-release` of Ubuntu |
| [14-starting-and-stopping.md](14-starting-and-stopping.md) | postgres and redis starting, stopping and starting again; Ctrl+C for every catalogue image; restart policies and how long Docker waits between restarts |
| [15-processes-and-addresses.md](15-processes-and-addresses.md) | `ps`, `top` and `ip` inside a container of every catalogue image that has them, process IDs, background programs and `sh -c` |
| [16-packages.md](16-packages.md) | `apk` and `apt-get`: updating, installing `curl` and `iputils-ping` in every catalogue image that has a package manager, their errors, and the installed programs at work |
| [17-package-files.md](17-package-files.md) | The long `docker diff` lists after `apt-get update` and `apt-get install` |
| [18-container-shells.md](18-container-shells.md) | Variables, `export`, `env` and `cd` in the shell of every catalogue image, typed and with `sh -c`; every command each image has |
| [19-live-screens.md](19-live-screens.md) | Screens that keep changing: `docker stats`, `top`, `docker logs -f`; the question of prune and its answers; Ctrl+D; Ctrl+C in a pull and a stop |
| [20-uname.md](20-uname.md) | `uname` and its options in an image of each kind |
| [21-starts-loops-and-ports.md](21-starts-loops-and-ports.md) | Containers that cannot start, refused names, an endless loop with its logs, published ports the wrong way round, `curl` to a port where nothing listens |
| [22-memory-settings-and-paths.md](22-memory-settings-and-paths.md) | Containers that run out of memory, nginx with a broken configuration, paths that are no program, `printenv`, redirection in `sh -c`, env files, a busy loop in `docker stats`, `docker cp` into a folder that does not exist |
| [23-builds.md](23-builds.md) | Builds that work: the first, a cached one, `--no-cache`, stages, `--target`, build arguments, several tags, `history` and `inspect` of a built image |
| [24-dockerfile-errors.md](24-dockerfile-errors.md) | Mistakes in a Dockerfile: unknown instructions, missing arguments, wrong options, missing images and files, and the warnings Docker prints under a build that works |
| [25-run-in-a-build.md](25-run-in-a-build.md) | `RUN` with npm, pip, go, apk, apt-get, `adduser`, `chown` and `chmod`, when they work and when they fail. Also what users without permission are told |
| [26-built-images.md](26-built-images.md) | Entrypoints, health checks, `commit`, `save`, `load`, a second build with the same tag, removing built images, and the build cache in `system df` and the prune commands |
| [27-language-images.md](27-language-images.md) | The images for Node.js, Python and Go: pulls, `inspect`, `history`, manifests, files, every command, shells, and `apk add curl` in them |
| [28-small-web-servers.md](28-small-web-servers.md) | Small web servers in Node.js, Express and Python: start, log, headers, `curl`, `stats`, `ps`, and how they stop |
| [29-more-builds.md](29-more-builds.md) | `COPY --from` an image, a stage on top of a stage, a step that fails in the middle, a base image that is not on the computer, what `RUN` sees, unusual options, and Ctrl+C during a build |
| [30-again-files-and-help.md](30-again-files-and-help.md) | A second build with the same tag while a container uses the old image, `WORKDIR` and `COPY` where a file is in the way, `date` and `/etc/os-release` in every catalogue image, `curl --help` |
| [31-good-dockerfiles.md](31-good-dockerfiles.md) | A `--build-arg` that no `ARG` knows, `npm install` as a user without permission, a build context with and without `node_modules`, a `COPY` of an ignored file |
| [32-volumes-and-mounts.md](32-volumes-and-mounts.md) | `docker volume` commands, `-v`, `--mount`, `--volumes-from`, their errors, `inspect` of each kind of mount, `rm -v`, `cp` and `commit` with volumes, owners in a mounted folder |
| [33-read-only-and-tmpfs.md](33-read-only-and-tmpfs.md) | `--read-only`, `:ro` and `--tmpfs`, what each program says when it may not write, nginx, redis and postgres in a read-only container |
| [34-tar.md](34-tar.md) | `tar` in busybox and GNU images: create, list, extract, backup and restore of a volume, errors |
| [35-redis-data.md](35-redis-data.md) | `redis-cli` set, get and others, `dump.rdb`, logs of a start with data, full `inspect` of redis containers |
| [36-postgres-data.md](36-postgres-data.md) | `psql` with simple statements and their errors, logs of a start with data, wrong mount paths, `POSTGRES_USER` and `POSTGRES_DB`, full `inspect` |
| [37-volumes-on-disk.md](37-volumes-on-disk.md) | Volumes in `system df`, `system prune`, `container prune` and `ps -s`; what postgres logs about mistakes |

## Oddities to know before copying

1. **`docker images` has a new look.** In a terminal, Docker 29 prints `IMAGE  ID  DISK USAGE  CONTENT SIZE  EXTRA`, with a right-aligned legend above it. Most tutorials online still show `REPOSITORY  TAG  IMAGE ID  CREATED  SIZE`. The simulator copies the new look, and lesson 2.3 explains the old one.
2. **Animated output is recorded as its last frame.** `docker pull`, `docker build` and `docker compose up` redraw lines while they run. The files show what is left on screen at the end.
3. **A pull can end with a `Download complete` line.** Those entries are image metadata, not filesystem layers. The simulator may leave them out.
4. **`docker compose start web` also lists the cache service** because `web` depends on it being healthy.
5. **The capture ran as root on a small virtual machine.** Memory limits, kernel version and user names in `docker info`, `docker stats` and `docker top` are that machine's. Use the simulated host values from [08-simulator-spec.md](../08-simulator-spec.md) instead.
6. **`docker inspect` output in the simulator may be shorter.** Keep the real key names and nesting for every field that is shown. The simulator leaves out `HostConfig.ConsoleSize`, `ImageManifestDescriptor` and the image's `Metadata`.
7. **Long lines wrap at 160 columns** in a few places. The real output is a single line.
8. **Files 05 to 08 and 21 were recorded in an engine with IPv6 on.** Their published ports show an extra `[::]` binding. The simulated host has no IPv6, so it prints only the `0.0.0.0` part, as in file 01.
9. **Help texts wrap at 80 columns without a terminal**, for example in `docker ps --help | head`. The simulator always prints the terminal form.
10. **Spaces at the end of a line were not kept** in these files. nginx's `index.html` really has two lines that end in a space, as the byte-exact copy in [09-image-files.md](09-image-files.md) shows, but `cat` of it in 08 shows none.
11. **`docker diff` prints its lines in no fixed order.** Two runs in a row can differ, as [11-container-tools.md](11-container-tools.md) shows. The simulator sorts them by path, folder by folder.
12. **Prune removes images in no fixed order.** `docker image prune -a -f` and `docker system prune -a -f` in [12-disk-usage.md](12-disk-usage.md) list the same images in different orders. The simulator sorts them by name.

## Adding a new capture

When you add a command that is not covered here, run it on a computer with real Docker, paste the result into the matching file in the same format, and then write the simulator code to match. If you cannot run it, follow the official reference at https://docs.docker.com/reference/cli/docker/ and mark the simulator test with `// Not verified against real Docker`.
