# Real output: Screens that keep changing, questions and Ctrl+D

Recorded from Docker client and engine 29.10.2 (build 57d3ebd), running in an isolated `docker:29.10.2-dind` container, on 29 December 2026 between 21:35 and 22:20 UTC, in a terminal of 160 columns and 40 rows. The keys were typed into a real `bash`.

How to read the blocks:

- `^[` is the escape character, `^C` is Ctrl+C as the terminal shows it, and `<<2.53>>` is the time in seconds since the terminal opened. The codes for bracketed paste (`^[[?2004h`) and the carriage returns are left out.
- A screen that was printed again without any change is shown once, followed by `(the same screen N more times)`.
- The colors GNU `top` sends are left out. It prints its headings in reverse video, and its own row and the numbers above the list in bold.

What to know:

- **The question of prune.** Only `y` and `Y` go on. `yes`, an empty answer, Ctrl+C and Ctrl+D remove nothing and print nothing, and `$?` is 0. From a pipe the answer is not shown, so the result follows on the line of the question.
- **`docker logs -f`** ends with 0, both after Ctrl+C and when the container ends. The prompt follows right after `^C`, on the same line.
- **`docker stats`** draws its table every half second from the top left corner, and ends with 0 after Ctrl+C. A container that ended leaves the table, but one that was named stays, with zeros. With nothing running only the headings are shown, where `--no-stream` prints nothing.
- **`top`** draws again every 5 seconds in BusyBox and every 3 seconds in Ubuntu. `q` and Ctrl+C both end it with 0, and `^C` is not shown.
- **When the container ends**, a shell or `top` opened with `docker exec -it` ends with 137, without a message.
- **Ctrl+D** leaves a shell in a container, as `exit` does. bash prints `exit`, the others only a new line.
- **Ctrl+C in `docker pull` and `docker stop`** gives 130.
- `box` is alpine, `web` is nginx:alpine, `ub` is ubuntu and `ubo` is ubuntu:24.04, each started with `-dit` or `-d`.

## The question of prune, answered with y

```text
student@hull:~$ docker create --name old1 alpine
dcdff95acdd6a44c3f73e88a0f835d09559a81563c1cdb5a88e3366b8f499736
student@hull:~$ docker container prune
WARNING! This will remove all stopped containers.
Are you sure you want to continue? [y/N] y
Deleted Containers:
dcdff95acdd6a44c3f73e88a0f835d09559a81563c1cdb5a88e3366b8f499736

Total reclaimed space: 4.096kB
student@hull:~$ echo code $?
code 0
student@hull:~$
```

## The question of prune, answered with Y, yes and Enter

```text
student@hull:~$ docker container prune
WARNING! This will remove all stopped containers.
Are you sure you want to continue? [y/N] Y
Total reclaimed space: 0B
student@hull:~$ docker container prune
WARNING! This will remove all stopped containers.
Are you sure you want to continue? [y/N] yes
student@hull:~$ echo code $?
code 0
student@hull:~$ docker container prune
WARNING! This will remove all stopped containers.
Are you sure you want to continue? [y/N]
student@hull:~$ echo code $?
code 0
student@hull:~$
```

## The question of prune, answered with Ctrl+C, and the last one with Ctrl+D

```text
student@hull:~$ docker container prune
WARNING! This will remove all stopped containers.
Are you sure you want to continue? [y/N] ^C
student@hull:~$ echo code $?
code 0
student@hull:~$ docker image prune
WARNING! This will remove all dangling images.
Are you sure you want to continue? [y/N] ^C
student@hull:~$ echo code $?
code 0
student@hull:~$ docker system prune
WARNING! This will remove:
  - all stopped containers
  - all networks not used by at least one container
  - all dangling images
  - unused build cache

Are you sure you want to continue? [y/N] student@hull:~$ echo code $?
code 0
student@hull:~$
```

## The question of prune, answered from a pipe

