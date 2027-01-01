# Real output: failed starts, endless loops and ports

Recorded from Docker client and engine 29.10.2, running in an isolated `docker:29.10.2-dind` container, without a terminal. Each block shows the command, exactly what it printed, and its exit code in square brackets. Spaces at the end of a line were not kept. Blocks run in order, and containers that are not removed here were removed between the sections.

The engine has IPv6, so a published port also shows a `[::]` part. The simulated host has none and prints only the `0.0.0.0` part.

# A program that the image does not have

The container is never started: it stays `Created`, without an address, and keeps the exit code 127 and the error. A restart policy does not try again. Docker also refuses names of one letter.

## `docker run --name a alpine nosuch`

```text
docker: Error response from daemon: invalid container name (a): name must be at least 2 characters

Run 'docker run --help' for more information
[exit 125]
```

## `docker run --name broken alpine nosuch`

```text
docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "nosuch": executable file not found in $PATH

Run 'docker run --help' for more information
[exit 127]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE     COMMAND    CREATED        STATUS    PORTS     NAMES
85db5d7e9c13   alpine    "nosuch"   1 second ago   Created             broken
[exit 0]
```

## `docker inspect broken --format '{{json .State}}'`

```text
{"Status":"created","Running":false,"Paused":false,"Restarting":false,"OOMKilled":false,"Dead":false,"Pid":0,"ExitCode":127,"Error":"failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: \"nosuch\": executable file not found in $PATH","StartedAt":"0001-01-01T00:00:00Z","FinishedAt":"0001-01-01T00:00:00Z"}
[exit 0]
```

## `docker inspect broken --format '{{json .NetworkSettings}}'`

```text
{"SandboxID":"","SandboxKey":"","Ports":{},"Networks":{"bridge":{"IPAMConfig":null,"Links":null,"Aliases":null,"DriverOpts":null,"GwPriority":0,"NetworkID":"","EndpointID":"","Gateway":"","IPAddress":"","MacAddress":"","IPPrefixLen":0,"IPv6Gateway":"","GlobalIPv6Address":"","GlobalIPv6PrefixLen":0,"DNSNames":null}}}
[exit 0]
```

## `docker logs broken`

```text
(no output)
[exit 0]
```

## `docker start broken`

```text
Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "nosuch": executable file not found in $PATH
failed to start containers: broken
[exit 1]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE     COMMAND    CREATED         STATUS    PORTS     NAMES
85db5d7e9c13   alpine    "nosuch"   2 seconds ago   Created             broken
[exit 0]
```

## `docker start -a broken`

```text
Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "nosuch": executable file not found in $PATH
[exit 1]
```

## `docker inspect broken --format '{{json .State}}'`

```text
{"Status":"created","Running":false,"Paused":false,"Restarting":false,"OOMKilled":false,"Dead":false,"Pid":0,"ExitCode":127,"Error":"failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: \"nosuch\": executable file not found in $PATH","StartedAt":"0001-01-01T00:00:00Z","FinishedAt":"0001-01-01T00:00:00Z"}
[exit 0]
```

## `docker run -d --name broken2 alpine nosuch`

```text
cafba1128fe0eb20abfba8edb87d3b014343826aa1f507ded7e3900527d04827
docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "nosuch": executable file not found in $PATH

Run 'docker run --help' for more information
[exit 127]
```

## `docker restart broken2`

```text
Error response from daemon: Cannot restart container broken2: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "nosuch": executable file not found in $PATH
[exit 1]
```

## `docker stop broken2`

```text
broken2
[exit 0]
```

## `docker kill broken2`

```text
Error response from daemon: cannot kill container: broken2: container cafba1128fe0eb20abfba8edb87d3b014343826aa1f507ded7e3900527d04827 is not running
[exit 1]
```

## `docker exec broken2 ls`

```text
Error response from daemon: container cafba1128fe0eb20abfba8edb87d3b014343826aa1f507ded7e3900527d04827 is not running
[exit 1]
```

## `docker run --rm --name broken3 alpine nosuch`

```text
docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "nosuch": executable file not found in $PATH

Run 'docker run --help' for more information
[exit 127]
```

## `docker run -d --name broken4 --restart always alpine nosuch`

