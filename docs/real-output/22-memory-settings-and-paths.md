# Real output: memory limits, broken settings and paths

Recorded from Docker client and engine 29.10.2, running in an isolated `docker:29.10.2-dind` container, without a terminal. Each block shows the command, exactly what it printed, and its exit code in square brackets. Spaces at the end of a line were not kept. Blocks run in order, and containers that are not removed here were removed between the sections.

The recording computer was slow and had 1 GB of swap. With `--memory 64m` a container may use 64 MB of swap as well, and filling both took 12 to 16 seconds. Standard output and standard error were joined afterwards, so a line of an error can stand after a line that was printed later.

# Running out of memory

## `docker run --name big --memory 64m alpine tail /dev/zero`

```text
(no output)
[exit 137]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE     COMMAND            CREATED          STATUS                       PORTS     NAMES
2cc8d73a6cd9   alpine    "tail /dev/zero"   22 seconds ago   Exited (137) 2 seconds ago             big
[exit 0]
```

## `docker logs big`

```text
(no output)
[exit 0]
```

## `docker inspect big --format '{{json .State}}'`

```text
{"Status":"exited","Running":false,"Paused":false,"Restarting":false,"OOMKilled":true,"Dead":false,"Pid":0,"ExitCode":137,"Error":"","StartedAt":"2027-01-01T18:35:03.831467854Z","FinishedAt":"2027-01-01T18:35:19.922374418Z"}
[exit 0]
```

## `docker start big`

```text
big
[exit 0]
```

## `docker inspect big --format '{{json .State}}'`

```text
{"Status":"running","Running":true,"Paused":false,"Restarting":false,"OOMKilled":false,"Dead":false,"Pid":592,"ExitCode":0,"Error":"","StartedAt":"2027-01-01T18:35:25.823300431Z","FinishedAt":"2027-01-01T18:35:19.922374418Z"}
[exit 0]
```

## `docker start -a big`

```text
(no output)
[exit 137]
```

## `docker run --name shell --memory 64m alpine sh -c "tail /dev/zero"`

```text
(no output)
[exit 137]
```

## `docker inspect shell --format '{{json .State}}'`

```text
{"Status":"exited","Running":false,"Paused":false,"Restarting":false,"OOMKilled":true,"Dead":false,"Pid":0,"ExitCode":137,"Error":"","StartedAt":"2027-01-01T18:35:39.225860584Z","FinishedAt":"2027-01-01T18:35:52.752392218Z"}
[exit 0]
```

## `docker run --name after --memory 64m alpine sh -c "tail /dev/zero; echo after"`

```text
after
Killed
[exit 0]
```

## `docker inspect after --format '{{json .State}}'`

```text
{"Status":"exited","Running":false,"Paused":false,"Restarting":false,"OOMKilled":true,"Dead":false,"Pid":0,"ExitCode":0,"Error":"","StartedAt":"2027-01-01T18:35:59.69099789Z","FinishedAt":"2027-01-01T18:36:14.578731059Z"}
[exit 0]
```

## `docker run --name dash --memory 64m nginx sh -c "tail /dev/zero"`

```text
Killed
[exit 137]
```

## `docker inspect dash --format '{{json .State}}'`

```text
{"Status":"exited","Running":false,"Paused":false,"Restarting":false,"OOMKilled":true,"Dead":false,"Pid":0,"ExitCode":137,"Error":"","StartedAt":"2027-01-01T18:36:22.383803885Z","FinishedAt":"2027-01-01T18:36:34.532554858Z"}
[exit 0]
```

`tail /dev/zero` in `ubuntu:latest` did not fill the memory: after more than five minutes it used 1.73 MiB of its 64 MiB. That image has another `tail`. The container was then ended by hand, so its block is left out.

## `docker run -d --name back --memory 64m alpine tail /dev/zero`

```text
8b11e36cc1b037ce4dcc5ac18c8cd3f3ce94809e5a2ec8d2f0b5a7c1662739e4
[exit 0]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE     COMMAND            CREATED          STATUS         PORTS     NAMES
8b11e36cc1b0   alpine    "tail /dev/zero"   17 seconds ago   Up 6 seconds             back
[exit 0]
```

## `docker inspect back --format '{{json .State}}'`

```text
{"Status":"running","Running":true,"Paused":false,"Restarting":false,"OOMKilled":false,"Dead":false,"Pid":1237,"ExitCode":0,"Error":"","StartedAt":"2027-01-01T18:45:22.661251059Z","FinishedAt":"0001-01-01T00:00:00Z"}
[exit 0]
```

## `docker run -d --name few --memory 64m --restart on-failure:3 alpine tail /dev/zero`

```text
8a705f8607e2001b4aec582102f8fe30cd4006a357e330d31e3ece98cdd23ce9
[exit 0]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE     COMMAND            CREATED          STATUS                           PORTS     NAMES
8a705f8607e2   alpine    "tail /dev/zero"   16 seconds ago   Restarting (137) 2 seconds ago             few
8b11e36cc1b0   alpine    "tail /dev/zero"   34 seconds ago   Exited (137) 16 seconds ago                back
[exit 0]
```

## `docker inspect few --format '{{.RestartCount}} {{json .State}}'`

```text
1 {"Status":"running","Running":true,"Paused":false,"Restarting":false,"OOMKilled":false,"Dead":false,"Pid":1415,"ExitCode":0,"Error":"","StartedAt":"2027-01-01T18:45:45.742216256Z","FinishedAt":"2027-01-01T18:45:43.525235318Z"}
[exit 0]
```

## `docker run -d --name loop --memory 64m --restart always alpine tail /dev/zero`

```text
83f3fbb581612145427e153c47974894cf65cd82cf5735d72821689436dcc779
[exit 0]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE     COMMAND            CREATED          STATUS                           PORTS     NAMES
83f3fbb58161   alpine    "tail /dev/zero"   14 seconds ago   Restarting (137) 4 seconds ago             loop
8a705f8607e2   alpine    "tail /dev/zero"   32 seconds ago   Up 7 seconds                               few
8b11e36cc1b0   alpine    "tail /dev/zero"   50 seconds ago   Exited (137) 32 seconds ago                back
[exit 0]
```

## `docker inspect loop --format '{{.RestartCount}} {{json .State}}'`

```text
1 {"Status":"running","Running":true,"Paused":false,"Restarting":false,"OOMKilled":false,"Dead":false,"Pid":1639,"ExitCode":0,"Error":"","StartedAt":"2027-01-01T18:46:00.501154045Z","FinishedAt":"2027-01-01T18:45:57.904945197Z"}
[exit 0]
```

## `docker stop loop`

```text
loop
[exit 0]
```

## `docker inspect loop --format '{{json .State}}'`

```text
{"Status":"exited","Running":false,"Paused":false,"Restarting":false,"OOMKilled":true,"Dead":false,"Pid":0,"ExitCode":137,"Error":"","StartedAt":"2027-01-01T18:46:00.501154045Z","FinishedAt":"2027-01-01T18:46:08.543760232Z"}
[exit 0]
```

# Ended by force, not by memory

## `docker run -d --name killed --memory 64m alpine sleep 600`

```text
dd48fce8ef85e609a607b7676496093e175999ae418adf15ae7d185a56741a29
[exit 0]
```

## `docker kill killed`

```text
killed
[exit 0]
```

## `docker inspect killed --format '{{.State.ExitCode}} {{.State.OOMKilled}}'`

```text
137 false
[exit 0]
```

## `docker run -d --name stopped --memory 64m alpine sleep 600`

```text
61f185eefdd11ed350d5cf40fd9b3510f30878273c8ce84ff245cdc0007a9871
[exit 0]
```

## `docker stop -t 1 stopped`

```text
stopped
[exit 0]
```

## `docker inspect stopped --format '{{.State.ExitCode}} {{.State.OOMKilled}}'`

```text
137 false
[exit 0]
```

# A program of docker exec runs out of memory

## `docker run -d --name host --memory 64m alpine sleep 600`

```text
e1dfba3072df3695ac62f0bbdb9e78651a8fb334e8e01dcd04dca5e81fd873bc
[exit 0]
```

## `docker exec host tail /dev/zero`

```text
(no output)
[exit 137]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE     COMMAND       CREATED          STATUS                        PORTS     NAMES
e1dfba3072df   alpine    "sleep 600"   11 seconds ago   Up 8 seconds                            host
61f185eefdd1   alpine    "sleep 600"   20 seconds ago   Exited (137) 13 seconds ago             stopped
dd48fce8ef85   alpine    "sleep 600"   28 seconds ago   Exited (137) 21 seconds ago             killed
[exit 0]
```

## `docker inspect host --format '{{json .State}}'`

```text
{"Status":"running","Running":true,"Paused":false,"Restarting":false,"OOMKilled":true,"Dead":false,"Pid":2101,"ExitCode":0,"Error":"","StartedAt":"2027-01-01T18:46:36.294312953Z","FinishedAt":"0001-01-01T00:00:00Z"}
[exit 0]
```

## `docker kill host`

```text
host
[exit 0]
```

## `docker inspect host --format '{{.State.ExitCode}} {{.State.OOMKilled}}'`

```text
137 true
[exit 0]
```

## `docker start host`

```text
host
[exit 0]
```

## `docker inspect host --format '{{.State.ExitCode}} {{.State.OOMKilled}}'`

```text
0 false
[exit 0]
```

# A path that is not a program

The container `path` was removed before each `docker run --name path`.

## `docker run --name path alpine /etc`

```text
docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "/etc": is a directory: permission denied

Run 'docker run --help' for more information
[exit 126]
```

## `docker inspect path --format '{{json .State}}'`

```text
{"Status":"created","Running":false,"Paused":false,"Restarting":false,"OOMKilled":false,"Dead":false,"Pid":0,"ExitCode":126,"Error":"failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: \"/etc\": is a directory: permission denied","StartedAt":"0001-01-01T00:00:00Z","FinishedAt":"0001-01-01T00:00:00Z"}
[exit 0]
```

## `docker run --name path alpine /etc/passwd`

```text
docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "/etc/passwd": permission denied

Run 'docker run --help' for more information
[exit 126]
```

## `docker inspect path --format '{{json .State}}'`

```text
{"Status":"created","Running":false,"Paused":false,"Restarting":false,"OOMKilled":false,"Dead":false,"Pid":0,"ExitCode":126,"Error":"failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: \"/etc/passwd\": permission denied","StartedAt":"0001-01-01T00:00:00Z","FinishedAt":"0001-01-01T00:00:00Z"}
[exit 0]
```

## `docker run --name path alpine /nosuch`

```text
docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "/nosuch": stat /nosuch: no such file or directory

Run 'docker run --help' for more information
[exit 127]
```

## `docker inspect path --format '{{json .State}}'`

```text
{"Status":"created","Running":false,"Paused":false,"Restarting":false,"OOMKilled":false,"Dead":false,"Pid":0,"ExitCode":127,"Error":"failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: \"/nosuch\": stat /nosuch: no such file or directory","StartedAt":"0001-01-01T00:00:00Z","FinishedAt":"0001-01-01T00:00:00Z"}
[exit 0]
```

## `docker run --name path alpine /etc/nosuch`

```text
docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "/etc/nosuch": stat /etc/nosuch: no such file or directory

Run 'docker run --help' for more information
[exit 127]
```

## `docker inspect path --format '{{json .State}}'`

```text
{"Status":"created","Running":false,"Paused":false,"Restarting":false,"OOMKilled":false,"Dead":false,"Pid":0,"ExitCode":127,"Error":"failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: \"/etc/nosuch\": stat /etc/nosuch: no such file or directory","StartedAt":"0001-01-01T00:00:00Z","FinishedAt":"0001-01-01T00:00:00Z"}
[exit 0]
```

## `docker run --name path alpine etc`

```text
docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "etc": executable file not found in $PATH

Run 'docker run --help' for more information
[exit 127]
```

## `docker inspect path --format '{{json .State}}'`

```text
{"Status":"created","Running":false,"Paused":false,"Restarting":false,"OOMKilled":false,"Dead":false,"Pid":0,"ExitCode":127,"Error":"failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: \"etc\": executable file not found in $PATH","StartedAt":"0001-01-01T00:00:00Z","FinishedAt":"0001-01-01T00:00:00Z"}
[exit 0]
```

## `docker run --name path alpine ./etc`

```text
docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "./etc": is a directory: permission denied

Run 'docker run --help' for more information
[exit 126]
```

## `docker inspect path --format '{{json .State}}'`

```text
{"Status":"created","Running":false,"Paused":false,"Restarting":false,"OOMKilled":false,"Dead":false,"Pid":0,"ExitCode":126,"Error":"failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: \"./etc\": is a directory: permission denied","StartedAt":"0001-01-01T00:00:00Z","FinishedAt":"0001-01-01T00:00:00Z"}
[exit 0]
```

## `docker run --name path alpine /etc/passwd/x`

```text
docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "/etc/passwd/x": stat /etc/passwd/x: not a directory: Are you trying to mount a directory onto a file (or vice-versa)? Check if the specified host path exists and is the expected type

Run 'docker run --help' for more information
[exit 125]
```

## `docker inspect path --format '{{json .State}}'`

```text
{"Status":"created","Running":false,"Paused":false,"Restarting":false,"OOMKilled":false,"Dead":false,"Pid":0,"ExitCode":127,"Error":"failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: \"/etc/passwd/x\": stat /etc/passwd/x: not a directory: Are you trying to mount a directory onto a file (or vice-versa)? Check if the specified host path exists and is the expected type","StartedAt":"0001-01-01T00:00:00Z","FinishedAt":"0001-01-01T00:00:00Z"}
[exit 0]
```

## `docker run -d --name path alpine /etc`

```text
9f28e5d8436e61fb60aeed1f00e3e2267660b2649af05d3fde8aebcd9ec82076
docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "/etc": is a directory: permission denied

Run 'docker run --help' for more information
[exit 126]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE     COMMAND   CREATED        STATUS    PORTS     NAMES
9f28e5d8436e   alpine    "/etc"    1 second ago   Created             path
[exit 0]
```

## `docker start path`

```text
Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "/etc": is a directory: permission denied
failed to start containers: path
[exit 1]
```

## `docker start -a path`

```text
Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "/etc": is a directory: permission denied
[exit 1]
```

## `docker run -w /etc alpine ./passwd`

```text
docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "./passwd": permission denied

Run 'docker run --help' for more information
[exit 126]
```

## `docker run alpine /bin/echo hi`

```text
hi
[exit 0]
```

## `docker run alpine -e COLOR=blue`

```text
docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "-e": executable file not found in $PATH

Run 'docker run --help' for more information
[exit 127]
```

## `docker run nginx /etc/passwd`

```text
/docker-entrypoint.sh: 47: exec: /etc/passwd: Permission denied
[exit 126]
```

## `docker run ubuntu /etc`

```text
docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "/etc": is a directory: permission denied

Run 'docker run --help' for more information
[exit 126]
```

## `docker run -d --name up alpine sleep 600`

```text
d86c684a61f74aaf03e52ae66ccfdae8d24d184252d4f4e7dcc9767c100944db
[exit 0]
```

## `docker exec up /etc`

```text
OCI runtime exec failed: exec failed: unable to start container process: exec: "/etc": is a directory: permission denied
[exit 126]
```

## `docker exec up /etc/passwd`

```text
OCI runtime exec failed: exec failed: unable to start container process: exec: "/etc/passwd": permission denied
[exit 126]
```

