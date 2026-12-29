# Real output: Processes and addresses inside a container

Recorded from Docker client and engine 29.10.2 (build 57d3ebd), running in an isolated `docker:29.10.2-dind` container, on 29 December 2026 between 17:45 and 19:11 UTC. The engine's computer had 2 CPUs, 3371 MiB of memory and IPv6. Each block shows the command, exactly what it printed, and its exit code in square brackets. Spaces at the end of a line are kept.

How the containers were started:

| Names | Command |
|---|---|
| `boxp`, `busyp`, `ubp`, `ubo` | `docker run -dit` with `alpine`, `busybox`, `ubuntu` and `ubuntu:24.04` |
| `webp`, `slp` | `docker run -d` with `nginx:alpine` and with `alpine sleep 1000` |
| `p1`, `p2` | `docker run -dit` with `alpine` and `ubuntu`, then `docker exec -d p1 sleep 300` and the same in `p2` |
| `m1`, `m2`, `m3` | `docker run -dit` with `alpine sh`, `alpine:3.24 sh` and `busybox sh`, then `sleep 300` and `tail -f /dev/null` through `docker exec -d` |
| `m4` | `docker run -d alpine sh -c 'echo a; sleep 300'`, then the same with `'sleep 300; echo a'` |
| `n1`, `n2` | `docker run -d` with `ubuntu sh -c 'sleep 300'` and `ubuntu:24.04 sh -c 'sleep 300'`, then `sleep 300`, `bash -c 'sleep 300; true'` and `tail -f /dev/null` through `docker exec -d` |
| `n3` | `docker run -d alpine sleep 300`, then the same with `ubuntu` |
| `w1`, `w2` | `docker run -d` with `alpine` and `ubuntu`, and `sh -c 'sleep 300; echo aaa…'` |
| `pg2`, `pg18` | `postgres:17-alpine` and `postgres`, after a first start, and once more after a second start |
| `c1`, `c2` | `redis:alpine` and `redis` |
| `nonet` | `docker run -d --network none alpine sleep 1000` |

What to know when reading them:

- **Process IDs.** The main process is always 1. Docker's own start-up work uses the next few: the first program after the start is 7, whether `docker exec` or the main shell starts it. Every `docker exec` uses about 5 more behind its program, so the next one is about 6 further on. A shell gives each program it starts the next number, also each side of a pipe. A command built into the shell, such as `cd`, gets none.
- **`sh -c`.** BusyBox `sh` and bash become the last command of the line and keep their process ID. Ubuntu's `sh` waits for that one too.
- **`ps` in BusyBox** ignores every option it does not know and lists all processes. `ps` in Ubuntu and Debian lists only processes of the same user on the same terminal, unless an option such as `aux` asks for more. In a terminal both cut a line at its width, here 160 columns.
- **A pipe with `ps`.** Both sides start at the same moment, so `ps aux | grep sleep` found the `grep` the second time and not the first, and `ps | cat` caught `cat` before it had its full name.
- **`top`.** Alpine and postgres 17 show the memory in use (`RSS`); `nginx:alpine`, `redis:alpine` and `alpine:3.24` show the reserved memory (`VSZ`). The busiest process comes first, and then the largest. Ubuntu sorts equal ones by process ID. `top` in Ubuntu without a terminal and without `-b` prints nothing and ends with 1.
- **Changing values.** Process IDs, CPU shares, memory, load, times, the number after `eth0@if` and the MAC address change on every run.
- **`ip`** exists in the BusyBox images only. It has the same MAC address as `docker inspect`.
- **Control codes** are written as `^[` for escape and `^M` for a return without a new line. `^[[6n` is the shell asking the terminal where its cursor is.

<!-- Processes of each image -->

## `docker exec boxp ps`

```text
PID   USER     TIME  COMMAND
    1 root      0:00 /bin/sh
    6 root      0:00 ps
[exit 0]
```

## `docker exec busyp ps`

```text
PID   USER     TIME  COMMAND
    1 root      0:00 sh
    7 root      0:00 ps
[exit 0]
```

## `docker exec webp ps`

```text
PID   USER     TIME  COMMAND
    1 root      0:00 nginx: master process nginx -g daemon off;
   30 nginx     0:00 nginx: worker process
   31 nginx     0:00 nginx: worker process
   32 root      0:00 ps
[exit 0]
```

## `docker exec slp ps`

```text
PID   USER     TIME  COMMAND
    1 root      0:00 sleep 1000
    7 root      0:00 ps
[exit 0]
```

## `docker exec ubp ps`

```text
    PID TTY          TIME CMD
      7 ?        00:00:00 ps
[exit 0]
```

## `docker exec ubo ps`

```text
    PID TTY          TIME CMD
      9 ?        00:00:00 ps
[exit 0]
```

## `docker exec boxp ps`

```text
PID   USER     TIME  COMMAND
    1 root      0:00 /bin/sh
   13 root      0:00 ps
[exit 0]
```

## `docker exec boxp ps aux`

```text
PID   USER     TIME  COMMAND
    1 root      0:00 /bin/sh
   19 root      0:00 ps aux
[exit 0]
```

## `docker exec boxp ps -ef`

```text
PID   USER     TIME  COMMAND
    1 root      0:00 /bin/sh
   26 root      0:00 ps -ef
[exit 0]
```

## `docker exec boxp ps -o pid,comm`

```text
PID   COMMAND
    1 sh
   33 ps
[exit 0]
```

## `docker exec boxp ps -e`

```text
PID   USER     TIME  COMMAND
    1 root      0:00 /bin/sh
   40 root      0:00 ps -e
[exit 0]
```

## `docker exec boxp ps nosuch`

```text
PID   USER     TIME  COMMAND
    1 root      0:00 /bin/sh
   46 root      0:00 ps nosuch
[exit 0]
```

## `docker exec boxp ps --help`

```text
BusyBox v1.38.0 (2026-12-01 09:52:13 UTC) multi-call binary.

Usage: ps [-o COL1,COL2=HEADER] [-T]

Show list of processes

	-o COL1,COL2=HEADER	Select columns for display
	-T			Show threads
[exit 0]
```

## `docker exec -u nobody boxp ps`

```text
PID   USER     TIME  COMMAND
    1 root      0:00 /bin/sh
   58 nobody    0:00 ps
[exit 0]
```

## `docker exec ubp ps aux`

```text
USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND
root           1  2.5  0.1   4776  4320 pts/0    Ss+  17:45   0:00 /bin/bash
root          12 88.0  0.1   6760  4096 ?        Rs   17:45   0:00 ps aux
[exit 0]
```

## `docker exec ubp ps -ef`

```text
UID          PID    PPID  C STIME TTY          TIME CMD
root           1       0  2 17:45 pts/0    00:00:00 /bin/bash
root          18       0 92 17:45 ?        00:00:00 ps -ef
[exit 0]
```

## `docker exec ubp ps -e`

```text
    PID TTY          TIME CMD
      1 pts/0    00:00:00 bash
     24 ?        00:00:00 ps
[exit 0]
```

## `docker exec ubp ps ax`

```text
    PID TTY      STAT   TIME COMMAND
      1 pts/0    Ss+    0:00 /bin/bash
     31 ?        Rs     0:00 ps ax
[exit 0]
```

## `docker exec ubo ps aux`

```text
USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND
root           1  1.6  0.1   4596  3968 pts/0    Ss+  17:45   0:00 /bin/bash
root          14 94.7  0.1   7900  4008 ?        Rs   17:45   0:00 ps aux
[exit 0]
```

## `docker exec ubo ps -ef`

```text
UID          PID    PPID  C STIME TTY          TIME CMD
root           1       0  1 17:45 pts/0    00:00:00 /bin/bash
root          20       0 83 17:45 ?        00:00:00 ps -ef
[exit 0]
```

## `docker exec ubo ps -e`

```text
    PID TTY          TIME CMD
      1 pts/0    00:00:00 bash
     26 ?        00:00:00 ps
[exit 0]
```

## `docker exec ubo ps ax`

```text
    PID TTY      STAT   TIME COMMAND
      1 pts/0    Ss+    0:00 /bin/bash
     32 ?        Rs     0:00 ps ax
[exit 0]
```

## `docker exec boxp top -b -n 1`

```text
Mem: 3416944K used, 34960K free, 32052K shrd, 113564K buff, 2380236K cached
CPU:  35% usr  35% sys   0% nic   0% idle   0% io   0% irq  28% sirq
Load average: 4.55 4.44 3.87 14/423 68
  PID  PPID USER     STAT   RSS %RSS CPU %CPU COMMAND
   63     0 root     R      888   0%   1   0% top -b -n 1
    1     0 root     S      824   0%   0   0% /bin/sh
[exit 0]
```

## `docker exec busyp top -b -n 1`

```text
Mem: 3412016K used, 39888K free, 32052K shrd, 113712K buff, 2375796K cached
CPU: 25.0% usr 43.7% sys  0.0% nic 12.5% idle  0.0% io  0.0% irq 18.7% sirq
Load average: 4.55 4.44 3.87 10/424 18
  PID  PPID USER     STAT   RSS %RSS CPU %CPU COMMAND
   13     0 root     R     2524  0.0   1  0.0 top -b -n 1
    1     0 root     S     2040  0.0   0  0.0 sh
[exit 0]
```

## `docker exec webp top -b -n 1`