```text
dbff16e62498b3750207054919236f0d8434542d9e9035c9d56e6dd548331c4c
docker: Error response from daemon: failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "nosuch": executable file not found in $PATH

Run 'docker run --help' for more information
[exit 127]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE     COMMAND    CREATED         STATUS    PORTS     NAMES
dbff16e62498   alpine    "nosuch"   3 seconds ago   Created             broken4
cafba1128fe0   alpine    "nosuch"   6 seconds ago   Created             broken2
85db5d7e9c13   alpine    "nosuch"   9 seconds ago   Created             broken
[exit 0]
```

## `docker inspect broken4 --format '{{json .State}} {{.RestartCount}}'`

```text
{"Status":"created","Running":false,"Paused":false,"Restarting":false,"OOMKilled":false,"Dead":false,"Pid":0,"ExitCode":127,"Error":"failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: \"nosuch\": executable file not found in $PATH","StartedAt":"0001-01-01T00:00:00Z","FinishedAt":"0001-01-01T00:00:00Z"} 0
[exit 0]
```

## `docker ps -a --filter status=created --filter exited=127`

```text
CONTAINER ID   IMAGE     COMMAND   CREATED   STATUS    PORTS     NAMES
[exit 0]
```

## `docker rm broken broken2 broken4`

```text
broken
broken2
broken4
[exit 0]
```

# A port that is taken when the container starts

A container that never ran keeps the code 128. One that ran before keeps the code of its last run, unless that was 0.

## `docker run -d --name first -p 9090:80 nginx:alpine`

```text
6a131543e6a90d99f624f208c9fca576018c6d32c387d161ba0adfa4501903ee
[exit 0]
```

## `docker stop first`

```text
first
[exit 0]
```

## `docker run -d --name other -p 9090:80 nginx:alpine`

```text
fd7a6f0c9d7e15c8d887f8af194f3a00b488ee7b77547a5877f14ba360fc480f
[exit 0]
```

## `docker start first`

```text
Error response from daemon: failed to set up container networking: driver failed programming external connectivity on endpoint first (9ce057e3d847f4bc3f5301835ae396859f35cfa98fa3f08fe91b806eff260925): Bind for 0.0.0.0:9090 failed: port is already allocated
failed to start containers: first
[exit 1]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED          STATUS                        PORTS                                     NAMES
fd7a6f0c9d7e   nginx:alpine   "/docker-entrypoint.…"   10 seconds ago   Up 7 seconds                  0.0.0.0:9090->80/tcp, [::]:9090->80/tcp   other
6a131543e6a9   nginx:alpine   "/docker-entrypoint.…"   20 seconds ago   Exited (128) 11 seconds ago                                             first
[exit 0]
```

## `docker inspect first --format '{{json .State}}'`

```text
{"Status":"exited","Running":false,"Paused":false,"Restarting":false,"OOMKilled":false,"Dead":false,"Pid":0,"ExitCode":128,"Error":"failed to set up container networking: driver failed programming external connectivity on endpoint first (9ce057e3d847f4bc3f5301835ae396859f35cfa98fa3f08fe91b806eff260925): Bind for 0.0.0.0:9090 failed: port is already allocated","StartedAt":"2027-01-01T06:40:31.638646496Z","FinishedAt":"2027-01-01T06:40:38.053158154Z"}
[exit 0]
```

## `docker restart first`

```text
Error response from daemon: Cannot restart container first: failed to set up container networking: driver failed programming external connectivity on endpoint first (70b027e7f56b77187edd8fc4ae705b45a9e710795716d770716d24040b6a014a): Bind for 0.0.0.0:9090 failed: port is already allocated
[exit 1]
```

## `docker create --name late -p 9090:80 nginx:alpine`

```text
561d8a5103b98f729f1af79d88da27e8ab7252fbb1c29fa2fa6cc6aa5aa98c53
[exit 0]
```

## `docker start late`

```text
Error response from daemon: failed to set up container networking: driver failed programming external connectivity on endpoint late (cb0bb43d47dd709da8df0965ed540f0bbcf06bc800e99a42d23c4ca8b7bfa216): Bind for 0.0.0.0:9090 failed: port is already allocated
failed to start containers: late
[exit 1]
```

## `docker inspect late --format '{{.ResolvConfPath}}|{{.HostnamePath}}|{{.HostsPath}}|{{.LogPath}}|{{.HostConfig.OomKillDisable}}'`