## `docker exec up /nosuch`

```text
OCI runtime exec failed: exec failed: unable to start container process: exec: "/nosuch": stat /nosuch: no such file or directory
[exit 127]
```

## `docker exec up nosuch`

```text
OCI runtime exec failed: exec failed: unable to start container process: exec: "nosuch": executable file not found in $PATH
[exit 127]
```

## `docker run alpine sh -c '/etc'`

```text
sh: line 0: /etc: Permission denied
[exit 126]
```

## `docker run nginx sh -c '/etc'`

```text
sh: 1: /etc: Permission denied
[exit 126]
```

## `docker run ubuntu bash -c '/etc'`

```text
bash: line 1: /etc: Is a directory
[exit 126]
```

## `docker run alpine sh -c '/etc/passwd'`

```text
sh: line 0: /etc/passwd: Permission denied
[exit 126]
```

## `docker run nginx sh -c '/etc/passwd'`

```text
sh: 1: /etc/passwd: Permission denied
[exit 126]
```

## `docker run ubuntu bash -c '/etc/passwd'`

```text
bash: line 1: /etc/passwd: Permission denied
[exit 126]
```

## `docker run alpine sh -c '/nosuch'`

```text
sh: line 0: /nosuch: not found
[exit 127]
```

## `docker run nginx sh -c '/nosuch'`

```text
sh: 1: /nosuch: not found
[exit 127]
```

## `docker run ubuntu bash -c '/nosuch'`

```text
bash: line 1: /nosuch: No such file or directory
[exit 127]
```

# printenv

## `docker run -e COLOR=blue -e EMPTY= alpine printenv`

```text
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
HOSTNAME=defa92a88f34
COLOR=blue
EMPTY=
HOME=/root
[exit 0]
```

## `docker run -e COLOR=blue alpine printenv COLOR`

```text
blue
[exit 0]
```

## `docker run alpine printenv COLOR`

```text
(no output)
[exit 1]
```

## `docker run -e COLOR=blue alpine printenv HOME COLOR NOPE`

```text
/root
blue
[exit 1]
```

## `docker run -e COLOR=blue -e EMPTY= alpine printenv EMPTY`

```text
(no output)
[exit 0]
```

## `docker run -e COLOR=blue alpine sh -c 'printenv COLOR; X=1; printenv X; export X; printenv X'`

```text
blue
1
[exit 0]
```

## `docker run -e COLOR=blue -e EMPTY= ubuntu printenv`

```text
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
HOSTNAME=889aea3fc50c
COLOR=blue
EMPTY=
HOME=/root
[exit 0]
```

## `docker run -e COLOR=blue ubuntu printenv COLOR`

```text
blue
[exit 0]
```

## `docker run ubuntu printenv COLOR`

```text
(no output)
[exit 1]
```

## `docker run -e COLOR=blue ubuntu printenv HOME COLOR NOPE`

```text
/root
blue
[exit 1]
```

## `docker run -e COLOR=blue -e EMPTY= ubuntu printenv EMPTY`

```text
(no output)
[exit 0]
```

## `docker run -e COLOR=blue ubuntu sh -c 'printenv COLOR; X=1; printenv X; export X; printenv X'`

```text
blue
1
[exit 0]
```

## `docker run -e COLOR=blue -e EMPTY= nginx printenv`

```text
HOSTNAME=38a77e374c3b
HOME=/root
PKG_RELEASE=1~trixie
COLOR=blue
DYNPKG_RELEASE=1~trixie
ACME_VERSION=0.4.2
NGINX_VERSION=1.31.11
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
EMPTY=
NJS_VERSION=1.0.2
NJS_RELEASE=1~trixie
PWD=/
[exit 0]
```

## `docker run -e COLOR=blue nginx printenv COLOR`

```text
blue
[exit 0]
```

## `docker run nginx printenv COLOR`

```text
(no output)
[exit 1]
```

## `docker run -e COLOR=blue nginx printenv HOME COLOR NOPE`

```text
/root
blue
[exit 1]
```

## `docker run -e COLOR=blue -e EMPTY= nginx printenv EMPTY`

```text
(no output)
[exit 0]
```

## `docker run -e COLOR=blue nginx sh -c 'printenv COLOR; X=1; printenv X; export X; printenv X'`

```text
blue
1
[exit 0]
```

## `docker run -e COLOR=blue -e EMPTY= postgres printenv`

```text
HOSTNAME=9e3eef55174c
COLOR=blue
PWD=/
HOME=/root
LANG=en_US.utf8
GOSU_VERSION=1.20
PG_MAJOR=19
PG_VERSION=19.0-2.pgdg13+1
EMPTY=
SHLVL=0
PGDATA=/var/lib/postgresql/19/docker
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/usr/lib/postgresql/19/bin
[exit 0]
```

## `docker run -e COLOR=blue postgres printenv COLOR`

```text
blue
[exit 0]
```

## `docker run postgres printenv COLOR`

```text
(no output)
[exit 1]
```

## `docker run -e COLOR=blue postgres printenv HOME COLOR NOPE`

```text
/root
blue
[exit 1]
```

## `docker run -e COLOR=blue -e EMPTY= postgres printenv EMPTY`

```text
(no output)
[exit 0]
```

## `docker run -e COLOR=blue postgres sh -c 'printenv COLOR; X=1; printenv X; export X; printenv X'`

```text
blue
1
[exit 0]
```

## `docker run -e COLOR=blue ubuntu bash -c printenv`

```text
HOSTNAME=26045c74dba7
COLOR=blue
PWD=/
HOME=/root
SHLVL=0
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
_=/usr/bin/printenv
[exit 0]
```

## `docker run -e COLOR=blue alpine sh -c printenv`

```text
HOSTNAME=11f60ffa1e7b
SHLVL=1
HOME=/root
COLOR=blue
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
PWD=/
[exit 0]
```

## `docker run -e COLOR=blue alpine sh -c 'echo $COLOR'`

```text
blue
[exit 0]
```

# Redirection inside sh -c

## `docker run --rm --hostname box alpine sh -c 'echo hi > /a.txt; cat /a.txt'`

```text
hi
[exit 0]
```

## `docker run --rm --hostname box alpine sh -c 'echo one > /a.txt; echo two >> /a.txt; cat /a.txt; ls -l /a.txt'`

```text
one
two
-rw-r--r--    1 root     root             8 Jan  1 18:53 /a.txt
[exit 0]
```

## `docker run --rm --hostname box alpine sh -c 'echo hi > /nope/a.txt; echo after'`

```text
sh: line 0: can't create /nope/a.txt: nonexistent directory
after
[exit 0]
```

## `docker run --rm --hostname box alpine sh -c 'echo hi > /etc; echo after'`

```text
sh: line 0: can't create /etc: Is a directory
after
[exit 0]
```

## `docker run --rm --hostname box alpine sh -c 'ls /nope 2> /a.txt; cat /a.txt'`

```text
ls: /nope: No such file or directory
[exit 0]
```

## `docker run --rm --hostname box alpine sh -c 'ls /nope > /a.txt 2>&1; cat /a.txt'`

```text
ls: /nope: No such file or directory
[exit 0]
```

## `docker run --rm --hostname box alpine sh -c 'echo hi > /dev/null'`

```text
(no output)
[exit 0]
```

## `docker run --rm --hostname box alpine sh -c '> /a.txt; ls -l /a.txt'`

```text
-rw-r--r--    1 root     root             0 Jan  1 18:54 /a.txt
[exit 0]
```

## `docker run --rm --hostname box alpine sh -c 'cat < /etc/hostname > /a.txt; echo $?'`

```text
0
[exit 0]
```

## `docker run --rm --hostname box alpine sh -c 'cat < /nope; echo $?'`

```text
sh: line 0: can't open /nope: no such file
1
[exit 0]
```

## `docker run --rm --hostname box alpine sh -c 'echo hi > /nope/a.txt'`

```text
sh: line 0: can't create /nope/a.txt: nonexistent directory
[exit 1]
```

## `docker run --rm --hostname box alpine sh -c 'echo hi 1>&2'`

```text
hi
[exit 0]
```

## `docker run --rm --hostname box alpine sh -c 'cd /tmp; echo hi > a.txt; cat /tmp/a.txt'`

```text
hi
[exit 0]
```

## `docker run --rm --hostname box nginx sh -c 'echo hi > /a.txt; cat /a.txt'`

```text
hi
[exit 0]
```

## `docker run --rm --hostname box nginx sh -c 'echo one > /a.txt; echo two >> /a.txt; cat /a.txt; ls -l /a.txt'`

```text
one
two
-rw-r--r-- 1 root root 8 Jan  1 18:54 /a.txt
[exit 0]
```

## `docker run --rm --hostname box nginx sh -c 'echo hi > /nope/a.txt; echo after'`

```text
sh: 1: cannot create /nope/a.txt: Directory nonexistent
after
[exit 0]
```

## `docker run --rm --hostname box nginx sh -c 'echo hi > /etc; echo after'`

```text
sh: 1: cannot create /etc: Is a directory
after
[exit 0]
```

## `docker run --rm --hostname box nginx sh -c 'ls /nope 2> /a.txt; cat /a.txt'`

```text
ls: cannot access '/nope': No such file or directory
[exit 0]
```

## `docker run --rm --hostname box nginx sh -c 'ls /nope > /a.txt 2>&1; cat /a.txt'`

```text
ls: cannot access '/nope': No such file or directory
[exit 0]
```

## `docker run --rm --hostname box nginx sh -c 'echo hi > /dev/null'`

```text
(no output)
[exit 0]
```

## `docker run --rm --hostname box nginx sh -c '> /a.txt; ls -l /a.txt'`

```text
-rw-r--r-- 1 root root 0 Jan  1 18:55 /a.txt
[exit 0]
```

## `docker run --rm --hostname box nginx sh -c 'cat < /etc/hostname > /a.txt; echo $?'`

```text
0
[exit 0]
```

## `docker run --rm --hostname box nginx sh -c 'cat < /nope; echo $?'`

```text
sh: 1: cannot open /nope: No such file
2
[exit 0]
```

## `docker run --rm --hostname box nginx sh -c 'echo hi > /nope/a.txt'`

```text
sh: 1: cannot create /nope/a.txt: Directory nonexistent
[exit 2]
```

## `docker run --rm --hostname box nginx sh -c 'echo hi 1>&2'`

```text
hi
[exit 0]
```

## `docker run --rm --hostname box nginx sh -c 'cd /tmp; echo hi > a.txt; cat /tmp/a.txt'`

```text
hi
[exit 0]
```

## `docker run --rm --hostname box ubuntu bash -c 'echo hi > /a.txt; cat /a.txt'`

```text
hi
[exit 0]
```

## `docker run --rm --hostname box ubuntu bash -c 'echo one > /a.txt; echo two >> /a.txt; cat /a.txt; ls -l /a.txt'`

```text
one
two
-rw-r--r-- 1 root root 8 Jan  1 18:56 /a.txt
[exit 0]
```

## `docker run --rm --hostname box ubuntu bash -c 'echo hi > /nope/a.txt; echo after'`

```text
bash: line 1: /nope/a.txt: No such file or directory
after
[exit 0]
```

## `docker run --rm --hostname box ubuntu bash -c 'echo hi > /etc; echo after'`

```text
bash: line 1: /etc: Is a directory
after
[exit 0]
```

## `docker run --rm --hostname box ubuntu bash -c 'ls /nope 2> /a.txt; cat /a.txt'`

```text
ls: cannot access '/nope': No such file or directory
[exit 0]
```

## `docker run --rm --hostname box ubuntu bash -c 'ls /nope > /a.txt 2>&1; cat /a.txt'`

```text
ls: cannot access '/nope': No such file or directory
[exit 0]
```

## `docker run --rm --hostname box ubuntu bash -c 'echo hi > /dev/null'`

```text
(no output)
[exit 0]
```

## `docker run --rm --hostname box ubuntu bash -c '> /a.txt; ls -l /a.txt'`

```text
-rw-r--r-- 1 root root 0 Jan  1 18:57 /a.txt
[exit 0]
```

## `docker run --rm --hostname box ubuntu bash -c 'cat < /etc/hostname > /a.txt; echo $?'`

```text
0
[exit 0]
```

## `docker run --rm --hostname box ubuntu bash -c 'cat < /nope; echo $?'`

```text
bash: line 1: /nope: No such file or directory
1
[exit 0]
```

## `docker run --rm --hostname box ubuntu bash -c 'echo hi > /nope/a.txt'`

```text
bash: line 1: /nope/a.txt: No such file or directory
[exit 1]
```

## `docker run --rm --hostname box ubuntu bash -c 'echo hi 1>&2'`

```text
hi
[exit 0]
```

## `docker run --rm --hostname box ubuntu bash -c 'cd /tmp; echo hi > a.txt; cat /tmp/a.txt'`

```text
hi
[exit 0]
```

# env files

The files, as `printf` wrote them. `app.env` is `COLOR=blue\nSIZE=big\n`. `mixed.env` is `# a comment\n\nCOLOR=blue\n  SIZE=big\nQUOTED="a b"\nHOSTVAR\n`, and the host has no variable `HOSTVAR`. `space.env` is `MY COLOR=blue\n` and `noname.env` is `=blue\n`. `utf16.env` is `COLOR=blue` with a Windows line end in UTF-16 with its byte order mark, as `>` writes it in Windows PowerShell 5.1. `bom.env` is the same line in UTF-8 with a byte order mark.

## `docker run --rm --env-file app.env alpine env`

```text
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
HOSTNAME=24a86fed222a
COLOR=blue
SIZE=big
HOME=/root
[exit 0]
```

## `docker run --rm --env-file app.env -e COLOR=red alpine env`

```text
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
HOSTNAME=311df88f06b5
SIZE=big
COLOR=red
HOME=/root
[exit 0]
```

## `docker run --rm -e COLOR=red --env-file app.env alpine env`

```text
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
HOSTNAME=b9cde3583d56
SIZE=big
COLOR=red
HOME=/root
[exit 0]
```

## `docker run --rm --env-file mixed.env alpine env`

```text
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
HOSTNAME=c67d38ba1392
COLOR=blue
SIZE=big
QUOTED="a b"
HOME=/root
[exit 0]
```

## `docker run --rm --env-file space.env alpine env`

```text
docker: --env-file: invalid env file (space.env): variable 'MY COLOR' contains whitespaces

Run 'docker run --help' for more information
[exit 125]
```

## `docker run --rm --env-file noname.env alpine env`

```text
docker: --env-file: invalid env file (noname.env): no variable name on line '=blue'

Run 'docker run --help' for more information
[exit 125]
```

## `docker run --rm --env-file utf16.env alpine env`

```text
docker: --env-file: invalid env file (utf16.env): invalid utf8 bytes at line 1: [255 254 67 0 79 0 76 0 79 0 82 0 61 0 98 0 108 0 117 0 101 0 13 0]

Run 'docker run --help' for more information
[exit 125]
```

## `docker run --rm --env-file bom.env alpine sh -c "env | cat -A"`

```text
HOSTNAME=f5717a9bae51$
SHLVL=1$
HOME=/root$
COLOR=blue$
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin$
PWD=/$
[exit 0]
```

## `docker run --rm --env-file nope.env alpine env`

```text
docker: --env-file: open nope.env: no such file or directory

Run 'docker run --help' for more information
[exit 125]
```

## `docker run --name db postgres`