```text
Mem: 3420432K used, 31472K free, 32052K shrd, 113804K buff, 2364136K cached
CPU:  38% usr  44% sys   0% nic   5% idle   5% io   0% irq   5% sirq
Load average: 4.55 4.44 3.87 12/423 43
  PID  PPID USER     STAT   VSZ %VSZ CPU %CPU COMMAND
   31     1 nginx    S    10936   0%   0   0% nginx: worker process
   30     1 nginx    S    10936   0%   1   0% nginx: worker process
    1     0 root     S    10472   0%   0   0% nginx: master process nginx -g daemon off;
   38     0 root     R     1648   0%   1   0% top -b -n 1
[exit 0]
```

## `docker exec ubp top -b -n 1`

```text
top - 17:45:33 up 16:51,  0 users,  load average: 4.82, 4.50, 3.90
Tasks:   2 total,   1 running,   1 sleeping,   0 stopped,   0 zombie
%Cpu(s): 17.6 us, 64.7 sy,  0.0 ni,  0.0 id,  0.0 wa,  0.0 hi, 17.6 si,  0.0 st 
MiB Mem :   3371.0 total,     33.4 free,    915.8 used,   2541.3 buff/cache     
MiB Swap:   1024.0 total,   1023.5 free,      0.5 used.   2455.2 avail Mem 

    PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND
      1 root      20   0    4776   4320   3732 S   0.0   0.1   0:00.49 bash
     37 root      20   0    7592   5196   3220 R   0.0   0.2   0:00.42 top
[exit 0]
```

## `docker exec ubo top -b -n 1`

```text
top - 17:45:35 up 16:51,  0 user,  load average: 4.82, 4.50, 3.90
Tasks:   2 total,   1 running,   1 sleeping,   0 stopped,   0 zombie
%Cpu(s): 35.7 us, 35.7 sy,  0.0 ni,  3.6 id, 14.3 wa,  0.0 hi, 10.7 si,  0.0 st 
MiB Mem :   3371.0 total,     33.7 free,    917.3 used,   2539.5 buff/cache     
MiB Swap:   1024.0 total,   1023.5 free,      0.5 used.   2453.7 avail Mem 

    PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND
      1 root      20   0    4596   3968   3380 S   0.0   0.1   0:00.30 bash
     38 root      20   0    8728   5092   3036 R   0.0   0.1   0:00.46 top
[exit 0]
```

## `docker exec boxp top -n 1`

```text
^[[HMem: 3416764K used, 35140K free, 32052K shrd, 113872K buff, 2352416K cached^[[K
CPU:  55% usr  27% sys   0% nic   5% idle   0% io   0% irq  11% sirq^[[K
Load average: 4.82 4.50 3.90 4/423 74^[[K
^[[7m  PID  PPID USER     STAT   RSS %RSS CPU %CPU COMMAND^[[m^[[K
   69     0 root     R      916   0%   1   0% top -n 1^[[K
    1     0 root     S      824   0%   0   0% /bin/sh^[[K^[[J
[exit 0]
```

## `docker exec ubp top`

```text
(no output)
[exit 1]
```

## `docker exec -it ubp ps aux`

```text
USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND
root           1  1.3  0.1   4776  4320 pts/0    Ss+  17:45   0:00 /bin/bash
root          49 72.3  0.1   6760  4096 pts/1    Rs+  17:45   0:00 ps aux
[exit 0]
```

## `docker exec -it webp ps aux`

```text
PID   USER     TIME  COMMAND
    1 root      0:00 nginx: master process nginx -g daemon off;
   30 nginx     0:00 nginx: worker process
   31 nginx     0:00 nginx: worker process
   44 root      0:00 ps aux
[exit 0]
```

## `docker exec -it boxp top`

```text
^[[HMem: 3402432K used, 49472K free, 32040K shrd, 113992K buff, 2338920K cached^[[K
CPU:  29% usr  41% sys   0% nic  11% idle   0% io   0% irq  17% sirq^[[K
Load average: 5.41 4.63 3.95 4/423 80^[[K
^[[7m  PID  PPID USER     STAT   RSS %RSS CPU %CPU COMMAND^[[m^[[K
   75     0 root     R      916   0%   0   0% top^[[K
    1     0 root     S      824   0%   0   0% /bin/sh^[[K^[[J^M
[exit 0]
```

## `docker exec -it boxp top -b -n 1`

```text
Mem: 3404120K used, 47784K free, 32052K shrd, 114116K buff, 2351536K cached
CPU:  47% usr  36% sys   0% nic   5% idle   0% io   0% irq  10% sirq
Load average: 5.41 4.63 3.95 11/427 86
  PID  PPID USER     STAT   RSS %RSS CPU %CPU COMMAND
   81     0 root     R      916   0%   1   0% top -b -n 1
    1     0 root     S      824   0%   0   0% /bin/sh
[exit 0]
```

## `docker exec -it ubp top`

```text
^[[?1h^[=^[[?25l^[[H^[[2J^[(B^[[mtop - 17:45:47 up 16:51,  0 users,  load average: 5.77, 4.72, 3.98^[(B^[[m^[[39;49m^[(B^[[m^[[39;49m^[[K
Tasks:^[(B^[[m^[[39;49m^[[1m   2 ^[(B^[[m^[[39;49mtotal,^[(B^[[m^[[39;49m^[[1m   1 ^[(B^[[m^[[39;49mrunning,^[(B^[[m^[[39;49m^[[1m   1 ^[(B^[[m^[[39;49msleeping,^[(B^[[m^[[39;49m^[[1m   0 ^[(B^[[m^[[39;49mstopped,^[(B^[[m^[[39;49m^[[1m   0 ^[(B^[[m^[[39;49mzombie^[(B^[[m^[[39;49m^[(B^[[m^[[39;49m^[[K
%Cpu(s):^[(B^[[m^[[39;49m^[[1m 27.8 ^[(B^[[m^[[39;49mus,^[(B^[[m^[[39;49m^[[1m 61.1 ^[(B^[[m^[[39;49msy,^[(B^[[m^[[39;49m^[[1m  0.0 ^[(B^[[m^[[39;49mni,^[(B^[[m^[[39;49m^[[1m  5.6 ^[(B^[[m^[[39;49mid,^[(B^[[m^[[39;49m^[[1m  0.0 ^[(B^[[m^[[39;49mwa,^[(B^[[m^[[39;49m^[[1m  0.0 ^[(B^[[m^[[39;49mhi,^[(B^[[m^[[39;49m^[[1m  5.6 ^[(B^[[m^[[39;49msi,^[(B^[[m^[[39;49m^[[1m  0.0 ^[(B^[[m^[[39;49mst^[(B^[[m^[[39;49m^[(B^[[m ^[(B^[[m^[[39;49m^[(B^[[m^[[39;49m^[[K
MiB Mem :^[(B^[[m^[[39;49m^[[1m   3371.0 ^[(B^[[m^[[39;49mtotal,^[(B^[[m^[[39;49m^[[1m     31.7 ^[(B^[[m^[[39;49mfree,^[(B^[[m^[[39;49m^[[1m    915.0 ^[(B^[[m^[[39;49mused,^[(B^[[m^[[39;49m^[[1m   2543.9 ^[(B^[[m^[[39;49mbuff/cache^[(B^[[m^[[39;49m^[(B^[[m ^[(B^[[m^[[39;49m^[(B^[[m    ^[(B^[[m^[[39;49m^[(B^[[m^[[39;49m^[[K
MiB Swap:^[(B^[[m^[[39;49m^[[1m   1024.0 ^[(B^[[m^[[39;49mtotal,^[(B^[[m^[[39;49m^[[1m   1023.5 ^[(B^[[m^[[39;49mfree,^[(B^[[m^[[39;49m^[[1m      0.5 ^[(B^[[m^[[39;49mused.^[(B^[[m^[[39;49m^[[1m   2456.0 ^[(B^[[m^[[39;49mavail Mem ^[(B^[[m^[[39;49m^[(B^[[m^[[39;49m^[[K
^[[K
^[[7m    PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND                                                                                  ^[(B^[[m^[[39;49m^[[K
^[(B^[[m      1 root      20   0    4776   4320   3732 S   0.0   0.1   0:00.49 bash                                                                                     ^[(B^[[m^[[39;49m^[[K
^[(B^[[m^[[1m     55 root      20   0    7724   5352   3300 R   0.0   0.2   0:00.23 top                                                                                      ^[(B^[[m^[[39;49m^[[K
^[[J^[[?1l^[>^[[41;1H
^[[?12l^[[?25h^[[K
[exit 0]
```

## `docker exec -it ubp top -b -n 1`

```text
top - 17:45:50 up 16:51,  0 users,  load average: 5.77, 4.72, 3.98
Tasks:   2 total,   1 running,   1 sleeping,   0 stopped,   0 zombie
%Cpu(s): 28.6 us, 52.4 sy,  0.0 ni,  0.0 id,  0.0 wa,  0.0 hi, 19.0 si,  0.0 st 
MiB Mem :   3371.0 total,     35.8 free,    909.6 used,   2545.1 buff/cache     
MiB Swap:   1024.0 total,   1023.5 free,      0.5 used.   2461.4 avail Mem 

    PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND
     61 root      20   0    7592   5188   3208 R   6.7   0.2   0:00.40 top
      1 root      20   0    4776   4320   3732 S   0.0   0.1   0:00.49 bash
[exit 0]
```

## `docker exec -it boxp sh`