```text
/var/lib/docker/containers/561d8a5103b98f729f1af79d88da27e8ab7252fbb1c29fa2fa6cc6aa5aa98c53/resolv.conf|/var/lib/docker/containers/561d8a5103b98f729f1af79d88da27e8ab7252fbb1c29fa2fa6cc6aa5aa98c53/hostname|/var/lib/docker/containers/561d8a5103b98f729f1af79d88da27e8ab7252fbb1c29fa2fa6cc6aa5aa98c53/hosts|/var/lib/docker/containers/561d8a5103b98f729f1af79d88da27e8ab7252fbb1c29fa2fa6cc6aa5aa98c53/561d8a5103b98f729f1af79d88da27e8ab7252fbb1c29fa2fa6cc6aa5aa98c53-json.log|<nil>
[exit 0]
```

## `docker inspect late --format '{{json .NetworkSettings}}'`

```text
{"SandboxID":"","SandboxKey":"","Ports":{},"Networks":{"bridge":{"IPAMConfig":null,"Links":null,"Aliases":null,"DriverOpts":null,"GwPriority":0,"NetworkID":"","EndpointID":"","Gateway":"","IPAddress":"","MacAddress":"","IPPrefixLen":0,"IPv6Gateway":"","GlobalIPv6Address":"","GlobalIPv6PrefixLen":0,"DNSNames":null}}}
[exit 0]
```

## `docker rm other`

```text
Error response from daemon: cannot remove container "other": container is running: stop the container before removing or force remove
[exit 1]
```

## `docker rm -f other`

```text
other
[exit 0]
```

## `docker start first`

```text
first
[exit 0]
```

## `docker inspect first --format '{{json .State}}'`

```text
{"Status":"running","Running":true,"Paused":false,"Restarting":false,"OOMKilled":false,"Dead":false,"Pid":4413,"ExitCode":0,"Error":"","StartedAt":"2027-01-01T06:41:00.770674827Z","FinishedAt":"2027-01-01T06:40:38.053158154Z"}
[exit 0]
```

## `docker rename first x`

```text
failed to rename container: Error response from daemon: Error when allocating new name: invalid container name (x): name must be at least 2 characters
[exit 1]
```

## `docker rename first _x`

```text
failed to rename container: Error response from daemon: Error when allocating new name: invalid container name (_x): only [a-zA-Z0-9][a-zA-Z0-9_.-] are allowed
[exit 1]
```

## `docker run --name _x alpine true`

```text
docker: Error response from daemon: invalid container name (_x): only [a-zA-Z0-9][a-zA-Z0-9_.-] are allowed

Run 'docker run --help' for more information
[exit 125]
```

## `docker create --name x alpine`

```text
Error response from daemon: invalid container name (x): name must be at least 2 characters
[exit 1]
```

## `docker run -d --name taken -p 9090:80 alpine sleep 100`

```text
2af662a82513cb89beca5a49407102595901bdf039fa6f4f99ae6acce455cd9b
docker: Error response from daemon: failed to set up container networking: driver failed programming external connectivity on endpoint taken (8ae8641ceaef30a2b2711c07fd07cacf5b5f49754cacac6ed48e872f09036ed5): Bind for 0.0.0.0:9090 failed: port is already allocated

Run 'docker run --help' for more information
[exit 125]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED          STATUS         PORTS                                     NAMES
2af662a82513   alpine         "sleep 100"              4 seconds ago    Created                                                  taken
561d8a5103b9   nginx:alpine   "/docker-entrypoint.…"   15 seconds ago   Created                                                  late
6a131543e6a9   nginx:alpine   "/docker-entrypoint.…"   39 seconds ago   Up 8 seconds   0.0.0.0:9090->80/tcp, [::]:9090->80/tcp   first
[exit 0]
```

## `docker run --name report -p 9091:80 alpine sh -c "exit 3"`

```text
(no output)
[exit 3]
```

## `docker run -d --name holder -p 9091:80 nginx:alpine`

```text
e140b1cd164ea465a90678effa884cf1f0534e17cee6fee332f8cefa3476f03b
[exit 0]
```

## `docker start report`

