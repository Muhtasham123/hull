# Real output: Installing packages inside a container

Recorded from Docker client and engine 29.10.2 (build 57d3ebd), running in an isolated `docker:29.10.2-dind` container, on 29 December 2026 between 19:15 and 20:10 UTC. Each block shows the command, what it printed, and its exit code in square brackets.

How the containers were started. All of them with `docker run -dit --entrypoint sh` or `bash`, so nothing but a shell ran in them:

| Names | Image |
|---|---|
| `k1` to `k5`, `qa`, `ya`, `yb`, `sbr` | `alpine` |
| `a324`, `q324` | `alpine:3.24` |
| `ared7`, `qrd` | `redis:alpine` |
| `apgsql`, `qpg` | `postgres:17-alpine` |
| `angx`, `sng` | `nginx:alpine` |
| `aub`, `aubb`, `aubt`, `tubu`, `tuba` to `tubd`, `sub`, `zb` | `ubuntu` |
| `aubo`, `aubob`, `tuou`, `tuoa` to `tuod`, `suo`, `za` | `ubuntu:24.04` |
| `angd`, `angdb`, `tngu`, `tnga` to `tngd`, `sng2` | `nginx` |
| `ared`, `aredb`, `trdu`, `trda` to `trdd`, `srd` | `redis` |
| `apgd`, `apgdb`, `tpgu`, `tpga` to `tpgd`, `spg`, `zc` | `postgres` |

What to know when reading them:

- **What ran before.** The containers with `b`, `t`, `a`, `c` or `d` at the end, except `aub`, started from a copy of the first one after its `apt-get update`. So `docker diff` leaves the package lists out there. `sub`, `suo`, `srd`, `sng2` and `spg` had `curl` and `iputils-ping` installed.
- **The networks.** `q…` and `hcweb` were on the user network `hcnet`, `s…` and `hdweb` on `hdnet`, and `hcweb` and `hdweb` ran `nginx:alpine`. All of these had IPv6 off, like the simulated host. The other containers had IPv6, so `localhost` was `::1` there.
- **With a terminal** (`-it`, 160 columns), and for lines that a program draws over again, the block shows what was left on the screen at the end. apk's and apt's moving progress is gone by then.
- **`apt-get` answers in the same way everywhere.** Lists of names wrap two columns before the edge of the terminal, or of 80 columns without one. dpkg numbers the archives when there are more than five.
- **debconf.** `ubuntu:24.04` has no `apt-utils`, so debconf waits. In the others it looks for a way to ask questions before anything is unpacked, and says what fails. It counts the packages in `<STDIN> line 30`.
- **`Fetched`** comes last without a terminal, and before debconf's messages with one.
- **`apk add`** stores the package lists too, unless `--no-cache` is there.
- **curl's wording depends on its version.** Alpine's 8.23 and 8.24 write `localhost:80` and `(Domain name not found)`, and draw no progress when nothing came. 8.18 has the new progress lines with the older words. Without a terminal, the page and the progress reach the screen in either order.
- **Changing values.** Times, speeds, the order of the `Get` lines of `apt-get update`, and milliseconds change on every run. Package versions and sizes change when Debian, Ubuntu or Alpine publish new ones; all of these were recorded within one hour.
- **`apk add git`** and **`--network none`** are here for later. The simulator does not support them.

## `docker exec k1 apk add nosuchpkg`

```text
ERROR: unable to select packages:
  nosuchpkg (no such package):
    required by: world[nosuchpkg]
[exit 1]
```

## `docker exec k1 apk update`

```text
v3.25.1-136-g92e20496b4f [https://cdn.alpinelinux.org/v3.25/main]
v3.25.1-139-g3ecf92e631e [https://cdn.alpinelinux.org/v3.25/community]
OK: 28650 distinct packages available
[exit 0]
```

## `docker exec k1 apk update`

```text
v3.25.1-136-g92e20496b4f [https://cdn.alpinelinux.org/v3.25/main]
v3.25.1-139-g3ecf92e631e [https://cdn.alpinelinux.org/v3.25/community]
OK: 28650 distinct packages available
[exit 0]
```

## `docker exec k1 apk add nosuchpkg`

```text
ERROR: unable to select packages:
  nosuchpkg (no such package):
    required by: world[nosuchpkg]
[exit 1]
```

## `docker exec k1 apk add curl`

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
OK: 13.1 MiB in 25 packages
[exit 0]
```

## `docker exec k1 curl --version`

```text
curl 8.24.0 (x86_64-alpine-linux-musl) libcurl/8.24.0 OpenSSL/3.5.10 zlib/1.4 brotli/1.2.1 zstd/1.6.0 c-ares/1.34.9 libidn2/2.3.8 libpsl/0.21.5 nghttp2/1.71.0
Release-Date: 2026-12-09
Protocols: dict file ftp ftps gopher gophers http https imap imaps ipfs ipns mqtt mqtts pop3 pop3s rtsp smtp smtps telnet tftp ws wss
Features: alt-svc AsynchDNS brotli HSTS HTTP2 HTTPS-proxy IDN IPv6 Largefile libz PSL SSL threadsafe UnixSockets zstd
[exit 0]
```

## `docker exec k1 which curl`

```text
/usr/bin/curl
[exit 0]
```

## `docker exec k1 apk del curl`

```text
(1/9) Purging curl (8.24.0-r0)
(2/9) Purging libcurl (8.24.0-r0)
(3/9) Purging libpsl (0.21.5-r3)
(4/9) Purging nghttp2-libs (1.71.0-r0)
(5/9) Purging zstd-libs (1.6.0-r1)
(6/9) Purging brotli-libs (1.2.1-r0)
(7/9) Purging c-ares (1.34.9-r0)
(8/9) Purging libidn2 (2.3.8-r0)
(9/9) Purging libunistring (1.4.2-r0)
Executing busybox-1.38.0-r9.trigger
OK: 8244 KiB in 16 packages
[exit 0]
```

## `docker exec k1 curl --version`

```text
OCI runtime exec failed: exec failed: unable to start container process: exec: "curl": executable file not found in $PATH
[exit 127]
```

## `docker diff k1`

```text
C /etc
C /etc/apk
C /etc/apk/world
C /lib
C /lib/apk
C /lib/apk/db
C /lib/apk/db/installed
A /lib/apk/db/lock
C /lib/apk/db/scripts.tar.gz
C /lib/apk/db/triggers
C /var
C /var/cache
C /var/cache/apk
A /var/cache/apk/APKINDEX.6473a856.tar.gz
A /var/cache/apk/APKINDEX.65472242.tar.gz
C /var/log
A /var/log/apk.log
[exit 0]
```

## `docker exec k2 apk update`

```text
v3.25.1-136-g92e20496b4f [https://cdn.alpinelinux.org/v3.25/main]
v3.25.1-139-g3ecf92e631e [https://cdn.alpinelinux.org/v3.25/community]
OK: 28650 distinct packages available
[exit 0]
```

## `docker diff k2`

```text
C /lib
C /lib/apk
C /lib/apk/db
A /lib/apk/db/lock
C /var
C /var/cache
C /var/cache/apk
A /var/cache/apk/APKINDEX.6473a856.tar.gz
A /var/cache/apk/APKINDEX.65472242.tar.gz
C /var/log
A /var/log/apk.log
[exit 0]
```

## `docker exec k2 apk add curl`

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
OK: 13.1 MiB in 25 packages
[exit 0]
```

## `docker diff k2`

```text
C /usr
C /usr/bin
A /usr/bin/wcurl
A /usr/bin/curl
C /usr/lib
A /usr/lib/libbrotlienc.so.1
A /usr/lib/libidn2.so.0.4.0
A /usr/lib/libunistring.so.5.2.1
A /usr/lib/libzstd.so.1
A /usr/lib/libzstd.so.1.6.0
A /usr/lib/libbrotlidec.so.1
A /usr/lib/libcurl.so.4
A /usr/lib/libnghttp2.so.14
A /usr/lib/libpsl.so.5
A /usr/lib/libidn2.so.0
A /usr/lib/libnghttp2.so.14.30.0
A /usr/lib/libbrotlienc.so.1.2.1
A /usr/lib/libcurl.so.4.8.0
A /usr/lib/libpsl.so.5.3.5
A /usr/lib/libbrotlidec.so.1.2.1
A /usr/lib/libcares.so.2
A /usr/lib/libcares.so.2.19.8
A /usr/lib/libunistring.so.5
A /usr/lib/libbrotlicommon.so.1
A /usr/lib/libbrotlicommon.so.1.2.1
C /var
C /var/cache
C /var/cache/apk
A /var/cache/apk/APKINDEX.6473a856.tar.gz
A /var/cache/apk/APKINDEX.65472242.tar.gz
C /var/log
A /var/log/apk.log
C /etc
C /etc/apk
C /etc/apk/world
C /lib
C /lib/apk
C /lib/apk/db
C /lib/apk/db/scripts.tar.gz
C /lib/apk/db/triggers
C /lib/apk/db/installed
A /lib/apk/db/lock
[exit 0]
```

## `docker exec k2 apk`

```text
apk-tools 3.0.12-r0, compiled for x86_64.

Usage: apk [<GLOBAL OPTIONS>...] COMMAND [<OPTIONS>...] [<ARGUMENTS>...]

Package installation and removal:
  add        Add or modify constraints in WORLD and commit changes
  del        Remove constraints from WORLD and commit changes

System maintenance:
  fix        Fix, reinstall or upgrade packages without modifying WORLD
  update     Update repository indexes
  upgrade    Install upgrades available from repositories
  cache      Manage the local package cache

Querying package information:
  query      Query information about packages by various criteria
  list       List packages matching a pattern or other criteria
  dot        Render dependencies as graphviz graphs
  policy     Show repository policy for packages
  search     Search for packages by name or description
  info       Give detailed information about packages or repositories

Repository and package maintenance:
  mkndx      Create repository index (v3) file from packages
  mkpkg      Create package (v3)
  index      Create repository index (v2) file from packages
  fetch      Download packages from repositories to a local directory
  manifest   Show checksums of package contents
  extract    Extract package file contents
  verify     Verify package integrity and signature
  adbsign    Sign, resign or recompress v3 packages and indexes

Miscellaneous:
  audit      Audit system for changes
  stats      Show statistics about repositories and installations
  version    Compare package versions or perform tests on version strings
  adbdump    Dump v3 files in textual representation
  adbgen     Generate v3 files from text representation
  convdb     Convert v2 installed database to v3 format
  convndx    Convert v2 indexes to v3 format

This apk has coffee making abilities.
For more information: man 8 apk
[exit 1]
```

## `docker exec k2 apk add`

```text
OK: 13.1 MiB in 25 packages
[exit 0]
```

## `docker exec -u nobody k2 apk add curl`

```text
ERROR: Unable to open log: Permission denied
[exit 99]
```

## `docker exec k2 curl -s -o /dev/null -w %{http_code} http://localhost`

```text
000
[exit 7]
```

## `docker exec k2 curl http://localhost`

```text
curl: (7) Failed to connect to localhost:80 after 1 ms: Could not connect to server
[exit 7]
```

## `docker exec k2 curl http://nosuch`

```text
curl: (6) Could not resolve host: nosuch (Domain name not found)
[exit 6]
```

## `docker exec k2 curl`

```text
curl: try 'curl --help' or 'curl --manual' for more information
[exit 2]
```

## `docker exec k3 apk add --no-cache curl`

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
OK: 13.1 MiB in 25 packages
[exit 0]
```

## `docker diff k3`

```text
C /etc
C /etc/apk
C /etc/apk/world
C /lib
C /lib/apk
C /lib/apk/db
C /lib/apk/db/scripts.tar.gz
C /lib/apk/db/triggers
C /lib/apk/db/installed
A /lib/apk/db/lock
C /usr
C /usr/bin
A /usr/bin/curl
A /usr/bin/wcurl
C /usr/lib
A /usr/lib/libbrotlidec.so.1.2.1
A /usr/lib/libbrotlicommon.so.1
A /usr/lib/libbrotlidec.so.1
A /usr/lib/libidn2.so.0.4.0
A /usr/lib/libpsl.so.5
A /usr/lib/libbrotlicommon.so.1.2.1
A /usr/lib/libbrotlienc.so.1
A /usr/lib/libbrotlienc.so.1.2.1
A /usr/lib/libcares.so.2
A /usr/lib/libidn2.so.0
A /usr/lib/libnghttp2.so.14.30.0
A /usr/lib/libcares.so.2.19.8
A /usr/lib/libcurl.so.4
A /usr/lib/libcurl.so.4.8.0
A /usr/lib/libunistring.so.5
A /usr/lib/libzstd.so.1.6.0
A /usr/lib/libnghttp2.so.14
A /usr/lib/libunistring.so.5.2.1
A /usr/lib/libzstd.so.1
A /usr/lib/libpsl.so.5.3.5
C /var
C /var/log
A /var/log/apk.log
[exit 0]
```

## `docker exec -it k4 apk add curl`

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
OK: 13.1 MiB in 25 packages
[exit 0]
```

## `docker exec -it k4 apk update`

```text
v3.25.1-136-g92e20496b4f [https://cdn.alpinelinux.org/v3.25/main]
v3.25.1-139-g3ecf92e631e [https://cdn.alpinelinux.org/v3.25/community]
OK: 28650 distinct packages available
[exit 0]
```

## `docker exec k5 sh -c 'apk update && apk add curl'`

```text
v3.25.1-136-g92e20496b4f [https://cdn.alpinelinux.org/v3.25/main]
v3.25.1-139-g3ecf92e631e [https://cdn.alpinelinux.org/v3.25/community]
OK: 28650 distinct packages available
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
OK: 13.1 MiB in 25 packages
[exit 0]
```

## `docker exec a324 apk add curl`

```text
(1/9) Installing brotli-libs (1.2.1-r0)
(2/9) Installing c-ares (1.34.9-r0)
(3/9) Installing libunistring (1.4.2-r0)
(4/9) Installing libidn2 (2.3.8-r0)
(5/9) Installing nghttp2-libs (1.70.0-r0)
(6/9) Installing libpsl (0.21.5-r3)
(7/9) Installing zstd-libs (1.6.0-r1)
(8/9) Installing libcurl (8.23.0-r0)
(9/9) Installing curl (8.23.0-r0)
Executing busybox-1.37.0-r31.trigger
OK: 13.0 MiB in 25 packages
[exit 0]
```

## `docker diff a324`

```text
C /usr
C /usr/bin
A /usr/bin/wcurl
A /usr/bin/curl
C /usr/lib
A /usr/lib/libpsl.so.5
A /usr/lib/libzstd.so.1.6.0
A /usr/lib/libidn2.so.0
A /usr/lib/libidn2.so.0.4.0
A /usr/lib/libunistring.so.5
A /usr/lib/libzstd.so.1
A /usr/lib/libbrotlienc.so.1
A /usr/lib/libbrotlienc.so.1.2.1
A /usr/lib/libpsl.so.5.3.5
A /usr/lib/libbrotlicommon.so.1
A /usr/lib/libcurl.so.4
A /usr/lib/libnghttp2.so.14
A /usr/lib/libnghttp2.so.14.29.5
A /usr/lib/libunistring.so.5.2.1
A /usr/lib/libcurl.so.4.8.0
A /usr/lib/libbrotlicommon.so.1.2.1
A /usr/lib/libcares.so.2.19.8
A /usr/lib/libbrotlidec.so.1.2.1
A /usr/lib/libbrotlidec.so.1
A /usr/lib/libcares.so.2
C /var
C /var/log
A /var/log/apk.log
C /var/cache
C /var/cache/apk
A /var/cache/apk/APKINDEX.630cb808.tar.gz
A /var/cache/apk/APKINDEX.9c5ff2cc.tar.gz
C /etc
C /etc/apk
C /etc/apk/world
C /lib
C /lib/apk
C /lib/apk/db
C /lib/apk/db/installed
A /lib/apk/db/lock
C /lib/apk/db/scripts.tar.gz
C /lib/apk/db/triggers
[exit 0]
```

## `docker exec a324 apk add curl`

```text
OK: 13.0 MiB in 25 packages
[exit 0]
```

## `docker exec a324 curl --version`

```text
curl 8.23.0 (x86_64-alpine-linux-musl) libcurl/8.23.0 OpenSSL/3.5.9 zlib/1.3.2 brotli/1.2.1 zstd/1.6.0 c-ares/1.34.9 libidn2/2.3.8 libpsl/0.21.5 nghttp2/1.70.0
Release-Date: 2026-10-14
Protocols: dict file ftp ftps gopher gophers http https imap imaps ipfs ipns mqtt mqtts pop3 pop3s rtsp smtp smtps telnet tftp ws wss
Features: alt-svc AsynchDNS brotli HSTS HTTP2 HTTPS-proxy IDN IPv6 Largefile libz PSL SSL threadsafe UnixSockets zstd
[exit 0]
```

## `docker exec ared7 apk add curl`

```text
(1/8) Installing brotli-libs (1.2.1-r0)
(2/8) Installing c-ares (1.34.9-r0)
(3/8) Installing libunistring (1.4.1-r0)
(4/8) Installing libidn2 (2.3.8-r0)
(5/8) Installing nghttp2-libs (1.69.0-r0)
(6/8) Installing libpsl (0.21.5-r3)
(7/8) Installing libcurl (8.23.0-r0)
(8/8) Installing curl (8.23.0-r0)
Executing busybox-1.37.0-r30.trigger
OK: 16.4 MiB in 31 packages
[exit 0]
```

## `docker diff ared7`

```text
C /usr
C /usr/bin
A /usr/bin/curl
A /usr/bin/wcurl
C /usr/lib
A /usr/lib/libbrotlicommon.so.1.2.1
A /usr/lib/libnghttp2.so.14
A /usr/lib/libpsl.so.5
A /usr/lib/libidn2.so.0
A /usr/lib/libbrotlidec.so.1
A /usr/lib/libbrotlidec.so.1.2.1
A /usr/lib/libcares.so.2
A /usr/lib/libpsl.so.5.3.5
A /usr/lib/libcares.so.2.19.8
A /usr/lib/libcurl.so.4.8.0
A /usr/lib/libbrotlienc.so.1.2.1
A /usr/lib/libnghttp2.so.14.29.4
A /usr/lib/libunistring.so.5
A /usr/lib/libbrotlicommon.so.1
A /usr/lib/libbrotlienc.so.1
A /usr/lib/libcurl.so.4
A /usr/lib/libidn2.so.0.4.0
A /usr/lib/libunistring.so.5.2.1
C /etc
C /etc/apk
C /etc/apk/world
C /var
C /var/log
C /var/log/apk.log
C /var/cache
C /var/cache/apk
A /var/cache/apk/APKINDEX.3ebb674c.tar.gz
A /var/cache/apk/APKINDEX.ab19bef5.tar.gz
C /lib
C /lib/apk
C /lib/apk/db
C /lib/apk/db/installed
C /lib/apk/db/scripts.tar.gz
C /lib/apk/db/triggers
[exit 0]
```

## `docker exec ared7 apk add curl`

```text
OK: 16.4 MiB in 31 packages
[exit 0]
```

## `docker exec ared7 curl --version`

```text
curl 8.23.0 (x86_64-alpine-linux-musl) libcurl/8.23.0 OpenSSL/3.5.10 zlib/1.4 brotli/1.2.1 zstd/1.6.0 c-ares/1.34.9 libidn2/2.3.8 libpsl/0.21.5 nghttp2/1.69.0
Release-Date: 2026-10-14
Protocols: dict file ftp ftps gopher gophers http https imap imaps ipfs ipns mqtt mqtts pop3 pop3s rtsp smtp smtps telnet tftp ws wss
Features: alt-svc AsynchDNS brotli HSTS HTTP2 HTTPS-proxy IDN IPv6 Largefile libz PSL SSL threadsafe UnixSockets zstd
[exit 0]
```

## `docker exec apgsql apk add curl`

```text
(1/8) Installing brotli-libs (1.2.1-r0)
(2/8) Installing c-ares (1.34.9-r0)
(3/8) Installing libunistring (1.4.2-r0)
(4/8) Installing libidn2 (2.3.8-r0)
(5/8) Installing nghttp2-libs (1.71.0-r0)
(6/8) Installing libpsl (0.21.5-r3)
(7/8) Installing libcurl (8.24.0-r0)
(8/8) Installing curl (8.24.0-r0)
Executing busybox-1.38.0-r9.trigger
OK: 241.4 MiB in 53 packages
[exit 0]
```

## `docker diff apgsql`

```text
C /etc
C /etc/apk
C /etc/apk/world
C /lib
C /lib/apk
C /lib/apk/db
C /lib/apk/db/installed
C /lib/apk/db/scripts.tar.gz
C /lib/apk/db/triggers
C /var
C /var/cache
C /var/cache/apk
A /var/cache/apk/APKINDEX.65472242.tar.gz
A /var/cache/apk/APKINDEX.6473a856.tar.gz
C /var/log
C /var/log/apk.log
C /usr
C /usr/bin
A /usr/bin/curl
A /usr/bin/wcurl
C /usr/lib
A /usr/lib/libbrotlidec.so.1.2.1
A /usr/lib/libunistring.so.5
A /usr/lib/libcares.so.2
A /usr/lib/libcurl.so.4.8.0
A /usr/lib/libnghttp2.so.14
A /usr/lib/libbrotlicommon.so.1.2.1
A /usr/lib/libbrotlienc.so.1
A /usr/lib/libunistring.so.5.2.1
A /usr/lib/libpsl.so.5
A /usr/lib/libcurl.so.4
A /usr/lib/libbrotlicommon.so.1
A /usr/lib/libcares.so.2.19.8
A /usr/lib/libidn2.so.0
A /usr/lib/libbrotlienc.so.1.2.1
A /usr/lib/libbrotlidec.so.1
A /usr/lib/libnghttp2.so.14.30.0
A /usr/lib/libpsl.so.5.3.5
A /usr/lib/libidn2.so.0.4.0
[exit 0]
```

## `docker exec apgsql apk add curl`

```text
OK: 241.4 MiB in 53 packages
[exit 0]
```

## `docker exec apgsql curl --version`

```text
curl 8.24.0 (x86_64-alpine-linux-musl) libcurl/8.24.0 OpenSSL/3.5.10 zlib/1.4 brotli/1.2.1 zstd/1.6.0 c-ares/1.34.9 libidn2/2.3.8 libpsl/0.21.5 nghttp2/1.71.0
Release-Date: 2026-12-09
Protocols: dict file ftp ftps gopher gophers http https imap imaps ipfs ipns mqtt mqtts pop3 pop3s rtsp smtp smtps telnet tftp ws wss
Features: alt-svc AsynchDNS brotli HSTS HTTP2 HTTPS-proxy IDN IPv6 Largefile libz PSL SSL threadsafe UnixSockets zstd
[exit 0]
```

## `docker exec angx apk add curl`

```text
OK: 59.7 MiB in 72 packages
[exit 0]
```

## `docker diff angx`

```text
C /etc
C /etc/apk
C /etc/apk/world
C /var
C /var/cache
C /var/cache/apk
A /var/cache/apk/APKINDEX.630cb808.tar.gz
A /var/cache/apk/APKINDEX.9c5ff2cc.tar.gz
C /var/log
C /var/log/apk.log
C /lib
C /lib/apk
C /lib/apk/db
C /lib/apk/db/triggers
C /lib/apk/db/installed
C /lib/apk/db/scripts.tar.gz
[exit 0]
```

## `docker exec angx apk add curl`

```text
OK: 59.7 MiB in 72 packages
[exit 0]
```

## `docker exec angx curl --version`

```text
curl 8.23.0 (x86_64-alpine-linux-musl) libcurl/8.23.0 OpenSSL/3.5.10 zlib/1.3.2 brotli/1.2.1 zstd/1.6.0 c-ares/1.34.9 libidn2/2.3.8 libpsl/0.21.5 nghttp2/1.70.0
Release-Date: 2026-10-14
Protocols: dict file ftp ftps gopher gophers http https imap imaps ipfs ipns mqtt mqtts pop3 pop3s rtsp smtp smtps telnet tftp ws wss
Features: alt-svc AsynchDNS brotli HSTS HTTP2 HTTPS-proxy IDN IPv6 Largefile libz PSL SSL threadsafe UnixSockets zstd
[exit 0]
```

## `docker exec qa apk update`

```text
v3.25.1-136-g92e20496b4f [https://cdn.alpinelinux.org/v3.25/main]
v3.25.1-139-g3ecf92e631e [https://cdn.alpinelinux.org/v3.25/community]
OK: 28650 distinct packages available
[exit 0]
```

## `docker diff qa`

```text
C /lib
C /lib/apk
C /lib/apk/db
A /lib/apk/db/lock
C /var
C /var/cache
C /var/cache/apk
A /var/cache/apk/APKINDEX.6473a856.tar.gz
A /var/cache/apk/APKINDEX.65472242.tar.gz
C /var/log
A /var/log/apk.log
[exit 0]
```

## `docker exec qa apk add curl`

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
OK: 13.1 MiB in 25 packages
[exit 0]
```

## `docker exec qa curl http://hcweb`

```text
  % Total    % Received % Xferd  Average Speed  Time    Time    Time   Current
                                 Dload  Upload  Total   Spent   Left   Speed
  0      0   0      0   0      0      0      0                              0<!DOCTYPE html>
<html>
<head>
<title>Welcome to nginx!</title>
<style>
html { color-scheme: light dark; }
body { width: 35em; margin: 0 auto;
font-family: Tahoma, Verdana, Arial, sans-serif; }
</style>
</head>
<body>
<h1>Welcome to nginx!</h1>
<p>If you see this page, nginx is successfully installed and working.
Further configuration is required for the web server, reverse proxy,
API gateway, load balancer, content cache, or other features.</p>

<p>For online documentation and support please refer to
<a href="https://nginx.org/">nginx.org</a>.<br/>
To engage with the community please visit
<a href="https://community.nginx.org/">community.nginx.org</a>.<br/>
For enterprise grade support, professional services, additional
security features and capabilities please refer to
<a href="https://f5.com/nginx">f5.com/nginx</a>.</p>

<p><em>Thank you for using nginx.</em></p>
</body>
</html>
100    896 100    896   0      0  17945      0                              0
[exit 0]
```

## `docker exec qa curl -s http://hcweb/nope`

```text
<html>
<head><title>404 Not Found</title></head>
<body>
<center><h1>404 Not Found</h1></center>
<hr><center>nginx/1.31.11</center>
</body>
</html>
[exit 0]
```

## `docker exec qa curl -I http://hcweb`

```text
  % Total    % Received % Xferd  Average Speed  Time    Time    Time   Current
                                 Dload  Upload  Total   Spent   Left   Speed
  0    896   0      0   0      0      0      0                              0
HTTP/1.1 200 OK
Server: nginx/1.31.11
Date: Tue, 29 Dec 2026 19:31:31 GMT
Content-Type: text/html
Content-Length: 896
Last-Modified: Wed, 02 Dec 2026 18:21:47 GMT
Connection: keep-alive
ETag: "6b1061bb-380"
Accept-Ranges: bytes

[exit 0]
```

## `docker exec qa curl http://localhost`

```text
curl: (7) Failed to connect to localhost:80 after 1 ms: Could not connect to server
[exit 7]
```

## `docker exec qa curl http://nosuch`

```text
curl: (6) Could not resolve host: nosuch (Domain name not found)
[exit 6]
```

## `docker exec qa curl http://hcweb:81`

```text
curl: (7) Failed to connect to hcweb:81 after 17 ms: Could not connect to server
[exit 7]
```

## `docker exec -it qa curl http://hcweb`

```text
<!DOCTYPE html>
<html>
<head>
<title>Welcome to nginx!</title>
<style>
html { color-scheme: light dark; }
body { width: 35em; margin: 0 auto;
font-family: Tahoma, Verdana, Arial, sans-serif; }
</style>
</head>
<body>
<h1>Welcome to nginx!</h1>
<p>If you see this page, nginx is successfully installed and working.
Further configuration is required for the web server, reverse proxy,
API gateway, load balancer, content cache, or other features.</p>

<p>For online documentation and support please refer to
<a href="https://nginx.org/">nginx.org</a>.<br/>
To engage with the community please visit
<a href="https://community.nginx.org/">community.nginx.org</a>.<br/>
For enterprise grade support, professional services, additional
security features and capabilities please refer to
<a href="https://f5.com/nginx">f5.com/nginx</a>.</p>

<p><em>Thank you for using nginx.</em></p>
</body>
</html>
[exit 0]
```

## `docker exec -it qa curl http://localhost`

```text
curl: (7) Failed to connect to localhost:80 after 0 ms: Could not connect to server
[exit 7]
```

## `docker exec -it qa curl http://nosuch`

```text
curl: (6) Could not resolve host: nosuch (Domain name not found)
[exit 6]
```

## `docker exec -it qa apk add nosuchpkg`

```text
ERROR: unable to select packages:
  nosuchpkg (no such package):
    required by: world[nosuchpkg]
[exit 1]
```

## `docker exec qa apk add curl git`

```text
(1/4) Installing libexpat (2.11.0-r0)
(2/4) Installing pcre2 (10.49-r0)
(3/4) Installing git (2.56.1-r0)
(4/4) Installing git-init-template (2.56.1-r0)
Executing busybox-1.38.0-r9.trigger
OK: 21.1 MiB in 29 packages
[exit 0]
```

## `docker exec qa apk add --update curl`

```text
OK: 21.1 MiB in 29 packages
[exit 0]
```

## `docker exec qa apk --version`

```text
apk-tools 3.0.12-r0, compiled for x86_64.
[exit 0]
```

## `docker exec q324 apk update`

```text
v3.24.4-422-g95bf8a97423 [https://dl-cdn.alpinelinux.org/alpine/v3.24/main]
v3.24.4-424-g6ba43891740 [https://dl-cdn.alpinelinux.org/alpine/v3.24/community]
OK: 28682 distinct packages available
[exit 0]
```

## `docker diff q324`

```text
C /lib
C /lib/apk
C /lib/apk/db
A /lib/apk/db/lock
C /var
C /var/cache
C /var/cache/apk
A /var/cache/apk/APKINDEX.9c5ff2cc.tar.gz
A /var/cache/apk/APKINDEX.630cb808.tar.gz
C /var/log
A /var/log/apk.log
[exit 0]
```

## `docker exec q324 apk add curl`

```text
(1/9) Installing brotli-libs (1.2.1-r0)
(2/9) Installing c-ares (1.34.9-r0)
(3/9) Installing libunistring (1.4.2-r0)
(4/9) Installing libidn2 (2.3.8-r0)
(5/9) Installing nghttp2-libs (1.70.0-r0)
(6/9) Installing libpsl (0.21.5-r3)
(7/9) Installing zstd-libs (1.6.0-r1)
(8/9) Installing libcurl (8.23.0-r0)
(9/9) Installing curl (8.23.0-r0)
Executing busybox-1.37.0-r31.trigger
OK: 13.0 MiB in 25 packages
[exit 0]
```

## `docker exec q324 curl http://hcweb`

```text
  % Total    % Received % Xferd  Average Speed  Time    Time    Time   Current
                                 Dload  Upload  Total   Spent   Left   Speed
  0      0   0      0   0      0      0      0                              0<!DOCTYPE html>
<html>
<head>
<title>Welcome to nginx!</title>
<style>
html { color-scheme: light dark; }
body { width: 35em; margin: 0 auto;
font-family: Tahoma, Verdana, Arial, sans-serif; }
</style>
</head>
<body>
<h1>Welcome to nginx!</h1>
<p>If you see this page, nginx is successfully installed and working.
Further configuration is required for the web server, reverse proxy,
API gateway, load balancer, content cache, or other features.</p>

<p>For online documentation and support please refer to
<a href="https://nginx.org/">nginx.org</a>.<br/>
To engage with the community please visit
<a href="https://community.nginx.org/">community.nginx.org</a>.<br/>
For enterprise grade support, professional services, additional
security features and capabilities please refer to
<a href="https://f5.com/nginx">f5.com/nginx</a>.</p>

<p><em>Thank you for using nginx.</em></p>
</body>
</html>
100    896 100    896   0      0  31955      0                              0
[exit 0]
```

## `docker exec q324 curl -s http://hcweb/nope`

```text
<html>
<head><title>404 Not Found</title></head>
<body>
<center><h1>404 Not Found</h1></center>
<hr><center>nginx/1.31.11</center>
</body>
</html>
[exit 0]
```

## `docker exec q324 curl -I http://hcweb`

```text
  % Total    % Received % Xferd  Average Speed  Time    Time    Time   Current
                                 Dload  Upload  Total   Spent   Left   Speed
  0      0   0      0   0      0      0      0                              0HTTP/1.1 200 OK
  0    896   0      0   0      0      0      0                              0
Server: nginx/1.31.11
Date: Tue, 29 Dec 2026 19:33:06 GMT
Content-Type: text/html
Content-Length: 896
Last-Modified: Wed, 02 Dec 2026 18:21:47 GMT
Connection: keep-alive
ETag: "6b1061bb-380"
Accept-Ranges: bytes

[exit 0]
```

## `docker exec q324 curl http://localhost`

```text
curl: (7) Failed to connect to localhost:80 after 7 ms: Could not connect to server
[exit 7]
```

## `docker exec q324 curl http://nosuch`

```text
curl: (6) Could not resolve host: nosuch (Domain name not found)
[exit 6]
```

## `docker exec q324 curl http://hcweb:81`

```text
curl: (7) Failed to connect to hcweb:81 after 7 ms: Could not connect to server
[exit 7]
```

## `docker exec -it q324 curl http://hcweb`

```text
<!DOCTYPE html>
<html>
<head>
<title>Welcome to nginx!</title>
<style>
html { color-scheme: light dark; }
body { width: 35em; margin: 0 auto;
font-family: Tahoma, Verdana, Arial, sans-serif; }
</style>
</head>
<body>
<h1>Welcome to nginx!</h1>
<p>If you see this page, nginx is successfully installed and working.
Further configuration is required for the web server, reverse proxy,
API gateway, load balancer, content cache, or other features.</p>

<p>For online documentation and support please refer to
<a href="https://nginx.org/">nginx.org</a>.<br/>
To engage with the community please visit
<a href="https://community.nginx.org/">community.nginx.org</a>.<br/>
For enterprise grade support, professional services, additional
security features and capabilities please refer to
<a href="https://f5.com/nginx">f5.com/nginx</a>.</p>

<p><em>Thank you for using nginx.</em></p>
</body>
</html>
[exit 0]
```

## `docker exec -it q324 curl http://localhost`

```text
curl: (7) Failed to connect to localhost:80 after 0 ms: Could not connect to server
[exit 7]
```

## `docker exec -it q324 curl http://nosuch`

```text
curl: (6) Could not resolve host: nosuch (Domain name not found)
[exit 6]
```

## `docker exec qrd apk update`

```text
v3.23.8-225-gca4b0e0d745 [https://dl-cdn.alpinelinux.org/alpine/v3.23/main]
v3.23.8-224-g4639a5bfe5b [https://dl-cdn.alpinelinux.org/alpine/v3.23/community]
OK: 27593 distinct packages available
[exit 0]
```

## `docker diff qrd`

```text
C /var
C /var/log
C /var/log/apk.log
C /var/cache
C /var/cache/apk
A /var/cache/apk/APKINDEX.ab19bef5.tar.gz
A /var/cache/apk/APKINDEX.3ebb674c.tar.gz
[exit 0]
```

## `docker exec qrd apk add curl`

```text
(1/8) Installing brotli-libs (1.2.1-r0)
(2/8) Installing c-ares (1.34.9-r0)
(3/8) Installing libunistring (1.4.1-r0)
(4/8) Installing libidn2 (2.3.8-r0)
(5/8) Installing nghttp2-libs (1.69.0-r0)
(6/8) Installing libpsl (0.21.5-r3)
(7/8) Installing libcurl (8.23.0-r0)
(8/8) Installing curl (8.23.0-r0)
Executing busybox-1.37.0-r30.trigger
OK: 16.4 MiB in 31 packages
[exit 0]
```

## `docker exec qrd curl http://hcweb`

```text
<!DOCTYPE html>
<html>
<head>
<title>Welcome to nginx!</title>
<style>
html { color-scheme: light dark; }
body { width: 35em; margin: 0 auto;
font-family: Tahoma, Verdana, Arial, sans-serif; }
</style>
</head>
<body>
<h1>Welcome to nginx!</h1>
<p>If you see this page, nginx is successfully installed and working.
Further configuration is required for the web server, reverse proxy,
API gateway, load balancer, content cache, or other features.</p>

<p>For online documentation and support please refer to
<a href="https://nginx.org/">nginx.org</a>.<br/>
To engage with the community please visit
<a href="https://community.nginx.org/">community.nginx.org</a>.<br/>
For enterprise grade support, professional services, additional
security features and capabilities please refer to
<a href="https://f5.com/nginx">f5.com/nginx</a>.</p>

<p><em>Thank you for using nginx.</em></p>
</body>
</html>
  % Total    % Received % Xferd  Average Speed  Time    Time    Time   Current
                                 Dload  Upload  Total   Spent   Left   Speed
100    896 100    896   0      0  17319      0                              0
[exit 0]
```

## `docker exec qrd curl -s http://hcweb/nope`

```text
<html>
<head><title>404 Not Found</title></head>
<body>
<center><h1>404 Not Found</h1></center>
<hr><center>nginx/1.31.11</center>
</body>
</html>
[exit 0]
```

## `docker exec qrd curl -I http://hcweb`

```text
  % Total    % Received % Xferd  Average Speed  Time    Time    Time   Current
                                 Dload  Upload  Total   Spent   Left   Speed
  0      0   0      0   0      0      0      0                              0HTTP/1.1 200 OK
  0    896   0      0   0      0      0      0                              0
Server: nginx/1.31.11
Date: Tue, 29 Dec 2026 19:34:01 GMT
Content-Type: text/html
Content-Length: 896
Last-Modified: Wed, 02 Dec 2026 18:21:47 GMT
Connection: keep-alive
ETag: "6b1061bb-380"
Accept-Ranges: bytes

[exit 0]
```

## `docker exec qrd curl http://localhost`

```text
curl: (7) Failed to connect to localhost:80 after 5 ms: Could not connect to server
[exit 7]
```

## `docker exec qrd curl http://nosuch`

```text
curl: (6) Could not resolve host: nosuch (Domain name not found)
[exit 6]
```

## `docker exec qrd curl http://hcweb:81`

```text
curl: (7) Failed to connect to hcweb:81 after 7 ms: Could not connect to server
[exit 7]
```

## `docker exec -it qrd curl http://hcweb`

```text
<!DOCTYPE html>
<html>
<head>
<title>Welcome to nginx!</title>
<style>
html { color-scheme: light dark; }
body { width: 35em; margin: 0 auto;
font-family: Tahoma, Verdana, Arial, sans-serif; }
</style>
</head>
<body>
<h1>Welcome to nginx!</h1>
<p>If you see this page, nginx is successfully installed and working.
Further configuration is required for the web server, reverse proxy,
API gateway, load balancer, content cache, or other features.</p>

<p>For online documentation and support please refer to
<a href="https://nginx.org/">nginx.org</a>.<br/>
To engage with the community please visit
<a href="https://community.nginx.org/">community.nginx.org</a>.<br/>
For enterprise grade support, professional services, additional
security features and capabilities please refer to
<a href="https://f5.com/nginx">f5.com/nginx</a>.</p>

<p><em>Thank you for using nginx.</em></p>
</body>
</html>
[exit 0]
```

## `docker exec -it qrd curl http://localhost`

```text
curl: (7) Failed to connect to localhost:80 after 0 ms: Could not connect to server
[exit 7]
```

## `docker exec -it qrd curl http://nosuch`

```text
curl: (6) Could not resolve host: nosuch (Domain name not found)
[exit 6]
```

## `docker exec qpg apk update`

```text
v3.25.1-136-g92e20496b4f [https://cdn.alpinelinux.org/v3.25/main]
v3.25.1-139-g3ecf92e631e [https://cdn.alpinelinux.org/v3.25/community]
OK: 28652 distinct packages available
[exit 0]
```

## `docker diff qpg`

```text
C /var
C /var/log
C /var/log/apk.log
C /var/cache
C /var/cache/apk
A /var/cache/apk/APKINDEX.6473a856.tar.gz
A /var/cache/apk/APKINDEX.65472242.tar.gz
[exit 0]
```

## `docker exec qpg apk add curl`

```text
(1/8) Installing brotli-libs (1.2.1-r0)
(2/8) Installing c-ares (1.34.9-r0)
(3/8) Installing libunistring (1.4.2-r0)
(4/8) Installing libidn2 (2.3.8-r0)
(5/8) Installing nghttp2-libs (1.71.0-r0)
(6/8) Installing libpsl (0.21.5-r3)
(7/8) Installing libcurl (8.24.0-r0)
(8/8) Installing curl (8.24.0-r0)
Executing busybox-1.38.0-r9.trigger
OK: 241.4 MiB in 53 packages
[exit 0]
```

## `docker exec qpg curl http://hcweb`

```text
  % Total    % Received % Xferd  Average Speed  Time    Time    Time   Current
                                 Dload  Upload  Total   Spent   Left   Speed
  0      0   0      0   0      0      0      0                              0<!DOCTYPE html>
<html>
<head>
<title>Welcome to nginx!</title>
<style>
html { color-scheme: light dark; }
body { width: 35em; margin: 0 auto;
font-family: Tahoma, Verdana, Arial, sans-serif; }
</style>
</head>
<body>
<h1>Welcome to nginx!</h1>
<p>If you see this page, nginx is successfully installed and working.
Further configuration is required for the web server, reverse proxy,
API gateway, load balancer, content cache, or other features.</p>

<p>For online documentation and support please refer to
<a href="https://nginx.org/">nginx.org</a>.<br/>
To engage with the community please visit
<a href="https://community.nginx.org/">community.nginx.org</a>.<br/>
For enterprise grade support, professional services, additional
security features and capabilities please refer to
<a href="https://f5.com/nginx">f5.com/nginx</a>.</p>

<p><em>Thank you for using nginx.</em></p>
</body>
</html>
100    896 100    896   0      0   5443      0                              0
[exit 0]
```

## `docker exec qpg curl -s http://hcweb/nope`

```text
<html>
<head><title>404 Not Found</title></head>
<body>
<center><h1>404 Not Found</h1></center>
<hr><center>nginx/1.31.11</center>
</body>
</html>
[exit 0]
```

## `docker exec qpg curl -I http://hcweb`

```text
  % Total    % Received % Xferd  Average Speed  Time    Time    Time   Current
                                 Dload  Upload  Total   Spent   Left   Speed
  0      0   0      0   0      0      0      0                              0HTTP/1.1 200 OK
Server: nginx/1.31.11
Date: Tue, 29 Dec 2026 19:34:53 GMT
Content-Type: text/html
Content-Length: 896
Last-Modified: Wed, 02 Dec 2026 18:21:47 GMT
Connection: keep-alive
ETag: "6b1061bb-380"
Accept-Ranges: bytes

  0    896   0      0   0      0      0      0                              0
[exit 0]
```

## `docker exec qpg curl http://localhost`

```text
curl: (7) Failed to connect to localhost:80 after 0 ms: Could not connect to server
[exit 7]
```

## `docker exec qpg curl http://nosuch`

```text
curl: (6) Could not resolve host: nosuch (Domain name not found)
[exit 6]
```

## `docker exec qpg curl http://hcweb:81`

```text
curl: (7) Failed to connect to hcweb:81 after 13 ms: Could not connect to server
[exit 7]
```

## `docker exec -it qpg curl http://hcweb`

```text
<!DOCTYPE html>
<html>
<head>
<title>Welcome to nginx!</title>
<style>
html { color-scheme: light dark; }
body { width: 35em; margin: 0 auto;
font-family: Tahoma, Verdana, Arial, sans-serif; }
</style>
</head>
<body>
<h1>Welcome to nginx!</h1>
<p>If you see this page, nginx is successfully installed and working.
Further configuration is required for the web server, reverse proxy,
API gateway, load balancer, content cache, or other features.</p>

<p>For online documentation and support please refer to
<a href="https://nginx.org/">nginx.org</a>.<br/>
To engage with the community please visit
<a href="https://community.nginx.org/">community.nginx.org</a>.<br/>
For enterprise grade support, professional services, additional
security features and capabilities please refer to
<a href="https://f5.com/nginx">f5.com/nginx</a>.</p>

<p><em>Thank you for using nginx.</em></p>
</body>
</html>
[exit 0]
```

## `docker exec -it qpg curl http://localhost`

```text
curl: (7) Failed to connect to localhost:80 after 17 ms: Could not connect to server
[exit 7]
```

## `docker exec sng apk update`

```text
v3.24.4-422-g95bf8a97423 [https://dl-cdn.alpinelinux.org/alpine/v3.24/main]
v3.24.4-424-g6ba43891740 [https://dl-cdn.alpinelinux.org/alpine/v3.24/community]
OK: 28686 distinct packages available
[exit 0]
```

## `docker diff sng`

```text
C /var
C /var/cache
C /var/cache/apk
A /var/cache/apk/APKINDEX.630cb808.tar.gz
A /var/cache/apk/APKINDEX.9c5ff2cc.tar.gz
C /var/log
C /var/log/apk.log
[exit 0]
```

## `docker exec sng apk add curl`

```text
OK: 59.7 MiB in 72 packages
[exit 0]
```

## `docker exec -it sng apk add curl`

```text
OK: 59.7 MiB in 72 packages
[exit 0]
```

## `docker diff sng`

```text
C /var
C /var/cache
C /var/cache/apk
A /var/cache/apk/APKINDEX.630cb808.tar.gz
A /var/cache/apk/APKINDEX.9c5ff2cc.tar.gz
C /var/log
C /var/log/apk.log
C /lib
C /lib/apk
C /lib/apk/db
C /lib/apk/db/installed
C /lib/apk/db/scripts.tar.gz
C /lib/apk/db/triggers
C /etc
C /etc/apk
C /etc/apk/world
[exit 0]
```

## `docker exec sng curl http://localhost`

```text
curl: (7) Failed to connect to localhost:80 after 0 ms: Could not connect to server
[exit 7]
```

## `docker exec sng curl http://nosuch`

```text
curl: (6) Could not resolve host: nosuch (Domain name not found)
[exit 6]
```

## `docker exec -it sbr apk update`

```text
v3.25.1-136-g92e20496b4f [https://cdn.alpinelinux.org/v3.25/main]
v3.25.1-139-g3ecf92e631e [https://cdn.alpinelinux.org/v3.25/community]
OK: 28650 distinct packages available
[exit 0]
```

## `docker exec -it sbr apk add curl`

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
OK: 13.1 MiB in 25 packages
[exit 0]
```

## `docker exec sbr curl http://nosuch`

```text
curl: (6) Could not resolve host: nosuch (Domain name not found)
[exit 6]
```

## `docker exec sbr curl http://localhost`

```text
curl: (7) Failed to connect to localhost:80 after 0 ms: Could not connect to server
[exit 7]
```

## `docker exec sbr curl --version`

```text
curl 8.24.0 (x86_64-alpine-linux-musl) libcurl/8.24.0 OpenSSL/3.5.10 zlib/1.4 brotli/1.2.1 zstd/1.6.0 c-ares/1.34.9 libidn2/2.3.8 libpsl/0.21.5 nghttp2/1.71.0
Release-Date: 2026-12-09
Protocols: dict file ftp ftps gopher gophers http https imap imaps ipfs ipns mqtt mqtts pop3 pop3s rtsp smtp smtps telnet tftp ws wss
Features: alt-svc AsynchDNS brotli HSTS HTTP2 HTTPS-proxy IDN IPv6 Largefile libz PSL SSL threadsafe UnixSockets zstd
[exit 0]
```

## `docker run --rm alpine curl --version`

```text
docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "curl": executable file not found in $PATH

Run 'docker run --help' for more information
[exit 127]
```

## `docker exec sub ping -c 2 hdweb`

```text
PING hdweb (172.19.0.2) 56(84) bytes of data.
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=1 ttl=64 time=0.684 ms
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=2 ttl=64 time=0.116 ms

--- hdweb ping statistics ---
2 packets transmitted, 2 received, 0% packet loss, time 1054ms
rtt min/avg/max/mdev = 0.116/0.400/0.684/0.284 ms
[exit 0]
```

## `docker exec sub ping -c 1 localhost`

```text
PING localhost (127.0.0.1) 56(84) bytes of data.
64 bytes from localhost (127.0.0.1): icmp_seq=1 ttl=64 time=1.23 ms

--- localhost ping statistics ---
1 packets transmitted, 1 received, 0% packet loss, time 0ms
rtt min/avg/max/mdev = 1.228/1.228/1.228/0.000 ms
[exit 0]
```

## `docker exec sub ping -c 1 127.0.0.1`

```text
PING 127.0.0.1 (127.0.0.1) 56(84) bytes of data.
64 bytes from 127.0.0.1: icmp_seq=1 ttl=64 time=0.075 ms

--- 127.0.0.1 ping statistics ---
1 packets transmitted, 1 received, 0% packet loss, time 0ms
rtt min/avg/max/mdev = 0.075/0.075/0.075/0.000 ms
[exit 0]
```

## `docker exec sub ping -c 1 nosuch`

```text
ping: nosuch: Name or service not known
[exit 2]
```

## `docker exec sub ping`

```text
ping: usage error: Destination address required
[exit 2]
```

## `docker exec sub ping -V`

```text
ping from iputils 20250605
libcap: yes, IDN: yes, NLS: no, error.h: yes, getrandom(): yes, __fpending(): yes
[exit 0]
```

## `docker exec sub ping -c 1 10.99.99.99`

```text
PING 10.99.99.99 (10.99.99.99) 56(84) bytes of data.

--- 10.99.99.99 ping statistics ---
1 packets transmitted, 0 received, 100% packet loss, time 0ms
[exit 1]
```

## `docker exec sub curl --version`

```text
curl 8.18.0 (x86_64-pc-linux-gnu) libcurl/8.18.0 OpenSSL/3.5.5 zlib/1.3.1 brotli/1.2.0 zstd/1.5.7 libidn2/2.3.8 libpsl/0.21.2 libssh2/1.11.1 nghttp2/1.68.0 librtmp/2.3 mit-krb5/1.22.1 OpenLDAP/2.6.13
Release-Date: 2026-01-07, security patched: 8.18.0-1ubuntu2.9
Protocols: dict file ftp ftps gopher gophers http https imap imaps ipfs ipns ldap ldaps mqtt pop3 pop3s rtmp rtsp scp sftp smb smbs smtp smtps telnet tftp ws wss
Features: alt-svc AsynchDNS brotli GSS-API HSTS HTTP2 HTTPS-proxy IDN IPv6 Kerberos Largefile libz NTLM PSL SPNEGO SSL threadsafe TLS-SRP UnixSockets zstd
[exit 0]
```

## `docker exec sub curl http://hdweb`

```text
  % Total    % Received % Xferd  Average Speed  Time    Time    Time   Current
                                 Dload  Upload  Total   Spent   Left   Speed
100    896 100    896   0      0   4500      0                              0
<!DOCTYPE html>
<html>
<head>
<title>Welcome to nginx!</title>
<style>
html { color-scheme: light dark; }
body { width: 35em; margin: 0 auto;
font-family: Tahoma, Verdana, Arial, sans-serif; }
</style>
</head>
<body>
<h1>Welcome to nginx!</h1>
<p>If you see this page, nginx is successfully installed and working.
Further configuration is required for the web server, reverse proxy,
API gateway, load balancer, content cache, or other features.</p>

<p>For online documentation and support please refer to
<a href="https://nginx.org/">nginx.org</a>.<br/>
To engage with the community please visit
<a href="https://community.nginx.org/">community.nginx.org</a>.<br/>
For enterprise grade support, professional services, additional
security features and capabilities please refer to
<a href="https://f5.com/nginx">f5.com/nginx</a>.</p>

<p><em>Thank you for using nginx.</em></p>
</body>
</html>
[exit 0]
```

## `docker exec sub curl -s http://hdweb/nope`

```text
<html>
<head><title>404 Not Found</title></head>
<body>
<center><h1>404 Not Found</h1></center>
<hr><center>nginx/1.31.11</center>
</body>
</html>
[exit 0]
```

## `docker exec sub curl http://localhost`

```text
  % Total    % Received % Xferd  Average Speed  Time    Time    Time   Current
                                 Dload  Upload  Total   Spent   Left   Speed
  0      0   0      0   0      0      0      0                              0
curl: (7) Failed to connect to localhost port 80 after 14 ms: Could not connect to server
[exit 7]
```

## `docker exec sub curl http://nosuch`

```text
  % Total    % Received % Xferd  Average Speed  Time    Time    Time   Current
                                 Dload  Upload  Total   Spent   Left   Speed
  0      0   0      0   0      0      0      0           00:03              0curl: (6) Could not resolve host: nosuch
[exit 6]
```

## `docker exec sub curl http://hdweb:81`

```text
  % Total    % Received % Xferd  Average Speed  Time    Time    Time   Current
                                 Dload  Upload  Total   Spent   Left   Speed
  0      0   0      0   0      0      0      0                              0
curl: (7) Failed to connect to hdweb port 81 after 18 ms: Could not connect to server
[exit 7]
```

## `docker exec sub curl`

```text
curl: try 'curl --help' or 'curl --manual' for more information
[exit 2]
```

## `docker exec sub sh -c "which curl ping"`

```text
/usr/bin/curl
/usr/bin/ping
[exit 0]
```

## `docker exec -it sub ping -c 2 hdweb`

```text
PING hdweb (172.19.0.2) 56(84) bytes of data.
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=1 ttl=64 time=0.328 ms
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=2 ttl=64 time=0.148 ms

--- hdweb ping statistics ---
2 packets transmitted, 2 received, 0% packet loss, time 1057ms
rtt min/avg/max/mdev = 0.148/0.238/0.328/0.090 ms
[exit 0]
```

## `docker exec -it sub curl http://nosuch`

```text
curl: (6) Could not resolve host: nosuch
[exit 6]
```

## `docker exec -it sub curl http://localhost`

```text
curl: (7) Failed to connect to localhost port 80 after 0 ms: Could not connect to server
[exit 7]
```

## `docker exec -it sub ping hdweb`

```text
PING hdweb (172.19.0.2) 56(84) bytes of data.
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=1 ttl=64 time=0.644 ms
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=2 ttl=64 time=0.135 ms
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=3 ttl=64 time=0.165 ms
^C
--- hdweb ping statistics ---
3 packets transmitted, 3 received, 0% packet loss, time 2139ms
rtt min/avg/max/mdev = 0.135/0.314/0.644/0.233 ms
[exit 0]
```

## `docker exec suo ping -c 2 hdweb`

```text
PING hdweb (172.19.0.2) 56(84) bytes of data.
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=1 ttl=64 time=11.5 ms
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=2 ttl=64 time=0.126 ms

--- hdweb ping statistics ---
2 packets transmitted, 2 received, 0% packet loss, time 1074ms
rtt min/avg/max/mdev = 0.126/5.800/11.474/5.674 ms
[exit 0]
```

## `docker exec suo ping -c 1 localhost`

```text
PING localhost (127.0.0.1) 56(84) bytes of data.
64 bytes from localhost (127.0.0.1): icmp_seq=1 ttl=64 time=1.54 ms

--- localhost ping statistics ---
1 packets transmitted, 1 received, 0% packet loss, time 0ms
rtt min/avg/max/mdev = 1.535/1.535/1.535/0.000 ms
[exit 0]
```

## `docker exec suo ping -c 1 127.0.0.1`

```text
PING 127.0.0.1 (127.0.0.1) 56(84) bytes of data.
64 bytes from 127.0.0.1: icmp_seq=1 ttl=64 time=0.074 ms

--- 127.0.0.1 ping statistics ---
1 packets transmitted, 1 received, 0% packet loss, time 0ms
rtt min/avg/max/mdev = 0.074/0.074/0.074/0.000 ms
[exit 0]
```

## `docker exec suo ping -c 1 nosuch`

```text
ping: nosuch: Name or service not known
[exit 2]
```

## `docker exec suo ping`

```text
ping: usage error: Destination address required
[exit 1]
```

## `docker exec suo ping -V`

```text
ping from iputils 20240117
libcap: yes, IDN: yes, NLS: no, error.h: yes, getrandom(): yes, __fpending(): yes
[exit 0]
```

## `docker exec suo ping -c 1 hdweb`

```text
PING hdweb (172.19.0.2) 56(84) bytes of data.
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=1 ttl=64 time=0.387 ms

--- hdweb ping statistics ---
1 packets transmitted, 1 received, 0% packet loss, time 0ms
rtt min/avg/max/mdev = 0.387/0.387/0.387/0.000 ms
[exit 0]
```

## `docker exec suo curl --version`

```text
curl 8.5.0 (x86_64-pc-linux-gnu) libcurl/8.5.0 OpenSSL/3.0.13 zlib/1.3 brotli/1.1.0 zstd/1.5.5 libidn2/2.3.7 libpsl/0.21.2 (+libidn2/2.3.7) libssh/0.10.6/openssl/zlib nghttp2/1.59.0 librtmp/2.3 OpenLDAP/2.6.10
Release-Date: 2023-12-06, security patched: 8.5.0-2ubuntu10.18
Protocols: dict file ftp ftps gopher gophers http https imap imaps ldap ldaps mqtt pop3 pop3s rtmp rtsp scp sftp smb smbs smtp smtps telnet tftp
Features: alt-svc AsynchDNS brotli GSS-API HSTS HTTP2 HTTPS-proxy IDN IPv6 Kerberos Largefile libz NTLM PSL SPNEGO SSL threadsafe TLS-SRP UnixSockets zstd
[exit 0]
```

## `docker exec suo curl http://hdweb`

```text
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed
100   896  100   896    0     0  29337      0 --:--:-- --:--:-- --:--:-- 29866
<!DOCTYPE html>
<html>
<head>
<title>Welcome to nginx!</title>
<style>
html { color-scheme: light dark; }
body { width: 35em; margin: 0 auto;
font-family: Tahoma, Verdana, Arial, sans-serif; }
</style>
</head>
<body>
<h1>Welcome to nginx!</h1>
<p>If you see this page, nginx is successfully installed and working.
Further configuration is required for the web server, reverse proxy,
API gateway, load balancer, content cache, or other features.</p>

<p>For online documentation and support please refer to
<a href="https://nginx.org/">nginx.org</a>.<br/>
To engage with the community please visit
<a href="https://community.nginx.org/">community.nginx.org</a>.<br/>
For enterprise grade support, professional services, additional
security features and capabilities please refer to
<a href="https://f5.com/nginx">f5.com/nginx</a>.</p>

<p><em>Thank you for using nginx.</em></p>
</body>
</html>
[exit 0]
```

## `docker exec suo curl -s http://hdweb/nope`

```text
<html>
<head><title>404 Not Found</title></head>
<body>
<center><h1>404 Not Found</h1></center>
<hr><center>nginx/1.31.11</center>
</body>
</html>
[exit 0]
```

## `docker exec suo curl http://localhost`

```text
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed
  0     0    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0
curl: (7) Failed to connect to localhost port 80 after 10 ms: Couldn't connect to server
[exit 7]
```

## `docker exec suo curl http://nosuch`

```text
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed
  0     0    0     0    0     0      0      0 --:--:--  0:00:02 --:--:--     0curl: (6) Could not resolve host: nosuch
[exit 6]
```

## `docker exec suo curl http://hdweb:81`

```text
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed
  0     0    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0
curl: (7) Failed to connect to hdweb port 81 after 8 ms: Couldn't connect to server
[exit 7]
```

## `docker exec suo curl`

```text
curl: try 'curl --help' or 'curl --manual' for more information
[exit 2]
```

## `docker exec suo sh -c "which curl ping"`

```text
/usr/bin/curl
/usr/bin/ping
[exit 0]
```

## `docker exec -it suo ping -c 2 hdweb`

```text
PING hdweb (172.19.0.2) 56(84) bytes of data.
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=1 ttl=64 time=0.392 ms
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=2 ttl=64 time=0.117 ms

--- hdweb ping statistics ---
2 packets transmitted, 2 received, 0% packet loss, time 1059ms
rtt min/avg/max/mdev = 0.117/0.254/0.392/0.137 ms
[exit 0]
```

## `docker exec -it suo curl http://nosuch`

```text
curl: (6) Could not resolve host: nosuch
[exit 6]
```

## `docker exec -it suo curl http://localhost`

```text
curl: (7) Failed to connect to localhost port 80 after 18 ms: Couldn't connect to server
[exit 7]
```

## `docker exec -it suo ping hdweb`

```text
PING hdweb (172.19.0.2) 56(84) bytes of data.
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=1 ttl=64 time=22.8 ms
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=2 ttl=64 time=0.124 ms
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=3 ttl=64 time=0.223 ms
^C
--- hdweb ping statistics ---
3 packets transmitted, 3 received, 0% packet loss, time 2150ms
rtt min/avg/max/mdev = 0.124/7.728/22.838/10.684 ms
[exit 0]
```

## `docker exec srd ping -c 2 hdweb`

```text
PING hdweb (172.19.0.2) 56(84) bytes of data.
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=1 ttl=64 time=1.53 ms
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=2 ttl=64 time=0.138 ms

--- hdweb ping statistics ---
2 packets transmitted, 2 received, 0% packet loss, time 1062ms
rtt min/avg/max/mdev = 0.138/0.832/1.526/0.694 ms
[exit 0]
```

## `docker exec srd ping -c 1 localhost`

```text
PING localhost (127.0.0.1) 56(84) bytes of data.
64 bytes from localhost (127.0.0.1): icmp_seq=1 ttl=64 time=0.150 ms

--- localhost ping statistics ---
1 packets transmitted, 1 received, 0% packet loss, time 0ms
rtt min/avg/max/mdev = 0.150/0.150/0.150/0.000 ms
[exit 0]
```

## `docker exec srd ping -c 1 127.0.0.1`

```text
PING 127.0.0.1 (127.0.0.1) 56(84) bytes of data.
64 bytes from 127.0.0.1: icmp_seq=1 ttl=64 time=0.113 ms

--- 127.0.0.1 ping statistics ---
1 packets transmitted, 1 received, 0% packet loss, time 0ms
rtt min/avg/max/mdev = 0.113/0.113/0.113/0.000 ms
[exit 0]
```

## `docker exec srd ping -c 1 nosuch`

```text
ping: nosuch: Name or service not known
[exit 2]
```

## `docker exec srd ping`

```text
ping: usage error: Destination address required
[exit 2]
```

## `docker exec srd ping -V`

```text
ping from iputils 20240905
libcap: yes, IDN: yes, NLS: no, error.h: yes, getrandom(): yes, __fpending(): yes
[exit 0]
```

## `docker exec srd ping -c 1 hdweb`

```text
PING hdweb (172.19.0.2) 56(84) bytes of data.
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=1 ttl=64 time=0.176 ms

--- hdweb ping statistics ---
1 packets transmitted, 1 received, 0% packet loss, time 0ms
rtt min/avg/max/mdev = 0.176/0.176/0.176/0.000 ms
[exit 0]
```

## `docker exec srd curl --version`

```text
curl 8.14.1 (x86_64-pc-linux-gnu) libcurl/8.14.1 OpenSSL/3.5.10 zlib/1.3.1 brotli/1.1.0 zstd/1.5.7 libidn2/2.3.8 libpsl/0.21.2 libssh2/1.11.1 nghttp2/1.64.0 nghttp3/1.8.0 librtmp/2.3 OpenLDAP/2.6.10
Release-Date: 2025-06-04, security patched: 8.14.1-2+deb13u7
Protocols: dict file ftp ftps gopher gophers http https imap imaps ipfs ipns ldap ldaps mqtt pop3 pop3s rtmp rtsp scp sftp smb smbs smtp smtps telnet tftp ws wss
Features: alt-svc AsynchDNS brotli GSS-API HSTS HTTP2 HTTP3 HTTPS-proxy IDN IPv6 Kerberos Largefile libz NTLM PSL SPNEGO SSL threadsafe TLS-SRP UnixSockets zstd
[exit 0]
```

## `docker exec srd curl http://hdweb`

```text
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed
100   896  100   896    0     0  62075      0 --:--:-- --:--:-- --:--:-- 68923
<!DOCTYPE html>
<html>
<head>
<title>Welcome to nginx!</title>
<style>
html { color-scheme: light dark; }
body { width: 35em; margin: 0 auto;
font-family: Tahoma, Verdana, Arial, sans-serif; }
</style>
</head>
<body>
<h1>Welcome to nginx!</h1>
<p>If you see this page, nginx is successfully installed and working.
Further configuration is required for the web server, reverse proxy,
API gateway, load balancer, content cache, or other features.</p>

<p>For online documentation and support please refer to
<a href="https://nginx.org/">nginx.org</a>.<br/>
To engage with the community please visit
<a href="https://community.nginx.org/">community.nginx.org</a>.<br/>
For enterprise grade support, professional services, additional
security features and capabilities please refer to
<a href="https://f5.com/nginx">f5.com/nginx</a>.</p>

<p><em>Thank you for using nginx.</em></p>
</body>
</html>
[exit 0]
```

## `docker exec srd curl -s http://hdweb/nope`

```text
<html>
<head><title>404 Not Found</title></head>
<body>
<center><h1>404 Not Found</h1></center>
<hr><center>nginx/1.31.11</center>
</body>
</html>
[exit 0]
```

## `docker exec srd curl http://localhost`

```text
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed
  0     0    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0
curl: (7) Failed to connect to localhost port 80 after 0 ms: Could not connect to server
[exit 7]
```

## `docker exec srd curl http://nosuch`

```text
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed
  0     0    0     0    0     0      0      0 --:--:--  0:00:03 --:--:--     0curl: (6) Could not resolve host: nosuch
[exit 6]
```

## `docker exec srd curl http://hdweb:81`

```text
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed
  0     0    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0
curl: (7) Failed to connect to hdweb port 81 after 4 ms: Could not connect to server
[exit 7]
```

## `docker exec srd curl`

```text
curl: try 'curl --help' or 'curl --manual' for more information
[exit 2]
```

## `docker exec srd sh -c "which curl ping"`

```text
/usr/bin/curl
/usr/bin/ping
[exit 0]
```

## `docker exec -it srd ping -c 2 hdweb`

```text
PING hdweb (172.19.0.2) 56(84) bytes of data.
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=1 ttl=64 time=0.156 ms
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=2 ttl=64 time=0.215 ms

--- hdweb ping statistics ---
2 packets transmitted, 2 received, 0% packet loss, time 1079ms
rtt min/avg/max/mdev = 0.156/0.185/0.215/0.029 ms
[exit 0]
```

## `docker exec -it srd curl http://nosuch`

```text
curl: (6) Could not resolve host: nosuch
[exit 6]
```

## `docker exec -it srd curl http://localhost`

```text
curl: (7) Failed to connect to localhost port 80 after 0 ms: Could not connect to server
[exit 7]
```

## `docker exec -it srd ping hdweb`

```text
PING hdweb (172.19.0.2) 56(84) bytes of data.
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=1 ttl=64 time=0.153 ms
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=2 ttl=64 time=0.483 ms
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=3 ttl=64 time=0.140 ms
^C
--- hdweb ping statistics ---
3 packets transmitted, 3 received, 0% packet loss, time 2131ms
rtt min/avg/max/mdev = 0.140/0.258/0.483/0.158 ms
[exit 0]
```

## `docker exec sng2 ping -c 2 hdweb`

```text
PING hdweb (172.19.0.2) 56(84) bytes of data.
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=1 ttl=64 time=48.0 ms
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=2 ttl=64 time=0.145 ms

--- hdweb ping statistics ---
2 packets transmitted, 2 received, 0% packet loss, time 1065ms
rtt min/avg/max/mdev = 0.145/24.076/48.008/23.931 ms
[exit 0]
```

## `docker exec sng2 ping -c 1 localhost`

```text
PING localhost (127.0.0.1) 56(84) bytes of data.
64 bytes from localhost (127.0.0.1): icmp_seq=1 ttl=64 time=6.18 ms

--- localhost ping statistics ---
1 packets transmitted, 1 received, 0% packet loss, time 0ms
rtt min/avg/max/mdev = 6.181/6.181/6.181/0.000 ms
[exit 0]
```

## `docker exec sng2 ping -c 1 127.0.0.1`

```text
PING 127.0.0.1 (127.0.0.1) 56(84) bytes of data.
64 bytes from 127.0.0.1: icmp_seq=1 ttl=64 time=0.143 ms

--- 127.0.0.1 ping statistics ---
1 packets transmitted, 1 received, 0% packet loss, time 0ms
rtt min/avg/max/mdev = 0.143/0.143/0.143/0.000 ms
[exit 0]
```

## `docker exec sng2 ping -c 1 nosuch`

```text
ping: nosuch: Name or service not known
[exit 2]
```

## `docker exec sng2 ping`

```text
ping: usage error: Destination address required
[exit 2]
```

## `docker exec sng2 ping -V`

```text
ping from iputils 20240905
libcap: yes, IDN: yes, NLS: no, error.h: yes, getrandom(): yes, __fpending(): yes
[exit 0]
```

## `docker exec sng2 ping -c 1 hdweb`

```text
PING hdweb (172.19.0.2) 56(84) bytes of data.
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=1 ttl=64 time=0.151 ms

--- hdweb ping statistics ---
1 packets transmitted, 1 received, 0% packet loss, time 0ms
rtt min/avg/max/mdev = 0.151/0.151/0.151/0.000 ms
[exit 0]
```

## `docker exec sng2 curl --version`

```text
curl 8.14.1 (x86_64-pc-linux-gnu) libcurl/8.14.1 OpenSSL/3.5.10 zlib/1.3.1 brotli/1.1.0 zstd/1.5.7 libidn2/2.3.8 libpsl/0.21.2 libssh2/1.11.1 nghttp2/1.64.0 nghttp3/1.8.0 librtmp/2.3 OpenLDAP/2.6.10
Release-Date: 2025-06-04, security patched: 8.14.1-2+deb13u7
Protocols: dict file ftp ftps gopher gophers http https imap imaps ipfs ipns ldap ldaps mqtt pop3 pop3s rtmp rtsp scp sftp smb smbs smtp smtps telnet tftp ws wss
Features: alt-svc AsynchDNS brotli GSS-API HSTS HTTP2 HTTP3 HTTPS-proxy IDN IPv6 Kerberos Largefile libz NTLM PSL SPNEGO SSL threadsafe TLS-SRP UnixSockets zstd
[exit 0]
```

## `docker exec sng2 curl http://hdweb`

```text
<!DOCTYPE html>
<html>
<head>
<title>Welcome to nginx!</title>
<style>
html { color-scheme: light dark; }
body { width: 35em; margin: 0 auto;
font-family: Tahoma, Verdana, Arial, sans-serif; }
</style>
</head>
<body>
<h1>Welcome to nginx!</h1>
<p>If you see this page, nginx is successfully installed and working.
Further configuration is required for the web server, reverse proxy,
API gateway, load balancer, content cache, or other features.</p>

<p>For online documentation and support please refer to
<a href="https://nginx.org/">nginx.org</a>.<br/>
To engage with the community please visit
<a href="https://community.nginx.org/">community.nginx.org</a>.<br/>
For enterprise grade support, professional services, additional
security features and capabilities please refer to
<a href="https://f5.com/nginx">f5.com/nginx</a>.</p>

<p><em>Thank you for using nginx.</em></p>
</body>
</html>
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed
100   896  100   896    0     0  13757      0 --:--:-- --:--:-- --:--:-- 14000
[exit 0]
```

## `docker exec sng2 curl -s http://hdweb/nope`

```text
<html>
<head><title>404 Not Found</title></head>
<body>
<center><h1>404 Not Found</h1></center>
<hr><center>nginx/1.31.11</center>
</body>
</html>
[exit 0]
```

## `docker exec sng2 curl http://localhost`

```text
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed
  0     0    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0
curl: (7) Failed to connect to localhost port 80 after 85 ms: Could not connect to server
[exit 7]
```

## `docker exec sng2 curl http://nosuch`

```text
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed
  0     0    0     0    0     0      0      0 --:--:--  0:00:02 --:--:--     0curl: (6) Could not resolve host: nosuch
[exit 6]
```

## `docker exec sng2 curl http://hdweb:81`

```text
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed
  0     0    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0
curl: (7) Failed to connect to hdweb port 81 after 18 ms: Could not connect to server
[exit 7]
```

## `docker exec sng2 curl`

```text
curl: try 'curl --help' or 'curl --manual' for more information
[exit 2]
```

## `docker exec sng2 sh -c "which curl ping"`

```text
/usr/bin/curl
/usr/bin/ping
[exit 0]
```

## `docker exec -it sng2 ping -c 2 hdweb`

```text
PING hdweb (172.19.0.2) 56(84) bytes of data.
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=1 ttl=64 time=0.137 ms
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=2 ttl=64 time=0.201 ms

--- hdweb ping statistics ---
2 packets transmitted, 2 received, 0% packet loss, time 1076ms
rtt min/avg/max/mdev = 0.137/0.169/0.201/0.032 ms
[exit 0]
```

## `docker exec -it sng2 curl http://nosuch`

```text
curl: (6) Could not resolve host: nosuch
[exit 6]
```

## `docker exec -it sng2 curl http://localhost`

```text
curl: (7) Failed to connect to localhost port 80 after 46 ms: Could not connect to server
[exit 7]
```

## `docker exec -it sng2 ping hdweb`

```text
PING hdweb (172.19.0.2) 56(84) bytes of data.
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=1 ttl=64 time=0.126 ms
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=2 ttl=64 time=0.171 ms
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=3 ttl=64 time=0.130 ms
^C
--- hdweb ping statistics ---
3 packets transmitted, 3 received, 0% packet loss, time 2125ms
rtt min/avg/max/mdev = 0.126/0.142/0.171/0.020 ms
[exit 0]
```

## `docker exec spg ping -c 2 hdweb`

```text
PING hdweb (172.19.0.2) 56(84) bytes of data.
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=1 ttl=64 time=0.647 ms
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=2 ttl=64 time=0.202 ms

--- hdweb ping statistics ---
2 packets transmitted, 2 received, 0% packet loss, time 1067ms
rtt min/avg/max/mdev = 0.202/0.424/0.647/0.222 ms
[exit 0]
```

## `docker exec spg ping -c 1 localhost`

```text
PING localhost (127.0.0.1) 56(84) bytes of data.
64 bytes from localhost (127.0.0.1): icmp_seq=1 ttl=64 time=2.55 ms

--- localhost ping statistics ---
1 packets transmitted, 1 received, 0% packet loss, time 0ms
rtt min/avg/max/mdev = 2.550/2.550/2.550/0.000 ms
[exit 0]
```

## `docker exec spg ping -c 1 127.0.0.1`

```text
PING 127.0.0.1 (127.0.0.1) 56(84) bytes of data.
64 bytes from 127.0.0.1: icmp_seq=1 ttl=64 time=0.066 ms

--- 127.0.0.1 ping statistics ---
1 packets transmitted, 1 received, 0% packet loss, time 0ms
rtt min/avg/max/mdev = 0.066/0.066/0.066/0.000 ms
[exit 0]
```

## `docker exec spg ping -c 1 nosuch`

```text
ping: nosuch: Name or service not known
[exit 2]
```

## `docker exec spg ping`

```text
ping: usage error: Destination address required
[exit 2]
```

## `docker exec spg ping -V`

```text
ping from iputils 20240905
libcap: yes, IDN: yes, NLS: no, error.h: yes, getrandom(): yes, __fpending(): yes
[exit 0]
```

## `docker exec spg ping -c 1 hdweb`

```text
PING hdweb (172.19.0.2) 56(84) bytes of data.
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=1 ttl=64 time=0.130 ms

--- hdweb ping statistics ---
1 packets transmitted, 1 received, 0% packet loss, time 0ms
rtt min/avg/max/mdev = 0.130/0.130/0.130/0.000 ms
[exit 0]
```

## `docker exec spg curl --version`

```text
curl 8.14.1 (x86_64-pc-linux-gnu) libcurl/8.14.1 OpenSSL/3.5.10 zlib/1.3.1 brotli/1.1.0 zstd/1.5.7 libidn2/2.3.8 libpsl/0.21.2 libssh2/1.11.1 nghttp2/1.64.0 nghttp3/1.8.0 librtmp/2.3 OpenLDAP/2.6.10
Release-Date: 2025-06-04, security patched: 8.14.1-2+deb13u7
Protocols: dict file ftp ftps gopher gophers http https imap imaps ipfs ipns ldap ldaps mqtt pop3 pop3s rtmp rtsp scp sftp smb smbs smtp smtps telnet tftp ws wss
Features: alt-svc AsynchDNS brotli GSS-API HSTS HTTP2 HTTP3 HTTPS-proxy IDN IPv6 Kerberos Largefile libz NTLM PSL SPNEGO SSL threadsafe TLS-SRP UnixSockets zstd
[exit 0]
```

## `docker exec spg curl http://hdweb`

```text
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed
100   896  100   896    0     0   120k      0 --:--:-- --:--:-- --:--:--  145k
<!DOCTYPE html>
<html>
<head>
<title>Welcome to nginx!</title>
<style>
html { color-scheme: light dark; }
body { width: 35em; margin: 0 auto;
font-family: Tahoma, Verdana, Arial, sans-serif; }
</style>
</head>
<body>
<h1>Welcome to nginx!</h1>
<p>If you see this page, nginx is successfully installed and working.
Further configuration is required for the web server, reverse proxy,
API gateway, load balancer, content cache, or other features.</p>

<p>For online documentation and support please refer to
<a href="https://nginx.org/">nginx.org</a>.<br/>
To engage with the community please visit
<a href="https://community.nginx.org/">community.nginx.org</a>.<br/>
For enterprise grade support, professional services, additional
security features and capabilities please refer to
<a href="https://f5.com/nginx">f5.com/nginx</a>.</p>

<p><em>Thank you for using nginx.</em></p>
</body>
</html>
[exit 0]
```

## `docker exec spg curl -s http://hdweb/nope`

```text
<html>
<head><title>404 Not Found</title></head>
<body>
<center><h1>404 Not Found</h1></center>
<hr><center>nginx/1.31.11</center>
</body>
</html>
[exit 0]
```

## `docker exec spg curl http://localhost`

```text
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed
  0     0    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0
curl: (7) Failed to connect to localhost port 80 after 1 ms: Could not connect to server
[exit 7]
```

## `docker exec spg curl http://nosuch`

```text
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed
  0     0    0     0    0     0      0      0 --:--:--  0:00:02 --:--:--     0curl: (6) Could not resolve host: nosuch
[exit 6]
```

## `docker exec spg curl http://hdweb:81`

```text
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed
  0     0    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0
curl: (7) Failed to connect to hdweb port 81 after 13 ms: Could not connect to server
[exit 7]
```

## `docker exec spg curl`

```text
curl: try 'curl --help' or 'curl --manual' for more information
[exit 2]
```

## `docker exec spg sh -c "which curl ping"`

```text
/usr/bin/curl
/usr/bin/ping
[exit 0]
```

## `docker exec -it spg ping -c 2 hdweb`

```text
PING hdweb (172.19.0.2) 56(84) bytes of data.
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=1 ttl=64 time=0.169 ms
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=2 ttl=64 time=0.280 ms

--- hdweb ping statistics ---
2 packets transmitted, 2 received, 0% packet loss, time 1064ms
rtt min/avg/max/mdev = 0.169/0.224/0.280/0.055 ms
[exit 0]
```

## `docker exec -it spg curl http://nosuch`

```text
curl: (6) Could not resolve host: nosuch
[exit 6]
```

## `docker exec -it spg curl http://localhost`

```text
curl: (7) Failed to connect to localhost port 80 after 0 ms: Could not connect to server
[exit 7]
```

## `docker exec -it spg ping hdweb`

```text
PING hdweb (172.19.0.2) 56(84) bytes of data.
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=1 ttl=64 time=0.143 ms
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=2 ttl=64 time=0.128 ms
64 bytes from hdweb.hdnet (172.19.0.2): icmp_seq=3 ttl=64 time=0.132 ms
^C
--- hdweb ping statistics ---
3 packets transmitted, 3 received, 0% packet loss, time 2145ms
rtt min/avg/max/mdev = 0.128/0.134/0.143/0.006 ms
[exit 0]
```

## `docker exec ya apk add --no-cache curl`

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
OK: 13.1 MiB in 25 packages
[exit 0]
```

## `docker exec ya apk add curl`

```text
OK: 13.1 MiB in 25 packages
[exit 0]
```

## `docker diff ya`

```text
C /lib
C /lib/apk
C /lib/apk/db
C /lib/apk/db/installed
A /lib/apk/db/lock
C /lib/apk/db/scripts.tar.gz
C /lib/apk/db/triggers
C /var
C /var/log
A /var/log/apk.log
C /var/cache
C /var/cache/apk
A /var/cache/apk/APKINDEX.6473a856.tar.gz
A /var/cache/apk/APKINDEX.65472242.tar.gz
C /etc
C /etc/apk
C /etc/apk/world
C /usr
C /usr/bin
A /usr/bin/wcurl
A /usr/bin/curl
C /usr/lib
A /usr/lib/libbrotlidec.so.1.2.1
A /usr/lib/libnghttp2.so.14
A /usr/lib/libzstd.so.1.6.0
A /usr/lib/libbrotlienc.so.1
A /usr/lib/libcares.so.2.19.8
A /usr/lib/libnghttp2.so.14.30.0
A /usr/lib/libunistring.so.5.2.1
A /usr/lib/libcurl.so.4
A /usr/lib/libidn2.so.0.4.0
A /usr/lib/libbrotlienc.so.1.2.1
A /usr/lib/libcurl.so.4.8.0
A /usr/lib/libpsl.so.5
A /usr/lib/libpsl.so.5.3.5
A /usr/lib/libbrotlicommon.so.1.2.1
A /usr/lib/libbrotlidec.so.1
A /usr/lib/libunistring.so.5
A /usr/lib/libbrotlicommon.so.1
A /usr/lib/libidn2.so.0
A /usr/lib/libcares.so.2
A /usr/lib/libzstd.so.1
[exit 0]
```

## `docker exec ya apk add --no-cache curl`

```text
OK: 13.1 MiB in 25 packages
[exit 0]
```

## `docker exec yb apk update`

```text
v3.25.1-136-g92e20496b4f [https://cdn.alpinelinux.org/v3.25/main]
v3.25.1-139-g3ecf92e631e [https://cdn.alpinelinux.org/v3.25/community]
OK: 28650 distinct packages available
[exit 0]
```

## `docker exec yb apk add --no-cache curl`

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
OK: 13.1 MiB in 25 packages
[exit 0]
```

## `docker diff yb`

```text
C /var
C /var/cache
C /var/cache/apk
A /var/cache/apk/APKINDEX.6473a856.tar.gz
A /var/cache/apk/APKINDEX.65472242.tar.gz
C /var/log
A /var/log/apk.log
C /lib
C /lib/apk
C /lib/apk/db
C /lib/apk/db/triggers
C /lib/apk/db/installed
A /lib/apk/db/lock
C /lib/apk/db/scripts.tar.gz
C /etc
C /etc/apk
C /etc/apk/world
C /usr
C /usr/bin
A /usr/bin/curl
A /usr/bin/wcurl
C /usr/lib
A /usr/lib/libidn2.so.0.4.0
A /usr/lib/libpsl.so.5
A /usr/lib/libzstd.so.1.6.0
A /usr/lib/libcares.so.2.19.8
A /usr/lib/libpsl.so.5.3.5
A /usr/lib/libzstd.so.1
A /usr/lib/libunistring.so.5
A /usr/lib/libidn2.so.0
A /usr/lib/libcurl.so.4
A /usr/lib/libcurl.so.4.8.0
A /usr/lib/libnghttp2.so.14
A /usr/lib/libcares.so.2
A /usr/lib/libbrotlidec.so.1.2.1
A /usr/lib/libbrotlienc.so.1
A /usr/lib/libbrotlienc.so.1.2.1
A /usr/lib/libnghttp2.so.14.30.0
A /usr/lib/libunistring.so.5.2.1
A /usr/lib/libbrotlicommon.so.1
A /usr/lib/libbrotlicommon.so.1.2.1
A /usr/lib/libbrotlidec.so.1
[exit 0]
```

## `docker run --rm alpine sh -c 'apk add --no-cache curl && curl --version'`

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
OK: 13.1 MiB in 25 packages
curl 8.24.0 (x86_64-alpine-linux-musl) libcurl/8.24.0 OpenSSL/3.5.10 zlib/1.4 brotli/1.2.1 zstd/1.6.0 c-ares/1.34.9 libidn2/2.3.8 libpsl/0.21.5 nghttp2/1.71.0
Release-Date: 2026-12-09
Protocols: dict file ftp ftps gopher gophers http https imap imaps ipfs ipns mqtt mqtts pop3 pop3s rtsp smtp smtps telnet tftp ws wss
Features: alt-svc AsynchDNS brotli HSTS HTTP2 HTTPS-proxy IDN IPv6 Largefile libz PSL SSL threadsafe UnixSockets zstd
[exit 0]
```

## `docker run --rm --network none alpine apk update`

```text
WARNING: updating and opening https://cdn.alpinelinux.org/v3.25/main/x86_64/APKINDEX.tar.gz: DNS: transient error (try again later)
WARNING: updating and opening https://cdn.alpinelinux.org/v3.25/community/x86_64/APKINDEX.tar.gz: DNS: transient error (try again later)
2 unavailable, 0 stale; 16 distinct packages available
[exit 2]
```

## `docker run --rm --network none ubuntu apt-get update`

```text
Ign:1 http://security.ubuntu.com/ubuntu resolute-security InRelease
Ign:2 http://archive.ubuntu.com/ubuntu resolute InRelease
Ign:3 http://archive.ubuntu.com/ubuntu resolute-updates InRelease
Ign:4 http://archive.ubuntu.com/ubuntu resolute-backports InRelease
Ign:1 http://security.ubuntu.com/ubuntu resolute-security InRelease
Ign:4 http://archive.ubuntu.com/ubuntu resolute-backports InRelease
Ign:3 http://archive.ubuntu.com/ubuntu resolute-updates InRelease
Ign:2 http://archive.ubuntu.com/ubuntu resolute InRelease
Ign:1 http://security.ubuntu.com/ubuntu resolute-security InRelease
Ign:2 http://archive.ubuntu.com/ubuntu resolute InRelease
Ign:3 http://archive.ubuntu.com/ubuntu resolute-updates InRelease
Ign:4 http://archive.ubuntu.com/ubuntu resolute-backports InRelease
Err:1 http://security.ubuntu.com/ubuntu resolute-security InRelease
  Temporary failure resolving 'security.ubuntu.com'
Err:4 http://archive.ubuntu.com/ubuntu resolute-backports InRelease
  Temporary failure resolving 'archive.ubuntu.com'
Err:3 http://archive.ubuntu.com/ubuntu resolute-updates InRelease
  Temporary failure resolving 'archive.ubuntu.com'
Err:2 http://archive.ubuntu.com/ubuntu resolute InRelease
  Temporary failure resolving 'archive.ubuntu.com'
Reading package lists...
W: Failed to fetch http://archive.ubuntu.com/ubuntu/dists/resolute/InRelease  Temporary failure resolving 'archive.ubuntu.com'
W: Failed to fetch http://archive.ubuntu.com/ubuntu/dists/resolute-updates/InRelease  Temporary failure resolving 'archive.ubuntu.com'
W: Failed to fetch http://archive.ubuntu.com/ubuntu/dists/resolute-backports/InRelease  Temporary failure resolving 'archive.ubuntu.com'
W: Failed to fetch http://security.ubuntu.com/ubuntu/dists/resolute-security/InRelease  Temporary failure resolving 'security.ubuntu.com'
W: Some index files failed to download. They have been ignored, or old ones used instead.
[exit 0]
```

## `docker run --rm alpine apk add git`

```text
( 1/12) Installing brotli-libs (1.2.1-r0)
( 2/12) Installing c-ares (1.34.9-r0)
( 3/12) Installing libunistring (1.4.2-r0)
( 4/12) Installing libidn2 (2.3.8-r0)
( 5/12) Installing nghttp2-libs (1.71.0-r0)
( 6/12) Installing libpsl (0.21.5-r3)
( 7/12) Installing zstd-libs (1.6.0-r1)
( 8/12) Installing libcurl (8.24.0-r0)
( 9/12) Installing libexpat (2.11.0-r0)
(10/12) Installing pcre2 (10.49-r0)
(11/12) Installing git (2.56.1-r0)
(12/12) Installing git-init-template (2.56.1-r0)
Executing busybox-1.38.0-r9.trigger
OK: 20.8 MiB in 28 packages
[exit 0]
```

## `docker exec aub apt-get install -y curl`

```text
Reading package lists...
Building dependency tree...
Reading state information...
E: Unable to locate package curl
[exit 100]
```

## `docker exec aub apt-get install -y iputils-ping`

```text
Reading package lists...
Building dependency tree...
Reading state information...
E: Unable to locate package iputils-ping
[exit 100]
```

## `docker exec aub apt-get update`

```text
Get:1 http://archive.ubuntu.com/ubuntu resolute InRelease [136 kB]
Get:2 http://security.ubuntu.com/ubuntu resolute-security InRelease [137 kB]
Get:3 http://archive.ubuntu.com/ubuntu resolute-updates InRelease [137 kB]
Get:4 http://security.ubuntu.com/ubuntu resolute-security/universe amd64 Packages [782 kB]
Get:5 http://archive.ubuntu.com/ubuntu resolute-backports InRelease [137 kB]
Get:6 http://security.ubuntu.com/ubuntu resolute-security/multiverse amd64 Packages [54.1 kB]
Get:7 http://security.ubuntu.com/ubuntu resolute-security/main amd64 Packages [1073 kB]
Get:8 http://archive.ubuntu.com/ubuntu resolute/restricted amd64 Packages [189 kB]
Get:9 http://security.ubuntu.com/ubuntu resolute-security/restricted amd64 Packages [850 kB]
Get:10 http://archive.ubuntu.com/ubuntu resolute/universe amd64 Packages [20.1 MB]
Get:11 http://archive.ubuntu.com/ubuntu resolute/multiverse amd64 Packages [352 kB]
Get:12 http://archive.ubuntu.com/ubuntu resolute/main amd64 Packages [1874 kB]
Get:13 http://archive.ubuntu.com/ubuntu resolute-updates/universe amd64 Packages [1024 kB]
Get:14 http://archive.ubuntu.com/ubuntu resolute-updates/restricted amd64 Packages [981 kB]
Get:15 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 Packages [1345 kB]
Get:16 http://archive.ubuntu.com/ubuntu resolute-updates/multiverse amd64 Packages [41.0 kB]
Get:17 http://archive.ubuntu.com/ubuntu resolute-backports/universe amd64 Packages [3308 B]
Fetched 29.2 MB in 35s (825 kB/s)
Reading package lists...
[exit 0]
```

## `docker diff aub`

```text
C /var
C /var/lib
C /var/lib/apt
C /var/lib/apt/lists
A /var/lib/apt/lists/lock
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_resolute-updates_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_resolute-updates_restricted_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_resolute_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_resolute-backports_InRelease
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_resolute-updates_InRelease
A /var/lib/apt/lists/security.ubuntu.com_ubuntu_dists_resolute-security_multiverse_binary-amd64_Packages.lz4
A /var/lib/apt/lists/security.ubuntu.com_ubuntu_dists_resolute-security_universe_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_resolute-updates_multiverse_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_resolute-updates_universe_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_resolute_InRelease
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_resolute_multiverse_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_resolute_restricted_binary-amd64_Packages.lz4
A /var/lib/apt/lists/partial
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_resolute-backports_universe_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_resolute_universe_binary-amd64_Packages.lz4
A /var/lib/apt/lists/auxfiles
A /var/lib/apt/lists/security.ubuntu.com_ubuntu_dists_resolute-security_InRelease
A /var/lib/apt/lists/security.ubuntu.com_ubuntu_dists_resolute-security_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/security.ubuntu.com_ubuntu_dists_resolute-security_restricted_binary-amd64_Packages.lz4
[exit 0]
```

## `docker exec aub apt-get update`

```text
Hit:1 http://security.ubuntu.com/ubuntu resolute-security InRelease
Hit:2 http://archive.ubuntu.com/ubuntu resolute InRelease
Hit:3 http://archive.ubuntu.com/ubuntu resolute-updates InRelease
Hit:4 http://archive.ubuntu.com/ubuntu resolute-backports InRelease
Reading package lists...
[exit 0]
```

## `docker exec aub apt-get install curl`

```text
Reading package lists...
Building dependency tree...
Reading state information...
Solving dependencies...
The following additional packages will be installed:
  bash-completion ca-certificates krb5-locales libbrotli1 libcurl4t64 libffi8
  libgnutls30t64 libgssapi-krb5-2 libhogweed6t64 libidn2-0 libk5crypto3
  libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2 libnettle8t64
  libnghttp2-14 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules
  libsasl2-modules-db libssh2-1t64 libtasn1-6 libunistring5 openssl
  publicsuffix
Suggested packages:
  gnutls-bin krb5-doc krb5-user libsasl2-modules-gssapi-mit
  | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp
  libsasl2-modules-sql
The following NEW packages will be installed:
  bash-completion ca-certificates curl krb5-locales libbrotli1 libcurl4t64
  libffi8 libgnutls30t64 libgssapi-krb5-2 libhogweed6t64 libidn2-0
  libk5crypto3 libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2
  libnettle8t64 libnghttp2-14 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2
  libsasl2-modules libsasl2-modules-db libssh2-1t64 libtasn1-6 libunistring5
  openssl publicsuffix
0 upgraded, 30 newly installed, 0 to remove and 26 not upgraded.
Need to get 6592 kB of archives.
After this operation, 20.1 MB of additional disk space will be used.
Do you want to continue? [Y/n] Abort.
[exit 1]
```

## `docker exec aub apt-get install -y nosuchpkg`

```text
Reading package lists...
Building dependency tree...
Reading state information...
E: Unable to locate package nosuchpkg
[exit 100]
```

## `docker exec aub apt-get`

```text
apt 3.2.1 (amd64)
Usage: apt-get [options] command
       apt-get [options] install|remove pkg1 [pkg2 ...]
       apt-get [options] source pkg1 [pkg2 ...]

apt-get is a command line interface for retrieval of packages
and information about them from authenticated sources and
for installation, upgrade and removal of packages together
with their dependencies.

Most used commands:
  update - Retrieve new lists of packages
  upgrade - Perform an upgrade
  install - Install new packages (pkg is libc6 not libc6.deb)
  reinstall - Reinstall packages (pkg is libc6 not libc6.deb)
  remove - Remove packages
  purge - Remove packages and config files
  autoremove - Remove automatically all unused packages
  dist-upgrade - Distribution upgrade, see apt-get(8)
  dselect-upgrade - Follow dselect selections
  build-dep - Configure build-dependencies for source packages
  satisfy - Satisfy dependency strings
  clean - Erase downloaded archive files
  autoclean - Erase old downloaded archive files
  check - Verify that there are no broken dependencies
  source - Download source archives
  download - Download the binary package into the current directory
  changelog - Download and display the changelog for the given package

See apt-get(8) for more information about the available commands.
Configuration options and syntax is detailed in apt.conf(5).
Information about how to configure sources can be found in sources.list(5).
Package and version choices can be expressed via apt_preferences(5).
Security details are available in apt-secure(8).
                                        This APT has Super Cow Powers.
[exit 1]
```

## `docker exec aub apt-get install`

```text
Reading package lists...
Building dependency tree...
Reading state information...
Solving dependencies...
0 upgraded, 0 newly installed, 0 to remove and 26 not upgraded.
[exit 0]
```

## `docker exec -u nobody aub apt-get update`

```text
Reading package lists...
E: Could not open lock file /var/lib/apt/lists/lock - open (13: Permission denied)
E: Unable to lock directory /var/lib/apt/lists/
[exit 100]
```

## `docker exec aub apt update`

```text

WARNING: apt does not have a stable CLI interface. Use with caution in scripts.

Hit:1 http://security.ubuntu.com/ubuntu resolute-security InRelease
Hit:2 http://archive.ubuntu.com/ubuntu resolute InRelease
Hit:3 http://archive.ubuntu.com/ubuntu resolute-updates InRelease
Hit:4 http://archive.ubuntu.com/ubuntu resolute-backports InRelease
Reading package lists...
Building dependency tree...
Reading state information...
26 packages can be upgraded. Run 'apt list --upgradable' to see them.
[exit 0]
```

## `docker exec aub apt-get install -y curl`

```text
Reading package lists...
Building dependency tree...
Reading state information...
Solving dependencies...
The following additional packages will be installed:
  bash-completion ca-certificates krb5-locales libbrotli1 libcurl4t64 libffi8
  libgnutls30t64 libgssapi-krb5-2 libhogweed6t64 libidn2-0 libk5crypto3
  libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2 libnettle8t64
  libnghttp2-14 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules
  libsasl2-modules-db libssh2-1t64 libtasn1-6 libunistring5 openssl
  publicsuffix
Suggested packages:
  gnutls-bin krb5-doc krb5-user libsasl2-modules-gssapi-mit
  | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp
  libsasl2-modules-sql
The following NEW packages will be installed:
  bash-completion ca-certificates curl krb5-locales libbrotli1 libcurl4t64
  libffi8 libgnutls30t64 libgssapi-krb5-2 libhogweed6t64 libidn2-0
  libk5crypto3 libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2
  libnettle8t64 libnghttp2-14 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2
  libsasl2-modules libsasl2-modules-db libssh2-1t64 libtasn1-6 libunistring5
  openssl publicsuffix
0 upgraded, 30 newly installed, 0 to remove and 26 not upgraded.
Need to get 6592 kB of archives.
After this operation, 20.1 MB of additional disk space will be used.
Get:1 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 openssl amd64 3.5.5-1ubuntu3.8 [1243 kB]
Get:2 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 ca-certificates all 20261130ubuntu0.26.04.1 [131 kB]
Get:3 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 krb5-locales all 1.22.1-2ubuntu4.4 [15.3 kB]
Get:4 http://archive.ubuntu.com/ubuntu resolute/main amd64 libffi8 amd64 3.5.2-4 [26.3 kB]
Get:5 http://archive.ubuntu.com/ubuntu resolute/main amd64 libnettle8t64 amd64 3.10.2-1 [185 kB]
Get:6 http://archive.ubuntu.com/ubuntu resolute/main amd64 libhogweed6t64 amd64 3.10.2-1 [201 kB]
Get:7 http://archive.ubuntu.com/ubuntu resolute/main amd64 libunistring5 amd64 1.3-2build1 [610 kB]
Get:8 http://archive.ubuntu.com/ubuntu resolute/main amd64 libidn2-0 amd64 2.3.8-4build1 [67.6 kB]
Get:9 http://archive.ubuntu.com/ubuntu resolute/main amd64 libp11-kit0 amd64 0.26.2-2 [313 kB]
Get:10 http://archive.ubuntu.com/ubuntu resolute/main amd64 libtasn1-6 amd64 4.21.0-2 [45.3 kB]
Get:11 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libgnutls30t64 amd64 3.8.12-2ubuntu1.1 [1029 kB]
Get:12 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libkrb5support0 amd64 1.22.1-2ubuntu4.4 [35.1 kB]
Get:13 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libk5crypto3 amd64 1.22.1-2ubuntu4.4 [82.0 kB]
Get:14 http://archive.ubuntu.com/ubuntu resolute/main amd64 libkeyutils1 amd64 1.6.3-6ubuntu3 [10.6 kB]
Get:15 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libkrb5-3 amd64 1.22.1-2ubuntu4.4 [361 kB]
Get:16 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libgssapi-krb5-2 amd64 1.22.1-2ubuntu4.4 [147 kB]
Get:17 http://archive.ubuntu.com/ubuntu resolute/main amd64 bash-completion all 1:2.16.0-8build1 [214 kB]
Get:18 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libnghttp2-14 amd64 1.68.0-2ubuntu0.3 [71.2 kB]
Get:19 http://archive.ubuntu.com/ubuntu resolute/main amd64 libpsl5t64 amd64 0.21.2-1.1build2 [59.5 kB]
Get:20 http://archive.ubuntu.com/ubuntu resolute/main amd64 publicsuffix all 20260129.1928-1 [139 kB]
Get:21 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libbrotli1 amd64 1.2.0-3ubuntu0.1 [343 kB]
Get:22 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libsasl2-modules-db amd64 2.1.28+dfsg1-9ubuntu3.1 [18.5 kB]
Get:23 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libsasl2-2 amd64 2.1.28+dfsg1-9ubuntu3.1 [54.0 kB]
Get:24 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libldap-common all 2.6.13+dfsg-0ubuntu0.26.04.1 [25.8 kB]
Get:25 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libldap2 amd64 2.6.13+dfsg-0ubuntu0.26.04.1 [194 kB]
Get:26 http://archive.ubuntu.com/ubuntu resolute/main amd64 librtmp1 amd64 2.4+20151223.gitfa8646d.1-3 [59.0 kB]
Get:27 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libssh2-1t64 amd64 1.11.1-1ubuntu0.26.04.4 [138 kB]
Get:28 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libcurl4t64 amd64 8.18.0-1ubuntu2.9 [431 kB]
Get:29 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 curl amd64 8.18.0-1ubuntu2.9 [272 kB]
Get:30 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libsasl2-modules amd64 2.1.28+dfsg1-9ubuntu3.1 [68.6 kB]
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8, <STDIN> line 30.)
debconf: falling back to frontend: Teletype
debconf: unable to initialize frontend: Teletype
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Noninteractive
Preconfiguring packages ...
Fetched 6592 kB in 20s (327 kB/s)
Selecting previously unselected package openssl.
(Reading database ... 7789 files and directories currently installed.)
Preparing to unpack .../00-openssl_3.5.5-1ubuntu3.8_amd64.deb ...
Unpacking openssl (3.5.5-1ubuntu3.8) ...
Selecting previously unselected package ca-certificates.
Preparing to unpack .../01-ca-certificates_20261130ubuntu0.26.04.1_all.deb ...
Unpacking ca-certificates (20261130ubuntu0.26.04.1) ...
Selecting previously unselected package krb5-locales.
Preparing to unpack .../02-krb5-locales_1.22.1-2ubuntu4.4_all.deb ...
Unpacking krb5-locales (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libffi8:amd64.
Preparing to unpack .../03-libffi8_3.5.2-4_amd64.deb ...
Unpacking libffi8:amd64 (3.5.2-4) ...
Selecting previously unselected package libnettle8t64:amd64.
Preparing to unpack .../04-libnettle8t64_3.10.2-1_amd64.deb ...
Unpacking libnettle8t64:amd64 (3.10.2-1) ...
Selecting previously unselected package libhogweed6t64:amd64.
Preparing to unpack .../05-libhogweed6t64_3.10.2-1_amd64.deb ...
Unpacking libhogweed6t64:amd64 (3.10.2-1) ...
Selecting previously unselected package libunistring5:amd64.
Preparing to unpack .../06-libunistring5_1.3-2build1_amd64.deb ...
Unpacking libunistring5:amd64 (1.3-2build1) ...
Selecting previously unselected package libidn2-0:amd64.
Preparing to unpack .../07-libidn2-0_2.3.8-4build1_amd64.deb ...
Unpacking libidn2-0:amd64 (2.3.8-4build1) ...
Selecting previously unselected package libp11-kit0:amd64.
Preparing to unpack .../08-libp11-kit0_0.26.2-2_amd64.deb ...
Unpacking libp11-kit0:amd64 (0.26.2-2) ...
Selecting previously unselected package libtasn1-6:amd64.
Preparing to unpack .../09-libtasn1-6_4.21.0-2_amd64.deb ...
Unpacking libtasn1-6:amd64 (4.21.0-2) ...
Selecting previously unselected package libgnutls30t64:amd64.
Preparing to unpack .../10-libgnutls30t64_3.8.12-2ubuntu1.1_amd64.deb ...
Unpacking libgnutls30t64:amd64 (3.8.12-2ubuntu1.1) ...
Selecting previously unselected package libkrb5support0:amd64.
Preparing to unpack .../11-libkrb5support0_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libkrb5support0:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libk5crypto3:amd64.
Preparing to unpack .../12-libk5crypto3_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libk5crypto3:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libkeyutils1:amd64.
Preparing to unpack .../13-libkeyutils1_1.6.3-6ubuntu3_amd64.deb ...
Unpacking libkeyutils1:amd64 (1.6.3-6ubuntu3) ...
Selecting previously unselected package libkrb5-3:amd64.
Preparing to unpack .../14-libkrb5-3_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libkrb5-3:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libgssapi-krb5-2:amd64.
Preparing to unpack .../15-libgssapi-krb5-2_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libgssapi-krb5-2:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package bash-completion.
Preparing to unpack .../16-bash-completion_1%3a2.16.0-8build1_all.deb ...
Unpacking bash-completion (1:2.16.0-8build1) ...
Selecting previously unselected package libnghttp2-14:amd64.
Preparing to unpack .../17-libnghttp2-14_1.68.0-2ubuntu0.3_amd64.deb ...
Unpacking libnghttp2-14:amd64 (1.68.0-2ubuntu0.3) ...
Selecting previously unselected package libpsl5t64:amd64.
Preparing to unpack .../18-libpsl5t64_0.21.2-1.1build2_amd64.deb ...
Unpacking libpsl5t64:amd64 (0.21.2-1.1build2) ...
Selecting previously unselected package publicsuffix.
Preparing to unpack .../19-publicsuffix_20260129.1928-1_all.deb ...
Unpacking publicsuffix (20260129.1928-1) ...
Selecting previously unselected package libbrotli1:amd64.
Preparing to unpack .../20-libbrotli1_1.2.0-3ubuntu0.1_amd64.deb ...
Unpacking libbrotli1:amd64 (1.2.0-3ubuntu0.1) ...
Selecting previously unselected package libsasl2-modules-db:amd64.
Preparing to unpack .../21-libsasl2-modules-db_2.1.28+dfsg1-9ubuntu3.1_amd64.deb ...
Unpacking libsasl2-modules-db:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Selecting previously unselected package libsasl2-2:amd64.
Preparing to unpack .../22-libsasl2-2_2.1.28+dfsg1-9ubuntu3.1_amd64.deb ...
Unpacking libsasl2-2:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Selecting previously unselected package libldap-common.
Preparing to unpack .../23-libldap-common_2.6.13+dfsg-0ubuntu0.26.04.1_all.deb ...
Unpacking libldap-common (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Selecting previously unselected package libldap2:amd64.
Preparing to unpack .../24-libldap2_2.6.13+dfsg-0ubuntu0.26.04.1_amd64.deb ...
Unpacking libldap2:amd64 (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Selecting previously unselected package librtmp1:amd64.
Preparing to unpack .../25-librtmp1_2.4+20151223.gitfa8646d.1-3_amd64.deb ...
Unpacking librtmp1:amd64 (2.4+20151223.gitfa8646d.1-3) ...
Selecting previously unselected package libssh2-1t64:amd64.
Preparing to unpack .../26-libssh2-1t64_1.11.1-1ubuntu0.26.04.4_amd64.deb ...
Unpacking libssh2-1t64:amd64 (1.11.1-1ubuntu0.26.04.4) ...
Selecting previously unselected package libcurl4t64:amd64.
Preparing to unpack .../27-libcurl4t64_8.18.0-1ubuntu2.9_amd64.deb ...
Unpacking libcurl4t64:amd64 (8.18.0-1ubuntu2.9) ...
Selecting previously unselected package curl.
Preparing to unpack .../28-curl_8.18.0-1ubuntu2.9_amd64.deb ...
Unpacking curl (8.18.0-1ubuntu2.9) ...
Selecting previously unselected package libsasl2-modules:amd64.
Preparing to unpack .../29-libsasl2-modules_2.1.28+dfsg1-9ubuntu3.1_amd64.deb ...
Unpacking libsasl2-modules:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libkeyutils1:amd64 (1.6.3-6ubuntu3) ...
Setting up libbrotli1:amd64 (1.2.0-3ubuntu0.1) ...
Setting up libsasl2-modules:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libnghttp2-14:amd64 (1.68.0-2ubuntu0.3) ...
Setting up krb5-locales (1.22.1-2ubuntu4.4) ...
Setting up libldap-common (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Setting up libkrb5support0:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libsasl2-modules-db:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libnettle8t64:amd64 (3.10.2-1) ...
Setting up bash-completion (1:2.16.0-8build1) ...
Setting up libunistring5:amd64 (1.3-2build1) ...
Setting up libk5crypto3:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libsasl2-2:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libffi8:amd64 (3.5.2-4) ...
Setting up libhogweed6t64:amd64 (3.10.2-1) ...
Setting up libtasn1-6:amd64 (4.21.0-2) ...
Setting up libkrb5-3:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libssh2-1t64:amd64 (1.11.1-1ubuntu0.26.04.4) ...
Setting up openssl (3.5.5-1ubuntu3.8) ...
Setting up publicsuffix (20260129.1928-1) ...
Setting up libldap2:amd64 (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Setting up libidn2-0:amd64 (2.3.8-4build1) ...
Setting up ca-certificates (20261130ubuntu0.26.04.1) ...
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)
debconf: falling back to frontend: Teletype
debconf: unable to initialize frontend: Teletype
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Noninteractive
Updating certificates in /etc/ssl/certs...
112 added, 0 removed; done.
Running hooks in /etc/ca-certificates/update.d...
done.
Setting up libp11-kit0:amd64 (0.26.2-2) ...
Setting up libgssapi-krb5-2:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libgnutls30t64:amd64 (3.8.12-2ubuntu1.1) ...
Setting up libpsl5t64:amd64 (0.21.2-1.1build2) ...
Setting up librtmp1:amd64 (2.4+20151223.gitfa8646d.1-3) ...
Setting up libcurl4t64:amd64 (8.18.0-1ubuntu2.9) ...
Setting up curl (8.18.0-1ubuntu2.9) ...
Processing triggers for libc-bin (2.43-2ubuntu2.7) ...
[exit 0]
```

## `docker exec aub curl --version`

```text
curl 8.18.0 (x86_64-pc-linux-gnu) libcurl/8.18.0 OpenSSL/3.5.5 zlib/1.3.1 brotli/1.2.0 zstd/1.5.7 libidn2/2.3.8 libpsl/0.21.2 libssh2/1.11.1 nghttp2/1.68.0 librtmp/2.3 mit-krb5/1.22.1 OpenLDAP/2.6.13
Release-Date: 2026-01-07, security patched: 8.18.0-1ubuntu2.9
Protocols: dict file ftp ftps gopher gophers http https imap imaps ipfs ipns ldap ldaps mqtt pop3 pop3s rtmp rtsp scp sftp smb smbs smtp smtps telnet tftp ws wss
Features: alt-svc AsynchDNS brotli GSS-API HSTS HTTP2 HTTPS-proxy IDN IPv6 Kerberos Largefile libz NTLM PSL SPNEGO SSL threadsafe TLS-SRP UnixSockets zstd
[exit 0]
```

## `docker exec aub apt-get install -y curl`

```text
Reading package lists...
Building dependency tree...
Reading state information...
curl is already the newest version (8.18.0-1ubuntu2.9).
Solving dependencies...
0 upgraded, 0 newly installed, 0 to remove and 26 not upgraded.
[exit 0]
```

## `docker exec aub apt-get install -y iputils-ping`

```text
Reading package lists...
Building dependency tree...
Reading state information...
Solving dependencies...
The following additional packages will be installed:
  libcap2 linux-sysctl-defaults
The following NEW packages will be installed:
  iputils-ping libcap2 linux-sysctl-defaults
0 upgraded, 3 newly installed, 0 to remove and 26 not upgraded.
Need to get 82.5 kB of archives.
After this operation, 312 kB of additional disk space will be used.
Get:1 http://archive.ubuntu.com/ubuntu resolute/main amd64 libcap2 amd64 1:2.75-10ubuntu2 [29.3 kB]
Get:2 http://archive.ubuntu.com/ubuntu resolute/main amd64 iputils-ping amd64 3:20250605-1ubuntu1 [47.1 kB]
Get:3 http://archive.ubuntu.com/ubuntu resolute/main amd64 linux-sysctl-defaults all 4.15ubuntu5 [6208 B]
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8, <STDIN> line 3.)
debconf: falling back to frontend: Teletype
debconf: unable to initialize frontend: Teletype
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Noninteractive
Fetched 82.5 kB in 1s (62.4 kB/s)
Selecting previously unselected package libcap2:amd64.
(Reading database ... 9604 files and directories currently installed.)
Preparing to unpack .../libcap2_1%3a2.75-10ubuntu2_amd64.deb ...
Unpacking libcap2:amd64 (1:2.75-10ubuntu2) ...
Selecting previously unselected package iputils-ping.
Preparing to unpack .../iputils-ping_3%3a20250605-1ubuntu1_amd64.deb ...
Unpacking iputils-ping (3:20250605-1ubuntu1) ...
Selecting previously unselected package linux-sysctl-defaults.
Preparing to unpack .../linux-sysctl-defaults_4.15ubuntu5_all.deb ...
Unpacking linux-sysctl-defaults (4.15ubuntu5) ...
Setting up libcap2:amd64 (1:2.75-10ubuntu2) ...
Setting up linux-sysctl-defaults (4.15ubuntu5) ...
Setting up iputils-ping (3:20250605-1ubuntu1) ...
/var/lib/dpkg/info/iputils-ping.postinst: 8: setcap: not found
Processing triggers for procps (2:4.0.4-9ubuntu1) ...
procps: Applying updated sysctl configuration
sysctl: setting key "kernel.sysrq", ignoring: Read-only file system
sysctl: setting key "kernel.core_uses_pid", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.eth0.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.lo.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.accept_source_route", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.eth0.accept_source_route", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.lo.accept_source_route", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.promote_secondaries", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.eth0.promote_secondaries", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.lo.promote_secondaries", ignoring: Read-only file system
sysctl: setting key "net.ipv4.ping_group_range", ignoring: Read-only file system
sysctl: setting key "fs.protected_hardlinks", ignoring: Read-only file system
sysctl: setting key "fs.protected_symlinks", ignoring: Read-only file system
sysctl: setting key "fs.protected_regular", ignoring: Read-only file system
sysctl: setting key "fs.protected_fifos", ignoring: Read-only file system
sysctl: setting key "vm.max_map_count", ignoring: Read-only file system
sysctl: setting key "kernel.printk", ignoring: Read-only file system
sysctl: setting key "net.ipv6.conf.all.use_tempaddr", ignoring: Read-only file system
sysctl: setting key "net.ipv6.conf.default.use_tempaddr", ignoring: Read-only file system
sysctl: setting key "kernel.kptr_restrict", ignoring: Read-only file system
sysctl: setting key "kernel.sysrq", ignoring: Read-only file system
sysctl: setting key "vm.max_map_count", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.all.rp_filter", ignoring: Read-only file system
sysctl: setting key "kernel.yama.ptrace_scope", ignoring: Read-only file system
sysctl: setting key "vm.mmap_min_addr", ignoring: Read-only file system
Processing triggers for libc-bin (2.43-2ubuntu2.7) ...
[exit 0]
```

## `docker exec aub ping -c 2 localhost`

```text
PING localhost (::1) 56 data bytes
64 bytes from localhost (::1): icmp_seq=1 ttl=64 time=2.25 ms
64 bytes from localhost (::1): icmp_seq=2 ttl=64 time=0.093 ms

--- localhost ping statistics ---
2 packets transmitted, 2 received, 0% packet loss, time 1052ms
rtt min/avg/max/mdev = 0.093/1.171/2.250/1.078 ms
[exit 0]
```

## `docker exec aub ping -c 1 nosuchhost`

```text
ping: nosuchhost: Name or service not known
[exit 2]
```

## `docker exec aub ping -V`

```text
ping from iputils 20250605
libcap: yes, IDN: yes, NLS: no, error.h: yes, getrandom(): yes, __fpending(): yes
[exit 0]
```

## `docker exec aub which ping curl`

```text
/usr/bin/ping
/usr/bin/curl
[exit 0]
```

## `docker exec aubb apt-get install -y iputils-ping`

```text
Reading package lists...
Building dependency tree...
Reading state information...
Solving dependencies...
The following additional packages will be installed:
  libcap2 libidn2-0 libunistring5 linux-sysctl-defaults
The following NEW packages will be installed:
  iputils-ping libcap2 libidn2-0 libunistring5 linux-sysctl-defaults
0 upgraded, 5 newly installed, 0 to remove and 26 not upgraded.
Need to get 761 kB of archives.
After this operation, 2677 kB of additional disk space will be used.
Get:1 http://archive.ubuntu.com/ubuntu resolute/main amd64 libcap2 amd64 1:2.75-10ubuntu2 [29.3 kB]
Get:2 http://archive.ubuntu.com/ubuntu resolute/main amd64 libunistring5 amd64 1.3-2build1 [610 kB]
Get:3 http://archive.ubuntu.com/ubuntu resolute/main amd64 libidn2-0 amd64 2.3.8-4build1 [67.6 kB]
Get:4 http://archive.ubuntu.com/ubuntu resolute/main amd64 iputils-ping amd64 3:20250605-1ubuntu1 [47.1 kB]
Get:5 http://archive.ubuntu.com/ubuntu resolute/main amd64 linux-sysctl-defaults all 4.15ubuntu5 [6208 B]
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8, <STDIN> line 5.)
debconf: falling back to frontend: Teletype
debconf: unable to initialize frontend: Teletype
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Noninteractive
Fetched 761 kB in 4s (204 kB/s)
Selecting previously unselected package libcap2:amd64.
(Reading database ... 7789 files and directories currently installed.)
Preparing to unpack .../libcap2_1%3a2.75-10ubuntu2_amd64.deb ...
Unpacking libcap2:amd64 (1:2.75-10ubuntu2) ...
Selecting previously unselected package libunistring5:amd64.
Preparing to unpack .../libunistring5_1.3-2build1_amd64.deb ...
Unpacking libunistring5:amd64 (1.3-2build1) ...
Selecting previously unselected package libidn2-0:amd64.
Preparing to unpack .../libidn2-0_2.3.8-4build1_amd64.deb ...
Unpacking libidn2-0:amd64 (2.3.8-4build1) ...
Selecting previously unselected package iputils-ping.
Preparing to unpack .../iputils-ping_3%3a20250605-1ubuntu1_amd64.deb ...
Unpacking iputils-ping (3:20250605-1ubuntu1) ...
Selecting previously unselected package linux-sysctl-defaults.
Preparing to unpack .../linux-sysctl-defaults_4.15ubuntu5_all.deb ...
Unpacking linux-sysctl-defaults (4.15ubuntu5) ...
Setting up libcap2:amd64 (1:2.75-10ubuntu2) ...
Setting up linux-sysctl-defaults (4.15ubuntu5) ...
Setting up libunistring5:amd64 (1.3-2build1) ...
Setting up libidn2-0:amd64 (2.3.8-4build1) ...
Setting up iputils-ping (3:20250605-1ubuntu1) ...
/var/lib/dpkg/info/iputils-ping.postinst: 8: setcap: not found
Processing triggers for procps (2:4.0.4-9ubuntu1) ...
procps: Applying updated sysctl configuration
sysctl: setting key "kernel.sysrq", ignoring: Read-only file system
sysctl: setting key "kernel.core_uses_pid", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.eth0.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.lo.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.accept_source_route", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.eth0.accept_source_route", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.lo.accept_source_route", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.promote_secondaries", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.eth0.promote_secondaries", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.lo.promote_secondaries", ignoring: Read-only file system
sysctl: setting key "net.ipv4.ping_group_range", ignoring: Read-only file system
sysctl: setting key "fs.protected_hardlinks", ignoring: Read-only file system
sysctl: setting key "fs.protected_symlinks", ignoring: Read-only file system
sysctl: setting key "fs.protected_regular", ignoring: Read-only file system
sysctl: setting key "fs.protected_fifos", ignoring: Read-only file system
sysctl: setting key "vm.max_map_count", ignoring: Read-only file system
sysctl: setting key "kernel.printk", ignoring: Read-only file system
sysctl: setting key "net.ipv6.conf.all.use_tempaddr", ignoring: Read-only file system
sysctl: setting key "net.ipv6.conf.default.use_tempaddr", ignoring: Read-only file system
sysctl: setting key "kernel.kptr_restrict", ignoring: Read-only file system
sysctl: setting key "kernel.sysrq", ignoring: Read-only file system
sysctl: setting key "vm.max_map_count", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.all.rp_filter", ignoring: Read-only file system
sysctl: setting key "kernel.yama.ptrace_scope", ignoring: Read-only file system
sysctl: setting key "vm.mmap_min_addr", ignoring: Read-only file system
Processing triggers for libc-bin (2.43-2ubuntu2.7) ...
[exit 0]
```

## `docker exec aubb apt-get install -y curl`

```text
Reading package lists...
Building dependency tree...
Reading state information...
Solving dependencies...
The following additional packages will be installed:
  bash-completion ca-certificates krb5-locales libbrotli1 libcurl4t64 libffi8
  libgnutls30t64 libgssapi-krb5-2 libhogweed6t64 libk5crypto3 libkeyutils1
  libkrb5-3 libkrb5support0 libldap-common libldap2 libnettle8t64
  libnghttp2-14 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules
  libsasl2-modules-db libssh2-1t64 libtasn1-6 openssl publicsuffix
Suggested packages:
  gnutls-bin krb5-doc krb5-user libsasl2-modules-gssapi-mit
  | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp
  libsasl2-modules-sql
The following NEW packages will be installed:
  bash-completion ca-certificates curl krb5-locales libbrotli1 libcurl4t64
  libffi8 libgnutls30t64 libgssapi-krb5-2 libhogweed6t64 libk5crypto3
  libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2 libnettle8t64
  libnghttp2-14 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules
  libsasl2-modules-db libssh2-1t64 libtasn1-6 openssl publicsuffix
0 upgraded, 28 newly installed, 0 to remove and 26 not upgraded.
Need to get 5913 kB of archives.
After this operation, 17.7 MB of additional disk space will be used.
Get:1 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 openssl amd64 3.5.5-1ubuntu3.8 [1243 kB]
Get:2 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 ca-certificates all 20261130ubuntu0.26.04.1 [131 kB]
Get:3 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 krb5-locales all 1.22.1-2ubuntu4.4 [15.3 kB]
Get:4 http://archive.ubuntu.com/ubuntu resolute/main amd64 libffi8 amd64 3.5.2-4 [26.3 kB]
Get:5 http://archive.ubuntu.com/ubuntu resolute/main amd64 libnettle8t64 amd64 3.10.2-1 [185 kB]
Get:6 http://archive.ubuntu.com/ubuntu resolute/main amd64 libhogweed6t64 amd64 3.10.2-1 [201 kB]
Get:7 http://archive.ubuntu.com/ubuntu resolute/main amd64 libp11-kit0 amd64 0.26.2-2 [313 kB]
Get:8 http://archive.ubuntu.com/ubuntu resolute/main amd64 libtasn1-6 amd64 4.21.0-2 [45.3 kB]
Get:9 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libgnutls30t64 amd64 3.8.12-2ubuntu1.1 [1029 kB]
Get:10 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libkrb5support0 amd64 1.22.1-2ubuntu4.4 [35.1 kB]
Get:11 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libk5crypto3 amd64 1.22.1-2ubuntu4.4 [82.0 kB]
Get:12 http://archive.ubuntu.com/ubuntu resolute/main amd64 libkeyutils1 amd64 1.6.3-6ubuntu3 [10.6 kB]
Get:13 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libkrb5-3 amd64 1.22.1-2ubuntu4.4 [361 kB]
Get:14 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libgssapi-krb5-2 amd64 1.22.1-2ubuntu4.4 [147 kB]
Get:15 http://archive.ubuntu.com/ubuntu resolute/main amd64 bash-completion all 1:2.16.0-8build1 [214 kB]
Get:16 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libnghttp2-14 amd64 1.68.0-2ubuntu0.3 [71.2 kB]
Get:17 http://archive.ubuntu.com/ubuntu resolute/main amd64 libpsl5t64 amd64 0.21.2-1.1build2 [59.5 kB]
Get:18 http://archive.ubuntu.com/ubuntu resolute/main amd64 publicsuffix all 20260129.1928-1 [139 kB]
Get:19 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libbrotli1 amd64 1.2.0-3ubuntu0.1 [343 kB]
Get:20 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libsasl2-modules-db amd64 2.1.28+dfsg1-9ubuntu3.1 [18.5 kB]
Get:21 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libsasl2-2 amd64 2.1.28+dfsg1-9ubuntu3.1 [54.0 kB]
Get:22 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libldap-common all 2.6.13+dfsg-0ubuntu0.26.04.1 [25.8 kB]
Get:23 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libldap2 amd64 2.6.13+dfsg-0ubuntu0.26.04.1 [194 kB]
Get:24 http://archive.ubuntu.com/ubuntu resolute/main amd64 librtmp1 amd64 2.4+20151223.gitfa8646d.1-3 [59.0 kB]
Get:25 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libssh2-1t64 amd64 1.11.1-1ubuntu0.26.04.4 [138 kB]
Get:26 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libcurl4t64 amd64 8.18.0-1ubuntu2.9 [431 kB]
Get:27 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 curl amd64 8.18.0-1ubuntu2.9 [272 kB]
Get:28 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libsasl2-modules amd64 2.1.28+dfsg1-9ubuntu3.1 [68.6 kB]
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8, <STDIN> line 28.)
debconf: falling back to frontend: Teletype
debconf: unable to initialize frontend: Teletype
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Noninteractive
Preconfiguring packages ...
Fetched 5913 kB in 5s (1144 kB/s)
Selecting previously unselected package openssl.
(Reading database ... 7824 files and directories currently installed.)
Preparing to unpack .../00-openssl_3.5.5-1ubuntu3.8_amd64.deb ...
Unpacking openssl (3.5.5-1ubuntu3.8) ...
Selecting previously unselected package ca-certificates.
Preparing to unpack .../01-ca-certificates_20261130ubuntu0.26.04.1_all.deb ...
Unpacking ca-certificates (20261130ubuntu0.26.04.1) ...
Selecting previously unselected package krb5-locales.
Preparing to unpack .../02-krb5-locales_1.22.1-2ubuntu4.4_all.deb ...
Unpacking krb5-locales (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libffi8:amd64.
Preparing to unpack .../03-libffi8_3.5.2-4_amd64.deb ...
Unpacking libffi8:amd64 (3.5.2-4) ...
Selecting previously unselected package libnettle8t64:amd64.
Preparing to unpack .../04-libnettle8t64_3.10.2-1_amd64.deb ...
Unpacking libnettle8t64:amd64 (3.10.2-1) ...
Selecting previously unselected package libhogweed6t64:amd64.
Preparing to unpack .../05-libhogweed6t64_3.10.2-1_amd64.deb ...
Unpacking libhogweed6t64:amd64 (3.10.2-1) ...
Selecting previously unselected package libp11-kit0:amd64.
Preparing to unpack .../06-libp11-kit0_0.26.2-2_amd64.deb ...
Unpacking libp11-kit0:amd64 (0.26.2-2) ...
Selecting previously unselected package libtasn1-6:amd64.
Preparing to unpack .../07-libtasn1-6_4.21.0-2_amd64.deb ...
Unpacking libtasn1-6:amd64 (4.21.0-2) ...
Selecting previously unselected package libgnutls30t64:amd64.
Preparing to unpack .../08-libgnutls30t64_3.8.12-2ubuntu1.1_amd64.deb ...
Unpacking libgnutls30t64:amd64 (3.8.12-2ubuntu1.1) ...
Selecting previously unselected package libkrb5support0:amd64.
Preparing to unpack .../09-libkrb5support0_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libkrb5support0:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libk5crypto3:amd64.
Preparing to unpack .../10-libk5crypto3_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libk5crypto3:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libkeyutils1:amd64.
Preparing to unpack .../11-libkeyutils1_1.6.3-6ubuntu3_amd64.deb ...
Unpacking libkeyutils1:amd64 (1.6.3-6ubuntu3) ...
Selecting previously unselected package libkrb5-3:amd64.
Preparing to unpack .../12-libkrb5-3_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libkrb5-3:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libgssapi-krb5-2:amd64.
Preparing to unpack .../13-libgssapi-krb5-2_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libgssapi-krb5-2:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package bash-completion.
Preparing to unpack .../14-bash-completion_1%3a2.16.0-8build1_all.deb ...
Unpacking bash-completion (1:2.16.0-8build1) ...
Selecting previously unselected package libnghttp2-14:amd64.
Preparing to unpack .../15-libnghttp2-14_1.68.0-2ubuntu0.3_amd64.deb ...
Unpacking libnghttp2-14:amd64 (1.68.0-2ubuntu0.3) ...
Selecting previously unselected package libpsl5t64:amd64.
Preparing to unpack .../16-libpsl5t64_0.21.2-1.1build2_amd64.deb ...
Unpacking libpsl5t64:amd64 (0.21.2-1.1build2) ...
Selecting previously unselected package publicsuffix.
Preparing to unpack .../17-publicsuffix_20260129.1928-1_all.deb ...
Unpacking publicsuffix (20260129.1928-1) ...
Selecting previously unselected package libbrotli1:amd64.
Preparing to unpack .../18-libbrotli1_1.2.0-3ubuntu0.1_amd64.deb ...
Unpacking libbrotli1:amd64 (1.2.0-3ubuntu0.1) ...
Selecting previously unselected package libsasl2-modules-db:amd64.
Preparing to unpack .../19-libsasl2-modules-db_2.1.28+dfsg1-9ubuntu3.1_amd64.deb ...
Unpacking libsasl2-modules-db:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Selecting previously unselected package libsasl2-2:amd64.
Preparing to unpack .../20-libsasl2-2_2.1.28+dfsg1-9ubuntu3.1_amd64.deb ...
Unpacking libsasl2-2:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Selecting previously unselected package libldap-common.
Preparing to unpack .../21-libldap-common_2.6.13+dfsg-0ubuntu0.26.04.1_all.deb ...
Unpacking libldap-common (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Selecting previously unselected package libldap2:amd64.
Preparing to unpack .../22-libldap2_2.6.13+dfsg-0ubuntu0.26.04.1_amd64.deb ...
Unpacking libldap2:amd64 (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Selecting previously unselected package librtmp1:amd64.
Preparing to unpack .../23-librtmp1_2.4+20151223.gitfa8646d.1-3_amd64.deb ...
Unpacking librtmp1:amd64 (2.4+20151223.gitfa8646d.1-3) ...
Selecting previously unselected package libssh2-1t64:amd64.
Preparing to unpack .../24-libssh2-1t64_1.11.1-1ubuntu0.26.04.4_amd64.deb ...
Unpacking libssh2-1t64:amd64 (1.11.1-1ubuntu0.26.04.4) ...
Selecting previously unselected package libcurl4t64:amd64.
Preparing to unpack .../25-libcurl4t64_8.18.0-1ubuntu2.9_amd64.deb ...
Unpacking libcurl4t64:amd64 (8.18.0-1ubuntu2.9) ...
Selecting previously unselected package curl.
Preparing to unpack .../26-curl_8.18.0-1ubuntu2.9_amd64.deb ...
Unpacking curl (8.18.0-1ubuntu2.9) ...
Selecting previously unselected package libsasl2-modules:amd64.
Preparing to unpack .../27-libsasl2-modules_2.1.28+dfsg1-9ubuntu3.1_amd64.deb ...
Unpacking libsasl2-modules:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libkeyutils1:amd64 (1.6.3-6ubuntu3) ...
Setting up libbrotli1:amd64 (1.2.0-3ubuntu0.1) ...
Setting up libsasl2-modules:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libpsl5t64:amd64 (0.21.2-1.1build2) ...
Setting up libnghttp2-14:amd64 (1.68.0-2ubuntu0.3) ...
Setting up krb5-locales (1.22.1-2ubuntu4.4) ...
Setting up libldap-common (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Setting up libkrb5support0:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libsasl2-modules-db:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libnettle8t64:amd64 (3.10.2-1) ...
Setting up bash-completion (1:2.16.0-8build1) ...
Setting up libk5crypto3:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libsasl2-2:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libffi8:amd64 (3.5.2-4) ...
Setting up libhogweed6t64:amd64 (3.10.2-1) ...
Setting up libtasn1-6:amd64 (4.21.0-2) ...
Setting up libkrb5-3:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libssh2-1t64:amd64 (1.11.1-1ubuntu0.26.04.4) ...
Setting up openssl (3.5.5-1ubuntu3.8) ...
Setting up publicsuffix (20260129.1928-1) ...
Setting up libldap2:amd64 (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Setting up ca-certificates (20261130ubuntu0.26.04.1) ...
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)
debconf: falling back to frontend: Teletype
debconf: unable to initialize frontend: Teletype
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Noninteractive
Updating certificates in /etc/ssl/certs...
112 added, 0 removed; done.
Running hooks in /etc/ca-certificates/update.d...
done.
Setting up libp11-kit0:amd64 (0.26.2-2) ...
Setting up libgssapi-krb5-2:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libgnutls30t64:amd64 (3.8.12-2ubuntu1.1) ...
Setting up librtmp1:amd64 (2.4+20151223.gitfa8646d.1-3) ...
Setting up libcurl4t64:amd64 (8.18.0-1ubuntu2.9) ...
Setting up curl (8.18.0-1ubuntu2.9) ...
Processing triggers for libc-bin (2.43-2ubuntu2.7) ...
[exit 0]
```

## `docker exec aubt apt-get install -y curl iputils-ping`

```text
Reading package lists...
Building dependency tree...
Reading state information...
Solving dependencies...
The following additional packages will be installed:
  bash-completion ca-certificates krb5-locales libbrotli1 libcap2 libcurl4t64
  libffi8 libgnutls30t64 libgssapi-krb5-2 libhogweed6t64 libidn2-0
  libk5crypto3 libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2
  libnettle8t64 libnghttp2-14 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2
  libsasl2-modules libsasl2-modules-db libssh2-1t64 libtasn1-6 libunistring5
  linux-sysctl-defaults openssl publicsuffix
Suggested packages:
  gnutls-bin krb5-doc krb5-user libsasl2-modules-gssapi-mit
  | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp
  libsasl2-modules-sql
The following NEW packages will be installed:
  bash-completion ca-certificates curl iputils-ping krb5-locales libbrotli1
  libcap2 libcurl4t64 libffi8 libgnutls30t64 libgssapi-krb5-2 libhogweed6t64
  libidn2-0 libk5crypto3 libkeyutils1 libkrb5-3 libkrb5support0 libldap-common
  libldap2 libnettle8t64 libnghttp2-14 libp11-kit0 libpsl5t64 librtmp1
  libsasl2-2 libsasl2-modules libsasl2-modules-db libssh2-1t64 libtasn1-6
  libunistring5 linux-sysctl-defaults openssl publicsuffix
0 upgraded, 33 newly installed, 0 to remove and 26 not upgraded.
Need to get 6674 kB of archives.
After this operation, 20.4 MB of additional disk space will be used.
Get:1 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 openssl amd64 3.5.5-1ubuntu3.8 [1243 kB]
Get:2 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 ca-certificates all 20261130ubuntu0.26.04.1 [131 kB]
Get:3 http://archive.ubuntu.com/ubuntu resolute/main amd64 libcap2 amd64 1:2.75-10ubuntu2 [29.3 kB]
Get:4 http://archive.ubuntu.com/ubuntu resolute/main amd64 libunistring5 amd64 1.3-2build1 [610 kB]
Get:5 http://archive.ubuntu.com/ubuntu resolute/main amd64 libidn2-0 amd64 2.3.8-4build1 [67.6 kB]
Get:6 http://archive.ubuntu.com/ubuntu resolute/main amd64 iputils-ping amd64 3:20250605-1ubuntu1 [47.1 kB]
Get:7 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 krb5-locales all 1.22.1-2ubuntu4.4 [15.3 kB]
Get:8 http://archive.ubuntu.com/ubuntu resolute/main amd64 libffi8 amd64 3.5.2-4 [26.3 kB]
Get:9 http://archive.ubuntu.com/ubuntu resolute/main amd64 libnettle8t64 amd64 3.10.2-1 [185 kB]
Get:10 http://archive.ubuntu.com/ubuntu resolute/main amd64 libhogweed6t64 amd64 3.10.2-1 [201 kB]
Get:11 http://archive.ubuntu.com/ubuntu resolute/main amd64 libp11-kit0 amd64 0.26.2-2 [313 kB]
Get:12 http://archive.ubuntu.com/ubuntu resolute/main amd64 libtasn1-6 amd64 4.21.0-2 [45.3 kB]
Get:13 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libgnutls30t64 amd64 3.8.12-2ubuntu1.1 [1029 kB]
Get:14 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libkrb5support0 amd64 1.22.1-2ubuntu4.4 [35.1 kB]
Get:15 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libk5crypto3 amd64 1.22.1-2ubuntu4.4 [82.0 kB]
Get:16 http://archive.ubuntu.com/ubuntu resolute/main amd64 libkeyutils1 amd64 1.6.3-6ubuntu3 [10.6 kB]
Get:17 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libkrb5-3 amd64 1.22.1-2ubuntu4.4 [361 kB]
Get:18 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libgssapi-krb5-2 amd64 1.22.1-2ubuntu4.4 [147 kB]
Get:19 http://archive.ubuntu.com/ubuntu resolute/main amd64 linux-sysctl-defaults all 4.15ubuntu5 [6208 B]
Get:20 http://archive.ubuntu.com/ubuntu resolute/main amd64 bash-completion all 1:2.16.0-8build1 [214 kB]
Get:21 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libnghttp2-14 amd64 1.68.0-2ubuntu0.3 [71.2 kB]
Get:22 http://archive.ubuntu.com/ubuntu resolute/main amd64 libpsl5t64 amd64 0.21.2-1.1build2 [59.5 kB]
Get:23 http://archive.ubuntu.com/ubuntu resolute/main amd64 publicsuffix all 20260129.1928-1 [139 kB]
Get:24 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libbrotli1 amd64 1.2.0-3ubuntu0.1 [343 kB]
Get:25 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libsasl2-modules-db amd64 2.1.28+dfsg1-9ubuntu3.1 [18.5 kB]
Get:26 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libsasl2-2 amd64 2.1.28+dfsg1-9ubuntu3.1 [54.0 kB]
Get:27 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libldap-common all 2.6.13+dfsg-0ubuntu0.26.04.1 [25.8 kB]
Get:28 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libldap2 amd64 2.6.13+dfsg-0ubuntu0.26.04.1 [194 kB]
Get:29 http://archive.ubuntu.com/ubuntu resolute/main amd64 librtmp1 amd64 2.4+20151223.gitfa8646d.1-3 [59.0 kB]
Get:30 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libssh2-1t64 amd64 1.11.1-1ubuntu0.26.04.4 [138 kB]
Get:31 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libcurl4t64 amd64 8.18.0-1ubuntu2.9 [431 kB]
Get:32 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 curl amd64 8.18.0-1ubuntu2.9 [272 kB]
Get:33 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libsasl2-modules amd64 2.1.28+dfsg1-9ubuntu3.1 [68.6 kB]
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8, <STDIN> line 33.)
debconf: falling back to frontend: Teletype
debconf: unable to initialize frontend: Teletype
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Noninteractive
Preconfiguring packages ...
Fetched 6674 kB in 7s (940 kB/s)
Selecting previously unselected package openssl.
(Reading database ... 7789 files and directories currently installed.)
Preparing to unpack .../00-openssl_3.5.5-1ubuntu3.8_amd64.deb ...
Unpacking openssl (3.5.5-1ubuntu3.8) ...
Selecting previously unselected package ca-certificates.
Preparing to unpack .../01-ca-certificates_20261130ubuntu0.26.04.1_all.deb ...
Unpacking ca-certificates (20261130ubuntu0.26.04.1) ...
Selecting previously unselected package libcap2:amd64.
Preparing to unpack .../02-libcap2_1%3a2.75-10ubuntu2_amd64.deb ...
Unpacking libcap2:amd64 (1:2.75-10ubuntu2) ...
Selecting previously unselected package libunistring5:amd64.
Preparing to unpack .../03-libunistring5_1.3-2build1_amd64.deb ...
Unpacking libunistring5:amd64 (1.3-2build1) ...
Selecting previously unselected package libidn2-0:amd64.
Preparing to unpack .../04-libidn2-0_2.3.8-4build1_amd64.deb ...
Unpacking libidn2-0:amd64 (2.3.8-4build1) ...
Selecting previously unselected package iputils-ping.
Preparing to unpack .../05-iputils-ping_3%3a20250605-1ubuntu1_amd64.deb ...
Unpacking iputils-ping (3:20250605-1ubuntu1) ...
Selecting previously unselected package krb5-locales.
Preparing to unpack .../06-krb5-locales_1.22.1-2ubuntu4.4_all.deb ...
Unpacking krb5-locales (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libffi8:amd64.
Preparing to unpack .../07-libffi8_3.5.2-4_amd64.deb ...
Unpacking libffi8:amd64 (3.5.2-4) ...
Selecting previously unselected package libnettle8t64:amd64.
Preparing to unpack .../08-libnettle8t64_3.10.2-1_amd64.deb ...
Unpacking libnettle8t64:amd64 (3.10.2-1) ...
Selecting previously unselected package libhogweed6t64:amd64.
Preparing to unpack .../09-libhogweed6t64_3.10.2-1_amd64.deb ...
Unpacking libhogweed6t64:amd64 (3.10.2-1) ...
Selecting previously unselected package libp11-kit0:amd64.
Preparing to unpack .../10-libp11-kit0_0.26.2-2_amd64.deb ...
Unpacking libp11-kit0:amd64 (0.26.2-2) ...
Selecting previously unselected package libtasn1-6:amd64.
Preparing to unpack .../11-libtasn1-6_4.21.0-2_amd64.deb ...
Unpacking libtasn1-6:amd64 (4.21.0-2) ...
Selecting previously unselected package libgnutls30t64:amd64.
Preparing to unpack .../12-libgnutls30t64_3.8.12-2ubuntu1.1_amd64.deb ...
Unpacking libgnutls30t64:amd64 (3.8.12-2ubuntu1.1) ...
Selecting previously unselected package libkrb5support0:amd64.
Preparing to unpack .../13-libkrb5support0_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libkrb5support0:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libk5crypto3:amd64.
Preparing to unpack .../14-libk5crypto3_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libk5crypto3:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libkeyutils1:amd64.
Preparing to unpack .../15-libkeyutils1_1.6.3-6ubuntu3_amd64.deb ...
Unpacking libkeyutils1:amd64 (1.6.3-6ubuntu3) ...
Selecting previously unselected package libkrb5-3:amd64.
Preparing to unpack .../16-libkrb5-3_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libkrb5-3:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libgssapi-krb5-2:amd64.
Preparing to unpack .../17-libgssapi-krb5-2_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libgssapi-krb5-2:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package linux-sysctl-defaults.
Preparing to unpack .../18-linux-sysctl-defaults_4.15ubuntu5_all.deb ...
Unpacking linux-sysctl-defaults (4.15ubuntu5) ...
Selecting previously unselected package bash-completion.
Preparing to unpack .../19-bash-completion_1%3a2.16.0-8build1_all.deb ...
Unpacking bash-completion (1:2.16.0-8build1) ...
Selecting previously unselected package libnghttp2-14:amd64.
Preparing to unpack .../20-libnghttp2-14_1.68.0-2ubuntu0.3_amd64.deb ...
Unpacking libnghttp2-14:amd64 (1.68.0-2ubuntu0.3) ...
Selecting previously unselected package libpsl5t64:amd64.
Preparing to unpack .../21-libpsl5t64_0.21.2-1.1build2_amd64.deb ...
Unpacking libpsl5t64:amd64 (0.21.2-1.1build2) ...
Selecting previously unselected package publicsuffix.
Preparing to unpack .../22-publicsuffix_20260129.1928-1_all.deb ...
Unpacking publicsuffix (20260129.1928-1) ...
Selecting previously unselected package libbrotli1:amd64.
Preparing to unpack .../23-libbrotli1_1.2.0-3ubuntu0.1_amd64.deb ...
Unpacking libbrotli1:amd64 (1.2.0-3ubuntu0.1) ...
Selecting previously unselected package libsasl2-modules-db:amd64.
Preparing to unpack .../24-libsasl2-modules-db_2.1.28+dfsg1-9ubuntu3.1_amd64.deb ...
Unpacking libsasl2-modules-db:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Selecting previously unselected package libsasl2-2:amd64.
Preparing to unpack .../25-libsasl2-2_2.1.28+dfsg1-9ubuntu3.1_amd64.deb ...
Unpacking libsasl2-2:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Selecting previously unselected package libldap-common.
Preparing to unpack .../26-libldap-common_2.6.13+dfsg-0ubuntu0.26.04.1_all.deb ...
Unpacking libldap-common (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Selecting previously unselected package libldap2:amd64.
Preparing to unpack .../27-libldap2_2.6.13+dfsg-0ubuntu0.26.04.1_amd64.deb ...
Unpacking libldap2:amd64 (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Selecting previously unselected package librtmp1:amd64.
Preparing to unpack .../28-librtmp1_2.4+20151223.gitfa8646d.1-3_amd64.deb ...
Unpacking librtmp1:amd64 (2.4+20151223.gitfa8646d.1-3) ...
Selecting previously unselected package libssh2-1t64:amd64.
Preparing to unpack .../29-libssh2-1t64_1.11.1-1ubuntu0.26.04.4_amd64.deb ...
Unpacking libssh2-1t64:amd64 (1.11.1-1ubuntu0.26.04.4) ...
Selecting previously unselected package libcurl4t64:amd64.
Preparing to unpack .../30-libcurl4t64_8.18.0-1ubuntu2.9_amd64.deb ...
Unpacking libcurl4t64:amd64 (8.18.0-1ubuntu2.9) ...
Selecting previously unselected package curl.
Preparing to unpack .../31-curl_8.18.0-1ubuntu2.9_amd64.deb ...
Unpacking curl (8.18.0-1ubuntu2.9) ...
Selecting previously unselected package libsasl2-modules:amd64.
Preparing to unpack .../32-libsasl2-modules_2.1.28+dfsg1-9ubuntu3.1_amd64.deb ...
Unpacking libsasl2-modules:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libkeyutils1:amd64 (1.6.3-6ubuntu3) ...
Setting up libbrotli1:amd64 (1.2.0-3ubuntu0.1) ...
Setting up libsasl2-modules:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libnghttp2-14:amd64 (1.68.0-2ubuntu0.3) ...
Setting up krb5-locales (1.22.1-2ubuntu4.4) ...
Setting up libldap-common (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Setting up libcap2:amd64 (1:2.75-10ubuntu2) ...
Setting up libkrb5support0:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libsasl2-modules-db:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libnettle8t64:amd64 (3.10.2-1) ...
Setting up linux-sysctl-defaults (4.15ubuntu5) ...
Setting up bash-completion (1:2.16.0-8build1) ...
Setting up libunistring5:amd64 (1.3-2build1) ...
Setting up libk5crypto3:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libsasl2-2:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libffi8:amd64 (3.5.2-4) ...
Setting up libhogweed6t64:amd64 (3.10.2-1) ...
Setting up libtasn1-6:amd64 (4.21.0-2) ...
Setting up libkrb5-3:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libssh2-1t64:amd64 (1.11.1-1ubuntu0.26.04.4) ...
Setting up openssl (3.5.5-1ubuntu3.8) ...
Setting up publicsuffix (20260129.1928-1) ...
Setting up libldap2:amd64 (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Setting up libidn2-0:amd64 (2.3.8-4build1) ...
Setting up ca-certificates (20261130ubuntu0.26.04.1) ...
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)
debconf: falling back to frontend: Teletype
debconf: unable to initialize frontend: Teletype
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Noninteractive
Updating certificates in /etc/ssl/certs...
112 added, 0 removed; done.
Running hooks in /etc/ca-certificates/update.d...
done.
Setting up libp11-kit0:amd64 (0.26.2-2) ...
Setting up libgssapi-krb5-2:amd64 (1.22.1-2ubuntu4.4) ...
Setting up iputils-ping (3:20250605-1ubuntu1) ...
/var/lib/dpkg/info/iputils-ping.postinst: 8: setcap: not found
Setting up libgnutls30t64:amd64 (3.8.12-2ubuntu1.1) ...
Setting up libpsl5t64:amd64 (0.21.2-1.1build2) ...
Setting up librtmp1:amd64 (2.4+20151223.gitfa8646d.1-3) ...
Setting up libcurl4t64:amd64 (8.18.0-1ubuntu2.9) ...
Setting up curl (8.18.0-1ubuntu2.9) ...
Processing triggers for procps (2:4.0.4-9ubuntu1) ...
procps: Applying updated sysctl configuration
sysctl: setting key "kernel.sysrq", ignoring: Read-only file system
sysctl: setting key "kernel.core_uses_pid", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.eth0.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.lo.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.accept_source_route", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.eth0.accept_source_route", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.lo.accept_source_route", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.promote_secondaries", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.eth0.promote_secondaries", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.lo.promote_secondaries", ignoring: Read-only file system
sysctl: setting key "net.ipv4.ping_group_range", ignoring: Read-only file system
sysctl: setting key "fs.protected_hardlinks", ignoring: Read-only file system
sysctl: setting key "fs.protected_symlinks", ignoring: Read-only file system
sysctl: setting key "fs.protected_regular", ignoring: Read-only file system
sysctl: setting key "fs.protected_fifos", ignoring: Read-only file system
sysctl: setting key "vm.max_map_count", ignoring: Read-only file system
sysctl: setting key "kernel.printk", ignoring: Read-only file system
sysctl: setting key "net.ipv6.conf.all.use_tempaddr", ignoring: Read-only file system
sysctl: setting key "net.ipv6.conf.default.use_tempaddr", ignoring: Read-only file system
sysctl: setting key "kernel.kptr_restrict", ignoring: Read-only file system
sysctl: setting key "kernel.sysrq", ignoring: Read-only file system
sysctl: setting key "vm.max_map_count", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.all.rp_filter", ignoring: Read-only file system
sysctl: setting key "kernel.yama.ptrace_scope", ignoring: Read-only file system
sysctl: setting key "vm.mmap_min_addr", ignoring: Read-only file system
Processing triggers for libc-bin (2.43-2ubuntu2.7) ...
[exit 0]
```

## `docker exec aubt curl http://localhost`

```text
  % Total    % Received % Xferd  Average Speed  Time    Time    Time   Current
                                 Dload  Upload  Total   Spent   Left   Speed
  0      0   0      0   0      0      0      0                              0
curl: (7) Failed to connect to localhost port 80 after 0 ms: Could not connect to server
[exit 7]
```

## `docker exec aubt curl http://nosuch`

```text
  % Total    % Received % Xferd  Average Speed  Time    Time    Time   Current
                                 Dload  Upload  Total   Spent   Left   Speed
  0      0   0      0   0      0      0      0           00:03              0curl: (6) Could not resolve host: nosuch
[exit 6]
```

## `docker exec aubt curl`

```text
curl: try 'curl --help' or 'curl --manual' for more information
[exit 2]
```

## `docker exec -it aubt apt-get install curl`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
Solving dependencies... Done
The following additional packages will be installed:
  bash-completion ca-certificates krb5-locales libbrotli1 libcurl4t64 libffi8 libgnutls30t64 libgssapi-krb5-2 libhogweed6t64 libidn2-0 libk5crypto3
  libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2 libnettle8t64 libnghttp2-14 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules
  libsasl2-modules-db libssh2-1t64 libtasn1-6 libunistring5 openssl publicsuffix
Suggested packages:
  gnutls-bin krb5-doc krb5-user libsasl2-modules-gssapi-mit | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp libsasl2-modules-sql
The following NEW packages will be installed:
  bash-completion ca-certificates curl krb5-locales libbrotli1 libcurl4t64 libffi8 libgnutls30t64 libgssapi-krb5-2 libhogweed6t64 libidn2-0 libk5crypto3
  libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2 libnettle8t64 libnghttp2-14 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules
  libsasl2-modules-db libssh2-1t64 libtasn1-6 libunistring5 openssl publicsuffix
0 upgraded, 30 newly installed, 0 to remove and 26 not upgraded.
Need to get 6592 kB of archives.
After this operation, 20.1 MB of additional disk space will be used.
Do you want to continue? [Y/n] n
Abort.
[exit 1]
```

## `docker exec -it aubt apt-get install -y iputils-ping`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
Solving dependencies... Done
The following additional packages will be installed:
  libcap2 libidn2-0 libunistring5 linux-sysctl-defaults
The following NEW packages will be installed:
  iputils-ping libcap2 libidn2-0 libunistring5 linux-sysctl-defaults
0 upgraded, 5 newly installed, 0 to remove and 26 not upgraded.
Need to get 761 kB of archives.
After this operation, 2677 kB of additional disk space will be used.
Get:1 http://archive.ubuntu.com/ubuntu resolute/main amd64 libcap2 amd64 1:2.75-10ubuntu2 [29.3 kB]
Get:2 http://archive.ubuntu.com/ubuntu resolute/main amd64 libunistring5 amd64 1.3-2build1 [610 kB]
Get:3 http://archive.ubuntu.com/ubuntu resolute/main amd64 libidn2-0 amd64 2.3.8-4build1 [67.6 kB]
Get:4 http://archive.ubuntu.com/ubuntu resolute/main amd64 iputils-ping amd64 3:20250605-1ubuntu1 [47.1 kB]
Get:5 http://archive.ubuntu.com/ubuntu resolute/main amd64 linux-sysctl-defaults all 4.15ubuntu5 [6208 B]
Fetched 761 kB in 5s (156 kB/s)
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79, <STDIN> line 5.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8, <STDIN> line 5.)
debconf: falling back to frontend: Teletype
Selecting previously unselected package libcap2:amd64.
(Reading database ... 7789 files and directories currently installed.)
Preparing to unpack .../libcap2_1%3a2.75-10ubuntu2_amd64.deb ...
Unpacking libcap2:amd64 (1:2.75-10ubuntu2) ...
Selecting previously unselected package libunistring5:amd64.
Preparing to unpack .../libunistring5_1.3-2build1_amd64.deb ...
Unpacking libunistring5:amd64 (1.3-2build1) ...
Selecting previously unselected package libidn2-0:amd64.
Preparing to unpack .../libidn2-0_2.3.8-4build1_amd64.deb ...
Unpacking libidn2-0:amd64 (2.3.8-4build1) ...
Selecting previously unselected package iputils-ping.
Preparing to unpack .../iputils-ping_3%3a20250605-1ubuntu1_amd64.deb ...
Unpacking iputils-ping (3:20250605-1ubuntu1) ...
Selecting previously unselected package linux-sysctl-defaults.
Preparing to unpack .../linux-sysctl-defaults_4.15ubuntu5_all.deb ...
Unpacking linux-sysctl-defaults (4.15ubuntu5) ...
Setting up libcap2:amd64 (1:2.75-10ubuntu2) ...
Setting up linux-sysctl-defaults (4.15ubuntu5) ...
Setting up libunistring5:amd64 (1.3-2build1) ...
Setting up libidn2-0:amd64 (2.3.8-4build1) ...
Setting up iputils-ping (3:20250605-1ubuntu1) ...
/var/lib/dpkg/info/iputils-ping.postinst: 8: setcap: not found
Processing triggers for procps (2:4.0.4-9ubuntu1) ...
procps: Applying updated sysctl configuration
sysctl: setting key "kernel.sysrq", ignoring: Read-only file system
sysctl: setting key "kernel.core_uses_pid", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.eth0.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.lo.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.accept_source_route", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.eth0.accept_source_route", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.lo.accept_source_route", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.promote_secondaries", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.eth0.promote_secondaries", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.lo.promote_secondaries", ignoring: Read-only file system
sysctl: setting key "net.ipv4.ping_group_range", ignoring: Read-only file system
sysctl: setting key "fs.protected_hardlinks", ignoring: Read-only file system
sysctl: setting key "fs.protected_symlinks", ignoring: Read-only file system
sysctl: setting key "fs.protected_regular", ignoring: Read-only file system
sysctl: setting key "fs.protected_fifos", ignoring: Read-only file system
sysctl: setting key "vm.max_map_count", ignoring: Read-only file system
sysctl: setting key "kernel.printk", ignoring: Read-only file system
sysctl: setting key "net.ipv6.conf.all.use_tempaddr", ignoring: Read-only file system
sysctl: setting key "net.ipv6.conf.default.use_tempaddr", ignoring: Read-only file system
sysctl: setting key "kernel.kptr_restrict", ignoring: Read-only file system
sysctl: setting key "kernel.sysrq", ignoring: Read-only file system
sysctl: setting key "vm.max_map_count", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.all.rp_filter", ignoring: Read-only file system
sysctl: setting key "kernel.yama.ptrace_scope", ignoring: Read-only file system
sysctl: setting key "vm.mmap_min_addr", ignoring: Read-only file system
Processing triggers for libc-bin (2.43-2ubuntu2.7) ...
[exit 0]
```

## `docker exec -it aubt apt-get update`

```text
Hit:1 http://security.ubuntu.com/ubuntu resolute-security InRelease
Hit:2 http://archive.ubuntu.com/ubuntu resolute InRelease
Hit:3 http://archive.ubuntu.com/ubuntu resolute-updates InRelease
Hit:4 http://archive.ubuntu.com/ubuntu resolute-backports InRelease
Reading package lists... Done
[exit 0]
```

## `docker exec tubu apt-get install -y curl`

```text
Reading package lists...
Building dependency tree...
Reading state information...
E: Unable to locate package curl
[exit 100]
```

## `docker diff tubu`

```text
(no output)
[exit 0]
```

## `docker exec -it tubu apt-get install -y iputils-ping`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
E: Unable to locate package iputils-ping
[exit 100]
```

## `docker exec -it tubu apt-get update`

```text
Get:1 http://security.ubuntu.com/ubuntu resolute-security InRelease [137 kB]
Get:2 http://archive.ubuntu.com/ubuntu resolute InRelease [136 kB]
Get:3 http://security.ubuntu.com/ubuntu resolute-security/restricted amd64 Packages [850 kB]
Get:4 http://archive.ubuntu.com/ubuntu resolute-updates InRelease [137 kB]
Get:5 http://security.ubuntu.com/ubuntu resolute-security/main amd64 Packages [1075 kB]
Get:6 http://archive.ubuntu.com/ubuntu resolute-backports InRelease [137 kB]
Get:7 http://archive.ubuntu.com/ubuntu resolute/multiverse amd64 Packages [352 kB]
Get:8 http://security.ubuntu.com/ubuntu resolute-security/multiverse amd64 Packages [54.1 kB]
Get:9 http://security.ubuntu.com/ubuntu resolute-security/universe amd64 Packages [784 kB]
Get:10 http://archive.ubuntu.com/ubuntu resolute/universe amd64 Packages [20.1 MB]
Get:11 http://archive.ubuntu.com/ubuntu resolute/main amd64 Packages [1874 kB]
Get:12 http://archive.ubuntu.com/ubuntu resolute/restricted amd64 Packages [189 kB]
Get:13 http://archive.ubuntu.com/ubuntu resolute-updates/multiverse amd64 Packages [41.0 kB]
Get:14 http://archive.ubuntu.com/ubuntu resolute-updates/restricted amd64 Packages [981 kB]
Get:15 http://archive.ubuntu.com/ubuntu resolute-updates/universe amd64 Packages [1026 kB]
Get:16 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 Packages [1345 kB]
Get:17 http://archive.ubuntu.com/ubuntu resolute-backports/universe amd64 Packages [3308 B]
Fetched 29.2 MB in 58s (509 kB/s)
Reading package lists... Done
[exit 0]
```

## `docker diff tubu`

```text
C /var
C /var/lib
C /var/lib/apt
C /var/lib/apt/lists
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_resolute_InRelease
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_resolute_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_resolute_restricted_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_resolute-backports_InRelease
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_resolute-updates_multiverse_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_resolute_multiverse_binary-amd64_Packages.lz4
A /var/lib/apt/lists/security.ubuntu.com_ubuntu_dists_resolute-security_InRelease
A /var/lib/apt/lists/security.ubuntu.com_ubuntu_dists_resolute-security_universe_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_resolute-backports_universe_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_resolute-updates_restricted_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_resolute_universe_binary-amd64_Packages.lz4
A /var/lib/apt/lists/auxfiles
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_resolute-updates_InRelease
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_resolute-updates_universe_binary-amd64_Packages.lz4
A /var/lib/apt/lists/lock
A /var/lib/apt/lists/partial
A /var/lib/apt/lists/security.ubuntu.com_ubuntu_dists_resolute-security_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/security.ubuntu.com_ubuntu_dists_resolute-security_multiverse_binary-amd64_Packages.lz4
A /var/lib/apt/lists/security.ubuntu.com_ubuntu_dists_resolute-security_restricted_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_resolute-updates_main_binary-amd64_Packages.lz4
[exit 0]
```

## `docker exec -it tubu apt-get update`

```text
Hit:1 http://security.ubuntu.com/ubuntu resolute-security InRelease
Hit:2 http://archive.ubuntu.com/ubuntu resolute InRelease
Hit:3 http://archive.ubuntu.com/ubuntu resolute-updates InRelease
Hit:4 http://archive.ubuntu.com/ubuntu resolute-backports InRelease
Reading package lists... Done
[exit 0]
```

## `docker exec -it tuba apt-get install -y curl`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
Solving dependencies... Done
The following additional packages will be installed:
  bash-completion ca-certificates krb5-locales libbrotli1 libcurl4t64 libffi8 libgnutls30t64 libgssapi-krb5-2 libhogweed6t64 libidn2-0 libk5crypto3
  libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2 libnettle8t64 libnghttp2-14 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules
  libsasl2-modules-db libssh2-1t64 libtasn1-6 libunistring5 openssl publicsuffix
Suggested packages:
  gnutls-bin krb5-doc krb5-user libsasl2-modules-gssapi-mit | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp libsasl2-modules-sql
The following NEW packages will be installed:
  bash-completion ca-certificates curl krb5-locales libbrotli1 libcurl4t64 libffi8 libgnutls30t64 libgssapi-krb5-2 libhogweed6t64 libidn2-0 libk5crypto3
  libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2 libnettle8t64 libnghttp2-14 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules
  libsasl2-modules-db libssh2-1t64 libtasn1-6 libunistring5 openssl publicsuffix
0 upgraded, 30 newly installed, 0 to remove and 26 not upgraded.
Need to get 6592 kB of archives.
After this operation, 20.1 MB of additional disk space will be used.
Get:1 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 openssl amd64 3.5.5-1ubuntu3.8 [1243 kB]
Get:2 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 ca-certificates all 20261130ubuntu0.26.04.1 [131 kB]
Get:3 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 krb5-locales all 1.22.1-2ubuntu4.4 [15.3 kB]
Get:4 http://archive.ubuntu.com/ubuntu resolute/main amd64 libffi8 amd64 3.5.2-4 [26.3 kB]
Get:5 http://archive.ubuntu.com/ubuntu resolute/main amd64 libnettle8t64 amd64 3.10.2-1 [185 kB]
Get:6 http://archive.ubuntu.com/ubuntu resolute/main amd64 libhogweed6t64 amd64 3.10.2-1 [201 kB]
Get:7 http://archive.ubuntu.com/ubuntu resolute/main amd64 libunistring5 amd64 1.3-2build1 [610 kB]
Get:8 http://archive.ubuntu.com/ubuntu resolute/main amd64 libidn2-0 amd64 2.3.8-4build1 [67.6 kB]
Get:9 http://archive.ubuntu.com/ubuntu resolute/main amd64 libp11-kit0 amd64 0.26.2-2 [313 kB]
Get:10 http://archive.ubuntu.com/ubuntu resolute/main amd64 libtasn1-6 amd64 4.21.0-2 [45.3 kB]
Get:11 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libgnutls30t64 amd64 3.8.12-2ubuntu1.1 [1029 kB]
Get:12 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libkrb5support0 amd64 1.22.1-2ubuntu4.4 [35.1 kB]
Get:13 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libk5crypto3 amd64 1.22.1-2ubuntu4.4 [82.0 kB]
Get:14 http://archive.ubuntu.com/ubuntu resolute/main amd64 libkeyutils1 amd64 1.6.3-6ubuntu3 [10.6 kB]
Get:15 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libkrb5-3 amd64 1.22.1-2ubuntu4.4 [361 kB]
Get:16 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libgssapi-krb5-2 amd64 1.22.1-2ubuntu4.4 [147 kB]
Get:17 http://archive.ubuntu.com/ubuntu resolute/main amd64 bash-completion all 1:2.16.0-8build1 [214 kB]
Get:18 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libnghttp2-14 amd64 1.68.0-2ubuntu0.3 [71.2 kB]
Get:19 http://archive.ubuntu.com/ubuntu resolute/main amd64 libpsl5t64 amd64 0.21.2-1.1build2 [59.5 kB]
Get:20 http://archive.ubuntu.com/ubuntu resolute/main amd64 publicsuffix all 20260129.1928-1 [139 kB]
Get:21 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libbrotli1 amd64 1.2.0-3ubuntu0.1 [343 kB]
Get:22 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libsasl2-modules-db amd64 2.1.28+dfsg1-9ubuntu3.1 [18.5 kB]
Get:23 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libsasl2-2 amd64 2.1.28+dfsg1-9ubuntu3.1 [54.0 kB]
Get:24 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libldap-common all 2.6.13+dfsg-0ubuntu0.26.04.1 [25.8 kB]
Get:25 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libldap2 amd64 2.6.13+dfsg-0ubuntu0.26.04.1 [194 kB]
Get:26 http://archive.ubuntu.com/ubuntu resolute/main amd64 librtmp1 amd64 2.4+20151223.gitfa8646d.1-3 [59.0 kB]
Get:27 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libssh2-1t64 amd64 1.11.1-1ubuntu0.26.04.4 [138 kB]
Get:28 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libcurl4t64 amd64 8.18.0-1ubuntu2.9 [431 kB]
Get:29 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 curl amd64 8.18.0-1ubuntu2.9 [272 kB]
Get:30 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libsasl2-modules amd64 2.1.28+dfsg1-9ubuntu3.1 [68.6 kB]
Fetched 6592 kB in 8s (848 kB/s)
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79, <STDIN> line 30.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8, <STDIN> line 30.)
debconf: falling back to frontend: Teletype
Preconfiguring packages ...
Selecting previously unselected package openssl.
(Reading database ... 7789 files and directories currently installed.)
Preparing to unpack .../00-openssl_3.5.5-1ubuntu3.8_amd64.deb ...
Unpacking openssl (3.5.5-1ubuntu3.8) ...
Selecting previously unselected package ca-certificates.
Preparing to unpack .../01-ca-certificates_20261130ubuntu0.26.04.1_all.deb ...
Unpacking ca-certificates (20261130ubuntu0.26.04.1) ...
Selecting previously unselected package krb5-locales.
Preparing to unpack .../02-krb5-locales_1.22.1-2ubuntu4.4_all.deb ...
Unpacking krb5-locales (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libffi8:amd64.
Preparing to unpack .../03-libffi8_3.5.2-4_amd64.deb ...
Unpacking libffi8:amd64 (3.5.2-4) ...
Selecting previously unselected package libnettle8t64:amd64.
Preparing to unpack .../04-libnettle8t64_3.10.2-1_amd64.deb ...
Unpacking libnettle8t64:amd64 (3.10.2-1) ...
Selecting previously unselected package libhogweed6t64:amd64.
Preparing to unpack .../05-libhogweed6t64_3.10.2-1_amd64.deb ...
Unpacking libhogweed6t64:amd64 (3.10.2-1) ...
Selecting previously unselected package libunistring5:amd64.
Preparing to unpack .../06-libunistring5_1.3-2build1_amd64.deb ...
Unpacking libunistring5:amd64 (1.3-2build1) ...
Selecting previously unselected package libidn2-0:amd64.
Preparing to unpack .../07-libidn2-0_2.3.8-4build1_amd64.deb ...
Unpacking libidn2-0:amd64 (2.3.8-4build1) ...
Selecting previously unselected package libp11-kit0:amd64.
Preparing to unpack .../08-libp11-kit0_0.26.2-2_amd64.deb ...
Unpacking libp11-kit0:amd64 (0.26.2-2) ...
Selecting previously unselected package libtasn1-6:amd64.
Preparing to unpack .../09-libtasn1-6_4.21.0-2_amd64.deb ...
Unpacking libtasn1-6:amd64 (4.21.0-2) ...
Selecting previously unselected package libgnutls30t64:amd64.
Preparing to unpack .../10-libgnutls30t64_3.8.12-2ubuntu1.1_amd64.deb ...
Unpacking libgnutls30t64:amd64 (3.8.12-2ubuntu1.1) ...
Selecting previously unselected package libkrb5support0:amd64.
Preparing to unpack .../11-libkrb5support0_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libkrb5support0:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libk5crypto3:amd64.
Preparing to unpack .../12-libk5crypto3_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libk5crypto3:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libkeyutils1:amd64.
Preparing to unpack .../13-libkeyutils1_1.6.3-6ubuntu3_amd64.deb ...
Unpacking libkeyutils1:amd64 (1.6.3-6ubuntu3) ...
Selecting previously unselected package libkrb5-3:amd64.
Preparing to unpack .../14-libkrb5-3_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libkrb5-3:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libgssapi-krb5-2:amd64.
Preparing to unpack .../15-libgssapi-krb5-2_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libgssapi-krb5-2:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package bash-completion.
Preparing to unpack .../16-bash-completion_1%3a2.16.0-8build1_all.deb ...
Unpacking bash-completion (1:2.16.0-8build1) ...
Selecting previously unselected package libnghttp2-14:amd64.
Preparing to unpack .../17-libnghttp2-14_1.68.0-2ubuntu0.3_amd64.deb ...
Unpacking libnghttp2-14:amd64 (1.68.0-2ubuntu0.3) ...
Selecting previously unselected package libpsl5t64:amd64.
Preparing to unpack .../18-libpsl5t64_0.21.2-1.1build2_amd64.deb ...
Unpacking libpsl5t64:amd64 (0.21.2-1.1build2) ...
Selecting previously unselected package publicsuffix.
Preparing to unpack .../19-publicsuffix_20260129.1928-1_all.deb ...
Unpacking publicsuffix (20260129.1928-1) ...
Selecting previously unselected package libbrotli1:amd64.
Preparing to unpack .../20-libbrotli1_1.2.0-3ubuntu0.1_amd64.deb ...
Unpacking libbrotli1:amd64 (1.2.0-3ubuntu0.1) ...
Selecting previously unselected package libsasl2-modules-db:amd64.
Preparing to unpack .../21-libsasl2-modules-db_2.1.28+dfsg1-9ubuntu3.1_amd64.deb ...
Unpacking libsasl2-modules-db:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Selecting previously unselected package libsasl2-2:amd64.
Preparing to unpack .../22-libsasl2-2_2.1.28+dfsg1-9ubuntu3.1_amd64.deb ...
Unpacking libsasl2-2:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Selecting previously unselected package libldap-common.
Preparing to unpack .../23-libldap-common_2.6.13+dfsg-0ubuntu0.26.04.1_all.deb ...
Unpacking libldap-common (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Selecting previously unselected package libldap2:amd64.
Preparing to unpack .../24-libldap2_2.6.13+dfsg-0ubuntu0.26.04.1_amd64.deb ...
Unpacking libldap2:amd64 (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Selecting previously unselected package librtmp1:amd64.
Preparing to unpack .../25-librtmp1_2.4+20151223.gitfa8646d.1-3_amd64.deb ...
Unpacking librtmp1:amd64 (2.4+20151223.gitfa8646d.1-3) ...
Selecting previously unselected package libssh2-1t64:amd64.
Preparing to unpack .../26-libssh2-1t64_1.11.1-1ubuntu0.26.04.4_amd64.deb ...
Unpacking libssh2-1t64:amd64 (1.11.1-1ubuntu0.26.04.4) ...
Selecting previously unselected package libcurl4t64:amd64.
Preparing to unpack .../27-libcurl4t64_8.18.0-1ubuntu2.9_amd64.deb ...
Unpacking libcurl4t64:amd64 (8.18.0-1ubuntu2.9) ...
Selecting previously unselected package curl.
Preparing to unpack .../28-curl_8.18.0-1ubuntu2.9_amd64.deb ...
Unpacking curl (8.18.0-1ubuntu2.9) ...
Selecting previously unselected package libsasl2-modules:amd64.
Preparing to unpack .../29-libsasl2-modules_2.1.28+dfsg1-9ubuntu3.1_amd64.deb ...
Unpacking libsasl2-modules:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libkeyutils1:amd64 (1.6.3-6ubuntu3) ...
Setting up libbrotli1:amd64 (1.2.0-3ubuntu0.1) ...
Setting up libsasl2-modules:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libnghttp2-14:amd64 (1.68.0-2ubuntu0.3) ...
Setting up krb5-locales (1.22.1-2ubuntu4.4) ...
Setting up libldap-common (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Setting up libkrb5support0:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libsasl2-modules-db:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libnettle8t64:amd64 (3.10.2-1) ...
Setting up bash-completion (1:2.16.0-8build1) ...
Setting up libunistring5:amd64 (1.3-2build1) ...
Setting up libk5crypto3:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libsasl2-2:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libffi8:amd64 (3.5.2-4) ...
Setting up libhogweed6t64:amd64 (3.10.2-1) ...
Setting up libtasn1-6:amd64 (4.21.0-2) ...
Setting up libkrb5-3:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libssh2-1t64:amd64 (1.11.1-1ubuntu0.26.04.4) ...
Setting up openssl (3.5.5-1ubuntu3.8) ...
Setting up publicsuffix (20260129.1928-1) ...
Setting up libldap2:amd64 (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Setting up libidn2-0:amd64 (2.3.8-4build1) ...
Setting up ca-certificates (20261130ubuntu0.26.04.1) ...
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)
debconf: falling back to frontend: Teletype
Updating certificates in /etc/ssl/certs...
112 added, 0 removed; done.
Running hooks in /etc/ca-certificates/update.d...
done.
Setting up libp11-kit0:amd64 (0.26.2-2) ...
Setting up libgssapi-krb5-2:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libgnutls30t64:amd64 (3.8.12-2ubuntu1.1) ...
Setting up libpsl5t64:amd64 (0.21.2-1.1build2) ...
Setting up librtmp1:amd64 (2.4+20151223.gitfa8646d.1-3) ...
Setting up libcurl4t64:amd64 (8.18.0-1ubuntu2.9) ...
Setting up curl (8.18.0-1ubuntu2.9) ...
Processing triggers for libc-bin (2.43-2ubuntu2.7) ...
[exit 0]
```

## `docker exec -it tuba apt-get install -y curl`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
curl is already the newest version (8.18.0-1ubuntu2.9).
Solving dependencies... Done
0 upgraded, 0 newly installed, 0 to remove and 26 not upgraded.
[exit 0]
```

## `docker exec -it tuba apt-get install -y iputils-ping`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
Solving dependencies... Done
The following additional packages will be installed:
  libcap2 linux-sysctl-defaults
The following NEW packages will be installed:
  iputils-ping libcap2 linux-sysctl-defaults
0 upgraded, 3 newly installed, 0 to remove and 26 not upgraded.
Need to get 82.5 kB of archives.
After this operation, 312 kB of additional disk space will be used.
Get:1 http://archive.ubuntu.com/ubuntu resolute/main amd64 libcap2 amd64 1:2.75-10ubuntu2 [29.3 kB]
Get:2 http://archive.ubuntu.com/ubuntu resolute/main amd64 iputils-ping amd64 3:20250605-1ubuntu1 [47.1 kB]
Get:3 http://archive.ubuntu.com/ubuntu resolute/main amd64 linux-sysctl-defaults all 4.15ubuntu5 [6208 B]
Fetched 82.5 kB in 1s (59.2 kB/s)
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79, <STDIN> line 3.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8, <STDIN> line 3.)
debconf: falling back to frontend: Teletype
Selecting previously unselected package libcap2:amd64.
(Reading database ... 9604 files and directories currently installed.)
Preparing to unpack .../libcap2_1%3a2.75-10ubuntu2_amd64.deb ...
Unpacking libcap2:amd64 (1:2.75-10ubuntu2) ...
Selecting previously unselected package iputils-ping.
Preparing to unpack .../iputils-ping_3%3a20250605-1ubuntu1_amd64.deb ...
Unpacking iputils-ping (3:20250605-1ubuntu1) ...
Selecting previously unselected package linux-sysctl-defaults.
Preparing to unpack .../linux-sysctl-defaults_4.15ubuntu5_all.deb ...
Unpacking linux-sysctl-defaults (4.15ubuntu5) ...
Setting up libcap2:amd64 (1:2.75-10ubuntu2) ...
Setting up linux-sysctl-defaults (4.15ubuntu5) ...
Setting up iputils-ping (3:20250605-1ubuntu1) ...
/var/lib/dpkg/info/iputils-ping.postinst: 8: setcap: not found
Processing triggers for procps (2:4.0.4-9ubuntu1) ...
procps: Applying updated sysctl configuration
sysctl: setting key "kernel.sysrq", ignoring: Read-only file system
sysctl: setting key "kernel.core_uses_pid", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.eth0.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.lo.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.accept_source_route", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.eth0.accept_source_route", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.lo.accept_source_route", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.promote_secondaries", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.eth0.promote_secondaries", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.lo.promote_secondaries", ignoring: Read-only file system
sysctl: setting key "net.ipv4.ping_group_range", ignoring: Read-only file system
sysctl: setting key "fs.protected_hardlinks", ignoring: Read-only file system
sysctl: setting key "fs.protected_symlinks", ignoring: Read-only file system
sysctl: setting key "fs.protected_regular", ignoring: Read-only file system
sysctl: setting key "fs.protected_fifos", ignoring: Read-only file system
sysctl: setting key "vm.max_map_count", ignoring: Read-only file system
sysctl: setting key "kernel.printk", ignoring: Read-only file system
sysctl: setting key "net.ipv6.conf.all.use_tempaddr", ignoring: Read-only file system
sysctl: setting key "net.ipv6.conf.default.use_tempaddr", ignoring: Read-only file system
sysctl: setting key "kernel.kptr_restrict", ignoring: Read-only file system
sysctl: setting key "kernel.sysrq", ignoring: Read-only file system
sysctl: setting key "vm.max_map_count", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.all.rp_filter", ignoring: Read-only file system
sysctl: setting key "kernel.yama.ptrace_scope", ignoring: Read-only file system
sysctl: setting key "vm.mmap_min_addr", ignoring: Read-only file system
Processing triggers for libc-bin (2.43-2ubuntu2.7) ...
[exit 0]
```

## `docker exec tuba curl http://localhost`

```text
  % Total    % Received % Xferd  Average Speed  Time    Time    Time   Current
                                 Dload  Upload  Total   Spent   Left   Speed
  0      0   0      0   0      0      0      0                              0
curl: (7) Failed to connect to localhost port 80 after 3 ms: Could not connect to server
[exit 7]
```

## `docker exec tuba curl -s http://localhost`

```text
(no output)
[exit 7]
```

## `docker exec -it tuba curl http://localhost`

```text
curl: (7) Failed to connect to localhost port 80 after 0 ms: Could not connect to server
[exit 7]
```

## `docker exec -it tuba curl http://nosuch`

```text
curl: (6) Could not resolve host: nosuch
[exit 6]
```

## `docker exec tuba curl`

```text
curl: try 'curl --help' or 'curl --manual' for more information
[exit 2]
```

## `docker exec -it tubb apt-get install -y iputils-ping`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
Solving dependencies... Done
The following additional packages will be installed:
  libcap2 libidn2-0 libunistring5 linux-sysctl-defaults
The following NEW packages will be installed:
  iputils-ping libcap2 libidn2-0 libunistring5 linux-sysctl-defaults
0 upgraded, 5 newly installed, 0 to remove and 26 not upgraded.
Need to get 761 kB of archives.
After this operation, 2677 kB of additional disk space will be used.
Get:1 http://archive.ubuntu.com/ubuntu resolute/main amd64 libcap2 amd64 1:2.75-10ubuntu2 [29.3 kB]
Get:2 http://archive.ubuntu.com/ubuntu resolute/main amd64 libunistring5 amd64 1.3-2build1 [610 kB]
Get:3 http://archive.ubuntu.com/ubuntu resolute/main amd64 libidn2-0 amd64 2.3.8-4build1 [67.6 kB]
Get:4 http://archive.ubuntu.com/ubuntu resolute/main amd64 iputils-ping amd64 3:20250605-1ubuntu1 [47.1 kB]
Get:5 http://archive.ubuntu.com/ubuntu resolute/main amd64 linux-sysctl-defaults all 4.15ubuntu5 [6208 B]
Fetched 761 kB in 4s (192 kB/s)
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79, <STDIN> line 5.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8, <STDIN> line 5.)
debconf: falling back to frontend: Teletype
Selecting previously unselected package libcap2:amd64.
(Reading database ... 7789 files and directories currently installed.)
Preparing to unpack .../libcap2_1%3a2.75-10ubuntu2_amd64.deb ...
Unpacking libcap2:amd64 (1:2.75-10ubuntu2) ...
Selecting previously unselected package libunistring5:amd64.
Preparing to unpack .../libunistring5_1.3-2build1_amd64.deb ...
Unpacking libunistring5:amd64 (1.3-2build1) ...
Selecting previously unselected package libidn2-0:amd64.
Preparing to unpack .../libidn2-0_2.3.8-4build1_amd64.deb ...
Unpacking libidn2-0:amd64 (2.3.8-4build1) ...
Selecting previously unselected package iputils-ping.
Preparing to unpack .../iputils-ping_3%3a20250605-1ubuntu1_amd64.deb ...
Unpacking iputils-ping (3:20250605-1ubuntu1) ...
Selecting previously unselected package linux-sysctl-defaults.
Preparing to unpack .../linux-sysctl-defaults_4.15ubuntu5_all.deb ...
Unpacking linux-sysctl-defaults (4.15ubuntu5) ...
Setting up libcap2:amd64 (1:2.75-10ubuntu2) ...
Setting up linux-sysctl-defaults (4.15ubuntu5) ...
Setting up libunistring5:amd64 (1.3-2build1) ...
Setting up libidn2-0:amd64 (2.3.8-4build1) ...
Setting up iputils-ping (3:20250605-1ubuntu1) ...
/var/lib/dpkg/info/iputils-ping.postinst: 8: setcap: not found
Processing triggers for procps (2:4.0.4-9ubuntu1) ...
procps: Applying updated sysctl configuration
sysctl: setting key "kernel.sysrq", ignoring: Read-only file system
sysctl: setting key "kernel.core_uses_pid", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.eth0.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.lo.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.accept_source_route", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.eth0.accept_source_route", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.lo.accept_source_route", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.promote_secondaries", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.eth0.promote_secondaries", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.lo.promote_secondaries", ignoring: Read-only file system
sysctl: setting key "net.ipv4.ping_group_range", ignoring: Read-only file system
sysctl: setting key "fs.protected_hardlinks", ignoring: Read-only file system
sysctl: setting key "fs.protected_symlinks", ignoring: Read-only file system
sysctl: setting key "fs.protected_regular", ignoring: Read-only file system
sysctl: setting key "fs.protected_fifos", ignoring: Read-only file system
sysctl: setting key "vm.max_map_count", ignoring: Read-only file system
sysctl: setting key "kernel.printk", ignoring: Read-only file system
sysctl: setting key "net.ipv6.conf.all.use_tempaddr", ignoring: Read-only file system
sysctl: setting key "net.ipv6.conf.default.use_tempaddr", ignoring: Read-only file system
sysctl: setting key "kernel.kptr_restrict", ignoring: Read-only file system
sysctl: setting key "kernel.sysrq", ignoring: Read-only file system
sysctl: setting key "vm.max_map_count", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.all.rp_filter", ignoring: Read-only file system
sysctl: setting key "kernel.yama.ptrace_scope", ignoring: Read-only file system
sysctl: setting key "vm.mmap_min_addr", ignoring: Read-only file system
Processing triggers for libc-bin (2.43-2ubuntu2.7) ...
[exit 0]
```

## `docker exec -it tubb apt-get install -y curl`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
Solving dependencies... Done
The following additional packages will be installed:
  bash-completion ca-certificates krb5-locales libbrotli1 libcurl4t64 libffi8 libgnutls30t64 libgssapi-krb5-2 libhogweed6t64 libk5crypto3 libkeyutils1
  libkrb5-3 libkrb5support0 libldap-common libldap2 libnettle8t64 libnghttp2-14 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules
  libsasl2-modules-db libssh2-1t64 libtasn1-6 openssl publicsuffix
Suggested packages:
  gnutls-bin krb5-doc krb5-user libsasl2-modules-gssapi-mit | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp libsasl2-modules-sql
The following NEW packages will be installed:
  bash-completion ca-certificates curl krb5-locales libbrotli1 libcurl4t64 libffi8 libgnutls30t64 libgssapi-krb5-2 libhogweed6t64 libk5crypto3 libkeyutils1
  libkrb5-3 libkrb5support0 libldap-common libldap2 libnettle8t64 libnghttp2-14 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules
  libsasl2-modules-db libssh2-1t64 libtasn1-6 openssl publicsuffix
0 upgraded, 28 newly installed, 0 to remove and 26 not upgraded.
Need to get 5913 kB of archives.
After this operation, 17.7 MB of additional disk space will be used.
Get:1 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 openssl amd64 3.5.5-1ubuntu3.8 [1243 kB]
Get:2 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 ca-certificates all 20261130ubuntu0.26.04.1 [131 kB]
Get:3 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 krb5-locales all 1.22.1-2ubuntu4.4 [15.3 kB]
Get:4 http://archive.ubuntu.com/ubuntu resolute/main amd64 libffi8 amd64 3.5.2-4 [26.3 kB]
Get:5 http://archive.ubuntu.com/ubuntu resolute/main amd64 libnettle8t64 amd64 3.10.2-1 [185 kB]
Get:6 http://archive.ubuntu.com/ubuntu resolute/main amd64 libhogweed6t64 amd64 3.10.2-1 [201 kB]
Get:7 http://archive.ubuntu.com/ubuntu resolute/main amd64 libp11-kit0 amd64 0.26.2-2 [313 kB]
Get:8 http://archive.ubuntu.com/ubuntu resolute/main amd64 libtasn1-6 amd64 4.21.0-2 [45.3 kB]
Get:9 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libgnutls30t64 amd64 3.8.12-2ubuntu1.1 [1029 kB]
Get:10 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libkrb5support0 amd64 1.22.1-2ubuntu4.4 [35.1 kB]
Get:11 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libk5crypto3 amd64 1.22.1-2ubuntu4.4 [82.0 kB]
Get:12 http://archive.ubuntu.com/ubuntu resolute/main amd64 libkeyutils1 amd64 1.6.3-6ubuntu3 [10.6 kB]
Get:13 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libkrb5-3 amd64 1.22.1-2ubuntu4.4 [361 kB]
Get:14 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libgssapi-krb5-2 amd64 1.22.1-2ubuntu4.4 [147 kB]
Get:15 http://archive.ubuntu.com/ubuntu resolute/main amd64 bash-completion all 1:2.16.0-8build1 [214 kB]
Get:16 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libnghttp2-14 amd64 1.68.0-2ubuntu0.3 [71.2 kB]
Get:17 http://archive.ubuntu.com/ubuntu resolute/main amd64 libpsl5t64 amd64 0.21.2-1.1build2 [59.5 kB]
Get:18 http://archive.ubuntu.com/ubuntu resolute/main amd64 publicsuffix all 20260129.1928-1 [139 kB]
Get:19 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libbrotli1 amd64 1.2.0-3ubuntu0.1 [343 kB]
Get:20 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libsasl2-modules-db amd64 2.1.28+dfsg1-9ubuntu3.1 [18.5 kB]
Get:21 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libsasl2-2 amd64 2.1.28+dfsg1-9ubuntu3.1 [54.0 kB]
Get:22 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libldap-common all 2.6.13+dfsg-0ubuntu0.26.04.1 [25.8 kB]
Get:23 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libldap2 amd64 2.6.13+dfsg-0ubuntu0.26.04.1 [194 kB]
Get:24 http://archive.ubuntu.com/ubuntu resolute/main amd64 librtmp1 amd64 2.4+20151223.gitfa8646d.1-3 [59.0 kB]
Get:25 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libssh2-1t64 amd64 1.11.1-1ubuntu0.26.04.4 [138 kB]
Get:26 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libcurl4t64 amd64 8.18.0-1ubuntu2.9 [431 kB]
Get:27 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 curl amd64 8.18.0-1ubuntu2.9 [272 kB]
Get:28 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libsasl2-modules amd64 2.1.28+dfsg1-9ubuntu3.1 [68.6 kB]
Fetched 5913 kB in 6s (975 kB/s)
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79, <STDIN> line 28.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8, <STDIN> line 28.)
debconf: falling back to frontend: Teletype
Preconfiguring packages ...
Selecting previously unselected package openssl.
(Reading database ... 7824 files and directories currently installed.)
Preparing to unpack .../00-openssl_3.5.5-1ubuntu3.8_amd64.deb ...
Unpacking openssl (3.5.5-1ubuntu3.8) ...
Selecting previously unselected package ca-certificates.
Preparing to unpack .../01-ca-certificates_20261130ubuntu0.26.04.1_all.deb ...
Unpacking ca-certificates (20261130ubuntu0.26.04.1) ...
Selecting previously unselected package krb5-locales.
Preparing to unpack .../02-krb5-locales_1.22.1-2ubuntu4.4_all.deb ...
Unpacking krb5-locales (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libffi8:amd64.
Preparing to unpack .../03-libffi8_3.5.2-4_amd64.deb ...
Unpacking libffi8:amd64 (3.5.2-4) ...
Selecting previously unselected package libnettle8t64:amd64.
Preparing to unpack .../04-libnettle8t64_3.10.2-1_amd64.deb ...
Unpacking libnettle8t64:amd64 (3.10.2-1) ...
Selecting previously unselected package libhogweed6t64:amd64.
Preparing to unpack .../05-libhogweed6t64_3.10.2-1_amd64.deb ...
Unpacking libhogweed6t64:amd64 (3.10.2-1) ...
Selecting previously unselected package libp11-kit0:amd64.
Preparing to unpack .../06-libp11-kit0_0.26.2-2_amd64.deb ...
Unpacking libp11-kit0:amd64 (0.26.2-2) ...
Selecting previously unselected package libtasn1-6:amd64.
Preparing to unpack .../07-libtasn1-6_4.21.0-2_amd64.deb ...
Unpacking libtasn1-6:amd64 (4.21.0-2) ...
Selecting previously unselected package libgnutls30t64:amd64.
Preparing to unpack .../08-libgnutls30t64_3.8.12-2ubuntu1.1_amd64.deb ...
Unpacking libgnutls30t64:amd64 (3.8.12-2ubuntu1.1) ...
Selecting previously unselected package libkrb5support0:amd64.
Preparing to unpack .../09-libkrb5support0_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libkrb5support0:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libk5crypto3:amd64.
Preparing to unpack .../10-libk5crypto3_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libk5crypto3:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libkeyutils1:amd64.
Preparing to unpack .../11-libkeyutils1_1.6.3-6ubuntu3_amd64.deb ...
Unpacking libkeyutils1:amd64 (1.6.3-6ubuntu3) ...
Selecting previously unselected package libkrb5-3:amd64.
Preparing to unpack .../12-libkrb5-3_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libkrb5-3:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libgssapi-krb5-2:amd64.
Preparing to unpack .../13-libgssapi-krb5-2_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libgssapi-krb5-2:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package bash-completion.
Preparing to unpack .../14-bash-completion_1%3a2.16.0-8build1_all.deb ...
Unpacking bash-completion (1:2.16.0-8build1) ...
Selecting previously unselected package libnghttp2-14:amd64.
Preparing to unpack .../15-libnghttp2-14_1.68.0-2ubuntu0.3_amd64.deb ...
Unpacking libnghttp2-14:amd64 (1.68.0-2ubuntu0.3) ...
Selecting previously unselected package libpsl5t64:amd64.
Preparing to unpack .../16-libpsl5t64_0.21.2-1.1build2_amd64.deb ...
Unpacking libpsl5t64:amd64 (0.21.2-1.1build2) ...
Selecting previously unselected package publicsuffix.
Preparing to unpack .../17-publicsuffix_20260129.1928-1_all.deb ...
Unpacking publicsuffix (20260129.1928-1) ...
Selecting previously unselected package libbrotli1:amd64.
Preparing to unpack .../18-libbrotli1_1.2.0-3ubuntu0.1_amd64.deb ...
Unpacking libbrotli1:amd64 (1.2.0-3ubuntu0.1) ...
Selecting previously unselected package libsasl2-modules-db:amd64.
Preparing to unpack .../19-libsasl2-modules-db_2.1.28+dfsg1-9ubuntu3.1_amd64.deb ...
Unpacking libsasl2-modules-db:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Selecting previously unselected package libsasl2-2:amd64.
Preparing to unpack .../20-libsasl2-2_2.1.28+dfsg1-9ubuntu3.1_amd64.deb ...
Unpacking libsasl2-2:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Selecting previously unselected package libldap-common.
Preparing to unpack .../21-libldap-common_2.6.13+dfsg-0ubuntu0.26.04.1_all.deb ...
Unpacking libldap-common (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Selecting previously unselected package libldap2:amd64.
Preparing to unpack .../22-libldap2_2.6.13+dfsg-0ubuntu0.26.04.1_amd64.deb ...
Unpacking libldap2:amd64 (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Selecting previously unselected package librtmp1:amd64.
Preparing to unpack .../23-librtmp1_2.4+20151223.gitfa8646d.1-3_amd64.deb ...
Unpacking librtmp1:amd64 (2.4+20151223.gitfa8646d.1-3) ...
Selecting previously unselected package libssh2-1t64:amd64.
Preparing to unpack .../24-libssh2-1t64_1.11.1-1ubuntu0.26.04.4_amd64.deb ...
Unpacking libssh2-1t64:amd64 (1.11.1-1ubuntu0.26.04.4) ...
Selecting previously unselected package libcurl4t64:amd64.
Preparing to unpack .../25-libcurl4t64_8.18.0-1ubuntu2.9_amd64.deb ...
Unpacking libcurl4t64:amd64 (8.18.0-1ubuntu2.9) ...
Selecting previously unselected package curl.
Preparing to unpack .../26-curl_8.18.0-1ubuntu2.9_amd64.deb ...
Unpacking curl (8.18.0-1ubuntu2.9) ...
Selecting previously unselected package libsasl2-modules:amd64.
Preparing to unpack .../27-libsasl2-modules_2.1.28+dfsg1-9ubuntu3.1_amd64.deb ...
Unpacking libsasl2-modules:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libkeyutils1:amd64 (1.6.3-6ubuntu3) ...
Setting up libbrotli1:amd64 (1.2.0-3ubuntu0.1) ...
Setting up libsasl2-modules:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libpsl5t64:amd64 (0.21.2-1.1build2) ...
Setting up libnghttp2-14:amd64 (1.68.0-2ubuntu0.3) ...
Setting up krb5-locales (1.22.1-2ubuntu4.4) ...
Setting up libldap-common (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Setting up libkrb5support0:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libsasl2-modules-db:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libnettle8t64:amd64 (3.10.2-1) ...
Setting up bash-completion (1:2.16.0-8build1) ...
Setting up libk5crypto3:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libsasl2-2:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libffi8:amd64 (3.5.2-4) ...
Setting up libhogweed6t64:amd64 (3.10.2-1) ...
Setting up libtasn1-6:amd64 (4.21.0-2) ...
Setting up libkrb5-3:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libssh2-1t64:amd64 (1.11.1-1ubuntu0.26.04.4) ...
Setting up openssl (3.5.5-1ubuntu3.8) ...
Setting up publicsuffix (20260129.1928-1) ...
Setting up libldap2:amd64 (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Setting up ca-certificates (20261130ubuntu0.26.04.1) ...
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)
debconf: falling back to frontend: Teletype
Updating certificates in /etc/ssl/certs...
112 added, 0 removed; done.
Running hooks in /etc/ca-certificates/update.d...
done.
Setting up libp11-kit0:amd64 (0.26.2-2) ...
Setting up libgssapi-krb5-2:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libgnutls30t64:amd64 (3.8.12-2ubuntu1.1) ...
Setting up librtmp1:amd64 (2.4+20151223.gitfa8646d.1-3) ...
Setting up libcurl4t64:amd64 (8.18.0-1ubuntu2.9) ...
Setting up curl (8.18.0-1ubuntu2.9) ...
Processing triggers for libc-bin (2.43-2ubuntu2.7) ...
[exit 0]
```

## `docker exec -it tubc apt-get install -y curl iputils-ping`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
Solving dependencies... Done
The following additional packages will be installed:
  bash-completion ca-certificates krb5-locales libbrotli1 libcap2 libcurl4t64 libffi8 libgnutls30t64 libgssapi-krb5-2 libhogweed6t64 libidn2-0 libk5crypto3
  libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2 libnettle8t64 libnghttp2-14 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules
  libsasl2-modules-db libssh2-1t64 libtasn1-6 libunistring5 linux-sysctl-defaults openssl publicsuffix
Suggested packages:
  gnutls-bin krb5-doc krb5-user libsasl2-modules-gssapi-mit | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp libsasl2-modules-sql
The following NEW packages will be installed:
  bash-completion ca-certificates curl iputils-ping krb5-locales libbrotli1 libcap2 libcurl4t64 libffi8 libgnutls30t64 libgssapi-krb5-2 libhogweed6t64
  libidn2-0 libk5crypto3 libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2 libnettle8t64 libnghttp2-14 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2
  libsasl2-modules libsasl2-modules-db libssh2-1t64 libtasn1-6 libunistring5 linux-sysctl-defaults openssl publicsuffix
0 upgraded, 33 newly installed, 0 to remove and 26 not upgraded.
Need to get 6674 kB of archives.
After this operation, 20.4 MB of additional disk space will be used.
Get:1 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 openssl amd64 3.5.5-1ubuntu3.8 [1243 kB]
Get:2 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 ca-certificates all 20261130ubuntu0.26.04.1 [131 kB]
Get:3 http://archive.ubuntu.com/ubuntu resolute/main amd64 libcap2 amd64 1:2.75-10ubuntu2 [29.3 kB]
Get:4 http://archive.ubuntu.com/ubuntu resolute/main amd64 libunistring5 amd64 1.3-2build1 [610 kB]
Get:5 http://archive.ubuntu.com/ubuntu resolute/main amd64 libidn2-0 amd64 2.3.8-4build1 [67.6 kB]
Get:6 http://archive.ubuntu.com/ubuntu resolute/main amd64 iputils-ping amd64 3:20250605-1ubuntu1 [47.1 kB]
Get:7 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 krb5-locales all 1.22.1-2ubuntu4.4 [15.3 kB]
Get:8 http://archive.ubuntu.com/ubuntu resolute/main amd64 libffi8 amd64 3.5.2-4 [26.3 kB]
Get:9 http://archive.ubuntu.com/ubuntu resolute/main amd64 libnettle8t64 amd64 3.10.2-1 [185 kB]
Get:10 http://archive.ubuntu.com/ubuntu resolute/main amd64 libhogweed6t64 amd64 3.10.2-1 [201 kB]
Get:11 http://archive.ubuntu.com/ubuntu resolute/main amd64 libp11-kit0 amd64 0.26.2-2 [313 kB]
Get:12 http://archive.ubuntu.com/ubuntu resolute/main amd64 libtasn1-6 amd64 4.21.0-2 [45.3 kB]
Get:13 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libgnutls30t64 amd64 3.8.12-2ubuntu1.1 [1029 kB]
Get:14 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libkrb5support0 amd64 1.22.1-2ubuntu4.4 [35.1 kB]
Get:15 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libk5crypto3 amd64 1.22.1-2ubuntu4.4 [82.0 kB]
Get:16 http://archive.ubuntu.com/ubuntu resolute/main amd64 libkeyutils1 amd64 1.6.3-6ubuntu3 [10.6 kB]
Get:17 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libkrb5-3 amd64 1.22.1-2ubuntu4.4 [361 kB]
Get:18 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libgssapi-krb5-2 amd64 1.22.1-2ubuntu4.4 [147 kB]
Get:19 http://archive.ubuntu.com/ubuntu resolute/main amd64 linux-sysctl-defaults all 4.15ubuntu5 [6208 B]
Get:20 http://archive.ubuntu.com/ubuntu resolute/main amd64 bash-completion all 1:2.16.0-8build1 [214 kB]
Get:21 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libnghttp2-14 amd64 1.68.0-2ubuntu0.3 [71.2 kB]
Get:22 http://archive.ubuntu.com/ubuntu resolute/main amd64 libpsl5t64 amd64 0.21.2-1.1build2 [59.5 kB]
Get:23 http://archive.ubuntu.com/ubuntu resolute/main amd64 publicsuffix all 20260129.1928-1 [139 kB]
Get:24 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libbrotli1 amd64 1.2.0-3ubuntu0.1 [343 kB]
Get:25 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libsasl2-modules-db amd64 2.1.28+dfsg1-9ubuntu3.1 [18.5 kB]
Get:26 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libsasl2-2 amd64 2.1.28+dfsg1-9ubuntu3.1 [54.0 kB]
Get:27 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libldap-common all 2.6.13+dfsg-0ubuntu0.26.04.1 [25.8 kB]
Get:28 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libldap2 amd64 2.6.13+dfsg-0ubuntu0.26.04.1 [194 kB]
Get:29 http://archive.ubuntu.com/ubuntu resolute/main amd64 librtmp1 amd64 2.4+20151223.gitfa8646d.1-3 [59.0 kB]
Get:30 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libssh2-1t64 amd64 1.11.1-1ubuntu0.26.04.4 [138 kB]
Get:31 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libcurl4t64 amd64 8.18.0-1ubuntu2.9 [431 kB]
Get:32 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 curl amd64 8.18.0-1ubuntu2.9 [272 kB]
Get:33 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libsasl2-modules amd64 2.1.28+dfsg1-9ubuntu3.1 [68.6 kB]
Fetched 6674 kB in 13s (518 kB/s)
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79, <STDIN> line 33.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8, <STDIN> line 33.)
debconf: falling back to frontend: Teletype
Extracting templates from packages: 100%
Preconfiguring packages ...
Selecting previously unselected package openssl.
(Reading database ... 7789 files and directories currently installed.)
Preparing to unpack .../00-openssl_3.5.5-1ubuntu3.8_amd64.deb ...
Unpacking openssl (3.5.5-1ubuntu3.8) ...
Selecting previously unselected package ca-certificates.
Preparing to unpack .../01-ca-certificates_20261130ubuntu0.26.04.1_all.deb ...
Unpacking ca-certificates (20261130ubuntu0.26.04.1) ...
Selecting previously unselected package libcap2:amd64.
Preparing to unpack .../02-libcap2_1%3a2.75-10ubuntu2_amd64.deb ...
Unpacking libcap2:amd64 (1:2.75-10ubuntu2) ...
Selecting previously unselected package libunistring5:amd64.
Preparing to unpack .../03-libunistring5_1.3-2build1_amd64.deb ...
Unpacking libunistring5:amd64 (1.3-2build1) ...
Selecting previously unselected package libidn2-0:amd64.
Preparing to unpack .../04-libidn2-0_2.3.8-4build1_amd64.deb ...
Unpacking libidn2-0:amd64 (2.3.8-4build1) ...
Selecting previously unselected package iputils-ping.
Preparing to unpack .../05-iputils-ping_3%3a20250605-1ubuntu1_amd64.deb ...
Unpacking iputils-ping (3:20250605-1ubuntu1) ...
Selecting previously unselected package krb5-locales.
Preparing to unpack .../06-krb5-locales_1.22.1-2ubuntu4.4_all.deb ...
Unpacking krb5-locales (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libffi8:amd64.
Preparing to unpack .../07-libffi8_3.5.2-4_amd64.deb ...
Unpacking libffi8:amd64 (3.5.2-4) ...
Selecting previously unselected package libnettle8t64:amd64.
Preparing to unpack .../08-libnettle8t64_3.10.2-1_amd64.deb ...
Unpacking libnettle8t64:amd64 (3.10.2-1) ...
Selecting previously unselected package libhogweed6t64:amd64.
Preparing to unpack .../09-libhogweed6t64_3.10.2-1_amd64.deb ...
Unpacking libhogweed6t64:amd64 (3.10.2-1) ...
Selecting previously unselected package libp11-kit0:amd64.
Preparing to unpack .../10-libp11-kit0_0.26.2-2_amd64.deb ...
Unpacking libp11-kit0:amd64 (0.26.2-2) ...
Selecting previously unselected package libtasn1-6:amd64.
Preparing to unpack .../11-libtasn1-6_4.21.0-2_amd64.deb ...
Unpacking libtasn1-6:amd64 (4.21.0-2) ...
Selecting previously unselected package libgnutls30t64:amd64.
Preparing to unpack .../12-libgnutls30t64_3.8.12-2ubuntu1.1_amd64.deb ...
Unpacking libgnutls30t64:amd64 (3.8.12-2ubuntu1.1) ...
Selecting previously unselected package libkrb5support0:amd64.
Preparing to unpack .../13-libkrb5support0_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libkrb5support0:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libk5crypto3:amd64.
Preparing to unpack .../14-libk5crypto3_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libk5crypto3:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libkeyutils1:amd64.
Preparing to unpack .../15-libkeyutils1_1.6.3-6ubuntu3_amd64.deb ...
Unpacking libkeyutils1:amd64 (1.6.3-6ubuntu3) ...
Selecting previously unselected package libkrb5-3:amd64.
Preparing to unpack .../16-libkrb5-3_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libkrb5-3:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libgssapi-krb5-2:amd64.
Preparing to unpack .../17-libgssapi-krb5-2_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libgssapi-krb5-2:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package linux-sysctl-defaults.
Preparing to unpack .../18-linux-sysctl-defaults_4.15ubuntu5_all.deb ...
Unpacking linux-sysctl-defaults (4.15ubuntu5) ...
Selecting previously unselected package bash-completion.
Preparing to unpack .../19-bash-completion_1%3a2.16.0-8build1_all.deb ...
Unpacking bash-completion (1:2.16.0-8build1) ...
Selecting previously unselected package libnghttp2-14:amd64.
Preparing to unpack .../20-libnghttp2-14_1.68.0-2ubuntu0.3_amd64.deb ...
Unpacking libnghttp2-14:amd64 (1.68.0-2ubuntu0.3) ...
Selecting previously unselected package libpsl5t64:amd64.
Preparing to unpack .../21-libpsl5t64_0.21.2-1.1build2_amd64.deb ...
Unpacking libpsl5t64:amd64 (0.21.2-1.1build2) ...
Selecting previously unselected package publicsuffix.
Preparing to unpack .../22-publicsuffix_20260129.1928-1_all.deb ...
Unpacking publicsuffix (20260129.1928-1) ...
Selecting previously unselected package libbrotli1:amd64.
Preparing to unpack .../23-libbrotli1_1.2.0-3ubuntu0.1_amd64.deb ...
Unpacking libbrotli1:amd64 (1.2.0-3ubuntu0.1) ...
Selecting previously unselected package libsasl2-modules-db:amd64.
Preparing to unpack .../24-libsasl2-modules-db_2.1.28+dfsg1-9ubuntu3.1_amd64.deb ...
Unpacking libsasl2-modules-db:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Selecting previously unselected package libsasl2-2:amd64.
Preparing to unpack .../25-libsasl2-2_2.1.28+dfsg1-9ubuntu3.1_amd64.deb ...
Unpacking libsasl2-2:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Selecting previously unselected package libldap-common.
Preparing to unpack .../26-libldap-common_2.6.13+dfsg-0ubuntu0.26.04.1_all.deb ...
Unpacking libldap-common (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Selecting previously unselected package libldap2:amd64.
Preparing to unpack .../27-libldap2_2.6.13+dfsg-0ubuntu0.26.04.1_amd64.deb ...
Unpacking libldap2:amd64 (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Selecting previously unselected package librtmp1:amd64.
Preparing to unpack .../28-librtmp1_2.4+20151223.gitfa8646d.1-3_amd64.deb ...
Unpacking librtmp1:amd64 (2.4+20151223.gitfa8646d.1-3) ...
Selecting previously unselected package libssh2-1t64:amd64.
Preparing to unpack .../29-libssh2-1t64_1.11.1-1ubuntu0.26.04.4_amd64.deb ...
Unpacking libssh2-1t64:amd64 (1.11.1-1ubuntu0.26.04.4) ...
Selecting previously unselected package libcurl4t64:amd64.
Preparing to unpack .../30-libcurl4t64_8.18.0-1ubuntu2.9_amd64.deb ...
Unpacking libcurl4t64:amd64 (8.18.0-1ubuntu2.9) ...
Selecting previously unselected package curl.
Preparing to unpack .../31-curl_8.18.0-1ubuntu2.9_amd64.deb ...
Unpacking curl (8.18.0-1ubuntu2.9) ...
Selecting previously unselected package libsasl2-modules:amd64.
Preparing to unpack .../32-libsasl2-modules_2.1.28+dfsg1-9ubuntu3.1_amd64.deb ...
Unpacking libsasl2-modules:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libkeyutils1:amd64 (1.6.3-6ubuntu3) ...
Setting up libbrotli1:amd64 (1.2.0-3ubuntu0.1) ...
Setting up libsasl2-modules:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libnghttp2-14:amd64 (1.68.0-2ubuntu0.3) ...
Setting up krb5-locales (1.22.1-2ubuntu4.4) ...
Setting up libldap-common (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Setting up libcap2:amd64 (1:2.75-10ubuntu2) ...
Setting up libkrb5support0:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libsasl2-modules-db:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libnettle8t64:amd64 (3.10.2-1) ...
Setting up linux-sysctl-defaults (4.15ubuntu5) ...
Setting up bash-completion (1:2.16.0-8build1) ...
Setting up libunistring5:amd64 (1.3-2build1) ...
Setting up libk5crypto3:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libsasl2-2:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libffi8:amd64 (3.5.2-4) ...
Setting up libhogweed6t64:amd64 (3.10.2-1) ...
Setting up libtasn1-6:amd64 (4.21.0-2) ...
Setting up libkrb5-3:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libssh2-1t64:amd64 (1.11.1-1ubuntu0.26.04.4) ...
Setting up openssl (3.5.5-1ubuntu3.8) ...
Setting up publicsuffix (20260129.1928-1) ...
Setting up libldap2:amd64 (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Setting up libidn2-0:amd64 (2.3.8-4build1) ...
Setting up ca-certificates (20261130ubuntu0.26.04.1) ...
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)
debconf: falling back to frontend: Teletype
Updating certificates in /etc/ssl/certs...
112 added, 0 removed; done.
Running hooks in /etc/ca-certificates/update.d...
done.
Setting up libp11-kit0:amd64 (0.26.2-2) ...
Setting up libgssapi-krb5-2:amd64 (1.22.1-2ubuntu4.4) ...
Setting up iputils-ping (3:20250605-1ubuntu1) ...
/var/lib/dpkg/info/iputils-ping.postinst: 8: setcap: not found
Setting up libgnutls30t64:amd64 (3.8.12-2ubuntu1.1) ...
Setting up libpsl5t64:amd64 (0.21.2-1.1build2) ...
Setting up librtmp1:amd64 (2.4+20151223.gitfa8646d.1-3) ...
Setting up libcurl4t64:amd64 (8.18.0-1ubuntu2.9) ...
Setting up curl (8.18.0-1ubuntu2.9) ...
Processing triggers for procps (2:4.0.4-9ubuntu1) ...
procps: Applying updated sysctl configuration
sysctl: setting key "kernel.sysrq", ignoring: Read-only file system
sysctl: setting key "kernel.core_uses_pid", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.eth0.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.lo.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.accept_source_route", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.eth0.accept_source_route", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.lo.accept_source_route", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.promote_secondaries", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.eth0.promote_secondaries", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.lo.promote_secondaries", ignoring: Read-only file system
sysctl: setting key "net.ipv4.ping_group_range", ignoring: Read-only file system
sysctl: setting key "fs.protected_hardlinks", ignoring: Read-only file system
sysctl: setting key "fs.protected_symlinks", ignoring: Read-only file system
sysctl: setting key "fs.protected_regular", ignoring: Read-only file system
sysctl: setting key "fs.protected_fifos", ignoring: Read-only file system
sysctl: setting key "vm.max_map_count", ignoring: Read-only file system
sysctl: setting key "kernel.printk", ignoring: Read-only file system
sysctl: setting key "net.ipv6.conf.all.use_tempaddr", ignoring: Read-only file system
sysctl: setting key "net.ipv6.conf.default.use_tempaddr", ignoring: Read-only file system
sysctl: setting key "kernel.kptr_restrict", ignoring: Read-only file system
sysctl: setting key "kernel.sysrq", ignoring: Read-only file system
sysctl: setting key "vm.max_map_count", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.all.rp_filter", ignoring: Read-only file system
sysctl: setting key "kernel.yama.ptrace_scope", ignoring: Read-only file system
sysctl: setting key "vm.mmap_min_addr", ignoring: Read-only file system
Processing triggers for libc-bin (2.43-2ubuntu2.7) ...
[exit 0]
```

## `docker exec tubd apt-get install -y curl iputils-ping`

```text
Reading package lists...
Building dependency tree...
Reading state information...
Solving dependencies...
The following additional packages will be installed:
  bash-completion ca-certificates krb5-locales libbrotli1 libcap2 libcurl4t64
  libffi8 libgnutls30t64 libgssapi-krb5-2 libhogweed6t64 libidn2-0
  libk5crypto3 libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2
  libnettle8t64 libnghttp2-14 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2
  libsasl2-modules libsasl2-modules-db libssh2-1t64 libtasn1-6 libunistring5
  linux-sysctl-defaults openssl publicsuffix
Suggested packages:
  gnutls-bin krb5-doc krb5-user libsasl2-modules-gssapi-mit
  | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp
  libsasl2-modules-sql
The following NEW packages will be installed:
  bash-completion ca-certificates curl iputils-ping krb5-locales libbrotli1
  libcap2 libcurl4t64 libffi8 libgnutls30t64 libgssapi-krb5-2 libhogweed6t64
  libidn2-0 libk5crypto3 libkeyutils1 libkrb5-3 libkrb5support0 libldap-common
  libldap2 libnettle8t64 libnghttp2-14 libp11-kit0 libpsl5t64 librtmp1
  libsasl2-2 libsasl2-modules libsasl2-modules-db libssh2-1t64 libtasn1-6
  libunistring5 linux-sysctl-defaults openssl publicsuffix
0 upgraded, 33 newly installed, 0 to remove and 26 not upgraded.
Need to get 6674 kB of archives.
After this operation, 20.4 MB of additional disk space will be used.
Get:1 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 openssl amd64 3.5.5-1ubuntu3.8 [1243 kB]
Get:2 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 ca-certificates all 20261130ubuntu0.26.04.1 [131 kB]
Get:3 http://archive.ubuntu.com/ubuntu resolute/main amd64 libcap2 amd64 1:2.75-10ubuntu2 [29.3 kB]
Get:4 http://archive.ubuntu.com/ubuntu resolute/main amd64 libunistring5 amd64 1.3-2build1 [610 kB]
Get:5 http://archive.ubuntu.com/ubuntu resolute/main amd64 libidn2-0 amd64 2.3.8-4build1 [67.6 kB]
Get:6 http://archive.ubuntu.com/ubuntu resolute/main amd64 iputils-ping amd64 3:20250605-1ubuntu1 [47.1 kB]
Get:7 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 krb5-locales all 1.22.1-2ubuntu4.4 [15.3 kB]
Get:8 http://archive.ubuntu.com/ubuntu resolute/main amd64 libffi8 amd64 3.5.2-4 [26.3 kB]
Get:9 http://archive.ubuntu.com/ubuntu resolute/main amd64 libnettle8t64 amd64 3.10.2-1 [185 kB]
Get:10 http://archive.ubuntu.com/ubuntu resolute/main amd64 libhogweed6t64 amd64 3.10.2-1 [201 kB]
Get:11 http://archive.ubuntu.com/ubuntu resolute/main amd64 libp11-kit0 amd64 0.26.2-2 [313 kB]
Get:12 http://archive.ubuntu.com/ubuntu resolute/main amd64 libtasn1-6 amd64 4.21.0-2 [45.3 kB]
Get:13 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libgnutls30t64 amd64 3.8.12-2ubuntu1.1 [1029 kB]
Get:14 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libkrb5support0 amd64 1.22.1-2ubuntu4.4 [35.1 kB]
Get:15 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libk5crypto3 amd64 1.22.1-2ubuntu4.4 [82.0 kB]
Get:16 http://archive.ubuntu.com/ubuntu resolute/main amd64 libkeyutils1 amd64 1.6.3-6ubuntu3 [10.6 kB]
Get:17 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libkrb5-3 amd64 1.22.1-2ubuntu4.4 [361 kB]
Get:18 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libgssapi-krb5-2 amd64 1.22.1-2ubuntu4.4 [147 kB]
Get:19 http://archive.ubuntu.com/ubuntu resolute/main amd64 linux-sysctl-defaults all 4.15ubuntu5 [6208 B]
Get:20 http://archive.ubuntu.com/ubuntu resolute/main amd64 bash-completion all 1:2.16.0-8build1 [214 kB]
Get:21 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libnghttp2-14 amd64 1.68.0-2ubuntu0.3 [71.2 kB]
Get:22 http://archive.ubuntu.com/ubuntu resolute/main amd64 libpsl5t64 amd64 0.21.2-1.1build2 [59.5 kB]
Get:23 http://archive.ubuntu.com/ubuntu resolute/main amd64 publicsuffix all 20260129.1928-1 [139 kB]
Get:24 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libbrotli1 amd64 1.2.0-3ubuntu0.1 [343 kB]
Get:25 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libsasl2-modules-db amd64 2.1.28+dfsg1-9ubuntu3.1 [18.5 kB]
Get:26 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libsasl2-2 amd64 2.1.28+dfsg1-9ubuntu3.1 [54.0 kB]
Get:27 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libldap-common all 2.6.13+dfsg-0ubuntu0.26.04.1 [25.8 kB]
Get:28 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libldap2 amd64 2.6.13+dfsg-0ubuntu0.26.04.1 [194 kB]
Get:29 http://archive.ubuntu.com/ubuntu resolute/main amd64 librtmp1 amd64 2.4+20151223.gitfa8646d.1-3 [59.0 kB]
Get:30 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libssh2-1t64 amd64 1.11.1-1ubuntu0.26.04.4 [138 kB]
Get:31 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libcurl4t64 amd64 8.18.0-1ubuntu2.9 [431 kB]
Get:32 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 curl amd64 8.18.0-1ubuntu2.9 [272 kB]
Get:33 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libsasl2-modules amd64 2.1.28+dfsg1-9ubuntu3.1 [68.6 kB]
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8, <STDIN> line 33.)
debconf: falling back to frontend: Teletype
debconf: unable to initialize frontend: Teletype
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Noninteractive
Preconfiguring packages ...
Fetched 6674 kB in 14s (469 kB/s)
Selecting previously unselected package openssl.
(Reading database ... 7789 files and directories currently installed.)
Preparing to unpack .../00-openssl_3.5.5-1ubuntu3.8_amd64.deb ...
Unpacking openssl (3.5.5-1ubuntu3.8) ...
Selecting previously unselected package ca-certificates.
Preparing to unpack .../01-ca-certificates_20261130ubuntu0.26.04.1_all.deb ...
Unpacking ca-certificates (20261130ubuntu0.26.04.1) ...
Selecting previously unselected package libcap2:amd64.
Preparing to unpack .../02-libcap2_1%3a2.75-10ubuntu2_amd64.deb ...
Unpacking libcap2:amd64 (1:2.75-10ubuntu2) ...
Selecting previously unselected package libunistring5:amd64.
Preparing to unpack .../03-libunistring5_1.3-2build1_amd64.deb ...
Unpacking libunistring5:amd64 (1.3-2build1) ...
Selecting previously unselected package libidn2-0:amd64.
Preparing to unpack .../04-libidn2-0_2.3.8-4build1_amd64.deb ...
Unpacking libidn2-0:amd64 (2.3.8-4build1) ...
Selecting previously unselected package iputils-ping.
Preparing to unpack .../05-iputils-ping_3%3a20250605-1ubuntu1_amd64.deb ...
Unpacking iputils-ping (3:20250605-1ubuntu1) ...
Selecting previously unselected package krb5-locales.
Preparing to unpack .../06-krb5-locales_1.22.1-2ubuntu4.4_all.deb ...
Unpacking krb5-locales (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libffi8:amd64.
Preparing to unpack .../07-libffi8_3.5.2-4_amd64.deb ...
Unpacking libffi8:amd64 (3.5.2-4) ...
Selecting previously unselected package libnettle8t64:amd64.
Preparing to unpack .../08-libnettle8t64_3.10.2-1_amd64.deb ...
Unpacking libnettle8t64:amd64 (3.10.2-1) ...
Selecting previously unselected package libhogweed6t64:amd64.
Preparing to unpack .../09-libhogweed6t64_3.10.2-1_amd64.deb ...
Unpacking libhogweed6t64:amd64 (3.10.2-1) ...
Selecting previously unselected package libp11-kit0:amd64.
Preparing to unpack .../10-libp11-kit0_0.26.2-2_amd64.deb ...
Unpacking libp11-kit0:amd64 (0.26.2-2) ...
Selecting previously unselected package libtasn1-6:amd64.
Preparing to unpack .../11-libtasn1-6_4.21.0-2_amd64.deb ...
Unpacking libtasn1-6:amd64 (4.21.0-2) ...
Selecting previously unselected package libgnutls30t64:amd64.
Preparing to unpack .../12-libgnutls30t64_3.8.12-2ubuntu1.1_amd64.deb ...
Unpacking libgnutls30t64:amd64 (3.8.12-2ubuntu1.1) ...
Selecting previously unselected package libkrb5support0:amd64.
Preparing to unpack .../13-libkrb5support0_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libkrb5support0:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libk5crypto3:amd64.
Preparing to unpack .../14-libk5crypto3_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libk5crypto3:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libkeyutils1:amd64.
Preparing to unpack .../15-libkeyutils1_1.6.3-6ubuntu3_amd64.deb ...
Unpacking libkeyutils1:amd64 (1.6.3-6ubuntu3) ...
Selecting previously unselected package libkrb5-3:amd64.
Preparing to unpack .../16-libkrb5-3_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libkrb5-3:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libgssapi-krb5-2:amd64.
Preparing to unpack .../17-libgssapi-krb5-2_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libgssapi-krb5-2:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package linux-sysctl-defaults.
Preparing to unpack .../18-linux-sysctl-defaults_4.15ubuntu5_all.deb ...
Unpacking linux-sysctl-defaults (4.15ubuntu5) ...
Selecting previously unselected package bash-completion.
Preparing to unpack .../19-bash-completion_1%3a2.16.0-8build1_all.deb ...
Unpacking bash-completion (1:2.16.0-8build1) ...
Selecting previously unselected package libnghttp2-14:amd64.
Preparing to unpack .../20-libnghttp2-14_1.68.0-2ubuntu0.3_amd64.deb ...
Unpacking libnghttp2-14:amd64 (1.68.0-2ubuntu0.3) ...
Selecting previously unselected package libpsl5t64:amd64.
Preparing to unpack .../21-libpsl5t64_0.21.2-1.1build2_amd64.deb ...
Unpacking libpsl5t64:amd64 (0.21.2-1.1build2) ...
Selecting previously unselected package publicsuffix.
Preparing to unpack .../22-publicsuffix_20260129.1928-1_all.deb ...
Unpacking publicsuffix (20260129.1928-1) ...
Selecting previously unselected package libbrotli1:amd64.
Preparing to unpack .../23-libbrotli1_1.2.0-3ubuntu0.1_amd64.deb ...
Unpacking libbrotli1:amd64 (1.2.0-3ubuntu0.1) ...
Selecting previously unselected package libsasl2-modules-db:amd64.
Preparing to unpack .../24-libsasl2-modules-db_2.1.28+dfsg1-9ubuntu3.1_amd64.deb ...
Unpacking libsasl2-modules-db:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Selecting previously unselected package libsasl2-2:amd64.
Preparing to unpack .../25-libsasl2-2_2.1.28+dfsg1-9ubuntu3.1_amd64.deb ...
Unpacking libsasl2-2:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Selecting previously unselected package libldap-common.
Preparing to unpack .../26-libldap-common_2.6.13+dfsg-0ubuntu0.26.04.1_all.deb ...
Unpacking libldap-common (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Selecting previously unselected package libldap2:amd64.
Preparing to unpack .../27-libldap2_2.6.13+dfsg-0ubuntu0.26.04.1_amd64.deb ...
Unpacking libldap2:amd64 (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Selecting previously unselected package librtmp1:amd64.
Preparing to unpack .../28-librtmp1_2.4+20151223.gitfa8646d.1-3_amd64.deb ...
Unpacking librtmp1:amd64 (2.4+20151223.gitfa8646d.1-3) ...
Selecting previously unselected package libssh2-1t64:amd64.
Preparing to unpack .../29-libssh2-1t64_1.11.1-1ubuntu0.26.04.4_amd64.deb ...
Unpacking libssh2-1t64:amd64 (1.11.1-1ubuntu0.26.04.4) ...
Selecting previously unselected package libcurl4t64:amd64.
Preparing to unpack .../30-libcurl4t64_8.18.0-1ubuntu2.9_amd64.deb ...
Unpacking libcurl4t64:amd64 (8.18.0-1ubuntu2.9) ...
Selecting previously unselected package curl.
Preparing to unpack .../31-curl_8.18.0-1ubuntu2.9_amd64.deb ...
Unpacking curl (8.18.0-1ubuntu2.9) ...
Selecting previously unselected package libsasl2-modules:amd64.
Preparing to unpack .../32-libsasl2-modules_2.1.28+dfsg1-9ubuntu3.1_amd64.deb ...
Unpacking libsasl2-modules:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libkeyutils1:amd64 (1.6.3-6ubuntu3) ...
Setting up libbrotli1:amd64 (1.2.0-3ubuntu0.1) ...
Setting up libsasl2-modules:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libnghttp2-14:amd64 (1.68.0-2ubuntu0.3) ...
Setting up krb5-locales (1.22.1-2ubuntu4.4) ...
Setting up libldap-common (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Setting up libcap2:amd64 (1:2.75-10ubuntu2) ...
Setting up libkrb5support0:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libsasl2-modules-db:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libnettle8t64:amd64 (3.10.2-1) ...
Setting up linux-sysctl-defaults (4.15ubuntu5) ...
Setting up bash-completion (1:2.16.0-8build1) ...
Setting up libunistring5:amd64 (1.3-2build1) ...
Setting up libk5crypto3:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libsasl2-2:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libffi8:amd64 (3.5.2-4) ...
Setting up libhogweed6t64:amd64 (3.10.2-1) ...
Setting up libtasn1-6:amd64 (4.21.0-2) ...
Setting up libkrb5-3:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libssh2-1t64:amd64 (1.11.1-1ubuntu0.26.04.4) ...
Setting up openssl (3.5.5-1ubuntu3.8) ...
Setting up publicsuffix (20260129.1928-1) ...
Setting up libldap2:amd64 (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Setting up libidn2-0:amd64 (2.3.8-4build1) ...
Setting up ca-certificates (20261130ubuntu0.26.04.1) ...
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)
debconf: falling back to frontend: Teletype
debconf: unable to initialize frontend: Teletype
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Noninteractive
Updating certificates in /etc/ssl/certs...
112 added, 0 removed; done.
Running hooks in /etc/ca-certificates/update.d...
done.
Setting up libp11-kit0:amd64 (0.26.2-2) ...
Setting up libgssapi-krb5-2:amd64 (1.22.1-2ubuntu4.4) ...
Setting up iputils-ping (3:20250605-1ubuntu1) ...
/var/lib/dpkg/info/iputils-ping.postinst: 8: setcap: not found
Setting up libgnutls30t64:amd64 (3.8.12-2ubuntu1.1) ...
Setting up libpsl5t64:amd64 (0.21.2-1.1build2) ...
Setting up librtmp1:amd64 (2.4+20151223.gitfa8646d.1-3) ...
Setting up libcurl4t64:amd64 (8.18.0-1ubuntu2.9) ...
Setting up curl (8.18.0-1ubuntu2.9) ...
Processing triggers for procps (2:4.0.4-9ubuntu1) ...
procps: Applying updated sysctl configuration
sysctl: setting key "kernel.sysrq", ignoring: Read-only file system
sysctl: setting key "kernel.core_uses_pid", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.eth0.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.lo.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.accept_source_route", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.eth0.accept_source_route", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.lo.accept_source_route", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.promote_secondaries", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.eth0.promote_secondaries", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.lo.promote_secondaries", ignoring: Read-only file system
sysctl: setting key "net.ipv4.ping_group_range", ignoring: Read-only file system
sysctl: setting key "fs.protected_hardlinks", ignoring: Read-only file system
sysctl: setting key "fs.protected_symlinks", ignoring: Read-only file system
sysctl: setting key "fs.protected_regular", ignoring: Read-only file system
sysctl: setting key "fs.protected_fifos", ignoring: Read-only file system
sysctl: setting key "vm.max_map_count", ignoring: Read-only file system
sysctl: setting key "kernel.printk", ignoring: Read-only file system
sysctl: setting key "net.ipv6.conf.all.use_tempaddr", ignoring: Read-only file system
sysctl: setting key "net.ipv6.conf.default.use_tempaddr", ignoring: Read-only file system
sysctl: setting key "kernel.kptr_restrict", ignoring: Read-only file system
sysctl: setting key "kernel.sysrq", ignoring: Read-only file system
sysctl: setting key "vm.max_map_count", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.all.rp_filter", ignoring: Read-only file system
sysctl: setting key "kernel.yama.ptrace_scope", ignoring: Read-only file system
sysctl: setting key "vm.mmap_min_addr", ignoring: Read-only file system
Processing triggers for libc-bin (2.43-2ubuntu2.7) ...
[exit 0]
```

## `docker exec tubd apt-get install -y curl iputils-ping`

```text
Reading package lists...
Building dependency tree...
Reading state information...
curl is already the newest version (8.18.0-1ubuntu2.9).
iputils-ping is already the newest version (3:20250605-1ubuntu1).
Solving dependencies...
0 upgraded, 0 newly installed, 0 to remove and 26 not upgraded.
[exit 0]
```

## `docker exec aubo apt-get install -y curl`

```text
Reading package lists...
Building dependency tree...
Reading state information...
E: Unable to locate package curl
[exit 100]
```

## `docker exec aubo apt-get install -y iputils-ping`

```text
Reading package lists...
Building dependency tree...
Reading state information...
E: Unable to locate package iputils-ping
[exit 100]
```

## `docker exec aubo apt-get update`

```text
Get:1 http://archive.ubuntu.com/ubuntu noble InRelease [256 kB]
Get:2 http://security.ubuntu.com/ubuntu noble-security InRelease [126 kB]
Get:3 http://archive.ubuntu.com/ubuntu noble-updates InRelease [126 kB]
Get:4 http://archive.ubuntu.com/ubuntu noble-backports InRelease [126 kB]
Get:5 http://archive.ubuntu.com/ubuntu noble/main amd64 Packages [1808 kB]
Get:6 http://security.ubuntu.com/ubuntu noble-security/multiverse amd64 Packages [68.4 kB]
Get:7 http://security.ubuntu.com/ubuntu noble-security/universe amd64 Packages [1643 kB]
Get:8 http://archive.ubuntu.com/ubuntu noble/universe amd64 Packages [19.3 MB]
Get:9 http://security.ubuntu.com/ubuntu noble-security/restricted amd64 Packages [2447 kB]
Get:10 http://security.ubuntu.com/ubuntu noble-security/main amd64 Packages [1623 kB]
Get:11 http://archive.ubuntu.com/ubuntu noble/restricted amd64 Packages [117 kB]
Get:12 http://archive.ubuntu.com/ubuntu noble/multiverse amd64 Packages [331 kB]
Get:13 http://archive.ubuntu.com/ubuntu noble-updates/restricted amd64 Packages [2655 kB]
Get:14 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 Packages [1973 kB]
Get:15 http://archive.ubuntu.com/ubuntu noble-updates/universe amd64 Packages [2239 kB]
Get:16 http://archive.ubuntu.com/ubuntu noble-updates/multiverse amd64 Packages [61.4 kB]
Get:17 http://archive.ubuntu.com/ubuntu noble-backports/main amd64 Packages [78.2 kB]
Get:18 http://archive.ubuntu.com/ubuntu noble-backports/multiverse amd64 Packages [669 B]
Get:19 http://archive.ubuntu.com/ubuntu noble-backports/universe amd64 Packages [40.8 kB]
Fetched 35.0 MB in 36s (963 kB/s)
Reading package lists...
[exit 0]
```

## `docker diff aubo`

```text
C /var
C /var/lib
C /var/lib/apt
C /var/lib/apt/lists
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_noble-updates_multiverse_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_noble_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/auxfiles
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_noble-backports_universe_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_noble_restricted_binary-amd64_Packages.lz4
A /var/lib/apt/lists/security.ubuntu.com_ubuntu_dists_noble-security_universe_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_noble-updates_restricted_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_noble-updates_universe_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_noble_InRelease
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_noble_universe_binary-amd64_Packages.lz4
A /var/lib/apt/lists/lock
A /var/lib/apt/lists/partial
A /var/lib/apt/lists/security.ubuntu.com_ubuntu_dists_noble-security_InRelease
A /var/lib/apt/lists/security.ubuntu.com_ubuntu_dists_noble-security_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_noble-backports_InRelease
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_noble-backports_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_noble-updates_InRelease
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_noble_multiverse_binary-amd64_Packages.lz4
A /var/lib/apt/lists/security.ubuntu.com_ubuntu_dists_noble-security_multiverse_binary-amd64_Packages.lz4
A /var/lib/apt/lists/security.ubuntu.com_ubuntu_dists_noble-security_restricted_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_noble-backports_multiverse_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_noble-updates_main_binary-amd64_Packages.lz4
[exit 0]
```

## `docker exec aubo apt-get update`

```text
Hit:1 http://security.ubuntu.com/ubuntu noble-security InRelease
Hit:2 http://archive.ubuntu.com/ubuntu noble InRelease
Hit:3 http://archive.ubuntu.com/ubuntu noble-updates InRelease
Hit:4 http://archive.ubuntu.com/ubuntu noble-backports InRelease
Reading package lists...
[exit 0]
```

## `docker exec aubo apt-get install -y curl`

```text
Reading package lists...
Building dependency tree...
Reading state information...
The following additional packages will be installed:
  ca-certificates krb5-locales libbrotli1 libcurl4t64 libgssapi-krb5-2
  libk5crypto3 libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2
  libnghttp2-14 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules
  libsasl2-modules-db libssh-4 openssl publicsuffix
Suggested packages:
  krb5-doc krb5-user libsasl2-modules-gssapi-mit
  | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp
  libsasl2-modules-sql
The following NEW packages will be installed:
  ca-certificates curl krb5-locales libbrotli1 libcurl4t64 libgssapi-krb5-2
  libk5crypto3 libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2
  libnghttp2-14 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules
  libsasl2-modules-db libssh-4 openssl publicsuffix
0 upgraded, 21 newly installed, 0 to remove and 6 not upgraded.
Need to get 3554 kB of archives.
After this operation, 9161 kB of additional disk space will be used.
Get:1 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 openssl amd64 3.0.13-0ubuntu3.18 [1002 kB]
Get:2 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 ca-certificates all 20261130ubuntu0.24.04.1 [131 kB]
Get:3 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 krb5-locales all 1.20.1-6ubuntu2.13 [16.8 kB]
Get:4 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libkrb5support0 amd64 1.20.1-6ubuntu2.13 [36.4 kB]
Get:5 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libk5crypto3 amd64 1.20.1-6ubuntu2.13 [82.0 kB]
Get:6 http://archive.ubuntu.com/ubuntu noble/main amd64 libkeyutils1 amd64 1.6.3-3build1 [9490 B]
Get:7 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libkrb5-3 amd64 1.20.1-6ubuntu2.13 [348 kB]
Get:8 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libgssapi-krb5-2 amd64 1.20.1-6ubuntu2.13 [143 kB]
Get:9 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libnghttp2-14 amd64 1.59.0-1ubuntu0.5 [74.7 kB]
Get:10 http://archive.ubuntu.com/ubuntu noble/main amd64 libpsl5t64 amd64 0.21.2-1.1build1 [57.1 kB]
Get:11 http://archive.ubuntu.com/ubuntu noble/main amd64 publicsuffix all 20231001.0357-0.1 [129 kB]
Get:12 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libbrotli1 amd64 1.1.0-2ubuntu0.1 [331 kB]
Get:13 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libsasl2-modules-db amd64 2.1.28+dfsg1-5ubuntu3.2 [20.5 kB]
Get:14 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libsasl2-2 amd64 2.1.28+dfsg1-5ubuntu3.2 [53.2 kB]
Get:15 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libldap2 amd64 2.6.10+dfsg-0ubuntu0.24.04.1 [198 kB]
Get:16 http://archive.ubuntu.com/ubuntu noble/main amd64 librtmp1 amd64 2.4+20151223.gitfa8646d.1-2build7 [56.3 kB]
Get:17 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libssh-4 amd64 0.10.6-2ubuntu0.6 [191 kB]
Get:18 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libcurl4t64 amd64 8.5.0-2ubuntu10.18 [345 kB]
Get:19 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 curl amd64 8.5.0-2ubuntu10.18 [226 kB]
Get:20 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libldap-common all 2.6.10+dfsg-0ubuntu0.24.04.1 [32.9 kB]
Get:21 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libsasl2-modules amd64 2.1.28+dfsg1-5ubuntu3.2 [70.1 kB]
debconf: delaying package configuration, since apt-utils is not installed
Fetched 3554 kB in 8s (459 kB/s)
Selecting previously unselected package openssl.
(Reading database ... 4381 files and directories currently installed.)
Preparing to unpack .../00-openssl_3.0.13-0ubuntu3.18_amd64.deb ...
Unpacking openssl (3.0.13-0ubuntu3.18) ...
Selecting previously unselected package ca-certificates.
Preparing to unpack .../01-ca-certificates_20261130ubuntu0.24.04.1_all.deb ...
Unpacking ca-certificates (20261130ubuntu0.24.04.1) ...
Selecting previously unselected package krb5-locales.
Preparing to unpack .../02-krb5-locales_1.20.1-6ubuntu2.13_all.deb ...
Unpacking krb5-locales (1.20.1-6ubuntu2.13) ...
Selecting previously unselected package libkrb5support0:amd64.
Preparing to unpack .../03-libkrb5support0_1.20.1-6ubuntu2.13_amd64.deb ...
Unpacking libkrb5support0:amd64 (1.20.1-6ubuntu2.13) ...
Selecting previously unselected package libk5crypto3:amd64.
Preparing to unpack .../04-libk5crypto3_1.20.1-6ubuntu2.13_amd64.deb ...
Unpacking libk5crypto3:amd64 (1.20.1-6ubuntu2.13) ...
Selecting previously unselected package libkeyutils1:amd64.
Preparing to unpack .../05-libkeyutils1_1.6.3-3build1_amd64.deb ...
Unpacking libkeyutils1:amd64 (1.6.3-3build1) ...
Selecting previously unselected package libkrb5-3:amd64.
Preparing to unpack .../06-libkrb5-3_1.20.1-6ubuntu2.13_amd64.deb ...
Unpacking libkrb5-3:amd64 (1.20.1-6ubuntu2.13) ...
Selecting previously unselected package libgssapi-krb5-2:amd64.
Preparing to unpack .../07-libgssapi-krb5-2_1.20.1-6ubuntu2.13_amd64.deb ...
Unpacking libgssapi-krb5-2:amd64 (1.20.1-6ubuntu2.13) ...
Selecting previously unselected package libnghttp2-14:amd64.
Preparing to unpack .../08-libnghttp2-14_1.59.0-1ubuntu0.5_amd64.deb ...
Unpacking libnghttp2-14:amd64 (1.59.0-1ubuntu0.5) ...
Selecting previously unselected package libpsl5t64:amd64.
Preparing to unpack .../09-libpsl5t64_0.21.2-1.1build1_amd64.deb ...
Unpacking libpsl5t64:amd64 (0.21.2-1.1build1) ...
Selecting previously unselected package publicsuffix.
Preparing to unpack .../10-publicsuffix_20231001.0357-0.1_all.deb ...
Unpacking publicsuffix (20231001.0357-0.1) ...
Selecting previously unselected package libbrotli1:amd64.
Preparing to unpack .../11-libbrotli1_1.1.0-2ubuntu0.1_amd64.deb ...
Unpacking libbrotli1:amd64 (1.1.0-2ubuntu0.1) ...
Selecting previously unselected package libsasl2-modules-db:amd64.
Preparing to unpack .../12-libsasl2-modules-db_2.1.28+dfsg1-5ubuntu3.2_amd64.deb ...
Unpacking libsasl2-modules-db:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Selecting previously unselected package libsasl2-2:amd64.
Preparing to unpack .../13-libsasl2-2_2.1.28+dfsg1-5ubuntu3.2_amd64.deb ...
Unpacking libsasl2-2:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Selecting previously unselected package libldap2:amd64.
Preparing to unpack .../14-libldap2_2.6.10+dfsg-0ubuntu0.24.04.1_amd64.deb ...
Unpacking libldap2:amd64 (2.6.10+dfsg-0ubuntu0.24.04.1) ...
Selecting previously unselected package librtmp1:amd64.
Preparing to unpack .../15-librtmp1_2.4+20151223.gitfa8646d.1-2build7_amd64.deb ...
Unpacking librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2build7) ...
Selecting previously unselected package libssh-4:amd64.
Preparing to unpack .../16-libssh-4_0.10.6-2ubuntu0.6_amd64.deb ...
Unpacking libssh-4:amd64 (0.10.6-2ubuntu0.6) ...
Selecting previously unselected package libcurl4t64:amd64.
Preparing to unpack .../17-libcurl4t64_8.5.0-2ubuntu10.18_amd64.deb ...
Unpacking libcurl4t64:amd64 (8.5.0-2ubuntu10.18) ...
Selecting previously unselected package curl.
Preparing to unpack .../18-curl_8.5.0-2ubuntu10.18_amd64.deb ...
Unpacking curl (8.5.0-2ubuntu10.18) ...
Selecting previously unselected package libldap-common.
Preparing to unpack .../19-libldap-common_2.6.10+dfsg-0ubuntu0.24.04.1_all.deb ...
Unpacking libldap-common (2.6.10+dfsg-0ubuntu0.24.04.1) ...
Selecting previously unselected package libsasl2-modules:amd64.
Preparing to unpack .../20-libsasl2-modules_2.1.28+dfsg1-5ubuntu3.2_amd64.deb ...
Unpacking libsasl2-modules:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Setting up libkeyutils1:amd64 (1.6.3-3build1) ...
Setting up libbrotli1:amd64 (1.1.0-2ubuntu0.1) ...
Setting up libsasl2-modules:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Setting up libpsl5t64:amd64 (0.21.2-1.1build1) ...
Setting up libnghttp2-14:amd64 (1.59.0-1ubuntu0.5) ...
Setting up krb5-locales (1.20.1-6ubuntu2.13) ...
Setting up libldap-common (2.6.10+dfsg-0ubuntu0.24.04.1) ...
Setting up libkrb5support0:amd64 (1.20.1-6ubuntu2.13) ...
Setting up libsasl2-modules-db:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Setting up librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2build7) ...
Setting up libk5crypto3:amd64 (1.20.1-6ubuntu2.13) ...
Setting up libsasl2-2:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Setting up libkrb5-3:amd64 (1.20.1-6ubuntu2.13) ...
Setting up openssl (3.0.13-0ubuntu3.18) ...
Setting up publicsuffix (20231001.0357-0.1) ...
Setting up libldap2:amd64 (2.6.10+dfsg-0ubuntu0.24.04.1) ...
Setting up ca-certificates (20261130ubuntu0.24.04.1) ...
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.38.2 /usr/local/share/perl/5.38.2 /usr/lib/x86_64-linux-gnu/perl5/5.38 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.38 /usr/share/perl/5.38 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)
debconf: falling back to frontend: Teletype
Updating certificates in /etc/ssl/certs...
112 added, 0 removed; done.
Running hooks in /etc/ca-certificates/update.d...
done.
Setting up libgssapi-krb5-2:amd64 (1.20.1-6ubuntu2.13) ...
Setting up libssh-4:amd64 (0.10.6-2ubuntu0.6) ...
Setting up libcurl4t64:amd64 (8.5.0-2ubuntu10.18) ...
Setting up curl (8.5.0-2ubuntu10.18) ...
Processing triggers for libc-bin (2.39-0ubuntu8.13) ...
[exit 0]
```

## `docker exec aubo curl --version`

```text
curl 8.5.0 (x86_64-pc-linux-gnu) libcurl/8.5.0 OpenSSL/3.0.13 zlib/1.3 brotli/1.1.0 zstd/1.5.5 libidn2/2.3.7 libpsl/0.21.2 (+libidn2/2.3.7) libssh/0.10.6/openssl/zlib nghttp2/1.59.0 librtmp/2.3 OpenLDAP/2.6.10
Release-Date: 2023-12-06, security patched: 8.5.0-2ubuntu10.18
Protocols: dict file ftp ftps gopher gophers http https imap imaps ldap ldaps mqtt pop3 pop3s rtmp rtsp scp sftp smb smbs smtp smtps telnet tftp
Features: alt-svc AsynchDNS brotli GSS-API HSTS HTTP2 HTTPS-proxy IDN IPv6 Kerberos Largefile libz NTLM PSL SPNEGO SSL threadsafe TLS-SRP UnixSockets zstd
[exit 0]
```

## `docker exec aubo apt-get install -y curl`

```text
Reading package lists...
Building dependency tree...
Reading state information...
curl is already the newest version (8.5.0-2ubuntu10.18).
0 upgraded, 0 newly installed, 0 to remove and 6 not upgraded.
[exit 0]
```

## `docker exec aubo apt-get install -y iputils-ping`

```text
Reading package lists...
Building dependency tree...
Reading state information...
The following additional packages will be installed:
  libcap2-bin libpam-cap
The following NEW packages will be installed:
  iputils-ping libcap2-bin libpam-cap
0 upgraded, 3 newly installed, 0 to remove and 6 not upgraded.
Need to get 91.2 kB of archives.
After this operation, 322 kB of additional disk space will be used.
Get:1 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libcap2-bin amd64 1:2.66-5ubuntu2.4 [34.1 kB]
Get:2 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 iputils-ping amd64 3:20240117-1ubuntu0.1 [44.6 kB]
Get:3 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libpam-cap amd64 1:2.66-5ubuntu2.4 [12.5 kB]
debconf: delaying package configuration, since apt-utils is not installed
Fetched 91.2 kB in 2s (54.4 kB/s)
Selecting previously unselected package libcap2-bin.
(Reading database ... 4980 files and directories currently installed.)
Preparing to unpack .../libcap2-bin_1%3a2.66-5ubuntu2.4_amd64.deb ...
Unpacking libcap2-bin (1:2.66-5ubuntu2.4) ...
Selecting previously unselected package iputils-ping.
Preparing to unpack .../iputils-ping_3%3a20240117-1ubuntu0.1_amd64.deb ...
Unpacking iputils-ping (3:20240117-1ubuntu0.1) ...
Selecting previously unselected package libpam-cap:amd64.
Preparing to unpack .../libpam-cap_1%3a2.66-5ubuntu2.4_amd64.deb ...
Unpacking libpam-cap:amd64 (1:2.66-5ubuntu2.4) ...
Setting up libcap2-bin (1:2.66-5ubuntu2.4) ...
Setting up libpam-cap:amd64 (1:2.66-5ubuntu2.4) ...
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.38.2 /usr/local/share/perl/5.38.2 /usr/lib/x86_64-linux-gnu/perl5/5.38 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.38 /usr/share/perl/5.38 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)
debconf: falling back to frontend: Teletype
Setting up iputils-ping (3:20240117-1ubuntu0.1) ...
[exit 0]
```

## `docker exec aubo ping -c 2 localhost`

```text
PING localhost (::1) 56 data bytes
64 bytes from localhost (::1): icmp_seq=1 ttl=64 time=0.070 ms
64 bytes from localhost (::1): icmp_seq=2 ttl=64 time=0.115 ms

--- localhost ping statistics ---
2 packets transmitted, 2 received, 0% packet loss, time 1063ms
rtt min/avg/max/mdev = 0.070/0.092/0.115/0.022 ms
[exit 0]
```

## `docker exec aubo ping -c 1 nosuchhost`

```text
ping: nosuchhost: Name or service not known
[exit 2]
```

## `docker exec aubo ping -V`

```text
ping from iputils 20240117
libcap: yes, IDN: yes, NLS: no, error.h: yes, getrandom(): yes, __fpending(): yes
[exit 0]
```

## `docker exec aubo which ping curl`

```text
/usr/bin/ping
/usr/bin/curl
[exit 0]
```

## `docker exec aubob apt-get install -y iputils-ping`

```text
Reading package lists...
Building dependency tree...
Reading state information...
The following additional packages will be installed:
  libcap2-bin libpam-cap
The following NEW packages will be installed:
  iputils-ping libcap2-bin libpam-cap
0 upgraded, 3 newly installed, 0 to remove and 6 not upgraded.
Need to get 91.2 kB of archives.
After this operation, 322 kB of additional disk space will be used.
Get:1 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libcap2-bin amd64 1:2.66-5ubuntu2.4 [34.1 kB]
Get:2 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 iputils-ping amd64 3:20240117-1ubuntu0.1 [44.6 kB]
Get:3 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libpam-cap amd64 1:2.66-5ubuntu2.4 [12.5 kB]
debconf: delaying package configuration, since apt-utils is not installed
Fetched 91.2 kB in 1s (61.6 kB/s)
Selecting previously unselected package libcap2-bin.
(Reading database ... 4381 files and directories currently installed.)
Preparing to unpack .../libcap2-bin_1%3a2.66-5ubuntu2.4_amd64.deb ...
Unpacking libcap2-bin (1:2.66-5ubuntu2.4) ...
Selecting previously unselected package iputils-ping.
Preparing to unpack .../iputils-ping_3%3a20240117-1ubuntu0.1_amd64.deb ...
Unpacking iputils-ping (3:20240117-1ubuntu0.1) ...
Selecting previously unselected package libpam-cap:amd64.
Preparing to unpack .../libpam-cap_1%3a2.66-5ubuntu2.4_amd64.deb ...
Unpacking libpam-cap:amd64 (1:2.66-5ubuntu2.4) ...
Setting up libcap2-bin (1:2.66-5ubuntu2.4) ...
Setting up libpam-cap:amd64 (1:2.66-5ubuntu2.4) ...
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.38.2 /usr/local/share/perl/5.38.2 /usr/lib/x86_64-linux-gnu/perl5/5.38 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.38 /usr/share/perl/5.38 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)
debconf: falling back to frontend: Teletype
Setting up iputils-ping (3:20240117-1ubuntu0.1) ...
[exit 0]
```

## `docker exec aubob apt-get install -y curl`

```text
Reading package lists...
Building dependency tree...
Reading state information...
The following additional packages will be installed:
  ca-certificates krb5-locales libbrotli1 libcurl4t64 libgssapi-krb5-2
  libk5crypto3 libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2
  libnghttp2-14 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules
  libsasl2-modules-db libssh-4 openssl publicsuffix
Suggested packages:
  krb5-doc krb5-user libsasl2-modules-gssapi-mit
  | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp
  libsasl2-modules-sql
The following NEW packages will be installed:
  ca-certificates curl krb5-locales libbrotli1 libcurl4t64 libgssapi-krb5-2
  libk5crypto3 libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2
  libnghttp2-14 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules
  libsasl2-modules-db libssh-4 openssl publicsuffix
0 upgraded, 21 newly installed, 0 to remove and 6 not upgraded.
Need to get 3554 kB of archives.
After this operation, 9161 kB of additional disk space will be used.
Get:1 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 openssl amd64 3.0.13-0ubuntu3.18 [1002 kB]
Get:2 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 ca-certificates all 20261130ubuntu0.24.04.1 [131 kB]
Get:3 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 krb5-locales all 1.20.1-6ubuntu2.13 [16.8 kB]
Get:4 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libkrb5support0 amd64 1.20.1-6ubuntu2.13 [36.4 kB]
Get:5 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libk5crypto3 amd64 1.20.1-6ubuntu2.13 [82.0 kB]
Get:6 http://archive.ubuntu.com/ubuntu noble/main amd64 libkeyutils1 amd64 1.6.3-3build1 [9490 B]
Get:7 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libkrb5-3 amd64 1.20.1-6ubuntu2.13 [348 kB]
Get:8 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libgssapi-krb5-2 amd64 1.20.1-6ubuntu2.13 [143 kB]
Get:9 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libnghttp2-14 amd64 1.59.0-1ubuntu0.5 [74.7 kB]
Get:10 http://archive.ubuntu.com/ubuntu noble/main amd64 libpsl5t64 amd64 0.21.2-1.1build1 [57.1 kB]
Get:11 http://archive.ubuntu.com/ubuntu noble/main amd64 publicsuffix all 20231001.0357-0.1 [129 kB]
Get:12 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libbrotli1 amd64 1.1.0-2ubuntu0.1 [331 kB]
Get:13 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libsasl2-modules-db amd64 2.1.28+dfsg1-5ubuntu3.2 [20.5 kB]
Get:14 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libsasl2-2 amd64 2.1.28+dfsg1-5ubuntu3.2 [53.2 kB]
Get:15 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libldap2 amd64 2.6.10+dfsg-0ubuntu0.24.04.1 [198 kB]
Get:16 http://archive.ubuntu.com/ubuntu noble/main amd64 librtmp1 amd64 2.4+20151223.gitfa8646d.1-2build7 [56.3 kB]
Get:17 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libssh-4 amd64 0.10.6-2ubuntu0.6 [191 kB]
Get:18 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libcurl4t64 amd64 8.5.0-2ubuntu10.18 [345 kB]
Get:19 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 curl amd64 8.5.0-2ubuntu10.18 [226 kB]
Get:20 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libldap-common all 2.6.10+dfsg-0ubuntu0.24.04.1 [32.9 kB]
Get:21 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libsasl2-modules amd64 2.1.28+dfsg1-5ubuntu3.2 [70.1 kB]
debconf: delaying package configuration, since apt-utils is not installed
Fetched 3554 kB in 25s (143 kB/s)
Selecting previously unselected package openssl.
(Reading database ... 4413 files and directories currently installed.)
Preparing to unpack .../00-openssl_3.0.13-0ubuntu3.18_amd64.deb ...
Unpacking openssl (3.0.13-0ubuntu3.18) ...
Selecting previously unselected package ca-certificates.
Preparing to unpack .../01-ca-certificates_20261130ubuntu0.24.04.1_all.deb ...
Unpacking ca-certificates (20261130ubuntu0.24.04.1) ...
Selecting previously unselected package krb5-locales.
Preparing to unpack .../02-krb5-locales_1.20.1-6ubuntu2.13_all.deb ...
Unpacking krb5-locales (1.20.1-6ubuntu2.13) ...
Selecting previously unselected package libkrb5support0:amd64.
Preparing to unpack .../03-libkrb5support0_1.20.1-6ubuntu2.13_amd64.deb ...
Unpacking libkrb5support0:amd64 (1.20.1-6ubuntu2.13) ...
Selecting previously unselected package libk5crypto3:amd64.
Preparing to unpack .../04-libk5crypto3_1.20.1-6ubuntu2.13_amd64.deb ...
Unpacking libk5crypto3:amd64 (1.20.1-6ubuntu2.13) ...
Selecting previously unselected package libkeyutils1:amd64.
Preparing to unpack .../05-libkeyutils1_1.6.3-3build1_amd64.deb ...
Unpacking libkeyutils1:amd64 (1.6.3-3build1) ...
Selecting previously unselected package libkrb5-3:amd64.
Preparing to unpack .../06-libkrb5-3_1.20.1-6ubuntu2.13_amd64.deb ...
Unpacking libkrb5-3:amd64 (1.20.1-6ubuntu2.13) ...
Selecting previously unselected package libgssapi-krb5-2:amd64.
Preparing to unpack .../07-libgssapi-krb5-2_1.20.1-6ubuntu2.13_amd64.deb ...
Unpacking libgssapi-krb5-2:amd64 (1.20.1-6ubuntu2.13) ...
Selecting previously unselected package libnghttp2-14:amd64.
Preparing to unpack .../08-libnghttp2-14_1.59.0-1ubuntu0.5_amd64.deb ...
Unpacking libnghttp2-14:amd64 (1.59.0-1ubuntu0.5) ...
Selecting previously unselected package libpsl5t64:amd64.
Preparing to unpack .../09-libpsl5t64_0.21.2-1.1build1_amd64.deb ...
Unpacking libpsl5t64:amd64 (0.21.2-1.1build1) ...
Selecting previously unselected package publicsuffix.
Preparing to unpack .../10-publicsuffix_20231001.0357-0.1_all.deb ...
Unpacking publicsuffix (20231001.0357-0.1) ...
Selecting previously unselected package libbrotli1:amd64.
Preparing to unpack .../11-libbrotli1_1.1.0-2ubuntu0.1_amd64.deb ...
Unpacking libbrotli1:amd64 (1.1.0-2ubuntu0.1) ...
Selecting previously unselected package libsasl2-modules-db:amd64.
Preparing to unpack .../12-libsasl2-modules-db_2.1.28+dfsg1-5ubuntu3.2_amd64.deb ...
Unpacking libsasl2-modules-db:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Selecting previously unselected package libsasl2-2:amd64.
Preparing to unpack .../13-libsasl2-2_2.1.28+dfsg1-5ubuntu3.2_amd64.deb ...
Unpacking libsasl2-2:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Selecting previously unselected package libldap2:amd64.
Preparing to unpack .../14-libldap2_2.6.10+dfsg-0ubuntu0.24.04.1_amd64.deb ...
Unpacking libldap2:amd64 (2.6.10+dfsg-0ubuntu0.24.04.1) ...
Selecting previously unselected package librtmp1:amd64.
Preparing to unpack .../15-librtmp1_2.4+20151223.gitfa8646d.1-2build7_amd64.deb ...
Unpacking librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2build7) ...
Selecting previously unselected package libssh-4:amd64.
Preparing to unpack .../16-libssh-4_0.10.6-2ubuntu0.6_amd64.deb ...
Unpacking libssh-4:amd64 (0.10.6-2ubuntu0.6) ...
Selecting previously unselected package libcurl4t64:amd64.
Preparing to unpack .../17-libcurl4t64_8.5.0-2ubuntu10.18_amd64.deb ...
Unpacking libcurl4t64:amd64 (8.5.0-2ubuntu10.18) ...
Selecting previously unselected package curl.
Preparing to unpack .../18-curl_8.5.0-2ubuntu10.18_amd64.deb ...
Unpacking curl (8.5.0-2ubuntu10.18) ...
Selecting previously unselected package libldap-common.
Preparing to unpack .../19-libldap-common_2.6.10+dfsg-0ubuntu0.24.04.1_all.deb ...
Unpacking libldap-common (2.6.10+dfsg-0ubuntu0.24.04.1) ...
Selecting previously unselected package libsasl2-modules:amd64.
Preparing to unpack .../20-libsasl2-modules_2.1.28+dfsg1-5ubuntu3.2_amd64.deb ...
Unpacking libsasl2-modules:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Setting up libkeyutils1:amd64 (1.6.3-3build1) ...
Setting up libbrotli1:amd64 (1.1.0-2ubuntu0.1) ...
Setting up libsasl2-modules:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Setting up libpsl5t64:amd64 (0.21.2-1.1build1) ...
Setting up libnghttp2-14:amd64 (1.59.0-1ubuntu0.5) ...
Setting up krb5-locales (1.20.1-6ubuntu2.13) ...
Setting up libldap-common (2.6.10+dfsg-0ubuntu0.24.04.1) ...
Setting up libkrb5support0:amd64 (1.20.1-6ubuntu2.13) ...
Setting up libsasl2-modules-db:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Setting up librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2build7) ...
Setting up libk5crypto3:amd64 (1.20.1-6ubuntu2.13) ...
Setting up libsasl2-2:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Setting up libkrb5-3:amd64 (1.20.1-6ubuntu2.13) ...
Setting up openssl (3.0.13-0ubuntu3.18) ...
Setting up publicsuffix (20231001.0357-0.1) ...
Setting up libldap2:amd64 (2.6.10+dfsg-0ubuntu0.24.04.1) ...
Setting up ca-certificates (20261130ubuntu0.24.04.1) ...
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.38.2 /usr/local/share/perl/5.38.2 /usr/lib/x86_64-linux-gnu/perl5/5.38 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.38 /usr/share/perl/5.38 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)
debconf: falling back to frontend: Teletype
Updating certificates in /etc/ssl/certs...
112 added, 0 removed; done.
Running hooks in /etc/ca-certificates/update.d...
done.
Setting up libgssapi-krb5-2:amd64 (1.20.1-6ubuntu2.13) ...
Setting up libssh-4:amd64 (0.10.6-2ubuntu0.6) ...
Setting up libcurl4t64:amd64 (8.5.0-2ubuntu10.18) ...
Setting up curl (8.5.0-2ubuntu10.18) ...
Processing triggers for libc-bin (2.39-0ubuntu8.13) ...
[exit 0]
```

## `docker exec tuou apt-get install -y curl`

```text
Reading package lists...
Building dependency tree...
Reading state information...
E: Unable to locate package curl
[exit 100]
```

## `docker diff tuou`

```text
(no output)
[exit 0]
```

## `docker exec -it tuou apt-get install -y iputils-ping`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
E: Unable to locate package iputils-ping
[exit 100]
```

## `docker exec -it tuou apt-get update`

```text
Get:1 http://security.ubuntu.com/ubuntu noble-security InRelease [126 kB]
Get:2 http://archive.ubuntu.com/ubuntu noble InRelease [256 kB]
Get:3 http://security.ubuntu.com/ubuntu noble-security/multiverse amd64 Packages [68.4 kB]
Get:4 http://security.ubuntu.com/ubuntu noble-security/universe amd64 Packages [1646 kB]
Get:5 http://archive.ubuntu.com/ubuntu noble-updates InRelease [126 kB]
Get:6 http://archive.ubuntu.com/ubuntu noble-backports InRelease [126 kB]
Get:7 http://security.ubuntu.com/ubuntu noble-security/main amd64 Packages [1625 kB]
Get:8 http://archive.ubuntu.com/ubuntu noble/multiverse amd64 Packages [331 kB]
Get:9 http://archive.ubuntu.com/ubuntu noble/universe amd64 Packages [19.3 MB]
Get:10 http://security.ubuntu.com/ubuntu noble-security/restricted amd64 Packages [2447 kB]
Get:11 http://archive.ubuntu.com/ubuntu noble/main amd64 Packages [1808 kB]
Get:12 http://archive.ubuntu.com/ubuntu noble/restricted amd64 Packages [117 kB]
Get:13 http://archive.ubuntu.com/ubuntu noble-updates/multiverse amd64 Packages [61.4 kB]
Get:14 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 Packages [1973 kB]
Get:15 http://archive.ubuntu.com/ubuntu noble-updates/universe amd64 Packages [2239 kB]
Get:16 http://archive.ubuntu.com/ubuntu noble-updates/restricted amd64 Packages [2655 kB]
Get:17 http://archive.ubuntu.com/ubuntu noble-backports/universe amd64 Packages [40.8 kB]
Get:18 http://archive.ubuntu.com/ubuntu noble-backports/multiverse amd64 Packages [669 B]
Get:19 http://archive.ubuntu.com/ubuntu noble-backports/main amd64 Packages [78.2 kB]
Fetched 35.0 MB in 1min 1s (577 kB/s)
Reading package lists... Done
[exit 0]
```

## `docker diff tuou`

```text
C /var
C /var/lib
C /var/lib/apt
C /var/lib/apt/lists
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_noble-updates_universe_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_noble_InRelease
A /var/lib/apt/lists/partial
A /var/lib/apt/lists/security.ubuntu.com_ubuntu_dists_noble-security_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/security.ubuntu.com_ubuntu_dists_noble-security_restricted_binary-amd64_Packages.lz4
A /var/lib/apt/lists/security.ubuntu.com_ubuntu_dists_noble-security_InRelease
A /var/lib/apt/lists/security.ubuntu.com_ubuntu_dists_noble-security_multiverse_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_noble-backports_InRelease
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_noble-backports_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_noble-backports_multiverse_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_noble-updates_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_noble-updates_multiverse_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_noble_multiverse_binary-amd64_Packages.lz4
A /var/lib/apt/lists/auxfiles
A /var/lib/apt/lists/lock
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_noble-backports_universe_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_noble-updates_InRelease
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_noble_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_noble_restricted_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_noble_universe_binary-amd64_Packages.lz4
A /var/lib/apt/lists/security.ubuntu.com_ubuntu_dists_noble-security_universe_binary-amd64_Packages.lz4
A /var/lib/apt/lists/archive.ubuntu.com_ubuntu_dists_noble-updates_restricted_binary-amd64_Packages.lz4
[exit 0]
```

## `docker exec -it tuou apt-get update`

```text
Hit:1 http://security.ubuntu.com/ubuntu noble-security InRelease
Hit:2 http://archive.ubuntu.com/ubuntu noble InRelease
Hit:3 http://archive.ubuntu.com/ubuntu noble-updates InRelease
Hit:4 http://archive.ubuntu.com/ubuntu noble-backports InRelease
Reading package lists... Done
[exit 0]
```

## `docker exec -it tuoa apt-get install -y curl`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
The following additional packages will be installed:
  ca-certificates krb5-locales libbrotli1 libcurl4t64 libgssapi-krb5-2 libk5crypto3 libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2
  libnghttp2-14 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules libsasl2-modules-db libssh-4 openssl publicsuffix
Suggested packages:
  krb5-doc krb5-user libsasl2-modules-gssapi-mit | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp libsasl2-modules-sql
The following NEW packages will be installed:
  ca-certificates curl krb5-locales libbrotli1 libcurl4t64 libgssapi-krb5-2 libk5crypto3 libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2
  libnghttp2-14 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules libsasl2-modules-db libssh-4 openssl publicsuffix
0 upgraded, 21 newly installed, 0 to remove and 6 not upgraded.
Need to get 3554 kB of archives.
After this operation, 9161 kB of additional disk space will be used.
Get:1 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 openssl amd64 3.0.13-0ubuntu3.18 [1002 kB]
Get:2 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 ca-certificates all 20261130ubuntu0.24.04.1 [131 kB]
Get:3 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 krb5-locales all 1.20.1-6ubuntu2.13 [16.8 kB]
Get:4 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libkrb5support0 amd64 1.20.1-6ubuntu2.13 [36.4 kB]
Get:5 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libk5crypto3 amd64 1.20.1-6ubuntu2.13 [82.0 kB]
Get:6 http://archive.ubuntu.com/ubuntu noble/main amd64 libkeyutils1 amd64 1.6.3-3build1 [9490 B]
Get:7 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libkrb5-3 amd64 1.20.1-6ubuntu2.13 [348 kB]
Get:8 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libgssapi-krb5-2 amd64 1.20.1-6ubuntu2.13 [143 kB]
Get:9 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libnghttp2-14 amd64 1.59.0-1ubuntu0.5 [74.7 kB]
Get:10 http://archive.ubuntu.com/ubuntu noble/main amd64 libpsl5t64 amd64 0.21.2-1.1build1 [57.1 kB]
Get:11 http://archive.ubuntu.com/ubuntu noble/main amd64 publicsuffix all 20231001.0357-0.1 [129 kB]
Get:12 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libbrotli1 amd64 1.1.0-2ubuntu0.1 [331 kB]
Get:13 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libsasl2-modules-db amd64 2.1.28+dfsg1-5ubuntu3.2 [20.5 kB]
Get:14 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libsasl2-2 amd64 2.1.28+dfsg1-5ubuntu3.2 [53.2 kB]
Get:15 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libldap2 amd64 2.6.10+dfsg-0ubuntu0.24.04.1 [198 kB]
Get:16 http://archive.ubuntu.com/ubuntu noble/main amd64 librtmp1 amd64 2.4+20151223.gitfa8646d.1-2build7 [56.3 kB]
Get:17 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libssh-4 amd64 0.10.6-2ubuntu0.6 [191 kB]
Get:18 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libcurl4t64 amd64 8.5.0-2ubuntu10.18 [345 kB]
Get:19 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 curl amd64 8.5.0-2ubuntu10.18 [226 kB]
Get:20 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libldap-common all 2.6.10+dfsg-0ubuntu0.24.04.1 [32.9 kB]
Get:21 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libsasl2-modules amd64 2.1.28+dfsg1-5ubuntu3.2 [70.1 kB]
Fetched 3554 kB in 5s (699 kB/s)
debconf: delaying package configuration, since apt-utils is not installed
Selecting previously unselected package openssl.
(Reading database ... 4381 files and directories currently installed.)
Preparing to unpack .../00-openssl_3.0.13-0ubuntu3.18_amd64.deb ...
Unpacking openssl (3.0.13-0ubuntu3.18) ...
Selecting previously unselected package ca-certificates.
Preparing to unpack .../01-ca-certificates_20261130ubuntu0.24.04.1_all.deb ...
Unpacking ca-certificates (20261130ubuntu0.24.04.1) ...
Selecting previously unselected package krb5-locales.
Preparing to unpack .../02-krb5-locales_1.20.1-6ubuntu2.13_all.deb ...
Unpacking krb5-locales (1.20.1-6ubuntu2.13) ...
Selecting previously unselected package libkrb5support0:amd64.
Preparing to unpack .../03-libkrb5support0_1.20.1-6ubuntu2.13_amd64.deb ...
Unpacking libkrb5support0:amd64 (1.20.1-6ubuntu2.13) ...
Selecting previously unselected package libk5crypto3:amd64.
Preparing to unpack .../04-libk5crypto3_1.20.1-6ubuntu2.13_amd64.deb ...
Unpacking libk5crypto3:amd64 (1.20.1-6ubuntu2.13) ...
Selecting previously unselected package libkeyutils1:amd64.
Preparing to unpack .../05-libkeyutils1_1.6.3-3build1_amd64.deb ...
Unpacking libkeyutils1:amd64 (1.6.3-3build1) ...
Selecting previously unselected package libkrb5-3:amd64.
Preparing to unpack .../06-libkrb5-3_1.20.1-6ubuntu2.13_amd64.deb ...
Unpacking libkrb5-3:amd64 (1.20.1-6ubuntu2.13) ...
Selecting previously unselected package libgssapi-krb5-2:amd64.
Preparing to unpack .../07-libgssapi-krb5-2_1.20.1-6ubuntu2.13_amd64.deb ...
Unpacking libgssapi-krb5-2:amd64 (1.20.1-6ubuntu2.13) ...
Selecting previously unselected package libnghttp2-14:amd64.
Preparing to unpack .../08-libnghttp2-14_1.59.0-1ubuntu0.5_amd64.deb ...
Unpacking libnghttp2-14:amd64 (1.59.0-1ubuntu0.5) ...
Selecting previously unselected package libpsl5t64:amd64.
Preparing to unpack .../09-libpsl5t64_0.21.2-1.1build1_amd64.deb ...
Unpacking libpsl5t64:amd64 (0.21.2-1.1build1) ...
Selecting previously unselected package publicsuffix.
Preparing to unpack .../10-publicsuffix_20231001.0357-0.1_all.deb ...
Unpacking publicsuffix (20231001.0357-0.1) ...
Selecting previously unselected package libbrotli1:amd64.
Preparing to unpack .../11-libbrotli1_1.1.0-2ubuntu0.1_amd64.deb ...
Unpacking libbrotli1:amd64 (1.1.0-2ubuntu0.1) ...
Selecting previously unselected package libsasl2-modules-db:amd64.
Preparing to unpack .../12-libsasl2-modules-db_2.1.28+dfsg1-5ubuntu3.2_amd64.deb ...
Unpacking libsasl2-modules-db:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Selecting previously unselected package libsasl2-2:amd64.
Preparing to unpack .../13-libsasl2-2_2.1.28+dfsg1-5ubuntu3.2_amd64.deb ...
Unpacking libsasl2-2:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Selecting previously unselected package libldap2:amd64.
Preparing to unpack .../14-libldap2_2.6.10+dfsg-0ubuntu0.24.04.1_amd64.deb ...
Unpacking libldap2:amd64 (2.6.10+dfsg-0ubuntu0.24.04.1) ...
Selecting previously unselected package librtmp1:amd64.
Preparing to unpack .../15-librtmp1_2.4+20151223.gitfa8646d.1-2build7_amd64.deb ...
Unpacking librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2build7) ...
Selecting previously unselected package libssh-4:amd64.
Preparing to unpack .../16-libssh-4_0.10.6-2ubuntu0.6_amd64.deb ...
Unpacking libssh-4:amd64 (0.10.6-2ubuntu0.6) ...
Selecting previously unselected package libcurl4t64:amd64.
Preparing to unpack .../17-libcurl4t64_8.5.0-2ubuntu10.18_amd64.deb ...
Unpacking libcurl4t64:amd64 (8.5.0-2ubuntu10.18) ...
Selecting previously unselected package curl.
Preparing to unpack .../18-curl_8.5.0-2ubuntu10.18_amd64.deb ...
Unpacking curl (8.5.0-2ubuntu10.18) ...
Selecting previously unselected package libldap-common.
Preparing to unpack .../19-libldap-common_2.6.10+dfsg-0ubuntu0.24.04.1_all.deb ...
Unpacking libldap-common (2.6.10+dfsg-0ubuntu0.24.04.1) ...
Selecting previously unselected package libsasl2-modules:amd64.
Preparing to unpack .../20-libsasl2-modules_2.1.28+dfsg1-5ubuntu3.2_amd64.deb ...
Unpacking libsasl2-modules:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Setting up libkeyutils1:amd64 (1.6.3-3build1) ...
Setting up libbrotli1:amd64 (1.1.0-2ubuntu0.1) ...
Setting up libsasl2-modules:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Setting up libpsl5t64:amd64 (0.21.2-1.1build1) ...
Setting up libnghttp2-14:amd64 (1.59.0-1ubuntu0.5) ...
Setting up krb5-locales (1.20.1-6ubuntu2.13) ...
Setting up libldap-common (2.6.10+dfsg-0ubuntu0.24.04.1) ...
Setting up libkrb5support0:amd64 (1.20.1-6ubuntu2.13) ...
Setting up libsasl2-modules-db:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Setting up librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2build7) ...
Setting up libk5crypto3:amd64 (1.20.1-6ubuntu2.13) ...
Setting up libsasl2-2:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Setting up libkrb5-3:amd64 (1.20.1-6ubuntu2.13) ...
Setting up openssl (3.0.13-0ubuntu3.18) ...
Setting up publicsuffix (20231001.0357-0.1) ...
Setting up libldap2:amd64 (2.6.10+dfsg-0ubuntu0.24.04.1) ...
Setting up ca-certificates (20261130ubuntu0.24.04.1) ...
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.38.2 /usr/local/share/perl/5.38.2 /usr/lib/x86_64-linux-gnu/perl5/5.38 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.38 /usr/share/perl/5.38 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)
debconf: falling back to frontend: Teletype
Updating certificates in /etc/ssl/certs...
112 added, 0 removed; done.
Running hooks in /etc/ca-certificates/update.d...
done.
Setting up libgssapi-krb5-2:amd64 (1.20.1-6ubuntu2.13) ...
Setting up libssh-4:amd64 (0.10.6-2ubuntu0.6) ...
Setting up libcurl4t64:amd64 (8.5.0-2ubuntu10.18) ...
Setting up curl (8.5.0-2ubuntu10.18) ...
Processing triggers for libc-bin (2.39-0ubuntu8.13) ...
[exit 0]
```

## `docker exec -it tuoa apt-get install -y curl`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
curl is already the newest version (8.5.0-2ubuntu10.18).
0 upgraded, 0 newly installed, 0 to remove and 6 not upgraded.
[exit 0]
```

## `docker exec -it tuoa apt-get install -y iputils-ping`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
The following additional packages will be installed:
  libcap2-bin libpam-cap
The following NEW packages will be installed:
  iputils-ping libcap2-bin libpam-cap
0 upgraded, 3 newly installed, 0 to remove and 6 not upgraded.
Need to get 91.2 kB of archives.
After this operation, 322 kB of additional disk space will be used.
Get:1 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libcap2-bin amd64 1:2.66-5ubuntu2.4 [34.1 kB]
Get:2 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 iputils-ping amd64 3:20240117-1ubuntu0.1 [44.6 kB]
Get:3 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libpam-cap amd64 1:2.66-5ubuntu2.4 [12.5 kB]
Fetched 91.2 kB in 2s (40.5 kB/s)
debconf: delaying package configuration, since apt-utils is not installed
Selecting previously unselected package libcap2-bin.
(Reading database ... 4980 files and directories currently installed.)
Preparing to unpack .../libcap2-bin_1%3a2.66-5ubuntu2.4_amd64.deb ...
Unpacking libcap2-bin (1:2.66-5ubuntu2.4) ...
Selecting previously unselected package iputils-ping.
Preparing to unpack .../iputils-ping_3%3a20240117-1ubuntu0.1_amd64.deb ...
Unpacking iputils-ping (3:20240117-1ubuntu0.1) ...
Selecting previously unselected package libpam-cap:amd64.
Preparing to unpack .../libpam-cap_1%3a2.66-5ubuntu2.4_amd64.deb ...
Unpacking libpam-cap:amd64 (1:2.66-5ubuntu2.4) ...
Setting up libcap2-bin (1:2.66-5ubuntu2.4) ...
Setting up libpam-cap:amd64 (1:2.66-5ubuntu2.4) ...
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.38.2 /usr/local/share/perl/5.38.2 /usr/lib/x86_64-linux-gnu/perl5/5.38 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.38 /usr/share/perl/5.38 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)
debconf: falling back to frontend: Teletype
Setting up iputils-ping (3:20240117-1ubuntu0.1) ...
[exit 0]
```

## `docker exec tuoa curl http://localhost`

```text
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed
  0     0    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0
curl: (7) Failed to connect to localhost port 80 after 12 ms: Couldn't connect to server
[exit 7]
```

## `docker exec tuoa curl -s http://localhost`

```text
(no output)
[exit 7]
```

## `docker exec -it tuoa curl http://localhost`

```text
curl: (7) Failed to connect to localhost port 80 after 0 ms: Couldn't connect to server
[exit 7]
```

## `docker exec -it tuoa curl http://nosuch`

```text
curl: (6) Could not resolve host: nosuch
[exit 6]
```

## `docker exec tuoa curl`

```text
curl: try 'curl --help' or 'curl --manual' for more information
[exit 2]
```

## `docker exec -it tuob apt-get install -y iputils-ping`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
The following additional packages will be installed:
  libcap2-bin libpam-cap
The following NEW packages will be installed:
  iputils-ping libcap2-bin libpam-cap
0 upgraded, 3 newly installed, 0 to remove and 6 not upgraded.
Need to get 91.2 kB of archives.
After this operation, 322 kB of additional disk space will be used.
Get:1 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libcap2-bin amd64 1:2.66-5ubuntu2.4 [34.1 kB]
Get:2 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 iputils-ping amd64 3:20240117-1ubuntu0.1 [44.6 kB]
Get:3 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libpam-cap amd64 1:2.66-5ubuntu2.4 [12.5 kB]
Fetched 91.2 kB in 2s (57.9 kB/s)
debconf: delaying package configuration, since apt-utils is not installed
Selecting previously unselected package libcap2-bin.
(Reading database ... 4381 files and directories currently installed.)
Preparing to unpack .../libcap2-bin_1%3a2.66-5ubuntu2.4_amd64.deb ...
Unpacking libcap2-bin (1:2.66-5ubuntu2.4) ...
Selecting previously unselected package iputils-ping.
Preparing to unpack .../iputils-ping_3%3a20240117-1ubuntu0.1_amd64.deb ...
Unpacking iputils-ping (3:20240117-1ubuntu0.1) ...
Selecting previously unselected package libpam-cap:amd64.
Preparing to unpack .../libpam-cap_1%3a2.66-5ubuntu2.4_amd64.deb ...
Unpacking libpam-cap:amd64 (1:2.66-5ubuntu2.4) ...
Setting up libcap2-bin (1:2.66-5ubuntu2.4) ...
Setting up libpam-cap:amd64 (1:2.66-5ubuntu2.4) ...
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.38.2 /usr/local/share/perl/5.38.2 /usr/lib/x86_64-linux-gnu/perl5/5.38 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.38 /usr/share/perl/5.38 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)
debconf: falling back to frontend: Teletype
Setting up iputils-ping (3:20240117-1ubuntu0.1) ...
[exit 0]
```

## `docker exec -it tuob apt-get install -y curl`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
The following additional packages will be installed:
  ca-certificates krb5-locales libbrotli1 libcurl4t64 libgssapi-krb5-2 libk5crypto3 libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2
  libnghttp2-14 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules libsasl2-modules-db libssh-4 openssl publicsuffix
Suggested packages:
  krb5-doc krb5-user libsasl2-modules-gssapi-mit | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp libsasl2-modules-sql
The following NEW packages will be installed:
  ca-certificates curl krb5-locales libbrotli1 libcurl4t64 libgssapi-krb5-2 libk5crypto3 libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2
  libnghttp2-14 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules libsasl2-modules-db libssh-4 openssl publicsuffix
0 upgraded, 21 newly installed, 0 to remove and 6 not upgraded.
Need to get 3554 kB of archives.
After this operation, 9161 kB of additional disk space will be used.
Get:1 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 openssl amd64 3.0.13-0ubuntu3.18 [1002 kB]
Get:2 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 ca-certificates all 20261130ubuntu0.24.04.1 [131 kB]
Get:3 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 krb5-locales all 1.20.1-6ubuntu2.13 [16.8 kB]
Get:4 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libkrb5support0 amd64 1.20.1-6ubuntu2.13 [36.4 kB]
Get:5 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libk5crypto3 amd64 1.20.1-6ubuntu2.13 [82.0 kB]
Get:6 http://archive.ubuntu.com/ubuntu noble/main amd64 libkeyutils1 amd64 1.6.3-3build1 [9490 B]
Get:7 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libkrb5-3 amd64 1.20.1-6ubuntu2.13 [348 kB]
Get:8 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libgssapi-krb5-2 amd64 1.20.1-6ubuntu2.13 [143 kB]
Get:9 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libnghttp2-14 amd64 1.59.0-1ubuntu0.5 [74.7 kB]
Get:10 http://archive.ubuntu.com/ubuntu noble/main amd64 libpsl5t64 amd64 0.21.2-1.1build1 [57.1 kB]
Get:11 http://archive.ubuntu.com/ubuntu noble/main amd64 publicsuffix all 20231001.0357-0.1 [129 kB]
Get:12 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libbrotli1 amd64 1.1.0-2ubuntu0.1 [331 kB]
Get:13 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libsasl2-modules-db amd64 2.1.28+dfsg1-5ubuntu3.2 [20.5 kB]
Get:14 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libsasl2-2 amd64 2.1.28+dfsg1-5ubuntu3.2 [53.2 kB]
Get:15 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libldap2 amd64 2.6.10+dfsg-0ubuntu0.24.04.1 [198 kB]
Get:16 http://archive.ubuntu.com/ubuntu noble/main amd64 librtmp1 amd64 2.4+20151223.gitfa8646d.1-2build7 [56.3 kB]
Get:17 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libssh-4 amd64 0.10.6-2ubuntu0.6 [191 kB]
Get:18 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libcurl4t64 amd64 8.5.0-2ubuntu10.18 [345 kB]
Get:19 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 curl amd64 8.5.0-2ubuntu10.18 [226 kB]
Get:20 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libldap-common all 2.6.10+dfsg-0ubuntu0.24.04.1 [32.9 kB]
Get:21 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libsasl2-modules amd64 2.1.28+dfsg1-5ubuntu3.2 [70.1 kB]
Fetched 3554 kB in 18s (194 kB/s)
debconf: delaying package configuration, since apt-utils is not installed
Selecting previously unselected package openssl.
(Reading database ... 4413 files and directories currently installed.)
Preparing to unpack .../00-openssl_3.0.13-0ubuntu3.18_amd64.deb ...
Unpacking openssl (3.0.13-0ubuntu3.18) ...
Selecting previously unselected package ca-certificates.
Preparing to unpack .../01-ca-certificates_20261130ubuntu0.24.04.1_all.deb ...
Unpacking ca-certificates (20261130ubuntu0.24.04.1) ...
Selecting previously unselected package krb5-locales.
Preparing to unpack .../02-krb5-locales_1.20.1-6ubuntu2.13_all.deb ...
Unpacking krb5-locales (1.20.1-6ubuntu2.13) ...
Selecting previously unselected package libkrb5support0:amd64.
Preparing to unpack .../03-libkrb5support0_1.20.1-6ubuntu2.13_amd64.deb ...
Unpacking libkrb5support0:amd64 (1.20.1-6ubuntu2.13) ...
Selecting previously unselected package libk5crypto3:amd64.
Preparing to unpack .../04-libk5crypto3_1.20.1-6ubuntu2.13_amd64.deb ...
Unpacking libk5crypto3:amd64 (1.20.1-6ubuntu2.13) ...
Selecting previously unselected package libkeyutils1:amd64.
Preparing to unpack .../05-libkeyutils1_1.6.3-3build1_amd64.deb ...
Unpacking libkeyutils1:amd64 (1.6.3-3build1) ...
Selecting previously unselected package libkrb5-3:amd64.
Preparing to unpack .../06-libkrb5-3_1.20.1-6ubuntu2.13_amd64.deb ...
Unpacking libkrb5-3:amd64 (1.20.1-6ubuntu2.13) ...
Selecting previously unselected package libgssapi-krb5-2:amd64.
Preparing to unpack .../07-libgssapi-krb5-2_1.20.1-6ubuntu2.13_amd64.deb ...
Unpacking libgssapi-krb5-2:amd64 (1.20.1-6ubuntu2.13) ...
Selecting previously unselected package libnghttp2-14:amd64.
Preparing to unpack .../08-libnghttp2-14_1.59.0-1ubuntu0.5_amd64.deb ...
Unpacking libnghttp2-14:amd64 (1.59.0-1ubuntu0.5) ...
Selecting previously unselected package libpsl5t64:amd64.
Preparing to unpack .../09-libpsl5t64_0.21.2-1.1build1_amd64.deb ...
Unpacking libpsl5t64:amd64 (0.21.2-1.1build1) ...
Selecting previously unselected package publicsuffix.
Preparing to unpack .../10-publicsuffix_20231001.0357-0.1_all.deb ...
Unpacking publicsuffix (20231001.0357-0.1) ...
Selecting previously unselected package libbrotli1:amd64.
Preparing to unpack .../11-libbrotli1_1.1.0-2ubuntu0.1_amd64.deb ...
Unpacking libbrotli1:amd64 (1.1.0-2ubuntu0.1) ...
Selecting previously unselected package libsasl2-modules-db:amd64.
Preparing to unpack .../12-libsasl2-modules-db_2.1.28+dfsg1-5ubuntu3.2_amd64.deb ...
Unpacking libsasl2-modules-db:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Selecting previously unselected package libsasl2-2:amd64.
Preparing to unpack .../13-libsasl2-2_2.1.28+dfsg1-5ubuntu3.2_amd64.deb ...
Unpacking libsasl2-2:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Selecting previously unselected package libldap2:amd64.
Preparing to unpack .../14-libldap2_2.6.10+dfsg-0ubuntu0.24.04.1_amd64.deb ...
Unpacking libldap2:amd64 (2.6.10+dfsg-0ubuntu0.24.04.1) ...
Selecting previously unselected package librtmp1:amd64.
Preparing to unpack .../15-librtmp1_2.4+20151223.gitfa8646d.1-2build7_amd64.deb ...
Unpacking librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2build7) ...
Selecting previously unselected package libssh-4:amd64.
Preparing to unpack .../16-libssh-4_0.10.6-2ubuntu0.6_amd64.deb ...
Unpacking libssh-4:amd64 (0.10.6-2ubuntu0.6) ...
Selecting previously unselected package libcurl4t64:amd64.
Preparing to unpack .../17-libcurl4t64_8.5.0-2ubuntu10.18_amd64.deb ...
Unpacking libcurl4t64:amd64 (8.5.0-2ubuntu10.18) ...
Selecting previously unselected package curl.
Preparing to unpack .../18-curl_8.5.0-2ubuntu10.18_amd64.deb ...
Unpacking curl (8.5.0-2ubuntu10.18) ...
Selecting previously unselected package libldap-common.
Preparing to unpack .../19-libldap-common_2.6.10+dfsg-0ubuntu0.24.04.1_all.deb ...
Unpacking libldap-common (2.6.10+dfsg-0ubuntu0.24.04.1) ...
Selecting previously unselected package libsasl2-modules:amd64.
Preparing to unpack .../20-libsasl2-modules_2.1.28+dfsg1-5ubuntu3.2_amd64.deb ...
Unpacking libsasl2-modules:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Setting up libkeyutils1:amd64 (1.6.3-3build1) ...
Setting up libbrotli1:amd64 (1.1.0-2ubuntu0.1) ...
Setting up libsasl2-modules:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Setting up libpsl5t64:amd64 (0.21.2-1.1build1) ...
Setting up libnghttp2-14:amd64 (1.59.0-1ubuntu0.5) ...
Setting up krb5-locales (1.20.1-6ubuntu2.13) ...
Setting up libldap-common (2.6.10+dfsg-0ubuntu0.24.04.1) ...
Setting up libkrb5support0:amd64 (1.20.1-6ubuntu2.13) ...
Setting up libsasl2-modules-db:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Setting up librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2build7) ...
Setting up libk5crypto3:amd64 (1.20.1-6ubuntu2.13) ...
Setting up libsasl2-2:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Setting up libkrb5-3:amd64 (1.20.1-6ubuntu2.13) ...
Setting up openssl (3.0.13-0ubuntu3.18) ...
Setting up publicsuffix (20231001.0357-0.1) ...
Setting up libldap2:amd64 (2.6.10+dfsg-0ubuntu0.24.04.1) ...
Setting up ca-certificates (20261130ubuntu0.24.04.1) ...
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.38.2 /usr/local/share/perl/5.38.2 /usr/lib/x86_64-linux-gnu/perl5/5.38 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.38 /usr/share/perl/5.38 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)
debconf: falling back to frontend: Teletype
Updating certificates in /etc/ssl/certs...
112 added, 0 removed; done.
Running hooks in /etc/ca-certificates/update.d...
done.
Setting up libgssapi-krb5-2:amd64 (1.20.1-6ubuntu2.13) ...
Setting up libssh-4:amd64 (0.10.6-2ubuntu0.6) ...
Setting up libcurl4t64:amd64 (8.5.0-2ubuntu10.18) ...
Setting up curl (8.5.0-2ubuntu10.18) ...
Processing triggers for libc-bin (2.39-0ubuntu8.13) ...
[exit 0]
```

## `docker exec -it tuoc apt-get install -y curl iputils-ping`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
The following additional packages will be installed:
  ca-certificates krb5-locales libbrotli1 libcap2-bin libcurl4t64 libgssapi-krb5-2 libk5crypto3 libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2
  libnghttp2-14 libpam-cap libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules libsasl2-modules-db libssh-4 openssl publicsuffix
Suggested packages:
  krb5-doc krb5-user libsasl2-modules-gssapi-mit | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp libsasl2-modules-sql
The following NEW packages will be installed:
  ca-certificates curl iputils-ping krb5-locales libbrotli1 libcap2-bin libcurl4t64 libgssapi-krb5-2 libk5crypto3 libkeyutils1 libkrb5-3 libkrb5support0
  libldap-common libldap2 libnghttp2-14 libpam-cap libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules libsasl2-modules-db libssh-4 openssl publicsuffix
0 upgraded, 24 newly installed, 0 to remove and 6 not upgraded.
Need to get 3645 kB of archives.
After this operation, 9482 kB of additional disk space will be used.
Get:1 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 openssl amd64 3.0.13-0ubuntu3.18 [1002 kB]
Get:2 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 ca-certificates all 20261130ubuntu0.24.04.1 [131 kB]
Get:3 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libcap2-bin amd64 1:2.66-5ubuntu2.4 [34.1 kB]
Get:4 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 iputils-ping amd64 3:20240117-1ubuntu0.1 [44.6 kB]
Get:5 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 krb5-locales all 1.20.1-6ubuntu2.13 [16.8 kB]
Get:6 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libkrb5support0 amd64 1.20.1-6ubuntu2.13 [36.4 kB]
Get:7 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libk5crypto3 amd64 1.20.1-6ubuntu2.13 [82.0 kB]
Get:8 http://archive.ubuntu.com/ubuntu noble/main amd64 libkeyutils1 amd64 1.6.3-3build1 [9490 B]
Get:9 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libkrb5-3 amd64 1.20.1-6ubuntu2.13 [348 kB]
Get:10 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libgssapi-krb5-2 amd64 1.20.1-6ubuntu2.13 [143 kB]
Get:11 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libpam-cap amd64 1:2.66-5ubuntu2.4 [12.5 kB]
Get:12 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libnghttp2-14 amd64 1.59.0-1ubuntu0.5 [74.7 kB]
Get:13 http://archive.ubuntu.com/ubuntu noble/main amd64 libpsl5t64 amd64 0.21.2-1.1build1 [57.1 kB]
Get:14 http://archive.ubuntu.com/ubuntu noble/main amd64 publicsuffix all 20231001.0357-0.1 [129 kB]
Get:15 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libbrotli1 amd64 1.1.0-2ubuntu0.1 [331 kB]
Get:16 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libsasl2-modules-db amd64 2.1.28+dfsg1-5ubuntu3.2 [20.5 kB]
Get:17 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libsasl2-2 amd64 2.1.28+dfsg1-5ubuntu3.2 [53.2 kB]
Get:18 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libldap2 amd64 2.6.10+dfsg-0ubuntu0.24.04.1 [198 kB]
Get:19 http://archive.ubuntu.com/ubuntu noble/main amd64 librtmp1 amd64 2.4+20151223.gitfa8646d.1-2build7 [56.3 kB]
Get:20 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libssh-4 amd64 0.10.6-2ubuntu0.6 [191 kB]
Get:21 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libcurl4t64 amd64 8.5.0-2ubuntu10.18 [345 kB]
Get:22 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 curl amd64 8.5.0-2ubuntu10.18 [226 kB]
Get:23 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libldap-common all 2.6.10+dfsg-0ubuntu0.24.04.1 [32.9 kB]
Get:24 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libsasl2-modules amd64 2.1.28+dfsg1-5ubuntu3.2 [70.1 kB]
Fetched 3645 kB in 13s (277 kB/s)
debconf: delaying package configuration, since apt-utils is not installed
Selecting previously unselected package openssl.
(Reading database ... 4381 files and directories currently installed.)
Preparing to unpack .../00-openssl_3.0.13-0ubuntu3.18_amd64.deb ...
Unpacking openssl (3.0.13-0ubuntu3.18) ...
Selecting previously unselected package ca-certificates.
Preparing to unpack .../01-ca-certificates_20261130ubuntu0.24.04.1_all.deb ...
Unpacking ca-certificates (20261130ubuntu0.24.04.1) ...
Selecting previously unselected package libcap2-bin.
Preparing to unpack .../02-libcap2-bin_1%3a2.66-5ubuntu2.4_amd64.deb ...
Unpacking libcap2-bin (1:2.66-5ubuntu2.4) ...
Selecting previously unselected package iputils-ping.
Preparing to unpack .../03-iputils-ping_3%3a20240117-1ubuntu0.1_amd64.deb ...
Unpacking iputils-ping (3:20240117-1ubuntu0.1) ...
Selecting previously unselected package krb5-locales.
Preparing to unpack .../04-krb5-locales_1.20.1-6ubuntu2.13_all.deb ...
Unpacking krb5-locales (1.20.1-6ubuntu2.13) ...
Selecting previously unselected package libkrb5support0:amd64.
Preparing to unpack .../05-libkrb5support0_1.20.1-6ubuntu2.13_amd64.deb ...
Unpacking libkrb5support0:amd64 (1.20.1-6ubuntu2.13) ...
Selecting previously unselected package libk5crypto3:amd64.
Preparing to unpack .../06-libk5crypto3_1.20.1-6ubuntu2.13_amd64.deb ...
Unpacking libk5crypto3:amd64 (1.20.1-6ubuntu2.13) ...
Selecting previously unselected package libkeyutils1:amd64.
Preparing to unpack .../07-libkeyutils1_1.6.3-3build1_amd64.deb ...
Unpacking libkeyutils1:amd64 (1.6.3-3build1) ...
Selecting previously unselected package libkrb5-3:amd64.
Preparing to unpack .../08-libkrb5-3_1.20.1-6ubuntu2.13_amd64.deb ...
Unpacking libkrb5-3:amd64 (1.20.1-6ubuntu2.13) ...
Selecting previously unselected package libgssapi-krb5-2:amd64.
Preparing to unpack .../09-libgssapi-krb5-2_1.20.1-6ubuntu2.13_amd64.deb ...
Unpacking libgssapi-krb5-2:amd64 (1.20.1-6ubuntu2.13) ...
Selecting previously unselected package libpam-cap:amd64.
Preparing to unpack .../10-libpam-cap_1%3a2.66-5ubuntu2.4_amd64.deb ...
Unpacking libpam-cap:amd64 (1:2.66-5ubuntu2.4) ...
Selecting previously unselected package libnghttp2-14:amd64.
Preparing to unpack .../11-libnghttp2-14_1.59.0-1ubuntu0.5_amd64.deb ...
Unpacking libnghttp2-14:amd64 (1.59.0-1ubuntu0.5) ...
Selecting previously unselected package libpsl5t64:amd64.
Preparing to unpack .../12-libpsl5t64_0.21.2-1.1build1_amd64.deb ...
Unpacking libpsl5t64:amd64 (0.21.2-1.1build1) ...
Selecting previously unselected package publicsuffix.
Preparing to unpack .../13-publicsuffix_20231001.0357-0.1_all.deb ...
Unpacking publicsuffix (20231001.0357-0.1) ...
Selecting previously unselected package libbrotli1:amd64.
Preparing to unpack .../14-libbrotli1_1.1.0-2ubuntu0.1_amd64.deb ...
Unpacking libbrotli1:amd64 (1.1.0-2ubuntu0.1) ...
Selecting previously unselected package libsasl2-modules-db:amd64.
Preparing to unpack .../15-libsasl2-modules-db_2.1.28+dfsg1-5ubuntu3.2_amd64.deb ...
Unpacking libsasl2-modules-db:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Selecting previously unselected package libsasl2-2:amd64.
Preparing to unpack .../16-libsasl2-2_2.1.28+dfsg1-5ubuntu3.2_amd64.deb ...
Unpacking libsasl2-2:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Selecting previously unselected package libldap2:amd64.
Preparing to unpack .../17-libldap2_2.6.10+dfsg-0ubuntu0.24.04.1_amd64.deb ...
Unpacking libldap2:amd64 (2.6.10+dfsg-0ubuntu0.24.04.1) ...
Selecting previously unselected package librtmp1:amd64.
Preparing to unpack .../18-librtmp1_2.4+20151223.gitfa8646d.1-2build7_amd64.deb ...
Unpacking librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2build7) ...
Selecting previously unselected package libssh-4:amd64.
Preparing to unpack .../19-libssh-4_0.10.6-2ubuntu0.6_amd64.deb ...
Unpacking libssh-4:amd64 (0.10.6-2ubuntu0.6) ...
Selecting previously unselected package libcurl4t64:amd64.
Preparing to unpack .../20-libcurl4t64_8.5.0-2ubuntu10.18_amd64.deb ...
Unpacking libcurl4t64:amd64 (8.5.0-2ubuntu10.18) ...
Selecting previously unselected package curl.
Preparing to unpack .../21-curl_8.5.0-2ubuntu10.18_amd64.deb ...
Unpacking curl (8.5.0-2ubuntu10.18) ...
Selecting previously unselected package libldap-common.
Preparing to unpack .../22-libldap-common_2.6.10+dfsg-0ubuntu0.24.04.1_all.deb ...
Unpacking libldap-common (2.6.10+dfsg-0ubuntu0.24.04.1) ...
Selecting previously unselected package libsasl2-modules:amd64.
Preparing to unpack .../23-libsasl2-modules_2.1.28+dfsg1-5ubuntu3.2_amd64.deb ...
Unpacking libsasl2-modules:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Setting up libkeyutils1:amd64 (1.6.3-3build1) ...
Setting up libbrotli1:amd64 (1.1.0-2ubuntu0.1) ...
Setting up libsasl2-modules:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Setting up libpsl5t64:amd64 (0.21.2-1.1build1) ...
Setting up libnghttp2-14:amd64 (1.59.0-1ubuntu0.5) ...
Setting up krb5-locales (1.20.1-6ubuntu2.13) ...
Setting up libldap-common (2.6.10+dfsg-0ubuntu0.24.04.1) ...
Setting up libkrb5support0:amd64 (1.20.1-6ubuntu2.13) ...
Setting up libsasl2-modules-db:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Setting up libcap2-bin (1:2.66-5ubuntu2.4) ...
Setting up librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2build7) ...
Setting up libk5crypto3:amd64 (1.20.1-6ubuntu2.13) ...
Setting up libsasl2-2:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Setting up libkrb5-3:amd64 (1.20.1-6ubuntu2.13) ...
Setting up openssl (3.0.13-0ubuntu3.18) ...
Setting up libpam-cap:amd64 (1:2.66-5ubuntu2.4) ...
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.38.2 /usr/local/share/perl/5.38.2 /usr/lib/x86_64-linux-gnu/perl5/5.38 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.38 /usr/share/perl/5.38 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)
debconf: falling back to frontend: Teletype
Setting up iputils-ping (3:20240117-1ubuntu0.1) ...
Setting up publicsuffix (20231001.0357-0.1) ...
Setting up libldap2:amd64 (2.6.10+dfsg-0ubuntu0.24.04.1) ...
Setting up ca-certificates (20261130ubuntu0.24.04.1) ...
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.38.2 /usr/local/share/perl/5.38.2 /usr/lib/x86_64-linux-gnu/perl5/5.38 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.38 /usr/share/perl/5.38 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)
debconf: falling back to frontend: Teletype
Updating certificates in /etc/ssl/certs...
112 added, 0 removed; done.
Running hooks in /etc/ca-certificates/update.d...
done.
Setting up libgssapi-krb5-2:amd64 (1.20.1-6ubuntu2.13) ...
Setting up libssh-4:amd64 (0.10.6-2ubuntu0.6) ...
Setting up libcurl4t64:amd64 (8.5.0-2ubuntu10.18) ...
Setting up curl (8.5.0-2ubuntu10.18) ...
Processing triggers for libc-bin (2.39-0ubuntu8.13) ...
[exit 0]
```

## `docker exec tuod apt-get install -y curl iputils-ping`

```text
Reading package lists...
Building dependency tree...
Reading state information...
The following additional packages will be installed:
  ca-certificates krb5-locales libbrotli1 libcap2-bin libcurl4t64
  libgssapi-krb5-2 libk5crypto3 libkeyutils1 libkrb5-3 libkrb5support0
  libldap-common libldap2 libnghttp2-14 libpam-cap libpsl5t64 librtmp1
  libsasl2-2 libsasl2-modules libsasl2-modules-db libssh-4 openssl
  publicsuffix
Suggested packages:
  krb5-doc krb5-user libsasl2-modules-gssapi-mit
  | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp
  libsasl2-modules-sql
The following NEW packages will be installed:
  ca-certificates curl iputils-ping krb5-locales libbrotli1 libcap2-bin
  libcurl4t64 libgssapi-krb5-2 libk5crypto3 libkeyutils1 libkrb5-3
  libkrb5support0 libldap-common libldap2 libnghttp2-14 libpam-cap libpsl5t64
  librtmp1 libsasl2-2 libsasl2-modules libsasl2-modules-db libssh-4 openssl
  publicsuffix
0 upgraded, 24 newly installed, 0 to remove and 6 not upgraded.
Need to get 3645 kB of archives.
After this operation, 9482 kB of additional disk space will be used.
Get:1 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 openssl amd64 3.0.13-0ubuntu3.18 [1002 kB]
Get:2 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 ca-certificates all 20261130ubuntu0.24.04.1 [131 kB]
Get:3 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libcap2-bin amd64 1:2.66-5ubuntu2.4 [34.1 kB]
Get:4 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 iputils-ping amd64 3:20240117-1ubuntu0.1 [44.6 kB]
Get:5 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 krb5-locales all 1.20.1-6ubuntu2.13 [16.8 kB]
Get:6 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libkrb5support0 amd64 1.20.1-6ubuntu2.13 [36.4 kB]
Get:7 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libk5crypto3 amd64 1.20.1-6ubuntu2.13 [82.0 kB]
Get:8 http://archive.ubuntu.com/ubuntu noble/main amd64 libkeyutils1 amd64 1.6.3-3build1 [9490 B]
Get:9 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libkrb5-3 amd64 1.20.1-6ubuntu2.13 [348 kB]
Get:10 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libgssapi-krb5-2 amd64 1.20.1-6ubuntu2.13 [143 kB]
Get:11 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libpam-cap amd64 1:2.66-5ubuntu2.4 [12.5 kB]
Get:12 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libnghttp2-14 amd64 1.59.0-1ubuntu0.5 [74.7 kB]
Get:13 http://archive.ubuntu.com/ubuntu noble/main amd64 libpsl5t64 amd64 0.21.2-1.1build1 [57.1 kB]
Get:14 http://archive.ubuntu.com/ubuntu noble/main amd64 publicsuffix all 20231001.0357-0.1 [129 kB]
Get:15 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libbrotli1 amd64 1.1.0-2ubuntu0.1 [331 kB]
Get:16 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libsasl2-modules-db amd64 2.1.28+dfsg1-5ubuntu3.2 [20.5 kB]
Get:17 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libsasl2-2 amd64 2.1.28+dfsg1-5ubuntu3.2 [53.2 kB]
Get:18 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libldap2 amd64 2.6.10+dfsg-0ubuntu0.24.04.1 [198 kB]
Get:19 http://archive.ubuntu.com/ubuntu noble/main amd64 librtmp1 amd64 2.4+20151223.gitfa8646d.1-2build7 [56.3 kB]
Get:20 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libssh-4 amd64 0.10.6-2ubuntu0.6 [191 kB]
Get:21 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libcurl4t64 amd64 8.5.0-2ubuntu10.18 [345 kB]
Get:22 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 curl amd64 8.5.0-2ubuntu10.18 [226 kB]
Get:23 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libldap-common all 2.6.10+dfsg-0ubuntu0.24.04.1 [32.9 kB]
Get:24 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libsasl2-modules amd64 2.1.28+dfsg1-5ubuntu3.2 [70.1 kB]
debconf: delaying package configuration, since apt-utils is not installed
Fetched 3645 kB in 8s (466 kB/s)
Selecting previously unselected package openssl.
(Reading database ... 4381 files and directories currently installed.)
Preparing to unpack .../00-openssl_3.0.13-0ubuntu3.18_amd64.deb ...
Unpacking openssl (3.0.13-0ubuntu3.18) ...
Selecting previously unselected package ca-certificates.
Preparing to unpack .../01-ca-certificates_20261130ubuntu0.24.04.1_all.deb ...
Unpacking ca-certificates (20261130ubuntu0.24.04.1) ...
Selecting previously unselected package libcap2-bin.
Preparing to unpack .../02-libcap2-bin_1%3a2.66-5ubuntu2.4_amd64.deb ...
Unpacking libcap2-bin (1:2.66-5ubuntu2.4) ...
Selecting previously unselected package iputils-ping.
Preparing to unpack .../03-iputils-ping_3%3a20240117-1ubuntu0.1_amd64.deb ...
Unpacking iputils-ping (3:20240117-1ubuntu0.1) ...
Selecting previously unselected package krb5-locales.
Preparing to unpack .../04-krb5-locales_1.20.1-6ubuntu2.13_all.deb ...
Unpacking krb5-locales (1.20.1-6ubuntu2.13) ...
Selecting previously unselected package libkrb5support0:amd64.
Preparing to unpack .../05-libkrb5support0_1.20.1-6ubuntu2.13_amd64.deb ...
Unpacking libkrb5support0:amd64 (1.20.1-6ubuntu2.13) ...
Selecting previously unselected package libk5crypto3:amd64.
Preparing to unpack .../06-libk5crypto3_1.20.1-6ubuntu2.13_amd64.deb ...
Unpacking libk5crypto3:amd64 (1.20.1-6ubuntu2.13) ...
Selecting previously unselected package libkeyutils1:amd64.
Preparing to unpack .../07-libkeyutils1_1.6.3-3build1_amd64.deb ...
Unpacking libkeyutils1:amd64 (1.6.3-3build1) ...
Selecting previously unselected package libkrb5-3:amd64.
Preparing to unpack .../08-libkrb5-3_1.20.1-6ubuntu2.13_amd64.deb ...
Unpacking libkrb5-3:amd64 (1.20.1-6ubuntu2.13) ...
Selecting previously unselected package libgssapi-krb5-2:amd64.
Preparing to unpack .../09-libgssapi-krb5-2_1.20.1-6ubuntu2.13_amd64.deb ...
Unpacking libgssapi-krb5-2:amd64 (1.20.1-6ubuntu2.13) ...
Selecting previously unselected package libpam-cap:amd64.
Preparing to unpack .../10-libpam-cap_1%3a2.66-5ubuntu2.4_amd64.deb ...
Unpacking libpam-cap:amd64 (1:2.66-5ubuntu2.4) ...
Selecting previously unselected package libnghttp2-14:amd64.
Preparing to unpack .../11-libnghttp2-14_1.59.0-1ubuntu0.5_amd64.deb ...
Unpacking libnghttp2-14:amd64 (1.59.0-1ubuntu0.5) ...
Selecting previously unselected package libpsl5t64:amd64.
Preparing to unpack .../12-libpsl5t64_0.21.2-1.1build1_amd64.deb ...
Unpacking libpsl5t64:amd64 (0.21.2-1.1build1) ...
Selecting previously unselected package publicsuffix.
Preparing to unpack .../13-publicsuffix_20231001.0357-0.1_all.deb ...
Unpacking publicsuffix (20231001.0357-0.1) ...
Selecting previously unselected package libbrotli1:amd64.
Preparing to unpack .../14-libbrotli1_1.1.0-2ubuntu0.1_amd64.deb ...
Unpacking libbrotli1:amd64 (1.1.0-2ubuntu0.1) ...
Selecting previously unselected package libsasl2-modules-db:amd64.
Preparing to unpack .../15-libsasl2-modules-db_2.1.28+dfsg1-5ubuntu3.2_amd64.deb ...
Unpacking libsasl2-modules-db:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Selecting previously unselected package libsasl2-2:amd64.
Preparing to unpack .../16-libsasl2-2_2.1.28+dfsg1-5ubuntu3.2_amd64.deb ...
Unpacking libsasl2-2:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Selecting previously unselected package libldap2:amd64.
Preparing to unpack .../17-libldap2_2.6.10+dfsg-0ubuntu0.24.04.1_amd64.deb ...
Unpacking libldap2:amd64 (2.6.10+dfsg-0ubuntu0.24.04.1) ...
Selecting previously unselected package librtmp1:amd64.
Preparing to unpack .../18-librtmp1_2.4+20151223.gitfa8646d.1-2build7_amd64.deb ...
Unpacking librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2build7) ...
Selecting previously unselected package libssh-4:amd64.
Preparing to unpack .../19-libssh-4_0.10.6-2ubuntu0.6_amd64.deb ...
Unpacking libssh-4:amd64 (0.10.6-2ubuntu0.6) ...
Selecting previously unselected package libcurl4t64:amd64.
Preparing to unpack .../20-libcurl4t64_8.5.0-2ubuntu10.18_amd64.deb ...
Unpacking libcurl4t64:amd64 (8.5.0-2ubuntu10.18) ...
Selecting previously unselected package curl.
Preparing to unpack .../21-curl_8.5.0-2ubuntu10.18_amd64.deb ...
Unpacking curl (8.5.0-2ubuntu10.18) ...
Selecting previously unselected package libldap-common.
Preparing to unpack .../22-libldap-common_2.6.10+dfsg-0ubuntu0.24.04.1_all.deb ...
Unpacking libldap-common (2.6.10+dfsg-0ubuntu0.24.04.1) ...
Selecting previously unselected package libsasl2-modules:amd64.
Preparing to unpack .../23-libsasl2-modules_2.1.28+dfsg1-5ubuntu3.2_amd64.deb ...
Unpacking libsasl2-modules:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Setting up libkeyutils1:amd64 (1.6.3-3build1) ...
Setting up libbrotli1:amd64 (1.1.0-2ubuntu0.1) ...
Setting up libsasl2-modules:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Setting up libpsl5t64:amd64 (0.21.2-1.1build1) ...
Setting up libnghttp2-14:amd64 (1.59.0-1ubuntu0.5) ...
Setting up krb5-locales (1.20.1-6ubuntu2.13) ...
Setting up libldap-common (2.6.10+dfsg-0ubuntu0.24.04.1) ...
Setting up libkrb5support0:amd64 (1.20.1-6ubuntu2.13) ...
Setting up libsasl2-modules-db:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Setting up libcap2-bin (1:2.66-5ubuntu2.4) ...
Setting up librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2build7) ...
Setting up libk5crypto3:amd64 (1.20.1-6ubuntu2.13) ...
Setting up libsasl2-2:amd64 (2.1.28+dfsg1-5ubuntu3.2) ...
Setting up libkrb5-3:amd64 (1.20.1-6ubuntu2.13) ...
Setting up openssl (3.0.13-0ubuntu3.18) ...
Setting up libpam-cap:amd64 (1:2.66-5ubuntu2.4) ...
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.38.2 /usr/local/share/perl/5.38.2 /usr/lib/x86_64-linux-gnu/perl5/5.38 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.38 /usr/share/perl/5.38 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)
debconf: falling back to frontend: Teletype
Setting up iputils-ping (3:20240117-1ubuntu0.1) ...
Setting up publicsuffix (20231001.0357-0.1) ...
Setting up libldap2:amd64 (2.6.10+dfsg-0ubuntu0.24.04.1) ...
Setting up ca-certificates (20261130ubuntu0.24.04.1) ...
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.38.2 /usr/local/share/perl/5.38.2 /usr/lib/x86_64-linux-gnu/perl5/5.38 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.38 /usr/share/perl/5.38 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)
debconf: falling back to frontend: Teletype
Updating certificates in /etc/ssl/certs...
112 added, 0 removed; done.
Running hooks in /etc/ca-certificates/update.d...
done.
Setting up libgssapi-krb5-2:amd64 (1.20.1-6ubuntu2.13) ...
Setting up libssh-4:amd64 (0.10.6-2ubuntu0.6) ...
Setting up libcurl4t64:amd64 (8.5.0-2ubuntu10.18) ...
Setting up curl (8.5.0-2ubuntu10.18) ...
Processing triggers for libc-bin (2.39-0ubuntu8.13) ...
[exit 0]
```

## `docker exec tuod apt-get install -y curl iputils-ping`

```text
Reading package lists...
Building dependency tree...
Reading state information...
curl is already the newest version (8.5.0-2ubuntu10.18).
iputils-ping is already the newest version (3:20240117-1ubuntu0.1).
0 upgraded, 0 newly installed, 0 to remove and 6 not upgraded.
[exit 0]
```

## `docker exec angd apt-get install -y curl`

```text
Reading package lists...
Building dependency tree...
Reading state information...
curl is already the newest version (8.14.1-2+deb13u7).
0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.
[exit 0]
```

## `docker exec angd apt-get install -y iputils-ping`

```text
Reading package lists...
Building dependency tree...
Reading state information...
E: Unable to locate package iputils-ping
[exit 100]
```

## `docker exec angd apt-get update`

```text
Get:1 http://deb.debian.org/debian trixie InRelease [140 kB]
Get:2 http://deb.debian.org/debian trixie-updates InRelease [47.3 kB]
Get:3 http://deb.debian.org/debian-security trixie-security InRelease [43.4 kB]
Get:4 http://deb.debian.org/debian trixie/main amd64 Packages [9679 kB]
Get:5 http://deb.debian.org/debian trixie-updates/main amd64 Packages [1108 B]
Get:6 http://deb.debian.org/debian-security trixie-security/main amd64 Packages [328 kB]
Fetched 10.2 MB in 40s (259 kB/s)
Reading package lists...
[exit 0]
```

## `docker diff angd`

```text
C /var
C /var/lib
C /var/lib/apt
C /var/lib/apt/lists
A /var/lib/apt/lists/deb.debian.org_debian_dists_trixie-updates_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/auxfiles
A /var/lib/apt/lists/deb.debian.org_debian-security_dists_trixie-security_InRelease
A /var/lib/apt/lists/deb.debian.org_debian_dists_trixie-updates_InRelease
A /var/lib/apt/lists/deb.debian.org_debian_dists_trixie_InRelease
A /var/lib/apt/lists/deb.debian.org_debian_dists_trixie_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/lock
A /var/lib/apt/lists/partial
A /var/lib/apt/lists/deb.debian.org_debian-security_dists_trixie-security_main_binary-amd64_Packages.lz4
[exit 0]
```

## `docker exec angd apt-get update`

```text
Hit:1 http://deb.debian.org/debian trixie InRelease
Hit:2 http://deb.debian.org/debian trixie-updates InRelease
Hit:3 http://deb.debian.org/debian-security trixie-security InRelease
Reading package lists...
[exit 0]
```

## `docker exec angd apt-get install -y curl`

```text
Reading package lists...
Building dependency tree...
Reading state information...
curl is already the newest version (8.14.1-2+deb13u7).
0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.
[exit 0]
```

## `docker diff angd`

```text
C /var
C /var/lib
C /var/lib/apt
C /var/lib/apt/lists
A /var/lib/apt/lists/auxfiles
A /var/lib/apt/lists/deb.debian.org_debian-security_dists_trixie-security_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/deb.debian.org_debian_dists_trixie-updates_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/deb.debian.org_debian_dists_trixie_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/lock
A /var/lib/apt/lists/partial
A /var/lib/apt/lists/deb.debian.org_debian-security_dists_trixie-security_InRelease
A /var/lib/apt/lists/deb.debian.org_debian_dists_trixie-updates_InRelease
A /var/lib/apt/lists/deb.debian.org_debian_dists_trixie_InRelease
[exit 0]
```

## `docker exec angd curl --version`

```text
curl 8.14.1 (x86_64-pc-linux-gnu) libcurl/8.14.1 OpenSSL/3.5.10 zlib/1.3.1 brotli/1.1.0 zstd/1.5.7 libidn2/2.3.8 libpsl/0.21.2 libssh2/1.11.1 nghttp2/1.64.0 nghttp3/1.8.0 librtmp/2.3 OpenLDAP/2.6.10
Release-Date: 2025-06-04, security patched: 8.14.1-2+deb13u7
Protocols: dict file ftp ftps gopher gophers http https imap imaps ipfs ipns ldap ldaps mqtt pop3 pop3s rtmp rtsp scp sftp smb smbs smtp smtps telnet tftp ws wss
Features: alt-svc AsynchDNS brotli GSS-API HSTS HTTP2 HTTP3 HTTPS-proxy IDN IPv6 Kerberos Largefile libz NTLM PSL SPNEGO SSL threadsafe TLS-SRP UnixSockets zstd
[exit 0]
```

## `docker exec angd apt-get install -y curl`

```text
Reading package lists...
Building dependency tree...
Reading state information...
curl is already the newest version (8.14.1-2+deb13u7).
0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.
[exit 0]
```

## `docker exec angd apt-get install -y iputils-ping`

```text
Reading package lists...
Building dependency tree...
Reading state information...
The following additional packages will be installed:
  linux-sysctl-defaults
The following NEW packages will be installed:
  iputils-ping linux-sysctl-defaults
0 upgraded, 2 newly installed, 0 to remove and 0 not upgraded.
Need to get 57.0 kB of archives.
After this operation, 211 kB of additional disk space will be used.
Get:1 http://deb.debian.org/debian trixie/main amd64 iputils-ping amd64 3:20240905-3 [51.2 kB]
Get:2 http://deb.debian.org/debian trixie/main amd64 linux-sysctl-defaults all 4.12.1 [5724 B]
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8, <STDIN> line 2.)
debconf: falling back to frontend: Teletype
debconf: unable to initialize frontend: Teletype
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Noninteractive
Fetched 57.0 kB in 1s (60.0 kB/s)
Selecting previously unselected package iputils-ping.
(Reading database ... 6722 files and directories currently installed.)
Preparing to unpack .../iputils-ping_3%3a20240905-3_amd64.deb ...
Unpacking iputils-ping (3:20240905-3) ...
Selecting previously unselected package linux-sysctl-defaults.
Preparing to unpack .../linux-sysctl-defaults_4.12.1_all.deb ...
Unpacking linux-sysctl-defaults (4.12.1) ...
Setting up linux-sysctl-defaults (4.12.1) ...
Setting up iputils-ping (3:20240905-3) ...
[exit 0]
```

## `docker exec angd ping -c 2 localhost`

```text
PING localhost (::1) 56 data bytes
64 bytes from localhost (::1): icmp_seq=1 ttl=64 time=0.313 ms
64 bytes from localhost (::1): icmp_seq=2 ttl=64 time=0.078 ms

--- localhost ping statistics ---
2 packets transmitted, 2 received, 0% packet loss, time 1054ms
rtt min/avg/max/mdev = 0.078/0.195/0.313/0.117 ms
[exit 0]
```

## `docker exec angd ping -c 1 nosuchhost`

```text
ping: nosuchhost: Name or service not known
[exit 2]
```

## `docker exec angd ping -V`

```text
ping from iputils 20240905
libcap: yes, IDN: yes, NLS: no, error.h: yes, getrandom(): yes, __fpending(): yes
[exit 0]
```

## `docker exec angd which ping curl`

```text
/usr/bin/ping
/usr/bin/curl
[exit 0]
```

## `docker exec angdb apt-get install -y iputils-ping`

```text
Reading package lists...
Building dependency tree...
Reading state information...
The following additional packages will be installed:
  linux-sysctl-defaults
The following NEW packages will be installed:
  iputils-ping linux-sysctl-defaults
0 upgraded, 2 newly installed, 0 to remove and 0 not upgraded.
Need to get 57.0 kB of archives.
After this operation, 211 kB of additional disk space will be used.
Get:1 http://deb.debian.org/debian trixie/main amd64 iputils-ping amd64 3:20240905-3 [51.2 kB]
Get:2 http://deb.debian.org/debian trixie/main amd64 linux-sysctl-defaults all 4.12.1 [5724 B]
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8, <STDIN> line 2.)
debconf: falling back to frontend: Teletype
debconf: unable to initialize frontend: Teletype
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Noninteractive
Fetched 57.0 kB in 2s (23.3 kB/s)
Selecting previously unselected package iputils-ping.
(Reading database ... 6722 files and directories currently installed.)
Preparing to unpack .../iputils-ping_3%3a20240905-3_amd64.deb ...
Unpacking iputils-ping (3:20240905-3) ...
Selecting previously unselected package linux-sysctl-defaults.
Preparing to unpack .../linux-sysctl-defaults_4.12.1_all.deb ...
Unpacking linux-sysctl-defaults (4.12.1) ...
Setting up linux-sysctl-defaults (4.12.1) ...
Setting up iputils-ping (3:20240905-3) ...
[exit 0]
```

## `docker diff angdb`

```text
C /var
C /var/lib
C /var/lib/dpkg
C /var/lib/dpkg/status
C /var/lib/dpkg/status-old
C /var/lib/dpkg/triggers
C /var/lib/dpkg/triggers/Lock
C /var/lib/dpkg/info
A /var/lib/dpkg/info/iputils-ping.list
A /var/lib/dpkg/info/iputils-ping.md5sums
A /var/lib/dpkg/info/linux-sysctl-defaults.md5sums
A /var/lib/dpkg/info/linux-sysctl-defaults.list
C /var/lib/dpkg/lock
C /var/lib/apt
C /var/lib/apt/extended_states
C /var/log
C /var/log/apt
C /var/log/apt/eipp.log.xz
C /var/log/apt/history.log
C /var/log/apt/term.log
C /var/log/dpkg.log
C /usr
C /usr/lib
A /usr/lib/sysctl.d
A /usr/lib/sysctl.d/50-default.conf
C /usr/share
C /usr/share/doc
A /usr/share/doc/iputils-ping
A /usr/share/doc/iputils-ping/copyright
A /usr/share/doc/linux-sysctl-defaults
A /usr/share/doc/linux-sysctl-defaults/copyright
C /usr/bin
A /usr/bin/ping6
A /usr/bin/ping4
A /usr/bin/ping
[exit 0]
```

## `docker exec angdb apt-get install -y curl`

```text
Reading package lists...
Building dependency tree...
Reading state information...
curl is already the newest version (8.14.1-2+deb13u7).
0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.
[exit 0]
```

## `docker exec tngu apt-get install -y curl`

```text
Reading package lists...
Building dependency tree...
Reading state information...
curl is already the newest version (8.14.1-2+deb13u7).
0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.
[exit 0]
```

## `docker diff tngu`

```text
C /var
C /var/lib
C /var/lib/apt
C /var/lib/apt/lists
A /var/lib/apt/lists/auxfiles
[exit 0]
```

## `docker exec -it tngu apt-get install -y iputils-ping`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
E: Unable to locate package iputils-ping
[exit 100]
```

## `docker exec -it tngu apt-get update`

```text
Get:1 http://deb.debian.org/debian trixie InRelease [140 kB]
Get:2 http://deb.debian.org/debian trixie-updates InRelease [47.3 kB]
Get:3 http://deb.debian.org/debian-security trixie-security InRelease [43.4 kB]
Get:4 http://deb.debian.org/debian trixie/main amd64 Packages [9679 kB]
Get:5 http://deb.debian.org/debian trixie-updates/main amd64 Packages [1108 B]
Get:6 http://deb.debian.org/debian-security trixie-security/main amd64 Packages [328 kB]
Fetched 10.2 MB in 49s (208 kB/s)
Reading package lists... Done
[exit 0]
```

## `docker diff tngu`

```text
C /var
C /var/lib
C /var/lib/apt
C /var/lib/apt/lists
A /var/lib/apt/lists/auxfiles
A /var/lib/apt/lists/deb.debian.org_debian-security_dists_trixie-security_InRelease
A /var/lib/apt/lists/deb.debian.org_debian_dists_trixie-updates_InRelease
A /var/lib/apt/lists/deb.debian.org_debian_dists_trixie_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/lock
A /var/lib/apt/lists/partial
A /var/lib/apt/lists/deb.debian.org_debian-security_dists_trixie-security_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/deb.debian.org_debian_dists_trixie-updates_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/deb.debian.org_debian_dists_trixie_InRelease
[exit 0]
```

## `docker exec -it tngu apt-get update`

```text
Hit:1 http://deb.debian.org/debian trixie InRelease
Hit:2 http://deb.debian.org/debian trixie-updates InRelease
Hit:3 http://deb.debian.org/debian-security trixie-security InRelease
Reading package lists... Done
[exit 0]
```

## `docker exec -it tnga apt-get install -y curl`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
curl is already the newest version (8.14.1-2+deb13u7).
0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.
[exit 0]
```

## `docker exec -it tnga apt-get install -y curl`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
curl is already the newest version (8.14.1-2+deb13u7).
0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.
[exit 0]
```

## `docker exec -it tnga apt-get install -y iputils-ping`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
The following additional packages will be installed:
  linux-sysctl-defaults
The following NEW packages will be installed:
  iputils-ping linux-sysctl-defaults
0 upgraded, 2 newly installed, 0 to remove and 0 not upgraded.
Need to get 57.0 kB of archives.
After this operation, 211 kB of additional disk space will be used.
Get:1 http://deb.debian.org/debian trixie/main amd64 iputils-ping amd64 3:20240905-3 [51.2 kB]
Get:2 http://deb.debian.org/debian trixie/main amd64 linux-sysctl-defaults all 4.12.1 [5724 B]
Fetched 57.0 kB in 1s (43.7 kB/s)
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79, <STDIN> line 2.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8, <STDIN> line 2.)
debconf: falling back to frontend: Teletype
Selecting previously unselected package iputils-ping.
(Reading database ... 6722 files and directories currently installed.)
Preparing to unpack .../iputils-ping_3%3a20240905-3_amd64.deb ...
Unpacking iputils-ping (3:20240905-3) ...
Selecting previously unselected package linux-sysctl-defaults.
Preparing to unpack .../linux-sysctl-defaults_4.12.1_all.deb ...
Unpacking linux-sysctl-defaults (4.12.1) ...
Setting up linux-sysctl-defaults (4.12.1) ...
Setting up iputils-ping (3:20240905-3) ...
[exit 0]
```

## `docker exec tnga curl http://localhost`

```text
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed
  0     0    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0
curl: (7) Failed to connect to localhost port 80 after 3 ms: Could not connect to server
[exit 7]
```

## `docker exec tnga curl -s http://localhost`

```text
(no output)
[exit 7]
```

## `docker exec -it tnga curl http://localhost`

```text
curl: (7) Failed to connect to localhost port 80 after 1 ms: Could not connect to server
[exit 7]
```

## `docker exec -it tnga curl http://nosuch`

```text
curl: (6) Could not resolve host: nosuch
[exit 6]
```

## `docker exec tnga curl`

```text
curl: try 'curl --help' or 'curl --manual' for more information
[exit 2]
```

## `docker exec -it tngb apt-get install -y iputils-ping`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
The following additional packages will be installed:
  linux-sysctl-defaults
The following NEW packages will be installed:
  iputils-ping linux-sysctl-defaults
0 upgraded, 2 newly installed, 0 to remove and 0 not upgraded.
Need to get 57.0 kB of archives.
After this operation, 211 kB of additional disk space will be used.
Get:1 http://deb.debian.org/debian trixie/main amd64 iputils-ping amd64 3:20240905-3 [51.2 kB]
Get:2 http://deb.debian.org/debian trixie/main amd64 linux-sysctl-defaults all 4.12.1 [5724 B]
Fetched 57.0 kB in 1s (72.9 kB/s)
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79, <STDIN> line 2.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8, <STDIN> line 2.)
debconf: falling back to frontend: Teletype
Selecting previously unselected package iputils-ping.
(Reading database ... 6722 files and directories currently installed.)
Preparing to unpack .../iputils-ping_3%3a20240905-3_amd64.deb ...
Unpacking iputils-ping (3:20240905-3) ...
Selecting previously unselected package linux-sysctl-defaults.
Preparing to unpack .../linux-sysctl-defaults_4.12.1_all.deb ...
Unpacking linux-sysctl-defaults (4.12.1) ...
Setting up linux-sysctl-defaults (4.12.1) ...
Setting up iputils-ping (3:20240905-3) ...
[exit 0]
```

## `docker exec -it tngb apt-get install -y curl`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
curl is already the newest version (8.14.1-2+deb13u7).
0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.
[exit 0]
```

## `docker exec -it tngc apt-get install -y curl iputils-ping`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
curl is already the newest version (8.14.1-2+deb13u7).
The following NEW packages will be installed:
  iputils-ping linux-sysctl-defaults
0 upgraded, 2 newly installed, 0 to remove and 0 not upgraded.
Need to get 57.0 kB of archives.
After this operation, 211 kB of additional disk space will be used.
Get:1 http://deb.debian.org/debian trixie/main amd64 iputils-ping amd64 3:20240905-3 [51.2 kB]
Get:2 http://deb.debian.org/debian trixie/main amd64 linux-sysctl-defaults all 4.12.1 [5724 B]
Fetched 57.0 kB in 2s (33.3 kB/s)
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79, <STDIN> line 2.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8, <STDIN> line 2.)
debconf: falling back to frontend: Teletype
Selecting previously unselected package iputils-ping.
(Reading database ... 6722 files and directories currently installed.)
Preparing to unpack .../iputils-ping_3%3a20240905-3_amd64.deb ...
Unpacking iputils-ping (3:20240905-3) ...
Selecting previously unselected package linux-sysctl-defaults.
Preparing to unpack .../linux-sysctl-defaults_4.12.1_all.deb ...
Unpacking linux-sysctl-defaults (4.12.1) ...
Setting up linux-sysctl-defaults (4.12.1) ...
Setting up iputils-ping (3:20240905-3) ...
[exit 0]
```

## `docker diff tngc`

```text
C /usr
C /usr/share
C /usr/share/doc
A /usr/share/doc/iputils-ping
A /usr/share/doc/iputils-ping/copyright
A /usr/share/doc/linux-sysctl-defaults
A /usr/share/doc/linux-sysctl-defaults/copyright
C /usr/lib
A /usr/lib/sysctl.d
A /usr/lib/sysctl.d/50-default.conf
C /usr/bin
A /usr/bin/ping
A /usr/bin/ping6
A /usr/bin/ping4
C /var
C /var/lib
C /var/lib/apt
C /var/lib/apt/extended_states
C /var/lib/dpkg
C /var/lib/dpkg/lock
C /var/lib/dpkg/status
C /var/lib/dpkg/triggers
C /var/lib/dpkg/triggers/Lock
C /var/lib/dpkg/info
A /var/lib/dpkg/info/iputils-ping.list
A /var/lib/dpkg/info/linux-sysctl-defaults.md5sums
A /var/lib/dpkg/info/iputils-ping.md5sums
A /var/lib/dpkg/info/linux-sysctl-defaults.list
C /var/lib/dpkg/status-old
C /var/log
C /var/log/apt
C /var/log/apt/eipp.log.xz
C /var/log/apt/history.log
C /var/log/apt/term.log
C /var/log/dpkg.log
[exit 0]
```

## `docker exec tngd apt-get install -y curl iputils-ping`

```text
Reading package lists...
Building dependency tree...
Reading state information...
curl is already the newest version (8.14.1-2+deb13u7).
The following NEW packages will be installed:
  iputils-ping linux-sysctl-defaults
0 upgraded, 2 newly installed, 0 to remove and 0 not upgraded.
Need to get 57.0 kB of archives.
After this operation, 211 kB of additional disk space will be used.
Get:1 http://deb.debian.org/debian trixie/main amd64 iputils-ping amd64 3:20240905-3 [51.2 kB]
Get:2 http://deb.debian.org/debian trixie/main amd64 linux-sysctl-defaults all 4.12.1 [5724 B]
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8, <STDIN> line 2.)
debconf: falling back to frontend: Teletype
debconf: unable to initialize frontend: Teletype
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Noninteractive
Fetched 57.0 kB in 1s (53.6 kB/s)
Selecting previously unselected package iputils-ping.
(Reading database ... 6722 files and directories currently installed.)
Preparing to unpack .../iputils-ping_3%3a20240905-3_amd64.deb ...
Unpacking iputils-ping (3:20240905-3) ...
Selecting previously unselected package linux-sysctl-defaults.
Preparing to unpack .../linux-sysctl-defaults_4.12.1_all.deb ...
Unpacking linux-sysctl-defaults (4.12.1) ...
Setting up linux-sysctl-defaults (4.12.1) ...
Setting up iputils-ping (3:20240905-3) ...
[exit 0]
```

## `docker exec tngd apt-get install -y curl iputils-ping`

```text
Reading package lists...
Building dependency tree...
Reading state information...
curl is already the newest version (8.14.1-2+deb13u7).
iputils-ping is already the newest version (3:20240905-3).
0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.
[exit 0]
```

## `docker exec ared apt-get install -y curl`

```text
Reading package lists...
Building dependency tree...
Reading state information...
E: Unable to locate package curl
[exit 100]
```

## `docker exec ared apt-get install -y iputils-ping`

```text
Reading package lists...
Building dependency tree...
Reading state information...
E: Unable to locate package iputils-ping
[exit 100]
```

## `docker exec ared apt-get update`

```text
Get:1 http://deb.debian.org/debian trixie InRelease [140 kB]
Get:2 http://deb.debian.org/debian trixie-updates InRelease [47.3 kB]
Get:3 http://deb.debian.org/debian-security trixie-security InRelease [43.4 kB]
Get:4 http://deb.debian.org/debian trixie/main amd64 Packages [9679 kB]
Get:5 http://deb.debian.org/debian trixie-updates/main amd64 Packages [1108 B]
Get:6 http://deb.debian.org/debian-security trixie-security/main amd64 Packages [328 kB]
Fetched 10.2 MB in 13s (816 kB/s)
Reading package lists...
[exit 0]
```

## `docker diff ared`

```text
C /var
C /var/lib
C /var/lib/apt
C /var/lib/apt/lists
A /var/lib/apt/lists/deb.debian.org_debian-security_dists_trixie-security_InRelease
A /var/lib/apt/lists/deb.debian.org_debian_dists_trixie-updates_InRelease
A /var/lib/apt/lists/deb.debian.org_debian_dists_trixie_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/lock
A /var/lib/apt/lists/partial
A /var/lib/apt/lists/deb.debian.org_debian-security_dists_trixie-security_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/deb.debian.org_debian_dists_trixie-updates_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/deb.debian.org_debian_dists_trixie_InRelease
[exit 0]
```

## `docker exec ared apt-get update`

```text
Hit:1 http://deb.debian.org/debian trixie InRelease
Hit:2 http://deb.debian.org/debian trixie-updates InRelease
Hit:3 http://deb.debian.org/debian-security trixie-security InRelease
Reading package lists...
[exit 0]
```

## `docker exec ared apt-get install -y curl`

```text
Reading package lists...
Building dependency tree...
Reading state information...
The following additional packages will be installed:
  bash-completion ca-certificates krb5-locales libbrotli1 libcom-err2
  libcurl4t64 libffi8 libgnutls30t64 libgssapi-krb5-2 libidn2-0 libk5crypto3
  libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2 libnghttp2-14
  libnghttp3-9 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules
  libsasl2-modules-db libssh2-1t64 libtasn1-6 libunistring5 openssl
  publicsuffix
Suggested packages:
  gnutls-bin krb5-doc krb5-user libsasl2-modules-gssapi-mit
  | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp
  libsasl2-modules-sql
The following NEW packages will be installed:
  bash-completion ca-certificates curl krb5-locales libbrotli1 libcom-err2
  libcurl4t64 libffi8 libgnutls30t64 libgssapi-krb5-2 libidn2-0 libk5crypto3
  libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2 libnghttp2-14
  libnghttp3-9 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules
  libsasl2-modules-db libssh2-1t64 libtasn1-6 libunistring5 openssl
  publicsuffix
0 upgraded, 30 newly installed, 0 to remove and 0 not upgraded.
Need to get 7417 kB of archives.
After this operation, 21.3 MB of additional disk space will be used.
Get:1 http://deb.debian.org/debian trixie/main amd64 bash-completion all 1:2.16.0-7 [319 kB]
Get:2 http://deb.debian.org/debian-security trixie-security/main amd64 openssl amd64 3.5.10-1~deb13u1 [1524 kB]
Get:3 http://deb.debian.org/debian trixie/main amd64 ca-certificates all 20250419+deb13u1 [161 kB]
Get:4 http://deb.debian.org/debian-security trixie-security/main amd64 krb5-locales all 1.21.3-5+deb13u2 [102 kB]
Get:5 http://deb.debian.org/debian trixie/main amd64 libbrotli1 amd64 1.1.0-2+deb13u1 [304 kB]
Get:6 http://deb.debian.org/debian-security trixie-security/main amd64 libkrb5support0 amd64 1.21.3-5+deb13u2 [34.0 kB]
Get:7 http://deb.debian.org/debian trixie/main amd64 libcom-err2 amd64 1.47.2-3+b12 [25.0 kB]
Get:8 http://deb.debian.org/debian-security trixie-security/main amd64 libk5crypto3 amd64 1.21.3-5+deb13u2 [82.0 kB]
Get:9 http://deb.debian.org/debian trixie/main amd64 libkeyutils1 amd64 1.6.3-6 [9456 B]
Get:10 http://deb.debian.org/debian-security trixie-security/main amd64 libkrb5-3 amd64 1.21.3-5+deb13u2 [328 kB]
Get:11 http://deb.debian.org/debian-security trixie-security/main amd64 libgssapi-krb5-2 amd64 1.21.3-5+deb13u2 [139 kB]
Get:12 http://deb.debian.org/debian trixie/main amd64 libunistring5 amd64 1.3-2 [477 kB]
Get:13 http://deb.debian.org/debian trixie/main amd64 libidn2-0 amd64 2.3.8-2 [109 kB]
Get:14 http://deb.debian.org/debian trixie/main amd64 libsasl2-modules-db amd64 2.1.28+dfsg1-9 [19.8 kB]
Get:15 http://deb.debian.org/debian trixie/main amd64 libsasl2-2 amd64 2.1.28+dfsg1-9 [57.5 kB]
Get:16 http://deb.debian.org/debian trixie/main amd64 libldap2 amd64 2.6.10+dfsg-1 [194 kB]
Get:17 http://deb.debian.org/debian trixie/main amd64 libnghttp2-14 amd64 1.64.0-1.1+deb13u2 [75.4 kB]
Get:18 http://deb.debian.org/debian trixie/main amd64 libnghttp3-9 amd64 1.8.0-1 [67.7 kB]
Get:19 http://deb.debian.org/debian trixie/main amd64 libpsl5t64 amd64 0.21.2-1.1+b1 [57.2 kB]
Get:20 http://deb.debian.org/debian trixie/main amd64 libffi8 amd64 3.4.8-2 [24.1 kB]
Get:21 http://deb.debian.org/debian trixie/main amd64 libp11-kit0 amd64 0.25.5-3 [425 kB]
Get:22 http://deb.debian.org/debian trixie/main amd64 libtasn1-6 amd64 4.20.0-2+deb13u1 [50.1 kB]
Get:23 http://deb.debian.org/debian trixie/main amd64 libgnutls30t64 amd64 3.8.9-3+deb13u4 [1469 kB]
Get:24 http://deb.debian.org/debian trixie/main amd64 librtmp1 amd64 2.4+20151223.gitfa8646d.1-2+b5 [58.8 kB]
Get:25 http://deb.debian.org/debian trixie/main amd64 libssh2-1t64 amd64 1.11.1-1+deb13u2 [245 kB]
Get:26 http://deb.debian.org/debian trixie/main amd64 libcurl4t64 amd64 8.14.1-2+deb13u7 [392 kB]
Get:27 http://deb.debian.org/debian trixie/main amd64 curl amd64 8.14.1-2+deb13u7 [270 kB]
Get:28 http://deb.debian.org/debian trixie/main amd64 libldap-common all 2.6.10+dfsg-1 [35.1 kB]
Get:29 http://deb.debian.org/debian trixie/main amd64 libsasl2-modules amd64 2.1.28+dfsg1-9 [66.7 kB]
Get:30 http://deb.debian.org/debian trixie/main amd64 publicsuffix all 20250328.1952-0.1 [296 kB]
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8, <STDIN> line 30.)
debconf: falling back to frontend: Teletype
debconf: unable to initialize frontend: Teletype
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Noninteractive
Preconfiguring packages ...
Fetched 7417 kB in 15s (501 kB/s)
Selecting previously unselected package bash-completion.
(Reading database ... 4949 files and directories currently installed.)
Preparing to unpack .../00-bash-completion_1%3a2.16.0-7_all.deb ...
Unpacking bash-completion (1:2.16.0-7) ...
Selecting previously unselected package openssl.
Preparing to unpack .../01-openssl_3.5.10-1~deb13u1_amd64.deb ...
Unpacking openssl (3.5.10-1~deb13u1) ...
Selecting previously unselected package ca-certificates.
Preparing to unpack .../02-ca-certificates_20250419+deb13u1_all.deb ...
Unpacking ca-certificates (20250419+deb13u1) ...
Selecting previously unselected package krb5-locales.
Preparing to unpack .../03-krb5-locales_1.21.3-5+deb13u2_all.deb ...
Unpacking krb5-locales (1.21.3-5+deb13u2) ...
Selecting previously unselected package libbrotli1:amd64.
Preparing to unpack .../04-libbrotli1_1.1.0-2+deb13u1_amd64.deb ...
Unpacking libbrotli1:amd64 (1.1.0-2+deb13u1) ...
Selecting previously unselected package libkrb5support0:amd64.
Preparing to unpack .../05-libkrb5support0_1.21.3-5+deb13u2_amd64.deb ...
Unpacking libkrb5support0:amd64 (1.21.3-5+deb13u2) ...
Selecting previously unselected package libcom-err2:amd64.
Preparing to unpack .../06-libcom-err2_1.47.2-3+b12_amd64.deb ...
Unpacking libcom-err2:amd64 (1.47.2-3+b12) ...
Selecting previously unselected package libk5crypto3:amd64.
Preparing to unpack .../07-libk5crypto3_1.21.3-5+deb13u2_amd64.deb ...
Unpacking libk5crypto3:amd64 (1.21.3-5+deb13u2) ...
Selecting previously unselected package libkeyutils1:amd64.
Preparing to unpack .../08-libkeyutils1_1.6.3-6_amd64.deb ...
Unpacking libkeyutils1:amd64 (1.6.3-6) ...
Selecting previously unselected package libkrb5-3:amd64.
Preparing to unpack .../09-libkrb5-3_1.21.3-5+deb13u2_amd64.deb ...
Unpacking libkrb5-3:amd64 (1.21.3-5+deb13u2) ...
Selecting previously unselected package libgssapi-krb5-2:amd64.
Preparing to unpack .../10-libgssapi-krb5-2_1.21.3-5+deb13u2_amd64.deb ...
Unpacking libgssapi-krb5-2:amd64 (1.21.3-5+deb13u2) ...
Selecting previously unselected package libunistring5:amd64.
Preparing to unpack .../11-libunistring5_1.3-2_amd64.deb ...
Unpacking libunistring5:amd64 (1.3-2) ...
Selecting previously unselected package libidn2-0:amd64.
Preparing to unpack .../12-libidn2-0_2.3.8-2_amd64.deb ...
Unpacking libidn2-0:amd64 (2.3.8-2) ...
Selecting previously unselected package libsasl2-modules-db:amd64.
Preparing to unpack .../13-libsasl2-modules-db_2.1.28+dfsg1-9_amd64.deb ...
Unpacking libsasl2-modules-db:amd64 (2.1.28+dfsg1-9) ...
Selecting previously unselected package libsasl2-2:amd64.
Preparing to unpack .../14-libsasl2-2_2.1.28+dfsg1-9_amd64.deb ...
Unpacking libsasl2-2:amd64 (2.1.28+dfsg1-9) ...
Selecting previously unselected package libldap2:amd64.
Preparing to unpack .../15-libldap2_2.6.10+dfsg-1_amd64.deb ...
Unpacking libldap2:amd64 (2.6.10+dfsg-1) ...
Selecting previously unselected package libnghttp2-14:amd64.
Preparing to unpack .../16-libnghttp2-14_1.64.0-1.1+deb13u2_amd64.deb ...
Unpacking libnghttp2-14:amd64 (1.64.0-1.1+deb13u2) ...
Selecting previously unselected package libnghttp3-9:amd64.
Preparing to unpack .../17-libnghttp3-9_1.8.0-1_amd64.deb ...
Unpacking libnghttp3-9:amd64 (1.8.0-1) ...
Selecting previously unselected package libpsl5t64:amd64.
Preparing to unpack .../18-libpsl5t64_0.21.2-1.1+b1_amd64.deb ...
Unpacking libpsl5t64:amd64 (0.21.2-1.1+b1) ...
Selecting previously unselected package libffi8:amd64.
Preparing to unpack .../19-libffi8_3.4.8-2_amd64.deb ...
Unpacking libffi8:amd64 (3.4.8-2) ...
Selecting previously unselected package libp11-kit0:amd64.
Preparing to unpack .../20-libp11-kit0_0.25.5-3_amd64.deb ...
Unpacking libp11-kit0:amd64 (0.25.5-3) ...
Selecting previously unselected package libtasn1-6:amd64.
Preparing to unpack .../21-libtasn1-6_4.20.0-2+deb13u1_amd64.deb ...
Unpacking libtasn1-6:amd64 (4.20.0-2+deb13u1) ...
Selecting previously unselected package libgnutls30t64:amd64.
Preparing to unpack .../22-libgnutls30t64_3.8.9-3+deb13u4_amd64.deb ...
Unpacking libgnutls30t64:amd64 (3.8.9-3+deb13u4) ...
Selecting previously unselected package librtmp1:amd64.
Preparing to unpack .../23-librtmp1_2.4+20151223.gitfa8646d.1-2+b5_amd64.deb ...
Unpacking librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2+b5) ...
Selecting previously unselected package libssh2-1t64:amd64.
Preparing to unpack .../24-libssh2-1t64_1.11.1-1+deb13u2_amd64.deb ...
Unpacking libssh2-1t64:amd64 (1.11.1-1+deb13u2) ...
Selecting previously unselected package libcurl4t64:amd64.
Preparing to unpack .../25-libcurl4t64_8.14.1-2+deb13u7_amd64.deb ...
Unpacking libcurl4t64:amd64 (8.14.1-2+deb13u7) ...
Selecting previously unselected package curl.
Preparing to unpack .../26-curl_8.14.1-2+deb13u7_amd64.deb ...
Unpacking curl (8.14.1-2+deb13u7) ...
Selecting previously unselected package libldap-common.
Preparing to unpack .../27-libldap-common_2.6.10+dfsg-1_all.deb ...
Unpacking libldap-common (2.6.10+dfsg-1) ...
Selecting previously unselected package libsasl2-modules:amd64.
Preparing to unpack .../28-libsasl2-modules_2.1.28+dfsg1-9_amd64.deb ...
Unpacking libsasl2-modules:amd64 (2.1.28+dfsg1-9) ...
Selecting previously unselected package publicsuffix.
Preparing to unpack .../29-publicsuffix_20250328.1952-0.1_all.deb ...
Unpacking publicsuffix (20250328.1952-0.1) ...
Setting up libkeyutils1:amd64 (1.6.3-6) ...
Setting up libbrotli1:amd64 (1.1.0-2+deb13u1) ...
Setting up libsasl2-modules:amd64 (2.1.28+dfsg1-9) ...
Setting up libnghttp2-14:amd64 (1.64.0-1.1+deb13u2) ...
Setting up krb5-locales (1.21.3-5+deb13u2) ...
Setting up libcom-err2:amd64 (1.47.2-3+b12) ...
Setting up libldap-common (2.6.10+dfsg-1) ...
Setting up libkrb5support0:amd64 (1.21.3-5+deb13u2) ...
Setting up libsasl2-modules-db:amd64 (2.1.28+dfsg1-9) ...
Setting up bash-completion (1:2.16.0-7) ...
Setting up libunistring5:amd64 (1.3-2) ...
Setting up libk5crypto3:amd64 (1.21.3-5+deb13u2) ...
Setting up libsasl2-2:amd64 (2.1.28+dfsg1-9) ...
Setting up libnghttp3-9:amd64 (1.8.0-1) ...
Setting up libffi8:amd64 (3.4.8-2) ...
Setting up libtasn1-6:amd64 (4.20.0-2+deb13u1) ...
Setting up libkrb5-3:amd64 (1.21.3-5+deb13u2) ...
Setting up libssh2-1t64:amd64 (1.11.1-1+deb13u2) ...
Setting up openssl (3.5.10-1~deb13u1) ...
Setting up publicsuffix (20250328.1952-0.1) ...
Setting up libldap2:amd64 (2.6.10+dfsg-1) ...
Setting up libidn2-0:amd64 (2.3.8-2) ...
Setting up ca-certificates (20250419+deb13u1) ...
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)
debconf: falling back to frontend: Teletype
debconf: unable to initialize frontend: Teletype
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Noninteractive
Updating certificates in /etc/ssl/certs...
148 added, 0 removed; done.
Setting up libp11-kit0:amd64 (0.25.5-3) ...
Setting up libgssapi-krb5-2:amd64 (1.21.3-5+deb13u2) ...
Setting up libgnutls30t64:amd64 (3.8.9-3+deb13u4) ...
Setting up libpsl5t64:amd64 (0.21.2-1.1+b1) ...
Setting up librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2+b5) ...
Setting up libcurl4t64:amd64 (8.14.1-2+deb13u7) ...
Setting up curl (8.14.1-2+deb13u7) ...
Processing triggers for libc-bin (2.41-12+deb13u6) ...
Processing triggers for ca-certificates (20250419+deb13u1) ...
Updating certificates in /etc/ssl/certs...
0 added, 0 removed; done.
Running hooks in /etc/ca-certificates/update.d...
done.
[exit 0]
```

## `docker exec ared curl --version`

```text
curl 8.14.1 (x86_64-pc-linux-gnu) libcurl/8.14.1 OpenSSL/3.5.10 zlib/1.3.1 brotli/1.1.0 zstd/1.5.7 libidn2/2.3.8 libpsl/0.21.2 libssh2/1.11.1 nghttp2/1.64.0 nghttp3/1.8.0 librtmp/2.3 OpenLDAP/2.6.10
Release-Date: 2025-06-04, security patched: 8.14.1-2+deb13u7
Protocols: dict file ftp ftps gopher gophers http https imap imaps ipfs ipns ldap ldaps mqtt pop3 pop3s rtmp rtsp scp sftp smb smbs smtp smtps telnet tftp ws wss
Features: alt-svc AsynchDNS brotli GSS-API HSTS HTTP2 HTTP3 HTTPS-proxy IDN IPv6 Kerberos Largefile libz NTLM PSL SPNEGO SSL threadsafe TLS-SRP UnixSockets zstd
[exit 0]
```

## `docker exec ared apt-get install -y curl`

```text
Reading package lists...
Building dependency tree...
Reading state information...
curl is already the newest version (8.14.1-2+deb13u7).
0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.
[exit 0]
```

## `docker exec ared apt-get install -y iputils-ping`

```text
Reading package lists...
Building dependency tree...
Reading state information...
The following additional packages will be installed:
  linux-sysctl-defaults
The following NEW packages will be installed:
  iputils-ping linux-sysctl-defaults
0 upgraded, 2 newly installed, 0 to remove and 0 not upgraded.
Need to get 57.0 kB of archives.
After this operation, 211 kB of additional disk space will be used.
Get:1 http://deb.debian.org/debian trixie/main amd64 iputils-ping amd64 3:20240905-3 [51.2 kB]
Get:2 http://deb.debian.org/debian trixie/main amd64 linux-sysctl-defaults all 4.12.1 [5724 B]
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8, <STDIN> line 2.)
debconf: falling back to frontend: Teletype
debconf: unable to initialize frontend: Teletype
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Noninteractive
Fetched 57.0 kB in 1s (67.2 kB/s)
Selecting previously unselected package iputils-ping.
(Reading database ... 6859 files and directories currently installed.)
Preparing to unpack .../iputils-ping_3%3a20240905-3_amd64.deb ...
Unpacking iputils-ping (3:20240905-3) ...
Selecting previously unselected package linux-sysctl-defaults.
Preparing to unpack .../linux-sysctl-defaults_4.12.1_all.deb ...
Unpacking linux-sysctl-defaults (4.12.1) ...
Setting up linux-sysctl-defaults (4.12.1) ...
Setting up iputils-ping (3:20240905-3) ...
[exit 0]
```

## `docker exec ared ping -c 2 localhost`

```text
PING localhost (::1) 56 data bytes
64 bytes from localhost (::1): icmp_seq=1 ttl=64 time=0.112 ms
64 bytes from localhost (::1): icmp_seq=2 ttl=64 time=0.108 ms

--- localhost ping statistics ---
2 packets transmitted, 2 received, 0% packet loss, time 1059ms
rtt min/avg/max/mdev = 0.108/0.110/0.112/0.002 ms
[exit 0]
```

## `docker exec ared ping -c 1 nosuchhost`

```text
ping: nosuchhost: Name or service not known
[exit 2]
```

## `docker exec ared ping -V`

```text
ping from iputils 20240905
libcap: yes, IDN: yes, NLS: no, error.h: yes, getrandom(): yes, __fpending(): yes
[exit 0]
```

## `docker exec ared which ping curl`

```text
/usr/bin/ping
/usr/bin/curl
[exit 0]
```

## `docker exec aredb apt-get install -y iputils-ping`

```text
Reading package lists...
Building dependency tree...
Reading state information...
The following additional packages will be installed:
  libidn2-0 libunistring5 linux-sysctl-defaults
The following NEW packages will be installed:
  iputils-ping libidn2-0 libunistring5 linux-sysctl-defaults
0 upgraded, 4 newly installed, 0 to remove and 0 not upgraded.
Need to get 643 kB of archives.
After this operation, 2810 kB of additional disk space will be used.
Get:1 http://deb.debian.org/debian trixie/main amd64 libunistring5 amd64 1.3-2 [477 kB]
Get:2 http://deb.debian.org/debian trixie/main amd64 libidn2-0 amd64 2.3.8-2 [109 kB]
Get:3 http://deb.debian.org/debian trixie/main amd64 iputils-ping amd64 3:20240905-3 [51.2 kB]
Get:4 http://deb.debian.org/debian trixie/main amd64 linux-sysctl-defaults all 4.12.1 [5724 B]
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8, <STDIN> line 4.)
debconf: falling back to frontend: Teletype
debconf: unable to initialize frontend: Teletype
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Noninteractive
Fetched 643 kB in 3s (208 kB/s)
Selecting previously unselected package libunistring5:amd64.
(Reading database ... 4949 files and directories currently installed.)
Preparing to unpack .../libunistring5_1.3-2_amd64.deb ...
Unpacking libunistring5:amd64 (1.3-2) ...
Selecting previously unselected package libidn2-0:amd64.
Preparing to unpack .../libidn2-0_2.3.8-2_amd64.deb ...
Unpacking libidn2-0:amd64 (2.3.8-2) ...
Selecting previously unselected package iputils-ping.
Preparing to unpack .../iputils-ping_3%3a20240905-3_amd64.deb ...
Unpacking iputils-ping (3:20240905-3) ...
Selecting previously unselected package linux-sysctl-defaults.
Preparing to unpack .../linux-sysctl-defaults_4.12.1_all.deb ...
Unpacking linux-sysctl-defaults (4.12.1) ...
Setting up linux-sysctl-defaults (4.12.1) ...
Setting up libunistring5:amd64 (1.3-2) ...
Setting up libidn2-0:amd64 (2.3.8-2) ...
Setting up iputils-ping (3:20240905-3) ...
Processing triggers for libc-bin (2.41-12+deb13u6) ...
[exit 0]
```

## `docker exec aredb apt-get install -y curl`

```text
Reading package lists...
Building dependency tree...
Reading state information...
The following additional packages will be installed:
  bash-completion ca-certificates krb5-locales libbrotli1 libcom-err2
  libcurl4t64 libffi8 libgnutls30t64 libgssapi-krb5-2 libk5crypto3
  libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2 libnghttp2-14
  libnghttp3-9 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules
  libsasl2-modules-db libssh2-1t64 libtasn1-6 openssl publicsuffix
Suggested packages:
  gnutls-bin krb5-doc krb5-user libsasl2-modules-gssapi-mit
  | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp
  libsasl2-modules-sql
The following NEW packages will be installed:
  bash-completion ca-certificates curl krb5-locales libbrotli1 libcom-err2
  libcurl4t64 libffi8 libgnutls30t64 libgssapi-krb5-2 libk5crypto3
  libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2 libnghttp2-14
  libnghttp3-9 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules
  libsasl2-modules-db libssh2-1t64 libtasn1-6 openssl publicsuffix
0 upgraded, 28 newly installed, 0 to remove and 0 not upgraded.
Need to get 6831 kB of archives.
After this operation, 18.7 MB of additional disk space will be used.
Get:1 http://deb.debian.org/debian trixie/main amd64 bash-completion all 1:2.16.0-7 [319 kB]
Get:2 http://deb.debian.org/debian-security trixie-security/main amd64 openssl amd64 3.5.10-1~deb13u1 [1524 kB]
Get:3 http://deb.debian.org/debian trixie/main amd64 ca-certificates all 20250419+deb13u1 [161 kB]
Get:4 http://deb.debian.org/debian-security trixie-security/main amd64 krb5-locales all 1.21.3-5+deb13u2 [102 kB]
Get:5 http://deb.debian.org/debian trixie/main amd64 libbrotli1 amd64 1.1.0-2+deb13u1 [304 kB]
Get:6 http://deb.debian.org/debian-security trixie-security/main amd64 libkrb5support0 amd64 1.21.3-5+deb13u2 [34.0 kB]
Get:7 http://deb.debian.org/debian trixie/main amd64 libcom-err2 amd64 1.47.2-3+b12 [25.0 kB]
Get:8 http://deb.debian.org/debian-security trixie-security/main amd64 libk5crypto3 amd64 1.21.3-5+deb13u2 [82.0 kB]
Get:9 http://deb.debian.org/debian trixie/main amd64 libkeyutils1 amd64 1.6.3-6 [9456 B]
Get:10 http://deb.debian.org/debian-security trixie-security/main amd64 libkrb5-3 amd64 1.21.3-5+deb13u2 [328 kB]
Get:11 http://deb.debian.org/debian-security trixie-security/main amd64 libgssapi-krb5-2 amd64 1.21.3-5+deb13u2 [139 kB]
Get:12 http://deb.debian.org/debian trixie/main amd64 libsasl2-modules-db amd64 2.1.28+dfsg1-9 [19.8 kB]
Get:13 http://deb.debian.org/debian trixie/main amd64 libsasl2-2 amd64 2.1.28+dfsg1-9 [57.5 kB]
Get:14 http://deb.debian.org/debian trixie/main amd64 libldap2 amd64 2.6.10+dfsg-1 [194 kB]
Get:15 http://deb.debian.org/debian trixie/main amd64 libnghttp2-14 amd64 1.64.0-1.1+deb13u2 [75.4 kB]
Get:16 http://deb.debian.org/debian trixie/main amd64 libnghttp3-9 amd64 1.8.0-1 [67.7 kB]
Get:17 http://deb.debian.org/debian trixie/main amd64 libpsl5t64 amd64 0.21.2-1.1+b1 [57.2 kB]
Get:18 http://deb.debian.org/debian trixie/main amd64 libffi8 amd64 3.4.8-2 [24.1 kB]
Get:19 http://deb.debian.org/debian trixie/main amd64 libp11-kit0 amd64 0.25.5-3 [425 kB]
Get:20 http://deb.debian.org/debian trixie/main amd64 libtasn1-6 amd64 4.20.0-2+deb13u1 [50.1 kB]
Get:21 http://deb.debian.org/debian trixie/main amd64 libgnutls30t64 amd64 3.8.9-3+deb13u4 [1469 kB]
Get:22 http://deb.debian.org/debian trixie/main amd64 librtmp1 amd64 2.4+20151223.gitfa8646d.1-2+b5 [58.8 kB]
Get:23 http://deb.debian.org/debian trixie/main amd64 libssh2-1t64 amd64 1.11.1-1+deb13u2 [245 kB]
Get:24 http://deb.debian.org/debian trixie/main amd64 libcurl4t64 amd64 8.14.1-2+deb13u7 [392 kB]
Get:25 http://deb.debian.org/debian trixie/main amd64 curl amd64 8.14.1-2+deb13u7 [270 kB]
Get:26 http://deb.debian.org/debian trixie/main amd64 libldap-common all 2.6.10+dfsg-1 [35.1 kB]
Get:27 http://deb.debian.org/debian trixie/main amd64 libsasl2-modules amd64 2.1.28+dfsg1-9 [66.7 kB]
Get:28 http://deb.debian.org/debian trixie/main amd64 publicsuffix all 20250328.1952-0.1 [296 kB]
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8, <STDIN> line 28.)
debconf: falling back to frontend: Teletype
debconf: unable to initialize frontend: Teletype
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Noninteractive
Preconfiguring packages ...
Fetched 6831 kB in 9s (727 kB/s)
Selecting previously unselected package bash-completion.
(Reading database ... 5008 files and directories currently installed.)
Preparing to unpack .../00-bash-completion_1%3a2.16.0-7_all.deb ...
Unpacking bash-completion (1:2.16.0-7) ...
Selecting previously unselected package openssl.
Preparing to unpack .../01-openssl_3.5.10-1~deb13u1_amd64.deb ...
Unpacking openssl (3.5.10-1~deb13u1) ...
Selecting previously unselected package ca-certificates.
Preparing to unpack .../02-ca-certificates_20250419+deb13u1_all.deb ...
Unpacking ca-certificates (20250419+deb13u1) ...
Selecting previously unselected package krb5-locales.
Preparing to unpack .../03-krb5-locales_1.21.3-5+deb13u2_all.deb ...
Unpacking krb5-locales (1.21.3-5+deb13u2) ...
Selecting previously unselected package libbrotli1:amd64.
Preparing to unpack .../04-libbrotli1_1.1.0-2+deb13u1_amd64.deb ...
Unpacking libbrotli1:amd64 (1.1.0-2+deb13u1) ...
Selecting previously unselected package libkrb5support0:amd64.
Preparing to unpack .../05-libkrb5support0_1.21.3-5+deb13u2_amd64.deb ...
Unpacking libkrb5support0:amd64 (1.21.3-5+deb13u2) ...
Selecting previously unselected package libcom-err2:amd64.
Preparing to unpack .../06-libcom-err2_1.47.2-3+b12_amd64.deb ...
Unpacking libcom-err2:amd64 (1.47.2-3+b12) ...
Selecting previously unselected package libk5crypto3:amd64.
Preparing to unpack .../07-libk5crypto3_1.21.3-5+deb13u2_amd64.deb ...
Unpacking libk5crypto3:amd64 (1.21.3-5+deb13u2) ...
Selecting previously unselected package libkeyutils1:amd64.
Preparing to unpack .../08-libkeyutils1_1.6.3-6_amd64.deb ...
Unpacking libkeyutils1:amd64 (1.6.3-6) ...
Selecting previously unselected package libkrb5-3:amd64.
Preparing to unpack .../09-libkrb5-3_1.21.3-5+deb13u2_amd64.deb ...
Unpacking libkrb5-3:amd64 (1.21.3-5+deb13u2) ...
Selecting previously unselected package libgssapi-krb5-2:amd64.
Preparing to unpack .../10-libgssapi-krb5-2_1.21.3-5+deb13u2_amd64.deb ...
Unpacking libgssapi-krb5-2:amd64 (1.21.3-5+deb13u2) ...
Selecting previously unselected package libsasl2-modules-db:amd64.
Preparing to unpack .../11-libsasl2-modules-db_2.1.28+dfsg1-9_amd64.deb ...
Unpacking libsasl2-modules-db:amd64 (2.1.28+dfsg1-9) ...
Selecting previously unselected package libsasl2-2:amd64.
Preparing to unpack .../12-libsasl2-2_2.1.28+dfsg1-9_amd64.deb ...
Unpacking libsasl2-2:amd64 (2.1.28+dfsg1-9) ...
Selecting previously unselected package libldap2:amd64.
Preparing to unpack .../13-libldap2_2.6.10+dfsg-1_amd64.deb ...
Unpacking libldap2:amd64 (2.6.10+dfsg-1) ...
Selecting previously unselected package libnghttp2-14:amd64.
Preparing to unpack .../14-libnghttp2-14_1.64.0-1.1+deb13u2_amd64.deb ...
Unpacking libnghttp2-14:amd64 (1.64.0-1.1+deb13u2) ...
Selecting previously unselected package libnghttp3-9:amd64.
Preparing to unpack .../15-libnghttp3-9_1.8.0-1_amd64.deb ...
Unpacking libnghttp3-9:amd64 (1.8.0-1) ...
Selecting previously unselected package libpsl5t64:amd64.
Preparing to unpack .../16-libpsl5t64_0.21.2-1.1+b1_amd64.deb ...
Unpacking libpsl5t64:amd64 (0.21.2-1.1+b1) ...
Selecting previously unselected package libffi8:amd64.
Preparing to unpack .../17-libffi8_3.4.8-2_amd64.deb ...
Unpacking libffi8:amd64 (3.4.8-2) ...
Selecting previously unselected package libp11-kit0:amd64.
Preparing to unpack .../18-libp11-kit0_0.25.5-3_amd64.deb ...
Unpacking libp11-kit0:amd64 (0.25.5-3) ...
Selecting previously unselected package libtasn1-6:amd64.
Preparing to unpack .../19-libtasn1-6_4.20.0-2+deb13u1_amd64.deb ...
Unpacking libtasn1-6:amd64 (4.20.0-2+deb13u1) ...
Selecting previously unselected package libgnutls30t64:amd64.
Preparing to unpack .../20-libgnutls30t64_3.8.9-3+deb13u4_amd64.deb ...
Unpacking libgnutls30t64:amd64 (3.8.9-3+deb13u4) ...
Selecting previously unselected package librtmp1:amd64.
Preparing to unpack .../21-librtmp1_2.4+20151223.gitfa8646d.1-2+b5_amd64.deb ...
Unpacking librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2+b5) ...
Selecting previously unselected package libssh2-1t64:amd64.
Preparing to unpack .../22-libssh2-1t64_1.11.1-1+deb13u2_amd64.deb ...
Unpacking libssh2-1t64:amd64 (1.11.1-1+deb13u2) ...
Selecting previously unselected package libcurl4t64:amd64.
Preparing to unpack .../23-libcurl4t64_8.14.1-2+deb13u7_amd64.deb ...
Unpacking libcurl4t64:amd64 (8.14.1-2+deb13u7) ...
Selecting previously unselected package curl.
Preparing to unpack .../24-curl_8.14.1-2+deb13u7_amd64.deb ...
Unpacking curl (8.14.1-2+deb13u7) ...
Selecting previously unselected package libldap-common.
Preparing to unpack .../25-libldap-common_2.6.10+dfsg-1_all.deb ...
Unpacking libldap-common (2.6.10+dfsg-1) ...
Selecting previously unselected package libsasl2-modules:amd64.
Preparing to unpack .../26-libsasl2-modules_2.1.28+dfsg1-9_amd64.deb ...
Unpacking libsasl2-modules:amd64 (2.1.28+dfsg1-9) ...
Selecting previously unselected package publicsuffix.
Preparing to unpack .../27-publicsuffix_20250328.1952-0.1_all.deb ...
Unpacking publicsuffix (20250328.1952-0.1) ...
Setting up libkeyutils1:amd64 (1.6.3-6) ...
Setting up libbrotli1:amd64 (1.1.0-2+deb13u1) ...
Setting up libsasl2-modules:amd64 (2.1.28+dfsg1-9) ...
Setting up libpsl5t64:amd64 (0.21.2-1.1+b1) ...
Setting up libnghttp2-14:amd64 (1.64.0-1.1+deb13u2) ...
Setting up krb5-locales (1.21.3-5+deb13u2) ...
Setting up libcom-err2:amd64 (1.47.2-3+b12) ...
Setting up libldap-common (2.6.10+dfsg-1) ...
Setting up libkrb5support0:amd64 (1.21.3-5+deb13u2) ...
Setting up libsasl2-modules-db:amd64 (2.1.28+dfsg1-9) ...
Setting up bash-completion (1:2.16.0-7) ...
Setting up libk5crypto3:amd64 (1.21.3-5+deb13u2) ...
Setting up libsasl2-2:amd64 (2.1.28+dfsg1-9) ...
Setting up libnghttp3-9:amd64 (1.8.0-1) ...
Setting up libffi8:amd64 (3.4.8-2) ...
Setting up libtasn1-6:amd64 (4.20.0-2+deb13u1) ...
Setting up libkrb5-3:amd64 (1.21.3-5+deb13u2) ...
Setting up libssh2-1t64:amd64 (1.11.1-1+deb13u2) ...
Setting up openssl (3.5.10-1~deb13u1) ...
Setting up publicsuffix (20250328.1952-0.1) ...
Setting up libldap2:amd64 (2.6.10+dfsg-1) ...
Setting up ca-certificates (20250419+deb13u1) ...
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)
debconf: falling back to frontend: Teletype
debconf: unable to initialize frontend: Teletype
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Noninteractive
Updating certificates in /etc/ssl/certs...
148 added, 0 removed; done.
Setting up libp11-kit0:amd64 (0.25.5-3) ...
Setting up libgssapi-krb5-2:amd64 (1.21.3-5+deb13u2) ...
Setting up libgnutls30t64:amd64 (3.8.9-3+deb13u4) ...
Setting up librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2+b5) ...
Setting up libcurl4t64:amd64 (8.14.1-2+deb13u7) ...
Setting up curl (8.14.1-2+deb13u7) ...
Processing triggers for libc-bin (2.41-12+deb13u6) ...
Processing triggers for ca-certificates (20250419+deb13u1) ...
Updating certificates in /etc/ssl/certs...
0 added, 0 removed; done.
Running hooks in /etc/ca-certificates/update.d...
done.
[exit 0]
```

## `docker exec trdu apt-get install -y curl`

```text
Reading package lists...
Building dependency tree...
Reading state information...
E: Unable to locate package curl
[exit 100]
```

## `docker diff trdu`

```text
(no output)
[exit 0]
```

## `docker exec -it trdu apt-get install -y iputils-ping`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
E: Unable to locate package iputils-ping
[exit 100]
```

## `docker exec -it trdu apt-get update`

```text
Get:1 http://deb.debian.org/debian trixie InRelease [140 kB]
Get:2 http://deb.debian.org/debian trixie-updates InRelease [47.3 kB]
Get:3 http://deb.debian.org/debian-security trixie-security InRelease [43.4 kB]
Get:4 http://deb.debian.org/debian trixie/main amd64 Packages [9679 kB]
Get:5 http://deb.debian.org/debian trixie-updates/main amd64 Packages [1108 B]
Get:6 http://deb.debian.org/debian-security trixie-security/main amd64 Packages [328 kB]
Fetched 10.2 MB in 14s (745 kB/s)
Reading package lists... Done
[exit 0]
```

## `docker diff trdu`

```text
C /var
C /var/lib
C /var/lib/apt
C /var/lib/apt/lists
A /var/lib/apt/lists/deb.debian.org_debian_dists_trixie-updates_InRelease
A /var/lib/apt/lists/lock
A /var/lib/apt/lists/deb.debian.org_debian-security_dists_trixie-security_InRelease
A /var/lib/apt/lists/deb.debian.org_debian_dists_trixie-updates_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/deb.debian.org_debian_dists_trixie_InRelease
A /var/lib/apt/lists/deb.debian.org_debian_dists_trixie_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/partial
A /var/lib/apt/lists/deb.debian.org_debian-security_dists_trixie-security_main_binary-amd64_Packages.lz4
[exit 0]
```

## `docker exec -it trdu apt-get update`

```text
Hit:1 http://deb.debian.org/debian trixie InRelease
Hit:2 http://deb.debian.org/debian trixie-updates InRelease
Hit:3 http://deb.debian.org/debian-security trixie-security InRelease
Reading package lists... Done
[exit 0]
```

## `docker exec -it trda apt-get install -y curl`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
The following additional packages will be installed:
  bash-completion ca-certificates krb5-locales libbrotli1 libcom-err2 libcurl4t64 libffi8 libgnutls30t64 libgssapi-krb5-2 libidn2-0 libk5crypto3 libkeyutils1
  libkrb5-3 libkrb5support0 libldap-common libldap2 libnghttp2-14 libnghttp3-9 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules libsasl2-modules-db
  libssh2-1t64 libtasn1-6 libunistring5 openssl publicsuffix
Suggested packages:
  gnutls-bin krb5-doc krb5-user libsasl2-modules-gssapi-mit | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp libsasl2-modules-sql
The following NEW packages will be installed:
  bash-completion ca-certificates curl krb5-locales libbrotli1 libcom-err2 libcurl4t64 libffi8 libgnutls30t64 libgssapi-krb5-2 libidn2-0 libk5crypto3
  libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2 libnghttp2-14 libnghttp3-9 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules
  libsasl2-modules-db libssh2-1t64 libtasn1-6 libunistring5 openssl publicsuffix
0 upgraded, 30 newly installed, 0 to remove and 0 not upgraded.
Need to get 7417 kB of archives.
After this operation, 21.3 MB of additional disk space will be used.
Get:1 http://deb.debian.org/debian trixie/main amd64 bash-completion all 1:2.16.0-7 [319 kB]
Get:2 http://deb.debian.org/debian-security trixie-security/main amd64 openssl amd64 3.5.10-1~deb13u1 [1524 kB]
Get:3 http://deb.debian.org/debian trixie/main amd64 ca-certificates all 20250419+deb13u1 [161 kB]
Get:4 http://deb.debian.org/debian-security trixie-security/main amd64 krb5-locales all 1.21.3-5+deb13u2 [102 kB]
Get:5 http://deb.debian.org/debian trixie/main amd64 libbrotli1 amd64 1.1.0-2+deb13u1 [304 kB]
Get:6 http://deb.debian.org/debian-security trixie-security/main amd64 libkrb5support0 amd64 1.21.3-5+deb13u2 [34.0 kB]
Get:7 http://deb.debian.org/debian trixie/main amd64 libcom-err2 amd64 1.47.2-3+b12 [25.0 kB]
Get:8 http://deb.debian.org/debian-security trixie-security/main amd64 libk5crypto3 amd64 1.21.3-5+deb13u2 [82.0 kB]
Get:9 http://deb.debian.org/debian trixie/main amd64 libkeyutils1 amd64 1.6.3-6 [9456 B]
Get:10 http://deb.debian.org/debian-security trixie-security/main amd64 libkrb5-3 amd64 1.21.3-5+deb13u2 [328 kB]
Get:11 http://deb.debian.org/debian-security trixie-security/main amd64 libgssapi-krb5-2 amd64 1.21.3-5+deb13u2 [139 kB]
Get:12 http://deb.debian.org/debian trixie/main amd64 libunistring5 amd64 1.3-2 [477 kB]
Get:13 http://deb.debian.org/debian trixie/main amd64 libidn2-0 amd64 2.3.8-2 [109 kB]
Get:14 http://deb.debian.org/debian trixie/main amd64 libsasl2-modules-db amd64 2.1.28+dfsg1-9 [19.8 kB]
Get:15 http://deb.debian.org/debian trixie/main amd64 libsasl2-2 amd64 2.1.28+dfsg1-9 [57.5 kB]
Get:16 http://deb.debian.org/debian trixie/main amd64 libldap2 amd64 2.6.10+dfsg-1 [194 kB]
Get:17 http://deb.debian.org/debian trixie/main amd64 libnghttp2-14 amd64 1.64.0-1.1+deb13u2 [75.4 kB]
Get:18 http://deb.debian.org/debian trixie/main amd64 libnghttp3-9 amd64 1.8.0-1 [67.7 kB]
Get:19 http://deb.debian.org/debian trixie/main amd64 libpsl5t64 amd64 0.21.2-1.1+b1 [57.2 kB]
Get:20 http://deb.debian.org/debian trixie/main amd64 libffi8 amd64 3.4.8-2 [24.1 kB]
Get:21 http://deb.debian.org/debian trixie/main amd64 libp11-kit0 amd64 0.25.5-3 [425 kB]
Get:22 http://deb.debian.org/debian trixie/main amd64 libtasn1-6 amd64 4.20.0-2+deb13u1 [50.1 kB]
Get:23 http://deb.debian.org/debian trixie/main amd64 libgnutls30t64 amd64 3.8.9-3+deb13u4 [1469 kB]
Get:24 http://deb.debian.org/debian trixie/main amd64 librtmp1 amd64 2.4+20151223.gitfa8646d.1-2+b5 [58.8 kB]
Get:25 http://deb.debian.org/debian trixie/main amd64 libssh2-1t64 amd64 1.11.1-1+deb13u2 [245 kB]
Get:26 http://deb.debian.org/debian trixie/main amd64 libcurl4t64 amd64 8.14.1-2+deb13u7 [392 kB]
Get:27 http://deb.debian.org/debian trixie/main amd64 curl amd64 8.14.1-2+deb13u7 [270 kB]
Get:28 http://deb.debian.org/debian trixie/main amd64 libldap-common all 2.6.10+dfsg-1 [35.1 kB]
Get:29 http://deb.debian.org/debian trixie/main amd64 libsasl2-modules amd64 2.1.28+dfsg1-9 [66.7 kB]
Get:30 http://deb.debian.org/debian trixie/main amd64 publicsuffix all 20250328.1952-0.1 [296 kB]
Fetched 7417 kB in 12s (614 kB/s)
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79, <STDIN> line 30.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8, <STDIN> line 30.)
debconf: falling back to frontend: Teletype
Preconfiguring packages ...
Selecting previously unselected package bash-completion.
(Reading database ... 4949 files and directories currently installed.)
Preparing to unpack .../00-bash-completion_1%3a2.16.0-7_all.deb ...
Unpacking bash-completion (1:2.16.0-7) ...
Selecting previously unselected package openssl.
Preparing to unpack .../01-openssl_3.5.10-1~deb13u1_amd64.deb ...
Unpacking openssl (3.5.10-1~deb13u1) ...
Selecting previously unselected package ca-certificates.
Preparing to unpack .../02-ca-certificates_20250419+deb13u1_all.deb ...
Unpacking ca-certificates (20250419+deb13u1) ...
Selecting previously unselected package krb5-locales.
Preparing to unpack .../03-krb5-locales_1.21.3-5+deb13u2_all.deb ...
Unpacking krb5-locales (1.21.3-5+deb13u2) ...
Selecting previously unselected package libbrotli1:amd64.
Preparing to unpack .../04-libbrotli1_1.1.0-2+deb13u1_amd64.deb ...
Unpacking libbrotli1:amd64 (1.1.0-2+deb13u1) ...
Selecting previously unselected package libkrb5support0:amd64.
Preparing to unpack .../05-libkrb5support0_1.21.3-5+deb13u2_amd64.deb ...
Unpacking libkrb5support0:amd64 (1.21.3-5+deb13u2) ...
Selecting previously unselected package libcom-err2:amd64.
Preparing to unpack .../06-libcom-err2_1.47.2-3+b12_amd64.deb ...
Unpacking libcom-err2:amd64 (1.47.2-3+b12) ...
Selecting previously unselected package libk5crypto3:amd64.
Preparing to unpack .../07-libk5crypto3_1.21.3-5+deb13u2_amd64.deb ...
Unpacking libk5crypto3:amd64 (1.21.3-5+deb13u2) ...
Selecting previously unselected package libkeyutils1:amd64.
Preparing to unpack .../08-libkeyutils1_1.6.3-6_amd64.deb ...
Unpacking libkeyutils1:amd64 (1.6.3-6) ...
Selecting previously unselected package libkrb5-3:amd64.
Preparing to unpack .../09-libkrb5-3_1.21.3-5+deb13u2_amd64.deb ...
Unpacking libkrb5-3:amd64 (1.21.3-5+deb13u2) ...
Selecting previously unselected package libgssapi-krb5-2:amd64.
Preparing to unpack .../10-libgssapi-krb5-2_1.21.3-5+deb13u2_amd64.deb ...
Unpacking libgssapi-krb5-2:amd64 (1.21.3-5+deb13u2) ...
Selecting previously unselected package libunistring5:amd64.
Preparing to unpack .../11-libunistring5_1.3-2_amd64.deb ...
Unpacking libunistring5:amd64 (1.3-2) ...
Selecting previously unselected package libidn2-0:amd64.
Preparing to unpack .../12-libidn2-0_2.3.8-2_amd64.deb ...
Unpacking libidn2-0:amd64 (2.3.8-2) ...
Selecting previously unselected package libsasl2-modules-db:amd64.
Preparing to unpack .../13-libsasl2-modules-db_2.1.28+dfsg1-9_amd64.deb ...
Unpacking libsasl2-modules-db:amd64 (2.1.28+dfsg1-9) ...
Selecting previously unselected package libsasl2-2:amd64.
Preparing to unpack .../14-libsasl2-2_2.1.28+dfsg1-9_amd64.deb ...
Unpacking libsasl2-2:amd64 (2.1.28+dfsg1-9) ...
Selecting previously unselected package libldap2:amd64.
Preparing to unpack .../15-libldap2_2.6.10+dfsg-1_amd64.deb ...
Unpacking libldap2:amd64 (2.6.10+dfsg-1) ...
Selecting previously unselected package libnghttp2-14:amd64.
Preparing to unpack .../16-libnghttp2-14_1.64.0-1.1+deb13u2_amd64.deb ...
Unpacking libnghttp2-14:amd64 (1.64.0-1.1+deb13u2) ...
Selecting previously unselected package libnghttp3-9:amd64.
Preparing to unpack .../17-libnghttp3-9_1.8.0-1_amd64.deb ...
Unpacking libnghttp3-9:amd64 (1.8.0-1) ...
Selecting previously unselected package libpsl5t64:amd64.
Preparing to unpack .../18-libpsl5t64_0.21.2-1.1+b1_amd64.deb ...
Unpacking libpsl5t64:amd64 (0.21.2-1.1+b1) ...
Selecting previously unselected package libffi8:amd64.
Preparing to unpack .../19-libffi8_3.4.8-2_amd64.deb ...
Unpacking libffi8:amd64 (3.4.8-2) ...
Selecting previously unselected package libp11-kit0:amd64.
Preparing to unpack .../20-libp11-kit0_0.25.5-3_amd64.deb ...
Unpacking libp11-kit0:amd64 (0.25.5-3) ...
Selecting previously unselected package libtasn1-6:amd64.
Preparing to unpack .../21-libtasn1-6_4.20.0-2+deb13u1_amd64.deb ...
Unpacking libtasn1-6:amd64 (4.20.0-2+deb13u1) ...
Selecting previously unselected package libgnutls30t64:amd64.
Preparing to unpack .../22-libgnutls30t64_3.8.9-3+deb13u4_amd64.deb ...
Unpacking libgnutls30t64:amd64 (3.8.9-3+deb13u4) ...
Selecting previously unselected package librtmp1:amd64.
Preparing to unpack .../23-librtmp1_2.4+20151223.gitfa8646d.1-2+b5_amd64.deb ...
Unpacking librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2+b5) ...
Selecting previously unselected package libssh2-1t64:amd64.
Preparing to unpack .../24-libssh2-1t64_1.11.1-1+deb13u2_amd64.deb ...
Unpacking libssh2-1t64:amd64 (1.11.1-1+deb13u2) ...
Selecting previously unselected package libcurl4t64:amd64.
Preparing to unpack .../25-libcurl4t64_8.14.1-2+deb13u7_amd64.deb ...
Unpacking libcurl4t64:amd64 (8.14.1-2+deb13u7) ...
Selecting previously unselected package curl.
Preparing to unpack .../26-curl_8.14.1-2+deb13u7_amd64.deb ...
Unpacking curl (8.14.1-2+deb13u7) ...
Selecting previously unselected package libldap-common.
Preparing to unpack .../27-libldap-common_2.6.10+dfsg-1_all.deb ...
Unpacking libldap-common (2.6.10+dfsg-1) ...
Selecting previously unselected package libsasl2-modules:amd64.
Preparing to unpack .../28-libsasl2-modules_2.1.28+dfsg1-9_amd64.deb ...
Unpacking libsasl2-modules:amd64 (2.1.28+dfsg1-9) ...
Selecting previously unselected package publicsuffix.
Preparing to unpack .../29-publicsuffix_20250328.1952-0.1_all.deb ...
Unpacking publicsuffix (20250328.1952-0.1) ...
Setting up libkeyutils1:amd64 (1.6.3-6) ...
Setting up libbrotli1:amd64 (1.1.0-2+deb13u1) ...
Setting up libsasl2-modules:amd64 (2.1.28+dfsg1-9) ...
Setting up libnghttp2-14:amd64 (1.64.0-1.1+deb13u2) ...
Setting up krb5-locales (1.21.3-5+deb13u2) ...
Setting up libcom-err2:amd64 (1.47.2-3+b12) ...
Setting up libldap-common (2.6.10+dfsg-1) ...
Setting up libkrb5support0:amd64 (1.21.3-5+deb13u2) ...
Setting up libsasl2-modules-db:amd64 (2.1.28+dfsg1-9) ...
Setting up bash-completion (1:2.16.0-7) ...
Setting up libunistring5:amd64 (1.3-2) ...
Setting up libk5crypto3:amd64 (1.21.3-5+deb13u2) ...
Setting up libsasl2-2:amd64 (2.1.28+dfsg1-9) ...
Setting up libnghttp3-9:amd64 (1.8.0-1) ...
Setting up libffi8:amd64 (3.4.8-2) ...
Setting up libtasn1-6:amd64 (4.20.0-2+deb13u1) ...
Setting up libkrb5-3:amd64 (1.21.3-5+deb13u2) ...
Setting up libssh2-1t64:amd64 (1.11.1-1+deb13u2) ...
Setting up openssl (3.5.10-1~deb13u1) ...
Setting up publicsuffix (20250328.1952-0.1) ...
Setting up libldap2:amd64 (2.6.10+dfsg-1) ...
Setting up libidn2-0:amd64 (2.3.8-2) ...
Setting up ca-certificates (20250419+deb13u1) ...
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)
debconf: falling back to frontend: Teletype
Updating certificates in /etc/ssl/certs...
148 added, 0 removed; done.
Setting up libp11-kit0:amd64 (0.25.5-3) ...
Setting up libgssapi-krb5-2:amd64 (1.21.3-5+deb13u2) ...
Setting up libgnutls30t64:amd64 (3.8.9-3+deb13u4) ...
Setting up libpsl5t64:amd64 (0.21.2-1.1+b1) ...
Setting up librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2+b5) ...
Setting up libcurl4t64:amd64 (8.14.1-2+deb13u7) ...
Setting up curl (8.14.1-2+deb13u7) ...
Processing triggers for libc-bin (2.41-12+deb13u6) ...
Processing triggers for ca-certificates (20250419+deb13u1) ...
Updating certificates in /etc/ssl/certs...
0 added, 0 removed; done.
Running hooks in /etc/ca-certificates/update.d...
done.
[exit 0]
```

## `docker exec -it trda apt-get install -y curl`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
curl is already the newest version (8.14.1-2+deb13u7).
0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.
[exit 0]
```

## `docker exec -it trda apt-get install -y iputils-ping`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
The following additional packages will be installed:
  linux-sysctl-defaults
The following NEW packages will be installed:
  iputils-ping linux-sysctl-defaults
0 upgraded, 2 newly installed, 0 to remove and 0 not upgraded.
Need to get 57.0 kB of archives.
After this operation, 211 kB of additional disk space will be used.
Get:1 http://deb.debian.org/debian trixie/main amd64 iputils-ping amd64 3:20240905-3 [51.2 kB]
Get:2 http://deb.debian.org/debian trixie/main amd64 linux-sysctl-defaults all 4.12.1 [5724 B]
Fetched 57.0 kB in 2s (37.0 kB/s)
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79, <STDIN> line 2.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8, <STDIN> line 2.)
debconf: falling back to frontend: Teletype
Selecting previously unselected package iputils-ping.
(Reading database ... 6859 files and directories currently installed.)
Preparing to unpack .../iputils-ping_3%3a20240905-3_amd64.deb ...
Unpacking iputils-ping (3:20240905-3) ...
Selecting previously unselected package linux-sysctl-defaults.
Preparing to unpack .../linux-sysctl-defaults_4.12.1_all.deb ...
Unpacking linux-sysctl-defaults (4.12.1) ...
Setting up linux-sysctl-defaults (4.12.1) ...
Setting up iputils-ping (3:20240905-3) ...
[exit 0]
```

## `docker exec trda curl http://localhost`

```text
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed
  0     0    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0
curl: (7) Failed to connect to localhost port 80 after 7 ms: Could not connect to server
[exit 7]
```

## `docker exec trda curl -s http://localhost`

```text
(no output)
[exit 7]
```

## `docker exec -it trda curl http://localhost`

```text
curl: (7) Failed to connect to localhost port 80 after 0 ms: Could not connect to server
[exit 7]
```

## `docker exec -it trda curl http://nosuch`

```text
curl: (6) Could not resolve host: nosuch
[exit 6]
```

## `docker exec trda curl`

```text
curl: try 'curl --help' or 'curl --manual' for more information
[exit 2]
```

## `docker exec -it trdb apt-get install -y iputils-ping`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
The following additional packages will be installed:
  libidn2-0 libunistring5 linux-sysctl-defaults
The following NEW packages will be installed:
  iputils-ping libidn2-0 libunistring5 linux-sysctl-defaults
0 upgraded, 4 newly installed, 0 to remove and 0 not upgraded.
Need to get 643 kB of archives.
After this operation, 2810 kB of additional disk space will be used.
Get:1 http://deb.debian.org/debian trixie/main amd64 libunistring5 amd64 1.3-2 [477 kB]
Get:2 http://deb.debian.org/debian trixie/main amd64 libidn2-0 amd64 2.3.8-2 [109 kB]
Get:3 http://deb.debian.org/debian trixie/main amd64 iputils-ping amd64 3:20240905-3 [51.2 kB]
Get:4 http://deb.debian.org/debian trixie/main amd64 linux-sysctl-defaults all 4.12.1 [5724 B]
Fetched 643 kB in 2s (304 kB/s)
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79, <STDIN> line 4.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8, <STDIN> line 4.)
debconf: falling back to frontend: Teletype
Selecting previously unselected package libunistring5:amd64.
(Reading database ... 4949 files and directories currently installed.)
Preparing to unpack .../libunistring5_1.3-2_amd64.deb ...
Unpacking libunistring5:amd64 (1.3-2) ...
Selecting previously unselected package libidn2-0:amd64.
Preparing to unpack .../libidn2-0_2.3.8-2_amd64.deb ...
Unpacking libidn2-0:amd64 (2.3.8-2) ...
Selecting previously unselected package iputils-ping.
Preparing to unpack .../iputils-ping_3%3a20240905-3_amd64.deb ...
Unpacking iputils-ping (3:20240905-3) ...
Selecting previously unselected package linux-sysctl-defaults.
Preparing to unpack .../linux-sysctl-defaults_4.12.1_all.deb ...
Unpacking linux-sysctl-defaults (4.12.1) ...
Setting up linux-sysctl-defaults (4.12.1) ...
Setting up libunistring5:amd64 (1.3-2) ...
Setting up libidn2-0:amd64 (2.3.8-2) ...
Setting up iputils-ping (3:20240905-3) ...
Processing triggers for libc-bin (2.41-12+deb13u6) ...
[exit 0]
```

## `docker exec -it trdb apt-get install -y curl`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
The following additional packages will be installed:
  bash-completion ca-certificates krb5-locales libbrotli1 libcom-err2 libcurl4t64 libffi8 libgnutls30t64 libgssapi-krb5-2 libk5crypto3 libkeyutils1 libkrb5-3
  libkrb5support0 libldap-common libldap2 libnghttp2-14 libnghttp3-9 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules libsasl2-modules-db
  libssh2-1t64 libtasn1-6 openssl publicsuffix
Suggested packages:
  gnutls-bin krb5-doc krb5-user libsasl2-modules-gssapi-mit | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp libsasl2-modules-sql
The following NEW packages will be installed:
  bash-completion ca-certificates curl krb5-locales libbrotli1 libcom-err2 libcurl4t64 libffi8 libgnutls30t64 libgssapi-krb5-2 libk5crypto3 libkeyutils1
  libkrb5-3 libkrb5support0 libldap-common libldap2 libnghttp2-14 libnghttp3-9 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules libsasl2-modules-db
  libssh2-1t64 libtasn1-6 openssl publicsuffix
0 upgraded, 28 newly installed, 0 to remove and 0 not upgraded.
Need to get 6831 kB of archives.
After this operation, 18.7 MB of additional disk space will be used.
Get:1 http://deb.debian.org/debian trixie/main amd64 bash-completion all 1:2.16.0-7 [319 kB]
Get:2 http://deb.debian.org/debian-security trixie-security/main amd64 openssl amd64 3.5.10-1~deb13u1 [1524 kB]
Get:3 http://deb.debian.org/debian trixie/main amd64 ca-certificates all 20250419+deb13u1 [161 kB]
Get:4 http://deb.debian.org/debian-security trixie-security/main amd64 krb5-locales all 1.21.3-5+deb13u2 [102 kB]
Get:5 http://deb.debian.org/debian trixie/main amd64 libbrotli1 amd64 1.1.0-2+deb13u1 [304 kB]
Get:6 http://deb.debian.org/debian-security trixie-security/main amd64 libkrb5support0 amd64 1.21.3-5+deb13u2 [34.0 kB]
Get:7 http://deb.debian.org/debian trixie/main amd64 libcom-err2 amd64 1.47.2-3+b12 [25.0 kB]
Get:8 http://deb.debian.org/debian-security trixie-security/main amd64 libk5crypto3 amd64 1.21.3-5+deb13u2 [82.0 kB]
Get:9 http://deb.debian.org/debian trixie/main amd64 libkeyutils1 amd64 1.6.3-6 [9456 B]
Get:10 http://deb.debian.org/debian-security trixie-security/main amd64 libkrb5-3 amd64 1.21.3-5+deb13u2 [328 kB]
Get:11 http://deb.debian.org/debian-security trixie-security/main amd64 libgssapi-krb5-2 amd64 1.21.3-5+deb13u2 [139 kB]
Get:12 http://deb.debian.org/debian trixie/main amd64 libsasl2-modules-db amd64 2.1.28+dfsg1-9 [19.8 kB]
Get:13 http://deb.debian.org/debian trixie/main amd64 libsasl2-2 amd64 2.1.28+dfsg1-9 [57.5 kB]
Get:14 http://deb.debian.org/debian trixie/main amd64 libldap2 amd64 2.6.10+dfsg-1 [194 kB]
Get:15 http://deb.debian.org/debian trixie/main amd64 libnghttp2-14 amd64 1.64.0-1.1+deb13u2 [75.4 kB]
Get:16 http://deb.debian.org/debian trixie/main amd64 libnghttp3-9 amd64 1.8.0-1 [67.7 kB]
Get:17 http://deb.debian.org/debian trixie/main amd64 libpsl5t64 amd64 0.21.2-1.1+b1 [57.2 kB]
Get:18 http://deb.debian.org/debian trixie/main amd64 libffi8 amd64 3.4.8-2 [24.1 kB]
Get:19 http://deb.debian.org/debian trixie/main amd64 libp11-kit0 amd64 0.25.5-3 [425 kB]
Get:20 http://deb.debian.org/debian trixie/main amd64 libtasn1-6 amd64 4.20.0-2+deb13u1 [50.1 kB]
Get:21 http://deb.debian.org/debian trixie/main amd64 libgnutls30t64 amd64 3.8.9-3+deb13u4 [1469 kB]
Get:22 http://deb.debian.org/debian trixie/main amd64 librtmp1 amd64 2.4+20151223.gitfa8646d.1-2+b5 [58.8 kB]
Get:23 http://deb.debian.org/debian trixie/main amd64 libssh2-1t64 amd64 1.11.1-1+deb13u2 [245 kB]
Get:24 http://deb.debian.org/debian trixie/main amd64 libcurl4t64 amd64 8.14.1-2+deb13u7 [392 kB]
Get:25 http://deb.debian.org/debian trixie/main amd64 curl amd64 8.14.1-2+deb13u7 [270 kB]
Get:26 http://deb.debian.org/debian trixie/main amd64 libldap-common all 2.6.10+dfsg-1 [35.1 kB]
Get:27 http://deb.debian.org/debian trixie/main amd64 libsasl2-modules amd64 2.1.28+dfsg1-9 [66.7 kB]
Get:28 http://deb.debian.org/debian trixie/main amd64 publicsuffix all 20250328.1952-0.1 [296 kB]
Fetched 6831 kB in 15s (445 kB/s)
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79, <STDIN> line 28.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8, <STDIN> line 28.)
debconf: falling back to frontend: Teletype
Preconfiguring packages ...
Selecting previously unselected package bash-completion.
(Reading database ... 5008 files and directories currently installed.)
Preparing to unpack .../00-bash-completion_1%3a2.16.0-7_all.deb ...
Unpacking bash-completion (1:2.16.0-7) ...
Selecting previously unselected package openssl.
Preparing to unpack .../01-openssl_3.5.10-1~deb13u1_amd64.deb ...
Unpacking openssl (3.5.10-1~deb13u1) ...
Selecting previously unselected package ca-certificates.
Preparing to unpack .../02-ca-certificates_20250419+deb13u1_all.deb ...
Unpacking ca-certificates (20250419+deb13u1) ...
Selecting previously unselected package krb5-locales.
Preparing to unpack .../03-krb5-locales_1.21.3-5+deb13u2_all.deb ...
Unpacking krb5-locales (1.21.3-5+deb13u2) ...
Selecting previously unselected package libbrotli1:amd64.
Preparing to unpack .../04-libbrotli1_1.1.0-2+deb13u1_amd64.deb ...
Unpacking libbrotli1:amd64 (1.1.0-2+deb13u1) ...
Selecting previously unselected package libkrb5support0:amd64.
Preparing to unpack .../05-libkrb5support0_1.21.3-5+deb13u2_amd64.deb ...
Unpacking libkrb5support0:amd64 (1.21.3-5+deb13u2) ...
Selecting previously unselected package libcom-err2:amd64.
Preparing to unpack .../06-libcom-err2_1.47.2-3+b12_amd64.deb ...
Unpacking libcom-err2:amd64 (1.47.2-3+b12) ...
Selecting previously unselected package libk5crypto3:amd64.
Preparing to unpack .../07-libk5crypto3_1.21.3-5+deb13u2_amd64.deb ...
Unpacking libk5crypto3:amd64 (1.21.3-5+deb13u2) ...
Selecting previously unselected package libkeyutils1:amd64.
Preparing to unpack .../08-libkeyutils1_1.6.3-6_amd64.deb ...
Unpacking libkeyutils1:amd64 (1.6.3-6) ...
Selecting previously unselected package libkrb5-3:amd64.
Preparing to unpack .../09-libkrb5-3_1.21.3-5+deb13u2_amd64.deb ...
Unpacking libkrb5-3:amd64 (1.21.3-5+deb13u2) ...
Selecting previously unselected package libgssapi-krb5-2:amd64.
Preparing to unpack .../10-libgssapi-krb5-2_1.21.3-5+deb13u2_amd64.deb ...
Unpacking libgssapi-krb5-2:amd64 (1.21.3-5+deb13u2) ...
Selecting previously unselected package libsasl2-modules-db:amd64.
Preparing to unpack .../11-libsasl2-modules-db_2.1.28+dfsg1-9_amd64.deb ...
Unpacking libsasl2-modules-db:amd64 (2.1.28+dfsg1-9) ...
Selecting previously unselected package libsasl2-2:amd64.
Preparing to unpack .../12-libsasl2-2_2.1.28+dfsg1-9_amd64.deb ...
Unpacking libsasl2-2:amd64 (2.1.28+dfsg1-9) ...
Selecting previously unselected package libldap2:amd64.
Preparing to unpack .../13-libldap2_2.6.10+dfsg-1_amd64.deb ...
Unpacking libldap2:amd64 (2.6.10+dfsg-1) ...
Selecting previously unselected package libnghttp2-14:amd64.
Preparing to unpack .../14-libnghttp2-14_1.64.0-1.1+deb13u2_amd64.deb ...
Unpacking libnghttp2-14:amd64 (1.64.0-1.1+deb13u2) ...
Selecting previously unselected package libnghttp3-9:amd64.
Preparing to unpack .../15-libnghttp3-9_1.8.0-1_amd64.deb ...
Unpacking libnghttp3-9:amd64 (1.8.0-1) ...
Selecting previously unselected package libpsl5t64:amd64.
Preparing to unpack .../16-libpsl5t64_0.21.2-1.1+b1_amd64.deb ...
Unpacking libpsl5t64:amd64 (0.21.2-1.1+b1) ...
Selecting previously unselected package libffi8:amd64.
Preparing to unpack .../17-libffi8_3.4.8-2_amd64.deb ...
Unpacking libffi8:amd64 (3.4.8-2) ...
Selecting previously unselected package libp11-kit0:amd64.
Preparing to unpack .../18-libp11-kit0_0.25.5-3_amd64.deb ...
Unpacking libp11-kit0:amd64 (0.25.5-3) ...
Selecting previously unselected package libtasn1-6:amd64.
Preparing to unpack .../19-libtasn1-6_4.20.0-2+deb13u1_amd64.deb ...
Unpacking libtasn1-6:amd64 (4.20.0-2+deb13u1) ...
Selecting previously unselected package libgnutls30t64:amd64.
Preparing to unpack .../20-libgnutls30t64_3.8.9-3+deb13u4_amd64.deb ...
Unpacking libgnutls30t64:amd64 (3.8.9-3+deb13u4) ...
Selecting previously unselected package librtmp1:amd64.
Preparing to unpack .../21-librtmp1_2.4+20151223.gitfa8646d.1-2+b5_amd64.deb ...
Unpacking librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2+b5) ...
Selecting previously unselected package libssh2-1t64:amd64.
Preparing to unpack .../22-libssh2-1t64_1.11.1-1+deb13u2_amd64.deb ...
Unpacking libssh2-1t64:amd64 (1.11.1-1+deb13u2) ...
Selecting previously unselected package libcurl4t64:amd64.
Preparing to unpack .../23-libcurl4t64_8.14.1-2+deb13u7_amd64.deb ...
Unpacking libcurl4t64:amd64 (8.14.1-2+deb13u7) ...
Selecting previously unselected package curl.
Preparing to unpack .../24-curl_8.14.1-2+deb13u7_amd64.deb ...
Unpacking curl (8.14.1-2+deb13u7) ...
Selecting previously unselected package libldap-common.
Preparing to unpack .../25-libldap-common_2.6.10+dfsg-1_all.deb ...
Unpacking libldap-common (2.6.10+dfsg-1) ...
Selecting previously unselected package libsasl2-modules:amd64.
Preparing to unpack .../26-libsasl2-modules_2.1.28+dfsg1-9_amd64.deb ...
Unpacking libsasl2-modules:amd64 (2.1.28+dfsg1-9) ...
Selecting previously unselected package publicsuffix.
Preparing to unpack .../27-publicsuffix_20250328.1952-0.1_all.deb ...
Unpacking publicsuffix (20250328.1952-0.1) ...
Setting up libkeyutils1:amd64 (1.6.3-6) ...
Setting up libbrotli1:amd64 (1.1.0-2+deb13u1) ...
Setting up libsasl2-modules:amd64 (2.1.28+dfsg1-9) ...
Setting up libpsl5t64:amd64 (0.21.2-1.1+b1) ...
Setting up libnghttp2-14:amd64 (1.64.0-1.1+deb13u2) ...
Setting up krb5-locales (1.21.3-5+deb13u2) ...
Setting up libcom-err2:amd64 (1.47.2-3+b12) ...
Setting up libldap-common (2.6.10+dfsg-1) ...
Setting up libkrb5support0:amd64 (1.21.3-5+deb13u2) ...
Setting up libsasl2-modules-db:amd64 (2.1.28+dfsg1-9) ...
Setting up bash-completion (1:2.16.0-7) ...
Setting up libk5crypto3:amd64 (1.21.3-5+deb13u2) ...
Setting up libsasl2-2:amd64 (2.1.28+dfsg1-9) ...
Setting up libnghttp3-9:amd64 (1.8.0-1) ...
Setting up libffi8:amd64 (3.4.8-2) ...
Setting up libtasn1-6:amd64 (4.20.0-2+deb13u1) ...
Setting up libkrb5-3:amd64 (1.21.3-5+deb13u2) ...
Setting up libssh2-1t64:amd64 (1.11.1-1+deb13u2) ...
Setting up openssl (3.5.10-1~deb13u1) ...
Setting up publicsuffix (20250328.1952-0.1) ...
Setting up libldap2:amd64 (2.6.10+dfsg-1) ...
Setting up ca-certificates (20250419+deb13u1) ...
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)
debconf: falling back to frontend: Teletype
Updating certificates in /etc/ssl/certs...
148 added, 0 removed; done.
Setting up libp11-kit0:amd64 (0.25.5-3) ...
Setting up libgssapi-krb5-2:amd64 (1.21.3-5+deb13u2) ...
Setting up libgnutls30t64:amd64 (3.8.9-3+deb13u4) ...
Setting up librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2+b5) ...
Setting up libcurl4t64:amd64 (8.14.1-2+deb13u7) ...
Setting up curl (8.14.1-2+deb13u7) ...
Processing triggers for libc-bin (2.41-12+deb13u6) ...
Processing triggers for ca-certificates (20250419+deb13u1) ...
Updating certificates in /etc/ssl/certs...
0 added, 0 removed; done.
Running hooks in /etc/ca-certificates/update.d...
done.
[exit 0]
```

## `docker exec -it trdc apt-get install -y curl iputils-ping`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
The following additional packages will be installed:
  bash-completion ca-certificates krb5-locales libbrotli1 libcom-err2 libcurl4t64 libffi8 libgnutls30t64 libgssapi-krb5-2 libidn2-0 libk5crypto3 libkeyutils1
  libkrb5-3 libkrb5support0 libldap-common libldap2 libnghttp2-14 libnghttp3-9 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules libsasl2-modules-db
  libssh2-1t64 libtasn1-6 libunistring5 linux-sysctl-defaults openssl publicsuffix
Suggested packages:
  gnutls-bin krb5-doc krb5-user libsasl2-modules-gssapi-mit | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp libsasl2-modules-sql
The following NEW packages will be installed:
  bash-completion ca-certificates curl iputils-ping krb5-locales libbrotli1 libcom-err2 libcurl4t64 libffi8 libgnutls30t64 libgssapi-krb5-2 libidn2-0
  libk5crypto3 libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2 libnghttp2-14 libnghttp3-9 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2
  libsasl2-modules libsasl2-modules-db libssh2-1t64 libtasn1-6 libunistring5 linux-sysctl-defaults openssl publicsuffix
0 upgraded, 32 newly installed, 0 to remove and 0 not upgraded.
Need to get 7474 kB of archives.
After this operation, 21.5 MB of additional disk space will be used.
Get:1 http://deb.debian.org/debian trixie/main amd64 libunistring5 amd64 1.3-2 [477 kB]
Get:2 http://deb.debian.org/debian trixie/main amd64 libidn2-0 amd64 2.3.8-2 [109 kB]
Get:3 http://deb.debian.org/debian trixie/main amd64 iputils-ping amd64 3:20240905-3 [51.2 kB]
Get:4 http://deb.debian.org/debian trixie/main amd64 linux-sysctl-defaults all 4.12.1 [5724 B]
Get:5 http://deb.debian.org/debian trixie/main amd64 bash-completion all 1:2.16.0-7 [319 kB]
Get:6 http://deb.debian.org/debian-security trixie-security/main amd64 openssl amd64 3.5.10-1~deb13u1 [1524 kB]
Get:7 http://deb.debian.org/debian trixie/main amd64 ca-certificates all 20250419+deb13u1 [161 kB]
Get:8 http://deb.debian.org/debian-security trixie-security/main amd64 krb5-locales all 1.21.3-5+deb13u2 [102 kB]
Get:9 http://deb.debian.org/debian trixie/main amd64 libbrotli1 amd64 1.1.0-2+deb13u1 [304 kB]
Get:10 http://deb.debian.org/debian-security trixie-security/main amd64 libkrb5support0 amd64 1.21.3-5+deb13u2 [34.0 kB]
Get:11 http://deb.debian.org/debian trixie/main amd64 libcom-err2 amd64 1.47.2-3+b12 [25.0 kB]
Get:12 http://deb.debian.org/debian-security trixie-security/main amd64 libk5crypto3 amd64 1.21.3-5+deb13u2 [82.0 kB]
Get:13 http://deb.debian.org/debian trixie/main amd64 libkeyutils1 amd64 1.6.3-6 [9456 B]
Get:14 http://deb.debian.org/debian-security trixie-security/main amd64 libkrb5-3 amd64 1.21.3-5+deb13u2 [328 kB]
Get:15 http://deb.debian.org/debian-security trixie-security/main amd64 libgssapi-krb5-2 amd64 1.21.3-5+deb13u2 [139 kB]
Get:16 http://deb.debian.org/debian trixie/main amd64 libsasl2-modules-db amd64 2.1.28+dfsg1-9 [19.8 kB]
Get:17 http://deb.debian.org/debian trixie/main amd64 libsasl2-2 amd64 2.1.28+dfsg1-9 [57.5 kB]
Get:18 http://deb.debian.org/debian trixie/main amd64 libldap2 amd64 2.6.10+dfsg-1 [194 kB]
Get:19 http://deb.debian.org/debian trixie/main amd64 libnghttp2-14 amd64 1.64.0-1.1+deb13u2 [75.4 kB]
Get:20 http://deb.debian.org/debian trixie/main amd64 libnghttp3-9 amd64 1.8.0-1 [67.7 kB]
Get:21 http://deb.debian.org/debian trixie/main amd64 libpsl5t64 amd64 0.21.2-1.1+b1 [57.2 kB]
Get:22 http://deb.debian.org/debian trixie/main amd64 libffi8 amd64 3.4.8-2 [24.1 kB]
Get:23 http://deb.debian.org/debian trixie/main amd64 libp11-kit0 amd64 0.25.5-3 [425 kB]
Get:24 http://deb.debian.org/debian trixie/main amd64 libtasn1-6 amd64 4.20.0-2+deb13u1 [50.1 kB]
Get:25 http://deb.debian.org/debian trixie/main amd64 libgnutls30t64 amd64 3.8.9-3+deb13u4 [1469 kB]
Get:26 http://deb.debian.org/debian trixie/main amd64 librtmp1 amd64 2.4+20151223.gitfa8646d.1-2+b5 [58.8 kB]
Get:27 http://deb.debian.org/debian trixie/main amd64 libssh2-1t64 amd64 1.11.1-1+deb13u2 [245 kB]
Get:28 http://deb.debian.org/debian trixie/main amd64 libcurl4t64 amd64 8.14.1-2+deb13u7 [392 kB]
Get:29 http://deb.debian.org/debian trixie/main amd64 curl amd64 8.14.1-2+deb13u7 [270 kB]
Get:30 http://deb.debian.org/debian trixie/main amd64 libldap-common all 2.6.10+dfsg-1 [35.1 kB]
Get:31 http://deb.debian.org/debian trixie/main amd64 libsasl2-modules amd64 2.1.28+dfsg1-9 [66.7 kB]
Get:32 http://deb.debian.org/debian trixie/main amd64 publicsuffix all 20250328.1952-0.1 [296 kB]
Fetched 7474 kB in 8s (918 kB/s)
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79, <STDIN> line 32.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8, <STDIN> line 32.)
debconf: falling back to frontend: Teletype
Extracting templates from packages: 100%
Preconfiguring packages ...
Selecting previously unselected package libunistring5:amd64.
(Reading database ... 4949 files and directories currently installed.)
Preparing to unpack .../00-libunistring5_1.3-2_amd64.deb ...
Unpacking libunistring5:amd64 (1.3-2) ...
Selecting previously unselected package libidn2-0:amd64.
Preparing to unpack .../01-libidn2-0_2.3.8-2_amd64.deb ...
Unpacking libidn2-0:amd64 (2.3.8-2) ...
Selecting previously unselected package iputils-ping.
Preparing to unpack .../02-iputils-ping_3%3a20240905-3_amd64.deb ...
Unpacking iputils-ping (3:20240905-3) ...
Selecting previously unselected package linux-sysctl-defaults.
Preparing to unpack .../03-linux-sysctl-defaults_4.12.1_all.deb ...
Unpacking linux-sysctl-defaults (4.12.1) ...
Selecting previously unselected package bash-completion.
Preparing to unpack .../04-bash-completion_1%3a2.16.0-7_all.deb ...
Unpacking bash-completion (1:2.16.0-7) ...
Selecting previously unselected package openssl.
Preparing to unpack .../05-openssl_3.5.10-1~deb13u1_amd64.deb ...
Unpacking openssl (3.5.10-1~deb13u1) ...
Selecting previously unselected package ca-certificates.
Preparing to unpack .../06-ca-certificates_20250419+deb13u1_all.deb ...
Unpacking ca-certificates (20250419+deb13u1) ...
Selecting previously unselected package krb5-locales.
Preparing to unpack .../07-krb5-locales_1.21.3-5+deb13u2_all.deb ...
Unpacking krb5-locales (1.21.3-5+deb13u2) ...
Selecting previously unselected package libbrotli1:amd64.
Preparing to unpack .../08-libbrotli1_1.1.0-2+deb13u1_amd64.deb ...
Unpacking libbrotli1:amd64 (1.1.0-2+deb13u1) ...
Selecting previously unselected package libkrb5support0:amd64.
Preparing to unpack .../09-libkrb5support0_1.21.3-5+deb13u2_amd64.deb ...
Unpacking libkrb5support0:amd64 (1.21.3-5+deb13u2) ...
Selecting previously unselected package libcom-err2:amd64.
Preparing to unpack .../10-libcom-err2_1.47.2-3+b12_amd64.deb ...
Unpacking libcom-err2:amd64 (1.47.2-3+b12) ...
Selecting previously unselected package libk5crypto3:amd64.
Preparing to unpack .../11-libk5crypto3_1.21.3-5+deb13u2_amd64.deb ...
Unpacking libk5crypto3:amd64 (1.21.3-5+deb13u2) ...
Selecting previously unselected package libkeyutils1:amd64.
Preparing to unpack .../12-libkeyutils1_1.6.3-6_amd64.deb ...
Unpacking libkeyutils1:amd64 (1.6.3-6) ...
Selecting previously unselected package libkrb5-3:amd64.
Preparing to unpack .../13-libkrb5-3_1.21.3-5+deb13u2_amd64.deb ...
Unpacking libkrb5-3:amd64 (1.21.3-5+deb13u2) ...
Selecting previously unselected package libgssapi-krb5-2:amd64.
Preparing to unpack .../14-libgssapi-krb5-2_1.21.3-5+deb13u2_amd64.deb ...
Unpacking libgssapi-krb5-2:amd64 (1.21.3-5+deb13u2) ...
Selecting previously unselected package libsasl2-modules-db:amd64.
Preparing to unpack .../15-libsasl2-modules-db_2.1.28+dfsg1-9_amd64.deb ...
Unpacking libsasl2-modules-db:amd64 (2.1.28+dfsg1-9) ...
Selecting previously unselected package libsasl2-2:amd64.
Preparing to unpack .../16-libsasl2-2_2.1.28+dfsg1-9_amd64.deb ...
Unpacking libsasl2-2:amd64 (2.1.28+dfsg1-9) ...
Selecting previously unselected package libldap2:amd64.
Preparing to unpack .../17-libldap2_2.6.10+dfsg-1_amd64.deb ...
Unpacking libldap2:amd64 (2.6.10+dfsg-1) ...
Selecting previously unselected package libnghttp2-14:amd64.
Preparing to unpack .../18-libnghttp2-14_1.64.0-1.1+deb13u2_amd64.deb ...
Unpacking libnghttp2-14:amd64 (1.64.0-1.1+deb13u2) ...
Selecting previously unselected package libnghttp3-9:amd64.
Preparing to unpack .../19-libnghttp3-9_1.8.0-1_amd64.deb ...
Unpacking libnghttp3-9:amd64 (1.8.0-1) ...
Selecting previously unselected package libpsl5t64:amd64.
Preparing to unpack .../20-libpsl5t64_0.21.2-1.1+b1_amd64.deb ...
Unpacking libpsl5t64:amd64 (0.21.2-1.1+b1) ...
Selecting previously unselected package libffi8:amd64.
Preparing to unpack .../21-libffi8_3.4.8-2_amd64.deb ...
Unpacking libffi8:amd64 (3.4.8-2) ...
Selecting previously unselected package libp11-kit0:amd64.
Preparing to unpack .../22-libp11-kit0_0.25.5-3_amd64.deb ...
Unpacking libp11-kit0:amd64 (0.25.5-3) ...
Selecting previously unselected package libtasn1-6:amd64.
Preparing to unpack .../23-libtasn1-6_4.20.0-2+deb13u1_amd64.deb ...
Unpacking libtasn1-6:amd64 (4.20.0-2+deb13u1) ...
Selecting previously unselected package libgnutls30t64:amd64.
Preparing to unpack .../24-libgnutls30t64_3.8.9-3+deb13u4_amd64.deb ...
Unpacking libgnutls30t64:amd64 (3.8.9-3+deb13u4) ...
Selecting previously unselected package librtmp1:amd64.
Preparing to unpack .../25-librtmp1_2.4+20151223.gitfa8646d.1-2+b5_amd64.deb ...
Unpacking librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2+b5) ...
Selecting previously unselected package libssh2-1t64:amd64.
Preparing to unpack .../26-libssh2-1t64_1.11.1-1+deb13u2_amd64.deb ...
Unpacking libssh2-1t64:amd64 (1.11.1-1+deb13u2) ...
Selecting previously unselected package libcurl4t64:amd64.
Preparing to unpack .../27-libcurl4t64_8.14.1-2+deb13u7_amd64.deb ...
Unpacking libcurl4t64:amd64 (8.14.1-2+deb13u7) ...
Selecting previously unselected package curl.
Preparing to unpack .../28-curl_8.14.1-2+deb13u7_amd64.deb ...
Unpacking curl (8.14.1-2+deb13u7) ...
Selecting previously unselected package libldap-common.
Preparing to unpack .../29-libldap-common_2.6.10+dfsg-1_all.deb ...
Unpacking libldap-common (2.6.10+dfsg-1) ...
Selecting previously unselected package libsasl2-modules:amd64.
Preparing to unpack .../30-libsasl2-modules_2.1.28+dfsg1-9_amd64.deb ...
Unpacking libsasl2-modules:amd64 (2.1.28+dfsg1-9) ...
Selecting previously unselected package publicsuffix.
Preparing to unpack .../31-publicsuffix_20250328.1952-0.1_all.deb ...
Unpacking publicsuffix (20250328.1952-0.1) ...
Setting up libkeyutils1:amd64 (1.6.3-6) ...
Setting up libbrotli1:amd64 (1.1.0-2+deb13u1) ...
Setting up libsasl2-modules:amd64 (2.1.28+dfsg1-9) ...
Setting up libnghttp2-14:amd64 (1.64.0-1.1+deb13u2) ...
Setting up krb5-locales (1.21.3-5+deb13u2) ...
Setting up libcom-err2:amd64 (1.47.2-3+b12) ...
Setting up libldap-common (2.6.10+dfsg-1) ...
Setting up libkrb5support0:amd64 (1.21.3-5+deb13u2) ...
Setting up libsasl2-modules-db:amd64 (2.1.28+dfsg1-9) ...
Setting up linux-sysctl-defaults (4.12.1) ...
Setting up bash-completion (1:2.16.0-7) ...
Setting up libunistring5:amd64 (1.3-2) ...
Setting up libk5crypto3:amd64 (1.21.3-5+deb13u2) ...
Setting up libsasl2-2:amd64 (2.1.28+dfsg1-9) ...
Setting up libnghttp3-9:amd64 (1.8.0-1) ...
Setting up libffi8:amd64 (3.4.8-2) ...
Setting up libtasn1-6:amd64 (4.20.0-2+deb13u1) ...
Setting up libkrb5-3:amd64 (1.21.3-5+deb13u2) ...
Setting up libssh2-1t64:amd64 (1.11.1-1+deb13u2) ...
Setting up openssl (3.5.10-1~deb13u1) ...
Setting up publicsuffix (20250328.1952-0.1) ...
Setting up libldap2:amd64 (2.6.10+dfsg-1) ...
Setting up libidn2-0:amd64 (2.3.8-2) ...
Setting up ca-certificates (20250419+deb13u1) ...
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)
debconf: falling back to frontend: Teletype
Updating certificates in /etc/ssl/certs...
148 added, 0 removed; done.
Setting up libp11-kit0:amd64 (0.25.5-3) ...
Setting up libgssapi-krb5-2:amd64 (1.21.3-5+deb13u2) ...
Setting up iputils-ping (3:20240905-3) ...
Setting up libgnutls30t64:amd64 (3.8.9-3+deb13u4) ...
Setting up libpsl5t64:amd64 (0.21.2-1.1+b1) ...
Setting up librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2+b5) ...
Setting up libcurl4t64:amd64 (8.14.1-2+deb13u7) ...
Setting up curl (8.14.1-2+deb13u7) ...
Processing triggers for libc-bin (2.41-12+deb13u6) ...
Processing triggers for ca-certificates (20250419+deb13u1) ...
Updating certificates in /etc/ssl/certs...
0 added, 0 removed; done.
Running hooks in /etc/ca-certificates/update.d...
done.
[exit 0]
```

## `docker exec trdd apt-get install -y curl iputils-ping`

```text
Reading package lists...
Building dependency tree...
Reading state information...
The following additional packages will be installed:
  bash-completion ca-certificates krb5-locales libbrotli1 libcom-err2
  libcurl4t64 libffi8 libgnutls30t64 libgssapi-krb5-2 libidn2-0 libk5crypto3
  libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2 libnghttp2-14
  libnghttp3-9 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules
  libsasl2-modules-db libssh2-1t64 libtasn1-6 libunistring5
  linux-sysctl-defaults openssl publicsuffix
Suggested packages:
  gnutls-bin krb5-doc krb5-user libsasl2-modules-gssapi-mit
  | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp
  libsasl2-modules-sql
The following NEW packages will be installed:
  bash-completion ca-certificates curl iputils-ping krb5-locales libbrotli1
  libcom-err2 libcurl4t64 libffi8 libgnutls30t64 libgssapi-krb5-2 libidn2-0
  libk5crypto3 libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2
  libnghttp2-14 libnghttp3-9 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2
  libsasl2-modules libsasl2-modules-db libssh2-1t64 libtasn1-6 libunistring5
  linux-sysctl-defaults openssl publicsuffix
0 upgraded, 32 newly installed, 0 to remove and 0 not upgraded.
Need to get 7474 kB of archives.
After this operation, 21.5 MB of additional disk space will be used.
Get:1 http://deb.debian.org/debian trixie/main amd64 libunistring5 amd64 1.3-2 [477 kB]
Get:2 http://deb.debian.org/debian trixie/main amd64 libidn2-0 amd64 2.3.8-2 [109 kB]
Get:3 http://deb.debian.org/debian trixie/main amd64 iputils-ping amd64 3:20240905-3 [51.2 kB]
Get:4 http://deb.debian.org/debian trixie/main amd64 linux-sysctl-defaults all 4.12.1 [5724 B]
Get:5 http://deb.debian.org/debian trixie/main amd64 bash-completion all 1:2.16.0-7 [319 kB]
Get:6 http://deb.debian.org/debian-security trixie-security/main amd64 openssl amd64 3.5.10-1~deb13u1 [1524 kB]
Get:7 http://deb.debian.org/debian trixie/main amd64 ca-certificates all 20250419+deb13u1 [161 kB]
Get:8 http://deb.debian.org/debian-security trixie-security/main amd64 krb5-locales all 1.21.3-5+deb13u2 [102 kB]
Get:9 http://deb.debian.org/debian trixie/main amd64 libbrotli1 amd64 1.1.0-2+deb13u1 [304 kB]
Get:10 http://deb.debian.org/debian-security trixie-security/main amd64 libkrb5support0 amd64 1.21.3-5+deb13u2 [34.0 kB]
Get:11 http://deb.debian.org/debian trixie/main amd64 libcom-err2 amd64 1.47.2-3+b12 [25.0 kB]
Get:12 http://deb.debian.org/debian-security trixie-security/main amd64 libk5crypto3 amd64 1.21.3-5+deb13u2 [82.0 kB]
Get:13 http://deb.debian.org/debian trixie/main amd64 libkeyutils1 amd64 1.6.3-6 [9456 B]
Get:14 http://deb.debian.org/debian-security trixie-security/main amd64 libkrb5-3 amd64 1.21.3-5+deb13u2 [328 kB]
Get:15 http://deb.debian.org/debian-security trixie-security/main amd64 libgssapi-krb5-2 amd64 1.21.3-5+deb13u2 [139 kB]
Get:16 http://deb.debian.org/debian trixie/main amd64 libsasl2-modules-db amd64 2.1.28+dfsg1-9 [19.8 kB]
Get:17 http://deb.debian.org/debian trixie/main amd64 libsasl2-2 amd64 2.1.28+dfsg1-9 [57.5 kB]
Get:18 http://deb.debian.org/debian trixie/main amd64 libldap2 amd64 2.6.10+dfsg-1 [194 kB]
Get:19 http://deb.debian.org/debian trixie/main amd64 libnghttp2-14 amd64 1.64.0-1.1+deb13u2 [75.4 kB]
Get:20 http://deb.debian.org/debian trixie/main amd64 libnghttp3-9 amd64 1.8.0-1 [67.7 kB]
Get:21 http://deb.debian.org/debian trixie/main amd64 libpsl5t64 amd64 0.21.2-1.1+b1 [57.2 kB]
Get:22 http://deb.debian.org/debian trixie/main amd64 libffi8 amd64 3.4.8-2 [24.1 kB]
Get:23 http://deb.debian.org/debian trixie/main amd64 libp11-kit0 amd64 0.25.5-3 [425 kB]
Get:24 http://deb.debian.org/debian trixie/main amd64 libtasn1-6 amd64 4.20.0-2+deb13u1 [50.1 kB]
Get:25 http://deb.debian.org/debian trixie/main amd64 libgnutls30t64 amd64 3.8.9-3+deb13u4 [1469 kB]
Get:26 http://deb.debian.org/debian trixie/main amd64 librtmp1 amd64 2.4+20151223.gitfa8646d.1-2+b5 [58.8 kB]
Get:27 http://deb.debian.org/debian trixie/main amd64 libssh2-1t64 amd64 1.11.1-1+deb13u2 [245 kB]
Get:28 http://deb.debian.org/debian trixie/main amd64 libcurl4t64 amd64 8.14.1-2+deb13u7 [392 kB]
Get:29 http://deb.debian.org/debian trixie/main amd64 curl amd64 8.14.1-2+deb13u7 [270 kB]
Get:30 http://deb.debian.org/debian trixie/main amd64 libldap-common all 2.6.10+dfsg-1 [35.1 kB]
Get:31 http://deb.debian.org/debian trixie/main amd64 libsasl2-modules amd64 2.1.28+dfsg1-9 [66.7 kB]
Get:32 http://deb.debian.org/debian trixie/main amd64 publicsuffix all 20250328.1952-0.1 [296 kB]
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8, <STDIN> line 32.)
debconf: falling back to frontend: Teletype
debconf: unable to initialize frontend: Teletype
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Noninteractive
Preconfiguring packages ...
Fetched 7474 kB in 24s (309 kB/s)
Selecting previously unselected package libunistring5:amd64.
(Reading database ... 4949 files and directories currently installed.)
Preparing to unpack .../00-libunistring5_1.3-2_amd64.deb ...
Unpacking libunistring5:amd64 (1.3-2) ...
Selecting previously unselected package libidn2-0:amd64.
Preparing to unpack .../01-libidn2-0_2.3.8-2_amd64.deb ...
Unpacking libidn2-0:amd64 (2.3.8-2) ...
Selecting previously unselected package iputils-ping.
Preparing to unpack .../02-iputils-ping_3%3a20240905-3_amd64.deb ...
Unpacking iputils-ping (3:20240905-3) ...
Selecting previously unselected package linux-sysctl-defaults.
Preparing to unpack .../03-linux-sysctl-defaults_4.12.1_all.deb ...
Unpacking linux-sysctl-defaults (4.12.1) ...
Selecting previously unselected package bash-completion.
Preparing to unpack .../04-bash-completion_1%3a2.16.0-7_all.deb ...
Unpacking bash-completion (1:2.16.0-7) ...
Selecting previously unselected package openssl.
Preparing to unpack .../05-openssl_3.5.10-1~deb13u1_amd64.deb ...
Unpacking openssl (3.5.10-1~deb13u1) ...
Selecting previously unselected package ca-certificates.
Preparing to unpack .../06-ca-certificates_20250419+deb13u1_all.deb ...
Unpacking ca-certificates (20250419+deb13u1) ...
Selecting previously unselected package krb5-locales.
Preparing to unpack .../07-krb5-locales_1.21.3-5+deb13u2_all.deb ...
Unpacking krb5-locales (1.21.3-5+deb13u2) ...
Selecting previously unselected package libbrotli1:amd64.
Preparing to unpack .../08-libbrotli1_1.1.0-2+deb13u1_amd64.deb ...
Unpacking libbrotli1:amd64 (1.1.0-2+deb13u1) ...
Selecting previously unselected package libkrb5support0:amd64.
Preparing to unpack .../09-libkrb5support0_1.21.3-5+deb13u2_amd64.deb ...
Unpacking libkrb5support0:amd64 (1.21.3-5+deb13u2) ...
Selecting previously unselected package libcom-err2:amd64.
Preparing to unpack .../10-libcom-err2_1.47.2-3+b12_amd64.deb ...
Unpacking libcom-err2:amd64 (1.47.2-3+b12) ...
Selecting previously unselected package libk5crypto3:amd64.
Preparing to unpack .../11-libk5crypto3_1.21.3-5+deb13u2_amd64.deb ...
Unpacking libk5crypto3:amd64 (1.21.3-5+deb13u2) ...
Selecting previously unselected package libkeyutils1:amd64.
Preparing to unpack .../12-libkeyutils1_1.6.3-6_amd64.deb ...
Unpacking libkeyutils1:amd64 (1.6.3-6) ...
Selecting previously unselected package libkrb5-3:amd64.
Preparing to unpack .../13-libkrb5-3_1.21.3-5+deb13u2_amd64.deb ...
Unpacking libkrb5-3:amd64 (1.21.3-5+deb13u2) ...
Selecting previously unselected package libgssapi-krb5-2:amd64.
Preparing to unpack .../14-libgssapi-krb5-2_1.21.3-5+deb13u2_amd64.deb ...
Unpacking libgssapi-krb5-2:amd64 (1.21.3-5+deb13u2) ...
Selecting previously unselected package libsasl2-modules-db:amd64.
Preparing to unpack .../15-libsasl2-modules-db_2.1.28+dfsg1-9_amd64.deb ...
Unpacking libsasl2-modules-db:amd64 (2.1.28+dfsg1-9) ...
Selecting previously unselected package libsasl2-2:amd64.
Preparing to unpack .../16-libsasl2-2_2.1.28+dfsg1-9_amd64.deb ...
Unpacking libsasl2-2:amd64 (2.1.28+dfsg1-9) ...
Selecting previously unselected package libldap2:amd64.
Preparing to unpack .../17-libldap2_2.6.10+dfsg-1_amd64.deb ...
Unpacking libldap2:amd64 (2.6.10+dfsg-1) ...
Selecting previously unselected package libnghttp2-14:amd64.
Preparing to unpack .../18-libnghttp2-14_1.64.0-1.1+deb13u2_amd64.deb ...
Unpacking libnghttp2-14:amd64 (1.64.0-1.1+deb13u2) ...
Selecting previously unselected package libnghttp3-9:amd64.
Preparing to unpack .../19-libnghttp3-9_1.8.0-1_amd64.deb ...
Unpacking libnghttp3-9:amd64 (1.8.0-1) ...
Selecting previously unselected package libpsl5t64:amd64.
Preparing to unpack .../20-libpsl5t64_0.21.2-1.1+b1_amd64.deb ...
Unpacking libpsl5t64:amd64 (0.21.2-1.1+b1) ...
Selecting previously unselected package libffi8:amd64.
Preparing to unpack .../21-libffi8_3.4.8-2_amd64.deb ...
Unpacking libffi8:amd64 (3.4.8-2) ...
Selecting previously unselected package libp11-kit0:amd64.
Preparing to unpack .../22-libp11-kit0_0.25.5-3_amd64.deb ...
Unpacking libp11-kit0:amd64 (0.25.5-3) ...
Selecting previously unselected package libtasn1-6:amd64.
Preparing to unpack .../23-libtasn1-6_4.20.0-2+deb13u1_amd64.deb ...
Unpacking libtasn1-6:amd64 (4.20.0-2+deb13u1) ...
Selecting previously unselected package libgnutls30t64:amd64.
Preparing to unpack .../24-libgnutls30t64_3.8.9-3+deb13u4_amd64.deb ...
Unpacking libgnutls30t64:amd64 (3.8.9-3+deb13u4) ...
Selecting previously unselected package librtmp1:amd64.
Preparing to unpack .../25-librtmp1_2.4+20151223.gitfa8646d.1-2+b5_amd64.deb ...
Unpacking librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2+b5) ...
Selecting previously unselected package libssh2-1t64:amd64.
Preparing to unpack .../26-libssh2-1t64_1.11.1-1+deb13u2_amd64.deb ...
Unpacking libssh2-1t64:amd64 (1.11.1-1+deb13u2) ...
Selecting previously unselected package libcurl4t64:amd64.
Preparing to unpack .../27-libcurl4t64_8.14.1-2+deb13u7_amd64.deb ...
Unpacking libcurl4t64:amd64 (8.14.1-2+deb13u7) ...
Selecting previously unselected package curl.
Preparing to unpack .../28-curl_8.14.1-2+deb13u7_amd64.deb ...
Unpacking curl (8.14.1-2+deb13u7) ...
Selecting previously unselected package libldap-common.
Preparing to unpack .../29-libldap-common_2.6.10+dfsg-1_all.deb ...
Unpacking libldap-common (2.6.10+dfsg-1) ...
Selecting previously unselected package libsasl2-modules:amd64.
Preparing to unpack .../30-libsasl2-modules_2.1.28+dfsg1-9_amd64.deb ...
Unpacking libsasl2-modules:amd64 (2.1.28+dfsg1-9) ...
Selecting previously unselected package publicsuffix.
Preparing to unpack .../31-publicsuffix_20250328.1952-0.1_all.deb ...
Unpacking publicsuffix (20250328.1952-0.1) ...
Setting up libkeyutils1:amd64 (1.6.3-6) ...
Setting up libbrotli1:amd64 (1.1.0-2+deb13u1) ...
Setting up libsasl2-modules:amd64 (2.1.28+dfsg1-9) ...
Setting up libnghttp2-14:amd64 (1.64.0-1.1+deb13u2) ...
Setting up krb5-locales (1.21.3-5+deb13u2) ...
Setting up libcom-err2:amd64 (1.47.2-3+b12) ...
Setting up libldap-common (2.6.10+dfsg-1) ...
Setting up libkrb5support0:amd64 (1.21.3-5+deb13u2) ...
Setting up libsasl2-modules-db:amd64 (2.1.28+dfsg1-9) ...
Setting up linux-sysctl-defaults (4.12.1) ...
Setting up bash-completion (1:2.16.0-7) ...
Setting up libunistring5:amd64 (1.3-2) ...
Setting up libk5crypto3:amd64 (1.21.3-5+deb13u2) ...
Setting up libsasl2-2:amd64 (2.1.28+dfsg1-9) ...
Setting up libnghttp3-9:amd64 (1.8.0-1) ...
Setting up libffi8:amd64 (3.4.8-2) ...
Setting up libtasn1-6:amd64 (4.20.0-2+deb13u1) ...
Setting up libkrb5-3:amd64 (1.21.3-5+deb13u2) ...
Setting up libssh2-1t64:amd64 (1.11.1-1+deb13u2) ...
Setting up openssl (3.5.10-1~deb13u1) ...
Setting up publicsuffix (20250328.1952-0.1) ...
Setting up libldap2:amd64 (2.6.10+dfsg-1) ...
Setting up libidn2-0:amd64 (2.3.8-2) ...
Setting up ca-certificates (20250419+deb13u1) ...
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)
debconf: falling back to frontend: Teletype
debconf: unable to initialize frontend: Teletype
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Noninteractive
Updating certificates in /etc/ssl/certs...
148 added, 0 removed; done.
Setting up libp11-kit0:amd64 (0.25.5-3) ...
Setting up libgssapi-krb5-2:amd64 (1.21.3-5+deb13u2) ...
Setting up iputils-ping (3:20240905-3) ...
Setting up libgnutls30t64:amd64 (3.8.9-3+deb13u4) ...
Setting up libpsl5t64:amd64 (0.21.2-1.1+b1) ...
Setting up librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2+b5) ...
Setting up libcurl4t64:amd64 (8.14.1-2+deb13u7) ...
Setting up curl (8.14.1-2+deb13u7) ...
Processing triggers for libc-bin (2.41-12+deb13u6) ...
Processing triggers for ca-certificates (20250419+deb13u1) ...
Updating certificates in /etc/ssl/certs...
0 added, 0 removed; done.
Running hooks in /etc/ca-certificates/update.d...
done.
[exit 0]
```

## `docker exec trdd apt-get install -y curl iputils-ping`

```text
Reading package lists...
Building dependency tree...
Reading state information...
curl is already the newest version (8.14.1-2+deb13u7).
iputils-ping is already the newest version (3:20240905-3).
0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.
[exit 0]
```

## `docker exec apgd apt-get install -y curl`

```text
Reading package lists...
Building dependency tree...
Reading state information...
E: Unable to locate package curl
[exit 100]
```

## `docker exec apgd apt-get install -y iputils-ping`

```text
Reading package lists...
Building dependency tree...
Reading state information...
E: Unable to locate package iputils-ping
[exit 100]
```

## `docker exec apgd apt-get update`

```text
Get:1 http://deb.debian.org/debian trixie InRelease [140 kB]
Get:2 http://apt.postgresql.org/pub/repos/apt trixie-pgdg InRelease [241 kB]
Get:3 http://deb.debian.org/debian trixie-updates InRelease [47.3 kB]
Get:4 http://deb.debian.org/debian-security trixie-security InRelease [43.4 kB]
Get:5 http://deb.debian.org/debian trixie/main amd64 Packages [9,679 kB]
Get:6 http://apt.postgresql.org/pub/repos/apt trixie-pgdg/main amd64 Packages [1,344 kB]
Get:7 http://deb.debian.org/debian trixie-updates/main amd64 Packages [1,108 B]
Get:8 http://deb.debian.org/debian-security trixie-security/main amd64 Packages [328 kB]
Fetched 11.8 MB in 27s (444 kB/s)
Reading package lists...
[exit 0]
```

## `docker diff apgd`

```text
C /var
C /var/lib
C /var/lib/apt
C /var/lib/apt/lists
A /var/lib/apt/lists/auxfiles
A /var/lib/apt/lists/deb.debian.org_debian-security_dists_trixie-security_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/deb.debian.org_debian_dists_trixie_InRelease
A /var/lib/apt/lists/deb.debian.org_debian_dists_trixie_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/apt.postgresql.org_pub_repos_apt_dists_trixie-pgdg_InRelease
A /var/lib/apt/lists/apt.postgresql.org_pub_repos_apt_dists_trixie-pgdg_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/deb.debian.org_debian-security_dists_trixie-security_InRelease
A /var/lib/apt/lists/deb.debian.org_debian_dists_trixie-updates_InRelease
A /var/lib/apt/lists/deb.debian.org_debian_dists_trixie-updates_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/lock
A /var/lib/apt/lists/partial
[exit 0]
```

## `docker exec apgd apt-get update`

```text
Hit:1 http://deb.debian.org/debian trixie InRelease
Hit:2 http://apt.postgresql.org/pub/repos/apt trixie-pgdg InRelease
Hit:3 http://deb.debian.org/debian trixie-updates InRelease
Hit:4 http://deb.debian.org/debian-security trixie-security InRelease
Reading package lists...
[exit 0]
```

## `docker exec apgd apt-get install -y curl`

```text
Reading package lists...
Building dependency tree...
Reading state information...
The following additional packages will be installed:
  bash-completion ca-certificates libbrotli1 libcurl4t64 libnghttp2-14
  libnghttp3-9 libpsl5t64 librtmp1 libssh2-1t64 publicsuffix
The following NEW packages will be installed:
  bash-completion ca-certificates curl libbrotli1 libcurl4t64 libnghttp2-14
  libnghttp3-9 libpsl5t64 librtmp1 libssh2-1t64 publicsuffix
0 upgraded, 11 newly installed, 0 to remove and 0 not upgraded.
Need to get 2,246 kB of archives.
After this operation, 6,551 kB of additional disk space will be used.
Get:1 http://deb.debian.org/debian trixie/main amd64 bash-completion all 1:2.16.0-7 [319 kB]
Get:2 http://deb.debian.org/debian trixie/main amd64 ca-certificates all 20250419+deb13u1 [161 kB]
Get:3 http://deb.debian.org/debian trixie/main amd64 libbrotli1 amd64 1.1.0-2+deb13u1 [304 kB]
Get:4 http://deb.debian.org/debian trixie/main amd64 libnghttp2-14 amd64 1.64.0-1.1+deb13u2 [75.4 kB]
Get:5 http://deb.debian.org/debian trixie/main amd64 libnghttp3-9 amd64 1.8.0-1 [67.7 kB]
Get:6 http://deb.debian.org/debian trixie/main amd64 libpsl5t64 amd64 0.21.2-1.1+b1 [57.2 kB]
Get:7 http://deb.debian.org/debian trixie/main amd64 librtmp1 amd64 2.4+20151223.gitfa8646d.1-2+b5 [58.8 kB]
Get:8 http://deb.debian.org/debian trixie/main amd64 libssh2-1t64 amd64 1.11.1-1+deb13u2 [245 kB]
Get:9 http://deb.debian.org/debian trixie/main amd64 libcurl4t64 amd64 8.14.1-2+deb13u7 [392 kB]
Get:10 http://deb.debian.org/debian trixie/main amd64 curl amd64 8.14.1-2+deb13u7 [270 kB]
Get:11 http://deb.debian.org/debian trixie/main amd64 publicsuffix all 20250328.1952-0.1 [296 kB]
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Teletype
debconf: unable to initialize frontend: Teletype
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Noninteractive
Preconfiguring packages ...
Fetched 2,246 kB in 4s (529 kB/s)
Selecting previously unselected package bash-completion.
(Reading database ... 12565 files and directories currently installed.)
Preparing to unpack .../00-bash-completion_1%3a2.16.0-7_all.deb ...
Unpacking bash-completion (1:2.16.0-7) ...
Selecting previously unselected package ca-certificates.
Preparing to unpack .../01-ca-certificates_20250419+deb13u1_all.deb ...
Unpacking ca-certificates (20250419+deb13u1) ...
Selecting previously unselected package libbrotli1:amd64.
Preparing to unpack .../02-libbrotli1_1.1.0-2+deb13u1_amd64.deb ...
Unpacking libbrotli1:amd64 (1.1.0-2+deb13u1) ...
Selecting previously unselected package libnghttp2-14:amd64.
Preparing to unpack .../03-libnghttp2-14_1.64.0-1.1+deb13u2_amd64.deb ...
Unpacking libnghttp2-14:amd64 (1.64.0-1.1+deb13u2) ...
Selecting previously unselected package libnghttp3-9:amd64.
Preparing to unpack .../04-libnghttp3-9_1.8.0-1_amd64.deb ...
Unpacking libnghttp3-9:amd64 (1.8.0-1) ...
Selecting previously unselected package libpsl5t64:amd64.
Preparing to unpack .../05-libpsl5t64_0.21.2-1.1+b1_amd64.deb ...
Unpacking libpsl5t64:amd64 (0.21.2-1.1+b1) ...
Selecting previously unselected package librtmp1:amd64.
Preparing to unpack .../06-librtmp1_2.4+20151223.gitfa8646d.1-2+b5_amd64.deb ...
Unpacking librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2+b5) ...
Selecting previously unselected package libssh2-1t64:amd64.
Preparing to unpack .../07-libssh2-1t64_1.11.1-1+deb13u2_amd64.deb ...
Unpacking libssh2-1t64:amd64 (1.11.1-1+deb13u2) ...
Selecting previously unselected package libcurl4t64:amd64.
Preparing to unpack .../08-libcurl4t64_8.14.1-2+deb13u7_amd64.deb ...
Unpacking libcurl4t64:amd64 (8.14.1-2+deb13u7) ...
Selecting previously unselected package curl.
Preparing to unpack .../09-curl_8.14.1-2+deb13u7_amd64.deb ...
Unpacking curl (8.14.1-2+deb13u7) ...
Selecting previously unselected package publicsuffix.
Preparing to unpack .../10-publicsuffix_20250328.1952-0.1_all.deb ...
Unpacking publicsuffix (20250328.1952-0.1) ...
Setting up libbrotli1:amd64 (1.1.0-2+deb13u1) ...
Setting up libpsl5t64:amd64 (0.21.2-1.1+b1) ...
Setting up libnghttp2-14:amd64 (1.64.0-1.1+deb13u2) ...
Setting up ca-certificates (20250419+deb13u1) ...
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Teletype
debconf: unable to initialize frontend: Teletype
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Noninteractive
Updating certificates in /etc/ssl/certs...
148 added, 0 removed; done.
Setting up librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2+b5) ...
Setting up bash-completion (1:2.16.0-7) ...
Setting up libnghttp3-9:amd64 (1.8.0-1) ...
Setting up libssh2-1t64:amd64 (1.11.1-1+deb13u2) ...
Setting up publicsuffix (20250328.1952-0.1) ...
Setting up libcurl4t64:amd64 (8.14.1-2+deb13u7) ...
Setting up curl (8.14.1-2+deb13u7) ...
Processing triggers for libc-bin (2.41-12+deb13u6) ...
Processing triggers for ca-certificates (20250419+deb13u1) ...
Updating certificates in /etc/ssl/certs...
0 added, 0 removed; done.
Running hooks in /etc/ca-certificates/update.d...
done.
[exit 0]
```

## `docker exec apgd curl --version`

```text
curl 8.14.1 (x86_64-pc-linux-gnu) libcurl/8.14.1 OpenSSL/3.5.10 zlib/1.3.1 brotli/1.1.0 zstd/1.5.7 libidn2/2.3.8 libpsl/0.21.2 libssh2/1.11.1 nghttp2/1.64.0 nghttp3/1.8.0 librtmp/2.3 OpenLDAP/2.6.10
Release-Date: 2025-06-04, security patched: 8.14.1-2+deb13u7
Protocols: dict file ftp ftps gopher gophers http https imap imaps ipfs ipns ldap ldaps mqtt pop3 pop3s rtmp rtsp scp sftp smb smbs smtp smtps telnet tftp ws wss
Features: alt-svc AsynchDNS brotli GSS-API HSTS HTTP2 HTTP3 HTTPS-proxy IDN IPv6 Kerberos Largefile libz NTLM PSL SPNEGO SSL threadsafe TLS-SRP UnixSockets zstd
[exit 0]
```

## `docker exec apgd apt-get install -y curl`

```text
Reading package lists...
Building dependency tree...
Reading state information...
curl is already the newest version (8.14.1-2+deb13u7).
0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.
[exit 0]
```

## `docker exec apgd apt-get install -y iputils-ping`

```text
Reading package lists...
Building dependency tree...
Reading state information...
The following additional packages will be installed:
  linux-sysctl-defaults
The following NEW packages will be installed:
  iputils-ping linux-sysctl-defaults
0 upgraded, 2 newly installed, 0 to remove and 0 not upgraded.
Need to get 57.0 kB of archives.
After this operation, 211 kB of additional disk space will be used.
Get:1 http://deb.debian.org/debian trixie/main amd64 iputils-ping amd64 3:20240905-3 [51.2 kB]
Get:2 http://deb.debian.org/debian trixie/main amd64 linux-sysctl-defaults all 4.12.1 [5,724 B]
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Teletype
debconf: unable to initialize frontend: Teletype
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Noninteractive
Fetched 57.0 kB in 1s (52.1 kB/s)
Selecting previously unselected package iputils-ping.
(Reading database ... 13887 files and directories currently installed.)
Preparing to unpack .../iputils-ping_3%3a20240905-3_amd64.deb ...
Unpacking iputils-ping (3:20240905-3) ...
Selecting previously unselected package linux-sysctl-defaults.
Preparing to unpack .../linux-sysctl-defaults_4.12.1_all.deb ...
Unpacking linux-sysctl-defaults (4.12.1) ...
Setting up linux-sysctl-defaults (4.12.1) ...
Setting up iputils-ping (3:20240905-3) ...
Processing triggers for procps (2:4.0.4-9) ...
procps: Applying updated sysctl configuration
sysctl: permission denied on key "kernel.core_pattern"
sysctl: permission denied on key "kernel.sysrq"
sysctl: permission denied on key "kernel.core_uses_pid"
sysctl: permission denied on key "net.ipv4.conf.default.rp_filter"
sysctl: permission denied on key "net.ipv4.conf.eth0.rp_filter"
sysctl: permission denied on key "net.ipv4.conf.lo.rp_filter"
sysctl: permission denied on key "net.ipv4.conf.default.accept_source_route"
sysctl: permission denied on key "net.ipv4.conf.eth0.accept_source_route"
sysctl: permission denied on key "net.ipv4.conf.lo.accept_source_route"
sysctl: permission denied on key "net.ipv4.conf.default.promote_secondaries"
sysctl: permission denied on key "net.ipv4.conf.eth0.promote_secondaries"
sysctl: permission denied on key "net.ipv4.conf.lo.promote_secondaries"
sysctl: permission denied on key "net.ipv4.ping_group_range", ignoring
sysctl: permission denied on key "fs.protected_hardlinks"
sysctl: permission denied on key "fs.protected_symlinks"
sysctl: permission denied on key "fs.protected_regular"
sysctl: permission denied on key "fs.protected_fifos"
sysctl: permission denied on key "vm.max_map_count"
sysctl: permission denied on key "kernel.pid_max"
Processing triggers for systemd (257.13-1~deb13u1) ...
[exit 0]
```

## `docker exec apgd ping -c 2 localhost`

```text
PING localhost (::1) 56 data bytes
64 bytes from localhost (::1): icmp_seq=1 ttl=64 time=0.071 ms
64 bytes from localhost (::1): icmp_seq=2 ttl=64 time=0.093 ms

--- localhost ping statistics ---
2 packets transmitted, 2 received, 0% packet loss, time 1076ms
rtt min/avg/max/mdev = 0.071/0.082/0.093/0.011 ms
[exit 0]
```

## `docker exec apgd ping -c 1 nosuchhost`

```text
ping: nosuchhost: Name or service not known
[exit 2]
```

## `docker exec apgd ping -V`

```text
ping from iputils 20240905
libcap: yes, IDN: yes, NLS: no, error.h: yes, getrandom(): yes, __fpending(): yes
[exit 0]
```

## `docker exec apgd which ping curl`

```text
/usr/bin/ping
/usr/bin/curl
[exit 0]
```

## `docker exec apgdb apt-get install -y iputils-ping`

```text
Reading package lists...
Building dependency tree...
Reading state information...
The following additional packages will be installed:
  linux-sysctl-defaults
The following NEW packages will be installed:
  iputils-ping linux-sysctl-defaults
0 upgraded, 2 newly installed, 0 to remove and 0 not upgraded.
Need to get 57.0 kB of archives.
After this operation, 211 kB of additional disk space will be used.
Get:1 http://deb.debian.org/debian trixie/main amd64 iputils-ping amd64 3:20240905-3 [51.2 kB]
Get:2 http://deb.debian.org/debian trixie/main amd64 linux-sysctl-defaults all 4.12.1 [5,724 B]
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Teletype
debconf: unable to initialize frontend: Teletype
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Noninteractive
Fetched 57.0 kB in 1s (59.7 kB/s)
Selecting previously unselected package iputils-ping.
(Reading database ... 12565 files and directories currently installed.)
Preparing to unpack .../iputils-ping_3%3a20240905-3_amd64.deb ...
Unpacking iputils-ping (3:20240905-3) ...
Selecting previously unselected package linux-sysctl-defaults.
Preparing to unpack .../linux-sysctl-defaults_4.12.1_all.deb ...
Unpacking linux-sysctl-defaults (4.12.1) ...
Setting up linux-sysctl-defaults (4.12.1) ...
Setting up iputils-ping (3:20240905-3) ...
Processing triggers for procps (2:4.0.4-9) ...
procps: Applying updated sysctl configuration
sysctl: permission denied on key "kernel.core_pattern"
sysctl: permission denied on key "kernel.sysrq"
sysctl: permission denied on key "kernel.core_uses_pid"
sysctl: permission denied on key "net.ipv4.conf.default.rp_filter"
sysctl: permission denied on key "net.ipv4.conf.eth0.rp_filter"
sysctl: permission denied on key "net.ipv4.conf.lo.rp_filter"
sysctl: permission denied on key "net.ipv4.conf.default.accept_source_route"
sysctl: permission denied on key "net.ipv4.conf.eth0.accept_source_route"
sysctl: permission denied on key "net.ipv4.conf.lo.accept_source_route"
sysctl: permission denied on key "net.ipv4.conf.default.promote_secondaries"
sysctl: permission denied on key "net.ipv4.conf.eth0.promote_secondaries"
sysctl: permission denied on key "net.ipv4.conf.lo.promote_secondaries"
sysctl: permission denied on key "net.ipv4.ping_group_range", ignoring
sysctl: permission denied on key "fs.protected_hardlinks"
sysctl: permission denied on key "fs.protected_symlinks"
sysctl: permission denied on key "fs.protected_regular"
sysctl: permission denied on key "fs.protected_fifos"
sysctl: permission denied on key "vm.max_map_count"
sysctl: permission denied on key "kernel.pid_max"
Processing triggers for systemd (257.13-1~deb13u1) ...
[exit 0]
```

## `docker diff apgdb`

```text
C /var
C /var/lib
C /var/lib/apt
C /var/lib/apt/extended_states
C /var/lib/dpkg
C /var/lib/dpkg/info
A /var/lib/dpkg/info/linux-sysctl-defaults.md5sums
A /var/lib/dpkg/info/linux-sysctl-defaults.list
A /var/lib/dpkg/info/iputils-ping.list
A /var/lib/dpkg/info/iputils-ping.md5sums
C /var/lib/dpkg/status-old
C /var/lib/dpkg/status
C /var/lib/dpkg/lock
C /var/lib/dpkg/triggers
C /var/lib/dpkg/triggers/Lock
C /var/log
C /var/log/dpkg.log
C /var/log/apt
C /var/log/apt/term.log
C /var/log/apt/eipp.log.xz
C /var/log/apt/history.log
C /usr
C /usr/share
C /usr/share/doc
A /usr/share/doc/linux-sysctl-defaults
A /usr/share/doc/linux-sysctl-defaults/copyright
A /usr/share/doc/iputils-ping
A /usr/share/doc/iputils-ping/copyright
C /usr/lib
C /usr/lib/sysctl.d
A /usr/lib/sysctl.d/50-default.conf
C /usr/bin
A /usr/bin/ping6
A /usr/bin/ping
A /usr/bin/ping4
[exit 0]
```

## `docker exec apgdb apt-get install -y curl`

```text
Reading package lists...
Building dependency tree...
Reading state information...
The following additional packages will be installed:
  bash-completion ca-certificates libbrotli1 libcurl4t64 libnghttp2-14
  libnghttp3-9 libpsl5t64 librtmp1 libssh2-1t64 publicsuffix
The following NEW packages will be installed:
  bash-completion ca-certificates curl libbrotli1 libcurl4t64 libnghttp2-14
  libnghttp3-9 libpsl5t64 librtmp1 libssh2-1t64 publicsuffix
0 upgraded, 11 newly installed, 0 to remove and 0 not upgraded.
Need to get 2,246 kB of archives.
After this operation, 6,551 kB of additional disk space will be used.
Get:1 http://deb.debian.org/debian trixie/main amd64 bash-completion all 1:2.16.0-7 [319 kB]
Get:2 http://deb.debian.org/debian trixie/main amd64 ca-certificates all 20250419+deb13u1 [161 kB]
Get:3 http://deb.debian.org/debian trixie/main amd64 libbrotli1 amd64 1.1.0-2+deb13u1 [304 kB]
Get:4 http://deb.debian.org/debian trixie/main amd64 libnghttp2-14 amd64 1.64.0-1.1+deb13u2 [75.4 kB]
Get:5 http://deb.debian.org/debian trixie/main amd64 libnghttp3-9 amd64 1.8.0-1 [67.7 kB]
Get:6 http://deb.debian.org/debian trixie/main amd64 libpsl5t64 amd64 0.21.2-1.1+b1 [57.2 kB]
Get:7 http://deb.debian.org/debian trixie/main amd64 librtmp1 amd64 2.4+20151223.gitfa8646d.1-2+b5 [58.8 kB]
Get:8 http://deb.debian.org/debian trixie/main amd64 libssh2-1t64 amd64 1.11.1-1+deb13u2 [245 kB]
Get:9 http://deb.debian.org/debian trixie/main amd64 libcurl4t64 amd64 8.14.1-2+deb13u7 [392 kB]
Get:10 http://deb.debian.org/debian trixie/main amd64 curl amd64 8.14.1-2+deb13u7 [270 kB]
Get:11 http://deb.debian.org/debian trixie/main amd64 publicsuffix all 20250328.1952-0.1 [296 kB]
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Teletype
debconf: unable to initialize frontend: Teletype
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Noninteractive
Preconfiguring packages ...
Fetched 2,246 kB in 6s (350 kB/s)
Selecting previously unselected package bash-completion.
(Reading database ... 12580 files and directories currently installed.)
Preparing to unpack .../00-bash-completion_1%3a2.16.0-7_all.deb ...
Unpacking bash-completion (1:2.16.0-7) ...
Selecting previously unselected package ca-certificates.
Preparing to unpack .../01-ca-certificates_20250419+deb13u1_all.deb ...
Unpacking ca-certificates (20250419+deb13u1) ...
Selecting previously unselected package libbrotli1:amd64.
Preparing to unpack .../02-libbrotli1_1.1.0-2+deb13u1_amd64.deb ...
Unpacking libbrotli1:amd64 (1.1.0-2+deb13u1) ...
Selecting previously unselected package libnghttp2-14:amd64.
Preparing to unpack .../03-libnghttp2-14_1.64.0-1.1+deb13u2_amd64.deb ...
Unpacking libnghttp2-14:amd64 (1.64.0-1.1+deb13u2) ...
Selecting previously unselected package libnghttp3-9:amd64.
Preparing to unpack .../04-libnghttp3-9_1.8.0-1_amd64.deb ...
Unpacking libnghttp3-9:amd64 (1.8.0-1) ...
Selecting previously unselected package libpsl5t64:amd64.
Preparing to unpack .../05-libpsl5t64_0.21.2-1.1+b1_amd64.deb ...
Unpacking libpsl5t64:amd64 (0.21.2-1.1+b1) ...
Selecting previously unselected package librtmp1:amd64.
Preparing to unpack .../06-librtmp1_2.4+20151223.gitfa8646d.1-2+b5_amd64.deb ...
Unpacking librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2+b5) ...
Selecting previously unselected package libssh2-1t64:amd64.
Preparing to unpack .../07-libssh2-1t64_1.11.1-1+deb13u2_amd64.deb ...
Unpacking libssh2-1t64:amd64 (1.11.1-1+deb13u2) ...
Selecting previously unselected package libcurl4t64:amd64.
Preparing to unpack .../08-libcurl4t64_8.14.1-2+deb13u7_amd64.deb ...
Unpacking libcurl4t64:amd64 (8.14.1-2+deb13u7) ...
Selecting previously unselected package curl.
Preparing to unpack .../09-curl_8.14.1-2+deb13u7_amd64.deb ...
Unpacking curl (8.14.1-2+deb13u7) ...
Selecting previously unselected package publicsuffix.
Preparing to unpack .../10-publicsuffix_20250328.1952-0.1_all.deb ...
Unpacking publicsuffix (20250328.1952-0.1) ...
Setting up libbrotli1:amd64 (1.1.0-2+deb13u1) ...
Setting up libpsl5t64:amd64 (0.21.2-1.1+b1) ...
Setting up libnghttp2-14:amd64 (1.64.0-1.1+deb13u2) ...
Setting up ca-certificates (20250419+deb13u1) ...
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Teletype
debconf: unable to initialize frontend: Teletype
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Noninteractive
Updating certificates in /etc/ssl/certs...
148 added, 0 removed; done.
Setting up librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2+b5) ...
Setting up bash-completion (1:2.16.0-7) ...
Setting up libnghttp3-9:amd64 (1.8.0-1) ...
Setting up libssh2-1t64:amd64 (1.11.1-1+deb13u2) ...
Setting up publicsuffix (20250328.1952-0.1) ...
Setting up libcurl4t64:amd64 (8.14.1-2+deb13u7) ...
Setting up curl (8.14.1-2+deb13u7) ...
Processing triggers for libc-bin (2.41-12+deb13u6) ...
Processing triggers for ca-certificates (20250419+deb13u1) ...
Updating certificates in /etc/ssl/certs...
0 added, 0 removed; done.
Running hooks in /etc/ca-certificates/update.d...
done.
[exit 0]
```

## `docker exec tpgu apt-get install -y curl`

```text
Reading package lists...
Building dependency tree...
Reading state information...
E: Unable to locate package curl
[exit 100]
```

## `docker diff tpgu`

```text
(no output)
[exit 0]
```

## `docker exec -it tpgu apt-get install -y iputils-ping`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
E: Unable to locate package iputils-ping
[exit 100]
```

## `docker exec -it tpgu apt-get update`

```text
Get:1 http://deb.debian.org/debian trixie InRelease [140 kB]
Get:2 http://apt.postgresql.org/pub/repos/apt trixie-pgdg InRelease [241 kB]
Get:3 http://deb.debian.org/debian trixie-updates InRelease [47.3 kB]
Get:4 http://deb.debian.org/debian-security trixie-security InRelease [43.4 kB]
Get:5 http://deb.debian.org/debian trixie/main amd64 Packages [9,679 kB]
Get:6 http://apt.postgresql.org/pub/repos/apt trixie-pgdg/main amd64 Packages [1,344 kB]
Get:7 http://deb.debian.org/debian trixie-updates/main amd64 Packages [1,108 B]
Get:8 http://deb.debian.org/debian-security trixie-security/main amd64 Packages [328 kB]
Fetched 11.8 MB in 23s (525 kB/s)
Reading package lists... Done
[exit 0]
```

## `docker diff tpgu`

```text
C /var
C /var/lib
C /var/lib/apt
C /var/lib/apt/lists
A /var/lib/apt/lists/auxfiles
A /var/lib/apt/lists/deb.debian.org_debian-security_dists_trixie-security_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/deb.debian.org_debian_dists_trixie-updates_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/deb.debian.org_debian_dists_trixie_InRelease
A /var/lib/apt/lists/deb.debian.org_debian_dists_trixie_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/lock
A /var/lib/apt/lists/apt.postgresql.org_pub_repos_apt_dists_trixie-pgdg_InRelease
A /var/lib/apt/lists/apt.postgresql.org_pub_repos_apt_dists_trixie-pgdg_main_binary-amd64_Packages.lz4
A /var/lib/apt/lists/deb.debian.org_debian-security_dists_trixie-security_InRelease
A /var/lib/apt/lists/deb.debian.org_debian_dists_trixie-updates_InRelease
A /var/lib/apt/lists/partial
[exit 0]
```

## `docker exec -it tpgu apt-get update`

```text
Hit:1 http://deb.debian.org/debian trixie InRelease
Hit:2 http://deb.debian.org/debian trixie-updates InRelease
Hit:3 http://apt.postgresql.org/pub/repos/apt trixie-pgdg InRelease
Hit:4 http://deb.debian.org/debian-security trixie-security InRelease
Reading package lists... Done
[exit 0]
```

## `docker exec -it tpga apt-get install -y curl`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
The following additional packages will be installed:
  bash-completion ca-certificates libbrotli1 libcurl4t64 libnghttp2-14 libnghttp3-9 libpsl5t64 librtmp1 libssh2-1t64 publicsuffix
The following NEW packages will be installed:
  bash-completion ca-certificates curl libbrotli1 libcurl4t64 libnghttp2-14 libnghttp3-9 libpsl5t64 librtmp1 libssh2-1t64 publicsuffix
0 upgraded, 11 newly installed, 0 to remove and 0 not upgraded.
Need to get 2,246 kB of archives.
After this operation, 6,551 kB of additional disk space will be used.
Get:1 http://deb.debian.org/debian trixie/main amd64 bash-completion all 1:2.16.0-7 [319 kB]
Get:2 http://deb.debian.org/debian trixie/main amd64 ca-certificates all 20250419+deb13u1 [161 kB]
Get:3 http://deb.debian.org/debian trixie/main amd64 libbrotli1 amd64 1.1.0-2+deb13u1 [304 kB]
Get:4 http://deb.debian.org/debian trixie/main amd64 libnghttp2-14 amd64 1.64.0-1.1+deb13u2 [75.4 kB]
Get:5 http://deb.debian.org/debian trixie/main amd64 libnghttp3-9 amd64 1.8.0-1 [67.7 kB]
Get:6 http://deb.debian.org/debian trixie/main amd64 libpsl5t64 amd64 0.21.2-1.1+b1 [57.2 kB]
Get:7 http://deb.debian.org/debian trixie/main amd64 librtmp1 amd64 2.4+20151223.gitfa8646d.1-2+b5 [58.8 kB]
Get:8 http://deb.debian.org/debian trixie/main amd64 libssh2-1t64 amd64 1.11.1-1+deb13u2 [245 kB]
Get:9 http://deb.debian.org/debian trixie/main amd64 libcurl4t64 amd64 8.14.1-2+deb13u7 [392 kB]
Get:10 http://deb.debian.org/debian trixie/main amd64 curl amd64 8.14.1-2+deb13u7 [270 kB]
Get:11 http://deb.debian.org/debian trixie/main amd64 publicsuffix all 20250328.1952-0.1 [296 kB]
Fetched 2,246 kB in 6s (351 kB/s)
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79, <STDIN> line 11.)
debconf: falling back to frontend: Readline
Preconfiguring packages ...
Selecting previously unselected package bash-completion.
(Reading database ... 12565 files and directories currently installed.)
Preparing to unpack .../00-bash-completion_1%3a2.16.0-7_all.deb ...
Unpacking bash-completion (1:2.16.0-7) ...
Selecting previously unselected package ca-certificates.
Preparing to unpack .../01-ca-certificates_20250419+deb13u1_all.deb ...
Unpacking ca-certificates (20250419+deb13u1) ...
Selecting previously unselected package libbrotli1:amd64.
Preparing to unpack .../02-libbrotli1_1.1.0-2+deb13u1_amd64.deb ...
Unpacking libbrotli1:amd64 (1.1.0-2+deb13u1) ...
Selecting previously unselected package libnghttp2-14:amd64.
Preparing to unpack .../03-libnghttp2-14_1.64.0-1.1+deb13u2_amd64.deb ...
Unpacking libnghttp2-14:amd64 (1.64.0-1.1+deb13u2) ...
Selecting previously unselected package libnghttp3-9:amd64.
Preparing to unpack .../04-libnghttp3-9_1.8.0-1_amd64.deb ...
Unpacking libnghttp3-9:amd64 (1.8.0-1) ...
Selecting previously unselected package libpsl5t64:amd64.
Preparing to unpack .../05-libpsl5t64_0.21.2-1.1+b1_amd64.deb ...
Unpacking libpsl5t64:amd64 (0.21.2-1.1+b1) ...
Selecting previously unselected package librtmp1:amd64.
Preparing to unpack .../06-librtmp1_2.4+20151223.gitfa8646d.1-2+b5_amd64.deb ...
Unpacking librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2+b5) ...
Selecting previously unselected package libssh2-1t64:amd64.
Preparing to unpack .../07-libssh2-1t64_1.11.1-1+deb13u2_amd64.deb ...
Unpacking libssh2-1t64:amd64 (1.11.1-1+deb13u2) ...
Selecting previously unselected package libcurl4t64:amd64.
Preparing to unpack .../08-libcurl4t64_8.14.1-2+deb13u7_amd64.deb ...
Unpacking libcurl4t64:amd64 (8.14.1-2+deb13u7) ...
Selecting previously unselected package curl.
Preparing to unpack .../09-curl_8.14.1-2+deb13u7_amd64.deb ...
Unpacking curl (8.14.1-2+deb13u7) ...
Selecting previously unselected package publicsuffix.
Preparing to unpack .../10-publicsuffix_20250328.1952-0.1_all.deb ...
Unpacking publicsuffix (20250328.1952-0.1) ...
Setting up libbrotli1:amd64 (1.1.0-2+deb13u1) ...
Setting up libpsl5t64:amd64 (0.21.2-1.1+b1) ...
Setting up libnghttp2-14:amd64 (1.64.0-1.1+deb13u2) ...
Setting up ca-certificates (20250419+deb13u1) ...
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79.)
debconf: falling back to frontend: Readline
Updating certificates in /etc/ssl/certs...
148 added, 0 removed; done.
Setting up librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2+b5) ...
Setting up bash-completion (1:2.16.0-7) ...
Setting up libnghttp3-9:amd64 (1.8.0-1) ...
Setting up libssh2-1t64:amd64 (1.11.1-1+deb13u2) ...
Setting up publicsuffix (20250328.1952-0.1) ...
Setting up libcurl4t64:amd64 (8.14.1-2+deb13u7) ...
Setting up curl (8.14.1-2+deb13u7) ...
Processing triggers for libc-bin (2.41-12+deb13u6) ...
Processing triggers for ca-certificates (20250419+deb13u1) ...
Updating certificates in /etc/ssl/certs...
0 added, 0 removed; done.
Running hooks in /etc/ca-certificates/update.d...
done.
[exit 0]
```

## `docker exec -it tpga apt-get install -y curl`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
curl is already the newest version (8.14.1-2+deb13u7).
0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.
[exit 0]
```

## `docker exec -it tpga apt-get install -y iputils-ping`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
The following additional packages will be installed:
  linux-sysctl-defaults
The following NEW packages will be installed:
  iputils-ping linux-sysctl-defaults
0 upgraded, 2 newly installed, 0 to remove and 0 not upgraded.
Need to get 57.0 kB of archives.
After this operation, 211 kB of additional disk space will be used.
Get:1 http://deb.debian.org/debian trixie/main amd64 iputils-ping amd64 3:20240905-3 [51.2 kB]
Get:2 http://deb.debian.org/debian trixie/main amd64 linux-sysctl-defaults all 4.12.1 [5,724 B]
Fetched 57.0 kB in 1s (65.3 kB/s)
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79, <STDIN> line 2.)
debconf: falling back to frontend: Readline
Selecting previously unselected package iputils-ping.
(Reading database ... 13887 files and directories currently installed.)
Preparing to unpack .../iputils-ping_3%3a20240905-3_amd64.deb ...
Unpacking iputils-ping (3:20240905-3) ...
Selecting previously unselected package linux-sysctl-defaults.
Preparing to unpack .../linux-sysctl-defaults_4.12.1_all.deb ...
Unpacking linux-sysctl-defaults (4.12.1) ...
Setting up linux-sysctl-defaults (4.12.1) ...
Setting up iputils-ping (3:20240905-3) ...
Processing triggers for procps (2:4.0.4-9) ...
procps: Applying updated sysctl configuration
sysctl: permission denied on key "kernel.core_pattern"
sysctl: permission denied on key "kernel.sysrq"
sysctl: permission denied on key "kernel.core_uses_pid"
sysctl: permission denied on key "net.ipv4.conf.default.rp_filter"
sysctl: permission denied on key "net.ipv4.conf.eth0.rp_filter"
sysctl: permission denied on key "net.ipv4.conf.lo.rp_filter"
sysctl: permission denied on key "net.ipv4.conf.default.accept_source_route"
sysctl: permission denied on key "net.ipv4.conf.eth0.accept_source_route"
sysctl: permission denied on key "net.ipv4.conf.lo.accept_source_route"
sysctl: permission denied on key "net.ipv4.conf.default.promote_secondaries"
sysctl: permission denied on key "net.ipv4.conf.eth0.promote_secondaries"
sysctl: permission denied on key "net.ipv4.conf.lo.promote_secondaries"
sysctl: permission denied on key "net.ipv4.ping_group_range", ignoring
sysctl: permission denied on key "fs.protected_hardlinks"
sysctl: permission denied on key "fs.protected_symlinks"
sysctl: permission denied on key "fs.protected_regular"
sysctl: permission denied on key "fs.protected_fifos"
sysctl: permission denied on key "vm.max_map_count"
sysctl: permission denied on key "kernel.pid_max"
Processing triggers for systemd (257.13-1~deb13u1) ...
[exit 0]
```

## `docker exec tpga curl http://localhost`

```text
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed
  0     0    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0
curl: (7) Failed to connect to localhost port 80 after 8 ms: Could not connect to server
[exit 7]
```

## `docker exec tpga curl -s http://localhost`

```text
(no output)
[exit 7]
```

## `docker exec -it tpga curl http://localhost`

```text
curl: (7) Failed to connect to localhost port 80 after 4 ms: Could not connect to server
[exit 7]
```

## `docker exec -it tpga curl http://nosuch`

```text
curl: (6) Could not resolve host: nosuch
[exit 6]
```

## `docker exec tpga curl`

```text
curl: try 'curl --help' or 'curl --manual' for more information
[exit 2]
```

## `docker exec -it tpgb apt-get install -y iputils-ping`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
The following additional packages will be installed:
  linux-sysctl-defaults
The following NEW packages will be installed:
  iputils-ping linux-sysctl-defaults
0 upgraded, 2 newly installed, 0 to remove and 0 not upgraded.
Need to get 57.0 kB of archives.
After this operation, 211 kB of additional disk space will be used.
Get:1 http://deb.debian.org/debian trixie/main amd64 iputils-ping amd64 3:20240905-3 [51.2 kB]
Get:2 http://deb.debian.org/debian trixie/main amd64 linux-sysctl-defaults all 4.12.1 [5,724 B]
Fetched 57.0 kB in 2s (34.8 kB/s)
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79, <STDIN> line 2.)
debconf: falling back to frontend: Readline
Selecting previously unselected package iputils-ping.
(Reading database ... 12565 files and directories currently installed.)
Preparing to unpack .../iputils-ping_3%3a20240905-3_amd64.deb ...
Unpacking iputils-ping (3:20240905-3) ...
Selecting previously unselected package linux-sysctl-defaults.
Preparing to unpack .../linux-sysctl-defaults_4.12.1_all.deb ...
Unpacking linux-sysctl-defaults (4.12.1) ...
Setting up linux-sysctl-defaults (4.12.1) ...
Setting up iputils-ping (3:20240905-3) ...
Processing triggers for procps (2:4.0.4-9) ...
procps: Applying updated sysctl configuration
sysctl: permission denied on key "kernel.core_pattern"
sysctl: permission denied on key "kernel.sysrq"
sysctl: permission denied on key "kernel.core_uses_pid"
sysctl: permission denied on key "net.ipv4.conf.default.rp_filter"
sysctl: permission denied on key "net.ipv4.conf.eth0.rp_filter"
sysctl: permission denied on key "net.ipv4.conf.lo.rp_filter"
sysctl: permission denied on key "net.ipv4.conf.default.accept_source_route"
sysctl: permission denied on key "net.ipv4.conf.eth0.accept_source_route"
sysctl: permission denied on key "net.ipv4.conf.lo.accept_source_route"
sysctl: permission denied on key "net.ipv4.conf.default.promote_secondaries"
sysctl: permission denied on key "net.ipv4.conf.eth0.promote_secondaries"
sysctl: permission denied on key "net.ipv4.conf.lo.promote_secondaries"
sysctl: permission denied on key "net.ipv4.ping_group_range", ignoring
sysctl: permission denied on key "fs.protected_hardlinks"
sysctl: permission denied on key "fs.protected_symlinks"
sysctl: permission denied on key "fs.protected_regular"
sysctl: permission denied on key "fs.protected_fifos"
sysctl: permission denied on key "vm.max_map_count"
sysctl: permission denied on key "kernel.pid_max"
Processing triggers for systemd (257.13-1~deb13u1) ...
[exit 0]
```

## `docker exec -it tpgb apt-get install -y curl`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
The following additional packages will be installed:
  bash-completion ca-certificates libbrotli1 libcurl4t64 libnghttp2-14 libnghttp3-9 libpsl5t64 librtmp1 libssh2-1t64 publicsuffix
The following NEW packages will be installed:
  bash-completion ca-certificates curl libbrotli1 libcurl4t64 libnghttp2-14 libnghttp3-9 libpsl5t64 librtmp1 libssh2-1t64 publicsuffix
0 upgraded, 11 newly installed, 0 to remove and 0 not upgraded.
Need to get 2,246 kB of archives.
After this operation, 6,551 kB of additional disk space will be used.
Get:1 http://deb.debian.org/debian trixie/main amd64 bash-completion all 1:2.16.0-7 [319 kB]
Get:2 http://deb.debian.org/debian trixie/main amd64 ca-certificates all 20250419+deb13u1 [161 kB]
Get:3 http://deb.debian.org/debian trixie/main amd64 libbrotli1 amd64 1.1.0-2+deb13u1 [304 kB]
Get:4 http://deb.debian.org/debian trixie/main amd64 libnghttp2-14 amd64 1.64.0-1.1+deb13u2 [75.4 kB]
Get:5 http://deb.debian.org/debian trixie/main amd64 libnghttp3-9 amd64 1.8.0-1 [67.7 kB]
Get:6 http://deb.debian.org/debian trixie/main amd64 libpsl5t64 amd64 0.21.2-1.1+b1 [57.2 kB]
Get:7 http://deb.debian.org/debian trixie/main amd64 librtmp1 amd64 2.4+20151223.gitfa8646d.1-2+b5 [58.8 kB]
Get:8 http://deb.debian.org/debian trixie/main amd64 libssh2-1t64 amd64 1.11.1-1+deb13u2 [245 kB]
Get:9 http://deb.debian.org/debian trixie/main amd64 libcurl4t64 amd64 8.14.1-2+deb13u7 [392 kB]
Get:10 http://deb.debian.org/debian trixie/main amd64 curl amd64 8.14.1-2+deb13u7 [270 kB]
Get:11 http://deb.debian.org/debian trixie/main amd64 publicsuffix all 20250328.1952-0.1 [296 kB]
Fetched 2,246 kB in 8s (294 kB/s)
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79, <STDIN> line 11.)
debconf: falling back to frontend: Readline
Preconfiguring packages ...
Selecting previously unselected package bash-completion.
(Reading database ... 12580 files and directories currently installed.)
Preparing to unpack .../00-bash-completion_1%3a2.16.0-7_all.deb ...
Unpacking bash-completion (1:2.16.0-7) ...
Selecting previously unselected package ca-certificates.
Preparing to unpack .../01-ca-certificates_20250419+deb13u1_all.deb ...
Unpacking ca-certificates (20250419+deb13u1) ...
Selecting previously unselected package libbrotli1:amd64.
Preparing to unpack .../02-libbrotli1_1.1.0-2+deb13u1_amd64.deb ...
Unpacking libbrotli1:amd64 (1.1.0-2+deb13u1) ...
Selecting previously unselected package libnghttp2-14:amd64.
Preparing to unpack .../03-libnghttp2-14_1.64.0-1.1+deb13u2_amd64.deb ...
Unpacking libnghttp2-14:amd64 (1.64.0-1.1+deb13u2) ...
Selecting previously unselected package libnghttp3-9:amd64.
Preparing to unpack .../04-libnghttp3-9_1.8.0-1_amd64.deb ...
Unpacking libnghttp3-9:amd64 (1.8.0-1) ...
Selecting previously unselected package libpsl5t64:amd64.
Preparing to unpack .../05-libpsl5t64_0.21.2-1.1+b1_amd64.deb ...
Unpacking libpsl5t64:amd64 (0.21.2-1.1+b1) ...
Selecting previously unselected package librtmp1:amd64.
Preparing to unpack .../06-librtmp1_2.4+20151223.gitfa8646d.1-2+b5_amd64.deb ...
Unpacking librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2+b5) ...
Selecting previously unselected package libssh2-1t64:amd64.
Preparing to unpack .../07-libssh2-1t64_1.11.1-1+deb13u2_amd64.deb ...
Unpacking libssh2-1t64:amd64 (1.11.1-1+deb13u2) ...
Selecting previously unselected package libcurl4t64:amd64.
Preparing to unpack .../08-libcurl4t64_8.14.1-2+deb13u7_amd64.deb ...
Unpacking libcurl4t64:amd64 (8.14.1-2+deb13u7) ...
Selecting previously unselected package curl.
Preparing to unpack .../09-curl_8.14.1-2+deb13u7_amd64.deb ...
Unpacking curl (8.14.1-2+deb13u7) ...
Selecting previously unselected package publicsuffix.
Preparing to unpack .../10-publicsuffix_20250328.1952-0.1_all.deb ...
Unpacking publicsuffix (20250328.1952-0.1) ...
Setting up libbrotli1:amd64 (1.1.0-2+deb13u1) ...
Setting up libpsl5t64:amd64 (0.21.2-1.1+b1) ...
Setting up libnghttp2-14:amd64 (1.64.0-1.1+deb13u2) ...
Setting up ca-certificates (20250419+deb13u1) ...
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79.)
debconf: falling back to frontend: Readline
Updating certificates in /etc/ssl/certs...
148 added, 0 removed; done.
Setting up librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2+b5) ...
Setting up bash-completion (1:2.16.0-7) ...
Setting up libnghttp3-9:amd64 (1.8.0-1) ...
Setting up libssh2-1t64:amd64 (1.11.1-1+deb13u2) ...
Setting up publicsuffix (20250328.1952-0.1) ...
Setting up libcurl4t64:amd64 (8.14.1-2+deb13u7) ...
Setting up curl (8.14.1-2+deb13u7) ...
Processing triggers for libc-bin (2.41-12+deb13u6) ...
Processing triggers for ca-certificates (20250419+deb13u1) ...
Updating certificates in /etc/ssl/certs...
0 added, 0 removed; done.
Running hooks in /etc/ca-certificates/update.d...
done.
[exit 0]
```

## `docker exec -it tpgc apt-get install -y curl iputils-ping`

```text
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
The following additional packages will be installed:
  bash-completion ca-certificates libbrotli1 libcurl4t64 libnghttp2-14 libnghttp3-9 libpsl5t64 librtmp1 libssh2-1t64 linux-sysctl-defaults publicsuffix
The following NEW packages will be installed:
  bash-completion ca-certificates curl iputils-ping libbrotli1 libcurl4t64 libnghttp2-14 libnghttp3-9 libpsl5t64 librtmp1 libssh2-1t64 linux-sysctl-defaults
  publicsuffix
0 upgraded, 13 newly installed, 0 to remove and 0 not upgraded.
Need to get 2,303 kB of archives.
After this operation, 6,761 kB of additional disk space will be used.
Get:1 http://deb.debian.org/debian trixie/main amd64 iputils-ping amd64 3:20240905-3 [51.2 kB]
Get:2 http://deb.debian.org/debian trixie/main amd64 linux-sysctl-defaults all 4.12.1 [5,724 B]
Get:3 http://deb.debian.org/debian trixie/main amd64 bash-completion all 1:2.16.0-7 [319 kB]
Get:4 http://deb.debian.org/debian trixie/main amd64 ca-certificates all 20250419+deb13u1 [161 kB]
Get:5 http://deb.debian.org/debian trixie/main amd64 libbrotli1 amd64 1.1.0-2+deb13u1 [304 kB]
Get:6 http://deb.debian.org/debian trixie/main amd64 libnghttp2-14 amd64 1.64.0-1.1+deb13u2 [75.4 kB]
Get:7 http://deb.debian.org/debian trixie/main amd64 libnghttp3-9 amd64 1.8.0-1 [67.7 kB]
Get:8 http://deb.debian.org/debian trixie/main amd64 libpsl5t64 amd64 0.21.2-1.1+b1 [57.2 kB]
Get:9 http://deb.debian.org/debian trixie/main amd64 librtmp1 amd64 2.4+20151223.gitfa8646d.1-2+b5 [58.8 kB]
Get:10 http://deb.debian.org/debian trixie/main amd64 libssh2-1t64 amd64 1.11.1-1+deb13u2 [245 kB]
Get:11 http://deb.debian.org/debian trixie/main amd64 libcurl4t64 amd64 8.14.1-2+deb13u7 [392 kB]
Get:12 http://deb.debian.org/debian trixie/main amd64 curl amd64 8.14.1-2+deb13u7 [270 kB]
Get:13 http://deb.debian.org/debian trixie/main amd64 publicsuffix all 20250328.1952-0.1 [296 kB]
Fetched 2,303 kB in 4s (523 kB/s)
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79, <STDIN> line 13.)
debconf: falling back to frontend: Readline
Preconfiguring packages ...
Selecting previously unselected package iputils-ping.
(Reading database ... 12565 files and directories currently installed.)
Preparing to unpack .../00-iputils-ping_3%3a20240905-3_amd64.deb ...
Unpacking iputils-ping (3:20240905-3) ...
Selecting previously unselected package linux-sysctl-defaults.
Preparing to unpack .../01-linux-sysctl-defaults_4.12.1_all.deb ...
Unpacking linux-sysctl-defaults (4.12.1) ...
Selecting previously unselected package bash-completion.
Preparing to unpack .../02-bash-completion_1%3a2.16.0-7_all.deb ...
Unpacking bash-completion (1:2.16.0-7) ...
Selecting previously unselected package ca-certificates.
Preparing to unpack .../03-ca-certificates_20250419+deb13u1_all.deb ...
Unpacking ca-certificates (20250419+deb13u1) ...
Selecting previously unselected package libbrotli1:amd64.
Preparing to unpack .../04-libbrotli1_1.1.0-2+deb13u1_amd64.deb ...
Unpacking libbrotli1:amd64 (1.1.0-2+deb13u1) ...
Selecting previously unselected package libnghttp2-14:amd64.
Preparing to unpack .../05-libnghttp2-14_1.64.0-1.1+deb13u2_amd64.deb ...
Unpacking libnghttp2-14:amd64 (1.64.0-1.1+deb13u2) ...
Selecting previously unselected package libnghttp3-9:amd64.
Preparing to unpack .../06-libnghttp3-9_1.8.0-1_amd64.deb ...
Unpacking libnghttp3-9:amd64 (1.8.0-1) ...
Selecting previously unselected package libpsl5t64:amd64.
Preparing to unpack .../07-libpsl5t64_0.21.2-1.1+b1_amd64.deb ...
Unpacking libpsl5t64:amd64 (0.21.2-1.1+b1) ...
Selecting previously unselected package librtmp1:amd64.
Preparing to unpack .../08-librtmp1_2.4+20151223.gitfa8646d.1-2+b5_amd64.deb ...
Unpacking librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2+b5) ...
Selecting previously unselected package libssh2-1t64:amd64.
Preparing to unpack .../09-libssh2-1t64_1.11.1-1+deb13u2_amd64.deb ...
Unpacking libssh2-1t64:amd64 (1.11.1-1+deb13u2) ...
Selecting previously unselected package libcurl4t64:amd64.
Preparing to unpack .../10-libcurl4t64_8.14.1-2+deb13u7_amd64.deb ...
Unpacking libcurl4t64:amd64 (8.14.1-2+deb13u7) ...
Selecting previously unselected package curl.
Preparing to unpack .../11-curl_8.14.1-2+deb13u7_amd64.deb ...
Unpacking curl (8.14.1-2+deb13u7) ...
Selecting previously unselected package publicsuffix.
Preparing to unpack .../12-publicsuffix_20250328.1952-0.1_all.deb ...
Unpacking publicsuffix (20250328.1952-0.1) ...
Setting up libbrotli1:amd64 (1.1.0-2+deb13u1) ...
Setting up libpsl5t64:amd64 (0.21.2-1.1+b1) ...
Setting up libnghttp2-14:amd64 (1.64.0-1.1+deb13u2) ...
Setting up ca-certificates (20250419+deb13u1) ...
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79.)
debconf: falling back to frontend: Readline
Updating certificates in /etc/ssl/certs...
148 added, 0 removed; done.
Setting up linux-sysctl-defaults (4.12.1) ...
Setting up librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2+b5) ...
Setting up bash-completion (1:2.16.0-7) ...
Setting up libnghttp3-9:amd64 (1.8.0-1) ...
Setting up libssh2-1t64:amd64 (1.11.1-1+deb13u2) ...
Setting up iputils-ping (3:20240905-3) ...
Setting up publicsuffix (20250328.1952-0.1) ...
Setting up libcurl4t64:amd64 (8.14.1-2+deb13u7) ...
Setting up curl (8.14.1-2+deb13u7) ...
Processing triggers for systemd (257.13-1~deb13u1) ...
Processing triggers for procps (2:4.0.4-9) ...
procps: Applying updated sysctl configuration
sysctl: permission denied on key "kernel.core_pattern"
sysctl: permission denied on key "kernel.sysrq"
sysctl: permission denied on key "kernel.core_uses_pid"
sysctl: permission denied on key "net.ipv4.conf.default.rp_filter"
sysctl: permission denied on key "net.ipv4.conf.eth0.rp_filter"
sysctl: permission denied on key "net.ipv4.conf.lo.rp_filter"
sysctl: permission denied on key "net.ipv4.conf.default.accept_source_route"
sysctl: permission denied on key "net.ipv4.conf.eth0.accept_source_route"
sysctl: permission denied on key "net.ipv4.conf.lo.accept_source_route"
sysctl: permission denied on key "net.ipv4.conf.default.promote_secondaries"
sysctl: permission denied on key "net.ipv4.conf.eth0.promote_secondaries"
sysctl: permission denied on key "net.ipv4.conf.lo.promote_secondaries"
sysctl: permission denied on key "net.ipv4.ping_group_range", ignoring
sysctl: permission denied on key "fs.protected_hardlinks"
sysctl: permission denied on key "fs.protected_symlinks"
sysctl: permission denied on key "fs.protected_regular"
sysctl: permission denied on key "fs.protected_fifos"
sysctl: permission denied on key "vm.max_map_count"
sysctl: permission denied on key "kernel.pid_max"
Processing triggers for libc-bin (2.41-12+deb13u6) ...
Processing triggers for ca-certificates (20250419+deb13u1) ...
Updating certificates in /etc/ssl/certs...
0 added, 0 removed; done.
Running hooks in /etc/ca-certificates/update.d...
done.
[exit 0]
```

## `docker exec za apt-get install -y curl iputils-ping`

```text
Reading package lists...
Building dependency tree...
Reading state information...
E: Unable to locate package curl
E: Unable to locate package iputils-ping
[exit 100]
```

## `docker exec za apt-get install -y curl iputils-ping 2>/dev/null`

```text
Reading package lists...
Building dependency tree...
Reading state information...
[exit 100]
```

## `docker exec zc apt-get install curl iputils-ping`

```text
Reading package lists...
Building dependency tree...
Reading state information...
E: Unable to locate package curl
E: Unable to locate package iputils-ping
[exit 100]
```

## `docker exec za apt-get update 2>/dev/null`

```text
Get:1 http://archive.ubuntu.com/ubuntu noble InRelease [256 kB]
Get:2 http://security.ubuntu.com/ubuntu noble-security InRelease [126 kB]
Get:3 http://archive.ubuntu.com/ubuntu noble-updates InRelease [126 kB]
Get:4 http://security.ubuntu.com/ubuntu noble-security/restricted amd64 Packages [2447 kB]
Get:5 http://archive.ubuntu.com/ubuntu noble-backports InRelease [126 kB]
Get:6 http://archive.ubuntu.com/ubuntu noble/universe amd64 Packages [19.3 MB]
Get:7 http://security.ubuntu.com/ubuntu noble-security/main amd64 Packages [1625 kB]
Get:8 http://security.ubuntu.com/ubuntu noble-security/universe amd64 Packages [1646 kB]
Get:9 http://security.ubuntu.com/ubuntu noble-security/multiverse amd64 Packages [68.4 kB]
Get:10 http://archive.ubuntu.com/ubuntu noble/multiverse amd64 Packages [331 kB]
Get:11 http://archive.ubuntu.com/ubuntu noble/restricted amd64 Packages [117 kB]
Get:12 http://archive.ubuntu.com/ubuntu noble/main amd64 Packages [1808 kB]
Get:13 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 Packages [1973 kB]
Get:14 http://archive.ubuntu.com/ubuntu noble-updates/restricted amd64 Packages [2655 kB]
Get:15 http://archive.ubuntu.com/ubuntu noble-updates/multiverse amd64 Packages [61.4 kB]
Get:16 http://archive.ubuntu.com/ubuntu noble-updates/universe amd64 Packages [2239 kB]
Get:17 http://archive.ubuntu.com/ubuntu noble-backports/universe amd64 Packages [40.8 kB]
Get:18 http://archive.ubuntu.com/ubuntu noble-backports/multiverse amd64 Packages [669 B]
Get:19 http://archive.ubuntu.com/ubuntu noble-backports/main amd64 Packages [78.2 kB]
Fetched 35.0 MB in 1min 9s (508 kB/s)
Reading package lists...
[exit 0]
```

## `docker exec za apt-get install -y iputils-ping 2>/dev/null`

```text
Reading package lists...
Building dependency tree...
Reading state information...
The following additional packages will be installed:
  libcap2-bin libpam-cap
The following NEW packages will be installed:
  iputils-ping libcap2-bin libpam-cap
0 upgraded, 3 newly installed, 0 to remove and 6 not upgraded.
Need to get 91.2 kB of archives.
After this operation, 322 kB of additional disk space will be used.
Get:1 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libcap2-bin amd64 1:2.66-5ubuntu2.4 [34.1 kB]
Get:2 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 iputils-ping amd64 3:20240117-1ubuntu0.1 [44.6 kB]
Get:3 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libpam-cap amd64 1:2.66-5ubuntu2.4 [12.5 kB]
Fetched 91.2 kB in 2s (52.4 kB/s)
Selecting previously unselected package libcap2-bin.
(Reading database ... 4381 files and directories currently installed.)
Preparing to unpack .../libcap2-bin_1%3a2.66-5ubuntu2.4_amd64.deb ...
Unpacking libcap2-bin (1:2.66-5ubuntu2.4) ...
Selecting previously unselected package iputils-ping.
Preparing to unpack .../iputils-ping_3%3a20240117-1ubuntu0.1_amd64.deb ...
Unpacking iputils-ping (3:20240117-1ubuntu0.1) ...
Selecting previously unselected package libpam-cap:amd64.
Preparing to unpack .../libpam-cap_1%3a2.66-5ubuntu2.4_amd64.deb ...
Unpacking libpam-cap:amd64 (1:2.66-5ubuntu2.4) ...
Setting up libcap2-bin (1:2.66-5ubuntu2.4) ...
Setting up libpam-cap:amd64 (1:2.66-5ubuntu2.4) ...
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.38.2 /usr/local/share/perl/5.38.2 /usr/lib/x86_64-linux-gnu/perl5/5.38 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.38 /usr/share/perl/5.38 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)
debconf: falling back to frontend: Teletype
Setting up iputils-ping (3:20240117-1ubuntu0.1) ...
[exit 0]
```

## `docker exec zb apt-get update 2>/dev/null`

```text
Get:1 http://archive.ubuntu.com/ubuntu resolute InRelease [136 kB]
Get:2 http://security.ubuntu.com/ubuntu resolute-security InRelease [137 kB]
Get:3 http://archive.ubuntu.com/ubuntu resolute-updates InRelease [137 kB]
Get:4 http://archive.ubuntu.com/ubuntu resolute-backports InRelease [137 kB]
Get:5 http://security.ubuntu.com/ubuntu resolute-security/multiverse amd64 Packages [54.1 kB]
Get:6 http://security.ubuntu.com/ubuntu resolute-security/restricted amd64 Packages [850 kB]
Get:7 http://archive.ubuntu.com/ubuntu resolute/multiverse amd64 Packages [352 kB]
Get:8 http://archive.ubuntu.com/ubuntu resolute/main amd64 Packages [1874 kB]
Get:9 http://security.ubuntu.com/ubuntu resolute-security/universe amd64 Packages [784 kB]
Get:10 http://archive.ubuntu.com/ubuntu resolute/restricted amd64 Packages [189 kB]
Get:11 http://security.ubuntu.com/ubuntu resolute-security/main amd64 Packages [1075 kB]
Get:12 http://archive.ubuntu.com/ubuntu resolute/universe amd64 Packages [20.1 MB]
Ign:12 http://archive.ubuntu.com/ubuntu resolute/universe amd64 Packages
Get:13 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 Packages [1345 kB]
Get:14 http://archive.ubuntu.com/ubuntu resolute-updates/restricted amd64 Packages [981 kB]
Get:15 http://archive.ubuntu.com/ubuntu resolute-updates/multiverse amd64 Packages [41.0 kB]
Get:16 http://archive.ubuntu.com/ubuntu resolute-updates/universe amd64 Packages [1026 kB]
Get:17 http://archive.ubuntu.com/ubuntu resolute-backports/universe amd64 Packages [3308 B]
Get:12 http://archive.ubuntu.com/ubuntu resolute/universe amd64 Packages [20.1 MB]
Fetched 27.6 MB in 1min 4s (432 kB/s)
Reading package lists...
[exit 0]
```

## `docker exec zb apt-get install -y iputils-ping 2>/dev/null`

```text
Reading package lists...
Building dependency tree...
Reading state information...
Solving dependencies...
The following additional packages will be installed:
  libcap2 libidn2-0 libunistring5 linux-sysctl-defaults
The following NEW packages will be installed:
  iputils-ping libcap2 libidn2-0 libunistring5 linux-sysctl-defaults
0 upgraded, 5 newly installed, 0 to remove and 26 not upgraded.
Need to get 761 kB of archives.
After this operation, 2677 kB of additional disk space will be used.
Get:1 http://archive.ubuntu.com/ubuntu resolute/main amd64 libcap2 amd64 1:2.75-10ubuntu2 [29.3 kB]
Get:2 http://archive.ubuntu.com/ubuntu resolute/main amd64 libunistring5 amd64 1.3-2build1 [610 kB]
Get:3 http://archive.ubuntu.com/ubuntu resolute/main amd64 libidn2-0 amd64 2.3.8-4build1 [67.6 kB]
Get:4 http://archive.ubuntu.com/ubuntu resolute/main amd64 iputils-ping amd64 3:20250605-1ubuntu1 [47.1 kB]
Get:5 http://archive.ubuntu.com/ubuntu resolute/main amd64 linux-sysctl-defaults all 4.15ubuntu5 [6208 B]
Fetched 761 kB in 5s (152 kB/s)
Selecting previously unselected package libcap2:amd64.
(Reading database ... 7789 files and directories currently installed.)
Preparing to unpack .../libcap2_1%3a2.75-10ubuntu2_amd64.deb ...
Unpacking libcap2:amd64 (1:2.75-10ubuntu2) ...
Selecting previously unselected package libunistring5:amd64.
Preparing to unpack .../libunistring5_1.3-2build1_amd64.deb ...
Unpacking libunistring5:amd64 (1.3-2build1) ...
Selecting previously unselected package libidn2-0:amd64.
Preparing to unpack .../libidn2-0_2.3.8-4build1_amd64.deb ...
Unpacking libidn2-0:amd64 (2.3.8-4build1) ...
Selecting previously unselected package iputils-ping.
Preparing to unpack .../iputils-ping_3%3a20250605-1ubuntu1_amd64.deb ...
Unpacking iputils-ping (3:20250605-1ubuntu1) ...
Selecting previously unselected package linux-sysctl-defaults.
Preparing to unpack .../linux-sysctl-defaults_4.15ubuntu5_all.deb ...
Unpacking linux-sysctl-defaults (4.15ubuntu5) ...
Setting up libcap2:amd64 (1:2.75-10ubuntu2) ...
Setting up linux-sysctl-defaults (4.15ubuntu5) ...
Setting up libunistring5:amd64 (1.3-2build1) ...
Setting up libidn2-0:amd64 (2.3.8-4build1) ...
Setting up iputils-ping (3:20250605-1ubuntu1) ...
/var/lib/dpkg/info/iputils-ping.postinst: 8: setcap: not found
Processing triggers for procps (2:4.0.4-9ubuntu1) ...
procps: Applying updated sysctl configuration
sysctl: setting key "kernel.sysrq", ignoring: Read-only file system
sysctl: setting key "kernel.core_uses_pid", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.eth0.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.lo.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.accept_source_route", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.eth0.accept_source_route", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.lo.accept_source_route", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.promote_secondaries", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.eth0.promote_secondaries", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.lo.promote_secondaries", ignoring: Read-only file system
sysctl: setting key "net.ipv4.ping_group_range", ignoring: Read-only file system
sysctl: setting key "fs.protected_hardlinks", ignoring: Read-only file system
sysctl: setting key "fs.protected_symlinks", ignoring: Read-only file system
sysctl: setting key "fs.protected_regular", ignoring: Read-only file system
sysctl: setting key "fs.protected_fifos", ignoring: Read-only file system
sysctl: setting key "vm.max_map_count", ignoring: Read-only file system
sysctl: setting key "kernel.printk", ignoring: Read-only file system
sysctl: setting key "net.ipv6.conf.all.use_tempaddr", ignoring: Read-only file system
sysctl: setting key "net.ipv6.conf.default.use_tempaddr", ignoring: Read-only file system
sysctl: setting key "kernel.kptr_restrict", ignoring: Read-only file system
sysctl: setting key "kernel.sysrq", ignoring: Read-only file system
sysctl: setting key "vm.max_map_count", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.default.rp_filter", ignoring: Read-only file system
sysctl: setting key "net.ipv4.conf.all.rp_filter", ignoring: Read-only file system
sysctl: setting key "kernel.yama.ptrace_scope", ignoring: Read-only file system
sysctl: setting key "vm.mmap_min_addr", ignoring: Read-only file system
Processing triggers for libc-bin (2.43-2ubuntu2.7) ...
[exit 0]
```

## `docker exec zc apt-get update 2>/dev/null`

```text
Get:1 http://deb.debian.org/debian trixie InRelease [140 kB]
Get:2 http://deb.debian.org/debian trixie-updates InRelease [47.3 kB]
Get:3 http://apt.postgresql.org/pub/repos/apt trixie-pgdg InRelease [241 kB]
Get:4 http://deb.debian.org/debian-security trixie-security InRelease [43.4 kB]
Get:5 http://deb.debian.org/debian trixie/main amd64 Packages [9,679 kB]
Get:6 http://apt.postgresql.org/pub/repos/apt trixie-pgdg/main amd64 Packages [1,344 kB]
Get:7 http://deb.debian.org/debian trixie-updates/main amd64 Packages [1,108 B]
Get:8 http://deb.debian.org/debian-security trixie-security/main amd64 Packages [328 kB]
Fetched 11.8 MB in 33s (359 kB/s)
Reading package lists...
[exit 0]
```

## `docker exec zc apt-get install -y iputils-ping 2>/dev/null`

```text
Reading package lists...
Building dependency tree...
Reading state information...
The following additional packages will be installed:
  linux-sysctl-defaults
The following NEW packages will be installed:
  iputils-ping linux-sysctl-defaults
0 upgraded, 2 newly installed, 0 to remove and 0 not upgraded.
Need to get 57.0 kB of archives.
After this operation, 211 kB of additional disk space will be used.
Get:1 http://deb.debian.org/debian trixie/main amd64 iputils-ping amd64 3:20240905-3 [51.2 kB]
Get:2 http://deb.debian.org/debian trixie/main amd64 linux-sysctl-defaults all 4.12.1 [5,724 B]
Fetched 57.0 kB in 2s (30.6 kB/s)
Selecting previously unselected package iputils-ping.
(Reading database ... 12565 files and directories currently installed.)
Preparing to unpack .../iputils-ping_3%3a20240905-3_amd64.deb ...
Unpacking iputils-ping (3:20240905-3) ...
Selecting previously unselected package linux-sysctl-defaults.
Preparing to unpack .../linux-sysctl-defaults_4.12.1_all.deb ...
Unpacking linux-sysctl-defaults (4.12.1) ...
Setting up linux-sysctl-defaults (4.12.1) ...
Setting up iputils-ping (3:20240905-3) ...
Processing triggers for procps (2:4.0.4-9) ...
procps: Applying updated sysctl configuration
sysctl: permission denied on key "kernel.core_pattern"
sysctl: permission denied on key "kernel.sysrq"
sysctl: permission denied on key "kernel.core_uses_pid"
sysctl: permission denied on key "net.ipv4.conf.default.rp_filter"
sysctl: permission denied on key "net.ipv4.conf.eth0.rp_filter"
sysctl: permission denied on key "net.ipv4.conf.lo.rp_filter"
sysctl: permission denied on key "net.ipv4.conf.default.accept_source_route"
sysctl: permission denied on key "net.ipv4.conf.eth0.accept_source_route"
sysctl: permission denied on key "net.ipv4.conf.lo.accept_source_route"
sysctl: permission denied on key "net.ipv4.conf.default.promote_secondaries"
sysctl: permission denied on key "net.ipv4.conf.eth0.promote_secondaries"
sysctl: permission denied on key "net.ipv4.conf.lo.promote_secondaries"
sysctl: permission denied on key "net.ipv4.ping_group_range", ignoring
sysctl: permission denied on key "fs.protected_hardlinks"
sysctl: permission denied on key "fs.protected_symlinks"
sysctl: permission denied on key "fs.protected_regular"
sysctl: permission denied on key "fs.protected_fifos"
sysctl: permission denied on key "vm.max_map_count"
sysctl: permission denied on key "kernel.pid_max"
Processing triggers for systemd (257.13-1~deb13u1) ...
[exit 0]
```

## `docker exec zc apt-get install -y curl 2>/dev/null`

```text
Reading package lists...
Building dependency tree...
Reading state information...
The following additional packages will be installed:
  bash-completion ca-certificates libbrotli1 libcurl4t64 libnghttp2-14
  libnghttp3-9 libpsl5t64 librtmp1 libssh2-1t64 publicsuffix
The following NEW packages will be installed:
  bash-completion ca-certificates curl libbrotli1 libcurl4t64 libnghttp2-14
  libnghttp3-9 libpsl5t64 librtmp1 libssh2-1t64 publicsuffix
0 upgraded, 11 newly installed, 0 to remove and 0 not upgraded.
Need to get 2,246 kB of archives.
After this operation, 6,551 kB of additional disk space will be used.
Get:1 http://deb.debian.org/debian trixie/main amd64 bash-completion all 1:2.16.0-7 [319 kB]
Get:2 http://deb.debian.org/debian trixie/main amd64 ca-certificates all 20250419+deb13u1 [161 kB]
Get:3 http://deb.debian.org/debian trixie/main amd64 libbrotli1 amd64 1.1.0-2+deb13u1 [304 kB]
Get:4 http://deb.debian.org/debian trixie/main amd64 libnghttp2-14 amd64 1.64.0-1.1+deb13u2 [75.4 kB]
Get:5 http://deb.debian.org/debian trixie/main amd64 libnghttp3-9 amd64 1.8.0-1 [67.7 kB]
Get:6 http://deb.debian.org/debian trixie/main amd64 libpsl5t64 amd64 0.21.2-1.1+b1 [57.2 kB]
Get:7 http://deb.debian.org/debian trixie/main amd64 librtmp1 amd64 2.4+20151223.gitfa8646d.1-2+b5 [58.8 kB]
Get:8 http://deb.debian.org/debian trixie/main amd64 libssh2-1t64 amd64 1.11.1-1+deb13u2 [245 kB]
Get:9 http://deb.debian.org/debian trixie/main amd64 libcurl4t64 amd64 8.14.1-2+deb13u7 [392 kB]
Get:10 http://deb.debian.org/debian trixie/main amd64 curl amd64 8.14.1-2+deb13u7 [270 kB]
Get:11 http://deb.debian.org/debian trixie/main amd64 publicsuffix all 20250328.1952-0.1 [296 kB]
Preconfiguring packages ...
Fetched 2,246 kB in 14s (165 kB/s)
Selecting previously unselected package bash-completion.
(Reading database ... 12580 files and directories currently installed.)
Preparing to unpack .../00-bash-completion_1%3a2.16.0-7_all.deb ...
Unpacking bash-completion (1:2.16.0-7) ...
Selecting previously unselected package ca-certificates.
Preparing to unpack .../01-ca-certificates_20250419+deb13u1_all.deb ...
Unpacking ca-certificates (20250419+deb13u1) ...
Selecting previously unselected package libbrotli1:amd64.
Preparing to unpack .../02-libbrotli1_1.1.0-2+deb13u1_amd64.deb ...
Unpacking libbrotli1:amd64 (1.1.0-2+deb13u1) ...
Selecting previously unselected package libnghttp2-14:amd64.
Preparing to unpack .../03-libnghttp2-14_1.64.0-1.1+deb13u2_amd64.deb ...
Unpacking libnghttp2-14:amd64 (1.64.0-1.1+deb13u2) ...
Selecting previously unselected package libnghttp3-9:amd64.
Preparing to unpack .../04-libnghttp3-9_1.8.0-1_amd64.deb ...
Unpacking libnghttp3-9:amd64 (1.8.0-1) ...
Selecting previously unselected package libpsl5t64:amd64.
Preparing to unpack .../05-libpsl5t64_0.21.2-1.1+b1_amd64.deb ...
Unpacking libpsl5t64:amd64 (0.21.2-1.1+b1) ...
Selecting previously unselected package librtmp1:amd64.
Preparing to unpack .../06-librtmp1_2.4+20151223.gitfa8646d.1-2+b5_amd64.deb ...
Unpacking librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2+b5) ...
Selecting previously unselected package libssh2-1t64:amd64.
Preparing to unpack .../07-libssh2-1t64_1.11.1-1+deb13u2_amd64.deb ...
Unpacking libssh2-1t64:amd64 (1.11.1-1+deb13u2) ...
Selecting previously unselected package libcurl4t64:amd64.
Preparing to unpack .../08-libcurl4t64_8.14.1-2+deb13u7_amd64.deb ...
Unpacking libcurl4t64:amd64 (8.14.1-2+deb13u7) ...
Selecting previously unselected package curl.
Preparing to unpack .../09-curl_8.14.1-2+deb13u7_amd64.deb ...
Unpacking curl (8.14.1-2+deb13u7) ...
Selecting previously unselected package publicsuffix.
Preparing to unpack .../10-publicsuffix_20250328.1952-0.1_all.deb ...
Unpacking publicsuffix (20250328.1952-0.1) ...
Setting up libbrotli1:amd64 (1.1.0-2+deb13u1) ...
Setting up libpsl5t64:amd64 (0.21.2-1.1+b1) ...
Setting up libnghttp2-14:amd64 (1.64.0-1.1+deb13u2) ...
Setting up ca-certificates (20250419+deb13u1) ...
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Teletype
debconf: unable to initialize frontend: Teletype
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Noninteractive
Updating certificates in /etc/ssl/certs...
148 added, 0 removed; done.
Setting up librtmp1:amd64 (2.4+20151223.gitfa8646d.1-2+b5) ...
Setting up bash-completion (1:2.16.0-7) ...
Setting up libnghttp3-9:amd64 (1.8.0-1) ...
Setting up libssh2-1t64:amd64 (1.11.1-1+deb13u2) ...
Setting up publicsuffix (20250328.1952-0.1) ...
Setting up libcurl4t64:amd64 (8.14.1-2+deb13u7) ...
Setting up curl (8.14.1-2+deb13u7) ...
Processing triggers for libc-bin (2.41-12+deb13u6) ...
Processing triggers for ca-certificates (20250419+deb13u1) ...
Updating certificates in /etc/ssl/certs...
0 added, 0 removed; done.
Running hooks in /etc/ca-certificates/update.d...
done.
[exit 0]
```

## `docker exec zd apk update 2>/dev/null`

```text
v3.25.1-136-g92e20496b4f [https://cdn.alpinelinux.org/v3.25/main]
v3.25.1-139-g3ecf92e631e [https://cdn.alpinelinux.org/v3.25/community]
OK: 28650 distinct packages available
[exit 0]
```

## `docker exec zd apk add curl 2>/dev/null`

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
OK: 13.1 MiB in 25 packages
[exit 0]
```

## `docker exec zb ping -c 1 nosuch 2>/dev/null`

```text
(no output)
[exit 2]
```

## `docker exec zb ping -c 1 127.0.0.1`

```text
PING 127.0.0.1 (127.0.0.1) 56(84) bytes of data.
64 bytes from 127.0.0.1: icmp_seq=1 ttl=64 time=1.38 ms

--- 127.0.0.1 ping statistics ---
1 packets transmitted, 1 received, 0% packet loss, time 0ms
rtt min/avg/max/mdev = 1.384/1.384/1.384/0.000 ms
[exit 0]
```