```text
/ # ^[[6nps
PID   USER     TIME  COMMAND
    1 root      0:00 /bin/sh
   87 root      0:00 sh
   93 root      0:00 ps
/ # ^[[6nps
PID   USER     TIME  COMMAND
    1 root      0:00 /bin/sh
   87 root      0:00 sh
   94 root      0:00 ps
/ # ^[[6nls /nosuch
ls: /nosuch: No such file or directory
/ # ^[[6ncd /tmp
/tmp # ^[[6nps
PID   USER     TIME  COMMAND
    1 root      0:00 /bin/sh
   87 root      0:00 sh
   96 root      0:00 ps
/tmp # ^[[6necho hi | cat
hi
/tmp # ^[[6nps
PID   USER     TIME  COMMAND
    1 root      0:00 /bin/sh
   87 root      0:00 sh
   99 root      0:00 ps
/tmp # ^[[6nexit
[exit 0]
```

## `docker exec -it ubp bash`

```text
^[[?2004h^[]0;root@4af7d7e3c7d8: /^Groot@4af7d7e3c7d8:/# ps
^[[?2004l^M    PID TTY          TIME CMD
     67 pts/1    00:00:00 bash
     74 pts/1    00:00:00 ps
^[[?2004h^[]0;root@4af7d7e3c7d8: /^Groot@4af7d7e3c7d8:/# ps
^[[?2004l^M    PID TTY          TIME CMD
     67 pts/1    00:00:00 bash
     75 pts/1    00:00:00 ps
^[[?2004h^[]0;root@4af7d7e3c7d8: /^Groot@4af7d7e3c7d8:/# ps aux
^[[?2004l^MUSER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND
root           1  0.8  0.1   4776  4320 pts/0    Ss+  17:45   0:00 /bin/bash
root          67 22.8  0.1   4776  4200 pts/1    Ss   17:45   0:00 bash
root          76 50.0  0.1   6760  4100 pts/1    R+   17:45   0:00 ps aux
^[[?2004h^[]0;root@4af7d7e3c7d8: /^Groot@4af7d7e3c7d8:/# cd /tmp
^[[?2004l^M^[[?2004h^[]0;root@4af7d7e3c7d8: /tmp^Groot@4af7d7e3c7d8:/tmp# ps -ef
^[[?2004l^MUID          PID    PPID  C STIME TTY          TIME CMD
root           1       0  0 17:45 pts/0    00:00:00 /bin/bash
root          67       0 17 17:45 pts/1    00:00:00 bash
root          77      67 50 17:46 pts/1    00:00:00 ps -ef
^[[?2004h^[]0;root@4af7d7e3c7d8: /tmp^Groot@4af7d7e3c7d8:/tmp# exit
^[[?2004l^Mexit
[exit 0]
```

## `docker exec boxp ps`

```text
PID   USER     TIME  COMMAND
    1 root      0:00 /bin/sh
  100 root      0:00 ps
[exit 0]
```

## `docker exec ubp ps`

```text
    PID TTY          TIME CMD
     78 ?        00:00:00 ps
[exit 0]
```

<!-- Background programs, shells and process IDs -->

## `docker exec p1 ps`

```text
PID   USER     TIME  COMMAND
    1 root      0:00 /bin/sh
    8 root      0:00 sleep 300
   14 root      0:00 ps
[exit 0]
```

## `docker exec p2 ps -e`

```text
    PID TTY          TIME CMD
      1 pts/0    00:00:00 bash
      9 ?        00:00:00 sleep
     15 ?        00:00:00 ps
[exit 0]
```

## `docker exec p2 ps aux`

```text
USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND
root           1  7.7  0.1   4776  4328 pts/0    Ss+  19:04   0:00 /bin/bash
root           9  4.9  0.2  17652  8132 ?        Ss   19:04   0:00 sleep 300
root          20  112  0.1   6760  4184 ?        Rs   19:04   0:00 ps aux
[exit 0]
```

## `docker top p1`

```text
PID                 USER                TIME                COMMAND
50097               root                0:00                /bin/sh
50191               root                0:00                sleep 300
[exit 0]
```

## `docker exec p1 sh -c 'ps; ps'`

```text
PID   USER     TIME  COMMAND
    1 root      0:00 /bin/sh
    8 root      0:00 sleep 300
   20 root      0:00 sh -c ps; ps
   26 root      0:00 ps
PID   USER     TIME  COMMAND
    1 root      0:00 /bin/sh
    8 root      0:00 sleep 300
   20 root      0:00 ps
[exit 0]
```

## `docker exec p1 sh -c ps`

```text
PID   USER     TIME  COMMAND
    1 root      0:00 /bin/sh
    8 root      0:00 sleep 300
   27 root      0:00 ps
[exit 0]
```

## `docker exec p1 sh -c 'echo a; ps'`

```text
a
PID   USER     TIME  COMMAND
    1 root      0:00 /bin/sh
    8 root      0:00 sleep 300
   33 root      0:00 ps
[exit 0]
```

## `docker exec p2 bash -c 'ps -ef; ps -ef'`

```text
UID          PID    PPID  C STIME TTY          TIME CMD
root           1       0  5 19:04 pts/0    00:00:00 /bin/bash
root           9       0  2 19:04 ?        00:00:00 sleep 300
root          26       0 72 19:04 ?        00:00:00 bash -c ps -ef; ps -ef
root          31      26 99 19:04 ?        00:00:00 ps -ef
UID          PID    PPID  C STIME TTY          TIME CMD
root           1       0  5 19:04 pts/0    00:00:00 /bin/bash
root           9       0  2 19:04 ?        00:00:00 sleep 300
root          26       0 74 19:04 ?        00:00:00 ps -ef
[exit 0]
```

## `docker exec p2 sh -c 'ps -ef'`

```text
UID          PID    PPID  C STIME TTY          TIME CMD
root           1       0  5 19:04 pts/0    00:00:00 /bin/bash
root           9       0  2 19:04 ?        00:00:00 sleep 300
root          32       0 85 19:04 ?        00:00:00 sh -c ps -ef
root          38      32  0 19:04 ?        00:00:00 ps -ef
[exit 0]
```

## `docker run --rm alpine ps`

```text
PID   USER     TIME  COMMAND
    1 root      0:00 ps
[exit 0]
```

## `docker run --rm ubuntu ps`

```text
    PID TTY          TIME CMD
      1 ?        00:00:00 ps
[exit 0]
```

## `docker run --rm ubuntu ps aux`

```text
USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND
root           1 50.0  0.1   6760  3984 ?        Rs   19:04   0:00 ps aux
[exit 0]
```

## `docker run --rm ubuntu ps -ef`

```text
UID          PID    PPID  C STIME TTY          TIME CMD
root           1       0 52 19:04 ?        00:00:00 ps -ef
[exit 0]
```

## `docker run -it --name p3 alpine`

```text
/ # ^[[6nps
PID   USER     TIME  COMMAND
    1 root      0:00 /bin/sh
    7 root      0:00 ps
/ # ^[[6nps | cat
PID   USER     TIME  COMMAND
    1 root      0:00 /bin/sh
    8 root      0:00 ps
    9 root      0:00 [cat]
/ # ^[[6ntop -b -n 1
Mem: 3150540K used, 301364K free, 32052K shrd, 204060K buff, 2041820K cached
CPU:   0% usr   0% sys   0% nic 100% idle   0% io   0% irq   0% sirq
Load average: 1.34 0.51 0.61 1/384 10
  PID  PPID USER     STAT   RSS %RSS CPU %CPU COMMAND
    1     0 root     S      932   0%   1   0% /bin/sh
   10     1 root     R      900   0%   1   0% top -b -n 1
/ # ^[[6nexit
[exit 0]
```

## `docker run -it --name p4 ubuntu`

```text
^[[?2004h^[]0;root@365fbf80b110: /^Groot@365fbf80b110:/# ps
^[[?2004l^M    PID TTY          TIME CMD
      1 pts/0    00:00:00 bash
      8 pts/0    00:00:00 ps
^[[?2004h^[]0;root@365fbf80b110: /^Groot@365fbf80b110:/# ps aux
^[[?2004l^MUSER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND
root           1 11.4  0.1   4776  4340 pts/0    Ss   19:05   0:00 /bin/bash
root           9  100  0.1   6760  4068 pts/0    R+   19:05   0:00 ps aux
^[[?2004h^[]0;root@365fbf80b110: /^Groot@365fbf80b110:/# ps -ef | cat
^[[?2004l^MUID          PID    PPID  C STIME TTY          TIME CMD
root           1       0  8 19:05 pts/0    00:00:00 /bin/bash
root          10       1  0 19:05 pts/0    00:00:00 ps -ef
root          11       1 50 19:05 pts/0    00:00:00 cat
^[[?2004h^[]0;root@365fbf80b110: /^Groot@365fbf80b110:/# exit
^[[?2004l^Mexit
[exit 0]
```

## `docker run -it --name p5 ubuntu sh`

```text
# ps
    PID TTY          TIME CMD
      1 pts/0    00:00:00 sh
      7 pts/0    00:00:00 ps
# exit
[exit 0]
```

## `docker exec p2 ps -o pid,comm`

```text
    PID COMMAND
      9 sleep
     39 ps
[exit 0]
```

## `docker exec p2 ps nosuch`

```text
error: unknown user-defined format specifier "such"

Usage:
 ps [options]

 Try 'ps --help <simple|list|output|threads|misc|all>'
  or 'ps --help <s|l|o|t|m|a>'
 for additional help text.

For more details see ps(1).
[exit 1]
```

## `docker exec p2 top -n 1`

```text
(no output)
[exit 1]
```

## `docker exec p2 top -bn1`