```text
student@hull:~$ echo y | docker container prune
WARNING! This will remove all stopped containers.
Are you sure you want to continue? [y/N] Total reclaimed space: 0B
student@hull:~$ echo code $?
code 0
student@hull:~$ docker system prune
WARNING! This will remove:
  - all stopped containers
  - all networks not used by at least one container
  - all dangling images
  - unused build cache

Are you sure you want to continue? [y/N] y
Total reclaimed space: 0B
student@hull:~$ echo code $?
code 0
student@hull:~$
```

## Following logs, until Ctrl+C and until the container ends

```text
student@hull:~$ docker logs -f web
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: Getting the checksum of /etc/nginx/conf.d/default.conf
10-listen-on-ipv6-by-default.sh: info: Enabled listen on IPv6 in /etc/nginx/conf.d/default.conf
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2026/12/29 21:38:03 [notice] 1#1: using the "epoll" event method
2026/12/29 21:38:03 [notice] 1#1: nginx/1.31.11
2026/12/29 21:38:03 [notice] 1#1: built by gcc 15.2.0 (Alpine 15.2.0)
2026/12/29 21:38:03 [notice] 1#1: OS: Linux 6.18.58.1-microsoft-standard-WSL2
2026/12/29 21:38:03 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1048576:1048576
2026/12/29 21:38:03 [notice] 1#1: start worker processes
2026/12/29 21:38:03 [notice] 1#1: start worker process 30
2026/12/29 21:38:03 [notice] 1#1: start worker process 31
^Cstudent@hull:~$ echo code $?
code 0
student@hull:~$ docker run -d --name talk alpine sh -c "for i in 1 2 3 4 5 6; do echo line; sleep 1; done; exit 3"
9b118f5009230bedd1c117c74f7a688da63a472e6d2a7144fe46acd66be8b578
docker logs -f talk
student@hull:~$ docker logs -f talk
line
line
line
line
line
line
student@hull:~$ echo code $?
code 0
student@hull:~$
```

## docker stats

```text
student@hull:~$ docker stats

<<2.53>>^[[HCONTAINER ID   NAME      CPU %     MEM USAGE / LIMIT     MEM %     NET I/O         BLOCK I/O        PIDS^[[K
2c1650a78c00   ubo       0.00%     976KiB / 3.292GiB     0.03%     1.22kB / 126B   0B / 0B          1^[[K
bb45a7f7cf9e   ub        0.00%     992KiB / 3.292GiB     0.03%     1.3kB / 126B    0B / 4.1kB       1^[[K
37c2f123ae79   box       0.00%     424KiB / 3.292GiB     0.01%     1.43kB / 126B   0B / 8.19kB      1^[[K
6eb88a7b8b6a   web       0.00%     3.359MiB / 3.292GiB   0.10%     2.08kB / 126B   4.1kB / 12.3kB   3^[[K
^[[K
^[[J

(the same screen 14 more times)
<<9.92>>^Cstudent@hull:~$ echo code $?
code 0
student@hull:~$
```

## docker stats with a name

```text
student@hull:~$ docker stats web

<<1.31>>^[[HCONTAINER ID   NAME      CPU %     MEM USAGE / LIMIT     MEM %     NET I/O         BLOCK I/O        PIDS^[[K
6eb88a7b8b6a   web       0.00%     3.359MiB / 3.292GiB   0.10%     2.08kB / 126B   4.1kB / 12.3kB   3^[[K
^[[K
^[[J

(the same screen 6 more times)
<<4.71>>^Cstudent@hull:~$ echo code $?
code 0
student@hull:~$ docker stats nope
Error response from daemon: No such container: nope
student@hull:~$ echo code $?
code 1
student@hull:~$
```

## docker stats with a format

```text
student@hull:~$ docker stats --format '{{.Name}}: {{.CPUPerc}}'

<<2.48>>^[[Hubo: 0.00%^[[K
ub: 0.00%^[[K
box: 0.00%^[[K
web: 0.00%^[[K
^[[K
^[[J

(the same screen 4 more times)
<<4.71>>^Cstudent@hull:~$ echo code $?
code 0
student@hull:~$
```

## docker stats while a container ends

