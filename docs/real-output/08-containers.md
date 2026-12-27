# Real output: Running and managing containers

Recorded from Docker client and engine 29.10.2 (build 57d3ebd), running in an isolated `docker:29.10.2-dind` container, in a terminal 160 columns wide, with colors removed. The commands ran as the user `student` in `/home/student/notes`. Each block shows the command, exactly what it printed, and its exit code in square brackets. Trailing blank lines are not kept.

That engine has IPv6 turned on, so published ports also show a `[::]` binding, such as `0.0.0.0:8080->80/tcp, [::]:8080->80/tcp`. The simulated host has no IPv6 and prints only the `0.0.0.0` part, as in [01-images-containers-volumes-networks.md](01-images-containers-volumes-networks.md). The recording host had 2 CPUs and its own memory size; use the simulated host values from [08-simulator-spec.md](../08-simulator-spec.md) instead.

These ran without a terminal, as in a pipe: `timeout 3 docker logs -f --tail 1 web; echo ...`, `ls -la`, `timeout -s INT 3 docker run --name fg -p 8080:80 nginx:alpine; echo ...`. Where a command appears twice, only the second one ran without a terminal.

A pull is recorded without a terminal and rebuilt as its last screen: one line per layer with its final status.

The container named `web3` came from an earlier step that was renamed, and stayed running until the end of this recording.

## `docker ps`

```text
CONTAINER ID   IMAGE     COMMAND   CREATED   STATUS    PORTS     NAMES
[exit 0]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE     COMMAND   CREATED   STATUS    PORTS     NAMES
[exit 0]
```

## `docker run -d --name web -p 8080:80 nginx:alpine`

```text
825848629f4f39b95d67775a144e50bebdb3a04a01f9f8bb19a882c11c092b0b
[exit 0]
```

## `docker ps`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED         STATUS         PORTS                                     NAMES
825848629f4f   nginx:alpine   "/docker-entrypoint.…"   8 seconds ago   Up 6 seconds   0.0.0.0:8080->80/tcp, [::]:8080->80/tcp   web
[exit 0]
```

## `docker ps --no-trunc`

```text
CONTAINER ID                                                       IMAGE          COMMAND                                          CREATED         STATUS         PORTS                                     NAMES
825848629f4f39b95d67775a144e50bebdb3a04a01f9f8bb19a882c11c092b0b   nginx:alpine   "/docker-entrypoint.sh nginx -g 'daemon off;'"   8 seconds ago   Up 6 seconds   0.0.0.0:8080->80/tcp, [::]:8080->80/tcp   web
[exit 0]
```

## `docker ps -s`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED         STATUS         PORTS                                     NAMES     SIZE
825848629f4f   nginx:alpine   "/docker-entrypoint.…"   9 seconds ago   Up 6 seconds   0.0.0.0:8080->80/tcp, [::]:8080->80/tcp   web       81.9kB (virtual 73.5MB)
[exit 0]
```

## `docker ps -q`

```text
825848629f4f
[exit 0]
```

## `docker ps -l`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED         STATUS         PORTS                                     NAMES
825848629f4f   nginx:alpine   "/docker-entrypoint.…"   9 seconds ago   Up 7 seconds   0.0.0.0:8080->80/tcp, [::]:8080->80/tcp   web
[exit 0]
```

## `docker ps -n 1`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED         STATUS         PORTS                                     NAMES
825848629f4f   nginx:alpine   "/docker-entrypoint.…"   9 seconds ago   Up 7 seconds   0.0.0.0:8080->80/tcp, [::]:8080->80/tcp   web
[exit 0]
```

## `docker ps --format '{{.Names}}'`

```text
web
[exit 0]
```

## `docker ps --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}'`

```text
NAMES     STATUS         PORTS
web       Up 7 seconds   0.0.0.0:8080->80/tcp, [::]:8080->80/tcp
[exit 0]
```

## `docker ps --format '{{.ID}} {{.Image}} {{.Command}} {{.CreatedAt}} {{.RunningFor}} {{.State}}'`

```text
825848629f4f nginx:alpine "/docker-entrypoint.…" 2026-12-27 20:38:00 +0000 UTC 10 seconds ago running
[exit 0]
```

## `docker ps --format '{{json .}}'`

```text
{"Command":"\"/docker-entrypoint.…\"","CreatedAt":"2026-12-27 20:38:00 +0000 UTC","HealthStatus":"none","ID":"825848629f4f","Image":"nginx:alpine","Labels":"maintainer=NGINX Docker Maintainers \u003cdocker-maint@nginx.com\u003e","LocalVolumes":"0","Mounts":"","Names":"web","Networks":"bridge","Platform":{"architecture":"amd64","os":"linux"},"Ports":"0.0.0.0:8080-\u003e80/tcp, [::]:8080-\u003e80/tcp","RunningFor":"10 seconds ago","Size":"81.9kB (virtual 73.5MB)","State":"running","Status":"Up 8 seconds"}
[exit 0]
```

## `docker ps --filter name=web`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED          STATUS         PORTS                                     NAMES
825848629f4f   nginx:alpine   "/docker-entrypoint.…"   10 seconds ago   Up 8 seconds   0.0.0.0:8080->80/tcp, [::]:8080->80/tcp   web
[exit 0]
```

## `docker ps --filter status=running`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED          STATUS         PORTS                                     NAMES
825848629f4f   nginx:alpine   "/docker-entrypoint.…"   11 seconds ago   Up 8 seconds   0.0.0.0:8080->80/tcp, [::]:8080->80/tcp   web
[exit 0]
```

## `docker ps --filter status=exited`

```text
CONTAINER ID   IMAGE     COMMAND   CREATED   STATUS    PORTS     NAMES
[exit 0]
```

## `docker ps --filter ancestor=nginx:alpine`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED          STATUS         PORTS                                     NAMES
825848629f4f   nginx:alpine   "/docker-entrypoint.…"   11 seconds ago   Up 9 seconds   0.0.0.0:8080->80/tcp, [::]:8080->80/tcp   web
[exit 0]
```

## `docker container ls`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED          STATUS         PORTS                                     NAMES
825848629f4f   nginx:alpine   "/docker-entrypoint.…"   12 seconds ago   Up 9 seconds   0.0.0.0:8080->80/tcp, [::]:8080->80/tcp   web
[exit 0]
```

## `docker logs web`

```text
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: Getting the checksum of /etc/nginx/conf.d/default.conf
10-listen-on-ipv6-by-default.sh: info: Enabled listen on IPv6 in /etc/nginx/conf.d/default.conf
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2026/12/27 20:38:05 [notice] 1#1: using the "epoll" event method
2026/12/27 20:38:05 [notice] 1#1: nginx/1.31.11
2026/12/27 20:38:05 [notice] 1#1: built by gcc 15.2.0 (Alpine 15.2.0)
2026/12/27 20:38:05 [notice] 1#1: OS: Linux 6.18.58.1-microsoft-standard-WSL2
2026/12/27 20:38:05 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1048576:1048576
2026/12/27 20:38:05 [notice] 1#1: start worker processes
2026/12/27 20:38:05 [notice] 1#1: start worker process 30
2026/12/27 20:38:05 [notice] 1#1: start worker process 31
[exit 0]
```

## `docker logs -t web`

```text
2026-12-27T20:38:05.502028400Z /docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
2026-12-27T20:38:05.516392236Z /docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
2026-12-27T20:38:05.516413619Z /docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
2026-12-27T20:38:05.606721675Z 10-listen-on-ipv6-by-default.sh: info: Getting the checksum of /etc/nginx/conf.d/default.conf
2026-12-27T20:38:05.787719945Z 10-listen-on-ipv6-by-default.sh: info: Enabled listen on IPv6 in /etc/nginx/conf.d/default.conf
2026-12-27T20:38:05.789875418Z /docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
2026-12-27T20:38:05.795846908Z /docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
2026-12-27T20:38:05.847075533Z /docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
2026-12-27T20:38:05.855865170Z /docker-entrypoint.sh: Configuration complete; ready for start up
2026-12-27T20:38:05.955554751Z 2026/12/27 20:38:05 [notice] 1#1: using the "epoll" event method
2026-12-27T20:38:05.955596052Z 2026/12/27 20:38:05 [notice] 1#1: nginx/1.31.11
2026-12-27T20:38:05.955631885Z 2026/12/27 20:38:05 [notice] 1#1: built by gcc 15.2.0 (Alpine 15.2.0)
2026-12-27T20:38:05.955639892Z 2026/12/27 20:38:05 [notice] 1#1: OS: Linux 6.18.58.1-microsoft-standard-WSL2
2026-12-27T20:38:05.955644188Z 2026/12/27 20:38:05 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1048576:1048576
2026-12-27T20:38:05.955648288Z 2026/12/27 20:38:05 [notice] 1#1: start worker processes
2026-12-27T20:38:05.957257376Z 2026/12/27 20:38:05 [notice] 1#1: start worker process 30
2026-12-27T20:38:05.957311077Z 2026/12/27 20:38:05 [notice] 1#1: start worker process 31
[exit 0]
```

## `docker logs --tail 4 web`

```text
2026/12/27 20:38:05 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1048576:1048576
2026/12/27 20:38:05 [notice] 1#1: start worker processes
2026/12/27 20:38:05 [notice] 1#1: start worker process 30
2026/12/27 20:38:05 [notice] 1#1: start worker process 31
[exit 0]
```

## `docker logs --tail 0 web`

```text
(no output)
[exit 0]
```

## `docker logs -n 2 web`

```text
2026/12/27 20:38:05 [notice] 1#1: start worker process 30
2026/12/27 20:38:05 [notice] 1#1: start worker process 31
[exit 0]
```

## `docker logs --since 1h web`

```text
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: Getting the checksum of /etc/nginx/conf.d/default.conf
10-listen-on-ipv6-by-default.sh: info: Enabled listen on IPv6 in /etc/nginx/conf.d/default.conf
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2026/12/27 20:38:05 [notice] 1#1: using the "epoll" event method
2026/12/27 20:38:05 [notice] 1#1: nginx/1.31.11
2026/12/27 20:38:05 [notice] 1#1: built by gcc 15.2.0 (Alpine 15.2.0)
2026/12/27 20:38:05 [notice] 1#1: OS: Linux 6.18.58.1-microsoft-standard-WSL2
2026/12/27 20:38:05 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1048576:1048576
2026/12/27 20:38:05 [notice] 1#1: start worker processes
2026/12/27 20:38:05 [notice] 1#1: start worker process 30
2026/12/27 20:38:05 [notice] 1#1: start worker process 31
[exit 0]
```

## `timeout 3 docker logs -f --tail 1 web; echo "[timeout ended it with $?]"`

```text
2026/12/27 20:38:05 [notice] 1#1: start worker process 31
[timeout ended it with 124]
[exit 0]
```

## `docker exec web cat /etc/os-release`

```text
NAME="Alpine Linux"
ID=alpine
VERSION_ID=3.24.4
PRETTY_NAME="Alpine Linux v3.24"
HOME_URL="https://alpinelinux.org/"
BUG_REPORT_URL="https://gitlab.alpinelinux.org/alpine/aports/-/issues"
[exit 0]
```

## `docker exec web ls`

```text
bin
dev
docker-entrypoint.d
docker-entrypoint.sh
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

## `docker exec web ls /`

```text
bin
dev
docker-entrypoint.d
docker-entrypoint.sh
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

## `docker exec -t web ls /`

```text
bin                   docker-entrypoint.sh  lib                   opt                   run                   sys                   var
dev                   etc                   media                 proc                  sbin                  tmp
docker-entrypoint.d   home                  mnt                   root                  srv                   usr
[exit 0]
```

## `docker exec web ls -l /usr/share/nginx/html`

```text
total 8
-rw-r--r--    1 root     root           497 Dec  2 18:21 50x.html
-rw-r--r--    1 root     root           896 Dec  2 18:21 index.html
[exit 0]
```

## `docker exec web cat /usr/share/nginx/html/index.html`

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

## `docker exec web hostname`

```text
825848629f4f
[exit 0]
```

## `docker exec web nosuchcmd`

```text
OCI runtime exec failed: exec failed: unable to start container process: exec: "nosuchcmd": executable file not found in $PATH
[exit 127]
```

## `docker exec web bash`

```text
OCI runtime exec failed: exec failed: unable to start container process: exec: "bash": executable file not found in $PATH
[exit 127]
```

## `docker exec web sh -c 'exit 5'`

```text
(no output)
[exit 5]
```

## `docker exec -u nobody web id`

```text
uid=65534(nobody) gid=65534(nobody) groups=65534(nobody)
[exit 0]
```

## `docker exec web id`

```text
uid=0(root) gid=0(root) groups=0(root),0(root),1(bin),2(daemon),3(sys),4(adm),6(disk),10(wheel),11(floppy),20(dialout),26(tape),27(video)
[exit 0]
```

## `docker exec -w /etc web pwd`

```text
/etc
[exit 0]
```

## `docker exec -e A=1 web sh -c 'echo $A'`

```text
1
[exit 0]
```

## `docker exec -d web sleep 1`

```text
(no output)
[exit 0]
```

## `docker exec nope ls`

```text
Error response from daemon: No such container: nope
[exit 1]
```

## `docker top web`

```text
PID                 USER                TIME                COMMAND
9844                root                0:00                nginx: master process nginx -g daemon off;
9905                101                 0:00                nginx: worker process
9906                101                 0:00                nginx: worker process
10746               root                0:00                sleep 1
[exit 0]
```

## `docker stats --no-stream`