```text
top - 19:05:14 up 18:07,  0 users,  load average: 1.69, 0.60, 0.64
Tasks:   3 total,   1 running,   2 sleeping,   0 stopped,   0 zombie
%Cpu(s):  0.0 us,  9.1 sy,  0.0 ni, 86.4 id,  4.5 wa,  0.0 hi,  0.0 si,  0.0 st 
MiB Mem :   3371.0 total,    288.4 free,    855.1 used,   2347.0 buff/cache     
MiB Swap:   1024.0 total,   1023.4 free,      0.6 used.   2515.9 avail Mem 

    PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND
      1 root      20   0    4776   4328   3740 S   0.0   0.1   0:00.38 bash
      9 root      20   0   17652   8132   6872 S   0.0   0.2   0:00.13 sleep
     58 root      20   0    7592   5288   3308 R   0.0   0.2   0:00.36 top
[exit 0]
```

<!-- Memory figures, and pipes with ps -->

## `docker exec m1 top -b -n 1`

```text
Mem: 3164036K used, 287868K free, 32052K shrd, 204896K buff, 2041756K cached
CPU:   5% usr   5% sys   0% nic  89% idle   0% io   0% irq   0% sirq
Load average: 1.20 0.67 0.66 1/375 24
  PID  PPID USER     STAT   RSS %RSS CPU %CPU COMMAND
   19     0 root     R      932   0%   1   0% top -b -n 1
    1     0 root     S      924   0%   0   0% sh
    8     0 root     S      892   0%   0   0% sleep 300
   14     0 root     S      864   0%   0   0% tail -f /dev/null
[exit 0]
```

## `docker exec m1 sh -c 'top -b -n 1; true'`

```text
Mem: 3167684K used, 284220K free, 32056K shrd, 204904K buff, 2041752K cached
CPU:  20% usr  35% sys   0% nic  45% idle   0% io   0% irq   0% sirq
Load average: 1.20 0.67 0.66 4/383 31
  PID  PPID USER     STAT   RSS %RSS CPU %CPU COMMAND
   31    25 root     R      932   0%   0   0% top -b -n 1
    1     0 root     S      924   0%   0   0% sh
   25     0 root     S      924   0%   0   0% sh -c top -b -n 1; true
    8     0 root     S      892   0%   0   0% sleep 300
   14     0 root     S      864   0%   0   0% tail -f /dev/null
[exit 0]
```

## `docker exec m2 top -b -n 1`

```text
Mem: 3170884K used, 281020K free, 32060K shrd, 205344K buff, 2043624K cached
CPU:  10% usr   5% sys   0% nic  80% idle   5% io   0% irq   0% sirq
Load average: 1.50 0.75 0.68 1/377 25
  PID  PPID USER     STAT   VSZ %VSZ CPU %CPU COMMAND
    1     0 root     S     1748   0%   1   0% sh
   20     0 root     R     1648   0%   0   0% top -b -n 1
   13     0 root     S     1640   0%   1   0% tail -f /dev/null
    7     0 root     S     1636   0%   1   0% sleep 300
[exit 0]
```

## `docker exec m2 sh -c 'top -b -n 1; true'`

```text
Mem: 3174116K used, 277788K free, 32060K shrd, 205352K buff, 2043624K cached
CPU:   0% usr   5% sys   0% nic  95% idle   0% io   0% irq   0% sirq
Load average: 1.50 0.75 0.68 1/379 32
  PID  PPID USER     STAT   VSZ %VSZ CPU %CPU COMMAND
    1     0 root     S     1748   0%   1   0% sh
   26     0 root     S     1652   0%   1   0% sh -c top -b -n 1; true
   32    26 root     R     1648   0%   1   0% top -b -n 1
   13     0 root     S     1640   0%   1   0% tail -f /dev/null
    7     0 root     S     1636   0%   1   0% sleep 300
[exit 0]
```

## `docker exec m3 top -b -n 1`

```text
Mem: 3175688K used, 276216K free, 32060K shrd, 205776K buff, 2044624K cached
CPU:  5.0% usr  0.0% sys  0.0% nic 95.0% idle  0.0% io  0.0% irq  0.0% sirq
Load average: 1.78 0.82 0.70 1/380 26
  PID  PPID USER     STAT   RSS %RSS CPU %CPU COMMAND
    1     0 root     S     2564  0.0   0  0.0 sh
   21     0 root     R     2556  0.0   0  0.0 top -b -n 1
    7     0 root     S     2236  0.0   1  0.0 sleep 300
   15     0 root     S     2000  0.0   0  0.0 tail -f /dev/null
[exit 0]
```

## `docker exec m3 sh -c 'top -b -n 1; true'`

```text
Mem: 3175688K used, 276216K free, 32060K shrd, 205784K buff, 2044624K cached
CPU:  0.0% usr  5.0% sys  0.0% nic 95.0% idle  0.0% io  0.0% irq  0.0% sirq
Load average: 1.78 0.82 0.70 1/381 33
  PID  PPID USER     STAT   RSS %RSS CPU %CPU COMMAND
    1     0 root     S     2564  0.0   0  0.0 sh
   33    27 root     R     2548  0.0   0  0.0 top -b -n 1
   27     0 root     S     2296  0.0   1  0.0 sh -c top -b -n 1; true
    7     0 root     S     2236  0.0   1  0.0 sleep 300
   15     0 root     S     2000  0.0   0  0.0 tail -f /dev/null
[exit 0]
```

## `docker exec m4 ps`

```text
PID   USER     TIME  COMMAND
    1 root      0:00 sleep 300
    7 root      0:00 ps
[exit 0]
```

## `docker top m4`

```text
PID                 USER                TIME                COMMAND
52443               root                0:00                sleep 300
[exit 0]
```

## `docker exec m4 ps`

```text
PID   USER     TIME  COMMAND
    1 root      0:00 sh -c sleep 300; echo a
    7 root      0:00 sleep 300
    8 root      0:00 ps
[exit 0]
```

## `docker top m4`

```text
PID                 USER                TIME                COMMAND
52693               root                0:00                sh -c sleep 300; echo a
52709               root                0:00                sleep 300
[exit 0]
```

## `docker exec n1 ps aux`

```text
USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND
root           1  7.8  0.0   2888  1936 ?        Ss   19:06   0:00 sh -c sleep 300
root           7  0.3  0.2  17652  8012 ?        S    19:06   0:00 sleep 300
root           8  6.1  0.2  17652  8152 ?        Ss   19:06   0:00 sleep 300
root          13  8.5  0.1   4512  3696 ?        Ss   19:06   0:00 bash -c sleep 300; true
root          20  0.0  0.2  17652  7984 ?        S    19:06   0:00 sleep 300
root          21 20.0  0.2  85392  8148 ?        Ssl  19:06   0:00 tail -f /dev/null
root          27 82.6  0.1   6760  4180 ?        Rs   19:06   0:00 ps aux
[exit 0]
```

## `docker exec n1 top -b -n 1`

```text
top - 19:06:44 up 18:08,  0 users,  load average: 1.20, 0.67, 0.66
Tasks:   7 total,   1 running,   6 sleeping,   0 stopped,   0 zombie
%Cpu(s): 26.3 us, 36.8 sy,  0.0 ni, 36.8 id,  0.0 wa,  0.0 hi,  0.0 si,  0.0 st 
MiB Mem :   3371.0 total,    276.6 free,    866.6 used,   2347.4 buff/cache     
MiB Swap:   1024.0 total,   1023.4 free,      0.6 used.   2504.4 avail Mem 

    PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND
      1 root      20   0    2888   1936   1824 S   0.0   0.1   0:00.27 sh
      7 root      20   0   17652   8012   6748 S   0.0   0.2   0:00.01 sleep
      8 root      20   0   17652   8152   6884 S   0.0   0.2   0:00.16 sleep
     13 root      20   0    4512   3696   3448 S   0.0   0.1   0:00.18 bash
     20 root      20   0   17652   7984   6716 S   0.0   0.2   0:00.00 sleep
     21 root      20   0   85392   8148   6752 S   0.0   0.2   0:00.34 tail
     33 root      20   0    7592   5288   3312 R   0.0   0.2   0:00.21 top
[exit 0]
```

## `docker exec n2 ps aux`

```text
USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND
root           1  7.1  0.0   2808  1940 ?        Ss   19:06   0:00 sh -c sleep 300
root           8  0.0  0.0   2704  1668 ?        S    19:06   0:00 sleep 300
root           9  6.2  0.0   2704  1632 ?        Ss   19:06   0:00 sleep 300
root          15  8.4  0.0   4332  3340 ?        Ss   19:06   0:00 bash -c sleep 300; true
root          21  0.0  0.0   2704  1660 ?        S    19:06   0:00 sleep 300
root          22 10.2  0.0   2736  1676 ?        Ss   19:06   0:00 tail -f /dev/null
root          27 95.2  0.1   7900  4144 ?        Rs   19:06   0:00 ps aux
[exit 0]
```

## `docker exec n2 top -b -n 1`

