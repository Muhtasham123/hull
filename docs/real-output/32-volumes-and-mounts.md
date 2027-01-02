# Real output: Volumes and mounts

Recorded on 2 January 2027 with Docker client and engine 29.10.2, in the codespace of this project. The terminal was 160 columns wide. Read [README.md](README.md) first for the known oddities. Commands without a prompt are typed in `/home/student`, whose owner is the user with number 1000; this computer calls that user `node`, and the simulator calls it `student`. Color codes were taken out.

## What to take from it

- **A new, empty volume is filled from the image**, with owners and modes. A bind mount and a volume that holds files hide what the image has there.
- **`-v` makes a missing folder on the host**, owned by root. `--mount` refuses with an error.
- **`docker rm` leaves every volume.** `docker rm -v` and `--rm` remove the ones without a name. A named volume always stays.
- **`docker volume prune` removes volumes without a name.** With `-a` also the named ones.
- **`docker commit` leaves the files of a volume out.**

## Volume commands

### `docker volume create --help`

```text
Usage:  docker volume create [OPTIONS] [VOLUME]

Create a volume

Options:
  -d, --driver string   Specify volume driver name (default "local")
      --label list      Set metadata for a volume
  -o, --opt map         Set driver specific options (default map[])
[exit 0]
```

### `docker volume ls --help`

```text
Usage:  docker volume ls [OPTIONS]

List volumes

Aliases:
  docker volume ls, docker volume list

Options:
  -f, --filter filter   Provide filter values (e.g. "dangling=true")
      --format string   Format output using a custom template:
                        'table':            Print output in table format
                        with column headers (default)
                        'table TEMPLATE':   Print output in table format
                        using the given Go template
                        'json':             Print in JSON format
                        'TEMPLATE':         Print output using the given
                        Go template.
                        Refer to https://docs.docker.com/go/formatting/
                        for more information about formatting output with
                        templates
  -q, --quiet           Only display volume names
[exit 0]
```

### `docker volume inspect --help`

```text
Usage:  docker volume inspect [OPTIONS] VOLUME [VOLUME...]

Display detailed information on one or more volumes

Options:
  -f, --format string   Format output using a custom template:
                        'json':             Print in JSON format
                        'TEMPLATE':         Print output using the given
                        Go template.
                        Refer to https://docs.docker.com/go/formatting/
                        for more information about formatting output with
                        templates
[exit 0]
```

### `docker volume rm --help`

```text
Usage:  docker volume rm [OPTIONS] VOLUME [VOLUME...]

Remove one or more volumes. You cannot remove a volume that is in use by a container.

Aliases:
  docker volume rm, docker volume remove

Options:
  -f, --force   Force the removal of one or more volumes
[exit 0]
```

### `docker volume prune --help`

```text
Usage:  docker volume prune [OPTIONS]

Remove unused local volumes

Options:
  -a, --all             Remove all unused volumes, not just anonymous ones
      --filter filter   Provide filter values (e.g. "label=<label>")
  -f, --force           Do not prompt for confirmation
[exit 0]
```

### `docker volume create appdata`

```text
appdata
[exit 0]
```

### `docker volume create appdata`

```text
appdata
[exit 0]
```

### `docker volume create --label project=shop --label tier=db labelled`

```text
labelled
[exit 0]
```

### `docker volume create`

```text
dd381d09c63a83094356c2c5aa262cd6314a44f107c5d9dbbeabf18047b3f199
[exit 0]
```

### `docker volume create a`

```text
Error response from daemon: create a: volume name is too short, names should be at least two alphanumeric characters
[exit 1]
```

### `docker volume create 'my data'`

```text
Error response from daemon: create my data: "my data" includes invalid characters for a local volume name, only "[a-zA-Z0-9][a-zA-Z0-9_.-]" are allowed. If you intended to pass a host directory, use absolute path
[exit 1]
```

### `docker volume create /data`

```text
Error response from daemon: create /data: "/data" includes invalid characters for a local volume name, only "[a-zA-Z0-9][a-zA-Z0-9_.-]" are allowed. If you intended to pass a host directory, use absolute path
[exit 1]
```

### `docker volume create -d nope other`

```text
Error response from daemon: create other: error looking up volume plugin nope: plugin "nope" not found
[exit 1]
```

### `docker volume create one two`

```text
docker: 'docker volume create' requires at most 1 argument

Usage:  docker volume create [OPTIONS] [VOLUME]

Run 'docker volume create --help' for more information
[exit 1]
```

### `docker volume ls`

```text
DRIVER    VOLUME NAME
local     appdata
local     dd381d09c63a83094356c2c5aa262cd6314a44f107c5d9dbbeabf18047b3f199
local     labelled
[exit 0]
```

### `docker volume ls -q`

```text
appdata
dd381d09c63a83094356c2c5aa262cd6314a44f107c5d9dbbeabf18047b3f199
labelled
[exit 0]
```

### `docker volume ls --filter name=app`

```text
DRIVER    VOLUME NAME
local     appdata
[exit 0]
```

### `docker volume ls --filter label=project`

```text
DRIVER    VOLUME NAME
local     labelled
[exit 0]
```

### `docker volume ls --filter label=project=shop -q`

```text
labelled
[exit 0]
```

### `docker volume ls --filter dangling=true`

```text
DRIVER    VOLUME NAME
local     appdata
local     dd381d09c63a83094356c2c5aa262cd6314a44f107c5d9dbbeabf18047b3f199
local     labelled
[exit 0]
```

### `docker volume ls --filter dangling=false`

```text
DRIVER    VOLUME NAME
[exit 0]
```

### `docker volume ls --filter driver=local -q`

```text
appdata
dd381d09c63a83094356c2c5aa262cd6314a44f107c5d9dbbeabf18047b3f199
labelled
[exit 0]
```

### `docker volume ls --filter nope=1`

```text
Error response from daemon: invalid filter 'nope'
[exit 1]
```

### `docker volume ls --format '{{.Name}}: {{.Driver}} {{.Mountpoint}} {{.Scope}} {{.Labels}}'`

```text
appdata: local /var/lib/docker/volumes/appdata/_data local
dd381d09c63a83094356c2c5aa262cd6314a44f107c5d9dbbeabf18047b3f199: local /var/lib/docker/volumes/dd381d09c63a83094356c2c5aa262cd6314a44f107c5d9dbbeabf18047b3f199/_data local com.docker.volume.anonymous=
labelled: local /var/lib/docker/volumes/labelled/_data local project=shop,tier=db
[exit 0]
```

### `docker volume ls --format json`