```text
CONTAINER ID   NAME      CPU %     MEM USAGE / LIMIT     MEM %     NET I/O         BLOCK I/O         PIDS
825848629f4f   web       0.08%     4.859MiB / 3.292GiB   0.14%     1.18kB / 126B   10.3MB / 8.19kB   3
[exit 0]
```

## `docker stats --no-stream web`

```text
CONTAINER ID   NAME      CPU %     MEM USAGE / LIMIT     MEM %     NET I/O         BLOCK I/O         PIDS
825848629f4f   web       0.00%     4.859MiB / 3.292GiB   0.14%     1.18kB / 126B   10.3MB / 8.19kB   3
[exit 0]
```

## `docker stats --no-stream nope`

```text
Error response from daemon: No such container: nope
[exit 1]
```

## `docker port web`

```text
80/tcp -> 0.0.0.0:8080
80/tcp -> [::]:8080
[exit 0]
```

## `docker port web 80`

```text
0.0.0.0:8080
[::]:8080
[exit 0]
```

## `docker port web 80/tcp`

```text
0.0.0.0:8080
[::]:8080
[exit 0]
```

## `docker port web 81`

```text
no public port '81' published for web
[exit 1]
```

## `docker port web 80/udp`

```text
no public port '80/udp' published for web
[exit 1]
```

## `docker diff web`

```text
C /var
C /var/cache
C /var/cache/nginx
A /var/cache/nginx/client_temp
A /var/cache/nginx/fastcgi_temp
A /var/cache/nginx/proxy_temp
A /var/cache/nginx/scgi_temp
A /var/cache/nginx/uwsgi_temp
C /etc
C /etc/nginx
C /etc/nginx/conf.d
C /etc/nginx/conf.d/default.conf
C /run
A /run/nginx.pid
[exit 0]
```

## `docker exec web touch /tmp/hello`

```text
(no output)
[exit 0]
```

## `docker exec web rm /etc/nginx/conf.d/default.conf`

```text
(no output)
[exit 0]
```

## `docker diff web`

```text
C /tmp
A /tmp/hello
C /etc
C /etc/nginx
C /etc/nginx/conf.d
D /etc/nginx/conf.d/default.conf
C /run
A /run/nginx.pid
C /var
C /var/cache
C /var/cache/nginx
A /var/cache/nginx/scgi_temp
A /var/cache/nginx/uwsgi_temp
A /var/cache/nginx/client_temp
A /var/cache/nginx/fastcgi_temp
A /var/cache/nginx/proxy_temp
[exit 0]
```

## `docker cp web:/etc/hostname ./h`

```text
Successfully copied 13B (transferred 2.05kB) to /home/student/notes/h
[exit 0]
```

## `docker cp ./h web:/tmp/`

```text
Successfully copied 13B (transferred 2.05kB) to web:/tmp/
[exit 0]
```

## `docker cp ./h web:/tmp/h2`

```text
Successfully copied 13B (transferred 2.05kB) to web:/tmp/h2
[exit 0]
```

## `docker cp web:/nope ./x`

```text
Error response from daemon: Could not find the file /nope in container web
[exit 1]
```

## `docker cp nope:/etc/hostname ./x`

```text
Error response from daemon: No such container: nope
[exit 1]
```

## `docker cp web:/etc/nginx ./nginx-conf`

```text
Successfully copied 16.9kB to /home/student/notes/nginx-conf
[exit 0]
```

## `docker cp ./nothere web:/tmp/`

```text
lstat /home/student/notes/nothere: no such file or directory
[exit 1]
```

## `ls -la`

```text
total 16
drwxr-xr-x 3 student root    4096 Dec 27 20:38 .
drwxr-sr-x 3 student student 4096 Dec 27 20:36 ..
-rw-r--r-- 1 student student   13 Dec 27 20:38 h
drwxr-xr-x 3 student student 4096 Dec  9 21:14 nginx-conf
[exit 0]
```

## `docker update --cpus 1 web`

```text
web
[exit 0]
```

## `docker update --memory 64m web`

```text
Error response from daemon: Cannot update container 825848629f4f39b95d67775a144e50bebdb3a04a01f9f8bb19a882c11c092b0b: Memory limit should be smaller than already set memoryswap limit, update the memoryswap at the same time
[exit 1]
```

## `docker update --memory 64m --memory-swap 128m web`

```text
web
[exit 0]
```

## `docker update --restart always web`

```text
web
[exit 0]
```

## `docker update web`

```text
you must provide one or more flags when using this command
[exit 1]
```

## `docker update --cpus 1 nope`

```text
Error response from daemon: No such container: nope
[exit 1]
```

## `docker inspect web`

```text
[
    {
        "Id": "825848629f4f39b95d67775a144e50bebdb3a04a01f9f8bb19a882c11c092b0b",
        "Created": "2026-12-27T20:38:00.157993877Z",
        "Path": "/docker-entrypoint.sh",
        "Args": [
            "nginx",
            "-g",
            "daemon off;"
        ],
        "State": {
            "Status": "running",
            "Running": true,
            "Paused": false,
            "Restarting": false,
            "OOMKilled": false,
            "Dead": false,
            "Pid": 9844,
            "ExitCode": 0,
            "Error": "",
            "StartedAt": "2026-12-27T20:38:02.368258403Z",
            "FinishedAt": "0001-01-01T00:00:00Z"
        },
        "Image": "sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8",
        "ResolvConfPath": "/var/lib/docker/containers/825848629f4f39b95d67775a144e50bebdb3a04a01f9f8bb19a882c11c092b0b/resolv.conf",
        "HostnamePath": "/var/lib/docker/containers/825848629f4f39b95d67775a144e50bebdb3a04a01f9f8bb19a882c11c092b0b/hostname",
        "HostsPath": "/var/lib/docker/containers/825848629f4f39b95d67775a144e50bebdb3a04a01f9f8bb19a882c11c092b0b/hosts",
        "LogPath": "/var/lib/docker/containers/825848629f4f39b95d67775a144e50bebdb3a04a01f9f8bb19a882c11c092b0b/825848629f4f39b95d67775a144e50bebdb3a04a01f9f8bb19a882c11c092b0b-json.log",
        "Name": "/web",
        "RestartCount": 0,
        "Driver": "overlayfs",
        "Platform": "linux",
        "MountLabel": "",
        "ProcessLabel": "",
        "AppArmorProfile": "",
        "ExecIDs": null,
        "HostConfig": {
            "Binds": null,
            "ContainerIDFile": "",
            "LogConfig": {
                "Type": "json-file",
                "Config": {}
            },
            "NetworkMode": "bridge",
            "PortBindings": {
                "80/tcp": [
                    {
                        "HostIp": "",
                        "HostPort": "8080"
                    }
                ]
            },
            "RestartPolicy": {
                "Name": "always",
                "MaximumRetryCount": 0
            },
            "AutoRemove": false,
            "VolumeDriver": "",
            "VolumesFrom": null,
            "ConsoleSize": [
                50,
                160
            ],
            "CapAdd": null,
            "CapDrop": null,
            "CgroupnsMode": "private",
            "Dns": null,
            "DnsOptions": [],
            "DnsSearch": [],
            "ExtraHosts": null,
            "GroupAdd": null,
            "IpcMode": "private",
            "Cgroup": "",
            "Links": null,
            "OomScoreAdj": 0,
            "PidMode": "",
            "Privileged": false,
            "PublishAllPorts": false,
            "ReadonlyRootfs": false,
            "SecurityOpt": null,
            "UTSMode": "",
            "UsernsMode": "",
            "ShmSize": 67108864,
            "Runtime": "runc",
            "Isolation": "",
            "CpuShares": 0,
            "Memory": 67108864,
            "NanoCpus": 1000000000,
            "CgroupParent": "",
            "BlkioWeight": 0,
            "BlkioWeightDevice": [],
            "BlkioDeviceReadBps": [],
            "BlkioDeviceWriteBps": [],
            "BlkioDeviceReadIOps": [],
            "BlkioDeviceWriteIOps": [],
            "CpuPeriod": 0,
            "CpuQuota": 0,
            "CpuRealtimePeriod": 0,
            "CpuRealtimeRuntime": 0,
            "CpusetCpus": "",
            "CpusetMems": "",
            "Devices": [],
            "DeviceCgroupRules": null,
            "DeviceRequests": null,
            "MemoryReservation": 0,
            "MemorySwap": 134217728,
            "MemorySwappiness": null,
            "OomKillDisable": null,
            "PidsLimit": null,
            "Ulimits": null,
            "CpuCount": 0,
            "CpuPercent": 0,
            "IOMaximumIOps": 0,
            "IOMaximumBandwidth": 0,
            "MaskedPaths": [
                "/proc/acpi",
                "/proc/asound",
                "/proc/interrupts",
                "/proc/kcore",
                "/proc/keys",
                "/proc/latency_stats",
                "/proc/sched_debug",
                "/proc/scsi",
                "/proc/timer_list",
                "/proc/timer_stats",
                "/sys/devices/virtual/powercap",
                "/sys/firmware"
            ],
            "ReadonlyPaths": [
                "/proc/bus",
                "/proc/fs",
                "/proc/irq",
                "/proc/sys",
                "/proc/sysrq-trigger"
            ]
        },
        "Storage": {
            "RootFS": {
                "Snapshot": {
                    "Name": "overlayfs"
                }
            }
        },
        "Mounts": [],
        "Config": {
            "Hostname": "825848629f4f",
            "Domainname": "",
            "User": "",
            "AttachStdin": false,
            "AttachStdout": false,
            "AttachStderr": false,
            "ExposedPorts": {
                "80/tcp": {}
            },
            "Tty": false,
            "OpenStdin": false,
            "StdinOnce": false,
            "Env": [
                "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
                "NGINX_VERSION=1.31.11",
                "PKG_RELEASE=1",
                "DYNPKG_RELEASE=1",
                "NJS_VERSION=1.0.2",
                "NJS_RELEASE=1",
                "ACME_VERSION=0.4.2"
            ],
            "Cmd": [
                "nginx",
                "-g",
                "daemon off;"
            ],
            "Image": "nginx:alpine",
            "Volumes": null,
            "WorkingDir": "/",
            "Entrypoint": [
                "/docker-entrypoint.sh"
            ],
            "Labels": {
                "maintainer": "NGINX Docker Maintainers <docker-maint@nginx.com>"
            },
            "StopSignal": "SIGQUIT"
        },
        "NetworkSettings": {
            "SandboxID": "9a3e878535453d2fc5e5acab65e182c9420d11952dabf7d9279e3e225345b567",
            "SandboxKey": "/var/run/docker/netns/9a3e87853545",
            "Ports": {
                "80/tcp": [
                    {
                        "HostIp": "0.0.0.0",
                        "HostPort": "8080"
                    },
                    {
                        "HostIp": "::",
                        "HostPort": "8080"
                    }
                ]
            },
            "Networks": {
                "bridge": {
                    "IPAMConfig": null,
                    "Links": null,
                    "Aliases": null,
                    "DriverOpts": null,
                    "GwPriority": 0,
                    "NetworkID": "ffe02fcff5d901d873be6952310366de76b05ea792478043505cef91f7090011",
                    "EndpointID": "48f47aa6f32baef2197ce89e68fefbd793a766626f8a0481144de12b38ba6e66",
                    "Gateway": "172.18.0.1",
                    "IPAddress": "172.18.0.2",
                    "MacAddress": "26:df:fa:66:d5:9c",
                    "IPPrefixLen": 16,
                    "IPv6Gateway": "",
                    "GlobalIPv6Address": "",
                    "GlobalIPv6PrefixLen": 0,
                    "DNSNames": null
                }
            }
        },
        "ImageManifestDescriptor": {
            "mediaType": "application/vnd.oci.image.manifest.v1+json",
            "digest": "sha256:fce2b71d84902b403d4049ba71a7d04131a6f22e9d3229bca6bbd9e9bb367b3e",
            "size": 2497,
            "annotations": {
                "com.docker.official-images.bashbrew.arch": "amd64",
                "org.opencontainers.image.base.digest": "sha256:b8531367f5ed1f740e8e59be83d6b08007fabae57e7940f200254e031b375a27",
                "org.opencontainers.image.base.name": "nginx:1.31.11-alpine-slim",
                "org.opencontainers.image.created": "2026-12-09T21:18:28Z",
                "org.opencontainers.image.revision": "0f97ccfcfb9b2c1947583e741d33ee2535953ffa",
                "org.opencontainers.image.source": "https://github.com/nginx/docker-nginx.git#0f97ccfcfb9b2c1947583e741d33ee2535953ffa:mainline/alpine",
                "org.opencontainers.image.url": "https://hub.docker.com/_/nginx",
                "org.opencontainers.image.version": "1.31.11-alpine"
            },
            "platform": {
                "architecture": "amd64",
                "os": "linux"
            }
        }
    }
]
[exit 0]
```

## `docker inspect --format '{{.State.Status}}' web`

```text
running
[exit 0]
```

## `docker inspect --format '{{.State.Running}} {{.State.Pid}} {{.State.ExitCode}} {{.State.StartedAt}} {{.State.FinishedAt}}' web`

```text
true 9844 0 2026-12-27T20:38:02.368258403Z 0001-01-01T00:00:00Z
[exit 0]
```

## `docker inspect --format '{{.NetworkSettings.IPAddress}}' web`

```text

template parsing error: template: :1:18: executing "" at <.NetworkSettings.IPAddress>: map has no entry for key "IPAddress"
[exit 1]
```

## `docker inspect --format '{{json .NetworkSettings.Ports}}' web`

```text
{"80/tcp":[{"HostIp":"0.0.0.0","HostPort":"8080"},{"HostIp":"::","HostPort":"8080"}]}
[exit 0]
```