```text
Error response from daemon: failed to set up container networking: driver failed programming external connectivity on endpoint report (438c801fb0b7f918b96956eb21c84154d732b68681eb33bb266f0235b882fec9): Bind for 0.0.0.0:9091 failed: port is already allocated
failed to start containers: report
[exit 1]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED              STATUS                      PORTS                                     NAMES
e140b1cd164e   nginx:alpine   "/docker-entrypoint.…"   12 seconds ago       Up 10 seconds               0.0.0.0:9091->80/tcp, [::]:9091->80/tcp   holder
7091c639c8cf   alpine         "sh -c 'exit 3'"         17 seconds ago       Exited (3) 11 seconds ago                                             report
0f7a9293569c   ubuntu:24.04   "sleep infinity"         About a minute ago   Up About a minute                                                     hosttool
[exit 0]
```

# A program that ends at once

## `docker run -d --name idle ubuntu`

```text
4221e84dd15a97c4c8a0d09a7e72d54e6d00e2e668c52ee6b55fa5c138dcbaf7
[exit 0]
```

## `docker ps`

```text
CONTAINER ID   IMAGE     COMMAND   CREATED   STATUS    PORTS     NAMES
[exit 0]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE     COMMAND       CREATED         STATUS                    PORTS     NAMES
4221e84dd15a   ubuntu    "/bin/bash"   2 seconds ago   Exited (0) 1 second ago             idle
[exit 0]
```

## `docker logs idle`

```text
(no output)
[exit 0]
```

## `docker start idle`

```text
idle
[exit 0]
```

## `docker rm idle`

```text
idle
[exit 0]
```

# An endless loop

A round takes a little more than its `sleep 1`, because the shell starts a new `sleep` each time.

## `docker run -d --name ticker alpine sh -c "while true; do echo tick; sleep 1; done"`

```text
027b02e08722be2f2abc29292b590ab0b54b9009f17856a6209ecebeef26126f
[exit 0]
```

## `docker logs ticker`

```text
tick
tick
tick
tick
tick
tick
[exit 0]
```

## `docker logs --tail 2 ticker`

```text
tick
tick
[exit 0]
```

## `docker logs -t --tail 2 ticker`

```text
2027-01-01T06:37:31.985124666Z tick
2027-01-01T06:37:33.616409668Z tick
[exit 0]
```

## `docker ps`

```text
CONTAINER ID   IMAGE     COMMAND                  CREATED          STATUS         PORTS     NAMES
027b02e08722   alpine    "sh -c 'while true; …"   11 seconds ago   Up 9 seconds             ticker
[exit 0]
```

## `docker top ticker`

```text
PID                 USER                TIME                COMMAND
744                 root                0:00                sh -c while true; do echo tick; sleep 1; done
797                 root                0:00                sleep 1
[exit 0]
```

## `docker exec ticker ps`

```text
PID   USER     TIME  COMMAND
    1 root      0:00 sh -c while true; do echo tick; sleep 1; done
   15 root      0:00 ps
   20 root      0:00 sleep 1
[exit 0]
```

## `timeout -s INT 4 docker logs -f --tail 2 ticker`

```text
tick
tick
tick
tick
tick
tick
[exit 0]
```

## `docker ps`

```text
CONTAINER ID   IMAGE     COMMAND                  CREATED          STATUS          PORTS     NAMES
027b02e08722   alpine    "sh -c 'while true; …"   17 seconds ago   Up 15 seconds             ticker
[exit 0]
```

## `time docker stop ticker`

```text
ticker
real	0m 10.68s
user	0m 0.03s
sys	0m 0.03s
[exit 0]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE     COMMAND                  CREATED          STATUS                                PORTS     NAMES
027b02e08722   alpine    "sh -c 'while true; …"   28 seconds ago   Exited (137) Less than a second ago             ticker
[exit 0]
```

## `docker logs --tail 2 ticker`

```text
tick
tick
[exit 0]
```

## `docker start ticker`

```text
ticker
[exit 0]
```

## `docker logs --tail 4 ticker`

```text
tick
tick
tick
tick
[exit 0]
```

## `docker rm ticker`

```text
Error response from daemon: cannot remove container "ticker": container is running: stop the container before removing or force remove
[exit 1]
```

## `docker rm -f ticker`

```text
ticker
[exit 0]
```

## `docker logs ticker`

```text
Error response from daemon: No such container: ticker
[exit 1]
```