```text
Error: Database is uninitialized and superuser password is not specified.
       You must specify POSTGRES_PASSWORD to a non-empty value for the
       superuser. For example, "-e POSTGRES_PASSWORD=password" on "docker run".

       You may also use "POSTGRES_HOST_AUTH_METHOD=trust" to allow all
       connections without a password. This is *not* recommended.

       See PostgreSQL documentation about "trust":
       https://www.postgresql.org/docs/current/auth-trust.html
[exit 1]
```

## `docker run --name db2 postgres -e POSTGRES_PASSWORD=secret`

```text
Error: Database is uninitialized and superuser password is not specified.
       You must specify POSTGRES_PASSWORD to a non-empty value for the
       superuser. For example, "-e POSTGRES_PASSWORD=password" on "docker run".

       You may also use "POSTGRES_HOST_AUTH_METHOD=trust" to allow all
       connections without a password. This is *not* recommended.

       See PostgreSQL documentation about "trust":
       https://www.postgresql.org/docs/current/auth-trust.html
[exit 1]
```

## `docker run -d --name db3 -e POSTGRES_PASSWORD=secret postgres`

```text
dcbd1d78a9cde54bba15c61ea1d363044dd8e6675007b6d8e598e1fea0f0d17d
[exit 0]
```

## `docker inspect db3 --format '{{.State.Status}}'`

```text
running
[exit 0]
```

## `docker inspect db3 --format '{{json .State}}'`

```text
{"Status":"running","Running":true,"Paused":false,"Restarting":false,"OOMKilled":false,"Dead":false,"Pid":14529,"ExitCode":0,"Error":"","StartedAt":"2027-01-01T18:58:16.925426797Z","FinishedAt":"0001-01-01T00:00:00Z"}
[exit 0]
```

## `docker inspect db3 --format '{{json .Config.Env}}'`

```text
["POSTGRES_PASSWORD=secret","PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/usr/lib/postgresql/19/bin","GOSU_VERSION=1.20","LANG=en_US.utf8","PG_MAJOR=19","PG_VERSION=19.0-2.pgdg13+1","PGDATA=/var/lib/postgresql/19/docker"]
[exit 0]
```

## `docker inspect db3 --format '{{range .Config.Env}}{{println .}}{{end}}'`

```text
POSTGRES_PASSWORD=secret
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/usr/lib/postgresql/19/bin
GOSU_VERSION=1.20
LANG=en_US.utf8
PG_MAJOR=19
PG_VERSION=19.0-2.pgdg13+1
PGDATA=/var/lib/postgresql/19/docker
[exit 0]
```

## `docker inspect db3 --format '{{.Config.Image}}'`

```text
postgres
[exit 0]
```

## `docker inspect db3 --format '{{.RestartCount}}'`

```text
0
[exit 0]
```

## `docker inspect db3 --format '{{json .HostConfig.RestartPolicy}}'`

```text
{"Name":"no","MaximumRetryCount":0}
[exit 0]
```

## `docker inspect db3 --format '{{json .Mounts}}'`

```text
[{"Type":"volume","Name":"5c6607bd4b7311c423c16233e8bce95d5de7b55123c7fb65ffb6905808d2195f","Source":"/var/lib/docker/volumes/5c6607bd4b7311c423c16233e8bce95d5de7b55123c7fb65ffb6905808d2195f/_data","Destination":"/var/lib/postgresql","Driver":"local","Mode":"","RW":true,"Propagation":""}]
[exit 0]
```

## `docker inspect db3 --format '{{json .Config.Volumes}}'`

```text
{"/var/lib/postgresql":{}}
[exit 0]
```

## `docker inspect db3 --format '{{json .HostConfig.Binds}}'`

```text
null
[exit 0]
```

# A path that is not a program, in images with a start script

Here the script of the image starts first, so the container did run: `docker inspect` showed the status `exited`, the same exit code as below and a start time each time. Each container was removed before the next one.

## `docker run --name entry nginx nosuch`

```text
/docker-entrypoint.sh: 47: exec: nosuch: not found
[exit 127]
```

## `docker run --name entry nginx /nosuch`

```text
/docker-entrypoint.sh: 47: exec: /nosuch: not found
[exit 127]
```

## `docker run --name entry nginx /etc`

```text
/docker-entrypoint.sh: 47: exec: /etc: Permission denied
[exit 126]
```

## `docker run --name entry nginx /etc/passwd`

```text
/docker-entrypoint.sh: 47: exec: /etc/passwd: Permission denied
[exit 126]
```

## `docker run --name entry nginx:alpine nosuch`

```text
/docker-entrypoint.sh: exec: line 47: nosuch: not found
[exit 127]
```

## `docker run --name entry nginx:alpine /nosuch`

```text
/docker-entrypoint.sh: exec: line 47: /nosuch: not found
[exit 127]
```

## `docker run --name entry nginx:alpine /etc`

```text
/docker-entrypoint.sh: exec: line 47: /etc: Permission denied
[exit 126]
```

## `docker run --name entry nginx:alpine /etc/passwd`

```text
/docker-entrypoint.sh: exec: line 47: /etc/passwd: Permission denied
[exit 126]
```

## `docker run --name entry postgres nosuch`

```text
/usr/local/bin/docker-entrypoint.sh: line 389: exec: nosuch: not found
[exit 127]
```

## `docker run --name entry postgres /nosuch`

```text
/usr/local/bin/docker-entrypoint.sh: line 389: /nosuch: No such file or directory
[exit 127]
```

## `docker run --name entry postgres /etc`

```text
/usr/local/bin/docker-entrypoint.sh: line 389: /etc: Is a directory
/usr/local/bin/docker-entrypoint.sh: line 389: exec: /etc: cannot execute: Is a directory
[exit 126]
```

## `docker run --name entry postgres /etc/passwd`

```text
/usr/local/bin/docker-entrypoint.sh: line 389: /etc/passwd: Permission denied
[exit 126]
```

# printenv of an empty variable prints an empty line

## `docker run -e EMPTY= alpine printenv EMPTY | wc -c`

```text
1
[exit 0]
```

## `docker run -e EMPTY= ubuntu printenv EMPTY | wc -c`

```text
1
[exit 0]
```

## `docker run alpine -e COLOR=blue env`

```text
docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "-e": executable file not found in $PATH

Run 'docker run --help' for more information
[exit 127]
```

## `docker run nginx -e COLOR=blue`

```text
/docker-entrypoint.sh: 47: exec: -e: not found
[exit 127]
```

# A configuration that nginx cannot read

The container `web` was removed before each `docker run` and `docker create`. `unknown.conf` is `colour blue;`. `nosemi.conf` is the stock `nginx.conf` without the `;` after `worker_processes  auto`. `nolisten.conf` is the stock `default.conf` without the `;` after `listen       80`. `other.conf` is `server { listen 80; root /usr/share/nginx/html; }`.

## `docker run -d --name web nginx`

```text
d4d0d26684ca0e44ff1e97fbcc727b3c06b2dc34c5cc69213b1b0b22574bf020
[exit 0]
```

## `docker exec web rm /etc/nginx/nginx.conf`

```text
(no output)
[exit 0]
```

## `docker restart web`

```text
web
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
2027/01/01 18:48:59 [notice] 1#1: using the "epoll" event method
2027/01/01 18:48:59 [notice] 1#1: nginx/1.31.11
2027/01/01 18:48:59 [notice] 1#1: built by gcc 14.2.0 (Debian 14.2.0-19)
2027/01/01 18:48:59 [notice] 1#1: OS: Linux 6.18.58.1-microsoft-standard-WSL2
2027/01/01 18:48:59 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1048576:1048576
2027/01/01 18:48:59 [notice] 1#1: start worker processes
2027/01/01 18:48:59 [notice] 1#1: start worker process 30
2027/01/01 18:48:59 [notice] 1#1: start worker process 31
2027/01/01 18:49:02 [notice] 1#1: signal 3 (SIGQUIT) received, shutting down
2027/01/01 18:49:02 [notice] 30#30: gracefully shutting down
2027/01/01 18:49:02 [notice] 31#31: gracefully shutting down
2027/01/01 18:49:02 [notice] 31#31: exiting
2027/01/01 18:49:02 [notice] 31#31: exit
2027/01/01 18:49:02 [notice] 30#30: exiting
2027/01/01 18:49:02 [notice] 30#30: exit
2027/01/01 18:49:02 [notice] 1#1: signal 17 (SIGCHLD) received from 31
2027/01/01 18:49:02 [notice] 1#1: worker process 31 exited with code 0
2027/01/01 18:49:02 [notice] 1#1: signal 29 (SIGIO) received
2027/01/01 18:49:02 [notice] 1#1: signal 17 (SIGCHLD) received from 30
2027/01/01 18:49:02 [notice] 1#1: worker process 30 exited with code 0
2027/01/01 18:49:02 [notice] 1#1: exit
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: IPv6 listen already enabled
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2027/01/01 18:49:07 [emerg] 1#1: open() "/etc/nginx/nginx.conf" failed (2: No such file or directory)
nginx: [emerg] open() "/etc/nginx/nginx.conf" failed (2: No such file or directory)
[exit 0]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE     COMMAND                  CREATED          STATUS                     PORTS     NAMES
d4d0d26684ca   nginx     "/docker-entrypoint.…"   15 seconds ago   Exited (1) 2 seconds ago             web
[exit 0]
```

## `docker inspect web --format '{{.State.Status}} {{.State.ExitCode}} {{.State.OOMKilled}}'`

```text
exited 1 false
[exit 0]
```

## `docker start -a web`

```text
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: IPv6 listen already enabled
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2027/01/01 18:49:13 [emerg] 1#1: open() "/etc/nginx/nginx.conf" failed (2: No such file or directory)
nginx: [emerg] open() "/etc/nginx/nginx.conf" failed (2: No such file or directory)
[exit 1]
```

## `docker create --name web nginx`

```text
b4933daad07e547783d8ffdd3d3e5e1e23c4bf98e74b2348c082ff7d890947c9
[exit 0]
```

## `docker cp /tmp/unknown.conf web:/etc/nginx/nginx.conf`

```text
(no output)
[exit 0]
```

## `docker start web`

```text
web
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
2027/01/01 18:49:38 [emerg] 1#1: unknown directive "colour" in /etc/nginx/nginx.conf:1
nginx: [emerg] unknown directive "colour" in /etc/nginx/nginx.conf:1
[exit 0]
```

## `docker inspect web --format '{{.State.Status}} {{.State.ExitCode}} {{.State.OOMKilled}}'`

```text
exited 1 false
[exit 0]
```

## `docker exec web cat /etc/nginx/conf.d/default.conf`

```text
Error response from daemon: container b4933daad07e547783d8ffdd3d3e5e1e23c4bf98e74b2348c082ff7d890947c9 is not running
[exit 1]
```

## `docker create --name web nginx`

```text
2538183810cd76901b389e2d57bf95828734f52be25e346b7f6048da1773c0aa
[exit 0]
```

## `docker cp /tmp/nosemi.conf web:/etc/nginx/nginx.conf`

```text
(no output)
[exit 0]
```

## `docker start web`

```text
web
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
2027/01/01 18:49:49 [emerg] 1#1: invalid number of arguments in "worker_processes" directive in /etc/nginx/nginx.conf:5
nginx: [emerg] invalid number of arguments in "worker_processes" directive in /etc/nginx/nginx.conf:5
[exit 0]
```

## `docker inspect web --format '{{.State.Status}} {{.State.ExitCode}} {{.State.OOMKilled}}'`

```text
exited 1 false
[exit 0]
```

## `docker exec web cat /etc/nginx/conf.d/default.conf`

```text
Error response from daemon: container 2538183810cd76901b389e2d57bf95828734f52be25e346b7f6048da1773c0aa is not running
[exit 1]
```

## `docker create --name web nginx`

```text
712f33d5e4e82cc443be0533f1106604b9954765a4f6477177a9197316aa8026
[exit 0]
```

## `docker cp /tmp/unknown.conf web:/etc/nginx/conf.d/default.conf`

```text
(no output)
[exit 0]
```

## `docker start web`

```text
web
[exit 0]
```

## `docker logs web`

```text
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: Getting the checksum of /etc/nginx/conf.d/default.conf
10-listen-on-ipv6-by-default.sh: info: /etc/nginx/conf.d/default.conf differs from the packaged version
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2027/01/01 18:49:58 [emerg] 1#1: unknown directive "colour" in /etc/nginx/conf.d/default.conf:1
nginx: [emerg] unknown directive "colour" in /etc/nginx/conf.d/default.conf:1
[exit 0]
```

## `docker inspect web --format '{{.State.Status}} {{.State.ExitCode}} {{.State.OOMKilled}}'`

```text
exited 1 false
[exit 0]
```

## `docker exec web cat /etc/nginx/conf.d/default.conf`

```text
Error response from daemon: container 712f33d5e4e82cc443be0533f1106604b9954765a4f6477177a9197316aa8026 is not running
[exit 1]
```

## `docker create --name web nginx`

```text
e9f59b8edec3ba3f71e05b1c2dbd0a6eb6665b5d0bb96414fdf3b22380823709
[exit 0]
```

## `docker cp /tmp/nolisten.conf web:/etc/nginx/conf.d/default.conf`

```text
(no output)
[exit 0]
```

## `docker start web`

```text
web
[exit 0]
```

## `docker logs web`

```text
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: Getting the checksum of /etc/nginx/conf.d/default.conf
10-listen-on-ipv6-by-default.sh: info: /etc/nginx/conf.d/default.conf differs from the packaged version
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2027/01/01 18:50:08 [emerg] 1#1: invalid parameter "server_name" in /etc/nginx/conf.d/default.conf:3
nginx: [emerg] invalid parameter "server_name" in /etc/nginx/conf.d/default.conf:3
[exit 0]
```

## `docker inspect web --format '{{.State.Status}} {{.State.ExitCode}} {{.State.OOMKilled}}'`

```text
exited 1 false
[exit 0]
```

## `docker exec web cat /etc/nginx/conf.d/default.conf`

```text
Error response from daemon: container e9f59b8edec3ba3f71e05b1c2dbd0a6eb6665b5d0bb96414fdf3b22380823709 is not running
[exit 1]
```

## `docker create --name web nginx`

```text
f0c135f2bdafb1f94f8874615896f96be1c08a10a82a13b199aabadfa8599be4
[exit 0]
```

## `docker cp /tmp/other.conf web:/etc/nginx/conf.d/default.conf`

```text
(no output)
[exit 0]
```

## `docker start web`

```text
web
[exit 0]
```

## `docker logs web`

```text
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: Getting the checksum of /etc/nginx/conf.d/default.conf
10-listen-on-ipv6-by-default.sh: info: /etc/nginx/conf.d/default.conf differs from the packaged version
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2027/01/01 18:50:21 [notice] 1#1: using the "epoll" event method
2027/01/01 18:50:21 [notice] 1#1: nginx/1.31.11
2027/01/01 18:50:21 [notice] 1#1: built by gcc 14.2.0 (Debian 14.2.0-19)
2027/01/01 18:50:21 [notice] 1#1: OS: Linux 6.18.58.1-microsoft-standard-WSL2
2027/01/01 18:50:21 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1048576:1048576
2027/01/01 18:50:21 [notice] 1#1: start worker processes
2027/01/01 18:50:21 [notice] 1#1: start worker process 28
2027/01/01 18:50:21 [notice] 1#1: start worker process 29
[exit 0]
```