## `docker inspect --format '{{.Config.Image}} {{.Image}}' web`

```text
nginx:alpine sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8
[exit 0]
```

## `docker inspect --format '{{json .Config.Env}}' web`

```text
["PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin","NGINX_VERSION=1.31.11","PKG_RELEASE=1","DYNPKG_RELEASE=1","NJS_VERSION=1.0.2","NJS_RELEASE=1","ACME_VERSION=0.4.2"]
[exit 0]
```

## `docker inspect --format '{{.HostConfig.Memory}} {{.HostConfig.NanoCpus}} {{.HostConfig.RestartPolicy.Name}}' web`

```text
67108864 1000000000 always
[exit 0]
```

## `docker inspect --format '{{.Name}} {{.Id}}' web`

```text
/web 825848629f4f39b95d67775a144e50bebdb3a04a01f9f8bb19a882c11c092b0b
[exit 0]
```

## `docker inspect --format '{{json .Mounts}}' web`

```text
[]
[exit 0]
```

## `docker inspect --format '{{range .Config.Env}}{{println .}}{{end}}' web`

```text
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
NGINX_VERSION=1.31.11
PKG_RELEASE=1
DYNPKG_RELEASE=1
NJS_VERSION=1.0.2
NJS_RELEASE=1
ACME_VERSION=0.4.2
[exit 0]
```

## `docker inspect --type container web`

```text
[
    {
        "Id": "825848629f4f39b95d67775a144e50bebdb3a04a01f9f8bb19a882c11c092b0b",
        "Created": "2026-12-27T20:38:00.157993877Z",
        "Path": "/docker-entrypoint.sh",
        "Args": [
            "nginx",
            "-g",
            "daemon off;"
        ],
        "State": {
            "Status": "running",
            "Running": true,
            "Paused": false,
            "Restarting": false,
            "OOMKilled": false,
            "Dead": false,
            "Pid": 9844,
            "ExitCode": 0,
            "Error": "",
            "StartedAt": "2026-12-27T20:38:02.368258403Z",
            "FinishedAt": "0001-01-01T00:00:00Z"
        },
        "Image": "sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8",
        "ResolvConfPath": "/var/lib/docker/containers/825848629f4f39b95d67775a144e50bebdb3a04a01f9f8bb19a882c11c092b0b/resolv.conf",
        "HostnamePath": "/var/lib/docker/containers/825848629f4f39b95d67775a144e50bebdb3a04a01f9f8bb19a882c11c092b0b/hostname",
        "HostsPath": "/var/lib/docker/containers/825848629f4f39b95d67775a144e50bebdb3a04a01f9f8bb19a882c11c092b0b/hosts",
        "LogPath": "/var/lib/docker/containers/825848629f4f39b95d67775a144e50bebdb3a04a01f9f8bb19a882c11c092b0b/825848629f4f39b95d67775a144e50bebdb3a04a01f9f8bb19a882c11c092b0b-json.log",
        "Name": "/web",
        "RestartCount": 0,
        "Driver": "overlayfs",
        "Platform": "linux",
        "MountLabel": "",
        "ProcessLabel": "",
        "AppArmorProfile": "",
        "ExecIDs": null,
        "HostConfig": {
            "Binds": null,
            "ContainerIDFile": "",
            "LogConfig": {
                "Type": "json-file",
                "Config": {}
            },
            "NetworkMode": "bridge",
            "PortBindings": {
                "80/tcp": [
                    {
                        "HostIp": "",
                        "HostPort": "8080"
                    }
                ]
            },
            "RestartPolicy": {
                "Name": "always",
                "MaximumRetryCount": 0
            },
            "AutoRemove": false,
            "VolumeDriver": "",
            "VolumesFrom": null,
            "ConsoleSize": [
                50,
                160
            ],
            "CapAdd": null,
            "CapDrop": null,
            "CgroupnsMode": "private",
            "Dns": null,
            "DnsOptions": [],
            "DnsSearch": [],
            "ExtraHosts": null,
            "GroupAdd": null,
            "IpcMode": "private",
            "Cgroup": "",
            "Links": null,
            "OomScoreAdj": 0,
            "PidMode": "",
            "Privileged": false,
            "PublishAllPorts": false,
            "ReadonlyRootfs": false,
            "SecurityOpt": null,
            "UTSMode": "",
            "UsernsMode": "",
            "ShmSize": 67108864,
            "Runtime": "runc",
            "Isolation": "",
            "CpuShares": 0,
            "Memory": 67108864,
            "NanoCpus": 1000000000,
            "CgroupParent": "",
            "BlkioWeight": 0,
            "BlkioWeightDevice": [],
            "BlkioDeviceReadBps": [],
            "BlkioDeviceWriteBps": [],
            "BlkioDeviceReadIOps": [],
            "BlkioDeviceWriteIOps": [],
            "CpuPeriod": 0,
            "CpuQuota": 0,
            "CpuRealtimePeriod": 0,
            "CpuRealtimeRuntime": 0,
            "CpusetCpus": "",
            "CpusetMems": "",
            "Devices": [],
            "DeviceCgroupRules": null,
            "DeviceRequests": null,
            "MemoryReservation": 0,
            "MemorySwap": 134217728,
            "MemorySwappiness": null,
            "OomKillDisable": null,
            "PidsLimit": null,
            "Ulimits": null,
            "CpuCount": 0,
            "CpuPercent": 0,
            "IOMaximumIOps": 0,
            "IOMaximumBandwidth": 0,
            "MaskedPaths": [
                "/proc/acpi",
                "/proc/asound",
                "/proc/interrupts",
                "/proc/kcore",
                "/proc/keys",
                "/proc/latency_stats",
                "/proc/sched_debug",
                "/proc/scsi",
                "/proc/timer_list",
                "/proc/timer_stats",
                "/sys/devices/virtual/powercap",
                "/sys/firmware"
            ],
            "ReadonlyPaths": [
                "/proc/bus",
                "/proc/fs",
                "/proc/irq",
                "/proc/sys",
                "/proc/sysrq-trigger"
            ]
        },
        "Storage": {
            "RootFS": {
                "Snapshot": {
                    "Name": "overlayfs"
                }
            }
        },
        "Mounts": [],
        "Config": {
            "Hostname": "825848629f4f",
            "Domainname": "",
            "User": "",
            "AttachStdin": false,
            "AttachStdout": false,
            "AttachStderr": false,
            "ExposedPorts": {
                "80/tcp": {}
            },
            "Tty": false,
            "OpenStdin": false,
            "StdinOnce": false,
            "Env": [
                "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
                "NGINX_VERSION=1.31.11",
                "PKG_RELEASE=1",
                "DYNPKG_RELEASE=1",
                "NJS_VERSION=1.0.2",
                "NJS_RELEASE=1",
                "ACME_VERSION=0.4.2"
            ],
            "Cmd": [
                "nginx",
                "-g",
                "daemon off;"
            ],
            "Image": "nginx:alpine",
            "Volumes": null,
            "WorkingDir": "/",
            "Entrypoint": [
                "/docker-entrypoint.sh"
            ],
            "Labels": {
                "maintainer": "NGINX Docker Maintainers <docker-maint@nginx.com>"
            },
            "StopSignal": "SIGQUIT"
        },
        "NetworkSettings": {
            "SandboxID": "9a3e878535453d2fc5e5acab65e182c9420d11952dabf7d9279e3e225345b567",
            "SandboxKey": "/var/run/docker/netns/9a3e87853545",
            "Ports": {
                "80/tcp": [
                    {
                        "HostIp": "0.0.0.0",
                        "HostPort": "8080"
                    },
                    {
                        "HostIp": "::",
                        "HostPort": "8080"
                    }
                ]
            },
            "Networks": {
                "bridge": {
                    "IPAMConfig": null,
                    "Links": null,
                    "Aliases": null,
                    "DriverOpts": null,
                    "GwPriority": 0,
                    "NetworkID": "ffe02fcff5d901d873be6952310366de76b05ea792478043505cef91f7090011",
                    "EndpointID": "48f47aa6f32baef2197ce89e68fefbd793a766626f8a0481144de12b38ba6e66",
                    "Gateway": "172.18.0.1",
                    "IPAddress": "172.18.0.2",
                    "MacAddress": "26:df:fa:66:d5:9c",
                    "IPPrefixLen": 16,
                    "IPv6Gateway": "",
                    "GlobalIPv6Address": "",
                    "GlobalIPv6PrefixLen": 0,
                    "DNSNames": null
                }
            }
        },
        "ImageManifestDescriptor": {
            "mediaType": "application/vnd.oci.image.manifest.v1+json",
            "digest": "sha256:fce2b71d84902b403d4049ba71a7d04131a6f22e9d3229bca6bbd9e9bb367b3e",
            "size": 2497,
            "annotations": {
                "com.docker.official-images.bashbrew.arch": "amd64",
                "org.opencontainers.image.base.digest": "sha256:b8531367f5ed1f740e8e59be83d6b08007fabae57e7940f200254e031b375a27",
                "org.opencontainers.image.base.name": "nginx:1.31.11-alpine-slim",
                "org.opencontainers.image.created": "2026-12-09T21:18:28Z",
                "org.opencontainers.image.revision": "0f97ccfcfb9b2c1947583e741d33ee2535953ffa",
                "org.opencontainers.image.source": "https://github.com/nginx/docker-nginx.git#0f97ccfcfb9b2c1947583e741d33ee2535953ffa:mainline/alpine",
                "org.opencontainers.image.url": "https://hub.docker.com/_/nginx",
                "org.opencontainers.image.version": "1.31.11-alpine"
            },
            "platform": {
                "architecture": "amd64",
                "os": "linux"
            }
        }
    }
]
[exit 0]
```

## `docker inspect web nope`