```text
student@hull:~$ docker run -d --name short3 alpine sleep 5
ca7e85be03686a0b131b15c974024a74d658dc8e7cfb57b7aecc5371cd602aa7
student@hull:~$ docker stats

<<4.81>>^[[HCONTAINER ID   NAME      CPU %     MEM USAGE / LIMIT     MEM %     NET I/O         BLOCK I/O        PIDS^[[K
ca7e85be0368   short3    0.00%     532KiB / 3.292GiB     0.02%     516B / 126B     0B / 0B          1^[[K
2c1650a78c00   ubo       0.00%     976KiB / 3.292GiB     0.03%     1.48kB / 126B   0B / 0B          1^[[K
bb45a7f7cf9e   ub        0.00%     992KiB / 3.292GiB     0.03%     1.57kB / 126B   0B / 4.1kB       1^[[K
6eb88a7b8b6a   web       0.00%     3.359MiB / 3.292GiB   0.10%     2.34kB / 126B   4.1kB / 12.3kB   3^[[K
^[[K
^[[J

(the same screen 5 more times)
<<7.80>>^[[HCONTAINER ID   NAME      CPU %     MEM USAGE / LIMIT     MEM %     NET I/O         BLOCK I/O        PIDS^[[K
2c1650a78c00   ubo       0.00%     976KiB / 3.292GiB     0.03%     1.48kB / 126B   0B / 0B          1^[[K
bb45a7f7cf9e   ub        0.00%     992KiB / 3.292GiB     0.03%     1.57kB / 126B   0B / 4.1kB       1^[[K
6eb88a7b8b6a   web       0.00%     3.359MiB / 3.292GiB   0.10%     2.34kB / 126B   4.1kB / 12.3kB   3^[[K
^[[K
^[[J

(the same screen 5 more times)
<<10.71>>^Cstudent@hull:~$ echo code $?
code 0
student@hull:~$ docker run -d --name short4 alpine sleep 5
8ea383c13203456a1b4234361e18aaca64d15367a2c4a32f0a0284edeef7838a
student@hull:~$ docker stats short4

<<14.67>>^[[HCONTAINER ID   NAME      CPU %     MEM USAGE / LIMIT   MEM %     NET I/O      BLOCK I/O   PIDS^[[K
8ea383c13203   short4    0.00%     664KiB / 3.292GiB   0.02%     266B / 42B   0B / 0B     1^[[K
^[[K
^[[J

(the same screen 1 more time)
<<15.67>>^[[HCONTAINER ID   NAME      CPU %     MEM USAGE / LIMIT   MEM %     NET I/O      BLOCK I/O   PIDS^[[K
8ea383c13203   short4    0.00%     492KiB / 3.292GiB   0.01%     516B / 84B   0B / 0B     1^[[K
^[[K
^[[J

(the same screen 1 more time)
<<16.67>>^[[HCONTAINER ID   NAME      CPU %     MEM USAGE / LIMIT   MEM %     NET I/O       BLOCK I/O   PIDS^[[K
8ea383c13203   short4    0.00%     492KiB / 3.292GiB   0.01%     516B / 126B   0B / 0B     1^[[K
^[[K
^[[J

(the same screen 5 more times)
<<19.67>>^[[HCONTAINER ID   NAME      CPU %     MEM USAGE / LIMIT   MEM %     NET I/O   BLOCK I/O   PIDS^[[K
8ea383c13203   short4    0.00%     0B / 0B             0.00%     0B / 0B   0B / 0B     0^[[K
^[[K
^[[J

(the same screen 4 more times)
<<22.03>>^Cstudent@hull:~$ echo code $?
code 0
student@hull:~$
```

## docker stats with nothing running

```text
student@hull:~$ docker stop -t 0 web box ub ubo
web
box
ub
ubo
student@hull:~$ docker stats

<<7.20>>^[[HCONTAINER ID   NAME      CPU %     MEM USAGE / LIMIT   MEM %     NET I/O   BLOCK I/O   PIDS^[[K
^[[K
^[[J

(the same screen 5 more times)
<<9.71>>^Cstudent@hull:~$ echo code $?
code 0
student@hull:~$ docker stats web

<<11.61>>^[[HCONTAINER ID   NAME      CPU %     MEM USAGE / LIMIT   MEM %     NET I/O   BLOCK I/O   PIDS^[[K
6eb88a7b8b6a   web       0.00%     0B / 0B             0.00%     0B / 0B   0B / 0B     0^[[K
^[[K
^[[J

(the same screen 4 more times)
<<14.02>>^Cstudent@hull:~$ echo code $?
code 0
student@hull:~$
```