## `docker inspect web --format '{{.State.Status}} {{.State.ExitCode}} {{.State.OOMKilled}}'`

```text
running 0 false
[exit 0]
```

## `docker exec web cat /etc/nginx/conf.d/default.conf`

```text
server { listen 80; root /usr/share/nginx/html; }
[exit 0]
```

## `docker run --name web nginx sh -c 'rm /etc/nginx/conf.d/default.conf; /docker-entrypoint.sh nginx -t'`

```text
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: /etc/nginx/conf.d/default.conf is not a file or does not exist
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
nginx: the configuration file /etc/nginx/nginx.conf syntax is ok
nginx: configuration file /etc/nginx/nginx.conf test is successful
[exit 0]
```

## `docker run -d --name web nginx`

```text
225421b154625f7abb4bbc40fd2431a8ea38b4fe6332ff6a1d2132252415ef4d
[exit 0]
```

## `docker exec web rm /etc/nginx/conf.d/default.conf`

```text
(no output)
[exit 0]
```

## `docker restart web`

```text
web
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
2027/01/01 18:50:45 [notice] 1#1: using the "epoll" event method
2027/01/01 18:50:45 [notice] 1#1: nginx/1.31.11
2027/01/01 18:50:45 [notice] 1#1: built by gcc 14.2.0 (Debian 14.2.0-19)
2027/01/01 18:50:45 [notice] 1#1: OS: Linux 6.18.58.1-microsoft-standard-WSL2
2027/01/01 18:50:45 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1048576:1048576
2027/01/01 18:50:45 [notice] 1#1: start worker processes
2027/01/01 18:50:45 [notice] 1#1: start worker process 28
2027/01/01 18:50:45 [notice] 1#1: start worker process 29
2027/01/01 18:50:50 [notice] 1#1: signal 3 (SIGQUIT) received, shutting down
2027/01/01 18:50:50 [notice] 28#28: gracefully shutting down
2027/01/01 18:50:50 [notice] 28#28: exiting
2027/01/01 18:50:50 [notice] 28#28: exit
2027/01/01 18:50:50 [notice] 29#29: gracefully shutting down
2027/01/01 18:50:50 [notice] 29#29: exiting
2027/01/01 18:50:50 [notice] 29#29: exit
2027/01/01 18:50:50 [notice] 1#1: signal 17 (SIGCHLD) received from 28
2027/01/01 18:50:50 [notice] 1#1: worker process 28 exited with code 0
2027/01/01 18:50:50 [notice] 1#1: signal 29 (SIGIO) received
2027/01/01 18:50:50 [notice] 1#1: signal 17 (SIGCHLD) received from 29
2027/01/01 18:50:50 [notice] 1#1: worker process 29 exited with code 0
2027/01/01 18:50:50 [notice] 1#1: exit
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: /etc/nginx/conf.d/default.conf is not a file or does not exist
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2027/01/01 18:50:56 [notice] 1#1: using the "epoll" event method
2027/01/01 18:50:56 [notice] 1#1: nginx/1.31.11
2027/01/01 18:50:56 [notice] 1#1: built by gcc 14.2.0 (Debian 14.2.0-19)
2027/01/01 18:50:56 [notice] 1#1: OS: Linux 6.18.58.1-microsoft-standard-WSL2
2027/01/01 18:50:56 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1048576:1048576
2027/01/01 18:50:56 [notice] 1#1: start worker processes
2027/01/01 18:50:56 [notice] 1#1: start worker process 19
2027/01/01 18:50:56 [notice] 1#1: start worker process 20
[exit 0]
```

## `docker inspect web --format '{{.State.Status}} {{.State.ExitCode}} {{.State.OOMKilled}}'`

```text
running 0 false
[exit 0]
```

## `docker exec web curl -sS localhost`

```text
curl: (7) Failed to connect to localhost port 80 after 18 ms: Could not connect to server
[exit 7]
```

# A configuration that nginx:alpine cannot read

## `docker run -d --name web nginx:alpine`

```text
a3091160b2e01b50937ae0109b71ed9e3af38383137d72d08778f2cbfe4a8e2b
[exit 0]
```

## `docker exec web rm /etc/nginx/nginx.conf`

```text
(no output)
[exit 0]
```

## `docker restart web`

```text
web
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
2027/01/01 18:51:15 [notice] 1#1: using the "epoll" event method
2027/01/01 18:51:15 [notice] 1#1: nginx/1.31.11
2027/01/01 18:51:15 [notice] 1#1: built by gcc 15.2.0 (Alpine 15.2.0)
2027/01/01 18:51:15 [notice] 1#1: OS: Linux 6.18.58.1-microsoft-standard-WSL2
2027/01/01 18:51:15 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1048576:1048576
2027/01/01 18:51:15 [notice] 1#1: start worker processes
2027/01/01 18:51:15 [notice] 1#1: start worker process 30
2027/01/01 18:51:15 [notice] 1#1: start worker process 31
2027/01/01 18:51:18 [notice] 1#1: signal 3 (SIGQUIT) received, shutting down
2027/01/01 18:51:18 [notice] 30#30: gracefully shutting down
2027/01/01 18:51:18 [notice] 30#30: exiting
2027/01/01 18:51:18 [notice] 30#30: exit
2027/01/01 18:51:18 [notice] 31#31: gracefully shutting down
2027/01/01 18:51:18 [notice] 31#31: exiting
2027/01/01 18:51:18 [notice] 31#31: exit
2027/01/01 18:51:19 [notice] 1#1: signal 17 (SIGCHLD) received from 30
2027/01/01 18:51:19 [notice] 1#1: worker process 30 exited with code 0
2027/01/01 18:51:19 [notice] 1#1: signal 29 (SIGIO) received
2027/01/01 18:51:19 [notice] 1#1: signal 17 (SIGCHLD) received from 31
2027/01/01 18:51:19 [notice] 1#1: worker process 31 exited with code 0
2027/01/01 18:51:19 [notice] 1#1: exit
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: IPv6 listen already enabled
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2027/01/01 18:51:24 [emerg] 1#1: open() "/etc/nginx/nginx.conf" failed (2: No such file or directory)
nginx: [emerg] open() "/etc/nginx/nginx.conf" failed (2: No such file or directory)
[exit 0]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED          STATUS                     PORTS     NAMES
a3091160b2e0   nginx:alpine   "/docker-entrypoint.…"   17 seconds ago   Exited (1) 2 seconds ago             web
[exit 0]
```

## `docker inspect web --format '{{.State.Status}} {{.State.ExitCode}} {{.State.OOMKilled}}'`

```text
exited 1 false
[exit 0]
```

## `docker start -a web`

```text
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: IPv6 listen already enabled
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2027/01/01 18:51:30 [emerg] 1#1: open() "/etc/nginx/nginx.conf" failed (2: No such file or directory)
nginx: [emerg] open() "/etc/nginx/nginx.conf" failed (2: No such file or directory)
[exit 1]
```

## `docker create --name web nginx:alpine`

```text
aff561f748805201c2372f60690158930886c0ad4ff77e7b5ced736c3c3050c8
[exit 0]
```

## `docker cp /tmp/unknown.conf web:/etc/nginx/nginx.conf`

```text
(no output)
[exit 0]
```

## `docker start web`

```text
web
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
2027/01/01 18:51:53 [emerg] 1#1: unknown directive "colour" in /etc/nginx/nginx.conf:1
nginx: [emerg] unknown directive "colour" in /etc/nginx/nginx.conf:1
[exit 0]
```

## `docker inspect web --format '{{.State.Status}} {{.State.ExitCode}} {{.State.OOMKilled}}'`

```text
exited 1 false
[exit 0]
```

## `docker exec web cat /etc/nginx/conf.d/default.conf`

```text
Error response from daemon: container aff561f748805201c2372f60690158930886c0ad4ff77e7b5ced736c3c3050c8 is not running
[exit 1]
```

## `docker create --name web nginx:alpine`

```text
52187fa6387d5a2dd6609d53f2d477228e209cbaf7333f9f6f3b05884e563b61
[exit 0]
```

## `docker cp /tmp/nosemi.conf web:/etc/nginx/nginx.conf`

```text
(no output)
[exit 0]
```

## `docker start web`

```text
web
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
2027/01/01 18:52:01 [emerg] 1#1: invalid number of arguments in "worker_processes" directive in /etc/nginx/nginx.conf:5
nginx: [emerg] invalid number of arguments in "worker_processes" directive in /etc/nginx/nginx.conf:5
[exit 0]
```

## `docker inspect web --format '{{.State.Status}} {{.State.ExitCode}} {{.State.OOMKilled}}'`

```text
exited 1 false
[exit 0]
```

## `docker exec web cat /etc/nginx/conf.d/default.conf`

```text
Error response from daemon: container 52187fa6387d5a2dd6609d53f2d477228e209cbaf7333f9f6f3b05884e563b61 is not running
[exit 1]
```

## `docker create --name web nginx:alpine`

```text
3f4615ca77b529e264117d9df8dd598a2e25cd6b16a3bdf5cfd9828fdf3fc8e3
[exit 0]
```

## `docker cp /tmp/unknown.conf web:/etc/nginx/conf.d/default.conf`

```text
(no output)
[exit 0]
```

## `docker start web`

```text
web
[exit 0]
```

## `docker logs web`

```text
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: Getting the checksum of /etc/nginx/conf.d/default.conf
10-listen-on-ipv6-by-default.sh: info: /etc/nginx/conf.d/default.conf differs from the packaged version
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2027/01/01 18:52:12 [emerg] 1#1: unknown directive "colour" in /etc/nginx/conf.d/default.conf:1
nginx: [emerg] unknown directive "colour" in /etc/nginx/conf.d/default.conf:1
[exit 0]
```

## `docker inspect web --format '{{.State.Status}} {{.State.ExitCode}} {{.State.OOMKilled}}'`

```text
exited 1 false
[exit 0]
```

## `docker exec web cat /etc/nginx/conf.d/default.conf`

```text
Error response from daemon: container 3f4615ca77b529e264117d9df8dd598a2e25cd6b16a3bdf5cfd9828fdf3fc8e3 is not running
[exit 1]
```

## `docker create --name web nginx:alpine`

```text
c6bd39f5fcaab3b855860a4cdb517941d7650343af8f865a1357a12a3491e668
[exit 0]
```

## `docker cp /tmp/nolisten.conf web:/etc/nginx/conf.d/default.conf`

```text
(no output)
[exit 0]
```

## `docker start web`

```text
web
[exit 0]
```

## `docker logs web`

```text
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: Getting the checksum of /etc/nginx/conf.d/default.conf
10-listen-on-ipv6-by-default.sh: info: /etc/nginx/conf.d/default.conf differs from the packaged version
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2027/01/01 18:52:22 [emerg] 1#1: invalid parameter "server_name" in /etc/nginx/conf.d/default.conf:3
nginx: [emerg] invalid parameter "server_name" in /etc/nginx/conf.d/default.conf:3
[exit 0]
```

## `docker inspect web --format '{{.State.Status}} {{.State.ExitCode}} {{.State.OOMKilled}}'`

```text
exited 1 false
[exit 0]
```

## `docker exec web cat /etc/nginx/conf.d/default.conf`

```text
Error response from daemon: container c6bd39f5fcaab3b855860a4cdb517941d7650343af8f865a1357a12a3491e668 is not running
[exit 1]
```

## `docker create --name web nginx:alpine`

```text
97fb2c8cbbbe7a667a56be424f0187aeb97532c619af97782eb83e3ea30bcd05
[exit 0]
```

## `docker cp /tmp/other.conf web:/etc/nginx/conf.d/default.conf`

```text
(no output)
[exit 0]
```

## `docker start web`

```text
web
[exit 0]
```

## `docker logs web`

```text
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: Getting the checksum of /etc/nginx/conf.d/default.conf
10-listen-on-ipv6-by-default.sh: info: /etc/nginx/conf.d/default.conf differs from the packaged version
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2027/01/01 18:52:36 [notice] 1#1: using the "epoll" event method
2027/01/01 18:52:36 [notice] 1#1: nginx/1.31.11
2027/01/01 18:52:36 [notice] 1#1: built by gcc 15.2.0 (Alpine 15.2.0)
2027/01/01 18:52:36 [notice] 1#1: OS: Linux 6.18.58.1-microsoft-standard-WSL2
2027/01/01 18:52:36 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1048576:1048576
2027/01/01 18:52:36 [notice] 1#1: start worker processes
2027/01/01 18:52:36 [notice] 1#1: start worker process 30
2027/01/01 18:52:36 [notice] 1#1: start worker process 31
[exit 0]
```

## `docker inspect web --format '{{.State.Status}} {{.State.ExitCode}} {{.State.OOMKilled}}'`

```text
running 0 false
[exit 0]
```

## `docker exec web cat /etc/nginx/conf.d/default.conf`

```text
server { listen 80; root /usr/share/nginx/html; }
[exit 0]
```

## `docker run --name web nginx:alpine sh -c 'rm /etc/nginx/conf.d/default.conf; /docker-entrypoint.sh nginx -t'`

```text
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: /etc/nginx/conf.d/default.conf is not a file or does not exist
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
nginx: the configuration file /etc/nginx/nginx.conf syntax is ok
nginx: configuration file /etc/nginx/nginx.conf test is successful
[exit 0]
```

## `docker run -d --name web nginx:alpine`

```text
f3f5417e92865390942f461411f603cf3d55624de7a6d759d2a61a95395cfae9
[exit 0]
```

## `docker exec web rm /etc/nginx/conf.d/default.conf`

```text
(no output)
[exit 0]
```

## `docker restart web`

```text
web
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
2027/01/01 18:52:58 [notice] 1#1: using the "epoll" event method
2027/01/01 18:52:58 [notice] 1#1: nginx/1.31.11
2027/01/01 18:52:58 [notice] 1#1: built by gcc 15.2.0 (Alpine 15.2.0)
2027/01/01 18:52:58 [notice] 1#1: OS: Linux 6.18.58.1-microsoft-standard-WSL2
2027/01/01 18:52:58 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1048576:1048576
2027/01/01 18:52:58 [notice] 1#1: start worker processes
2027/01/01 18:52:58 [notice] 1#1: start worker process 30
2027/01/01 18:52:58 [notice] 1#1: start worker process 31
2027/01/01 18:53:01 [notice] 1#1: signal 3 (SIGQUIT) received, shutting down
2027/01/01 18:53:01 [notice] 31#31: gracefully shutting down
2027/01/01 18:53:01 [notice] 31#31: exiting
2027/01/01 18:53:01 [notice] 31#31: exit
2027/01/01 18:53:01 [notice] 30#30: gracefully shutting down
2027/01/01 18:53:01 [notice] 30#30: exiting
2027/01/01 18:53:01 [notice] 30#30: exit
2027/01/01 18:53:01 [notice] 1#1: signal 17 (SIGCHLD) received from 30
2027/01/01 18:53:01 [notice] 1#1: worker process 30 exited with code 0
2027/01/01 18:53:01 [notice] 1#1: signal 29 (SIGIO) received
2027/01/01 18:53:01 [notice] 1#1: signal 17 (SIGCHLD) received from 31
2027/01/01 18:53:01 [notice] 1#1: worker process 31 exited with code 0
2027/01/01 18:53:01 [notice] 1#1: exit
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: /etc/nginx/conf.d/default.conf is not a file or does not exist
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2027/01/01 18:53:06 [notice] 1#1: using the "epoll" event method
2027/01/01 18:53:06 [notice] 1#1: nginx/1.31.11
2027/01/01 18:53:06 [notice] 1#1: built by gcc 15.2.0 (Alpine 15.2.0)
2027/01/01 18:53:06 [notice] 1#1: OS: Linux 6.18.58.1-microsoft-standard-WSL2
2027/01/01 18:53:06 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1048576:1048576
2027/01/01 18:53:06 [notice] 1#1: start worker processes
2027/01/01 18:53:06 [notice] 1#1: start worker process 20
2027/01/01 18:53:06 [notice] 1#1: start worker process 21
[exit 0]
```