```text
{"Availability":"N/A","Driver":"local","Group":"N/A","Labels":"","Links":"N/A","Mountpoint":"/var/lib/docker/volumes/appdata/_data","Name":"appdata","Scope":"local","Size":"N/A","Status":"N/A"}
{"Availability":"N/A","Driver":"local","Group":"N/A","Labels":"com.docker.volume.anonymous=","Links":"N/A","Mountpoint":"/var/lib/docker/volumes/dd381d09c63a83094356c2c5aa262cd6314a44f107c5d9dbbeabf18047b3f199/_data","Name":"dd381d09c63a83094356c2c5aa262cd6314a44f107c5d9dbbeabf18047b3f199","Scope":"local","Size":"N/A","Status":"N/A"}
{"Availability":"N/A","Driver":"local","Group":"N/A","Labels":"project=shop,tier=db","Links":"N/A","Mountpoint":"/var/lib/docker/volumes/labelled/_data","Name":"labelled","Scope":"local","Size":"N/A","Status":"N/A"}
[exit 0]
```

### `docker volume ls --format 'table {{.Name}}\t{{.Mountpoint}}'`

```text
VOLUME NAME                                                        MOUNTPOINT
appdata                                                            /var/lib/docker/volumes/appdata/_data
dd381d09c63a83094356c2c5aa262cd6314a44f107c5d9dbbeabf18047b3f199   /var/lib/docker/volumes/dd381d09c63a83094356c2c5aa262cd6314a44f107c5d9dbbeabf18047b3f199/_data
labelled                                                           /var/lib/docker/volumes/labelled/_data
[exit 0]
```

### `docker volume inspect labelled`

```text
[
    {
        "CreatedAt": "2027-01-02T12:16:36Z",
        "Driver": "local",
        "Labels": {
            "project": "shop",
            "tier": "db"
        },
        "Mountpoint": "/var/lib/docker/volumes/labelled/_data",
        "Name": "labelled",
        "Options": null,
        "Scope": "local"
    }
]
[exit 0]
```

### `docker volume inspect appdata labelled`

```text
[
    {
        "CreatedAt": "2027-01-02T12:16:36Z",
        "Driver": "local",
        "Labels": null,
        "Mountpoint": "/var/lib/docker/volumes/appdata/_data",
        "Name": "appdata",
        "Options": null,
        "Scope": "local"
    },
    {
        "CreatedAt": "2027-01-02T12:16:36Z",
        "Driver": "local",
        "Labels": {
            "project": "shop",
            "tier": "db"
        },
        "Mountpoint": "/var/lib/docker/volumes/labelled/_data",
        "Name": "labelled",
        "Options": null,
        "Scope": "local"
    }
]
[exit 0]
```

### `docker volume inspect nope`

```text
[]
Error response from daemon: get nope: no such volume
[exit 1]
```

### `docker volume inspect appdata nope`

```text
[
    {
        "CreatedAt": "2027-01-02T12:16:36Z",
        "Driver": "local",
        "Labels": null,
        "Mountpoint": "/var/lib/docker/volumes/appdata/_data",
        "Name": "appdata",
        "Options": null,
        "Scope": "local"
    }
]
Error response from daemon: get nope: no such volume
[exit 1]
```

### `docker volume inspect --format '{{.Mountpoint}}' appdata`

```text
/var/lib/docker/volumes/appdata/_data
[exit 0]
```

### `docker volume inspect -f '{{json .Labels}}' labelled`

```text
{"project":"shop","tier":"db"}
[exit 0]
```

### `docker volume inspect -f '{{.Nope}}' labelled`

```text

template parsing error: template: :1:2: executing "" at <.Nope>: map has no entry for key "Nope"
[exit 1]
```

### `docker volume inspect`

```text
docker: 'docker volume inspect' requires at least 1 argument

Usage:  docker volume inspect [OPTIONS] VOLUME [VOLUME...]

See 'docker volume inspect --help' for more information
[exit 1]
```

### `docker inspect appdata`

```text
[
    {
        "CreatedAt": "2027-01-02T12:16:36Z",
        "Driver": "local",
        "Labels": null,
        "Mountpoint": "/var/lib/docker/volumes/appdata/_data",
        "Name": "appdata",
        "Options": null,
        "Scope": "local"
    }
]
[exit 0]
```

### `docker inspect --type volume appdata`

```text
[
    {
        "CreatedAt": "2027-01-02T12:16:36Z",
        "Driver": "local",
        "Labels": null,
        "Mountpoint": "/var/lib/docker/volumes/appdata/_data",
        "Name": "appdata",
        "Options": null,
        "Scope": "local"
    }
]
[exit 0]
```

### `docker inspect --type volume nope`

```text
[]
Error response from daemon: get nope: no such volume
[exit 1]
```

### `docker run -d --name holder -v appdata:/data alpine sleep 1000`

```text
11177a8c14c55f34598e3271bb357e3f5c3d48bace602fe8fb86b2906e6ca8bb
[exit 0]
```

### `docker volume rm appdata`

```text
Error response from daemon: remove appdata: volume is in use - [11177a8c14c55f34598e3271bb357e3f5c3d48bace602fe8fb86b2906e6ca8bb]
[exit 1]
```

### `docker volume rm -f appdata`

```text
Error response from daemon: remove appdata: volume is in use - [11177a8c14c55f34598e3271bb357e3f5c3d48bace602fe8fb86b2906e6ca8bb]
[exit 1]
```

### `docker volume ls --filter dangling=false`

```text
DRIVER    VOLUME NAME
local     appdata
[exit 0]
```

### `docker stop -t 0 holder`

```text
holder
[exit 0]
```

### `docker volume rm appdata`

```text
Error response from daemon: remove appdata: volume is in use - [11177a8c14c55f34598e3271bb357e3f5c3d48bace602fe8fb86b2906e6ca8bb]
[exit 1]
```

### `docker rm holder`

```text
holder
[exit 0]
```

### `docker volume rm appdata labelled nope`

```text
appdata
labelled
Error response from daemon: get nope: no such volume
[exit 1]
```

### `docker volume rm nope nope2`

```text
Error response from daemon: get nope: no such volume
Error response from daemon: get nope2: no such volume
[exit 1]
```

### `docker volume rm -f nope`

```text
nope
[exit 0]
```

### `docker volume rm`

```text
docker: 'docker volume rm' requires at least 1 argument

Usage:  docker volume rm [OPTIONS] VOLUME [VOLUME...]

See 'docker volume rm --help' for more information
[exit 1]
```