## top in alpine, ended with q and then with Ctrl+C

```text
student@hull:~$ docker exec -it box top

<<2.67>>^[[HMem: 2527068K used, 924836K free, 31616K shrd, 317252K buff, 1302856K cached^[[K
CPU:  16% usr  44% sys   0% nic  27% idle   5% io   0% irq   5% sirq^[[K
Load average: 3.42 3.75 2.51 12/399 12^[[K
^[[7m  PID  PPID USER     STAT   RSS %RSS CPU %CPU COMMAND^[[m^[[K
    7     0 root     R      928   0%   0   0% top^[[K
    1     0 root     S      920   0%   1   0% /bin/sh^[[K^[[J
<<7.84>>^[[HMem: 2529072K used, 922832K free, 31616K shrd, 317280K buff, 1302856K cached^[[K
CPU:  11% usr   8% sys   0% nic  76% idle   2% io   0% irq   1% sirq^[[K
Load average: 3.39 3.73 2.51 2/399 12^[[K
^[[7m  PID  PPID USER     STAT   RSS %RSS CPU %CPU COMMAND^[[m^[[K
    7     0 root     R      928   0%   0   0% top^[[K
    1     0 root     S      920   0%   1   0% /bin/sh^[[K^[[J
student@hull:~$ echo code $?
code 0
student@hull:~$ docker exec -it box top

<<15.04>>^[[HMem: 2537640K used, 914264K free, 31616K shrd, 317296K buff, 1302864K cached^[[K
CPU:   5% usr  11% sys   0% nic  83% idle   0% io   0% irq   0% sirq^[[K
Load average: 3.12 3.67 2.50 2/399 18^[[K
^[[7m  PID  PPID USER     STAT   RSS %RSS CPU %CPU COMMAND^[[m^[[K
   13     0 root     R      816   0%   0   6% top^[[K
    1     0 root     S      920   0%   1   0% /bin/sh^[[K^[[J
student@hull:~$ echo code $?
code 0
student@hull:~$
```

## top in nginx:alpine, ended with q

```text
student@hull:~$ docker exec -it web top

<<1.52>>^[[H^[[JMem: 2537892K used, 914012K free, 31616K shrd, 317320K buff, 1302872K cached
CPU:   5% usr  10% sys   0% nic  85% idle   0% io   0% irq   0% sirq
Load average: 2.95 3.63 2.49 3/403 37
^[[7m  PID  PPID USER     STAT   VSZ %VSZ CPU %CPU COMMAND^[[m
   31     1 nginx    S    10936   0%   1   0% nginx: worker process
   30     1 nginx    S    10936   0%   1   0% nginx: worker process
    1     0 root     S    10472   0%   1   0% nginx: master process nginx -g daemon off;
   32     0 root     R     1648   0%   0   0% top
<<6.53>>^[[H^[[JMem: 2540412K used, 911492K free, 31616K shrd, 317320K buff, 1302872K cached
CPU:   7% usr   5% sys   0% nic  85% idle   0% io   0% irq   0% sirq
Load average: 3.03 3.63 2.50 6/410 37
^[[7m  PID  PPID USER     STAT   VSZ %VSZ CPU %CPU COMMAND^[[m
   31     1 nginx    S    10936   0%   1   0% nginx: worker process
   30     1 nginx    S    10936   0%   1   0% nginx: worker process
    1     0 root     S    10472   0%   1   0% nginx: master process nginx -g daemon off;
   32     0 root     R     1648   0%   0   0% top
student@hull:~$ echo code $?
code 0
student@hull:~$
```

## top in ubuntu, ended with q and then with Ctrl+C