```text
top - 19:06:50 up 18:08,  0 user,  load average: 1.50, 0.75, 0.68
Tasks:   7 total,   1 running,   6 sleeping,   0 stopped,   0 zombie
%Cpu(s): 30.0 us, 25.0 sy,  0.0 ni, 35.0 id, 10.0 wa,  0.0 hi,  0.0 si,  0.0 st 
MiB Mem :   3371.0 total,    271.0 free,    870.0 used,   2349.6 buff/cache     
MiB Swap:   1024.0 total,   1023.4 free,      0.6 used.   2501.0 avail Mem 

    PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND
      1 root      20   0    2808   1940   1840 S   0.0   0.1   0:00.23 sh
      8 root      20   0    2704   1668   1568 S   0.0   0.0   0:00.00 sleep
      9 root      20   0    2704   1632   1536 S   0.0   0.0   0:00.16 sleep
     15 root      20   0    4332   3340   3096 S   0.0   0.1   0:00.19 bash
     21 root      20   0    2704   1660   1568 S   0.0   0.0   0:00.00 sleep
     22 root      20   0    2736   1676   1572 S   0.0   0.0   0:00.18 tail
     33 root      20   0    8728   5336   3276 R   0.0   0.2   0:00.17 top
[exit 0]
```

## `docker exec -it n3 sh`

```text
/ # ^[[6nps aux | grep sleep
    1 root      0:00 sleep 300
/ # ^[[6nps aux | grep sleep
    1 root      0:00 sleep 300
   16 root      0:00 grep sleep
/ # ^[[6nps | wc -l
5
/ # ^[[6nexit
[exit 0]
```

## `docker exec -it n3 bash`

```text
^[[?2004h^[]0;root@b248a43ddad4: /^Groot@b248a43ddad4:/# ps aux | grep sleep
^[[?2004l^Mroot           1 14.0  0.2  17652  7896 ?        Ss   19:06   0:00 ^[[01;31m^[[Ksleep^[[m^[[K 300
root          14  0.0  0.0   3692  2080 pts/0    S+   19:06   0:00 grep --color=auto ^[[01;31m^[[Ksleep^[[m^[[K
^[[?2004h^[]0;root@b248a43ddad4: /^Groot@b248a43ddad4:/# ps aux | grep sleep
^[[?2004l^Mroot           1 10.0  0.2  17652  7896 ?        Ss   19:06   0:00 ^[[01;31m^[[Ksleep^[[m^[[K 300
root          16  0.0  0.0   3692  2076 pts/0    S+   19:06   0:00 grep --color=auto ^[[01;31m^[[Ksleep^[[m^[[K
^[[?2004h^[]0;root@b248a43ddad4: /^Groot@b248a43ddad4:/# ps -ef | wc -l
^[[?2004l^M5
^[[?2004h^[]0;root@b248a43ddad4: /^Groot@b248a43ddad4:/# exit
^[[?2004l^Mexit
[exit 0]
```

<!-- Long command lines -->

## `docker exec w1 ps aux`

```text
PID   USER     TIME  COMMAND
    1 root      0:00 sh -c sleep 300; echo aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
    8 root      0:00 sleep 300
    9 root      0:00 ps aux
[exit 0]
```

## `docker exec w1 top -b -n 1`

```text
Mem: 3139880K used, 312024K free, 32068K shrd, 206744K buff, 2044544K cached
CPU:   0% usr  10% sys   0% nic  90% idle   0% io   0% irq   0% sirq
Load average: 0.22 0.45 0.57 3/358 21
  PID  PPID USER     STAT   RSS %RSS CPU %CPU COMMAND
    1     0 root     S      920   0%   1   0% sh -c sleep 300; echo aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
   15     0 root     R      920   0%   0   0% top -b -n 1
    8     1 root     S      820   0%   0   0% sleep 300
[exit 0]
```

## `docker exec -it w1 ps aux`

```text
PID   USER     TIME  COMMAND
    1 root      0:00 sh -c sleep 300; echo aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
    8 root      0:00 sleep 300
   22 root      0:00 ps aux
[exit 0]
```

## `docker exec -it w1 top -b -n 1`

```text
Mem: 3144416K used, 307488K free, 32068K shrd, 206764K buff, 2044544K cached
CPU:   5% usr   5% sys   0% nic  89% idle   0% io   0% irq   0% sirq
Load average: 0.22 0.45 0.57 1/359 33
  PID  PPID USER     STAT   RSS %RSS CPU %CPU COMMAND
   28     0 root     R      932   0%   0   0% top -b -n 1
    1     0 root     S      920   0%   1   0% sh -c sleep 300; echo aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
    8     1 root     S      820   0%   0   0% sleep 300
[exit 0]
```

## `docker top w1`

```text
PID                 USER                TIME                COMMAND
52888               root                0:00                sh -c sleep 300; echo aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
52904               root                0:00                sleep 300
[exit 0]
```

## `docker exec w2 ps aux`

```text
USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND
root           1 21.1  0.0   2888  2140 ?        Ss   19:10   0:00 sh -c sleep 300; echo aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
root           7  0.0  0.2  17652  8068 ?        S    19:10   0:00 sleep 300
root           8  100  0.1   6760  4108 ?        Rs   19:10   0:00 ps aux
[exit 0]
```

## `docker exec w2 top -b -n 1`

```text
top - 19:10:52 up 18:12,  0 users,  load average: 0.22, 0.45, 0.57
Tasks:   3 total,   1 running,   2 sleeping,   0 stopped,   0 zombie
%Cpu(s):  0.0 us,  8.7 sy,  0.0 ni, 91.3 id,  0.0 wa,  0.0 hi,  0.0 si,  0.0 st 
MiB Mem :   3371.0 total,    299.9 free,    838.6 used,   2352.1 buff/cache     
MiB Swap:   1024.0 total,   1023.4 free,      0.6 used.   2532.4 avail Mem 

    PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND
      1 root      20   0    2888   2140   2028 S   0.0   0.1   0:00.11 sh
      7 root      20   0   17652   8068   6808 S   0.0   0.2   0:00.00 sleep
     15 root      20   0    7592   5208   3232 R   0.0   0.2   0:00.18 top
[exit 0]
```

## `docker exec -it w2 ps aux`

```text
USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND
root           1  8.8  0.0   2888  2140 ?        Ss   19:10   0:00 sh -c sleep 300; echo aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
root           7  0.0  0.2  17652  8068 ?        S    19:10   0:00 sleep 300
root          22  100  0.1   6760  4180 pts/0    Rs+  19:10   0:00 ps aux
[exit 0]
```

## `docker exec -it w2 top -b -n 1`

```text
top - 19:10:53 up 18:12,  0 users,  load average: 0.22, 0.45, 0.57
Tasks:   3 total,   1 running,   2 sleeping,   0 stopped,   0 zombie
%Cpu(s): 42.1 us, 31.6 sy,  0.0 ni, 26.3 id,  0.0 wa,  0.0 hi,  0.0 si,  0.0 st 
MiB Mem :   3371.0 total,    298.2 free,    840.3 used,   2352.1 buff/cache     
MiB Swap:   1024.0 total,   1023.4 free,      0.6 used.   2530.7 avail Mem 

    PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND
      1 root      20   0    2888   2140   2028 S   0.0   0.1   0:00.11 sh
      7 root      20   0   17652   8068   6808 S   0.0   0.2   0:00.00 sleep
     27 root      20   0    7592   5292   3312 R   0.0   0.2   0:00.18 top
[exit 0]
```

## `docker top w2`

```text
PID                 USER                TIME                COMMAND
53115               root                0:00                sh -c sleep 300; echo aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
53130               root                0:00                sleep 300
[exit 0]
```

<!-- postgres and redis -->

## `docker exec pg2 psql -U postgres -c 'select 1'`

```text
 ?column? 
----------
        1
(1 row)
[exit 0]
```

## `docker exec pg2 psql -U postgres -c 'select version()'`

```text
                                         version                                          
------------------------------------------------------------------------------------------
 PostgreSQL 17.12 on x86_64-pc-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit
(1 row)
[exit 0]
```

## `docker exec pg2 ps`

```text
PID   USER     TIME  COMMAND
    1 postgres  0:00 postgres
   53 postgres  0:00 postgres: checkpointer 
   54 postgres  0:00 postgres: background writer 
   56 postgres  0:00 postgres: walwriter 
   57 postgres  0:00 postgres: autovacuum launcher 
   58 postgres  0:00 postgres: logical replication launcher 
   74 root      0:00 ps
[exit 0]
```

## `docker exec pg2 ps aux`

```text
PID   USER     TIME  COMMAND
    1 postgres  0:00 postgres
   53 postgres  0:00 postgres: checkpointer 
   54 postgres  0:00 postgres: background writer 
   56 postgres  0:00 postgres: walwriter 
   57 postgres  0:00 postgres: autovacuum launcher 
   58 postgres  0:00 postgres: logical replication launcher 
   81 root      0:00 ps aux
[exit 0]
```

## `docker exec pg2 ps -ef`

```text
PID   USER     TIME  COMMAND
    1 postgres  0:00 postgres
   53 postgres  0:00 postgres: checkpointer 
   54 postgres  0:00 postgres: background writer 
   56 postgres  0:00 postgres: walwriter 
   57 postgres  0:00 postgres: autovacuum launcher 
   58 postgres  0:00 postgres: logical replication launcher 
   87 root      0:00 ps -ef
[exit 0]
```

## `docker exec pg2 top -b -n 1`

```text
Mem: 3417380K used, 34524K free, 45008K shrd, 129504K buff, 2380268K cached
CPU:  10% usr  10% sys   0% nic  80% idle   0% io   0% irq   0% sirq
Load average: 1.48 4.11 4.09 2/371 98
  PID  PPID USER     STAT   RSS %RSS CPU %CPU COMMAND
    1     0 postgres S    27440   1%   1   0% postgres
   57     1 postgres S     7740   0%   1   0% postgres: autovacuum launcher 
   58     1 postgres S     6948   0%   0   0% postgres: logical replication launcher 
   53     1 postgres S     5136   0%   1   0% postgres: checkpointer 
   54     1 postgres S     5100   0%   0   0% postgres: background writer 
   56     1 postgres S     4700   0%   0   0% postgres: walwriter 
   93     0 root     R      952   0%   1   0% top -b -n 1
[exit 0]
```