### `docker volume prune`

```text
WARNING! This will remove anonymous local volumes not used by at least one container.
Are you sure you want to continue? [y/N]
[exit 0]
```

### `echo n | docker volume prune`

```text
WARNING! This will remove anonymous local volumes not used by at least one container.
Are you sure you want to continue? [y/N]
[exit 0]
```

### `echo y | docker volume prune -a`

```text
WARNING! This will remove all local volumes not used by at least one container.
Are you sure you want to continue? [y/N] Deleted Volumes:
keep
other

Total reclaimed space: 0B
[exit 0]
```

### `docker volume prune -f`

```text
Total reclaimed space: 0B
[exit 0]
```

### `docker volume ls`

```text
DRIVER    VOLUME NAME
local     86db714e7100009e67e12f3eeab58c2922157a4dfccf93fabc4f31e51d9f5e60
local     keep
local     other
[exit 0]
```

### `docker volume ls --filter dangling=true -q`

```text
86db714e7100009e67e12f3eeab58c2922157a4dfccf93fabc4f31e51d9f5e60
keep
other
[exit 0]
```

### `docker volume inspect $(docker volume ls -q --filter dangling=true --filter label=com.docker.volume.anonymous)`

```text
[
    {
        "CreatedAt": "2027-01-02T12:16:52Z",
        "Driver": "local",
        "Labels": {
            "com.docker.volume.anonymous": ""
        },
        "Mountpoint": "/var/lib/docker/volumes/86db714e7100009e67e12f3eeab58c2922157a4dfccf93fabc4f31e51d9f5e60/_data",
        "Name": "86db714e7100009e67e12f3eeab58c2922157a4dfccf93fabc4f31e51d9f5e60",
        "Options": null,
        "Scope": "local"
    }
]
[exit 0]
```

### `docker volume prune -f`

```text
Deleted Volumes:
86db714e7100009e67e12f3eeab58c2922157a4dfccf93fabc4f31e51d9f5e60

Total reclaimed space: 6B
[exit 0]
```

### `docker volume ls`

```text
DRIVER    VOLUME NAME
local     keep
local     other
[exit 0]
```

### `docker volume prune -a -f`

```text
Deleted Volumes:
keep
other

Total reclaimed space: 6B
[exit 0]
```

### `docker volume prune --filter all=1 -f`

```text
Total reclaimed space: 0B
[exit 0]
```

### `docker volume prune --filter label=x -f`

```text
Total reclaimed space: 0B
[exit 0]
```

### `docker volume ls`

```text
DRIVER    VOLUME NAME
[exit 0]
```

## Mounts and their errors, and what inspect shows

### `docker run --name one -v notes:/data alpine sh -c 'echo first > /data/a.txt'`

```text
(no output)
[exit 0]
```

### `docker run --rm -v notes:/data alpine cat /data/a.txt`

```text
first
[exit 0]
```

### `docker run --rm -v notes:/data alpine ls -la /data`

```text
total 12
drwxr-xr-x    2 root     root          4096 Jan  2 12:16 .
drwxr-xr-x    1 root     root          4096 Jan  2 12:16 ..
-rw-r--r--    1 root     root             6 Jan  2 12:16 a.txt
[exit 0]
```

### `docker run --rm -v notes:/data alpine ls -ld /data`

```text
drwxr-xr-x    2 root     root          4096 Jan  2 12:16 /data
[exit 0]
```

### `docker run --rm -v notes:/a/b/data alpine ls -l /a/b`

```text
total 4
drwxr-xr-x    2 root     root          4096 Jan  2 12:16 data
[exit 0]
```

### `docker diff one`

```text
A /data
[exit 0]
```

### `docker inspect -f '{{json .Mounts}} {{json .HostConfig.Binds}} {{json .HostConfig.Mounts}} {{json .Config.Volumes}}' one`

```text
[{"Type":"volume","Name":"notes","Source":"/var/lib/docker/volumes/notes/_data","Destination":"/data","Driver":"local","Mode":"z","RW":true,"Propagation":""}] ["notes:/data"] null null
[exit 0]
```

### `docker run -d --name web -v site:/usr/share/nginx/html nginx:alpine`

```text
8ad102ed99cc704952725b5b5169a0d32fbaeea1109cf87cfed7e317cfb67969
[exit 0]
```

### `docker run --rm -v site:/look alpine ls -la /look`

```text
total 16
drwxr-xr-x    2 root     root          4096 Jan  2 12:16 .
drwxr-xr-x    1 root     root          4096 Jan  2 12:16 ..
-rw-r--r--    1 root     root           497 Dec  2 18:21 50x.html
-rw-r--r--    1 root     root           896 Dec  2 18:21 index.html
[exit 0]
```

### `docker diff web`

```text
C /run
A /run/nginx.pid
C /var
C /var/cache
C /var/cache/nginx
A /var/cache/nginx/fastcgi_temp
A /var/cache/nginx/proxy_temp
A /var/cache/nginx/scgi_temp
A /var/cache/nginx/uwsgi_temp
A /var/cache/nginx/client_temp
C /etc
C /etc/nginx
C /etc/nginx/conf.d
C /etc/nginx/conf.d/default.conf
[exit 0]
```

### `docker exec web sh -c 'echo changed > /usr/share/nginx/html/index.html'`

```text
(no output)
[exit 0]
```

### `docker run --rm -v site:/look alpine cat /look/index.html`

```text
changed
[exit 0]
```

### `docker run --rm -v notes:/usr/share/nginx/html nginx:alpine ls /usr/share/nginx/html`

```text
a.txt
[exit 0]
```

### `docker run --rm -v site:/usr/share/nginx/html:nocopy nginx:alpine ls /usr/share/nginx/html`

```text
50x.html
index.html
[exit 0]
```

### `docker run -d --name bound -v /home/student/site:/usr/share/nginx/html nginx:alpine`

```text
1053a672cad62b189356330b4b4cb7c41aa82092babeda4af36a0a3dcf5901c8
[exit 0]
```

### `docker exec bound ls -la /usr/share/nginx/html`

```text
total 12
drwxrwxr-x    2 1000     1000          4096 Jan  2 12:16 .
drwxr-xr-x    3 root     root          4096 Dec  9 21:14 ..
-rw-rw-r--    1 1000     1000            30 Jan  2 12:16 index.html
[exit 0]
```

### `docker exec bound cat /usr/share/nginx/html/index.html`

```text
<h1>Hello from my folder</h1>
[exit 0]
```

### `docker exec bound sh -c 'echo new > /usr/share/nginx/html/new.txt; mkdir /usr/share/nginx/html/sub'`