```text
student@hull:~$ docker exec -it ub top

<<1.22>>^[[?1h^[=^[[?25l
<<1.33>>^[[H^[[2Jtop - 21:38:51 up 20:31,  0 users,  load average: 2.95, 3.61, 2.49^[[K
Tasks:   2 total,   1 running,   1 sleeping,   0 stopped,   0 zombie^[[K
%Cpu(s):  0.0 us, 18.2 sy,  0.0 ni, 81.8 id,  0.0 wa,  0.0 hi,  0.0 si,  0.0 st ^[[K
MiB Mem :   3371.0 total,    879.1 free,    915.1 used,   1695.9 buff/cache     ^[[K
MiB Swap:   1024.0 total,   1011.6 free,     12.4 used.   2455.9 avail Mem ^[[K
^[[K
    PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND                                                                                  ^[[K
      1 root      20   0    4776   4220   3636 S   0.0   0.1   0:00.48 bash                                                                                     ^[[K
      8 root      20   0    7724   5324   3264 R   0.0   0.2   0:00.14 top                                                                                      ^[[K
^[[J
<<4.33>>^[[Htop - 21:38:54 up 20:31,  0 users,  load average: 2.71, 3.55, 2.48^[[K

%Cpu(s):  9.8 us,  9.1 sy,  0.0 ni, 79.7 id,  0.0 wa,  0.0 hi,  1.4 si,  0.0 st ^[[K
MiB Mem :   3371.0 total,    878.1 free,    916.1 used,   1695.9 buff/cache     ^[[K
MiB Swap:   1024.0 total,   1011.6 free,     12.4 used.   2454.9 avail Mem ^[[K
^[[K


      8 root      20   0    7724   5472   3408 R   0.0   0.2   0:00.14 top                                                                                      ^[[K
^[[J
<<7.38>>^[[Htop - 21:38:57 up 20:31,  0 users,  load average: 2.71, 3.55, 2.48^[[K

%Cpu(s): 19.0 us, 10.0 sy,  0.0 ni, 68.5 id,  1.2 wa,  0.0 hi,  1.2 si,  0.0 st ^[[K


^[[K

      8 root      20   0    7724   5472   3408 R   0.3   0.2   0:00.15 top                                                                                      ^[[K
      1 root      20   0    4776   4220   3636 S   0.0   0.1   0:00.48 bash                                                                                     ^[[K
^[[J
<<8.74>>^[[?1l^[>^[[41;1H
^[[?12l^[[?25h^[[Kstudent@hull:~$ echo code $?
code 0
student@hull:~$ docker exec -it ub top

<<11.99>>^[[?1h^[=^[[?25l
<<12.10>>^[[H^[[2Jtop - 21:39:02 up 20:31,  0 users,  load average: 2.50, 3.49, 2.47^[[K
Tasks:   2 total,   1 running,   1 sleeping,   0 stopped,   0 zombie^[[K
%Cpu(s):  5.3 us, 10.5 sy,  0.0 ni, 78.9 id,  5.3 wa,  0.0 hi,  0.0 si,  0.0 st ^[[K
MiB Mem :   3371.0 total,    878.1 free,    916.0 used,   1696.0 buff/cache     ^[[K
MiB Swap:   1024.0 total,   1011.6 free,     12.4 used.   2455.0 avail Mem ^[[K
^[[K
    PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND                                                                                  ^[[K
      1 root      20   0    4776   4220   3636 S   0.0   0.1   0:00.48 bash                                                                                     ^[[K
     14 root      20   0    7724   5316   3260 R   0.0   0.2   0:00.13 top                                                                                      ^[[K
^[[J
<<13.52>>^[[?1l^[>^[[41;1H
^[[?12l^[[?25h^[[Kstudent@hull:~$ echo code $?
code 0
student@hull:~$
```

## top in ubuntu:24.04, ended with q