```text
[
    {
        "Id": "825848629f4f39b95d67775a144e50bebdb3a04a01f9f8bb19a882c11c092b0b",
        "Created": "2026-12-27T20:38:00.157993877Z",
        "Path": "/docker-entrypoint.sh",
        "Args": [
            "nginx",
            "-g",
            "daemon off;"
        ],
        "State": {
            "Status": "running",
            "Running": true,
            "Paused": false,
            "Restarting": false,
            "OOMKilled": false,
            "Dead": false,
            "Pid": 9844,
            "ExitCode": 0,
            "Error": "",
            "StartedAt": "2026-12-27T20:38:02.368258403Z",
            "FinishedAt": "0001-01-01T00:00:00Z"
        },
        "Image": "sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8",
        "ResolvConfPath": "/var/lib/docker/containers/825848629f4f39b95d67775a144e50bebdb3a04a01f9f8bb19a882c11c092b0b/resolv.conf",
        "HostnamePath": "/var/lib/docker/containers/825848629f4f39b95d67775a144e50bebdb3a04a01f9f8bb19a882c11c092b0b/hostname",
        "HostsPath": "/var/lib/docker/containers/825848629f4f39b95d67775a144e50bebdb3a04a01f9f8bb19a882c11c092b0b/hosts",
        "LogPath": "/var/lib/docker/containers/825848629f4f39b95d67775a144e50bebdb3a04a01f9f8bb19a882c11c092b0b/825848629f4f39b95d67775a144e50bebdb3a04a01f9f8bb19a882c11c092b0b-json.log",
        "Name": "/web",
        "RestartCount": 0,
        "Driver": "overlayfs",
        "Platform": "linux",
        "MountLabel": "",
        "ProcessLabel": "",
        "AppArmorProfile": "",
        "ExecIDs": null,
        "HostConfig": {
            "Binds": null,
            "ContainerIDFile": "",
            "LogConfig": {
                "Type": "json-file",
                "Config": {}
            },
            "NetworkMode": "bridge",
            "PortBindings": {
                "80/tcp": [
                    {
                        "HostIp": "",
                        "HostPort": "8080"
                    }
                ]
            },
            "RestartPolicy": {
                "Name": "always",
                "MaximumRetryCount": 0
            },
            "AutoRemove": false,
            "VolumeDriver": "",
            "VolumesFrom": null,
            "ConsoleSize": [
                50,
                160
            ],
            "CapAdd": null,
            "CapDrop": null,
            "CgroupnsMode": "private",
            "Dns": null,
            "DnsOptions": [],
            "DnsSearch": [],
            "ExtraHosts": null,
            "GroupAdd": null,
            "IpcMode": "private",
            "Cgroup": "",
            "Links": null,
            "OomScoreAdj": 0,
            "PidMode": "",
            "Privileged": false,
            "PublishAllPorts": false,
            "ReadonlyRootfs": false,
            "SecurityOpt": null,
            "UTSMode": "",
            "UsernsMode": "",
            "ShmSize": 67108864,
            "Runtime": "runc",
            "Isolation": "",
            "CpuShares": 0,
            "Memory": 67108864,
            "NanoCpus": 1000000000,
            "CgroupParent": "",
            "BlkioWeight": 0,
            "BlkioWeightDevice": [],
            "BlkioDeviceReadBps": [],
            "BlkioDeviceWriteBps": [],
            "BlkioDeviceReadIOps": [],
            "BlkioDeviceWriteIOps": [],
            "CpuPeriod": 0,
            "CpuQuota": 0,
            "CpuRealtimePeriod": 0,
            "CpuRealtimeRuntime": 0,
            "CpusetCpus": "",
            "CpusetMems": "",
            "Devices": [],
            "DeviceCgroupRules": null,
            "DeviceRequests": null,
            "MemoryReservation": 0,
            "MemorySwap": 134217728,
            "MemorySwappiness": null,
            "OomKillDisable": null,
            "PidsLimit": null,
            "Ulimits": null,
            "CpuCount": 0,
            "CpuPercent": 0,
            "IOMaximumIOps": 0,
            "IOMaximumBandwidth": 0,
            "MaskedPaths": [
                "/proc/acpi",
                "/proc/asound",
                "/proc/interrupts",
                "/proc/kcore",
                "/proc/keys",
                "/proc/latency_stats",
                "/proc/sched_debug",
                "/proc/scsi",
                "/proc/timer_list",
                "/proc/timer_stats",
                "/sys/devices/virtual/powercap",
                "/sys/firmware"
            ],
            "ReadonlyPaths": [
                "/proc/bus",
                "/proc/fs",
                "/proc/irq",
                "/proc/sys",
                "/proc/sysrq-trigger"
            ]
        },
        "Storage": {
            "RootFS": {
                "Snapshot": {
                    "Name": "overlayfs"
                }
            }
        },
        "Mounts": [],
        "Config": {
            "Hostname": "825848629f4f",
            "Domainname": "",
            "User": "",
            "AttachStdin": false,
            "AttachStdout": false,
            "AttachStderr": false,
            "ExposedPorts": {
                "80/tcp": {}
            },
            "Tty": false,
            "OpenStdin": false,
            "StdinOnce": false,
            "Env": [
                "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
                "NGINX_VERSION=1.31.11",
                "PKG_RELEASE=1",
                "DYNPKG_RELEASE=1",
                "NJS_VERSION=1.0.2",
                "NJS_RELEASE=1",
                "ACME_VERSION=0.4.2"
            ],
            "Cmd": [
                "nginx",
                "-g",
                "daemon off;"
            ],
            "Image": "nginx:alpine",
            "Volumes": null,
            "WorkingDir": "/",
            "Entrypoint": [
                "/docker-entrypoint.sh"
            ],
            "Labels": {
                "maintainer": "NGINX Docker Maintainers <docker-maint@nginx.com>"
            },
            "StopSignal": "SIGQUIT"
        },
        "NetworkSettings": {
            "SandboxID": "9a3e878535453d2fc5e5acab65e182c9420d11952dabf7d9279e3e225345b567",
            "SandboxKey": "/var/run/docker/netns/9a3e87853545",
            "Ports": {
                "80/tcp": [
                    {
                        "HostIp": "0.0.0.0",
                        "HostPort": "8080"
                    },
                    {
                        "HostIp": "::",
                        "HostPort": "8080"
                    }
                ]
            },
            "Networks": {
                "bridge": {
                    "IPAMConfig": null,
                    "Links": null,
                    "Aliases": null,
                    "DriverOpts": null,
                    "GwPriority": 0,
                    "NetworkID": "ffe02fcff5d901d873be6952310366de76b05ea792478043505cef91f7090011",
                    "EndpointID": "48f47aa6f32baef2197ce89e68fefbd793a766626f8a0481144de12b38ba6e66",
                    "Gateway": "172.18.0.1",
                    "IPAddress": "172.18.0.2",
                    "MacAddress": "26:df:fa:66:d5:9c",
                    "IPPrefixLen": 16,
                    "IPv6Gateway": "",
                    "GlobalIPv6Address": "",
                    "GlobalIPv6PrefixLen": 0,
                    "DNSNames": null
                }
            }
        },
        "ImageManifestDescriptor": {
            "mediaType": "application/vnd.oci.image.manifest.v1+json",
            "digest": "sha256:fce2b71d84902b403d4049ba71a7d04131a6f22e9d3229bca6bbd9e9bb367b3e",
            "size": 2497,
            "annotations": {
                "com.docker.official-images.bashbrew.arch": "amd64",
                "org.opencontainers.image.base.digest": "sha256:b8531367f5ed1f740e8e59be83d6b08007fabae57e7940f200254e031b375a27",
                "org.opencontainers.image.base.name": "nginx:1.31.11-alpine-slim",
                "org.opencontainers.image.created": "2026-12-09T21:18:28Z",
                "org.opencontainers.image.revision": "0f97ccfcfb9b2c1947583e741d33ee2535953ffa",
                "org.opencontainers.image.source": "https://github.com/nginx/docker-nginx.git#0f97ccfcfb9b2c1947583e741d33ee2535953ffa:mainline/alpine",
                "org.opencontainers.image.url": "https://hub.docker.com/_/nginx",
                "org.opencontainers.image.version": "1.31.11-alpine"
            },
            "platform": {
                "architecture": "amd64",
                "os": "linux"
            }
        }
    }
]
error: no such object: nope
[exit 1]
```

## `docker container inspect alpine`

```text
[]
Error response from daemon: No such container: alpine
[exit 1]
```

## `docker container inspect nope`

```text
[]
Error response from daemon: No such container: nope
[exit 1]
```

## `docker run -d --name web nginx:alpine`

```text
docker: Error response from daemon: Conflict. The container name "/web" is already in use by container "825848629f4f39b95d67775a144e50bebdb3a04a01f9f8bb19a882c11c092b0b". You have to remove (or rename) that container to be able to reuse that name.

Run 'docker run --help' for more information
[exit 125]
```

## `docker run -d --name web2 -p 8080:80 nginx:alpine`

```text
e0d0498dd30229cff10a284d24a0ca8d2ae4c660d13699db7f96012dd5460b11
docker: Error response from daemon: failed to set up container networking: driver failed programming external connectivity on endpoint web2 (3f47ab1f704d3fc370266a27fe0e3dbd304268ffee5bb80426b1b9499e8542aa): Bind for 0.0.0.0:8080 failed: port is already allocated

Run 'docker run --help' for more information
[exit 125]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED          STATUS          PORTS                                     NAMES
e0d0498dd302   nginx:alpine   "/docker-entrypoint.…"   1 second ago     Created                                                   web2
825848629f4f   nginx:alpine   "/docker-entrypoint.…"   34 seconds ago   Up 31 seconds   0.0.0.0:8080->80/tcp, [::]:8080->80/tcp   web
[exit 0]
```

## `docker start web2`

```text
Error response from daemon: failed to set up container networking: driver failed programming external connectivity on endpoint web2 (e7eb5fcdae495b0dbcef63259bf326742b3b0222e037da7b282f86e96a8ffe15): Bind for 0.0.0.0:8080 failed: port is already allocated
failed to start containers: web2
[exit 1]
```

## `docker rm web2`

```text
web2
[exit 0]
```

## `docker create --name web2 -p 8081:80 nginx:alpine`

```text
a95a86fa4567942efad224fe113ab51559b3b8899b836c5753e5a19c54fa8bd0
[exit 0]
```

## `docker create --name web2 nginx:alpine`

```text
Error response from daemon: Conflict. The container name "/web2" is already in use by container "a95a86fa4567942efad224fe113ab51559b3b8899b836c5753e5a19c54fa8bd0". You have to remove (or rename) that container to be able to reuse that name.
[exit 1]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED          STATUS          PORTS                                     NAMES
a95a86fa4567   nginx:alpine   "/docker-entrypoint.…"   2 seconds ago    Created                                                   web2
825848629f4f   nginx:alpine   "/docker-entrypoint.…"   38 seconds ago   Up 35 seconds   0.0.0.0:8080->80/tcp, [::]:8080->80/tcp   web
[exit 0]
```

## `docker start web2`

```text
web2
[exit 0]
```

## `docker start web2`

```text
web2
[exit 0]
```

## `docker stop web2`

```text
web2
[exit 0]
```

## `docker stop web2`

```text
web2
[exit 0]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED          STATUS                              PORTS                                     NAMES
a95a86fa4567   nginx:alpine   "/docker-entrypoint.…"   5 seconds ago    Exited (0) Less than a second ago                                             web2
825848629f4f   nginx:alpine   "/docker-entrypoint.…"   41 seconds ago   Up 38 seconds                       0.0.0.0:8080->80/tcp, [::]:8080->80/tcp   web
[exit 0]
```

## `docker restart web2`

```text
web2
[exit 0]
```

## `docker pause web2`

```text
web2
[exit 0]
```