```text
(no output)
[exit 0]
```

### `ls -l site`

```text
total 12
-rw-rw-r-- 1 node node   30 Jan  2 12:16 index.html
-rw-r--r-- 1 root root    4 Jan  2 12:16 new.txt
drwxr-xr-x 2 root root 4096 Jan  2 12:16 sub
[exit 0]
```

### `echo more >> site/new.txt`

```text
bash: line 1: site/new.txt: Permission denied
[exit 1]
```

### `rm -f site/new.txt`

```text
(no output)
[exit 0]
```

### `docker inspect -f '{{json .Mounts}} {{json .HostConfig.Binds}} {{json .HostConfig.Mounts}} {{json .Config.Volumes}}' bound`

```text
[{"Type":"bind","Source":"/home/student/site","Destination":"/usr/share/nginx/html","Mode":"","RW":true,"Propagation":"rprivate"}] ["/home/student/site:/usr/share/nginx/html"] null null
[exit 0]
```

### `docker run --rm -v ./site:/look alpine ls /look`

```text
index.html
sub
[exit 0]
```

### `docker run --rm -v $(pwd)/site:/look:ro alpine ls /look`

```text
index.html
sub
[exit 0]
```

### `docker run --rm -v site/sub:/look alpine ls /look`

```text
docker: Error response from daemon: create site/sub: "site/sub" includes invalid characters for a local volume name, only "[a-zA-Z0-9][a-zA-Z0-9_.-]" are allowed. If you intended to pass a host directory, use absolute path

Run 'docker run --help' for more information
[exit 125]
```

### `docker run --rm -v '~/site:/look' alpine ls /look`

```text
docker: Error response from daemon: create ~/site: "~/site" includes invalid characters for a local volume name, only "[a-zA-Z0-9][a-zA-Z0-9_.-]" are allowed. If you intended to pass a host directory, use absolute path

Run 'docker run --help' for more information
[exit 125]
```

### `docker run --rm -v /home/student/made:/look alpine ls -ld /look`

```text
drwxr-xr-x    2 root     root          4096 Jan  2 12:16 /look
[exit 0]
```

### `ls -ld made`

```text
drwxr-xr-x 2 root root 4096 Jan  2 12:16 made
[exit 0]
```

### `docker run --rm -v ./site/index.html:/look.html alpine ls -l /look.html`

```text
-rw-rw-r--    1 1000     1000            30 Jan  2 12:16 /look.html
[exit 0]
```

### `docker run --rm -v ./site/index.html:/etc alpine true`

```text
docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: error mounting "/home/student/site/index.html" to rootfs at "/etc": mount src=/home/student/site/index.html, dst=/etc, dstFd=/proc/thread-self/fd/14, flags=MS_BIND|MS_REC: not a directory: Are you trying to mount a directory onto a file (or vice-versa)? Check if the specified host path exists and is the expected type

Run 'docker run --help' for more information
[exit 125]
```

### `docker run --rm -v ./site:/etc/passwd alpine true`

```text
docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: error mounting "/home/student/site" to rootfs at "/etc/passwd": mount src=/home/student/site, dst=/etc/passwd, dstFd=/proc/thread-self/fd/14, flags=MS_BIND|MS_REC: not a directory: Are you trying to mount a directory onto a file (or vice-versa)? Check if the specified host path exists and is the expected type

Run 'docker run --help' for more information
[exit 125]
```

### `docker run --rm -v notes:data alpine true`

```text
docker: Error response from daemon: invalid volume specification: 'notes:data': invalid mount config for type "volume": invalid mount path: 'data' mount path must be absolute

Run 'docker run --help' for more information
[exit 125]
```

### `docker run --rm -v notes:/ alpine true`

```text
docker: Error response from daemon: invalid volume specification: 'notes:/': invalid mount config for type "volume": invalid specification: destination can't be '/'

Run 'docker run --help' for more information
[exit 125]
```

### `docker run --rm -v / alpine true`

```text
docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: error mounting "/var/lib/docker/volumes/400a002a2f4e5f07623a56339bf8fac8f5ae2cd924d84c269c1663e9e8d6ef2b/_data" to rootfs at "/": create mountpoint for / mount: mountpoint "/var/lib/docker/rootfs/overlayfs/cf3084503237a37d027fe502a341293a547dcd3363056fb04df20ff54f2f24c2" is on the top of rootfs "/var/lib/docker/rootfs/overlayfs/cf3084503237a37d027fe502a341293a547dcd3363056fb04df20ff54f2f24c2"

Run 'docker run --help' for more information
[exit 125]
```

### `docker run --rm -v data alpine true`

```text
(no output)
[exit 0]
```

### `docker run --rm -v notes:/data:nope alpine true`

```text
docker: Error response from daemon: invalid mode: nope

Run 'docker run --help' for more information
[exit 125]
```

### `docker run --rm -v notes:/data:ro:x alpine true`

```text
docker: invalid spec: notes:/data:ro:x: too many colons

Run 'docker run --help' for more information
[exit 125]
```

### `docker run --rm -v :/data alpine true`

```text
docker: invalid spec: :/data: empty section between colons

Run 'docker run --help' for more information
[exit 125]
```

### `docker run --rm -v '' alpine true`

```text
docker: invalid empty volume spec

Run 'docker run --help' for more information
[exit 125]
```

### `docker run --rm -v notes:/data -v site:/data alpine true`

```text
docker: Error response from daemon: Duplicate mount point: /data

Run 'docker run --help' for more information
[exit 125]
```

### `docker run --rm -v a:/data alpine true`

```text
(no output)
[exit 0]
```

### `docker run --rm -v 'my data:/data' alpine true`

```text
docker: Error response from daemon: create my data: "my data" includes invalid characters for a local volume name, only "[a-zA-Z0-9][a-zA-Z0-9_.-]" are allowed. If you intended to pass a host directory, use absolute path

Run 'docker run --help' for more information
[exit 125]
```

### `docker volume ls`

```text
DRIVER    VOLUME NAME
local     notes
local     site
[exit 0]
```

### `docker run --rm --mount type=volume,source=notes,target=/data alpine ls /data`

```text
a.txt
[exit 0]
```

### `docker run --rm --mount source=notes,target=/data alpine ls /data`

```text
a.txt
[exit 0]
```

### `docker run --rm --mount type=volume,src=notes,dst=/data,readonly alpine ls /data`

```text
a.txt
[exit 0]
```

### `docker run --rm --mount type=bind,source=/home/student/site,target=/data alpine ls /data`