## `docker exec pg2 ip addr`

```text
1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN qlen 1000
    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00
    inet 127.0.0.1/8 scope host lo
       valid_lft forever preferred_lft forever
    inet6 ::1/128 scope host 
       valid_lft forever preferred_lft forever
2: eth0@if161: <BROADCAST,MULTICAST,UP,LOWER_UP,M-DOWN> mtu 1500 qdisc noqueue state UP 
    link/ether 8a:e1:43:e7:eb:17 brd ff:ff:ff:ff:ff:ff
    inet 172.18.0.2/16 brd 172.18.255.255 scope global eth0
       valid_lft forever preferred_lft forever
[exit 0]
```

## `docker top pg2`

```text
PID                 USER                TIME                COMMAND
9542                70                  0:00                postgres
9686                70                  0:00                postgres: checkpointer
9687                70                  0:00                postgres: background writer
9689                70                  0:00                postgres: walwriter
9690                70                  0:00                postgres: autovacuum launcher
9691                70                  0:00                postgres: logical replication launcher
[exit 0]
```

## `docker stop pg2`

```text
pg2
[exit 0]
```

## `docker exec pg2 ps`

```text
PID   USER     TIME  COMMAND
    1 postgres  0:00 postgres
   27 postgres  0:00 postgres: checkpointer 
   28 postgres  0:00 postgres: background writer 
   30 postgres  0:00 postgres: walwriter 
   31 postgres  0:00 postgres: autovacuum launcher 
   32 postgres  0:00 postgres: logical replication launcher 
   33 root      0:00 ps
[exit 0]
```

## `docker exec pg18 psql -U postgres -c 'select 1'`

```text
 ?column? 
----------
        1
(1 row)
[exit 0]
```

## `docker exec pg18 psql -U postgres -c 'select version()'`

```text
                                                      version                                                       
--------------------------------------------------------------------------------------------------------------------
 PostgreSQL 19.0 (Debian 19.0-2.pgdg13+1) on x86_64-pc-linux-gnu, compiled by gcc (Debian 14.2.0-19) 14.2.0, 64-bit
(1 row)
[exit 0]
```

## `docker exec pg18 ps`

```text
    PID TTY          TIME CMD
     87 ?        00:00:00 ps
[exit 0]
```

## `docker exec pg18 ps aux`

```text
USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND
postgres       1  2.5  1.0 228288 36112 ?        Ss   17:51   0:00 postgres
postgres      66  0.1  0.2 228288  7584 ?        Ss   17:51   0:00 postgres: io worker 0
postgres      67  0.0  0.2 228288  7016 ?        Ss   17:51   0:00 postgres: io worker 1
postgres      68  0.0  0.1 228420  6452 ?        Ss   17:51   0:00 postgres: checkpointer 
postgres      69  0.0  0.1 228288  6544 ?        Ss   17:51   0:00 postgres: background writer 
postgres      71  0.0  0.1 228288  6528 ?        Ss   17:51   0:00 postgres: walwriter 
postgres      72  0.0  0.2 229884 10092 ?        Ss   17:51   0:00 postgres: autovacuum launcher 
postgres      73  0.0  0.2 229884  9060 ?        Ss   17:51   0:00 postgres: logical replication launcher 
root          94  100  0.1   9404  4252 ?        Rs   17:52   0:00 ps aux
[exit 0]
```

## `docker exec pg18 ps -ef`

```text
UID          PID    PPID  C STIME TTY          TIME CMD
postgres       1       0  2 17:51 ?        00:00:00 postgres
postgres      66       1  0 17:51 ?        00:00:00 postgres: io worker 0
postgres      67       1  0 17:51 ?        00:00:00 postgres: io worker 1
postgres      68       1  0 17:51 ?        00:00:00 postgres: checkpointer 
postgres      69       1  0 17:51 ?        00:00:00 postgres: background writer 
postgres      71       1  0 17:51 ?        00:00:00 postgres: walwriter 
postgres      72       1  0 17:51 ?        00:00:00 postgres: autovacuum launcher 
postgres      73       1  0 17:51 ?        00:00:00 postgres: logical replication launcher 
root         100       0 85 17:52 ?        00:00:00 ps -ef
[exit 0]
```

## `docker exec pg18 top -b -n 1`

```text
top - 17:52:03 up 16:57,  0 users,  load average: 1.47, 3.89, 4.01
Tasks:   9 total,   1 running,   8 sleeping,   0 stopped,   0 zombie
%Cpu(s):  0.0 us, 13.0 sy,  0.0 ni, 73.9 id,  8.7 wa,  0.0 hi,  4.3 si,  0.0 st 
MiB Mem :   3371.0 total,     30.0 free,    871.7 used,   2608.2 buff/cache     
MiB Swap:   1024.0 total,   1023.5 free,      0.5 used.   2499.3 avail Mem 

    PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND
    106 root      20   0   10452   5480   3416 R   9.1   0.2   0:00.30 top
      1 postgres  20   0  228288  36112  33808 S   0.0   1.0   0:00.40 postgres
     66 postgres  20   0  228288   7584   5244 S   0.0   0.2   0:00.01 postgres
     67 postgres  20   0  228288   7016   4676 S   0.0   0.2   0:00.00 postgres
     68 postgres  20   0  228420   6452   4108 S   0.0   0.2   0:00.00 postgres
     69 postgres  20   0  228288   6544   4216 S   0.0   0.2   0:00.00 postgres
     71 postgres  20   0  228288   6528   4192 S   0.0   0.2   0:00.00 postgres
     72 postgres  20   0  229884  10092   7488 S   0.0   0.3   0:00.00 postgres
     73 postgres  20   0  229884   9060   6464 S   0.0   0.3   0:00.00 postgres
[exit 0]
```

## `docker exec pg18 ip addr`

```text
OCI runtime exec failed: exec failed: unable to start container process: exec: "ip": executable file not found in $PATH
[exit 127]
```

## `docker top pg18`

```text
PID                 USER                TIME                COMMAND
10322               999                 0:00                postgres
10507               999                 0:00                postgres: io worker 0
10508               999                 0:00                postgres: io worker 1
10509               999                 0:00                postgres: checkpointer
10510               999                 0:00                postgres: background writer
10512               999                 0:00                postgres: walwriter
10513               999                 0:00                postgres: autovacuum launcher
10514               999                 0:00                postgres: logical replication launcher
[exit 0]
```

## `docker stop pg18`

```text
pg18
[exit 0]
```

## `docker exec pg18 ps`

```text
    PID TTY          TIME CMD
     33 ?        00:00:00 ps
[exit 0]
```

## `docker exec c1 ps`

```text
PID   USER     TIME  COMMAND
    1 redis     0:00 redis-server *:6379
   34 root      0:00 ps
[exit 0]
```

## `docker exec c1 top -b -n 1`

```text
Mem: 3415120K used, 36784K free, 32040K shrd, 144800K buff, 2230224K cached
CPU:  40% usr  10% sys   0% nic  40% idle   5% io   0% irq   5% sirq
Load average: 2.20 2.21 2.89 4/404 45
  PID  PPID USER     STAT   VSZ %VSZ CPU %CPU COMMAND
    1     0 redis    S    71044   2%   1   5% redis-server *:6379
   40     0 root     R     1644   0%   0   0% top -b -n 1
[exit 0]
```

## `docker exec c2 ps`

```text
OCI runtime exec failed: exec failed: unable to start container process: exec: "ps": executable file not found in $PATH
[exit 127]
```

## `docker exec c2 top -b -n 1`

```text
OCI runtime exec failed: exec failed: unable to start container process: exec: "top": executable file not found in $PATH
[exit 127]
```

<!-- The network from inside -->

## `docker exec boxp ip addr`

```text
1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN qlen 1000
    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00
    inet 127.0.0.1/8 scope host lo
       valid_lft forever preferred_lft forever
    inet6 ::1/128 scope host 
       valid_lft forever preferred_lft forever
2: eth0@if10: <BROADCAST,MULTICAST,UP,LOWER_UP,M-DOWN> mtu 1500 qdisc noqueue state UP 
    link/ether 32:4d:14:56:03:6e brd ff:ff:ff:ff:ff:ff
    inet 172.18.0.2/16 brd 172.18.255.255 scope global eth0
       valid_lft forever preferred_lft forever
[exit 0]
```

## `docker exec boxp ip a`

```text
1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN qlen 1000
    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00
    inet 127.0.0.1/8 scope host lo
       valid_lft forever preferred_lft forever
    inet6 ::1/128 scope host 
       valid_lft forever preferred_lft forever
2: eth0@if10: <BROADCAST,MULTICAST,UP,LOWER_UP,M-DOWN> mtu 1500 qdisc noqueue state UP 
    link/ether 32:4d:14:56:03:6e brd ff:ff:ff:ff:ff:ff
    inet 172.18.0.2/16 brd 172.18.255.255 scope global eth0
       valid_lft forever preferred_lft forever
[exit 0]
```

## `docker exec boxp ip addr show eth0`

```text
2: eth0@if10: <BROADCAST,MULTICAST,UP,LOWER_UP,M-DOWN> mtu 1500 qdisc noqueue state UP 
    link/ether 32:4d:14:56:03:6e brd ff:ff:ff:ff:ff:ff
    inet 172.18.0.2/16 brd 172.18.255.255 scope global eth0
       valid_lft forever preferred_lft forever
[exit 0]
```