## `docker ps`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED          STATUS                 PORTS                                     NAMES
a95a86fa4567   nginx:alpine   "/docker-entrypoint.…"   6 seconds ago    Up 1 second (Paused)   0.0.0.0:8081->80/tcp, [::]:8081->80/tcp   web2
825848629f4f   nginx:alpine   "/docker-entrypoint.…"   42 seconds ago   Up 39 seconds          0.0.0.0:8080->80/tcp, [::]:8080->80/tcp   web
[exit 0]
```

## `docker pause web2`

```text
Error response from daemon: container a95a86fa4567942efad224fe113ab51559b3b8899b836c5753e5a19c54fa8bd0 is already paused
[exit 1]
```

## `docker exec web2 ls`

```text
Error response from daemon: Container web2 is paused, unpause the container before exec
[exit 1]
```

## `docker unpause web2`

```text
web2
[exit 0]
```

## `docker unpause web2`

```text
Error response from daemon: Container a95a86fa4567942efad224fe113ab51559b3b8899b836c5753e5a19c54fa8bd0 is not paused
[exit 1]
```

## `docker kill web2`

```text
web2
[exit 0]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED          STATUS                                PORTS                                     NAMES
a95a86fa4567   nginx:alpine   "/docker-entrypoint.…"   8 seconds ago    Exited (137) Less than a second ago                                             web2
825848629f4f   nginx:alpine   "/docker-entrypoint.…"   44 seconds ago   Up 42 seconds                         0.0.0.0:8080->80/tcp, [::]:8080->80/tcp   web
[exit 0]
```

## `docker kill web2`

```text
Error response from daemon: cannot kill container: web2: container a95a86fa4567942efad224fe113ab51559b3b8899b836c5753e5a19c54fa8bd0 is not running
[exit 1]
```

## `docker pause web2`

```text
Error response from daemon: container a95a86fa4567942efad224fe113ab51559b3b8899b836c5753e5a19c54fa8bd0 is not running
[exit 1]
```

## `docker unpause web2`

```text
Error response from daemon: Container a95a86fa4567942efad224fe113ab51559b3b8899b836c5753e5a19c54fa8bd0 is not paused
[exit 1]
```

## `docker logs web2`

```text
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: Getting the checksum of /etc/nginx/conf.d/default.conf
10-listen-on-ipv6-by-default.sh: info: Enabled listen on IPv6 in /etc/nginx/conf.d/default.conf
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2026/12/27 20:38:40 [notice] 1#1: using the "epoll" event method
2026/12/27 20:38:40 [notice] 1#1: nginx/1.31.11
2026/12/27 20:38:40 [notice] 1#1: built by gcc 15.2.0 (Alpine 15.2.0)
2026/12/27 20:38:40 [notice] 1#1: OS: Linux 6.18.58.1-microsoft-standard-WSL2
2026/12/27 20:38:40 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1048576:1048576
2026/12/27 20:38:40 [notice] 1#1: start worker processes
2026/12/27 20:38:40 [notice] 1#1: start worker process 30
2026/12/27 20:38:40 [notice] 1#1: start worker process 31
2026/12/27 20:38:40 [notice] 1#1: signal 3 (SIGQUIT) received, shutting down
2026/12/27 20:38:40 [notice] 30#30: gracefully shutting down
2026/12/27 20:38:40 [notice] 30#30: exiting
2026/12/27 20:38:40 [notice] 30#30: exit
2026/12/27 20:38:40 [notice] 31#31: gracefully shutting down
2026/12/27 20:38:40 [notice] 31#31: exiting
2026/12/27 20:38:40 [notice] 31#31: exit
2026/12/27 20:38:40 [notice] 1#1: signal 17 (SIGCHLD) received from 30
2026/12/27 20:38:40 [notice] 1#1: worker process 30 exited with code 0
2026/12/27 20:38:40 [notice] 1#1: worker process 31 exited with code 0
2026/12/27 20:38:40 [notice] 1#1: exit
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: IPv6 listen already enabled
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2026/12/27 20:38:41 [notice] 1#1: using the "epoll" event method
2026/12/27 20:38:41 [notice] 1#1: nginx/1.31.11
2026/12/27 20:38:41 [notice] 1#1: built by gcc 15.2.0 (Alpine 15.2.0)
2026/12/27 20:38:41 [notice] 1#1: OS: Linux 6.18.58.1-microsoft-standard-WSL2
2026/12/27 20:38:41 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1048576:1048576
2026/12/27 20:38:41 [notice] 1#1: start worker processes
2026/12/27 20:38:41 [notice] 1#1: start worker process 21
2026/12/27 20:38:41 [notice] 1#1: start worker process 22
[exit 0]
```

## `docker rename web2 web3`

```text
(no output)
[exit 0]
```

## `docker rename web3 web`

```text
failed to rename container: Error response from daemon: Error when allocating new name: Conflict. The container name "/web" is already in use by container "825848629f4f39b95d67775a144e50bebdb3a04a01f9f8bb19a882c11c092b0b". You have to remove (or rename) that container to be able to reuse that name.
[exit 1]
```

## `docker rename web3 web3`

```text
failed to rename container: Error response from daemon: Renaming a container with the same name as its current name
[exit 1]
```

## `docker rename nope x`

```text
failed to rename container: Error response from daemon: No such container: nope
[exit 1]
```

## `docker wait web3`

```text
137
[exit 0]
```

## `docker wait web3 nope`

```text
137
Error response from daemon: No such container: nope
[exit 1]
```

## `docker start nope`

```text
Error response from daemon: No such container: nope
failed to start containers: nope
[exit 1]
```

## `docker start web3 nope`

```text
web3
Error response from daemon: No such container: nope
failed to start containers: nope
[exit 1]
```

## `docker stop nope`

```text
Error response from daemon: No such container: nope
[exit 1]
```

## `docker restart nope`

```text
Error response from daemon: No such container: nope
[exit 1]
```

## `docker kill nope`

```text
Error response from daemon: cannot kill container: nope: No such container: nope
[exit 1]
```

## `docker pause nope`

```text
Error response from daemon: No such container: nope
[exit 1]
```

## `docker unpause nope`

```text
Error response from daemon: No such container: nope
[exit 1]
```

## `docker rm nope`

```text
Error response from daemon: No such container: nope
[exit 1]
```

## `docker rm -f nope`

```text
(no output)
[exit 0]
```

## `docker rm web`

```text
Error response from daemon: cannot remove container "web": container is running: stop the container before removing or force remove
[exit 1]
```

## `docker rm web3 nope`

```text
Error response from daemon: cannot remove container "web3": container is running: stop the container before removing or force remove
Error response from daemon: No such container: nope
[exit 1]
```

## `docker create --name once alpine echo hi from once`

```text
b0c4e808cb15441cb2ecdfe0bdacc9545fdfcca2d5d7c38fea0c079f6fa2bc91
[exit 0]
```

## `docker start -a once`

```text
hi from once
[exit 0]
```

## `docker start once`

```text
once
[exit 0]
```

## `docker logs once`

```text
hi from once
hi from once
[exit 0]
```

## `docker stop once`

```text
once
[exit 0]
```

## `docker rm once`

```text
once
[exit 0]
```

## `docker create --name made alpine sleep 100`

```text
8bb25636127a3dca0a659587042e01f1a7c6030241e235403ecc810d3ed215fe
[exit 0]
```

## `docker stop made`

```text
made
[exit 0]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED              STATUS              PORTS                                     NAMES
8bb25636127a   alpine         "sleep 100"              1 second ago         Created                                                       made
a95a86fa4567   nginx:alpine   "/docker-entrypoint.…"   31 seconds ago       Up 20 seconds       0.0.0.0:8081->80/tcp, [::]:8081->80/tcp   web3
825848629f4f   nginx:alpine   "/docker-entrypoint.…"   About a minute ago   Up About a minute   0.0.0.0:8080->80/tcp, [::]:8080->80/tcp   web
[exit 0]
```

## `docker rm made`

```text
made
[exit 0]
```

## `docker stop -t 1 web`

```text
web
[exit 0]
```

## `docker start web`

```text
web
[exit 0]
```

## `docker kill -s HUP web`

```text
web
[exit 0]
```

## `docker logs --tail 6 web`

```text
2026/12/27 20:39:12 [notice] 21#21: exit
2026/12/27 20:39:12 [notice] 22#22: exit
2026/12/27 20:39:12 [notice] 1#1: signal 17 (SIGCHLD) received from 22
2026/12/27 20:39:12 [notice] 1#1: worker process 21 exited with code 0
2026/12/27 20:39:12 [notice] 1#1: worker process 22 exited with code 0
2026/12/27 20:39:12 [notice] 1#1: signal 29 (SIGIO) received
[exit 0]
```

## `docker kill -s NOPE web`

```text
Error response from daemon: cannot kill container: web: invalid signal: NOPE
[exit 1]
```

## `docker stop web`

```text
web
[exit 0]
```

## `docker logs --tail 12 web`

```text
2026/12/27 20:39:13 [notice] 24#24: gracefully shutting down
2026/12/27 20:39:13 [notice] 23#23: gracefully shutting down
2026/12/27 20:39:13 [notice] 24#24: exiting
2026/12/27 20:39:13 [notice] 23#23: exiting
2026/12/27 20:39:13 [notice] 24#24: exit
2026/12/27 20:39:13 [notice] 23#23: exit
2026/12/27 20:39:13 [notice] 1#1: signal 17 (SIGCHLD) received from 23
2026/12/27 20:39:13 [notice] 1#1: worker process 23 exited with code 0
2026/12/27 20:39:13 [notice] 1#1: signal 29 (SIGIO) received
2026/12/27 20:39:13 [notice] 1#1: signal 17 (SIGCHLD) received from 24
2026/12/27 20:39:13 [notice] 1#1: worker process 24 exited with code 0
2026/12/27 20:39:13 [notice] 1#1: exit
[exit 0]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED              STATUS                              PORTS                                     NAMES
a95a86fa4567   nginx:alpine   "/docker-entrypoint.…"   38 seconds ago       Up 26 seconds                       0.0.0.0:8081->80/tcp, [::]:8081->80/tcp   web3
825848629f4f   nginx:alpine   "/docker-entrypoint.…"   About a minute ago   Exited (0) Less than a second ago                                             web
[exit 0]
```

## `docker rmi nginx:alpine`

```text
Error response from daemon: conflict: unable to delete nginx:alpine (must be forced) - container a95a86fa4567 is using its referenced image 25a0ee122bb0
[exit 1]
```

## `docker rm web`

```text
web
[exit 0]
```

## `docker rmi nginx:alpine`

```text
Error response from daemon: conflict: unable to delete nginx:alpine (must be forced) - container a95a86fa4567 is using its referenced image 25a0ee122bb0
[exit 1]
```

## `docker pull nginx:alpine`

```text
alpine: Pulling from library/nginx
Digest: sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8
Status: Image is up to date for nginx:alpine
docker.io/library/nginx:alpine
[exit 0]
```

## `timeout -s INT 3 docker run --name fg -p 8080:80 nginx:alpine; echo "[docker run ended with $?]"`

```text
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: Getting the checksum of /etc/nginx/conf.d/default.conf
10-listen-on-ipv6-by-default.sh: info: Enabled listen on IPv6 in /etc/nginx/conf.d/default.conf
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2026/12/27 20:39:18 [notice] 1#1: using the "epoll" event method
2026/12/27 20:39:18 [notice] 1#1: nginx/1.31.11
2026/12/27 20:39:18 [notice] 1#1: built by gcc 15.2.0 (Alpine 15.2.0)
2026/12/27 20:39:18 [notice] 1#1: OS: Linux 6.18.58.1-microsoft-standard-WSL2
2026/12/27 20:39:18 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1048576:1048576
2026/12/27 20:39:18 [notice] 1#1: start worker processes
2026/12/27 20:39:18 [notice] 1#1: start worker process 30
2026/12/27 20:39:18 [notice] 1#1: start worker process 31
2026/12/27 20:39:20 [notice] 1#1: signal 2 (SIGINT) received, exiting
2026/12/27 20:39:20 [notice] 30#30: exiting
2026/12/27 20:39:20 [notice] 31#31: exiting
2026/12/27 20:39:20 [notice] 31#31: exit
2026/12/27 20:39:20 [notice] 30#30: exit
2026/12/27 20:39:20 [notice] 1#1: signal 17 (SIGCHLD) received from 31
2026/12/27 20:39:20 [notice] 1#1: worker process 31 exited with code 0
2026/12/27 20:39:20 [notice] 1#1: signal 29 (SIGIO) received
2026/12/27 20:39:20 [notice] 1#1: signal 17 (SIGCHLD) received from 30
2026/12/27 20:39:20 [notice] 1#1: worker process 30 exited with code 0
2026/12/27 20:39:20 [notice] 1#1: exit
[docker run ended with 124]
[exit 0]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED          STATUS                              PORTS                                     NAMES
35f8f4bf59c3   nginx:alpine   "/docker-entrypoint.…"   3 seconds ago    Exited (0) Less than a second ago                                             fg
a95a86fa4567   nginx:alpine   "/docker-entrypoint.…"   44 seconds ago   Up 33 seconds                       0.0.0.0:8081->80/tcp, [::]:8081->80/tcp   web3
[exit 0]
```

## `docker rm fg`

```text
fg
[exit 0]
```

## `docker run alpine sh -c "exit 3"`

```text
(no output)
[exit 3]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED          STATUS                              PORTS                                     NAMES
36f7ea1d8da1   alpine         "sh -c 'exit 3'"         1 second ago     Exited (3) Less than a second ago                                             inspiring_moser
a95a86fa4567   nginx:alpine   "/docker-entrypoint.…"   46 seconds ago   Up 34 seconds                       0.0.0.0:8081->80/tcp, [::]:8081->80/tcp   web3
[exit 0]
```

## `docker run --rm alpine echo hello`

```text
hello
[exit 0]
```

## `docker run --rm alpine`

```text
(no output)
[exit 0]
```

## `docker run -d --name quick alpine`

```text
edac82f861b84fbd96939cf4557a91724c687a069169f33b9965a5e421eb0111
[exit 0]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED          STATUS                     PORTS                                     NAMES
edac82f861b8   alpine         "/bin/sh"                2 seconds ago    Exited (0) 1 second ago                                              quick
36f7ea1d8da1   alpine         "sh -c 'exit 3'"         6 seconds ago    Exited (3) 6 seconds ago                                             inspiring_moser
a95a86fa4567   nginx:alpine   "/docker-entrypoint.…"   51 seconds ago   Up 40 seconds              0.0.0.0:8081->80/tcp, [::]:8081->80/tcp   web3
[exit 0]
```

## `docker rm quick`

```text
quick
[exit 0]
```

## `docker run --rm alpine nosuchcmd`

```text
docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "nosuchcmd": executable file not found in $PATH

Run 'docker run --help' for more information
[exit 127]
```

## `docker run --rm alpine curl localhost`

```text
docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "curl": executable file not found in $PATH

Run 'docker run --help' for more information
[exit 127]
```

## `docker run --rm ubuntu ping -c 1 localhost`

```text
docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "ping": executable file not found in $PATH

Run 'docker run --help' for more information
[exit 127]
```

## `docker run --rm ubuntu bash -c "ping"`

```text
bash: line 1: ping: command not found
[exit 127]
```

## `docker run --rm -w /tmp alpine pwd`

```text
/tmp
[exit 0]
```

## `docker run --rm -u nobody alpine id`

```text
uid=65534(nobody) gid=65534(nobody) groups=65534(nobody)
[exit 0]
```

## `docker run --rm --hostname box alpine hostname`

```text
box
[exit 0]
```

## `docker run --rm alpine hostname`

```text
ccefb49cf72e
[exit 0]
```

## `docker run --rm -e COLOR=red alpine env`

```text
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
HOSTNAME=b3369a1cb735
COLOR=red
HOME=/root
[exit 0]
```

## `docker run --rm --env-file vars.env alpine env`

```text
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
HOSTNAME=30bf00e31a17
COLOR=blue
SIZE=10
HOME=/root
[exit 0]
```

## `docker run --rm -e COLOR alpine env`

```text
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
HOSTNAME=9a029a36b536
HOME=/root
[exit 0]
```

## `docker run --rm alpine cat /etc/os-release`

```text
NAME="Alpine Linux"
ID=alpine
VERSION_ID=3.25.1
PRETTY_NAME="Alpine Linux v3.25"
HOME_URL="https://alpinelinux.org/"
BUG_REPORT_URL="https://gitlab.alpinelinux.org/alpine/aports/-/issues"
[exit 0]
```

## `docker run --rm alpine:3.24 cat /etc/os-release`

```text
NAME="Alpine Linux"
ID=alpine
VERSION_ID=3.24.4
PRETTY_NAME="Alpine Linux v3.24"
HOME_URL="https://alpinelinux.org/"
BUG_REPORT_URL="https://gitlab.alpinelinux.org/alpine/aports/-/issues"
[exit 0]
```

## `docker run --rm ubuntu cat /etc/os-release`

```text
PRETTY_NAME="Ubuntu 26.04.1 LTS"
NAME="Ubuntu"
VERSION_ID="26.04"
VERSION="26.04.1 LTS (Resolute Raccoon)"
VERSION_CODENAME=resolute
ID=ubuntu
ID_LIKE=debian
HOME_URL="https://www.ubuntu.com/"
SUPPORT_URL="https://help.ubuntu.com/"
BUG_REPORT_URL="https://bugs.launchpad.net/ubuntu/"
PRIVACY_POLICY_URL="https://www.ubuntu.com/legal/terms-and-policies/privacy-policy"
UBUNTU_CODENAME=resolute
LOGO=ubuntu-logo
[exit 0]
```

## `docker run --rm busybox ls /`

```text
bin
dev
etc
home
lib
lib64
proc
root
sys
tmp
usr
var
[exit 0]
```

## `docker run --rm alpine uname -a`

```text
Linux 031c69abe231 6.18.58.1-microsoft-standard-WSL2 #1 SMP PREEMPT_DYNAMIC Tue Oct 27 00:24:11 UTC 2026 x86_64 Linux
[exit 0]
```

## `docker run --rm alpine ls /`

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

## `docker run --rm alpine ps`

```text
PID   USER     TIME  COMMAND
    1 root      0:00 ps
[exit 0]
```

## `docker run --rm alpine id`

```text
uid=0(root) gid=0(root) groups=0(root),0(root),1(bin),2(daemon),3(sys),4(adm),6(disk),10(wheel),11(floppy),20(dialout),26(tape),27(video)
[exit 0]
```

## `docker run --rm ubuntu id`

```text
uid=0(root) gid=0(root) groups=0(root)
[exit 0]
```

## `docker run --rm ubuntu ls /`

```text
bin
boot
dev
etc
home
lib
lib64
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

## `docker run --rm busybox echo hi`

```text
hi
[exit 0]
```

## `docker run --memory 6m --rm alpine sh -c "tail /dev/zero"`

```text
(no output)
[exit 137]
```

## `docker run -d --name lim --memory 64m --cpus 0.5 --restart unless-stopped alpine sleep 100`

```text
1591b834000973391c6b8cb0b4ccfbfea12491276ff4ada1b985dd00544ac108
[exit 0]
```

## `docker stats --no-stream lim`