```text
index.html
sub
[exit 0]
```

### `docker run --rm --mount type=bind,source=./site,target=/data alpine ls /data`

```text
index.html
sub
[exit 0]
```

### `docker run --rm --mount type=bind,source=/home/student/none,target=/data alpine ls /data`

```text
docker: Error response from daemon: invalid mount config for type "bind": bind source path does not exist: /home/student/none

Run 'docker run --help' for more information
[exit 125]
```

### `docker run --rm --mount type=bind,target=/data alpine ls /data`

```text
docker: Error response from daemon: invalid mount config for type "bind": field Source must not be empty

Run 'docker run --help' for more information
[exit 125]
```

### `docker run --rm --mount type=volume,source=notes alpine ls /data`

```text
docker: Error response from daemon: invalid mount config for type "volume": field Target must not be empty

Run 'docker run --help' for more information
[exit 125]
```

### `docker run --rm --mount type=nope,source=notes,target=/data alpine ls /data`

```text
docker: Error response from daemon: invalid mount config for type "nope": mount type unknown

Run 'docker run --help' for more information
[exit 125]
```

### `docker run --rm --mount type=volume,source=notes,target=data alpine ls /data`

```text
docker: Error response from daemon: invalid mount config for type "volume": invalid mount path: 'data' mount path must be absolute

Run 'docker run --help' for more information
[exit 125]
```

### `docker run --rm --mount type=volume,nope=1,target=/data alpine ls /data`

```text
invalid argument "type=volume,nope=1,target=/data" for "--mount" flag: unknown option 'nope' in 'nope=1'

Usage:  docker run [OPTIONS] IMAGE [COMMAND] [ARG...]

Run 'docker run --help' for more information
[exit 125]
```

### `docker run --rm --mount notes:/data alpine ls /data`

```text
invalid argument "notes:/data" for "--mount" flag: invalid field 'notes:/data' must be a key=value pair

Usage:  docker run [OPTIONS] IMAGE [COMMAND] [ARG...]

Run 'docker run --help' for more information
[exit 125]
```

### `docker run --rm --mount type=volume,source=notes,target=/data,readonly=maybe alpine ls /data`

```text
invalid argument "type=volume,source=notes,target=/data,readonly=maybe" for "--mount" flag: invalid value for 'readonly': invalid boolean value ("maybe"): must be one of "true", "1", "false", or "0" (default "true")

Usage:  docker run [OPTIONS] IMAGE [COMMAND] [ARG...]

Run 'docker run --help' for more information
[exit 125]
```

### `docker run --rm --mount type=tmpfs,source=x,target=/data alpine ls /data`

```text
docker: Error response from daemon: invalid mount config for type "tmpfs": field Source must not be specified

Run 'docker run --help' for more information
[exit 125]
```

### `docker run --rm --mount type=volume,source=/home/student,target=/data alpine ls /data`

```text
docker: Error response from daemon: create /home/student: "/home/student" includes invalid characters for a local volume name, only "[a-zA-Z0-9][a-zA-Z0-9_.-]" are allowed. If you intended to pass a host directory, use absolute path

Run 'docker run --help' for more information
[exit 125]
```

### `docker run --rm --mount type=volume,target=/data alpine ls /data`

```text
(no output)
[exit 0]
```

### `docker run --rm --mount type=bind,source=/home/student/site,target=/data,ro alpine ls /data`

```text
index.html
sub
[exit 0]
```

### `docker run --rm --mount type=tmpfs,target=/data,tmpfs-size=nope alpine ls /data`

```text
invalid argument "type=tmpfs,target=/data,tmpfs-size=nope" for "--mount" flag: invalid value for tmpfs-size: nope

Usage:  docker run [OPTIONS] IMAGE [COMMAND] [ARG...]

Run 'docker run --help' for more information
[exit 125]
```

Before the next block: `docker rm -vf mm; docker create --name mm --mount type=volume,source=notes,target=/data alpine`

### `docker inspect -f '{{json .Mounts}} {{json .HostConfig.Binds}} {{json .HostConfig.Mounts}} {{json .HostConfig.Tmpfs}} {{json .Config.Volumes}} {{json .HostConfig.VolumesFrom}} {{.HostConfig.ReadonlyRootfs}}' mm`

```text
[{"Type":"volume","Name":"notes","Source":"/var/lib/docker/volumes/notes/_data","Destination":"/data","Driver":"local","Mode":"z","RW":true,"Propagation":""}] null [{"Type":"volume","Source":"notes","Target":"/data"}] null null null false
[exit 0]
```

Before the next block: `docker rm -vf mm; docker create --name mm --mount type=volume,source=notes,target=/data,readonly alpine`

### `docker inspect -f '{{json .Mounts}} {{json .HostConfig.Binds}} {{json .HostConfig.Mounts}} {{json .HostConfig.Tmpfs}} {{json .Config.Volumes}} {{json .HostConfig.VolumesFrom}} {{.HostConfig.ReadonlyRootfs}}' mm`

```text
[{"Type":"volume","Name":"notes","Source":"/var/lib/docker/volumes/notes/_data","Destination":"/data","Driver":"local","Mode":"z","RW":false,"Propagation":""}] null [{"Type":"volume","Source":"notes","Target":"/data","ReadOnly":true}] null null null false
[exit 0]
```

Before the next block: `docker rm -vf mm; docker create --name mm --mount type=bind,source=/home/student/site,target=/data,readonly alpine`

### `docker inspect -f '{{json .Mounts}} {{json .HostConfig.Binds}} {{json .HostConfig.Mounts}} {{json .HostConfig.Tmpfs}} {{json .Config.Volumes}} {{json .HostConfig.VolumesFrom}} {{.HostConfig.ReadonlyRootfs}}' mm`

```text
[{"Type":"bind","Source":"/home/student/site","Destination":"/data","Mode":"","RW":false,"Propagation":"rprivate"}] null [{"Type":"bind","Source":"/home/student/site","Target":"/data","ReadOnly":true}] null null null false
[exit 0]
```

Before the next block: `docker rm -vf mm; docker create --name mm --mount type=bind,source=/home/student/site,target=/data alpine`

### `docker inspect -f '{{json .Mounts}} {{json .HostConfig.Binds}} {{json .HostConfig.Mounts}} {{json .HostConfig.Tmpfs}} {{json .Config.Volumes}} {{json .HostConfig.VolumesFrom}} {{.HostConfig.ReadonlyRootfs}}' mm`