## `docker exec boxp ip route`

```text
default via 172.18.0.1 dev eth0 
172.18.0.0/16 dev eth0 scope link  src 172.18.0.2 
[exit 0]
```

## `docker exec boxp ip link`

```text
1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN qlen 1000
    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00
2: eth0@if10: <BROADCAST,MULTICAST,UP,LOWER_UP,M-DOWN> mtu 1500 qdisc noqueue state UP 
    link/ether 32:4d:14:56:03:6e brd ff:ff:ff:ff:ff:ff
[exit 0]
```

## `docker exec boxp ip -4 addr`

```text
1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN qlen 1000
    inet 127.0.0.1/8 scope host lo
       valid_lft forever preferred_lft forever
2: eth0@if10: <BROADCAST,MULTICAST,UP,LOWER_UP,M-DOWN> mtu 1500 qdisc noqueue state UP 
    inet 172.18.0.2/16 brd 172.18.255.255 scope global eth0
       valid_lft forever preferred_lft forever
[exit 0]
```

## `docker exec boxp ip neigh`

```text
(no output)
[exit 0]
```

## `docker exec boxp ip`

```text
BusyBox v1.38.0 (2026-12-01 09:52:13 UTC) multi-call binary.

Usage: ip [OPTIONS] address|route|link|tunnel|neigh|rule [ARGS]

OPTIONS := -f[amily] inet|inet6|link | -o[neline]

ip addr add|del IFADDR dev IFACE | show|flush [dev IFACE] [to PREFIX]
ip route list|flush|add|del|change|append|replace|test ROUTE
ip link set IFACE [up|down] [arp on|off] [multicast on|off]
	[promisc on|off] [mtu NUM] [name NAME] [qlen NUM] [address MAC]
	[master IFACE | nomaster] [netns PID]
ip tunnel add|change|del|show [NAME]
	[mode ipip|gre|sit] [remote ADDR] [local ADDR] [ttl TTL]
ip neigh show|flush [to PREFIX] [dev DEV] [nud STATE]
ip rule [list] | add|del SELECTOR ACTION
[exit 1]
```

## `docker exec boxp ip nosuch`

```text
BusyBox v1.38.0 (2026-12-01 09:52:13 UTC) multi-call binary.

Usage: ip [OPTIONS] address|route|link|tunnel|neigh|rule [ARGS]

OPTIONS := -f[amily] inet|inet6|link | -o[neline]

ip addr add|del IFADDR dev IFACE | show|flush [dev IFACE] [to PREFIX]
ip route list|flush|add|del|change|append|replace|test ROUTE
ip link set IFACE [up|down] [arp on|off] [multicast on|off]
	[promisc on|off] [mtu NUM] [name NAME] [qlen NUM] [address MAC]
	[master IFACE | nomaster] [netns PID]
ip tunnel add|change|del|show [NAME]
	[mode ipip|gre|sit] [remote ADDR] [local ADDR] [ttl TTL]
ip neigh show|flush [to PREFIX] [dev DEV] [nud STATE]
ip rule [list] | add|del SELECTOR ACTION
[exit 1]
```

## `docker exec busyp ip addr`

```text
1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue qlen 1000
    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00
    inet 127.0.0.1/8 scope host lo
       valid_lft forever preferred_lft forever
    inet6 ::1/128 scope host 
       valid_lft forever preferred_lft forever
2: eth0@if11: <BROADCAST,MULTICAST,UP,LOWER_UP,M-DOWN> mtu 1500 qdisc noqueue 
    link/ether d6:8f:27:66:52:10 brd ff:ff:ff:ff:ff:ff
    inet 172.18.0.3/16 brd 172.18.255.255 scope global eth0
       valid_lft forever preferred_lft forever
[exit 0]
```

## `docker exec busyp ip a`

```text
1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue qlen 1000
    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00
    inet 127.0.0.1/8 scope host lo
       valid_lft forever preferred_lft forever
    inet6 ::1/128 scope host 
       valid_lft forever preferred_lft forever
2: eth0@if11: <BROADCAST,MULTICAST,UP,LOWER_UP,M-DOWN> mtu 1500 qdisc noqueue 
    link/ether d6:8f:27:66:52:10 brd ff:ff:ff:ff:ff:ff
    inet 172.18.0.3/16 brd 172.18.255.255 scope global eth0
       valid_lft forever preferred_lft forever
[exit 0]
```

## `docker exec busyp ip addr show eth0`

```text
2: eth0@if11: <BROADCAST,MULTICAST,UP,LOWER_UP,M-DOWN> mtu 1500 qdisc noqueue 
    link/ether d6:8f:27:66:52:10 brd ff:ff:ff:ff:ff:ff
    inet 172.18.0.3/16 brd 172.18.255.255 scope global eth0
       valid_lft forever preferred_lft forever
[exit 0]
```

## `docker exec busyp ip route`

```text
default via 172.18.0.1 dev eth0 
172.18.0.0/16 dev eth0 scope link  src 172.18.0.3 
[exit 0]
```

## `docker exec busyp ip link`

```text
1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue qlen 1000
    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00
2: eth0@if11: <BROADCAST,MULTICAST,UP,LOWER_UP,M-DOWN> mtu 1500 qdisc noqueue 
    link/ether d6:8f:27:66:52:10 brd ff:ff:ff:ff:ff:ff
[exit 0]
```

## `docker exec busyp ip -4 addr`

```text
1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue qlen 1000
    inet 127.0.0.1/8 scope host lo
       valid_lft forever preferred_lft forever
2: eth0@if11: <BROADCAST,MULTICAST,UP,LOWER_UP,M-DOWN> mtu 1500 qdisc noqueue 
    inet 172.18.0.3/16 brd 172.18.255.255 scope global eth0
       valid_lft forever preferred_lft forever
[exit 0]
```

## `docker exec busyp ip neigh`

```text
(no output)
[exit 0]
```

## `docker exec busyp ip`

```text
BusyBox v1.38.0 (2026-05-13 02:21:49 UTC) multi-call binary.

Usage: ip [OPTIONS] address|route|link|tunnel|neigh|rule [ARGS]

OPTIONS := -f[amily] inet|inet6|link | -o[neline]

ip addr add|del IFADDR dev IFACE | show|flush [dev IFACE] [to PREFIX]
ip route list|flush|add|del|change|append|replace|test ROUTE
ip link set IFACE [up|down] [arp on|off] [multicast on|off]
	[promisc on|off] [mtu NUM] [name NAME] [qlen NUM] [address MAC]
	[master IFACE | nomaster] [netns PID] [type TYPE ARGS]
ip tunnel add|change|del|show [NAME]
	[mode ipip|gre|sit] [remote ADDR] [local ADDR] [ttl TTL]
ip neigh show|flush [to PREFIX] [dev DEV] [nud STATE]
ip rule [list] | add|del SELECTOR ACTION
[exit 1]
```

## `docker exec busyp ip nosuch`

```text
BusyBox v1.38.0 (2026-05-13 02:21:49 UTC) multi-call binary.

Usage: ip [OPTIONS] address|route|link|tunnel|neigh|rule [ARGS]

OPTIONS := -f[amily] inet|inet6|link | -o[neline]

ip addr add|del IFADDR dev IFACE | show|flush [dev IFACE] [to PREFIX]
ip route list|flush|add|del|change|append|replace|test ROUTE
ip link set IFACE [up|down] [arp on|off] [multicast on|off]
	[promisc on|off] [mtu NUM] [name NAME] [qlen NUM] [address MAC]
	[master IFACE | nomaster] [netns PID] [type TYPE ARGS]
ip tunnel add|change|del|show [NAME]
	[mode ipip|gre|sit] [remote ADDR] [local ADDR] [ttl TTL]
ip neigh show|flush [to PREFIX] [dev DEV] [nud STATE]
ip rule [list] | add|del SELECTOR ACTION
[exit 1]
```

## `docker exec webp ip addr`

```text
1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN qlen 1000
    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00
    inet 127.0.0.1/8 scope host lo
       valid_lft forever preferred_lft forever
    inet6 ::1/128 scope host 
       valid_lft forever preferred_lft forever
2: eth0@if14: <BROADCAST,MULTICAST,UP,LOWER_UP,M-DOWN> mtu 1500 qdisc noqueue state UP 
    link/ether 1e:de:66:61:58:fb brd ff:ff:ff:ff:ff:ff
    inet 172.18.0.6/16 brd 172.18.255.255 scope global eth0
       valid_lft forever preferred_lft forever
[exit 0]
```

## `docker exec webp ip a`

```text
1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN qlen 1000
    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00
    inet 127.0.0.1/8 scope host lo
       valid_lft forever preferred_lft forever
    inet6 ::1/128 scope host 
       valid_lft forever preferred_lft forever
2: eth0@if14: <BROADCAST,MULTICAST,UP,LOWER_UP,M-DOWN> mtu 1500 qdisc noqueue state UP 
    link/ether 1e:de:66:61:58:fb brd ff:ff:ff:ff:ff:ff
    inet 172.18.0.6/16 brd 172.18.255.255 scope global eth0
       valid_lft forever preferred_lft forever
[exit 0]
```

## `docker exec webp ip addr show eth0`

```text
2: eth0@if14: <BROADCAST,MULTICAST,UP,LOWER_UP,M-DOWN> mtu 1500 qdisc noqueue state UP 
    link/ether 1e:de:66:61:58:fb brd ff:ff:ff:ff:ff:ff
    inet 172.18.0.6/16 brd 172.18.255.255 scope global eth0
       valid_lft forever preferred_lft forever
[exit 0]
```