## `docker run -d --name colon alpine sh -c "while :; do echo tick; sleep 1; done"`

```text
ac1f79fff8a6abf847379a1b940e562267d0f7e329748ad826832004870006d0
[exit 0]
```

## `docker logs --tail 2 colon`

```text
tick
tick
[exit 0]
```

## `docker run -d --name deb ubuntu sh -c "while true; do echo tick; sleep 1; done"`

```text
10f5608991178a26c4e4c7967e7c01b5b7ebb0788614906a5a6a9d2f30735699
[exit 0]
```

## `docker top deb`

```text
PID                 USER                TIME                COMMAND
1205                root                0:00                sh -c while true; do echo tick; sleep 1; done
1228                root                0:00                sleep 1
[exit 0]
```

## Ctrl+C on a loop in the foreground

`docker run --name fg alpine sh -c "while true; do echo tick; sleep 1; done"` got one SIGINT after 3 seconds, sent with `kill -INT` to the docker client. It had printed `tick` twice, and ended at once with exit code 130. Afterwards `docker ps -a` showed `Exited (130) 2 seconds ago`.

# Ports

## `docker run -d --name wrong -p 8081:8080 nginx:alpine`

```text
3b2762095c003a760d7f9662748a0bcbfdbf32352fc9909abac6def93ee0a023
[exit 0]
```

## `docker ps`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED         STATUS         PORTS                                                 NAMES
3b2762095c00   nginx:alpine   "/docker-entrypoint.…"   4 seconds ago   Up 3 seconds   80/tcp, 0.0.0.0:8081->8080/tcp, [::]:8081->8080/tcp   wrong
[exit 0]
```

## `docker port wrong`

```text
8080/tcp -> 0.0.0.0:8081
8080/tcp -> [::]:8081
[exit 0]
```

## `docker logs --tail 1 wrong`

```text
2027/01/01 06:38:17 [notice] 1#1: start worker process 31
[exit 0]
```

## `docker run -d --name swapped -p 80:8080 nginx:alpine`

```text
1de1372eccf5201c3ca267c6ff18a80e35427511a7fcfe399c1871c097d42663
[exit 0]
```

## `docker run -d --name web -p 8080:80 nginx:alpine`

```text
8f07b2bf40f7ba6d4ef749bfa5bcb345c19e6213eaae77e6060bdbc60168e2e8
[exit 0]
```

## `docker run -d --name second -p 8080:80 nginx:alpine`

```text
03efccbd66b300ceb00191272cef7bf99e6ea18782c3fbb63f8fb51c1be482c2
docker: Error response from daemon: failed to set up container networking: driver failed programming external connectivity on endpoint second (5af7225c2bd9b6465227b93d1ed35af6a64363c18bf8a963dd5833d1151c9f34): Bind for 0.0.0.0:8080 failed: port is already allocated

Run 'docker run --help' for more information
[exit 125]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED         STATUS         PORTS                                     NAMES
03efccbd66b3   nginx:alpine   "/docker-entrypoint.…"   3 seconds ago   Created                                                  second
8f07b2bf40f7   nginx:alpine   "/docker-entrypoint.…"   5 seconds ago   Up 4 seconds   0.0.0.0:8080->80/tcp, [::]:8080->80/tcp   web
[exit 0]
```

## `docker inspect second --format '{{json .State}}'`

```text
{"Status":"created","Running":false,"Paused":false,"Restarting":false,"OOMKilled":false,"Dead":false,"Pid":0,"ExitCode":128,"Error":"failed to set up container networking: driver failed programming external connectivity on endpoint second (5af7225c2bd9b6465227b93d1ed35af6a64363c18bf8a963dd5833d1151c9f34): Bind for 0.0.0.0:8080 failed: port is already allocated","StartedAt":"0001-01-01T00:00:00Z","FinishedAt":"0001-01-01T00:00:00Z"}
[exit 0]
```

## `docker run -d --name second -p 8081:80 nginx:alpine`

```text
docker: Error response from daemon: Conflict. The container name "/second" is already in use by container "03efccbd66b300ceb00191272cef7bf99e6ea18782c3fbb63f8fb51c1be482c2". You have to remove (or rename) that container to be able to reuse that name.