```text
[{"Type":"bind","Source":"/home/student/site","Destination":"/data","Mode":"","RW":true,"Propagation":"rprivate"}] null [{"Type":"bind","Source":"/home/student/site","Target":"/data"}] null null null false
[exit 0]
```

Before the next block: `docker rm -vf mm; docker create --name mm --mount type=tmpfs,target=/data alpine`

### `docker inspect -f '{{json .Mounts}} {{json .HostConfig.Binds}} {{json .HostConfig.Mounts}} {{json .HostConfig.Tmpfs}} {{json .Config.Volumes}} {{json .HostConfig.VolumesFrom}} {{.HostConfig.ReadonlyRootfs}}' mm`

```text
[{"Type":"tmpfs","Source":"","Destination":"/data","Mode":"","RW":true,"Propagation":""}] null [{"Type":"tmpfs","Target":"/data"}] null null null false
[exit 0]
```

Before the next block: `docker rm -vf mm; docker create --name mm --mount type=tmpfs,target=/data,tmpfs-size=1m alpine`

### `docker inspect -f '{{json .Mounts}} {{json .HostConfig.Binds}} {{json .HostConfig.Mounts}} {{json .HostConfig.Tmpfs}} {{json .Config.Volumes}} {{json .HostConfig.VolumesFrom}} {{.HostConfig.ReadonlyRootfs}}' mm`

```text
[{"Type":"tmpfs","Source":"","Destination":"/data","Mode":"","RW":true,"Propagation":""}] null [{"Type":"tmpfs","Target":"/data","TmpfsOptions":{"SizeBytes":1048576}}] null null null false
[exit 0]
```

Before the next block: `docker rm -vf mm; docker create --name mm --mount type=volume,target=/data alpine`

### `docker inspect -f '{{json .Mounts}} {{json .HostConfig.Binds}} {{json .HostConfig.Mounts}} {{json .HostConfig.Tmpfs}} {{json .Config.Volumes}} {{json .HostConfig.VolumesFrom}} {{.HostConfig.ReadonlyRootfs}}' mm`

```text
[{"Type":"volume","Name":"52bbe9ef982c43e04d31574af4f29a3763605872c7c44b3b425d3cdfdb8cf41a","Source":"/var/lib/docker/volumes/52bbe9ef982c43e04d31574af4f29a3763605872c7c44b3b425d3cdfdb8cf41a/_data","Destination":"/data","Driver":"local","Mode":"z","RW":true,"Propagation":""}] null [{"Type":"volume","Target":"/data"}] null null null false
[exit 0]
```

Before the next block: `docker rm -vf mm; docker create --name mm --tmpfs /data alpine`

### `docker inspect -f '{{json .Mounts}} {{json .HostConfig.Binds}} {{json .HostConfig.Mounts}} {{json .HostConfig.Tmpfs}} {{json .Config.Volumes}} {{json .HostConfig.VolumesFrom}} {{.HostConfig.ReadonlyRootfs}}' mm`

```text
[] null null {"/data":""} null null false
[exit 0]
```

Before the next block: `docker rm -vf mm; docker create --name mm --tmpfs /data:size=1m,ro alpine`

### `docker inspect -f '{{json .Mounts}} {{json .HostConfig.Binds}} {{json .HostConfig.Mounts}} {{json .HostConfig.Tmpfs}} {{json .Config.Volumes}} {{json .HostConfig.VolumesFrom}} {{.HostConfig.ReadonlyRootfs}}' mm`

```text
[] null null {"/data":"size=1m,ro"} null null false
[exit 0]
```

Before the next block: `docker rm -vf mm; docker create --name mm -v /data alpine`

### `docker inspect -f '{{json .Mounts}} {{json .HostConfig.Binds}} {{json .HostConfig.Mounts}} {{json .HostConfig.Tmpfs}} {{json .Config.Volumes}} {{json .HostConfig.VolumesFrom}} {{.HostConfig.ReadonlyRootfs}}' mm`

```text
[{"Type":"volume","Name":"e725e81bad6b1e4aea416656db069100b73ea5d294fdab3ac2a711708ca78859","Source":"/var/lib/docker/volumes/e725e81bad6b1e4aea416656db069100b73ea5d294fdab3ac2a711708ca78859/_data","Destination":"/data","Driver":"local","Mode":"","RW":true,"Propagation":""}] null null null {"/data":{}} null false
[exit 0]
```

Before the next block: `docker rm -vf mm; docker create --name mm -v notes:/data:ro alpine`

### `docker inspect -f '{{json .Mounts}} {{json .HostConfig.Binds}} {{json .HostConfig.Mounts}} {{json .HostConfig.Tmpfs}} {{json .Config.Volumes}} {{json .HostConfig.VolumesFrom}} {{.HostConfig.ReadonlyRootfs}}' mm`

```text
[{"Type":"volume","Name":"notes","Source":"/var/lib/docker/volumes/notes/_data","Destination":"/data","Driver":"local","Mode":"ro","RW":false,"Propagation":""}] ["notes:/data:ro"] null null null null false
[exit 0]
```

Before the next block: `docker rm -vf mm; docker create --name mm -v ./site:/data:ro alpine`

### `docker inspect -f '{{json .Mounts}} {{json .HostConfig.Binds}} {{json .HostConfig.Mounts}} {{json .HostConfig.Tmpfs}} {{json .Config.Volumes}} {{json .HostConfig.VolumesFrom}} {{.HostConfig.ReadonlyRootfs}}' mm`

```text
[{"Type":"bind","Source":"/home/student/site","Destination":"/data","Mode":"ro","RW":false,"Propagation":"rprivate"}] ["/home/student/site:/data:ro"] null null null null false
[exit 0]
```

Before the next block: `docker rm -vf mm; docker create --name mm -v notes:/b -v /home/student/site:/a -v /c alpine`

### `docker inspect -f '{{json .Mounts}} {{json .HostConfig.Binds}} {{json .HostConfig.Mounts}} {{json .HostConfig.Tmpfs}} {{json .Config.Volumes}} {{json .HostConfig.VolumesFrom}} {{.HostConfig.ReadonlyRootfs}}' mm`

```text
[{"Type":"bind","Source":"/home/student/site","Destination":"/a","Mode":"","RW":true,"Propagation":"rprivate"},{"Type":"volume","Name":"notes","Source":"/var/lib/docker/volumes/notes/_data","Destination":"/b","Driver":"local","Mode":"z","RW":true,"Propagation":""},{"Type":"volume","Name":"5502f4918cbec67acfa40cba98ef7aa17593787b1643f35d27cfb206061c5f09","Source":"/var/lib/docker/volumes/5502f4918cbec67acfa40cba98ef7aa17593787b1643f35d27cfb206061c5f09/_data","Destination":"/c","Driver":"local","Mode":"","RW":true,"Propagation":""}] ["notes:/b","/home/student/site:/a"] null null {"/c":{}} null false
[exit 0]
```