## `docker exec webp ip route`

```text
default via 172.18.0.1 dev eth0 
172.18.0.0/16 dev eth0 scope link  src 172.18.0.6 
[exit 0]
```

## `docker exec webp ip link`

```text
1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN qlen 1000
    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00
2: eth0@if14: <BROADCAST,MULTICAST,UP,LOWER_UP,M-DOWN> mtu 1500 qdisc noqueue state UP 
    link/ether 1e:de:66:61:58:fb brd ff:ff:ff:ff:ff:ff
[exit 0]
```

## `docker exec webp ip -4 addr`

```text
1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN qlen 1000
    inet 127.0.0.1/8 scope host lo
       valid_lft forever preferred_lft forever
2: eth0@if14: <BROADCAST,MULTICAST,UP,LOWER_UP,M-DOWN> mtu 1500 qdisc noqueue state UP 
    inet 172.18.0.6/16 brd 172.18.255.255 scope global eth0
       valid_lft forever preferred_lft forever
[exit 0]
```

## `docker exec webp ip neigh`

```text
(no output)
[exit 0]
```

## `docker exec webp ip`

```text
BusyBox v1.37.0 (2026-01-10 15:38:28 UTC) multi-call binary.

Usage: ip [OPTIONS] address|route|link|tunnel|neigh|rule [ARGS]

OPTIONS := -f[amily] inet|inet6|link | -o[neline]

ip addr add|del IFADDR dev IFACE | show|flush [dev IFACE] [to PREFIX]
ip route list|flush|add|del|change|append|replace|test ROUTE
ip link set IFACE [up|down] [arp on|off] [multicast on|off]
	[promisc on|off] [mtu NUM] [name NAME] [qlen NUM] [address MAC]
	[master IFACE | nomaster] [netns PID]
ip tunnel add|change|del|show [NAME]
	[mode ipip|gre|sit] [remote ADDR] [local ADDR] [ttl TTL]
ip neigh show|flush [to PREFIX] [dev DEV] [nud STATE]
ip rule [list] | add|del SELECTOR ACTION
[exit 1]
```

## `docker exec webp ip nosuch`

```text
BusyBox v1.37.0 (2026-01-10 15:38:28 UTC) multi-call binary.

Usage: ip [OPTIONS] address|route|link|tunnel|neigh|rule [ARGS]

OPTIONS := -f[amily] inet|inet6|link | -o[neline]

ip addr add|del IFADDR dev IFACE | show|flush [dev IFACE] [to PREFIX]
ip route list|flush|add|del|change|append|replace|test ROUTE
ip link set IFACE [up|down] [arp on|off] [multicast on|off]
	[promisc on|off] [mtu NUM] [name NAME] [qlen NUM] [address MAC]
	[master IFACE | nomaster] [netns PID]
ip tunnel add|change|del|show [NAME]
	[mode ipip|gre|sit] [remote ADDR] [local ADDR] [ttl TTL]
ip neigh show|flush [to PREFIX] [dev DEV] [nud STATE]
ip rule [list] | add|del SELECTOR ACTION
[exit 1]
```

## `docker exec ubp ip addr`

```text
OCI runtime exec failed: exec failed: unable to start container process: exec: "ip": executable file not found in $PATH
[exit 127]
```

## `docker exec ubo ip addr`

```text
OCI runtime exec failed: exec failed: unable to start container process: exec: "ip": executable file not found in $PATH
[exit 127]
```

## `docker exec boxp ip a s`

```text
1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN qlen 1000
    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00
    inet 127.0.0.1/8 scope host lo
       valid_lft forever preferred_lft forever
    inet6 ::1/128 scope host 
       valid_lft forever preferred_lft forever
2: eth0@if10: <BROADCAST,MULTICAST,UP,LOWER_UP,M-DOWN> mtu 1500 qdisc noqueue state UP 
    link/ether 32:4d:14:56:03:6e brd ff:ff:ff:ff:ff:ff
    inet 172.18.0.2/16 brd 172.18.255.255 scope global eth0
       valid_lft forever preferred_lft forever
[exit 0]
```

## `docker exec boxp ip r`

```text
default via 172.18.0.1 dev eth0 
172.18.0.0/16 dev eth0 scope link  src 172.18.0.2 
[exit 0]
```

## `docker exec boxp ip addr show nosuch`

```text
ip: can't find device 'nosuch'
[exit 1]
```

## `docker exec boxp ip addr show dev eth0`

```text
2: eth0@if10: <BROADCAST,MULTICAST,UP,LOWER_UP,M-DOWN> mtu 1500 qdisc noqueue state UP 
    link/ether 32:4d:14:56:03:6e brd ff:ff:ff:ff:ff:ff
    inet 172.18.0.2/16 brd 172.18.255.255 scope global eth0
       valid_lft forever preferred_lft forever
[exit 0]
```

## `docker exec boxp ip link show eth0`

```text
2: eth0@if10: <BROADCAST,MULTICAST,UP,LOWER_UP,M-DOWN> mtu 1500 qdisc noqueue state UP 
    link/ether 32:4d:14:56:03:6e brd ff:ff:ff:ff:ff:ff
[exit 0]
```

## `docker exec boxp ip -o addr`

```text
1: lo    inet 127.0.0.1/8 scope host lo\       valid_lft forever preferred_lft forever
1: lo    inet6 ::1/128 scope host \       valid_lft forever preferred_lft forever
2: eth0    inet 172.18.0.2/16 brd 172.18.255.255 scope global eth0\       valid_lft forever preferred_lft forever
[exit 0]
```

## `docker exec boxp ip route show`

```text
default via 172.18.0.1 dev eth0 
172.18.0.0/16 dev eth0 scope link  src 172.18.0.2 
[exit 0]
```

## `docker exec boxp ip --help`

```text
BusyBox v1.38.0 (2026-12-01 09:52:13 UTC) multi-call binary.

Usage: ip [OPTIONS] address|route|link|tunnel|neigh|rule [ARGS]

OPTIONS := -f[amily] inet|inet6|link | -o[neline]

ip addr add|del IFADDR dev IFACE | show|flush [dev IFACE] [to PREFIX]
ip route list|flush|add|del|change|append|replace|test ROUTE
ip link set IFACE [up|down] [arp on|off] [multicast on|off]
	[promisc on|off] [mtu NUM] [name NAME] [qlen NUM] [address MAC]
	[master IFACE | nomaster] [netns PID]
ip tunnel add|change|del|show [NAME]
	[mode ipip|gre|sit] [remote ADDR] [local ADDR] [ttl TTL]
ip neigh show|flush [to PREFIX] [dev DEV] [nud STATE]
ip rule [list] | add|del SELECTOR ACTION
[exit 0]
```

## `docker exec -it boxp ip addr`

```text
1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN qlen 1000
    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00
    inet 127.0.0.1/8 scope host lo
       valid_lft forever preferred_lft forever
    inet6 ::1/128 scope host 
       valid_lft forever preferred_lft forever
2: eth0@if10: <BROADCAST,MULTICAST,UP,LOWER_UP,M-DOWN> mtu 1500 qdisc noqueue state UP 
    link/ether 32:4d:14:56:03:6e brd ff:ff:ff:ff:ff:ff
    inet 172.18.0.2/16 brd 172.18.255.255 scope global eth0
       valid_lft forever preferred_lft forever
[exit 0]
```

## `docker inspect --format '{{.Name}} {{.NetworkSettings.Networks.bridge.IPAddress}} {{.NetworkSettings.Networks.bridge.MacAddress}}' boxp busyp webp`

```text
/boxp 172.18.0.2 32:4d:14:56:03:6e
/busyp 172.18.0.3 d6:8f:27:66:52:10
/webp 172.18.0.6 1e:de:66:61:58:fb
[exit 0]
```

## `docker exec boxp ip addr`

```text
1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN qlen 1000
    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00
    inet 127.0.0.1/8 scope host lo
       valid_lft forever preferred_lft forever
    inet6 ::1/128 scope host 
       valid_lft forever preferred_lft forever
2: eth0@if10: <BROADCAST,MULTICAST,UP,LOWER_UP,M-DOWN> mtu 1500 qdisc noqueue state UP 
    link/ether 32:4d:14:56:03:6e brd ff:ff:ff:ff:ff:ff
    inet 172.18.0.2/16 brd 172.18.255.255 scope global eth0
       valid_lft forever preferred_lft forever
3: eth1@if17: <BROADCAST,MULTICAST,UP,LOWER_UP,M-DOWN> mtu 1500 qdisc noqueue state UP 
    link/ether ca:2b:3a:bf:47:f7 brd ff:ff:ff:ff:ff:ff
    inet 172.19.0.2/16 brd 172.19.255.255 scope global eth1
       valid_lft forever preferred_lft forever
[exit 0]
```

## `docker exec boxp ip route`

```text
default via 172.18.0.1 dev eth0 
172.18.0.0/16 dev eth0 scope link  src 172.18.0.2 
172.19.0.0/16 dev eth1 scope link  src 172.19.0.2 
[exit 0]
```

## `docker exec nonet ip addr`

```text
1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN qlen 1000
    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00
    inet 127.0.0.1/8 scope host lo
       valid_lft forever preferred_lft forever
    inet6 ::1/128 scope host 
       valid_lft forever preferred_lft forever
[exit 0]
```

## `docker exec nonet ip route`

```text
(no output)
[exit 0]
```