Run 'docker run --help' for more information
[exit 125]
```

## `docker start second`

```text
Error response from daemon: failed to set up container networking: driver failed programming external connectivity on endpoint second (0ecff9b78f3fcc95bcb1cfbba61a299c1fd093fc95a4bf6d7fcfe6100840d588): Bind for 0.0.0.0:8080 failed: port is already allocated
failed to start containers: second
[exit 1]
```

## `docker port second`

```text
(no output)
[exit 0]
```

## `docker rm second`

```text
second
[exit 0]
```

## `docker run -d --name local -p 127.0.0.1:8082:80 nginx:alpine`

```text
61ca05c563f5e2764a30eb859d0d9cba1287488dc00309a4c292d803d9d245b3
[exit 0]
```

## `docker port local`

```text
80/tcp -> 127.0.0.1:8082
[exit 0]
```

## `docker port web`

```text
80/tcp -> 0.0.0.0:8080
80/tcp -> [::]:8080
[exit 0]
```

## `docker ps`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED         STATUS         PORTS                                     NAMES
61ca05c563f5   nginx:alpine   "/docker-entrypoint.…"   2 seconds ago   Up 1 second    127.0.0.1:8082->80/tcp                    local
8f07b2bf40f7   nginx:alpine   "/docker-entrypoint.…"   9 seconds ago   Up 8 seconds   0.0.0.0:8080->80/tcp, [::]:8080->80/tcp   web
[exit 0]
```

## `docker stop web`

```text
web
[exit 0]
```

## `docker port web`

```text
(no output)
[exit 0]
```

# The life of a container

## `docker create --name box nginx:alpine`

```text
9b448144a77d19e57ea44dbe107b545df39b914848d6fb5a13e01238ed152096
[exit 0]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED        STATUS    PORTS     NAMES
9b448144a77d   nginx:alpine   "/docker-entrypoint.…"   1 second ago   Created             box
[exit 0]
```

## `docker start box`

```text
box
[exit 0]
```