## `docker inspect web --format '{{.State.Status}} {{.State.ExitCode}} {{.State.OOMKilled}}'`

```text
running 0 false
[exit 0]
```

## `docker exec web curl -sS localhost`

```text
curl: (7) Failed to connect to localhost:80 after 1 ms: Could not connect to server
[exit 7]
```

# nginx -t with one mistake at a time

One container of the nginx image. Each part below starts with `@@` and the change that was made to the stock files, then shows what `nginx -t` printed. The files were put back after each part.

```text
@@ nginx.conf line 2 without ;
2027/01/01 18:59:31 [emerg] 20#20: invalid number of arguments in "user" directive in /etc/nginx/nginx.conf:3
nginx: [emerg] invalid number of arguments in "user" directive in /etc/nginx/nginx.conf:3
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ nginx.conf line 3 without ;
2027/01/01 18:59:31 [emerg] 25#25: invalid number of arguments in "worker_processes" directive in /etc/nginx/nginx.conf:5
nginx: [emerg] invalid number of arguments in "worker_processes" directive in /etc/nginx/nginx.conf:5
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ nginx.conf line 5 without ;
2027/01/01 18:59:31 [emerg] 31#31: invalid log level "pid" in /etc/nginx/nginx.conf:6
nginx: [emerg] invalid log level "pid" in /etc/nginx/nginx.conf:6
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ nginx.conf line 6 without ;
2027/01/01 18:59:31 [emerg] 36#36: directive "pid" is not terminated by ";" in /etc/nginx/nginx.conf:9
nginx: [emerg] directive "pid" is not terminated by ";" in /etc/nginx/nginx.conf:9
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ nginx.conf line 10 without ;
2027/01/01 18:59:31 [emerg] 44#44: unexpected "}" in /etc/nginx/nginx.conf:11
nginx: [emerg] unexpected "}" in /etc/nginx/nginx.conf:11
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ nginx.conf line 15 without ;
2027/01/01 18:59:32 [emerg] 53#53: invalid number of arguments in "include" directive in /etc/nginx/nginx.conf:16
nginx: [emerg] invalid number of arguments in "include" directive in /etc/nginx/nginx.conf:16
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ nginx.conf line 16 without ;
2027/01/01 18:59:32 [emerg] 58#58: invalid number of arguments in "default_type" directive in /etc/nginx/nginx.conf:20
nginx: [emerg] invalid number of arguments in "default_type" directive in /etc/nginx/nginx.conf:20
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ nginx.conf line 20 without ;
nginx: the configuration file /etc/nginx/nginx.conf syntax is ok
nginx: configuration file /etc/nginx/nginx.conf test is successful
exit 0
@@ nginx.conf line 22 without ;
2027/01/01 18:59:32 [emerg] 72#72: invalid parameter "sendfile" in /etc/nginx/nginx.conf:24
nginx: [emerg] invalid parameter "sendfile" in /etc/nginx/nginx.conf:24
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ nginx.conf line 24 without ;
2027/01/01 18:59:32 [emerg] 78#78: invalid number of arguments in "sendfile" directive in /etc/nginx/nginx.conf:27
nginx: [emerg] invalid number of arguments in "sendfile" directive in /etc/nginx/nginx.conf:27
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ nginx.conf line 27 without ;
2027/01/01 18:59:33 [emerg] 85#85: invalid number of arguments in "keepalive_timeout" directive in /etc/nginx/nginx.conf:31
nginx: [emerg] invalid number of arguments in "keepalive_timeout" directive in /etc/nginx/nginx.conf:31
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ nginx.conf line 31 without ;
2027/01/01 18:59:33 [emerg] 93#93: unexpected "}" in /etc/nginx/nginx.conf:32
nginx: [emerg] unexpected "}" in /etc/nginx/nginx.conf:32
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ nginx.conf line 9 without {
2027/01/01 18:59:33 [emerg] 108#108: directive "events" has no opening "{" in /etc/nginx/nginx.conf:10
nginx: [emerg] directive "events" has no opening "{" in /etc/nginx/nginx.conf:10
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ nginx.conf line 11 without }
2027/01/01 18:59:33 [emerg] 114#114: "http" directive is not allowed here in /etc/nginx/nginx.conf:14
nginx: [emerg] "http" directive is not allowed here in /etc/nginx/nginx.conf:14
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ nginx.conf line 14 without {
2027/01/01 18:59:33 [emerg] 121#121: directive "http" has no opening "{" in /etc/nginx/nginx.conf:15
nginx: [emerg] directive "http" has no opening "{" in /etc/nginx/nginx.conf:15
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ nginx.conf line 32 without }
2027/01/01 18:59:34 [emerg] 143#143: unexpected end of file, expecting "}" in /etc/nginx/nginx.conf:33
nginx: [emerg] unexpected end of file, expecting "}" in /etc/nginx/nginx.conf:33
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ nginx.conf empty
nginx: the configuration file /etc/nginx/nginx.conf syntax is ok
2027/01/01 18:59:34 [emerg] 146#146: no "events" section in configuration
nginx: [emerg] no "events" section in configuration
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ nginx.conf is: colour
2027/01/01 18:59:34 [emerg] 149#149: unexpected end of file, expecting ";" or "}" in /etc/nginx/nginx.conf:2
nginx: [emerg] unexpected end of file, expecting ";" or "}" in /etc/nginx/nginx.conf:2
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ nginx.conf is: colour blue
2027/01/01 18:59:34 [emerg] 152#152: unexpected end of file, expecting ";" or "}" in /etc/nginx/nginx.conf:2
nginx: [emerg] unexpected end of file, expecting ";" or "}" in /etc/nginx/nginx.conf:2
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ nginx.conf is: colour { }
2027/01/01 18:59:34 [emerg] 155#155: unknown directive "colour" in /etc/nginx/nginx.conf:1
nginx: [emerg] unknown directive "colour" in /etc/nginx/nginx.conf:1
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ nginx.conf is: }
2027/01/01 18:59:35 [emerg] 158#158: unexpected "}" in /etc/nginx/nginx.conf:1
nginx: [emerg] unexpected "}" in /etc/nginx/nginx.conf:1
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ nginx.conf is: ;
2027/01/01 18:59:35 [emerg] 161#161: unexpected ";" in /etc/nginx/nginx.conf:1
nginx: [emerg] unexpected ";" in /etc/nginx/nginx.conf:1
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
x
@@ nginx.conf ends with: hello;
2027/01/01 18:59:35 [emerg] 166#166: unknown directive "hello" in /etc/nginx/nginx.conf:33
nginx: [emerg] unknown directive "hello" in /etc/nginx/nginx.conf:33
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ nginx.conf ends with: listen 80;
2027/01/01 18:59:35 [emerg] 169#169: "listen" directive is not allowed here in /etc/nginx/nginx.conf:33
nginx: [emerg] "listen" directive is not allowed here in /etc/nginx/nginx.conf:33
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ nginx.conf ends with: worker_processes 2;
2027/01/01 18:59:35 [emerg] 172#172: "worker_processes" directive is duplicate in /etc/nginx/nginx.conf:33
nginx: [emerg] "worker_processes" directive is duplicate in /etc/nginx/nginx.conf:33
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ conf.d/default.conf line 2 without ;
2027/01/01 18:59:35 [emerg] 181#181: invalid parameter "server_name" in /etc/nginx/conf.d/default.conf:3
nginx: [emerg] invalid parameter "server_name" in /etc/nginx/conf.d/default.conf:3
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ conf.d/default.conf line 3 without ;
2027/01/01 18:59:36 [emerg] 186#186: directive "server_name" is not terminated by ";" in /etc/nginx/conf.d/default.conf:7
nginx: [emerg] directive "server_name" is not terminated by ";" in /etc/nginx/conf.d/default.conf:7
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ conf.d/default.conf line 8 without ;
2027/01/01 18:59:36 [emerg] 195#195: invalid number of arguments in "root" directive in /etc/nginx/conf.d/default.conf:9
nginx: [emerg] invalid number of arguments in "root" directive in /etc/nginx/conf.d/default.conf:9
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ conf.d/default.conf line 9 without ;
2027/01/01 18:59:36 [emerg] 200#200: unexpected "}" in /etc/nginx/conf.d/default.conf:10
nginx: [emerg] unexpected "}" in /etc/nginx/conf.d/default.conf:10
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ conf.d/default.conf line 16 without ;
2027/01/01 18:59:37 [emerg] 211#211: directive "error_page" is not terminated by ";" in /etc/nginx/conf.d/default.conf:17
nginx: [emerg] directive "error_page" is not terminated by ";" in /etc/nginx/conf.d/default.conf:17
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ conf.d/default.conf line 18 without ;
2027/01/01 18:59:37 [emerg] 217#217: unexpected "}" in /etc/nginx/conf.d/default.conf:19
nginx: [emerg] unexpected "}" in /etc/nginx/conf.d/default.conf:19
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ conf.d/default.conf line 1 without {
2027/01/01 18:59:38 [emerg] 249#249: directive "server" has no opening "{" in /etc/nginx/conf.d/default.conf:2
nginx: [emerg] directive "server" has no opening "{" in /etc/nginx/conf.d/default.conf:2
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ conf.d/default.conf line 7 without {
2027/01/01 18:59:38 [emerg] 259#259: directive "location" has no opening "{" in /etc/nginx/conf.d/default.conf:8
nginx: [emerg] directive "location" has no opening "{" in /etc/nginx/conf.d/default.conf:8
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ conf.d/default.conf line 10 without }
2027/01/01 18:59:38 [emerg] 266#266: unexpected end of file, expecting "}" in /etc/nginx/conf.d/default.conf:45
nginx: [emerg] unexpected end of file, expecting "}" in /etc/nginx/conf.d/default.conf:45
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ conf.d/default.conf line 17 without {
2027/01/01 18:59:39 [emerg] 277#277: directive "location" has no opening "{" in /etc/nginx/conf.d/default.conf:18
nginx: [emerg] directive "location" has no opening "{" in /etc/nginx/conf.d/default.conf:18
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ conf.d/default.conf line 19 without }
2027/01/01 18:59:39 [emerg] 283#283: unexpected end of file, expecting "}" in /etc/nginx/conf.d/default.conf:45
nginx: [emerg] unexpected end of file, expecting "}" in /etc/nginx/conf.d/default.conf:45
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ conf.d/default.conf line 43 without }
2027/01/01 18:59:40 [emerg] 311#311: unexpected end of file, expecting "}" in /etc/nginx/conf.d/default.conf:45
nginx: [emerg] unexpected end of file, expecting "}" in /etc/nginx/conf.d/default.conf:45
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ conf.d/default.conf empty
nginx: the configuration file /etc/nginx/nginx.conf syntax is ok
nginx: configuration file /etc/nginx/nginx.conf test is successful
exit 0
@@ conf.d/default.conf is: colour
2027/01/01 18:59:40 [emerg] 318#318: unexpected end of file, expecting ";" or "}" in /etc/nginx/conf.d/default.conf:2
nginx: [emerg] unexpected end of file, expecting ";" or "}" in /etc/nginx/conf.d/default.conf:2
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ conf.d/default.conf is: colour blue
2027/01/01 18:59:40 [emerg] 321#321: unexpected end of file, expecting ";" or "}" in /etc/nginx/conf.d/default.conf:2
nginx: [emerg] unexpected end of file, expecting ";" or "}" in /etc/nginx/conf.d/default.conf:2
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ conf.d/default.conf is: colour { }
2027/01/01 18:59:40 [emerg] 324#324: unknown directive "colour" in /etc/nginx/conf.d/default.conf:1
nginx: [emerg] unknown directive "colour" in /etc/nginx/conf.d/default.conf:1
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ conf.d/default.conf is: }
2027/01/01 18:59:40 [emerg] 327#327: unexpected "}" in /etc/nginx/conf.d/default.conf:1
nginx: [emerg] unexpected "}" in /etc/nginx/conf.d/default.conf:1
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ conf.d/default.conf is: ;
2027/01/01 18:59:41 [emerg] 330#330: unexpected ";" in /etc/nginx/conf.d/default.conf:1
nginx: [emerg] unexpected ";" in /etc/nginx/conf.d/default.conf:1
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
x
@@ conf.d/default.conf ends with: hello;
2027/01/01 18:59:41 [emerg] 335#335: unknown directive "hello" in /etc/nginx/conf.d/default.conf:45
nginx: [emerg] unknown directive "hello" in /etc/nginx/conf.d/default.conf:45
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ conf.d/default.conf ends with: listen 80;
2027/01/01 18:59:41 [emerg] 338#338: "listen" directive is not allowed here in /etc/nginx/conf.d/default.conf:45
nginx: [emerg] "listen" directive is not allowed here in /etc/nginx/conf.d/default.conf:45
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ conf.d/default.conf ends with: worker_processes 2;
2027/01/01 18:59:41 [emerg] 341#341: "worker_processes" directive is not allowed here in /etc/nginx/conf.d/default.conf:45
nginx: [emerg] "worker_processes" directive is not allowed here in /etc/nginx/conf.d/default.conf:45
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ mime.types missing
2027/01/01 18:59:41 [emerg] 345#345: open() "/etc/nginx/mime.types" failed (2: No such file or directory) in /etc/nginx/nginx.conf:15
nginx: [emerg] open() "/etc/nginx/mime.types" failed (2: No such file or directory) in /etc/nginx/nginx.conf:15
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ default.conf missing
nginx: the configuration file /etc/nginx/nginx.conf syntax is ok
nginx: configuration file /etc/nginx/nginx.conf test is successful
exit 0
@@ conf.d missing
nginx: the configuration file /etc/nginx/nginx.conf syntax is ok
nginx: configuration file /etc/nginx/nginx.conf test is successful
exit 0
@@ nginx.conf is a folder
2027/01/01 18:59:41 [crit] 358#358: pread() "/etc/nginx/nginx.conf" failed (21: Is a directory)
nginx: [crit] pread() "/etc/nginx/nginx.conf" failed (21: Is a directory)
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ nginx.conf is: events { }
nginx: the configuration file /etc/nginx/nginx.conf syntax is ok
nginx: configuration file /etc/nginx/nginx.conf test is successful
exit 0
@@ nginx.conf is: http { }
nginx: the configuration file /etc/nginx/nginx.conf syntax is ok
2027/01/01 18:59:42 [emerg] 364#364: no "events" section in configuration
nginx: [emerg] no "events" section in configuration
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ worker_processes many
2027/01/01 18:59:42 [emerg] 368#368: "worker_processes" directive invalid value in /etc/nginx/nginx.conf:3
nginx: [emerg] "worker_processes" directive invalid value in /etc/nginx/nginx.conf:3
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ listen eighty
2027/01/01 18:59:42 [emerg] 372#372: host not found in "eighty" of the "listen" directive in /etc/nginx/conf.d/default.conf:2
nginx: [emerg] host not found in "eighty" of the "listen" directive in /etc/nginx/conf.d/default.conf:2
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ listen 99999
2027/01/01 18:59:46 [emerg] 376#376: invalid port in "99999" of the "listen" directive in /etc/nginx/conf.d/default.conf:2
nginx: [emerg] invalid port in "99999" of the "listen" directive in /etc/nginx/conf.d/default.conf:2
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
@@ listne
2027/01/01 18:59:46 [emerg] 380#380: unknown directive "listne" in /etc/nginx/conf.d/default.conf:2
nginx: [emerg] unknown directive "listne" in /etc/nginx/conf.d/default.conf:2
nginx: configuration file /etc/nginx/nginx.conf test failed
exit 1
```