Before the next block: `docker rm -vf mm; docker create --name mm --read-only alpine`

### `docker inspect -f '{{json .Mounts}} {{json .HostConfig.Binds}} {{json .HostConfig.Mounts}} {{json .HostConfig.Tmpfs}} {{json .Config.Volumes}} {{json .HostConfig.VolumesFrom}} {{.HostConfig.ReadonlyRootfs}}' mm`

```text
[] null null null null null true
[exit 0]
```

Before the next block: `docker rm -vf mm; docker create --name mm --volumes-from web alpine`

### `docker inspect -f '{{json .Mounts}} {{json .HostConfig.Binds}} {{json .HostConfig.Mounts}} {{json .HostConfig.Tmpfs}} {{json .Config.Volumes}} {{json .HostConfig.VolumesFrom}} {{.HostConfig.ReadonlyRootfs}}' mm`

```text
[{"Type":"volume","Name":"site","Source":"/var/lib/docker/volumes/site/_data","Destination":"/usr/share/nginx/html","Driver":"local","Mode":"","RW":true,"Propagation":""}] null null null null ["web"] false
[exit 0]
```

Before the next block: `docker rm -vf mm; docker create --name mm --volumes-from web:ro --volumes-from one alpine`

### `docker inspect -f '{{json .Mounts}} {{json .HostConfig.Binds}} {{json .HostConfig.Mounts}} {{json .HostConfig.Tmpfs}} {{json .Config.Volumes}} {{json .HostConfig.VolumesFrom}} {{.HostConfig.ReadonlyRootfs}}' mm`

```text
[{"Type":"volume","Name":"notes","Source":"/var/lib/docker/volumes/notes/_data","Destination":"/data","Driver":"local","Mode":"","RW":true,"Propagation":""},{"Type":"volume","Name":"site","Source":"/var/lib/docker/volumes/site/_data","Destination":"/usr/share/nginx/html","Driver":"local","Mode":"","RW":false,"Propagation":""}] null null null null ["web:ro","one"] false
[exit 0]
```
### `docker run --rm --volumes-from nope alpine true`

```text
docker: Error response from daemon: No such container: nope

Run 'docker run --help' for more information
[exit 125]
```

### `docker run --rm --volumes-from web:nope alpine true`

```text
docker: Error response from daemon: invalid mode: nope

Run 'docker run --help' for more information
[exit 125]
```

### `docker run --rm --volumes-from one alpine cat /data/a.txt`

```text
first
[exit 0]
```

### `docker run --rm --volumes-from one:ro alpine sh -c 'echo x > /data/b'`

```text
sh: line 0: can't create /data/b: Read-only file system
[exit 1]
```

### `docker run --rm -v x:/data --tmpfs /data alpine true`

```text
(no output)
[exit 0]
```

### `docker run --rm --tmpfs data alpine true`

```text
docker: Error response from daemon: invalid mount path: 'data' mount path must be absolute

Run 'docker run --help' for more information
[exit 125]
```

### `docker run --rm --tmpfs /data:nope alpine true`

```text
docker: Error response from daemon: invalid tmpfs option "nope"

Run 'docker run --help' for more information
[exit 125]
```

### `docker ps -a --format '{{.Names}}: {{.Mounts}} {{.LocalVolumes}}'`

```text
bound: /home/student/… 0
web: site 1
one: notes 1
[exit 0]
```

### `docker ps -a --filter volume=notes --format '{{.Names}}'`

```text
one
[exit 0]
```

### `docker ps -a --filter volume=/data --format '{{.Names}}'`

```text
one
[exit 0]
```

## Removing, copying, committing, images with VOLUME, users, busy mounts

### `docker rm -f an1`

```text
an1
[exit 0]
```

### `docker inspect -f '{{len .Mounts}}' an2`

```text
2
[exit 0]
```

### `docker rm -fv an2`

```text
an2
[exit 0]
```

### `docker volume ls --filter name=named1`

```text
DRIVER    VOLUME NAME
local     named1
[exit 0]
```

### `docker run --rm -v named2:/data -v /gone alpine sh -c 'echo a > /data/a; echo b > /gone/b'`

```text
(no output)
[exit 0]
```

### `docker volume ls --filter name=named2`

```text
DRIVER    VOLUME NAME
local     named2
[exit 0]
```

Before the next blocks: `docker run -d --name cv -v cvol:/data -v ./site:/site:ro alpine sh -c 'echo inside > /data/in.txt; echo own > /own.txt; sleep 1000'`

### `docker cp cv:/data/in.txt ./in.txt && cat in.txt`

```text
inside
[exit 0]
```

### `docker cp site/index.html cv:/data/`

```text
(no output)
[exit 0]
```

### `docker exec cv ls -l /data`

```text
total 8
-rw-r--r--    1 root     root             7 Jan  2 12:19 in.txt
-rw-rw-r--    1 1000     1000            30 Jan  2 12:16 index.html
[exit 0]
```

### `docker cp in.txt cv:/site/`

```text
Error response from daemon: mounted volume is marked read-only
[exit 1]
```

### `docker cp cv:/site/index.html ./i3.html && cat i3.html`

```text
<h1>Hello from my folder</h1>
[exit 0]
```

### `docker diff cv`

```text
A /data
A /own.txt
A /site
[exit 0]
```

### `docker commit cv cvimg:1 | cut -c1-7`

```text
sha256:
[exit 0]
```

### `docker run --rm cvimg:1 ls -la /data /own.txt`

```text
-rw-r--r--    1 root     root             4 Jan  2 12:19 /own.txt

/data:
total 8
drwxr-xr-x    2 root     root          4096 Jan  2 12:19 .
drwxr-xr-x    1 root     root          4096 Jan  2 12:19 ..
[exit 0]
```

### `docker stop -t 0 cv`

```text
cv
[exit 0]
```

### `docker cp cv:/data/in.txt ./in2.txt && cat in2.txt`

```text
inside
[exit 0]
```

### `docker cp in.txt cv:/data/new.txt`

```text
(no output)
[exit 0]
```

### `docker run --rm -v cvol:/data alpine ls /data`

```text
in.txt
index.html
new.txt
[exit 0]
```