```text
student@hull:~$ docker exec -it ubo top

<<2.21>>^[[?1h^[=^[[?25l
<<2.32>>^[[H^[[2Jtop - 21:39:08 up 20:32,  0 user,  load average: 2.78, 3.53, 2.49^[[K
Tasks:   2 total,   1 running,   1 sleeping,   0 stopped,   0 zombie^[[K
%Cpu(s): 43.8 us, 31.2 sy,  0.0 ni, 25.0 id,  0.0 wa,  0.0 hi,  0.0 si,  0.0 st ^[[K
MiB Mem :   3371.0 total,    884.6 free,    909.1 used,   1696.5 buff/cache     ^[[K
MiB Swap:   1024.0 total,   1011.6 free,     12.4 used.   2461.9 avail Mem ^[[K
^[[K
    PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND                                                                                  ^[[K
      1 root      20   0    4596   3988   3400 S   0.0   0.1   0:00.29 bash                                                                                     ^[[K
      9 root      20   0    8860   5208   3072 R   0.0   0.2   0:00.41 top                                                                                      ^[[K
^[[J
<<5.31>>^[[Htop - 21:39:11 up 20:32,  0 user,  load average: 2.55, 3.47, 2.47^[[K

%Cpu(s):  7.8 us,  4.5 sy,  0.0 ni, 87.0 id,  0.0 wa,  0.0 hi,  0.7 si,  0.0 st ^[[K


^[[K


      9 root      20   0    8860   5396   3260 R   0.0   0.2   0:00.41 top                                                                                      ^[[K
^[[J
<<5.72>>^[[?1l^[>^[[41;1H
^[[?12l^[[?25h^[[Kstudent@hull:~$ echo code $?
code 0
student@hull:~$
```

## top typed in a shell of alpine

```text
student@hull:~$ docker exec -it box sh
/ # top
^[[HMem: 2546124K used, 905780K free, 31616K shrd, 317604K buff, 1303660K cached^[[K
CPU:  20% usr  26% sys   0% nic  53% idle   0% io   0% irq   0% sirq^[[K
Load average: 2.35 3.41 2.46 3/417 25^[[K
^[[7m  PID  PPID USER     STAT   RSS %RSS CPU %CPU COMMAND^[[m^[[K
   25    19 root     R      932   0%   0   0% top^[[K
    1     0 root     S      920   0%   1   0% /bin/sh^[[K
   19     0 root     S      920   0%   0   0% sh^[[K^[[J
/ # echo code $?
code 0
/ # top
^[[HMem: 2547108K used, 904796K free, 31616K shrd, 317772K buff, 1303792K cached^[[K
CPU:   0% usr   0% sys   0% nic 100% idle   0% io   0% irq   0% sirq^[[K
Load average: 2.32 3.39 2.46 1/431 26^[[K
^[[7m  PID  PPID USER     STAT   RSS %RSS CPU %CPU COMMAND^[[m^[[K
   26    19 root     R      944   0%   0   0% top^[[K
    1     0 root     S      920   0%   1   0% /bin/sh^[[K
   19     0 root     S      920   0%   1   0% sh^[[K^[[J
/ # echo code $?
code 0
/ # exit
student@hull:~$
```

## top typed in bash of ubuntu