# The directives that nginx knows

Each of the 3731 words in `/usr/sbin/nginx` was put after `events{}` in a file of its own. For these, `nginx -t` did not say `unknown directive`.

```text
absolute_redirect accept_mutex accept_mutex_delay access_log add_after_body add_before_body add_header
add_header_inherit add_trailer add_trailer_inherit addition_types aio aio_write alias allow ancient_browser
ancient_browser_value auth_basic auth_basic_user_file auth_delay auth_http auth_http_header
auth_http_pass_client_cert auth_http_timeout auth_request auth_request_set autoindex autoindex_exact_size
autoindex_format autoindex_localtime break charset charset_map charset_types chunked_transfer_encoding
client_body_buffer_size client_body_early_read client_body_in_file_only client_body_in_single_buffer
client_body_temp_path client_body_timeout client_header_buffer_size client_header_timeout client_max_body_size
connection_pool_size create_full_put_path daemon dav_access dav_methods debug_connection debug_points
default_type deny directio directio_alignment disable_symlinks early_hints empty_gif env epoll_events
error_log error_page etag events expires fastcgi_bind fastcgi_buffer_size fastcgi_buffering fastcgi_buffers
fastcgi_busy_buffers_size fastcgi_cache fastcgi_cache_background_update fastcgi_cache_bypass fastcgi_cache_key
fastcgi_cache_lock fastcgi_cache_lock_age fastcgi_cache_lock_timeout fastcgi_cache_max_range_offset
fastcgi_cache_methods fastcgi_cache_min_uses fastcgi_cache_path fastcgi_cache_revalidate
fastcgi_cache_use_stale fastcgi_cache_valid fastcgi_catch_stderr fastcgi_connect_timeout fastcgi_force_ranges
fastcgi_hide_header fastcgi_ignore_client_abort fastcgi_ignore_headers fastcgi_index fastcgi_intercept_errors
fastcgi_keep_conn fastcgi_limit_rate fastcgi_max_temp_file_size fastcgi_next_upstream
fastcgi_next_upstream_timeout fastcgi_next_upstream_tries fastcgi_no_cache fastcgi_param fastcgi_pass
fastcgi_pass_header fastcgi_pass_request_body fastcgi_pass_request_headers fastcgi_read_timeout
fastcgi_request_buffering fastcgi_send_lowat fastcgi_send_timeout fastcgi_socket_keepalive
fastcgi_socket_rcvbuf fastcgi_socket_sndbuf fastcgi_split_path_info fastcgi_store fastcgi_store_access
fastcgi_temp_file_write_size fastcgi_temp_path flv geo grpc_bind grpc_buffer_size grpc_connect_timeout
grpc_hide_header grpc_ignore_headers grpc_intercept_errors grpc_next_upstream grpc_next_upstream_timeout
grpc_next_upstream_tries grpc_pass grpc_pass_header grpc_read_timeout grpc_send_timeout grpc_set_header
grpc_socket_keepalive grpc_socket_rcvbuf grpc_socket_sndbuf grpc_ssl_certificate grpc_ssl_certificate_cache
grpc_ssl_certificate_key grpc_ssl_ciphers grpc_ssl_conf_command grpc_ssl_crl grpc_ssl_name
grpc_ssl_password_file grpc_ssl_protocols grpc_ssl_server_name grpc_ssl_session_reuse
grpc_ssl_trusted_certificate grpc_ssl_verify grpc_ssl_verify_depth gunzip gunzip_buffers gzip gzip_buffers
gzip_comp_level gzip_disable gzip_hash gzip_http_version gzip_min_length gzip_no_buffer gzip_proxied
gzip_static gzip_types gzip_vary gzip_window hash http http2 http2_body_preread_size http2_chunk_size
http2_idle_timeout http2_max_concurrent_pushes http2_max_concurrent_streams http2_max_field_size
http2_max_header_size http2_max_requests http2_pool_size http2_push http2_push_preload http2_recv_buffer_size
http2_recv_timeout http2_streams_index_size http3 http3_hq http3_max_concurrent_streams
http3_stream_buffer_size if_modified_since ignore_invalid_headers imap_auth imap_capabilities
imap_client_buffer include index internal json_max_depth json_set keepalive keepalive_disable
keepalive_min_timeout keepalive_requests keepalive_time keepalive_timeout large_client_header_buffers
least_conn least_time limit_conn limit_conn_dry_run limit_conn_log_level limit_conn_status limit_conn_zone
limit_except limit_rate limit_rate_after limit_req limit_req_dry_run limit_req_log_level limit_req_status
limit_req_zone lingering_close lingering_time lingering_timeout listen load_module location lock_file
log_format log_not_found log_subrequest mail map map_hash_bucket_size map_hash_max_size master_process
max_errors max_headers max_ranges memcached_bind memcached_buffer_size memcached_connect_timeout
memcached_gzip_flag memcached_next_upstream memcached_next_upstream_timeout memcached_next_upstream_tries
memcached_pass memcached_read_timeout memcached_send_timeout memcached_socket_keepalive merge_slashes
min_delete_depth mirror mirror_request_body modern_browser modern_browser_value mp4 mp4_buffer_size
mp4_max_buffer_size mp4_start_key_frame msie_padding msie_refresh multi_accept open_file_cache
open_file_cache_errors open_file_cache_events open_file_cache_min_uses open_file_cache_valid
open_log_file_cache output_buffers override_charset pass pcre_jit pid pop3_auth pop3_capabilities
port_in_redirect post_action postpone_gzipping postpone_output preread_buffer_size preread_timeout protocol
proxy proxy_bind proxy_buffer proxy_buffer_size proxy_buffering proxy_buffers proxy_busy_buffers_size
proxy_cache proxy_cache_background_update proxy_cache_bypass proxy_cache_convert_head proxy_cache_key
proxy_cache_lock proxy_cache_lock_age proxy_cache_lock_timeout proxy_cache_max_range_offset
proxy_cache_methods proxy_cache_min_uses proxy_cache_path proxy_cache_revalidate proxy_cache_use_stale
proxy_cache_valid proxy_connect_timeout proxy_cookie_domain proxy_cookie_flags proxy_cookie_path
proxy_download_rate proxy_downstream_buffer proxy_force_ranges proxy_half_close proxy_headers_hash_bucket_size
proxy_headers_hash_max_size proxy_hide_header proxy_http_version proxy_ignore_client_abort
proxy_ignore_headers proxy_intercept_errors proxy_limit_rate proxy_max_temp_file_size proxy_method
proxy_next_upstream proxy_next_upstream_timeout proxy_next_upstream_tries proxy_no_cache proxy_pass
proxy_pass_error_message proxy_pass_header proxy_pass_request_body proxy_pass_request_headers
proxy_pass_trailers proxy_protocol proxy_protocol_timeout proxy_read_timeout proxy_redirect
proxy_request_buffering proxy_requests proxy_responses proxy_send_lowat proxy_send_timeout proxy_set_body
proxy_set_header proxy_smtp_auth proxy_socket_keepalive proxy_socket_rcvbuf proxy_socket_sndbuf proxy_ssl
proxy_ssl_alpn proxy_ssl_certificate proxy_ssl_certificate_cache proxy_ssl_certificate_key proxy_ssl_ciphers
proxy_ssl_conf_command proxy_ssl_crl proxy_ssl_name proxy_ssl_password_file proxy_ssl_protocols
proxy_ssl_server_name proxy_ssl_session_reuse proxy_ssl_trusted_certificate proxy_ssl_verify
proxy_ssl_verify_depth proxy_store proxy_store_access proxy_temp_file_write_size proxy_temp_path proxy_timeout
proxy_upload_rate proxy_upstream_buffer quic_active_connection_id_limit quic_bpf quic_gso quic_host_key
quic_retry random random_index read_ahead real_ip_header real_ip_recursive recursive_error_pages
referer_hash_bucket_size referer_hash_max_size request_pool_size reset_timedout_connection resolver
resolver_timeout return rewrite rewrite_log satisfy scgi_bind scgi_buffer_size scgi_buffering scgi_buffers
scgi_busy_buffers_size scgi_cache scgi_cache_background_update scgi_cache_bypass scgi_cache_key
scgi_cache_lock scgi_cache_lock_age scgi_cache_lock_timeout scgi_cache_max_range_offset scgi_cache_methods
scgi_cache_min_uses scgi_cache_path scgi_cache_revalidate scgi_cache_use_stale scgi_cache_valid
scgi_connect_timeout scgi_force_ranges scgi_hide_header scgi_ignore_client_abort scgi_ignore_headers
scgi_intercept_errors scgi_limit_rate scgi_max_temp_file_size scgi_next_upstream scgi_next_upstream_timeout
scgi_next_upstream_tries scgi_no_cache scgi_param scgi_pass scgi_pass_header scgi_pass_request_body
scgi_pass_request_headers scgi_read_timeout scgi_request_buffering scgi_send_timeout scgi_socket_keepalive
scgi_socket_rcvbuf scgi_socket_sndbuf scgi_store scgi_store_access scgi_temp_file_write_size scgi_temp_path
secure_link secure_link_md5 secure_link_secret send_lowat sendfile sendfile_max_chunk server
server_name_in_redirect server_names_hash_bucket_size server_names_hash_max_size server_tokens set
set_real_ip_from slice smtp_capabilities smtp_client_buffer smtp_greeting_delay source_charset split_clients
ssi ssi_ignore_recycled_buffers ssi_last_modified ssi_min_file_chunk ssi_silent_errors ssi_types
ssi_value_length ssl_buffer_size ssl_certificate ssl_certificate_cache ssl_certificate_compression
ssl_certificate_key ssl_client_certificate ssl_dhparam ssl_early_data ssl_ecdh_curve ssl_ech_file ssl_engine
ssl_handshake_timeout ssl_object_cache_inheritable ssl_ocsp ssl_ocsp_cache ssl_ocsp_responder
ssl_prefer_server_ciphers ssl_preread ssl_protocols ssl_reject_handshake ssl_session_cache
ssl_session_ticket_key ssl_session_tickets ssl_session_timeout ssl_stapling ssl_stapling_file
ssl_stapling_responder ssl_stapling_verify ssl_trusted_certificate ssl_verify_client starttls sticky stream
stub_status sub_filter sub_filter_last_modified sub_filter_once sub_filter_types subrequest_output_buffer_size
tcp_nodelay tcp_nopush thread_pool timeout timer_resolution try_files tunnel_bind tunnel_buffer_size
tunnel_connect_timeout tunnel_next_upstream tunnel_next_upstream_timeout tunnel_next_upstream_tries
tunnel_pass tunnel_read_timeout tunnel_send_lowat tunnel_send_timeout tunnel_socket_keepalive
tunnel_socket_rcvbuf tunnel_socket_sndbuf types types_hash_bucket_size types_hash_max_size
underscores_in_headers uninitialized_variable_warn upstream use user userid userid_domain userid_expires
userid_flags userid_mark userid_name userid_p3p userid_path userid_service uwsgi_bind uwsgi_buffer_size
uwsgi_buffering uwsgi_buffers uwsgi_busy_buffers_size uwsgi_cache uwsgi_cache_background_update
uwsgi_cache_bypass uwsgi_cache_key uwsgi_cache_lock uwsgi_cache_lock_age uwsgi_cache_lock_timeout
uwsgi_cache_max_range_offset uwsgi_cache_methods uwsgi_cache_min_uses uwsgi_cache_path uwsgi_cache_revalidate
uwsgi_cache_use_stale uwsgi_cache_valid uwsgi_connect_timeout uwsgi_force_ranges uwsgi_hide_header
uwsgi_ignore_client_abort uwsgi_ignore_headers uwsgi_intercept_errors uwsgi_limit_rate
uwsgi_max_temp_file_size uwsgi_modifier1 uwsgi_modifier2 uwsgi_next_upstream uwsgi_next_upstream_timeout
uwsgi_next_upstream_tries uwsgi_no_cache uwsgi_param uwsgi_pass uwsgi_pass_header uwsgi_pass_request_body
uwsgi_pass_request_headers uwsgi_read_timeout uwsgi_request_buffering uwsgi_send_timeout
uwsgi_socket_keepalive uwsgi_socket_rcvbuf uwsgi_socket_sndbuf uwsgi_ssl_certificate
uwsgi_ssl_certificate_cache uwsgi_ssl_certificate_key uwsgi_ssl_ciphers uwsgi_ssl_conf_command uwsgi_ssl_crl
uwsgi_ssl_name uwsgi_ssl_password_file uwsgi_ssl_protocols uwsgi_ssl_server_name uwsgi_ssl_session_reuse
uwsgi_ssl_trusted_certificate uwsgi_ssl_verify uwsgi_ssl_verify_depth uwsgi_store uwsgi_store_access
uwsgi_string uwsgi_temp_file_write_size uwsgi_temp_path valid_referers variables_hash_bucket_size
variables_hash_max_size worker_aio_requests worker_connections worker_cpu_affinity worker_priority
worker_processes worker_rlimit_core worker_rlimit_nofile worker_shutdown_timeout working_directory xclient
zone
```

# Images with a start script: more cases

## `docker run --rm nginx:alpine env`

```text
HOSTNAME=78b11bb3d087
SHLVL=1
HOME=/root
PKG_RELEASE=1
DYNPKG_RELEASE=1
ACME_VERSION=0.4.2
NGINX_VERSION=1.31.11
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
NJS_VERSION=1.0.2
NJS_RELEASE=1
PWD=/
[exit 0]
```

## `docker run --rm redis env`

```text
HOSTNAME=49c25a9a010d
PWD=/data
HOME=/root
REDIS_VERSION=8.12.2
SHLVL=0
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
[exit 0]
```

## `docker run --rm redis:alpine env`

```text
HOSTNAME=b04a92d623e9
SHLVL=1
HOME=/root
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
REDIS_VERSION=8.12.2
PWD=/data
[exit 0]
```

## `docker run --rm postgres:17-alpine env`

```text
HOSTNAME=7e84393a08c8
PWD=/
PG_SHA256=9cf136a703d8ee2f83465c43be4e9e8e7930c82b0bfba13be7e2537be769ac55
HOME=/root
LANG=en_US.utf8
GOSU_VERSION=1.20
PG_MAJOR=17
PG_VERSION=17.12
SHLVL=0
DOCKER_PG_LLVM_DEPS=llvm22-dev 		clang22
PGDATA=/var/lib/postgresql/data
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
[exit 0]
```

## `docker run --rm nginx env`

```text
HOSTNAME=2c0e481f7724
HOME=/root
PKG_RELEASE=1~trixie
DYNPKG_RELEASE=1~trixie
ACME_VERSION=0.4.2
NGINX_VERSION=1.31.11
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
NJS_VERSION=1.0.2
NJS_RELEASE=1~trixie
PWD=/
[exit 0]
```