Before the next blocks, the image `vimg` was built from `FROM alpine`, `RUN mkdir /data && echo "from the image" > /data/start.txt`, `VOLUME /data`, `CMD ["ls", "/data"]`

### `docker run --name vc vimg`

```text
start.txt
[exit 0]
```

### `docker inspect -f '{{json .Mounts}} {{json .HostConfig.Binds}} {{json .Config.Volumes}}' vc`

```text
[{"Type":"volume","Name":"4126e96f8f7fc5596ea7245e499044c8e576b53b29f7fb5a9aad93b5a2ec51cc","Source":"/var/lib/docker/volumes/4126e96f8f7fc5596ea7245e499044c8e576b53b29f7fb5a9aad93b5a2ec51cc/_data","Destination":"/data","Driver":"local","Mode":"","RW":true,"Propagation":""}] null {"/data":{}}
[exit 0]
```

### `docker run --rm -v vvol:/data vimg`

```text
start.txt
[exit 0]
```

### `docker run --rm -v ./site:/data vimg`

```text
index.html
sub
[exit 0]
```

### `docker run --rm -v ./site:/data alpine sh -c 'ls -l /; cd /data && pwd'`

```text
total 60
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 bin
drwxrwxr-x    3 1000     1000          4096 Jan  2 12:16 data
drwxr-xr-x    5 root     root           340 Jan  2 12:19 dev
drwxr-xr-x    1 root     root          4096 Jan  2 12:19 etc
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 home
drwxr-xr-x    6 root     root          4096 Dec 15 11:44 lib
drwxr-xr-x    5 root     root          4096 Dec 15 11:44 media
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 mnt
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 opt
dr-xr-xr-x  336 root     root             0 Jan  2 12:19 proc
drwx------    2 root     root          4096 Dec 15 11:44 root
drwxr-xr-x    3 root     root          4096 Dec 15 11:44 run
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 sbin
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 srv
dr-xr-xr-x   13 root     root             0 Jan  2 12:19 sys
drwxrwxrwt    2 root     root          4096 Dec 15 11:44 tmp
drwxr-xr-x    7 root     root          4096 Dec 15 11:44 usr
drwxr-xr-x   11 root     root          4096 Dec 15 11:44 var
/data
[exit 0]
```

### `docker run --rm -u 1000 -v uvol:/data alpine touch /data/a`

```text
touch: /data/a: Permission denied
[exit 1]
```

### `docker run --rm -u 1000 -v ./site:/data alpine touch /data/a`

```text
(no output)
[exit 0]
```

### `ls -l site`

```text
total 8
-rw-r--r-- 1 node root    0 Jan  2 12:19 a
-rw-rw-r-- 1 node node   30 Jan  2 12:16 index.html
drwxr-xr-x 2 root root 4096 Jan  2 12:16 sub
[exit 0]
```

### `docker run --rm -v ./site:/data node:24-alpine ls -l /data`

```text
total 8
-rw-r--r--    1 node     root             0 Jan  2 12:19 a
-rw-rw-r--    1 node     node            30 Jan  2 12:16 index.html
drwxr-xr-x    2 root     root          4096 Jan  2 12:16 sub
[exit 0]
```

### `docker run --rm -v ./site:/data ubuntu ls -l /data`

```text
total 8
-rw-r--r-- 1 ubuntu root      0 Jan  2 12:19 a
-rw-rw-r-- 1 ubuntu ubuntu   30 Jan  2 12:16 index.html
drwxr-xr-x 2 root   root   4096 Jan  2 12:16 sub
[exit 0]
```

### `docker run --rm -v vvol:/a -v vvol:/b alpine sh -c 'echo x > /a/x; ls /b'`

```text
start.txt
x
[exit 0]
```

### `docker run --rm -v ./site:/data -v vvol:/data/inner alpine ls -l /data`

```text
total 12
-rw-r--r--    1 1000     root             0 Jan  2 12:19 a
-rw-rw-r--    1 1000     1000            30 Jan  2 12:16 index.html
drwxr-xr-x    2 root     root          4096 Jan  2 12:19 inner
drwxr-xr-x    2 root     root          4096 Jan  2 12:16 sub
[exit 0]
```

### `ls -l site`

```text
total 12
-rw-r--r-- 1 node root    0 Jan  2 12:19 a
-rw-rw-r-- 1 node node   30 Jan  2 12:16 index.html
drwxr-xr-x 2 root root 4096 Jan  2 12:19 inner
drwxr-xr-x 2 root root 4096 Jan  2 12:16 sub
[exit 0]
```

### `docker run --rm -v vvol:/data alpine rm -rf /data`

```text
rm: can't remove '/data': Resource busy
[exit 1]
```

### `docker run --rm -v vvol:/data alpine ls /data`

```text
(no output)
[exit 0]
```

### `docker run --rm -v vvol:/data ubuntu rm -rf /data`

```text
rm: cannot remove '/data': Device or resource busy
[exit 1]
```

### `docker run --rm -v vvol:/data alpine mv /data /d2`

```text
mv: can't rename '/data': Resource busy
[exit 1]
```

### `docker run --rm -v vvol:/etc alpine ls /etc`

```text
alpine-release
apk
busybox-paths.d
crontabs
fstab
group
hostname
hosts
inittab
issue
logrotate.d
modprobe.d
modules
modules-load.d
motd
mtab
network
nsswitch.conf
opt
os-release
passwd
periodic
profile
profile.d
protocols
resolv.conf
secfixes.d
securetty
services
shadow
shells
ssl
ssl1.1
sysctl.conf
sysctl.d
udhcpc
[exit 0]
```

### `docker run --rm -v vvol2:/etc alpine ls -ld /etc`

```text
drwxr-xr-x   17 root     root          4096 Jan  2 12:19 /etc
[exit 0]
```

### `docker run --rm -v vvol:/data:rw alpine true`

```text
(no output)
[exit 0]
```

### `docker run -d --name gone -v ./gone:/data alpine sleep 100`

```text
51451d6b930fce0e58bca5042ad0933141ac35c52fcbfeff722a01e1a93e4e1e
[exit 0]
```

### `rmdir gone`

```text
(no output)
[exit 0]
```

### `docker exec gone sh -c 'echo hi > /data/a'`

```text
sh: line 0: can't create /data/a: nonexistent directory
[exit 1]
```

### `docker ps --filter name=gone --format '{{.Mounts}}'`

```text
/home/student/…
[exit 0]
```

### `docker ps --no-trunc --filter name=gone --format '{{.Mounts}}'`

```text
/home/student/gone
[exit 0]
```