```text
student@hull:~$ docker exec -it ub bash
root@bb45a7f7cf9e:/# top
^[[?1h^[=^[[?25l^[[H^[[2Jtop - 21:39:29 up 20:32,  0 users,  load average: 2.14, 3.33, 2.44^[[K
Tasks:   3 total,   1 running,   2 sleeping,   0 stopped,   0 zombie^[[K
%Cpu(s): 11.1 us, 16.7 sy,  0.0 ni, 38.9 id, 27.8 wa,  0.0 hi,  5.6 si,  0.0 st ^[[K
MiB Mem :   3371.0 total,    883.6 free,    909.6 used,   1696.9 buff/cache     ^[[K
MiB Swap:   1024.0 total,   1011.6 free,     12.4 used.   2461.4 avail Mem ^[[K
^[[K
    PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND                                                                                  ^[[K
      1 root      20   0    4776   4220   3636 S   0.0   0.1   0:00.48 bash                                                                                     ^[[K
     21 root      20   0    4776   4240   3640 S   0.0   0.1   0:00.38 bash                                                                                     ^[[K
     28 root      20   0    7724   5332   3272 R   0.0   0.2   0:00.00 top                                                                                      ^[[K
^[[J^[[?1l^[>^[[41;1H
^[[?12l^[[?25h^[[Kroot@bb45a7f7cf9e:/# echo code $?
code 0
root@bb45a7f7cf9e:/# top
^[[?1h^[=^[[?25l^[[H^[[2Jtop - 21:39:34 up 20:32,  0 users,  load average: 1.96, 3.28, 2.43^[[K
Tasks:   3 total,   1 running,   2 sleeping,   0 stopped,   0 zombie^[[K
%Cpu(s): 42.9 us, 28.6 sy,  0.0 ni, 28.6 id,  0.0 wa,  0.0 hi,  0.0 si,  0.0 st ^[[K
MiB Mem :   3371.0 total,    883.6 free,    909.3 used,   1697.2 buff/cache     ^[[K
MiB Swap:   1024.0 total,   1011.6 free,     12.4 used.   2461.7 avail Mem ^[[K
^[[K
    PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND                                                                                  ^[[K
      1 root      20   0    4776   4220   3636 S   0.0   0.1   0:00.48 bash                                                                                     ^[[K
     21 root      20   0    4776   4240   3640 S   0.0   0.1   0:00.38 bash                                                                                     ^[[K
     29 root      20   0    7724   5396   3336 R   0.0   0.2   0:00.02 top                                                                                      ^[[K
^[[J^[[?1l^[>^[[41;1H
^[[?12l^[[?25h^[[Kroot@bb45a7f7cf9e:/# echo code $?
code 0
root@bb45a7f7cf9e:/# exit
exit
student@hull:~$
```

## A shell and top while their container ends

```text
student@hull:~$ docker run -d --name short alpine sleep 7
e51b7c4cbb32065a394af60021c6b199dc6daeb3660332f5e4be1dcc109e299e
docker exec -it short sh
student@hull:~$ docker exec -it short sh
/ # student@hull:~$ echo code $?
code 137
student@hull:~$ docker run -d --name short2 alpine sleep 7
58f28c93a2bf8264ab5658f35721824b3f63f7ad0e6b4d257c2231fdf5c506a4
student@hull:~$ docker exec -it short2 top
^[[HMem: 2547108K used, 904796K free, 31616K shrd, 317984K buff, 1303844K cached^[[K
CPU:   0% usr  15% sys   0% nic  84% idle   0% io   0% irq   0% sirq^[[K
Load average: 1.96 3.28 2.43 2/431 12^[[K
^[[7m  PID  PPID USER     STAT   RSS %RSS CPU %CPU COMMAND^[[m^[[K
    1     0 root     S      992   0%   1   0% sleep 7^[[K
    7     0 root     R      808   0%   0   0% top^[[K^[[J^[[HMem: 2547108K used, 904796K free, 31616K shrd, 317992K buff, 1303852K cached^[[K
CPU:   7% usr   7% sys   0% nic  84% idle   0% io   0% irq   1% sirq^[[K
Load average: 1.81 3.22 2.42 3/413 12^[[K
^[[7m  PID  PPID USER     STAT   RSS %RSS CPU %CPU COMMAND^[[m^[[K
    1     0 root     S      992   0%   1   0% sleep 7^[[K
    7     0 root     R      808   0%   0   0% top^[[K^[[Jstudent@hull:~$ echo code $?
code 137
student@hull:~$
```

## Ctrl+D in the shells of alpine and ubuntu

```text
student@hull:~$ docker exec -it box sh
/ #
student@hull:~$ echo code $?
code 0
student@hull:~$ docker exec -it ub bash
root@bb45a7f7cf9e:/#
exit
student@hull:~$ echo code $?
code 0
student@hull:~$ docker exec -it ub sh
#
student@hull:~$ echo code $?
code 0
student@hull:~$
```

## Ctrl+C during docker pull

```text
student@hull:~$ docker pull postgres
Using default tag: latest
latest: Pulling from library/postgres
^Cecho code $?
student@hull:~$ echo code $?
code 130
student@hull:~$
```

## Ctrl+C during docker stop

```text
student@hull:~$ docker stop box
^Cstudent@hull:~$ echo code $?
code 130
student@hull:~$ docker start box
box
student@hull:~$
```