```text
CONTAINER ID   NAME      CPU %     MEM USAGE / LIMIT   MEM %     NET I/O       BLOCK I/O   PIDS
1591b8340009   lim       0.00%     532KiB / 64MiB      0.81%     516B / 126B   0B / 0B     1
[exit 0]
```

## `docker inspect --format '{{.HostConfig.Memory}} {{.HostConfig.RestartPolicy.Name}}' lim`

```text
67108864 unless-stopped
[exit 0]
```

## `docker top lim`

```text
PID                 USER                TIME                COMMAND
15873               root                0:00                sleep 100
[exit 0]
```

## `docker rm -f lim`

```text
lim
[exit 0]
```

## `docker run -d --name crash --restart always alpine sh -c 'exit 1'`

```text
084b712ba3c399650487c16f3e8353235cefb07fbfb239a7334f1a2a9d1c147b
[exit 0]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED              STATUS                                  PORTS                                     NAMES
084b712ba3c3   alpine         "sh -c 'exit 1'"         4 seconds ago        Restarting (1) Less than a second ago                                             crash
36f7ea1d8da1   alpine         "sh -c 'exit 3'"         About a minute ago   Exited (3) About a minute ago                                                     inspiring_moser
a95a86fa4567   nginx:alpine   "/docker-entrypoint.…"   About a minute ago   Up About a minute                       0.0.0.0:8081->80/tcp, [::]:8081->80/tcp   web3
[exit 0]
```

## `docker rm -f crash`

```text
crash
[exit 0]
```

## `docker run -d --name pub -P nginx:alpine`

```text
8c623dc51d45cb4093933faf5eb58623b9f490709833ecc9d402d66a4b3b920b
[exit 0]
```

## `docker port pub`

```text
80/tcp -> 0.0.0.0:32768
80/tcp -> [::]:32768
[exit 0]
```

## `docker run -d --name multi -p 127.0.0.1:8090:80 -p 8091:80/udp -p 8092:80 nginx:alpine`

```text
331b429c97065a3bf84fa6fa7814255615d38969e6e8faa9b3082b5775cfe236
[exit 0]
```

## `docker ps`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED              STATUS              PORTS                                                                                                      NAMES
331b429c9706   nginx:alpine   "/docker-entrypoint.…"   1 second ago         Up 1 second         0.0.0.0:8091->80/udp, 0.0.0.0:8092->80/tcp, 127.0.0.1:8090->80/tcp, [::]:8091->80/udp, [::]:8092->80/tcp   multi
8c623dc51d45   nginx:alpine   "/docker-entrypoint.…"   2 seconds ago        Up 2 seconds        0.0.0.0:32768->80/tcp, [::]:32768->80/tcp                                                                  pub
a95a86fa4567   nginx:alpine   "/docker-entrypoint.…"   About a minute ago   Up About a minute   0.0.0.0:8081->80/tcp, [::]:8081->80/tcp                                                                    web3
[exit 0]
```

## `docker port multi`

```text
80/tcp -> 0.0.0.0:8092
80/tcp -> 127.0.0.1:8090
80/tcp -> [::]:8092
80/udp -> 0.0.0.0:8091
80/udp -> [::]:8091
[exit 0]
```

## `docker rm -f pub multi`

```text
pub
multi
[exit 0]
```

## `docker run -d --name withlabel -l team=web alpine sleep 300`

```text
1b222a59277babf76415ff12f92d2e6ba4d8884e98683d1c2a9442cf53ba157e
[exit 0]
```

## `docker ps --filter label=team=web`

```text
CONTAINER ID   IMAGE     COMMAND       CREATED        STATUS                  PORTS     NAMES
1b222a59277b   alpine    "sleep 300"   1 second ago   Up Less than a second             withlabel
[exit 0]
```

## `docker inspect --format '{{json .Config.Labels}}' withlabel`

```text
{"team":"web"}
[exit 0]
```

## `docker rm -f withlabel`

```text
withlabel
[exit 0]
```

## `docker run --rm --pull always alpine echo hi`

```text
latest: Pulling from library/alpine
Digest: sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
Status: Image is up to date for alpine:latest
hi
[exit 0]
```

## `docker run --rm --pull never nosuchimage`

```text
docker: Error response from daemon: No such image: nosuchimage:latest

Run 'docker run --help' for more information
[exit 125]
```

## `docker run --rm --pull missing alpine echo hi`

```text
hi
[exit 0]
```

## `docker rmi busybox`

```text
Untagged: busybox:latest
Deleted: sha256:850f8d5ddea5167d5818f023fbbf809d9dcffc9d3c844e597e26b27b401ab7d5
[exit 0]
```

## `docker run --rm busybox echo hi`

```text
Unable to find image 'busybox:latest' locally
latest: Pulling from library/busybox


0fbb91084aa0: Pulling fs layer

4b6f5f3bbe4c: Downloading [==================================================>]  2.026kB/2.026kB

4b6f5f3bbe4c: Download complete 

0fbb91084aa0: Downloading [=======================>                           ]  1.049MB/2.226MB

0fbb91084aa0: Downloading [=======================>                           ]  1.049MB/2.226MB

0fbb91084aa0: Downloading [=======================>                           ]  1.049MB/2.226MB

0fbb91084aa0: Downloading [=======================>                           ]  1.049MB/2.226MB

0fbb91084aa0: Downloading [=======================>                           ]  1.049MB/2.226MB

0fbb91084aa0: Downloading [=======================>                           ]  1.049MB/2.226MB

0fbb91084aa0: Downloading [=======================>                           ]  1.049MB/2.226MB

0fbb91084aa0: Downloading [=======================>                           ]  1.049MB/2.226MB

0fbb91084aa0: Downloading [==================================================>]  2.226MB/2.226MB

0fbb91084aa0: Downloading [==================================================>]  2.226MB/2.226MB

0fbb91084aa0: Downloading [==================================================>]  2.226MB/2.226MB

0fbb91084aa0: Downloading [==================================================>]  2.226MB/2.226MB

0fbb91084aa0: Downloading [==================================================>]  2.226MB/2.226MB

0fbb91084aa0: Downloading [==================================================>]  2.226MB/2.226MB

0fbb91084aa0: Downloading [==================================================>]  2.226MB/2.226MB

0fbb91084aa0: Download complete 

0fbb91084aa0: Extracting 1 s

0fbb91084aa0: Extracting 1 s

0fbb91084aa0: Extracting 1 s

0fbb91084aa0: Extracting 1 s

0fbb91084aa0: Extracting 1 s

0fbb91084aa0: Extracting 1 s

0fbb91084aa0: Extracting 1 s

0fbb91084aa0: Extracting 1 s

0fbb91084aa0: Extracting 1 s

0fbb91084aa0: Pull complete 
Digest: sha256:850f8d5ddea5167d5818f023fbbf809d9dcffc9d3c844e597e26b27b401ab7d5
Status: Downloaded newer image for busybox:latest
hi
[exit 0]
```

## `docker run doesnotexist123`

```text
Unable to find image 'doesnotexist123:latest' locally
docker: Error response from daemon: pull access denied for doesnotexist123, repository does not exist or may require 'docker login'

Run 'docker run --help' for more information
[exit 125]
```

## `docker run --rm hello-world`

```text

Hello from Docker!
This message shows that your installation appears to be working correctly.

To generate this message, Docker took the following steps:
 1. The Docker client contacted the Docker daemon.
 2. The Docker daemon pulled the "hello-world" image from the Docker Hub.
    (amd64)
 3. The Docker daemon created a new container from that image which runs the
    executable that produces the output you are currently reading.
 4. The Docker daemon streamed that output to the Docker client, which sent it
    to your terminal.

To try something more ambitious, you can run an Ubuntu container with:
 $ docker run -it ubuntu bash

Share images, automate workflows, and more with a free Docker ID:
 https://hub.docker.com/

For more examples and ideas, visit:
 https://docs.docker.com/get-started/
[exit 0]
```

## `docker run hello-world`

```text

Hello from Docker!
This message shows that your installation appears to be working correctly.

To generate this message, Docker took the following steps:
 1. The Docker client contacted the Docker daemon.
 2. The Docker daemon pulled the "hello-world" image from the Docker Hub.
    (amd64)
 3. The Docker daemon created a new container from that image which runs the
    executable that produces the output you are currently reading.
 4. The Docker daemon streamed that output to the Docker client, which sent it
    to your terminal.

To try something more ambitious, you can run an Ubuntu container with:
 $ docker run -it ubuntu bash

Share images, automate workflows, and more with a free Docker ID:
 https://hub.docker.com/

For more examples and ideas, visit:
 https://docs.docker.com/get-started/
[exit 0]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED         STATUS                              PORTS                                     NAMES
118dfe73f71d   hello-world    "/hello"                 2 seconds ago   Exited (0) Less than a second ago                                             cranky_booth
36f7ea1d8da1   alpine         "sh -c 'exit 3'"         2 minutes ago   Exited (3) About a minute ago                                                 inspiring_moser
a95a86fa4567   nginx:alpine   "/docker-entrypoint.…"   2 minutes ago   Up 2 minutes                        0.0.0.0:8081->80/tcp, [::]:8081->80/tcp   web3
[exit 0]
```

## `docker run -d --name pg postgres:17-alpine`

```text
09d9ddc3c17f3d5fc16966a736a0aca8d336f11d7e2cb28b88e537d77c833783
[exit 0]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE                COMMAND                  CREATED          STATUS                     PORTS                                     NAMES
09d9ddc3c17f   postgres:17-alpine   "docker-entrypoint.s…"   8 seconds ago    Up 6 seconds               5432/tcp                                  pg
118dfe73f71d   hello-world          "/hello"                 10 seconds ago   Exited (0) 8 seconds ago                                             cranky_booth
36f7ea1d8da1   alpine               "sh -c 'exit 3'"         2 minutes ago    Exited (3) 2 minutes ago                                             inspiring_moser
a95a86fa4567   nginx:alpine         "/docker-entrypoint.…"   2 minutes ago    Up 2 minutes               0.0.0.0:8081->80/tcp, [::]:8081->80/tcp   web3
[exit 0]
```

## `docker logs pg`

```text
Error: Database is uninitialized and superuser password is not specified.
       You must specify POSTGRES_PASSWORD to a non-empty value for the
       superuser. For example, "-e POSTGRES_PASSWORD=password" on "docker run".

       You may also use "POSTGRES_HOST_AUTH_METHOD=trust" to allow all
       connections without a password. This is *not* recommended.

       See PostgreSQL documentation about "trust":
       https://www.postgresql.org/docs/current/auth-trust.html
[exit 0]
```

## `docker run -d --name pg2 -e POSTGRES_PASSWORD=secret postgres:17-alpine`

```text
d673b82ccb4f35b22ea8601e616d20a7b54f2d823380c73c38421e7b434ea267
[exit 0]
```

## `docker logs pg2`

```text
The files belonging to this database system will be owned by user "postgres".
This user must also own the server process.

The database cluster will be initialized with locale "en_US.utf8".
The default database encoding has accordingly been set to "UTF8".
The default text search configuration will be set to "english".

Data page checksums are disabled.

fixing permissions on existing directory /var/lib/postgresql/data ... ok
creating subdirectories ... ok
selecting dynamic shared memory implementation ... posix
selecting default "max_connections" ... 100
selecting default "shared_buffers" ... 128MB
selecting default time zone ... UTC
creating configuration files ... ok
running bootstrap script ... ok
[exit 0]
```

## `docker exec pg2 psql -U postgres -c 'select 1'`

```text
psql: error: connection to server on socket "/run/postgresql/.s.PGSQL.5432" failed: No such file or directory
	Is the server running locally and accepting connections on that socket?
[exit 2]
```

## `docker exec pg2 psql -U postgres -c '\l'`

```text
psql: error: connection to server on socket "/run/postgresql/.s.PGSQL.5432" failed: No such file or directory
	Is the server running locally and accepting connections on that socket?
[exit 2]
```

## `docker top pg2`

```text
PID                 USER                TIME                COMMAND
17563               70                  0:00                bash /usr/local/bin/docker-entrypoint.sh postgres
17600               70                  0:01                initdb --username=postgres --pwfile=/dev/fd/63
17607               70                  0:07                /usr/local/bin/postgres --single -F -O -j -c search_path=pg_catalog -c exit_on_error=true -c log_checkpoints=false template1
[exit 0]
```

## `docker run -d --name pglatest -e POSTGRES_PASSWORD=secret postgres`

```text
f2f62ad486616438083f580e66fff5c54f2526f5ee7e86ebaef762963f8b98ab
[exit 0]
```

## `docker logs pglatest`

```text
The files belonging to this database system will be owned by user "postgres".
This user must also own the server process.

The database cluster will be initialized with locale "en_US.utf8".
The default database encoding has accordingly been set to "UTF8".
The default text search configuration will be set to "english".

Data page checksums are enabled.

fixing permissions on existing directory /var/lib/postgresql/19/docker ... ok
creating subdirectories ... ok
selecting dynamic shared memory implementation ... posix
selecting default "max_connections" ... 100
selecting default "shared_buffers" ... 128MB
selecting default time zone ... Etc/UTC
creating configuration files ... ok
running bootstrap script ... ok
performing post-bootstrap initialization ... ok
syncing data to disk ... ok


Success. You can now start the database server using:

    pg_ctl -D /var/lib/postgresql/19/docker -l logfile start