## `docker run --rm redis nosuch`

```text
/usr/local/bin/docker-entrypoint.sh: line 188: exec: nosuch: not found
[exit 127]
```

## `docker run --rm redis /nosuch`

```text
/usr/local/bin/docker-entrypoint.sh: line 188: /nosuch: No such file or directory
[exit 127]
```

## `docker run --rm redis /etc`

```text
/usr/local/bin/docker-entrypoint.sh: line 188: /etc: Is a directory
/usr/local/bin/docker-entrypoint.sh: line 188: exec: /etc: cannot execute: Is a directory
[exit 126]
```

## `docker run --rm redis /etc/passwd`

```text
/usr/local/bin/docker-entrypoint.sh: line 188: /etc/passwd: Permission denied
[exit 126]
```

## `docker run --rm redis:alpine nosuch`

```text
/usr/local/bin/docker-entrypoint.sh: exec: line 188: nosuch: not found
[exit 127]
```

## `docker run --rm redis:alpine /nosuch`

```text
/usr/local/bin/docker-entrypoint.sh: exec: line 188: /nosuch: not found
[exit 127]
```

## `docker run --rm redis:alpine /etc`

```text
/usr/local/bin/docker-entrypoint.sh: exec: line 188: /etc: Permission denied
[exit 126]
```

## `docker run --rm redis:alpine /etc/passwd`

```text
/usr/local/bin/docker-entrypoint.sh: exec: line 188: /etc/passwd: Permission denied
[exit 126]
```

## `docker run --rm postgres:17-alpine nosuch`

```text
/usr/local/bin/docker-entrypoint.sh: line 389: exec: nosuch: not found
[exit 127]
```

## `docker run --rm postgres:17-alpine /nosuch`

```text
/usr/local/bin/docker-entrypoint.sh: line 389: /nosuch: No such file or directory
[exit 127]
```

## `docker run --rm postgres:17-alpine /etc`

```text
/usr/local/bin/docker-entrypoint.sh: line 389: /etc: Is a directory
[exit 126]
```

## `docker run --rm postgres:17-alpine /etc/passwd`

```text
/usr/local/bin/docker-entrypoint.sh: line 389: /etc/passwd: Permission denied
[exit 126]
```

## `docker run --rm --name opt nginx -e COLOR=blue`

```text
/docker-entrypoint.sh: 47: exec: -e: not found
[exit 127]
```

## `docker run --rm --name opt nginx:alpine -e COLOR=blue`

```text
/docker-entrypoint.sh: exec: line 47: illegal option -e
[exit 2]
```

## `docker run --rm --name opt redis -e COLOR=blue`

```text
Starting Redis Server
1:C 01 Jan 2027 19:09:17.683 * oO0OoO0OoO0Oo Redis is starting oO0OoO0OoO0Oo
1:C 01 Jan 2027 19:09:17.683 * Redis version=8.12.2, bits=64, commit=00000000, modified=1, pid=1, just started
1:C 01 Jan 2027 19:09:17.683 * Configuration loaded
1:M 01 Jan 2027 19:09:17.688 * monotonic clock: x86 linux, kernel clocksource is not 'tsc'
1:M 01 Jan 2027 19:09:17.688 * monotonic clock: POSIX clock_gettime
1:M 01 Jan 2027 19:09:17.699 * Running mode=standalone, port=6379.
1:M 01 Jan 2027 19:09:17.702 * <bf> RedisBloom version 8.12.0 (Git=unknown)
1:M 01 Jan 2027 19:09:17.702 * <bf> Registering configuration options: [
1:M 01 Jan 2027 19:09:17.702 * <bf> 	{ bf-error-rate       :      0.01 }
1:M 01 Jan 2027 19:09:17.702 * <bf> 	{ bf-initial-size     :       100 }
1:M 01 Jan 2027 19:09:17.702 * <bf> 	{ bf-expansion-factor :         2 }
1:M 01 Jan 2027 19:09:17.702 * <bf> 	{ cf-bucket-size      :         2 }
1:M 01 Jan 2027 19:09:17.702 * <bf> 	{ cf-initial-size     :      1024 }
1:M 01 Jan 2027 19:09:17.702 * <bf> 	{ cf-max-iterations   :        20 }
1:M 01 Jan 2027 19:09:17.702 * <bf> 	{ cf-expansion-factor :         1 }
1:M 01 Jan 2027 19:09:17.702 * <bf> 	{ cf-max-expansions   :        32 }
1:M 01 Jan 2027 19:09:17.702 * <bf> ]
1:M 01 Jan 2027 19:09:17.702 * Module 'bf' loaded from /usr/local/lib/redis/modules//redisbloom.so
1:M 01 Jan 2027 19:09:17.725 * <search> search-workers default: 2 (min of MAX_WORKER_THREADS=16 and CPU cores)
1:M 01 Jan 2027 19:09:17.725 * <search> Redis version found by RedisSearch : 8.12.2 - oss
1:M 01 Jan 2027 19:09:17.725 * <search> RediSearch version 8.12.1 (Git=)
1:M 01 Jan 2027 19:09:17.729 * <search> gc: ON, prefix min length: 2, min word length to stem: 4, prefix max expansions: 200, query timeout (ms): 500, timeout policy: return, oom policy: return, cursor read size: 1000, cursor max idle (ms): 300000, max doctable size: 1000000, max number of search results:  1000000, default scorer: BM25STD,
1:M 01 Jan 2027 19:09:17.729 * <search> Initialized thread pools!
1:M 01 Jan 2027 19:09:17.729 * <search> Enabled workers threadpool of size 2
1:M 01 Jan 2027 19:09:17.729 * <search> Subscribe to config changes
1:M 01 Jan 2027 19:09:17.729 * <search> Subscribe to cluster slot migration events
1:M 01 Jan 2027 19:09:17.729 * <search> Subscribe to cluster topology change events
1:M 01 Jan 2027 19:09:17.729 * <search> Enabled role change notification
1:M 01 Jan 2027 19:09:17.735 * <search> Cluster configuration: AUTO partitions, type: 0, coordinator timeout: 0ms
1:M 01 Jan 2027 19:09:17.738 * Module 'search' loaded from /usr/local/lib/redis/modules//redisearch.so
1:M 01 Jan 2027 19:09:17.740 * <timeseries> RedisTimeSeries version 81200, git_sha=
1:M 01 Jan 2027 19:09:17.740 * <timeseries> Redis version found by RedisTimeSeries : 8.12.2 - oss
1:M 01 Jan 2027 19:09:17.740 * <timeseries> Registering configuration options: [
1:M 01 Jan 2027 19:09:17.740 * <timeseries> 	{ ts-compaction-policy   :              }
1:M 01 Jan 2027 19:09:17.740 * <timeseries> 	{ ts-num-threads         :            3 }
1:M 01 Jan 2027 19:09:17.740 * <timeseries> 	{ ts-libmr-protocol      :     INTERNAL }
1:M 01 Jan 2027 19:09:17.740 * <timeseries> 	{ ts-retention-policy    :            0 }
1:M 01 Jan 2027 19:09:17.740 * <timeseries> 	{ ts-duplicate-policy    :        block }
1:M 01 Jan 2027 19:09:17.740 * <timeseries> 	{ ts-chunk-size-bytes    :         4096 }
1:M 01 Jan 2027 19:09:17.740 * <timeseries> 	{ ts-encoding            :   compressed }
1:M 01 Jan 2027 19:09:17.740 * <timeseries> 	{ ts-ignore-max-time-diff:            0 }
1:M 01 Jan 2027 19:09:17.740 * <timeseries> 	{ ts-ignore-max-val-diff :     0.000000 }
1:M 01 Jan 2027 19:09:17.740 * <timeseries> 	{ ts-topology-events     :         true }
1:M 01 Jan 2027 19:09:17.740 * <timeseries> ]
1:M 01 Jan 2027 19:09:17.741 * <timeseries> Detected redis oss (cluster-enabled=no)
1:M 01 Jan 2027 19:09:17.741 * <timeseries> Subscribe to ASM events
1:M 01 Jan 2027 19:09:17.741 * <timeseries> Subscribe to topology changes events
1:M 01 Jan 2027 19:09:17.741 * <timeseries> Enabled diskless replication
1:M 01 Jan 2027 19:09:17.741 * Module 'timeseries' loaded from /usr/local/lib/redis/modules//redistimeseries.so
1:M 01 Jan 2027 19:09:17.743 * <ReJSON> Created new data type 'ReJSON-RL'
1:M 01 Jan 2027 19:09:17.743 * <ReJSON> version: 81200 git sha: unknown branch: unknown
1:M 01 Jan 2027 19:09:17.743 * <ReJSON> Exported RedisJSON_V1 API
1:M 01 Jan 2027 19:09:17.743 * <ReJSON> Exported RedisJSON_V2 API
1:M 01 Jan 2027 19:09:17.743 * <ReJSON> Exported RedisJSON_V3 API
1:M 01 Jan 2027 19:09:17.743 * <ReJSON> Exported RedisJSON_V4 API
1:M 01 Jan 2027 19:09:17.743 * <ReJSON> Exported RedisJSON_V5 API
1:M 01 Jan 2027 19:09:17.743 * <ReJSON> Exported RedisJSON_V6 API
1:M 01 Jan 2027 19:09:17.743 * <ReJSON> Exported RedisJSON_V7 API
1:M 01 Jan 2027 19:09:17.743 * <ReJSON> Exported RedisJSON_V8 API
1:M 01 Jan 2027 19:09:17.743 * <ReJSON> Exported RedisJSON_V9 API
1:M 01 Jan 2027 19:09:17.743 * <ReJSON> Exported RedisJSON_V10 API
1:M 01 Jan 2027 19:09:17.743 * <ReJSON> Enabled diskless replication
1:M 01 Jan 2027 19:09:17.743 * <ReJSON> Initialized shared string cache, thread safe: true.
1:M 01 Jan 2027 19:09:17.744 * Module 'ReJSON' loaded from /usr/local/lib/redis/modules//rejson.so
1:M 01 Jan 2027 19:09:17.744 * <search> Acquired RedisJSON_V10 API
1:M 01 Jan 2027 19:09:17.744 # Unresolved Configuration(s) Detected:
1:M 01 Jan 2027 19:09:17.744 # >>> '-e COLOR=blue'
1:M 01 Jan 2027 19:09:17.744 # Module Configuration detected without loadmodule directive or no ApplyConfig call: aborting
[exit 1]
```

## `docker run --rm --name opt redis:alpine -e COLOR=blue`

```text
Starting Redis Server
1:C 01 Jan 2027 19:09:20.063 * oO0OoO0OoO0Oo Redis is starting oO0OoO0OoO0Oo
1:C 01 Jan 2027 19:09:20.078 * Redis version=8.12.2, bits=64, commit=00000000, modified=1, pid=1, just started
1:C 01 Jan 2027 19:09:20.078 * Configuration loaded
1:M 01 Jan 2027 19:09:20.079 * monotonic clock: x86 linux, kernel clocksource is not 'tsc'
1:M 01 Jan 2027 19:09:20.079 * monotonic clock: POSIX clock_gettime
1:M 01 Jan 2027 19:09:20.082 * Running mode=standalone, port=6379.
1:M 01 Jan 2027 19:09:20.090 * <bf> RedisBloom version 8.12.0 (Git=unknown)
1:M 01 Jan 2027 19:09:20.091 * <bf> Registering configuration options: [
1:M 01 Jan 2027 19:09:20.093 * <bf> 	{ bf-error-rate       :      0.01 }
1:M 01 Jan 2027 19:09:20.093 * <bf> 	{ bf-initial-size     :       100 }
1:M 01 Jan 2027 19:09:20.093 * <bf> 	{ bf-expansion-factor :         2 }
1:M 01 Jan 2027 19:09:20.093 * <bf> 	{ cf-bucket-size      :         2 }
1:M 01 Jan 2027 19:09:20.093 * <bf> 	{ cf-initial-size     :      1024 }
1:M 01 Jan 2027 19:09:20.093 * <bf> 	{ cf-max-iterations   :        20 }
1:M 01 Jan 2027 19:09:20.093 * <bf> 	{ cf-expansion-factor :         1 }
1:M 01 Jan 2027 19:09:20.093 * <bf> 	{ cf-max-expansions   :        32 }
1:M 01 Jan 2027 19:09:20.093 * <bf> ]
1:M 01 Jan 2027 19:09:20.095 * Module 'bf' loaded from /usr/local/lib/redis/modules//redisbloom.so
1:M 01 Jan 2027 19:09:20.118 * <search> search-workers default: 2 (min of MAX_WORKER_THREADS=16 and CPU cores)
1:M 01 Jan 2027 19:09:20.119 * <search> Redis version found by RedisSearch : 8.12.2 - oss
1:M 01 Jan 2027 19:09:20.119 * <search> RediSearch version 8.12.1 (Git=)
1:M 01 Jan 2027 19:09:20.119 * <search> gc: ON, prefix min length: 2, min word length to stem: 4, prefix max expansions: 200, query timeout (ms): 500, timeout policy: return, oom policy: return, cursor read size: 1000, cursor max idle (ms): 300000, max doctable size: 1000000, max number of search results:  1000000, default scorer: BM25STD,
1:M 01 Jan 2027 19:09:20.119 * <search> Initialized thread pools!
1:M 01 Jan 2027 19:09:20.119 * <search> Enabled workers threadpool of size 2
1:M 01 Jan 2027 19:09:20.119 * <search> Subscribe to config changes
1:M 01 Jan 2027 19:09:20.119 * <search> Subscribe to cluster slot migration events
1:M 01 Jan 2027 19:09:20.119 * <search> Subscribe to cluster topology change events
1:M 01 Jan 2027 19:09:20.119 * <search> Enabled role change notification
1:M 01 Jan 2027 19:09:20.121 * <search> Cluster configuration: AUTO partitions, type: 0, coordinator timeout: 0ms
1:M 01 Jan 2027 19:09:20.122 * Module 'search' loaded from /usr/local/lib/redis/modules//redisearch.so
1:M 01 Jan 2027 19:09:20.123 * <timeseries> RedisTimeSeries version 81200, git_sha=
1:M 01 Jan 2027 19:09:20.124 * <timeseries> Redis version found by RedisTimeSeries : 8.12.2 - oss
1:M 01 Jan 2027 19:09:20.124 * <timeseries> Registering configuration options: [
1:M 01 Jan 2027 19:09:20.124 * <timeseries> 	{ ts-compaction-policy   :              }
1:M 01 Jan 2027 19:09:20.124 * <timeseries> 	{ ts-num-threads         :            3 }
1:M 01 Jan 2027 19:09:20.124 * <timeseries> 	{ ts-libmr-protocol      :     INTERNAL }
1:M 01 Jan 2027 19:09:20.124 * <timeseries> 	{ ts-retention-policy    :            0 }
1:M 01 Jan 2027 19:09:20.124 * <timeseries> 	{ ts-duplicate-policy    :        block }
1:M 01 Jan 2027 19:09:20.124 * <timeseries> 	{ ts-chunk-size-bytes    :         4096 }
1:M 01 Jan 2027 19:09:20.124 * <timeseries> 	{ ts-encoding            :   compressed }
1:M 01 Jan 2027 19:09:20.124 * <timeseries> 	{ ts-ignore-max-time-diff:            0 }
1:M 01 Jan 2027 19:09:20.124 * <timeseries> 	{ ts-ignore-max-val-diff :     0.000000 }
1:M 01 Jan 2027 19:09:20.124 * <timeseries> 	{ ts-topology-events     :         true }
1:M 01 Jan 2027 19:09:20.124 * <timeseries> ]
1:M 01 Jan 2027 19:09:20.124 * <timeseries> Detected redis oss (cluster-enabled=no)
1:M 01 Jan 2027 19:09:20.135 * <timeseries> Subscribe to ASM events
1:M 01 Jan 2027 19:09:20.135 * <timeseries> Subscribe to topology changes events
1:M 01 Jan 2027 19:09:20.135 * <timeseries> Enabled diskless replication
1:M 01 Jan 2027 19:09:20.135 * Module 'timeseries' loaded from /usr/local/lib/redis/modules//redistimeseries.so
1:M 01 Jan 2027 19:09:20.137 * <ReJSON> Created new data type 'ReJSON-RL'
1:M 01 Jan 2027 19:09:20.138 * <ReJSON> version: 81200 git sha: unknown branch: unknown
1:M 01 Jan 2027 19:09:20.138 * <ReJSON> Exported RedisJSON_V1 API
1:M 01 Jan 2027 19:09:20.139 * <ReJSON> Exported RedisJSON_V2 API
1:M 01 Jan 2027 19:09:20.139 * <ReJSON> Exported RedisJSON_V3 API
1:M 01 Jan 2027 19:09:20.139 * <ReJSON> Exported RedisJSON_V4 API
1:M 01 Jan 2027 19:09:20.139 * <ReJSON> Exported RedisJSON_V5 API
1:M 01 Jan 2027 19:09:20.139 * <ReJSON> Exported RedisJSON_V6 API
1:M 01 Jan 2027 19:09:20.139 * <ReJSON> Exported RedisJSON_V7 API
1:M 01 Jan 2027 19:09:20.139 * <ReJSON> Exported RedisJSON_V8 API
1:M 01 Jan 2027 19:09:20.139 * <ReJSON> Exported RedisJSON_V9 API
1:M 01 Jan 2027 19:09:20.139 * <ReJSON> Exported RedisJSON_V10 API
1:M 01 Jan 2027 19:09:20.139 * <ReJSON> Enabled diskless replication
1:M 01 Jan 2027 19:09:20.139 * <ReJSON> Initialized shared string cache, thread safe: true.
1:M 01 Jan 2027 19:09:20.139 * Module 'ReJSON' loaded from /usr/local/lib/redis/modules//rejson.so
1:M 01 Jan 2027 19:09:20.139 * <search> Acquired RedisJSON_V10 API
1:M 01 Jan 2027 19:09:20.139 # Unresolved Configuration(s) Detected:
1:M 01 Jan 2027 19:09:20.139 # >>> '-e COLOR=blue'
1:M 01 Jan 2027 19:09:20.139 # Module Configuration detected without loadmodule directive or no ApplyConfig call: aborting
[exit 1]
```