## `docker ps`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED         STATUS                  PORTS     NAMES
9b448144a77d   nginx:alpine   "/docker-entrypoint.…"   2 seconds ago   Up Less than a second   80/tcp    box
[exit 0]
```

## `docker rm box`

```text
Error response from daemon: cannot remove container "box": container is running: stop the container before removing or force remove
[exit 1]
```

## `docker stop box`

```text
box
[exit 0]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED         STATUS                              PORTS     NAMES
9b448144a77d   nginx:alpine   "/docker-entrypoint.…"   3 seconds ago   Exited (0) Less than a second ago             box
[exit 0]
```

## `docker start box`

```text
box
[exit 0]
```

## `docker stop box`

```text
box
[exit 0]
```

## `docker rm box`

```text
box
[exit 0]
```

## `docker run --name job alpine cat /etc/shop.conf`

```text
cat: can't open '/etc/shop.conf': No such file or directory
[exit 1]
```

## `docker run -d --name job2 alpine sh -c "echo Starting; cat /data/menu.txt"`

```text
dee3522ba5fafad8d621ad65099ae175cf1dca55d2002a262b5b9ab44c29653e
[exit 0]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE     COMMAND                  CREATED         STATUS                     PORTS     NAMES
dee3522ba5fa   alpine    "sh -c 'echo Startin…"   3 seconds ago   Exited (1) 1 second ago              job2
77ab03cc86e1   alpine    "cat /etc/shop.conf"     5 seconds ago   Exited (1) 4 seconds ago             job
[exit 0]
```

## `docker logs job2`

```text
Starting
cat: can't open '/data/menu.txt': No such file or directory
[exit 0]
```

## `docker rm job job2`

```text
job
job2
[exit 0]
```

## `docker run -d --name web nginx:alpine`

```text
8c327ceb62b025902f394a4808abe62a953e2e0203d27ceb855687391e64f5b5
[exit 0]
```

## `docker exec web bash`

```text
OCI runtime exec failed: exec failed: unable to start container process: exec: "bash": executable file not found in $PATH
[exit 127]
```

## `docker exec web sh -c "echo hello > /usr/share/nginx/html/index.html"`

```text
(no output)
[exit 0]
```

## `docker exec web cat /usr/share/nginx/html/index.html`

```text
hello
[exit 0]
```

# curl on the computer

Here `hosttool` is a container of `ubuntu:24.04` with the host network and `curl` installed. It plays the student's computer, as in [05-shells.md](05-shells.md). `-sS` leaves out the progress meter that curl draws when its output is not a terminal, and keeps the errors.

## `docker exec hosttool curl --version`

```text
curl 8.5.0 (x86_64-pc-linux-gnu) libcurl/8.5.0 OpenSSL/3.0.13 zlib/1.3 brotli/1.1.0 zstd/1.5.5 libidn2/2.3.7 libpsl/0.21.2 (+libidn2/2.3.7) libssh/0.10.6/openssl/zlib nghttp2/1.59.0 librtmp/2.3 OpenLDAP/2.6.10
Release-Date: 2023-12-06, security patched: 8.5.0-2ubuntu10.18
Protocols: dict file ftp ftps gopher gophers http https imap imaps ldap ldaps mqtt pop3 pop3s rtmp rtsp scp sftp smb smbs smtp smtps telnet tftp
Features: alt-svc AsynchDNS brotli GSS-API HSTS HTTP2 HTTPS-proxy IDN IPv6 Kerberos Largefile libz NTLM PSL SPNEGO SSL threadsafe TLS-SRP UnixSockets zstd
[exit 0]
```

## `docker run -d --name wrong -p 8081:8080 nginx:alpine`

```text
007a602b68feef4a7233fbe63c4cc74e3b5502abaff1c1218a6d01501dcb5a76
[exit 0]
```

## `docker exec hosttool curl -sS localhost:8081`

```text
curl: (56) Recv failure: Connection reset by peer
[exit 56]
```

## `docker exec hosttool curl -sS localhost:8081`

```text
curl: (56) Recv failure: Connection reset by peer
[exit 56]
```

## `docker exec hosttool curl -s localhost:8081`

```text
(no output)
[exit 52]
```

## `docker exec hosttool curl -sS -I localhost:8081`

```text
curl: (56) Recv failure: Connection reset by peer
[exit 56]
```

## `docker exec hosttool curl -sS -i localhost:8081`

```text
curl: (52) Empty reply from server
[exit 52]
```

## `docker exec hosttool curl -sS 127.0.0.1:8081`

```text
curl: (56) Recv failure: Connection reset by peer
[exit 56]
```

## `docker exec hosttool curl -v -4 127.0.0.1:8081`

```text
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed

  0     0    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0*   Trying 127.0.0.1:8081...
* Connected to 127.0.0.1 (127.0.0.1) port 8081
> GET / HTTP/1.1
> Host: 127.0.0.1:8081
> User-Agent: curl/8.5.0
> Accept: */*
> 
* Recv failure: Connection reset by peer

  0     0    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0
* Closing connection
curl: (56) Recv failure: Connection reset by peer
[exit 56]
```

## `docker logs --tail 1 wrong`

```text
2027/01/01 06:43:37 [notice] 1#1: start worker process 31
[exit 0]
```

## `docker run -d --name swapped -p 80:8080 nginx:alpine`

```text
1236e292c541e11a5be29e72167c17e60f96efad3b61478b1698e21255ac96b8
[exit 0]
```

## `docker exec hosttool curl -sS localhost:8080`

```text
curl: (7) Failed to connect to localhost port 8080 after 0 ms: Couldn't connect to server
[exit 7]
```

## `docker exec hosttool curl -sS localhost`

```text
curl: (52) Empty reply from server
[exit 52]
```

## `docker run -d --name idle -p 8083:80 alpine sleep 1000`

```text
cf38da87dfa912f6577a5f00fc3233e5e0acac045879466149b095755708ba03
[exit 0]
```

## `docker exec hosttool curl -sS localhost:8083`

```text
curl: (56) Recv failure: Connection reset by peer
[exit 56]
```

## `docker run -d --name web -p 8080:80 nginx:alpine`

```text
9a3148792d5c35ee7d671abd72328c9f7194036776b91f66b105ca32b4ecc4c4
[exit 0]
```

## `docker exec hosttool curl -sS localhost:8080`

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

## `docker stop web`

```text
web
[exit 0]
```

## `docker exec hosttool curl -sS localhost:8080`

```text
curl: (7) Failed to connect to localhost port 8080 after 137 ms: Couldn't connect to server
[exit 7]
```