initdb: warning: enabling "trust" authentication for local connections
initdb: hint: You can change this by editing pg_hba.conf or using the option -A, or --auth-local and --auth-host, the next time you run initdb.
waiting for server to start....2026-12-27 20:42:10.970 UTC [52] LOG:  starting PostgreSQL 19.0 (Debian 19.0-2.pgdg13+1) on x86_64-pc-linux-gnu, compiled by gcc (Debian 14.2.0-19) 14.2.0, 64-bit
2026-12-27 20:42:10.976 UTC [52] LOG:  listening on Unix socket "/var/run/postgresql/.s.PGSQL.5432"
2026-12-27 20:42:11.000 UTC [57] LOG:  database system was shut down at 2026-12-27 20:42:09 UTC
2026-12-27 20:42:11.013 UTC [52] LOG:  database system is ready to accept connections
 done
server started

/usr/local/bin/docker-entrypoint.sh: ignoring /docker-entrypoint-initdb.d/*

waiting for server to shut down....2026-12-27 20:42:11.265 UTC [52] LOG:  received fast shutdown request
2026-12-27 20:42:11.270 UTC [52] LOG:  aborting any active transactions
2026-12-27 20:42:11.279 UTC [52] LOG:  background worker "logical replication launcher" (PID 60) exited with exit code 1
2026-12-27 20:42:11.281 UTC [55] LOG:  shutting down
2026-12-27 20:42:11.286 UTC [55] LOG:  checkpoint starting: shutdown fast
2026-12-27 20:42:11.317 UTC [55] LOG:  checkpoint complete: shutdown fast: wrote 0 buffers (0.0%), wrote 3 SLRU buffers; 0 WAL file(s) added, 0 removed, 0 recycled; write=0.009 s, sync=0.004 s, total=0.035 s; sync files=2, longest=0.003 s, average=0.002 s; distance=0 kB, estimate=0 kB; lsn=0/0175F610, redo lsn=0/0175F610
2026-12-27 20:42:11.343 UTC [52] LOG:  database system is shut down
 done
server stopped

PostgreSQL init process complete; ready for start up.

2026-12-27 20:42:11.433 UTC [1] LOG:  starting PostgreSQL 19.0 (Debian 19.0-2.pgdg13+1) on x86_64-pc-linux-gnu, compiled by gcc (Debian 14.2.0-19) 14.2.0, 64-bit
2026-12-27 20:42:11.435 UTC [1] LOG:  listening on IPv4 address "0.0.0.0", port 5432
2026-12-27 20:42:11.435 UTC [1] LOG:  listening on IPv6 address "::", port 5432
2026-12-27 20:42:11.444 UTC [1] LOG:  listening on Unix socket "/var/run/postgresql/.s.PGSQL.5432"
2026-12-27 20:42:11.467 UTC [70] LOG:  database system was shut down at 2026-12-27 20:42:11 UTC
2026-12-27 20:42:11.480 UTC [1] LOG:  database system is ready to accept connections
[exit 0]
```

## `docker run -d --name cache redis:alpine`

```text
258ef43947c4269dbecd92ad6de3c7671a03fe14466823172fcfb8b1d69ab6e9
[exit 0]
```

## `docker logs cache`

```text
Starting Redis Server
1:C 27 Dec 2026 20:42:17.927 * oO0OoO0OoO0Oo Redis is starting oO0OoO0OoO0Oo
1:C 27 Dec 2026 20:42:17.927 * Redis version=8.12.2, bits=64, commit=00000000, modified=1, pid=1, just started
1:C 27 Dec 2026 20:42:17.927 * Configuration loaded
1:M 27 Dec 2026 20:42:17.928 * monotonic clock: x86 linux, kernel clocksource is not 'tsc'
1:M 27 Dec 2026 20:42:17.929 * monotonic clock: POSIX clock_gettime
1:M 27 Dec 2026 20:42:17.937 * Running mode=standalone, port=6379.
1:M 27 Dec 2026 20:42:17.944 * <bf> RedisBloom version 8.12.0 (Git=unknown)
1:M 27 Dec 2026 20:42:17.944 * <bf> Registering configuration options: [
1:M 27 Dec 2026 20:42:17.944 * <bf> 	{ bf-error-rate       :      0.01 }
1:M 27 Dec 2026 20:42:17.944 * <bf> 	{ bf-initial-size     :       100 }
1:M 27 Dec 2026 20:42:17.944 * <bf> 	{ bf-expansion-factor :         2 }
1:M 27 Dec 2026 20:42:17.944 * <bf> 	{ cf-bucket-size      :         2 }
1:M 27 Dec 2026 20:42:17.944 * <bf> 	{ cf-initial-size     :      1024 }
1:M 27 Dec 2026 20:42:17.944 * <bf> 	{ cf-max-iterations   :        20 }
1:M 27 Dec 2026 20:42:17.944 * <bf> 	{ cf-expansion-factor :         1 }
1:M 27 Dec 2026 20:42:17.944 * <bf> 	{ cf-max-expansions   :        32 }
1:M 27 Dec 2026 20:42:17.944 * <bf> ]
1:M 27 Dec 2026 20:42:17.945 * Module 'bf' loaded from /usr/local/lib/redis/modules//redisbloom.so
1:M 27 Dec 2026 20:42:18.152 * <search> search-workers default: 2 (min of MAX_WORKER_THREADS=16 and CPU cores)
1:M 27 Dec 2026 20:42:18.153 * <search> Redis version found by RedisSearch : 8.12.2 - oss
1:M 27 Dec 2026 20:42:18.154 * <search> RediSearch version 8.12.1 (Git=)
1:M 27 Dec 2026 20:42:18.154 * <search> gc: ON, prefix min length: 2, min word length to stem: 4, prefix max expansions: 200, query timeout (ms): 500, timeout policy: return, oom policy: return, cursor read size: 1000, cursor max idle (ms): 300000, max doctable size: 1000000, max number of search results:  1000000, default scorer: BM25STD,
1:M 27 Dec 2026 20:42:18.154 * <search> Initialized thread pools!
1:M 27 Dec 2026 20:42:18.155 * <search> Enabled workers threadpool of size 2
1:M 27 Dec 2026 20:42:18.155 * <search> Subscribe to config changes
1:M 27 Dec 2026 20:42:18.155 * <search> Subscribe to cluster slot migration events
1:M 27 Dec 2026 20:42:18.155 * <search> Subscribe to cluster topology change events
1:M 27 Dec 2026 20:42:18.155 * <search> Enabled role change notification
1:M 27 Dec 2026 20:42:18.156 * <search> Cluster configuration: AUTO partitions, type: 0, coordinator timeout: 0ms
1:M 27 Dec 2026 20:42:18.157 * Module 'search' loaded from /usr/local/lib/redis/modules//redisearch.so
1:M 27 Dec 2026 20:42:18.179 * <timeseries> RedisTimeSeries version 81200, git_sha=
1:M 27 Dec 2026 20:42:18.179 * <timeseries> Redis version found by RedisTimeSeries : 8.12.2 - oss
1:M 27 Dec 2026 20:42:18.179 * <timeseries> Registering configuration options: [
1:M 27 Dec 2026 20:42:18.180 * <timeseries> 	{ ts-compaction-policy   :              }
1:M 27 Dec 2026 20:42:18.180 * <timeseries> 	{ ts-num-threads         :            3 }
1:M 27 Dec 2026 20:42:18.180 * <timeseries> 	{ ts-libmr-protocol      :     INTERNAL }
1:M 27 Dec 2026 20:42:18.180 * <timeseries> 	{ ts-retention-policy    :            0 }
1:M 27 Dec 2026 20:42:18.180 * <timeseries> 	{ ts-duplicate-policy    :        block }
1:M 27 Dec 2026 20:42:18.180 * <timeseries> 	{ ts-chunk-size-bytes    :         4096 }
1:M 27 Dec 2026 20:42:18.180 * <timeseries> 	{ ts-encoding            :   compressed }
1:M 27 Dec 2026 20:42:18.180 * <timeseries> 	{ ts-ignore-max-time-diff:            0 }
1:M 27 Dec 2026 20:42:18.180 * <timeseries> 	{ ts-ignore-max-val-diff :     0.000000 }
1:M 27 Dec 2026 20:42:18.180 * <timeseries> 	{ ts-topology-events     :         true }
1:M 27 Dec 2026 20:42:18.180 * <timeseries> ]
1:M 27 Dec 2026 20:42:18.180 * <timeseries> Detected redis oss (cluster-enabled=no)
1:M 27 Dec 2026 20:42:18.181 * <timeseries> Subscribe to ASM events
1:M 27 Dec 2026 20:42:18.181 * <timeseries> Subscribe to topology changes events
1:M 27 Dec 2026 20:42:18.181 * <timeseries> Enabled diskless replication
1:M 27 Dec 2026 20:42:18.181 * Module 'timeseries' loaded from /usr/local/lib/redis/modules//redistimeseries.so
1:M 27 Dec 2026 20:42:18.303 * <ReJSON> Created new data type 'ReJSON-RL'
1:M 27 Dec 2026 20:42:18.304 * <ReJSON> version: 81200 git sha: unknown branch: unknown
1:M 27 Dec 2026 20:42:18.305 * <ReJSON> Exported RedisJSON_V1 API
1:M 27 Dec 2026 20:42:18.305 * <ReJSON> Exported RedisJSON_V2 API
1:M 27 Dec 2026 20:42:18.305 * <ReJSON> Exported RedisJSON_V3 API
1:M 27 Dec 2026 20:42:18.305 * <ReJSON> Exported RedisJSON_V4 API
1:M 27 Dec 2026 20:42:18.305 * <ReJSON> Exported RedisJSON_V5 API
1:M 27 Dec 2026 20:42:18.305 * <ReJSON> Exported RedisJSON_V6 API
1:M 27 Dec 2026 20:42:18.305 * <ReJSON> Exported RedisJSON_V7 API
1:M 27 Dec 2026 20:42:18.305 * <ReJSON> Exported RedisJSON_V8 API
1:M 27 Dec 2026 20:42:18.305 * <ReJSON> Exported RedisJSON_V9 API
1:M 27 Dec 2026 20:42:18.305 * <ReJSON> Exported RedisJSON_V10 API
1:M 27 Dec 2026 20:42:18.305 * <ReJSON> Enabled diskless replication
1:M 27 Dec 2026 20:42:18.305 * <ReJSON> Initialized shared string cache, thread safe: true.
1:M 27 Dec 2026 20:42:18.364 * Module 'ReJSON' loaded from /usr/local/lib/redis/modules//rejson.so
1:M 27 Dec 2026 20:42:18.364 * <search> Acquired RedisJSON_V10 API
1:M 27 Dec 2026 20:42:18.385 * Server initialized
1:M 27 Dec 2026 20:42:18.385 * Ready to accept connections tcp
1:M 27 Dec 2026 20:42:18.385 # WARNING: Redis does not require authentication and is not protected by network restrictions. Redis will accept connections from any IP address on any network interface.
[exit 0]
```

## `docker exec cache redis-cli ping`

```text
PONG
[exit 0]
```

## `docker exec cache redis-cli set greeting hello`

```text
OK
[exit 0]
```

## `docker exec cache redis-cli get greeting`

```text
hello
[exit 0]
```

## `docker exec cache redis-cli get nothing`

```text
(no output)
[exit 0]
```

## `docker top cache`

```text
PID                 USER                TIME                COMMAND
17928               999                 0:00                redis-server *:6379
[exit 0]
```

## `docker run -d --name cachelatest redis`

```text
0b1438177e4badc560c4259272194121f58b3575db99b4f6e32a70d55f8d551e
[exit 0]
```

## `docker logs cachelatest`

```text
Starting Redis Server
1:C 27 Dec 2026 20:42:26.363 * oO0OoO0OoO0Oo Redis is starting oO0OoO0OoO0Oo
1:C 27 Dec 2026 20:42:26.363 * Redis version=8.12.2, bits=64, commit=00000000, modified=1, pid=1, just started
1:C 27 Dec 2026 20:42:26.363 * Configuration loaded
1:M 27 Dec 2026 20:42:26.364 * monotonic clock: x86 linux, kernel clocksource is not 'tsc'
1:M 27 Dec 2026 20:42:26.364 * monotonic clock: POSIX clock_gettime
1:M 27 Dec 2026 20:42:26.367 * Running mode=standalone, port=6379.
1:M 27 Dec 2026 20:42:26.372 * <bf> RedisBloom version 8.12.0 (Git=unknown)
1:M 27 Dec 2026 20:42:26.373 * <bf> Registering configuration options: [
1:M 27 Dec 2026 20:42:26.373 * <bf> 	{ bf-error-rate       :      0.01 }
1:M 27 Dec 2026 20:42:26.373 * <bf> 	{ bf-initial-size     :       100 }
1:M 27 Dec 2026 20:42:26.373 * <bf> 	{ bf-expansion-factor :         2 }
1:M 27 Dec 2026 20:42:26.373 * <bf> 	{ cf-bucket-size      :         2 }
1:M 27 Dec 2026 20:42:26.373 * <bf> 	{ cf-initial-size     :      1024 }
1:M 27 Dec 2026 20:42:26.373 * <bf> 	{ cf-max-iterations   :        20 }
1:M 27 Dec 2026 20:42:26.373 * <bf> 	{ cf-expansion-factor :         1 }
1:M 27 Dec 2026 20:42:26.373 * <bf> 	{ cf-max-expansions   :        32 }
1:M 27 Dec 2026 20:42:26.373 * <bf> ]
1:M 27 Dec 2026 20:42:26.374 * Module 'bf' loaded from /usr/local/lib/redis/modules//redisbloom.so
1:M 27 Dec 2026 20:42:26.532 * <search> search-workers default: 2 (min of MAX_WORKER_THREADS=16 and CPU cores)
1:M 27 Dec 2026 20:42:26.533 * <search> Redis version found by RedisSearch : 8.12.2 - oss
1:M 27 Dec 2026 20:42:26.533 * <search> RediSearch version 8.12.1 (Git=)
1:M 27 Dec 2026 20:42:26.533 * <search> gc: ON, prefix min length: 2, min word length to stem: 4, prefix max expansions: 200, query timeout (ms): 500, timeout policy: return, oom policy: return, cursor read size: 1000, cursor max idle (ms): 300000, max doctable size: 1000000, max number of search results:  1000000, default scorer: BM25STD,
1:M 27 Dec 2026 20:42:26.533 * <search> Initialized thread pools!
1:M 27 Dec 2026 20:42:26.533 * <search> Enabled workers threadpool of size 2
1:M 27 Dec 2026 20:42:26.534 * <search> Subscribe to config changes
1:M 27 Dec 2026 20:42:26.534 * <search> Subscribe to cluster slot migration events
1:M 27 Dec 2026 20:42:26.534 * <search> Subscribe to cluster topology change events
1:M 27 Dec 2026 20:42:26.534 * <search> Enabled role change notification
1:M 27 Dec 2026 20:42:26.535 * <search> Cluster configuration: AUTO partitions, type: 0, coordinator timeout: 0ms
1:M 27 Dec 2026 20:42:26.538 * Module 'search' loaded from /usr/local/lib/redis/modules//redisearch.so
1:M 27 Dec 2026 20:42:26.562 * <timeseries> RedisTimeSeries version 81200, git_sha=
1:M 27 Dec 2026 20:42:26.563 * <timeseries> Redis version found by RedisTimeSeries : 8.12.2 - oss
1:M 27 Dec 2026 20:42:26.563 * <timeseries> Registering configuration options: [
1:M 27 Dec 2026 20:42:26.563 * <timeseries> 	{ ts-compaction-policy   :              }
1:M 27 Dec 2026 20:42:26.563 * <timeseries> 	{ ts-num-threads         :            3 }
1:M 27 Dec 2026 20:42:26.563 * <timeseries> 	{ ts-libmr-protocol      :     INTERNAL }
1:M 27 Dec 2026 20:42:26.563 * <timeseries> 	{ ts-retention-policy    :            0 }
1:M 27 Dec 2026 20:42:26.563 * <timeseries> 	{ ts-duplicate-policy    :        block }
1:M 27 Dec 2026 20:42:26.563 * <timeseries> 	{ ts-chunk-size-bytes    :         4096 }
1:M 27 Dec 2026 20:42:26.563 * <timeseries> 	{ ts-encoding            :   compressed }
1:M 27 Dec 2026 20:42:26.563 * <timeseries> 	{ ts-ignore-max-time-diff:            0 }
1:M 27 Dec 2026 20:42:26.563 * <timeseries> 	{ ts-ignore-max-val-diff :     0.000000 }
1:M 27 Dec 2026 20:42:26.563 * <timeseries> 	{ ts-topology-events     :         true }
1:M 27 Dec 2026 20:42:26.563 * <timeseries> ]
1:M 27 Dec 2026 20:42:26.563 * <timeseries> Detected redis oss (cluster-enabled=no)
1:M 27 Dec 2026 20:42:26.563 * <timeseries> Subscribe to ASM events
1:M 27 Dec 2026 20:42:26.564 * <timeseries> Subscribe to topology changes events
1:M 27 Dec 2026 20:42:26.564 * <timeseries> Enabled diskless replication
1:M 27 Dec 2026 20:42:26.564 * Module 'timeseries' loaded from /usr/local/lib/redis/modules//redistimeseries.so
1:M 27 Dec 2026 20:42:26.624 * <ReJSON> Created new data type 'ReJSON-RL'
1:M 27 Dec 2026 20:42:26.625 * <ReJSON> version: 81200 git sha: unknown branch: unknown
1:M 27 Dec 2026 20:42:26.625 * <ReJSON> Exported RedisJSON_V1 API
1:M 27 Dec 2026 20:42:26.625 * <ReJSON> Exported RedisJSON_V2 API
1:M 27 Dec 2026 20:42:26.625 * <ReJSON> Exported RedisJSON_V3 API
1:M 27 Dec 2026 20:42:26.625 * <ReJSON> Exported RedisJSON_V4 API
1:M 27 Dec 2026 20:42:26.625 * <ReJSON> Exported RedisJSON_V5 API
1:M 27 Dec 2026 20:42:26.625 * <ReJSON> Exported RedisJSON_V6 API
1:M 27 Dec 2026 20:42:26.625 * <ReJSON> Exported RedisJSON_V7 API
1:M 27 Dec 2026 20:42:26.625 * <ReJSON> Exported RedisJSON_V8 API
1:M 27 Dec 2026 20:42:26.625 * <ReJSON> Exported RedisJSON_V9 API
1:M 27 Dec 2026 20:42:26.625 * <ReJSON> Exported RedisJSON_V10 API
1:M 27 Dec 2026 20:42:26.625 * <ReJSON> Enabled diskless replication
1:M 27 Dec 2026 20:42:26.626 * <ReJSON> Initialized shared string cache, thread safe: true.
1:M 27 Dec 2026 20:42:26.626 * Module 'ReJSON' loaded from /usr/local/lib/redis/modules//rejson.so
1:M 27 Dec 2026 20:42:26.626 * <search> Acquired RedisJSON_V10 API
1:M 27 Dec 2026 20:42:26.628 * Server initialized
1:M 27 Dec 2026 20:42:26.628 * Ready to accept connections tcp
1:M 27 Dec 2026 20:42:26.628 # WARNING: Redis does not require authentication and is not protected by network restrictions. Redis will accept connections from any IP address on any network interface.
[exit 0]
```

## `docker run -d --name ng nginx`

```text
32ace89ac284664747bd2238a6f698db33ab79fa6c7f1793292a4885ed76167e
[exit 0]
```

## `docker logs ng`

```text
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: Getting the checksum of /etc/nginx/conf.d/default.conf
10-listen-on-ipv6-by-default.sh: info: Enabled listen on IPv6 in /etc/nginx/conf.d/default.conf
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2026/12/27 20:42:30 [notice] 1#1: using the "epoll" event method
2026/12/27 20:42:30 [notice] 1#1: nginx/1.31.11
2026/12/27 20:42:30 [notice] 1#1: built by gcc 14.2.0 (Debian 14.2.0-19)
2026/12/27 20:42:30 [notice] 1#1: OS: Linux 6.18.58.1-microsoft-standard-WSL2
2026/12/27 20:42:30 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1048576:1048576
2026/12/27 20:42:30 [notice] 1#1: start worker processes
2026/12/27 20:42:30 [notice] 1#1: start worker process 29
2026/12/27 20:42:30 [notice] 1#1: start worker process 30
[exit 0]
```

## `docker exec ng cat /etc/os-release`

```text
PRETTY_NAME="Debian GNU/Linux 13 (trixie)"
NAME="Debian GNU/Linux"
VERSION_ID="13"
VERSION="13 (trixie)"
VERSION_CODENAME=trixie
DEBIAN_VERSION_FULL=13.8
ID=debian
HOME_URL="https://www.debian.org/"
SUPPORT_URL="https://www.debian.org/support"
BUG_REPORT_URL="https://bugs.debian.org/"
[exit 0]
```

## `docker top ng`

```text
PID                 USER                TIME                COMMAND
18305               root                0:00                nginx: master process nginx -g daemon off;
18345               101                 0:00                nginx: worker process
18346               101                 0:00                nginx: worker process
[exit 0]
```

## `docker stats --no-stream`

```text
CONTAINER ID   NAME          CPU %     MEM USAGE / LIMIT     MEM %     NET I/O         BLOCK I/O         PIDS
32ace89ac284   ng            0.00%     4.941MiB / 3.292GiB   0.15%     586B / 126B     4.01MB / 8.19kB   3
0b1438177e4b   cachelatest   0.54%     41.5MiB / 3.292GiB    1.23%     712B / 126B     37.5MB / 0B       6
258ef43947c4   cache         0.50%     75.19MiB / 3.292GiB   2.23%     908B / 126B     73.6MB / 0B       6
f2f62ad48661   pglatest      0.16%     55.57MiB / 3.292GiB   1.65%     1.03kB / 126B   31MB / 41.1MB     8
d673b82ccb4f   pg2           0.06%     34.37MiB / 3.292GiB   1.02%     1.3kB / 126B    8.04MB / 53.3MB   6
a95a86fa4567   web3          0.00%     3.219MiB / 3.292GiB   0.10%     3.89kB / 126B   0B / 0B           3
[exit 0]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE                COMMAND                  CREATED              STATUS                          PORTS                                     NAMES
32ace89ac284   nginx                "/docker-entrypoint.…"   8 seconds ago        Up 7 seconds                    80/tcp                                    ng
0b1438177e4b   redis                "docker-entrypoint.s…"   11 seconds ago       Up 10 seconds                   6379/tcp                                  cachelatest
258ef43947c4   redis:alpine         "docker-entrypoint.s…"   20 seconds ago       Up 19 seconds                   6379/tcp                                  cache
f2f62ad48661   postgres             "docker-entrypoint.s…"   39 seconds ago       Up 33 seconds                   5432/tcp                                  pglatest
d673b82ccb4f   postgres:17-alpine   "docker-entrypoint.s…"   About a minute ago   Up About a minute               5432/tcp                                  pg2
09d9ddc3c17f   postgres:17-alpine   "docker-entrypoint.s…"   About a minute ago   Exited (1) About a minute ago                                             pg
118dfe73f71d   hello-world          "/hello"                 About a minute ago   Exited (0) About a minute ago                                             cranky_booth
36f7ea1d8da1   alpine               "sh -c 'exit 3'"         3 minutes ago        Exited (3) 3 minutes ago                                                  inspiring_moser
a95a86fa4567   nginx:alpine         "/docker-entrypoint.…"   4 minutes ago        Up 3 minutes                    0.0.0.0:8081->80/tcp, [::]:8081->80/tcp   web3
[exit 0]
```

## `docker ps -s`

```text
CONTAINER ID   IMAGE                COMMAND                  CREATED              STATUS              PORTS                                     NAMES         SIZE
32ace89ac284   nginx                "/docker-entrypoint.…"   8 seconds ago        Up 7 seconds        80/tcp                                    ng            81.9kB (virtual 177MB)
0b1438177e4b   redis                "docker-entrypoint.s…"   11 seconds ago       Up 10 seconds       6379/tcp                                  cachelatest   4.1kB (virtual 164MB)
258ef43947c4   redis:alpine         "docker-entrypoint.s…"   20 seconds ago       Up 20 seconds       6379/tcp                                  cache         4.1kB (virtual 137MB)
f2f62ad48661   postgres             "docker-entrypoint.s…"   39 seconds ago       Up 33 seconds       5432/tcp                                  pglatest      20.5kB (virtual 505MB)
d673b82ccb4f   postgres:17-alpine   "docker-entrypoint.s…"   About a minute ago   Up About a minute   5432/tcp                                  pg2           20.5kB (virtual 319MB)
a95a86fa4567   nginx:alpine         "/docker-entrypoint.…"   4 minutes ago        Up 3 minutes        0.0.0.0:8081->80/tcp, [::]:8081->80/tcp   web3          81.9kB (virtual 73.5MB)
[exit 0]
```

## `docker images`

```text
                                                                                                                                            i Info →   U  In Use
IMAGE                ID             DISK USAGE   CONTENT SIZE   EXTRA
alpine:3.24          f59abe656b69         13MB         3.94MB
alpine:latest        deacde40308b       13.1MB         3.97MB    U
busybox:latest       850f8d5ddea5        6.8MB         2.23MB
hello-world:latest   8c1bdbe92e92       25.9kB         9.49kB    U
nginx:alpine         25a0ee122bb0        103MB         29.7MB    U
nginx:latest         d7651a0bea49        244MB         66.9MB    U
postgres:17-alpine   84962f84a57f        439MB          121MB    U
postgres:latest      a3b48114862b        681MB          176MB    U
redis:alpine         7c001f908c1f        183MB         45.9MB    U
redis:latest         1a83f8503a70        225MB           61MB    U
ubuntu:24.04         541f4bc68ba6        119MB         31.7MB
ubuntu:latest        a8417def3fc3        163MB         45.9MB
[exit 0]
```

## `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          12        8         1.929GB   289MB (14%)
Containers      9         6         237.6kB   24.58kB (10%)
Local Volumes   3         3         80.9MB    0B (0%)
Build Cache     0         0         0B        0B
[exit 0]
```

## `docker rm -f pg pg2 pglatest cache cachelatest ng`

```text
pg
pg2
pglatest
cache
cachelatest
ng
[exit 0]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED              STATUS                          PORTS                                     NAMES
118dfe73f71d   hello-world    "/hello"                 About a minute ago   Exited (0) About a minute ago                                             cranky_booth
36f7ea1d8da1   alpine         "sh -c 'exit 3'"         3 minutes ago        Exited (3) 3 minutes ago                                                  inspiring_moser
a95a86fa4567   nginx:alpine   "/docker-entrypoint.…"   4 minutes ago        Up 3 minutes                    0.0.0.0:8081->80/tcp, [::]:8081->80/tcp   web3
[exit 0]
```

## `docker container prune -f`

```text
Deleted Containers:
118dfe73f71d9ca840e3bf50efb120b0c069a414d784f353daffae637d0fced3
36f7ea1d8da10d3442d0655c79c7b0b7976d9d81a21a87e31e303d23c995d502

Total reclaimed space: 8.192kB
[exit 0]
```

## `docker container prune -f`

```text
Total reclaimed space: 0B
[exit 0]
```

## `docker system prune -f`

```text
Total reclaimed space: 0B
[exit 0]
```