## `docker run --rm --name opt postgres -e COLOR=blue`

```text
Error: Database is uninitialized and superuser password is not specified.
       You must specify POSTGRES_PASSWORD to a non-empty value for the
       superuser. For example, "-e POSTGRES_PASSWORD=password" on "docker run".

       You may also use "POSTGRES_HOST_AUTH_METHOD=trust" to allow all
       connections without a password. This is *not* recommended.

       See PostgreSQL documentation about "trust":
       https://www.postgresql.org/docs/current/auth-trust.html
[exit 1]
```

## `docker run --rm --name opt postgres:17-alpine -e COLOR=blue`

```text
Error: Database is uninitialized and superuser password is not specified.
       You must specify POSTGRES_PASSWORD to a non-empty value for the
       superuser. For example, "-e POSTGRES_PASSWORD=password" on "docker run".

       You may also use "POSTGRES_HOST_AUTH_METHOD=trust" to allow all
       connections without a password. This is *not* recommended.

       See PostgreSQL documentation about "trust":
       https://www.postgresql.org/docs/current/auth-trust.html
[exit 1]
```

# A busy loop

## `docker run -d --name busy alpine sh -c "while true; do :; done"`

```text
3390910f4b6f62a28d10b0b8628e51dbf7d181cf35fface179803eda8975dbac
[exit 0]
```

## `docker stats --no-stream busy`

```text
CONTAINER ID   NAME      CPU %     MEM USAGE / LIMIT   MEM %     NET I/O       BLOCK I/O   PIDS
3390910f4b6f   busy      100.80%   356KiB / 3.292GiB   0.01%     806B / 126B   0B / 0B     1
[exit 0]
```

## `docker stats --no-stream busy`

```text
CONTAINER ID   NAME      CPU %     MEM USAGE / LIMIT   MEM %     NET I/O       BLOCK I/O   PIDS
3390910f4b6f   busy      99.82%    356KiB / 3.292GiB   0.01%     806B / 126B   0B / 0B     1
[exit 0]
```

## `docker stats --no-stream busy`

```text
CONTAINER ID   NAME      CPU %     MEM USAGE / LIMIT   MEM %     NET I/O       BLOCK I/O   PIDS
3390910f4b6f   busy      98.82%    356KiB / 3.292GiB   0.01%     806B / 126B   0B / 0B     1
[exit 0]
```

## `docker top busy`

```text
PID                 USER                TIME                COMMAND
27539               root                0:13                sh -c while true; do :; done
[exit 0]
```

## `docker logs busy`

```text
(no output)
[exit 0]
```

## `docker stop -t 1 busy`

```text
busy
[exit 0]
```

## `docker inspect busy --format '{{.State.ExitCode}} {{.State.OOMKilled}}'`

```text
137 false
[exit 0]
```

## `docker run -d --name half --cpus 0.5 alpine sh -c "while true; do :; done"`

```text
e9f2b187b974b37a1d8f1f77678a38e4c2d92b3cf10ca7f34da6b47271a4e4a2
[exit 0]
```

## `docker stats --no-stream half`

```text
CONTAINER ID   NAME      CPU %     MEM USAGE / LIMIT   MEM %     NET I/O       BLOCK I/O   PIDS
e9f2b187b974   half      61.03%    360KiB / 3.292GiB   0.01%     806B / 126B   0B / 0B     1
[exit 0]
```

## `docker stats --no-stream half`

```text
CONTAINER ID   NAME      CPU %     MEM USAGE / LIMIT   MEM %     NET I/O       BLOCK I/O   PIDS
e9f2b187b974   half      51.95%    360KiB / 3.292GiB   0.01%     806B / 126B   0B / 0B     1
[exit 0]
```

## `docker stats --no-stream half`

```text
CONTAINER ID   NAME      CPU %     MEM USAGE / LIMIT   MEM %     NET I/O       BLOCK I/O   PIDS
e9f2b187b974   half      50.92%    360KiB / 3.292GiB   0.01%     876B / 126B   0B / 0B     1
[exit 0]
```

## `docker update --cpus 0.25 half`

```text
half
[exit 0]
```

## `docker stats --no-stream half`

```text
CONTAINER ID   NAME      CPU %     MEM USAGE / LIMIT   MEM %     NET I/O       BLOCK I/O   PIDS
e9f2b187b974   half      25.35%    360KiB / 3.292GiB   0.01%     876B / 126B   0B / 0B     1
[exit 0]
```

## `docker stats --no-stream half`

```text
CONTAINER ID   NAME      CPU %     MEM USAGE / LIMIT   MEM %     NET I/O       BLOCK I/O   PIDS
e9f2b187b974   half      24.95%    360KiB / 3.292GiB   0.01%     876B / 126B   0B / 0B     1
[exit 0]
```

## `docker kill half`

```text
half
[exit 0]
```

## `docker inspect half --format '{{.State.ExitCode}} {{.State.OOMKilled}}'`

```text
137 false
[exit 0]
```

# docker cp into a folder that does not exist

`web` is a running container from nginx:alpine, and `index.html` is a file on the host.

## `docker cp index.html web:/usr/share/ngnix/html/index.html`

```text
Error response from daemon: Could not find the file /usr/share/ngnix/html in container web
[exit 1]
```

## `docker cp index.html web:/usr/share/ngnix/html/`

```text
no such directory
[exit 1]
```

## `docker cp index.html web:/usr/share/ngnix/html`

```text
Error response from daemon: Could not find the file /usr/share/ngnix in container web
[exit 1]
```

## `docker cp index.html web:/nosuch/index.html`

```text
Error response from daemon: Could not find the file /nosuch in container web
[exit 1]
```

## `docker cp index.html web:/usr/share/nginx/htlm/index.html`

```text
Error response from daemon: Could not find the file /usr/share/nginx/htlm in container web
[exit 1]
```

## `docker exec web ls /usr/share/nginx`

```text
html
[exit 0]
```

# Checking the settings with `nginx -t`

Recorded in a separate Docker Engine 29.10.2 that was made only for this, with the containers `web1` of nginx:alpine and `web2` of nginx. The time and the process ID are different each time.

## `docker run -d --name web1 nginx:alpine`

```text
fab477d33a05bba6fbb7cd2d797a62869a1868281f3c00d43341a109b2fd88f3
[exit 0]
```

## `docker exec web1 nginx -t`

```text
nginx: the configuration file /etc/nginx/nginx.conf syntax is ok
nginx: configuration file /etc/nginx/nginx.conf test is successful
[exit 0]
```

## `docker exec web1 nginx -t 2>/dev/null`

```text
(no output)
[exit 0]
```

## `docker exec web1 nginx -t -q`

```text
(no output)
[exit 0]
```

## `docker exec web1 nginx -v`

```text
nginx version: nginx/1.31.11
[exit 0]
```

## `docker exec -u nginx web1 nginx -t`

```text
2027/01/01 23:40:12 [warn] 54#54: the "user" directive makes sense only if the master process runs with super-user privileges, ignored in /etc/nginx/nginx.conf:2
nginx: [warn] the "user" directive makes sense only if the master process runs with super-user privileges, ignored in /etc/nginx/nginx.conf:2
nginx: the configuration file /etc/nginx/nginx.conf syntax is ok
2027/01/01 23:40:12 [emerg] 54#54: open() "/run/nginx.pid" failed (13: Permission denied)
nginx: [emerg] open() "/run/nginx.pid" failed (13: Permission denied)
nginx: configuration file /etc/nginx/nginx.conf test failed
[exit 1]
```

## `docker exec web1 sh -c 'echo "colour red;" > /etc/nginx/conf.d/default.conf'`

```text
(no output)
[exit 0]
```

## `docker exec web1 nginx -t`

```text
2027/01/01 23:40:16 [emerg] 66#66: unknown directive "colour" in /etc/nginx/conf.d/default.conf:1
nginx: [emerg] unknown directive "colour" in /etc/nginx/conf.d/default.conf:1
nginx: configuration file /etc/nginx/nginx.conf test failed
[exit 1]
```

## `docker exec web1 nginx -t -q`

```text
2027/01/01 23:40:18 [emerg] 72#72: unknown directive "colour" in /etc/nginx/conf.d/default.conf:1
nginx: [emerg] unknown directive "colour" in /etc/nginx/conf.d/default.conf:1
nginx: configuration file /etc/nginx/nginx.conf test failed
[exit 1]
```

## `docker exec web1 sh -c 'echo "worker_processes;" > /etc/nginx/nginx.conf'`

```text
(no output)
[exit 0]
```

## `docker exec web1 nginx -t`

```text
2027/01/01 23:40:22 [emerg] 83#83: invalid number of arguments in "worker_processes" directive in /etc/nginx/nginx.conf:1
nginx: [emerg] invalid number of arguments in "worker_processes" directive in /etc/nginx/nginx.conf:1
nginx: configuration file /etc/nginx/nginx.conf test failed
[exit 1]
```

## `docker logs web1 2>&1 | tail -2`

```text
2027/01/01 23:40:01 [notice] 1#1: start worker process 31
2027/01/01 23:40:01 [notice] 1#1: start worker process 32
[exit 0]
```

## `docker run --name once1 nginx:alpine nginx -t`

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
nginx: the configuration file /etc/nginx/nginx.conf syntax is ok
nginx: configuration file /etc/nginx/nginx.conf test is successful
[exit 0]
```

## `docker run -d --name web2 nginx`

```text
d453f49be4780c5fa7fe98c9e63c2cb19abd8bbd7056a115f594304d2907ad22
[exit 0]
```

## `docker exec web2 nginx -t`

```text
nginx: the configuration file /etc/nginx/nginx.conf syntax is ok
nginx: configuration file /etc/nginx/nginx.conf test is successful
[exit 0]
```

## `docker exec web2 nginx -t 2>/dev/null`

```text
(no output)
[exit 0]
```

## `docker exec web2 nginx -t -q`

```text
(no output)
[exit 0]
```

## `docker exec web2 nginx -v`

```text
nginx version: nginx/1.31.11
[exit 0]
```

## `docker exec -u nginx web2 nginx -t`

```text
2027/01/01 23:40:42 [warn] 54#54: the "user" directive makes sense only if the master process runs with super-user privileges, ignored in /etc/nginx/nginx.conf:2
nginx: [warn] the "user" directive makes sense only if the master process runs with super-user privileges, ignored in /etc/nginx/nginx.conf:2
nginx: the configuration file /etc/nginx/nginx.conf syntax is ok
2027/01/01 23:40:42 [emerg] 54#54: open() "/run/nginx.pid" failed (13: Permission denied)
nginx: [emerg] open() "/run/nginx.pid" failed (13: Permission denied)
nginx: configuration file /etc/nginx/nginx.conf test failed
[exit 1]
```

## `docker exec web2 sh -c 'echo "colour red;" > /etc/nginx/conf.d/default.conf'`

```text
(no output)
[exit 0]
```

## `docker exec web2 nginx -t`

```text
2027/01/01 23:40:46 [emerg] 66#66: unknown directive "colour" in /etc/nginx/conf.d/default.conf:1
nginx: [emerg] unknown directive "colour" in /etc/nginx/conf.d/default.conf:1
nginx: configuration file /etc/nginx/nginx.conf test failed
[exit 1]
```

## `docker exec web2 nginx -t -q`

```text
2027/01/01 23:40:49 [emerg] 72#72: unknown directive "colour" in /etc/nginx/conf.d/default.conf:1
nginx: [emerg] unknown directive "colour" in /etc/nginx/conf.d/default.conf:1
nginx: configuration file /etc/nginx/nginx.conf test failed
[exit 1]
```

## `docker exec web2 sh -c 'echo "worker_processes;" > /etc/nginx/nginx.conf'`

```text
(no output)
[exit 0]
```

## `docker exec web2 nginx -t`

```text
2027/01/01 23:40:53 [emerg] 83#83: invalid number of arguments in "worker_processes" directive in /etc/nginx/nginx.conf:1
nginx: [emerg] invalid number of arguments in "worker_processes" directive in /etc/nginx/nginx.conf:1
nginx: configuration file /etc/nginx/nginx.conf test failed
[exit 1]
```

## `docker logs web2 2>&1 | tail -2`

```text
2027/01/01 23:40:33 [notice] 1#1: start worker process 29
2027/01/01 23:40:33 [notice] 1#1: start worker process 30
[exit 0]
```

## `docker run --name once2 nginx nginx -t`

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
nginx: the configuration file /etc/nginx/nginx.conf syntax is ok
nginx: configuration file /etc/nginx/nginx.conf test is successful
[exit 0]
```
