# Real output: container tools

Recorded on 2026-12-28 from Docker client and engine 29.10.2, running in an isolated `docker:29.10.2-dind` container with 2 CPUs and 3.292GiB of memory, with colors removed. The catalogue images were pulled by tag, and each one had the same ID as in [07-images.md](07-images.md). Each block shows the command, exactly what it printed, and its exit code in square brackets. Trailing blank lines are not kept.

The blocks cover `docker diff`, `docker top`, `docker stats`, `docker port`, `docker cp` and `docker update` for every catalogue image and their errors, and the files nginx writes into its container when it starts.

Things to know before copying:

- As in [08-containers.md](08-containers.md), this engine has IPv6 turned on, so published ports show an extra `[::]` line. The simulated host has no IPv6.
- This engine's own `ps` is BusyBox's, so `docker top` prints `PID USER TIME COMMAND`. A host with the GNU `ps`, as in [01-images-containers-volumes-networks.md](01-images-containers-volumes-networks.md), prints `UID PID PPID C STIME TTY TIME CMD`. nginx starts one worker for each of this engine's 2 CPUs.
- `docker diff web` was run twice in a row: the same lines come back in a different order. Docker does not sort them.
- `docker cp` prints its `Successfully copied` line only in a terminal. The first group of `docker cp` blocks ran without one and printed nothing; the blocks at the end of the file ran in a terminal. The transferred size is the size of the tar archive: 512 bytes for each header, each file's data rounded up to 512 bytes, and 1024 bytes at the end. A copy from the host into a container also shows the total size of the files; a copy of a folder out of a container shows only the transferred size.
- `docker cp web:/etc/hostname -`, which writes a tar archive to the screen, was left out because the archive is binary.
- The files in the current folder were made before the `docker cp` blocks: `one` holds 1 byte, `f511`, `f512`, `f513` and `f3000` hold that many zero bytes, and the folder `d` holds `a.txt` (6 bytes) and `sub/b.bin` (700 bytes).

## `docker run -d --name web -p 8080:80 nginx:alpine`

```text
11d1f2a4c3006611ec7c1073d345b3f1727fb1b765cdf53d9df8ca7d8d4de28c
[exit 0]
```

## `docker exec web cat /etc/nginx/conf.d/default.conf`

```text
server {
    listen       80;
    listen  [::]:80;
    server_name  localhost;

    #access_log  /var/log/nginx/host.access.log  main;

    location / {
        root   /usr/share/nginx/html;
        index  index.html index.htm;
    }

    #error_page  404              /404.html;

    # redirect server error pages to the static page /50x.html
    #
    error_page   500 502 503 504  /50x.html;
    location = /50x.html {
        root   /usr/share/nginx/html;
    }

    # proxy the PHP scripts to Apache listening on 127.0.0.1:80
    #
    #location ~ \.php$ {
    #    proxy_pass   http://127.0.0.1;
    #}

    # pass the PHP scripts to FastCGI server listening on 127.0.0.1:9000
    #
    #location ~ \.php$ {
    #    root           html;
    #    fastcgi_pass   127.0.0.1:9000;
    #    fastcgi_index  index.php;
    #    fastcgi_param  SCRIPT_FILENAME  /scripts$fastcgi_script_name;
    #    include        fastcgi_params;
    #}

    # deny access to .htaccess files, if Apache's document root
    # concurs with nginx's one
    #
    #location ~ /\.ht {
    #    deny  all;
    #}
}
[exit 0]
```

## `docker exec web ls -la /var/cache/nginx /run`

```text
/run:
total 16
drwxr-xr-x    1 root     root          4096 Dec 28 18:05 .
drwxr-xr-x    1 root     root          4096 Dec 28 18:05 ..
drwxr-xr-x    2 root     root          4096 Nov  5 09:19 lock
-rw-r--r--    1 root     root             2 Dec 28 18:05 nginx.pid

/var/cache/nginx:
total 32
drwxr-xr-x    1 root     root          4096 Dec 28 18:05 .
drwxr-xr-x    1 root     root          4096 Dec  9 21:18 ..
drwx------    2 nginx    root          4096 Dec 28 18:05 client_temp
drwx------    2 nginx    root          4096 Dec 28 18:05 fastcgi_temp
drwx------    2 nginx    root          4096 Dec 28 18:05 proxy_temp
drwx------    2 nginx    root          4096 Dec 28 18:05 scgi_temp
drwx------    2 nginx    root          4096 Dec 28 18:05 uwsgi_temp
[exit 0]
```

## `docker exec web cat /run/nginx.pid`

```text
1
[exit 0]
```

## `docker exec web stat -c '%A|%U|%G|%s|%Y|%h|%n' /var/cache/nginx /var/cache/nginx/client_temp /var/cache/nginx/fastcgi_temp /var/cache/nginx/proxy_temp /var/cache/nginx/scgi_temp /var/cache/nginx/uwsgi_temp /run /run/nginx.pid /etc/nginx/conf.d /etc/nginx/conf.d/default.conf`

```text
drwxr-xr-x|root|root|4096|1798481154|1|/var/cache/nginx
drwx------|nginx|root|4096|1798481154|2|/var/cache/nginx/client_temp
drwx------|nginx|root|4096|1798481154|2|/var/cache/nginx/fastcgi_temp
drwx------|nginx|root|4096|1798481154|2|/var/cache/nginx/proxy_temp
drwx------|nginx|root|4096|1798481154|2|/var/cache/nginx/scgi_temp
drwx------|nginx|root|4096|1798481154|2|/var/cache/nginx/uwsgi_temp
drwxr-xr-x|root|root|4096|1798481154|1|/run
-rw-r--r--|root|root|2|1798481154|1|/run/nginx.pid
drwxr-xr-x|root|root|4096|1798481154|1|/etc/nginx/conf.d
-rw-r--r--|root|root|1093|1798481154|1|/etc/nginx/conf.d/default.conf
[exit 0]
```

## `docker diff web`

```text
C /etc
C /etc/nginx
C /etc/nginx/conf.d
C /etc/nginx/conf.d/default.conf
C /run
A /run/nginx.pid
C /var
C /var/cache
C /var/cache/nginx
A /var/cache/nginx/client_temp
A /var/cache/nginx/fastcgi_temp
A /var/cache/nginx/proxy_temp
A /var/cache/nginx/scgi_temp
A /var/cache/nginx/uwsgi_temp
[exit 0]
```

## `docker diff web`

```text
C /run
A /run/nginx.pid
C /etc
C /etc/nginx
C /etc/nginx/conf.d
C /etc/nginx/conf.d/default.conf
C /var
C /var/cache
C /var/cache/nginx
A /var/cache/nginx/proxy_temp
A /var/cache/nginx/scgi_temp
A /var/cache/nginx/uwsgi_temp
A /var/cache/nginx/client_temp
A /var/cache/nginx/fastcgi_temp
[exit 0]
```

## `docker run -d --name ng nginx`

```text
dffb55fd99bf576af59cb8e28138b941496557f745d28b3726f93cb1981b4bcf
[exit 0]
```

## `docker run -d --name rd redis:alpine`

```text
15fcdf9141996f0f0fd09b4a08c9eee7f215706260846dfb4261530e208ae8da
[exit 0]
```

## `docker run -d --name rdl redis`

```text
4bda738372019cee93b03670eb4e505329922eb809b3a6a771211cafa528cc13
[exit 0]
```

## `docker run -d --name pg -e POSTGRES_PASSWORD=secret postgres:17-alpine`

```text
846973571cb16530a50f1a1119dbd2be223e99c7885fdff02a96f33174436c89
[exit 0]
```

## `docker run -d --name pgl -e POSTGRES_PASSWORD=secret postgres`

```text
ff87057f52e0bbaabd748269964717be908fefa9cc77c7ea879f95a16758918c
[exit 0]
```

## `docker run -d --name al alpine sleep 1000`

```text
376712e9131b602ea6b36f727c610f302211e04c4ede1fd5a5c5c295332805f0
[exit 0]
```

## `docker run -d --name al324 alpine:3.24 sleep 1000`

```text
d707270de5249864406959f34073415997278c3cda1fde4250ce2babee8118d0
[exit 0]
```

## `docker run -d --name bb busybox sleep 1000`

```text
6310965ff8d52c0b8f4c11bfeab2ea3da8f84068bddb0a5a4ee80eaf58d5f179
[exit 0]
```

## `docker run -d --name ub ubuntu sleep 1000`

```text
94d98af089cb3cfe3010e73dcf8c78e3343051dc5493865d19cc05be0aa97cde
[exit 0]
```

## `docker run -d --name ub24 ubuntu:24.04 sleep 1000`

```text
951dba096954da5e2e9e1d46795bd7e2dc56727a4207e3fb70485a0d45856e45
[exit 0]
```

## `docker create --name made alpine`

```text
07f1e58727e53e475ac724757578c1ac8c0ed509f0b386dfb158fa326846ec78
[exit 0]
```

## `docker run --name hw hello-world`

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

## `docker diff ng`

```text
C /etc
C /etc/nginx
C /etc/nginx/conf.d
C /etc/nginx/conf.d/default.conf
C /var
C /var/cache
C /var/cache/nginx
A /var/cache/nginx/scgi_temp
A /var/cache/nginx/uwsgi_temp
A /var/cache/nginx/client_temp
A /var/cache/nginx/fastcgi_temp
A /var/cache/nginx/proxy_temp
C /run
A /run/nginx.pid
[exit 0]
```

## `docker diff rd`

```text
(no output)
[exit 0]
```

## `docker diff rdl`

```text
(no output)
[exit 0]
```

## `docker diff pg`

```text
C /run
C /run/postgresql
A /run/postgresql/.s.PGSQL.5432
A /run/postgresql/.s.PGSQL.5432.lock
[exit 0]
```

## `docker diff pgl`

```text
C /run
C /run/postgresql
A /run/postgresql/.s.PGSQL.5432.lock
A /run/postgresql/.s.PGSQL.5432
[exit 0]
```

## `docker diff al`

```text
(no output)
[exit 0]
```

## `docker diff al324`

```text
(no output)
[exit 0]
```

## `docker diff bb`

```text
(no output)
[exit 0]
```

## `docker diff ub`

```text
(no output)
[exit 0]
```

## `docker diff ub24`

```text
(no output)
[exit 0]
```

## `docker diff made`

```text
(no output)
[exit 0]
```

## `docker diff hw`

```text
(no output)
[exit 0]
```

## `docker diff nope`

```text
Error response from daemon: No such container: nope
[exit 1]
```

## `docker top web`

```text
PID                 USER                TIME                COMMAND
4433                root                0:00                nginx: master process nginx -g daemon off;
4494                101                 0:00                nginx: worker process
4495                101                 0:00                nginx: worker process
[exit 0]
```

## `docker top ng`

```text
PID                 USER                TIME                COMMAND
4692                root                0:02                nginx: master process nginx -g daemon off;
4742                101                 0:00                nginx: worker process
4743                101                 0:00                nginx: worker process
[exit 0]
```

## `docker top rd`

```text
PID                 USER                TIME                COMMAND
4777                999                 0:02                redis-server *:6379
[exit 0]
```

## `docker top rdl`

```text
PID                 USER                TIME                COMMAND
4859                999                 0:01                redis-server *:6379
[exit 0]
```

## `docker top pg`

```text
PID                 USER                TIME                COMMAND
4958                70                  0:00                postgres
5575                70                  0:00                postgres: checkpointer
5576                70                  0:00                postgres: background writer
5578                70                  0:00                postgres: walwriter
5579                70                  0:00                postgres: autovacuum launcher
5580                70                  0:00                postgres: logical replication launcher
[exit 0]
```

## `docker top pgl`

```text
PID                 USER                TIME                COMMAND
5046                999                 0:00                postgres
5531                999                 0:00                postgres: io worker 0
5532                999                 0:00                postgres: io worker 1
5533                999                 0:00                postgres: checkpointer
5534                999                 0:00                postgres: background writer
5538                999                 0:00                postgres: walwriter
5543                999                 0:00                postgres: autovacuum launcher
5544                999                 0:00                postgres: logical replication launcher
[exit 0]
```

## `docker top al`

```text
PID                 USER                TIME                COMMAND
5143                root                0:00                sleep 1000
[exit 0]
```

## `docker top al324`

```text
PID                 USER                TIME                COMMAND
5213                root                0:00                sleep 1000
[exit 0]
```

## `docker top bb`

```text
PID                 USER                TIME                COMMAND
5281                root                0:01                sleep 1000
[exit 0]
```

## `docker top ub`

```text
PID                 USER                TIME                COMMAND
5348                root                0:00                sleep 1000
[exit 0]
```

## `docker top ub24`

```text
PID                 USER                TIME                COMMAND
5411                root                0:00                sleep 1000
[exit 0]
```

## `docker top made`

```text
Error response from daemon: container 07f1e58727e53e475ac724757578c1ac8c0ed509f0b386dfb158fa326846ec78 is not running
[exit 1]
```

## `docker top hw`

```text
Error response from daemon: container b566c6e3c0ed937d0977534da6f16dcd0fa665301e700d5b5ec5d2701d97008c is not running
[exit 1]
```

## `docker top nope`

```text
Error response from daemon: No such container: nope
[exit 1]
```

## `docker top web -o pid,ppid,user,args`

```text
PID                 PPID                USER                COMMAND
4433                4410                root                nginx: master process nginx -g daemon off;
4494                4433                101                 nginx: worker process
4495                4433                101                 nginx: worker process
[exit 0]
```

## `docker stats --no-stream`

```text
CONTAINER ID   NAME      CPU %     MEM USAGE / LIMIT     MEM %     NET I/O         BLOCK I/O         PIDS
951dba096954   ub24      0.00%     396KiB / 3.292GiB     0.01%     768B / 126B     0B / 0B           1
94d98af089cb   ub        0.00%     11.48MiB / 3.292GiB   0.34%     894B / 126B     10.6MB / 0B       1
6310965ff8d5   bb        0.00%     4.309MiB / 3.292GiB   0.13%     1.02kB / 126B   4.1MB / 0B        1
d707270de524   al324     0.00%     548KiB / 3.292GiB     0.02%     1.22kB / 126B   213kB / 0B        1
376712e9131b   al        0.00%     640KiB / 3.292GiB     0.02%     1.34kB / 126B   307kB / 0B        1
ff87057f52e0   pgl       0.08%     46.97MiB / 3.292GiB   1.39%     1.47kB / 126B   10.3MB / 54.5MB   8
846973571cb1   pg        0.10%     83.62MiB / 3.292GiB   2.48%     1.59kB / 126B   59.1MB / 54.5MB   6
4bda73837201   rdl       0.54%     6.152MiB / 3.292GiB   0.18%     1.76kB / 126B   0B / 0B           6
15fcdf914199   rd        0.55%     31.28MiB / 3.292GiB   0.93%     1.85kB / 126B   27.6MB / 0B       6
dffb55fd99bf   ng        0.00%     3.395MiB / 3.292GiB   0.10%     1.97kB / 126B   0B / 12.3kB       3
11d1f2a4c300   web       0.00%     3.293MiB / 3.292GiB   0.10%     2.32kB / 126B   0B / 12.3kB       3
[exit 0]
```

## `docker stats --no-stream`

```text
CONTAINER ID   NAME      CPU %     MEM USAGE / LIMIT     MEM %     NET I/O         BLOCK I/O         PIDS
951dba096954   ub24      0.00%     396KiB / 3.292GiB     0.01%     768B / 126B     0B / 0B           1
94d98af089cb   ub        0.00%     11.48MiB / 3.292GiB   0.34%     894B / 126B     10.6MB / 0B       1
6310965ff8d5   bb        0.00%     4.309MiB / 3.292GiB   0.13%     1.09kB / 126B   4.1MB / 0B        1
d707270de524   al324     0.00%     548KiB / 3.292GiB     0.02%     1.22kB / 126B   213kB / 0B        1
376712e9131b   al        0.00%     640KiB / 3.292GiB     0.02%     1.34kB / 126B   307kB / 0B        1
ff87057f52e0   pgl       0.05%     46.97MiB / 3.292GiB   1.39%     1.47kB / 126B   10.3MB / 54.5MB   8
846973571cb1   pg        0.17%     83.62MiB / 3.292GiB   2.48%     1.59kB / 126B   59.1MB / 54.5MB   6
4bda73837201   rdl       0.49%     5.898MiB / 3.292GiB   0.17%     1.76kB / 126B   0B / 0B           6
15fcdf914199   rd        0.60%     31.03MiB / 3.292GiB   0.92%     1.85kB / 126B   27.6MB / 0B       6
dffb55fd99bf   ng        0.00%     3.395MiB / 3.292GiB   0.10%     1.97kB / 126B   0B / 12.3kB       3
11d1f2a4c300   web       0.00%     3.293MiB / 3.292GiB   0.10%     2.32kB / 126B   0B / 12.3kB       3
[exit 0]
```

## `docker stats --no-stream made hw`

```text
CONTAINER ID   NAME      CPU %     MEM USAGE / LIMIT   MEM %     NET I/O   BLOCK I/O   PIDS
07f1e58727e5   made      0.00%     0B / 0B             0.00%     0B / 0B   0B / 0B     0
b566c6e3c0ed   hw        0.00%     0B / 0B             0.00%     0B / 0B   0B / 0B     0
[exit 0]
```

## `docker stats --no-stream --format '{{.Name}} {{.MemUsage}} {{.PIDs}}'`

```text
ub24 396KiB / 3.292GiB 1
ub 11.48MiB / 3.292GiB 1
bb 4.309MiB / 3.292GiB 1
al324 548KiB / 3.292GiB 1
al 640KiB / 3.292GiB 1
pgl 46.97MiB / 3.292GiB 8
pg 83.62MiB / 3.292GiB 6
rdl 5.902MiB / 3.292GiB 6
rd 31.03MiB / 3.292GiB 6
ng 3.395MiB / 3.292GiB 3
web 3.293MiB / 3.292GiB 3
[exit 0]
```

## `docker stats --no-stream -a`

```text
CONTAINER ID   NAME      CPU %     MEM USAGE / LIMIT     MEM %     NET I/O         BLOCK I/O         PIDS
b566c6e3c0ed   hw        0.00%     0B / 0B               0.00%     0B / 0B         0B / 0B           0
07f1e58727e5   made      0.00%     0B / 0B               0.00%     0B / 0B         0B / 0B           0
951dba096954   ub24      0.00%     396KiB / 3.292GiB     0.01%     768B / 126B     0B / 0B           1
94d98af089cb   ub        0.00%     11.48MiB / 3.292GiB   0.34%     964B / 126B     10.6MB / 0B       1
6310965ff8d5   bb        0.00%     4.309MiB / 3.292GiB   0.13%     1.09kB / 126B   4.1MB / 0B        1
d707270de524   al324     0.00%     548KiB / 3.292GiB     0.02%     1.22kB / 126B   213kB / 0B        1
376712e9131b   al        0.00%     640KiB / 3.292GiB     0.02%     1.34kB / 126B   307kB / 0B        1
ff87057f52e0   pgl       0.08%     46.97MiB / 3.292GiB   1.39%     1.47kB / 126B   10.3MB / 54.5MB   8
846973571cb1   pg        0.05%     83.62MiB / 3.292GiB   2.48%     1.59kB / 126B   59.1MB / 54.5MB   6
4bda73837201   rdl       0.56%     5.902MiB / 3.292GiB   0.18%     1.76kB / 126B   0B / 0B           6
15fcdf914199   rd        0.56%     31.03MiB / 3.292GiB   0.92%     1.85kB / 126B   27.6MB / 0B       6
dffb55fd99bf   ng        0.00%     3.395MiB / 3.292GiB   0.10%     1.97kB / 126B   0B / 12.3kB       3
11d1f2a4c300   web       0.00%     3.293MiB / 3.292GiB   0.10%     2.32kB / 126B   0B / 12.3kB       3
[exit 0]
```

## `docker run -d --name lim -m 64m --cpus 0.5 alpine sleep 1000`

```text
0c295c0e111f6da6233e2281ee8072bf041876b1ab1b4ff43a14357a999c5d33
[exit 0]
```

## `docker stats --no-stream lim`

```text
CONTAINER ID   NAME      CPU %     MEM USAGE / LIMIT   MEM %     NET I/O      BLOCK I/O   PIDS
0c295c0e111f   lim       0.00%     504KiB / 64MiB      0.77%     266B / 84B   0B / 0B     1
[exit 0]
```

## `docker port al`

```text
(no output)
[exit 0]
```

## `docker port made`

```text
(no output)
[exit 0]
```

## `docker port nope`

```text
Error response from daemon: No such container: nope
[exit 1]
```

## `docker run -d --name multi -p 8081:80 -p 127.0.0.1:8443:443 -p 5353:53/udp nginx:alpine`

```text
ede4788f7e4c86509d20d3eb6f5b86f3bfe111598d21fd6ec2597a93a61fb78b
[exit 0]
```

## `docker port multi`

```text
53/udp -> 0.0.0.0:5353
53/udp -> [::]:5353
80/tcp -> 0.0.0.0:8081
80/tcp -> [::]:8081
443/tcp -> 127.0.0.1:8443
[exit 0]
```

## `docker port multi 443`

```text
127.0.0.1:8443
[exit 0]
```

## `docker port multi 53/udp`

```text
0.0.0.0:5353
[::]:5353
[exit 0]
```

## `docker port multi 53`

```text
no public port '53' published for multi
[exit 1]
```

## `docker stop multi`

```text
multi
[exit 0]
```

## `docker port multi`

```text
(no output)
[exit 0]
```

## `docker cp one web:/tmp/`

```text
(no output)
[exit 0]
```

## `docker cp f511 web:/tmp/`

```text
(no output)
[exit 0]
```

## `docker cp f512 web:/tmp/`

```text
(no output)
[exit 0]
```

## `docker cp f513 web:/tmp/`

```text
(no output)
[exit 0]
```

## `docker cp f3000 web:/tmp/`

```text
(no output)
[exit 0]
```

## `docker cp d web:/tmp/`

```text
(no output)
[exit 0]
```

## `docker cp d web:/tmp/d2`

```text
(no output)
[exit 0]
```

## `docker exec web ls -la /tmp /tmp/d /tmp/d2`

```text
/tmp:
total 36
drwxrwxrwt    1 root     root          4096 Dec 28 18:08 .
drwxr-xr-x    1 root     root          4096 Dec 28 18:08 ..
drwxr-xr-x    3 root     root          4096 Dec 28 18:08 d
drwxr-xr-x    3 root     root          4096 Dec 28 18:08 d2
-rw-r--r--    1 root     root          3000 Dec 28 18:08 f3000
-rw-r--r--    1 root     root           511 Dec 28 18:08 f511
-rw-r--r--    1 root     root           512 Dec 28 18:08 f512
-rw-r--r--    1 root     root           513 Dec 28 18:08 f513
-rw-r--r--    1 root     root             1 Dec 28 18:08 one

/tmp/d:
total 16
drwxr-xr-x    3 root     root          4096 Dec 28 18:08 .
drwxrwxrwt    1 root     root          4096 Dec 28 18:08 ..
-rw-r--r--    1 root     root             6 Dec 28 18:08 a.txt
drwxr-xr-x    2 root     root          4096 Dec 28 18:08 sub

/tmp/d2:
total 16
drwxr-xr-x    3 root     root          4096 Dec 28 18:08 .
drwxrwxrwt    1 root     root          4096 Dec 28 18:08 ..
-rw-r--r--    1 root     root             6 Dec 28 18:08 a.txt
drwxr-xr-x    2 root     root          4096 Dec 28 18:08 sub
[exit 0]
```

## `docker cp web:/tmp/one ./back1`

```text
(no output)
[exit 0]
```

## `docker cp web:/tmp/f3000 ./back3000`

```text
(no output)
[exit 0]
```

## `docker cp web:/tmp/d ./dback`

```text
(no output)
[exit 0]
```

## `docker cp web:/etc/nginx/nginx.conf ./nc`

```text
(no output)
[exit 0]
```

## `docker cp web:/etc/nginx/conf.d ./confd`

```text
(no output)
[exit 0]
```

## `docker cp web:/tmp/d/. ./dot`

```text
(no output)
[exit 0]
```

## `ls -laR /home/student/notes`

```text
/home/student/notes:
total 56
drwxr-xr-x 6 root root 4096 Dec 28 18:08 .
drwxr-xr-x 3 root root 4096 Dec 28 16:52 ..
-rw-r--r-- 1 root root    1 Dec 28 18:08 back1
-rw-r--r-- 1 root root 3000 Dec 28 18:08 back3000
drwxr-xr-x 2 root root 4096 Dec 28 18:05 confd
drwxr-xr-x 3 root root 4096 Dec 28 18:08 d
drwxr-xr-x 3 root root 4096 Dec 28 18:08 dback
drwxr-xr-x 3 root root 4096 Dec 28 18:08 dot
-rw-r--r-- 1 root root 3000 Dec 28 18:08 f3000
-rw-r--r-- 1 root root  511 Dec 28 18:08 f511
-rw-r--r-- 1 root root  512 Dec 28 18:08 f512
-rw-r--r-- 1 root root  513 Dec 28 18:08 f513
-rw-r--r-- 1 root root  644 Dec  2 18:21 nc
-rw-r--r-- 1 root root    1 Dec 28 18:08 one

/home/student/notes/confd:
total 12
drwxr-xr-x 2 root root 4096 Dec 28 18:05 .
drwxr-xr-x 6 root root 4096 Dec 28 18:08 ..
-rw-r--r-- 1 root root 1093 Dec 28 18:05 default.conf

/home/student/notes/d:
total 16
drwxr-xr-x 3 root root 4096 Dec 28 18:08 .
drwxr-xr-x 6 root root 4096 Dec 28 18:08 ..
-rw-r--r-- 1 root root    6 Dec 28 18:08 a.txt
drwxr-xr-x 2 root root 4096 Dec 28 18:08 sub

/home/student/notes/d/sub:
total 12
drwxr-xr-x 2 root root 4096 Dec 28 18:08 .
drwxr-xr-x 3 root root 4096 Dec 28 18:08 ..
-rw-r--r-- 1 root root  700 Dec 28 18:08 b.bin

/home/student/notes/dback:
total 16
drwxr-xr-x 3 root root 4096 Dec 28 18:08 .
drwxr-xr-x 6 root root 4096 Dec 28 18:08 ..
-rw-r--r-- 1 root root    6 Dec 28 18:08 a.txt
drwxr-xr-x 2 root root 4096 Dec 28 18:08 sub

/home/student/notes/dback/sub:
total 12
drwxr-xr-x 2 root root 4096 Dec 28 18:08 .
drwxr-xr-x 3 root root 4096 Dec 28 18:08 ..
-rw-r--r-- 1 root root  700 Dec 28 18:08 b.bin

/home/student/notes/dot:
total 16
drwxr-xr-x 3 root root 4096 Dec 28 18:08 .
drwxr-xr-x 6 root root 4096 Dec 28 18:08 ..
-rw-r--r-- 1 root root    6 Dec 28 18:08 a.txt
drwxr-xr-x 2 root root 4096 Dec 28 18:08 sub

/home/student/notes/dot/sub:
total 12
drwxr-xr-x 2 root root 4096 Dec 28 18:08 .
drwxr-xr-x 3 root root 4096 Dec 28 18:08 ..
-rw-r--r-- 1 root root  700 Dec 28 18:08 b.bin
[exit 0]
```

## `docker cp one web:/nope/dir/`

```text
no such directory
[exit 1]
```

## `docker cp one web:/etc/hostname/x`

```text
Error response from daemon: extraction point is not a directory
[exit 1]
```

## `docker cp web:/etc/hostname ./notthere/x`

```text
invalid output path: directory "/home/student/notes/notthere" does not exist
[exit 1]
```

## `docker cp web:/etc/hostname`

```text
docker: 'docker cp' requires 2 arguments

Usage:  docker cp [OPTIONS] CONTAINER:SRC_PATH DEST_PATH|-
	docker cp [OPTIONS] SRC_PATH|- CONTAINER:DEST_PATH

Run 'docker cp --help' for more information
[exit 1]
```

## `docker cp one al:/tmp/one`

```text
(no output)
[exit 0]
```

## `docker stop al`

```text
al
[exit 0]
```

## `docker cp one al:/tmp/two`

```text
(no output)
[exit 0]
```

## `docker cp al:/tmp/two ./two`

```text
(no output)
[exit 0]
```

## `docker diff al`

```text
C /tmp
A /tmp/one
A /tmp/two
[exit 0]
```

## `docker start al`

```text
al
[exit 0]
```

## `docker cp one made:/one`

```text
(no output)
[exit 0]
```

## `docker diff made`

```text
A /one
[exit 0]
```

## `docker update --cpus 2 web`

```text
web
[exit 0]
```

## `docker inspect --format '{{.HostConfig.NanoCpus}} {{.HostConfig.Memory}} {{.HostConfig.MemorySwap}}' web`

```text
2000000000 0 0
[exit 0]
```

## `docker update --memory 64m web`

```text
Error response from daemon: Cannot update container 11d1f2a4c3006611ec7c1073d345b3f1727fb1b765cdf53d9df8ca7d8d4de28c: Memory limit should be smaller than already set memoryswap limit, update the memoryswap at the same time
[exit 1]
```

## `docker update --memory 128m --memory-swap 256m web`

```text
web
[exit 0]
```

## `docker inspect --format '{{.HostConfig.Memory}} {{.HostConfig.MemorySwap}}' web`

```text
134217728 268435456
[exit 0]
```

## `docker update --memory 64m web`

```text
web
[exit 0]
```

## `docker inspect --format '{{.HostConfig.Memory}} {{.HostConfig.MemorySwap}}' web`

```text
67108864 268435456
[exit 0]
```

## `docker update --memory 512m web`

```text
Error response from daemon: Cannot update container 11d1f2a4c3006611ec7c1073d345b3f1727fb1b765cdf53d9df8ca7d8d4de28c: Memory limit should be smaller than already set memoryswap limit, update the memoryswap at the same time
[exit 1]
```

## `docker update --memory 32m --memory-swap -1 web`

```text
web
[exit 0]
```

## `docker inspect --format '{{.HostConfig.Memory}} {{.HostConfig.MemorySwap}}' web`

```text
33554432 -1
[exit 0]
```

## `docker update -m 1k web`

```text
Error response from daemon: Minimum memory limit allowed is 6MB
[exit 1]
```

## `docker update --cpus 9 web`

```text
Error response from daemon: range of CPUs is from 0.01 to 2.00, as there are only 2 CPUs available
[exit 1]
```

## `docker update --cpus 0 web`

```text
web
[exit 0]
```

## `docker update --cpus abc web`

```text
invalid argument "abc" for "--cpus" flag: failed to parse abc as a rational number

Usage:  docker update [OPTIONS] CONTAINER [CONTAINER...]

Run 'docker update --help' for more information
[exit 125]
```

## `docker update --restart on-failure:2 web`

```text
web
[exit 0]
```

## `docker inspect --format '{{json .HostConfig.RestartPolicy}}' web`

```text
{"Name":"on-failure","MaximumRetryCount":2}
[exit 0]
```

## `docker update --restart bogus web`

```text
Error response from daemon: invalid restart policy: unknown policy 'bogus'; use one of 'no', 'always', 'on-failure', or 'unless-stopped'
[exit 1]
```

## `docker update --restart no web`

```text
web
[exit 0]
```

## `docker update --cpus 1 web al`

```text
web
al
[exit 0]
```

## `docker update --cpus 1 web nope al`

```text
web
al
Error response from daemon: No such container: nope
[exit 1]
```

## `docker update --memory 64m lim`

```text
lim
[exit 0]
```

## `docker update --memory 64m made`

```text
Error response from daemon: Cannot update container 07f1e58727e53e475ac724757578c1ac8c0ed509f0b386dfb158fa326846ec78: Memory limit should be smaller than already set memoryswap limit, update the memoryswap at the same time
[exit 1]
```

## `docker inspect --format '{{.HostConfig.Memory}} {{.HostConfig.MemorySwap}}' made`

```text
0 0
[exit 0]
```

## `docker update --memory 64m hw`

```text
Error response from daemon: Cannot update container b566c6e3c0ed937d0977534da6f16dcd0fa665301e700d5b5ec5d2701d97008c: Memory limit should be smaller than already set memoryswap limit, update the memoryswap at the same time
[exit 1]
```

## `docker stats --no-stream web lim`

```text
CONTAINER ID   NAME      CPU %     MEM USAGE / LIMIT   MEM %     NET I/O         BLOCK I/O     PIDS
11d1f2a4c300   web       0.00%     3.293MiB / 32MiB    10.29%    2.77kB / 126B   0B / 12.3kB   3
0c295c0e111f   lim       0.00%     344KiB / 64MiB      0.52%     978B / 126B     0B / 0B       1
[exit 0]
```

## `docker update --rm web`

```text
unknown flag: --rm

Usage:  docker update [OPTIONS] CONTAINER [CONTAINER...]

Run 'docker update --help' for more information
[exit 125]
```

## `docker cp one web:/tmp/t1`

```text
Successfully copied 1B (transferred 2.05kB) to web:/tmp/t1
[exit 0]
```

## `docker cp f511 web:/tmp/t511`

```text
Successfully copied 511B (transferred 2.05kB) to web:/tmp/t511
[exit 0]
```

## `docker cp f512 web:/tmp/t512`

```text
Successfully copied 512B (transferred 2.05kB) to web:/tmp/t512
[exit 0]
```

## `docker cp f513 web:/tmp/t513`

```text
Successfully copied 513B (transferred 2.56kB) to web:/tmp/t513
[exit 0]
```

## `docker cp f3000 web:/tmp/t3000`

```text
Successfully copied 3kB (transferred 4.61kB) to web:/tmp/t3000
[exit 0]
```

## `docker cp d web:/tmp/td`

```text
Successfully copied 706B (transferred 4.61kB) to web:/tmp/td
[exit 0]
```

## `docker cp web:/tmp/one ./tback1`

```text
Successfully copied 1B (transferred 2.05kB) to /home/student/notes/tback1
[exit 0]
```

## `docker cp web:/tmp/f3000 ./tback3000`

```text
Successfully copied 3kB (transferred 4.61kB) to /home/student/notes/tback3000
[exit 0]
```

## `docker cp web:/tmp/d ./tdback`

```text
Successfully copied 4.61kB to /home/student/notes/tdback
[exit 0]
```

## `docker cp web:/etc/nginx/nginx.conf ./tnc`

```text
Successfully copied 644B (transferred 2.56kB) to /home/student/notes/tnc
[exit 0]
```

## `docker cp web:/etc/nginx/conf.d ./tconfd`

```text
Successfully copied 3.58kB to /home/student/notes/tconfd
[exit 0]
```

## `docker cp web:/etc/hostname ./th`

```text
Successfully copied 13B (transferred 2.05kB) to /home/student/notes/th
[exit 0]
```

## `docker cp web:/etc/os-release ./tos`

```text
Successfully copied 21B (transferred 1.54kB) to /home/student/notes/tos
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

## `docker cp ./missing web:/tmp/`

```text
lstat /home/student/notes/missing: no such file or directory
[exit 1]
```

## `docker cp -q one web:/tmp/q1`

```text
(no output)
[exit 0]
```

## `docker cp one web:/tmp/`

```text
Successfully copied 1B (transferred 2.05kB) to web:/tmp/
[exit 0]
```

## `ls -la /home/student/notes/tos /home/student/notes/th`

```text
-rw-r--r-- 1 root root 13 Dec 28 18:05 /home/student/notes/th
lrwxrwxrwx 1 root root 21 Nov  5 09:19 /home/student/notes/tos -> ../usr/lib/os-release
[exit 0]
```

## Server files, stop, start and kill

These blocks were recorded right after the ones above, in the same engine. `ng` is `nginx:latest`, `pg` is `postgres:17-alpine` and `pgl` is `postgres:latest`. They show the times the servers wrote their files at, that a clean stop removes nginx's pid file and postgres's socket and lock file, that a new start writes them again, and that `docker kill` leaves them in place.

## `docker exec ng cat /etc/nginx/conf.d/default.conf`

```text
server {
    listen       80;
    listen  [::]:80;
    server_name  localhost;

    #access_log  /var/log/nginx/host.access.log  main;

    location / {
        root   /usr/share/nginx/html;
        index  index.html index.htm;
    }

    #error_page  404              /404.html;

    # redirect server error pages to the static page /50x.html
    #
    error_page   500 502 503 504  /50x.html;
    location = /50x.html {
        root   /usr/share/nginx/html;
    }

    # proxy the PHP scripts to Apache listening on 127.0.0.1:80
    #
    #location ~ \.php$ {
    #    proxy_pass   http://127.0.0.1;
    #}

    # pass the PHP scripts to FastCGI server listening on 127.0.0.1:9000
    #
    #location ~ \.php$ {
    #    root           html;
    #    fastcgi_pass   127.0.0.1:9000;
    #    fastcgi_index  index.php;
    #    fastcgi_param  SCRIPT_FILENAME  /scripts$fastcgi_script_name;
    #    include        fastcgi_params;
    #}

    # deny access to .htaccess files, if Apache's document root
    # concurs with nginx's one
    #
    #location ~ /\.ht {
    #    deny  all;
    #}
}
[exit 0]
```

## `docker exec ng stat -c '%A|%U|%G|%s|%Y|%h|%n' /var/cache/nginx /var/cache/nginx/client_temp /var/cache/nginx/fastcgi_temp /var/cache/nginx/proxy_temp /var/cache/nginx/scgi_temp /var/cache/nginx/uwsgi_temp /run /run/nginx.pid /etc/nginx/conf.d /etc/nginx/conf.d/default.conf`

```text
drwxr-xr-x|root|root|4096|1798481167|1|/var/cache/nginx
drwx------|nginx|root|4096|1798481167|2|/var/cache/nginx/client_temp
drwx------|nginx|root|4096|1798481167|2|/var/cache/nginx/fastcgi_temp
drwx------|nginx|root|4096|1798481167|2|/var/cache/nginx/proxy_temp
drwx------|nginx|root|4096|1798481167|2|/var/cache/nginx/scgi_temp
drwx------|nginx|root|4096|1798481167|2|/var/cache/nginx/uwsgi_temp
drwxr-xr-x|root|root|4096|1798481167|1|/run
-rw-r--r--|root|root|2|1798481167|1|/run/nginx.pid
drwxr-xr-x|root|root|4096|1798481166|1|/etc/nginx/conf.d
-rw-r--r--|root|root|1093|1798481166|1|/etc/nginx/conf.d/default.conf
[exit 0]
```

## `docker exec ng cat /run/nginx.pid`

```text
1
[exit 0]
```

## `docker inspect --format '{{.State.StartedAt}}' web ng pg pgl`

```text
2026-12-28T18:05:53.052012894Z
2026-12-28T18:06:03.858439131Z
2026-12-28T18:06:14.384822568Z
2026-12-28T18:06:16.786509107Z
[exit 0]
```

## `docker exec pg stat -c '%A|%U|%G|%s|%Y|%h|%n' /run /run/postgresql /run/postgresql/.s.PGSQL.5432 /run/postgresql/.s.PGSQL.5432.lock`

```text
drwxr-xr-x|root|root|4096|1797387761|1|/run
drwxrwsr-t|postgres|postgres|4096|1798481234|1|/run/postgresql
srwxrwxrwx|postgres|postgres|0|1798481234|1|/run/postgresql/.s.PGSQL.5432
-rw-------|postgres|postgres|59|1798481234|1|/run/postgresql/.s.PGSQL.5432.lock
[exit 0]
```

## `docker exec pg cat /run/postgresql/.s.PGSQL.5432.lock`

```text
1
/var/lib/postgresql/data
1798481234
5432
/run/postgresql
[exit 0]
```

## `docker exec pg ls -la /run/postgresql`

```text
total 16
drwxrwsr-t    1 postgres postgres      4096 Dec 28 18:07 .
drwxr-xr-x    1 root     root          4096 Dec 16 02:22 ..
srwxrwxrwx    1 postgres postgres         0 Dec 28 18:07 .s.PGSQL.5432
-rw-------    1 postgres postgres        59 Dec 28 18:07 .s.PGSQL.5432.lock
[exit 0]
```

## `docker exec pgl stat -c '%A|%U|%G|%s|%Y|%h|%n' /run /run/postgresql /run/postgresql/.s.PGSQL.5432 /run/postgresql/.s.PGSQL.5432.lock`

```text
drwxr-xr-x|root|root|4096|1797647447|1|/run
drwxrwsr-t|postgres|postgres|4096|1798481231|1|/run/postgresql
srwxrwxrwx|postgres|postgres|0|1798481231|1|/run/postgresql/.s.PGSQL.5432
-rw-------|postgres|postgres|68|1798481231|1|/run/postgresql/.s.PGSQL.5432.lock
[exit 0]
```

## `docker exec pgl cat /run/postgresql/.s.PGSQL.5432.lock`

```text
1
/var/lib/postgresql/19/docker
1798481231
5432
/var/run/postgresql
[exit 0]
```

## `docker exec pgl ls -la /run/postgresql`

```text
total 16
drwxrwsr-t 1 postgres postgres 4096 Dec 28 18:07 .
drwxr-xr-x 1 root     root     4096 Dec 19 02:30 ..
srwxrwxrwx 1 postgres postgres    0 Dec 28 18:07 .s.PGSQL.5432
-rw------- 1 postgres postgres   68 Dec 28 18:07 .s.PGSQL.5432.lock
[exit 0]
```

## `docker stop ng pgl`

```text
ng
pgl
[exit 0]
```

## `docker diff ng`

```text
C /etc
C /etc/nginx
C /etc/nginx/conf.d
C /etc/nginx/conf.d/default.conf
C /var
C /var/cache
C /var/cache/nginx
A /var/cache/nginx/client_temp
A /var/cache/nginx/fastcgi_temp
A /var/cache/nginx/proxy_temp
A /var/cache/nginx/scgi_temp
A /var/cache/nginx/uwsgi_temp
[exit 0]
```

## `docker diff pgl`

```text
C /run
C /run/postgresql
[exit 0]
```

## `docker start ng pgl`

```text
ng
pgl
[exit 0]
```

## `docker diff ng`

```text
C /etc
C /etc/nginx
C /etc/nginx/conf.d
C /etc/nginx/conf.d/default.conf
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

## `docker exec ng stat -c '%A|%U|%G|%s|%Y|%h|%n' /var/cache/nginx /var/cache/nginx/client_temp /run /run/nginx.pid /etc/nginx/conf.d /etc/nginx/conf.d/default.conf`

```text
drwxr-xr-x|root|root|4096|1798481167|1|/var/cache/nginx
drwx------|nginx|root|4096|1798481167|2|/var/cache/nginx/client_temp
drwxr-xr-x|root|root|4096|1798481984|1|/run
-rw-r--r--|root|root|2|1798481984|1|/run/nginx.pid
drwxr-xr-x|root|root|4096|1798481166|1|/etc/nginx/conf.d
-rw-r--r--|root|root|1093|1798481984|1|/etc/nginx/conf.d/default.conf
[exit 0]
```

## `docker inspect --format '{{.State.StartedAt}}' ng pgl`

```text
2026-12-28T18:19:43.454076458Z
2026-12-28T18:19:44.299321184Z
[exit 0]
```

## `docker diff pgl`

```text
C /run
C /run/postgresql
A /run/postgresql/.s.PGSQL.5432
A /run/postgresql/.s.PGSQL.5432.lock
[exit 0]
```

## `docker kill ng`

```text
ng
[exit 0]
```

## `docker diff ng`

```text
C /etc
C /etc/nginx
C /etc/nginx/conf.d
C /etc/nginx/conf.d/default.conf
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

## `docker kill pgl`

```text
pgl
[exit 0]
```

## `docker diff pgl`

```text
C /run
C /run/postgresql
A /run/postgresql/.s.PGSQL.5432.lock
A /run/postgresql/.s.PGSQL.5432
[exit 0]
```

## More of `docker cp`

Recorded right after the blocks above, in a terminal, in the same folder. `2>/dev/null` and `>/dev/null` both hide the `Successfully copied` line: it goes to stderr, and only when stdout is a terminal. By now `/tmp/td` in `web` and `tdback` in the folder already existed from the blocks above, so the copies went inside them.

## `docker cp one web:/tmp/s1 2>/dev/null`

```text
(no output)
[exit 0]
```

## `docker cp one web:/tmp/s2 >/dev/null`

```text
(no output)
[exit 0]
```

## `docker cp one web:/tmp/s3 | cat`

```text
(no output)
[exit 0]
```

## `docker cp d web:/tmp/td`

```text
Successfully copied 706B (transferred 4.61kB) to web:/tmp/td
[exit 0]
```

## `docker cp d/. web:/tmp/dc`

```text
Successfully copied 706B (transferred 4.61kB) to web:/tmp/dc
[exit 0]
```

## `docker cp one web:/tmp`

```text
Successfully copied 1B (transferred 2.05kB) to web:/tmp
[exit 0]
```

## `docker cp web:/etc/hostname .`

```text
Successfully copied 13B (transferred 2.05kB) to /home/student/notes/.
[exit 0]
```

## `docker cp web:/tmp/td ./tdback`

```text
Successfully copied 8.19kB to /home/student/notes/tdback
[exit 0]
```

## `docker cp web:/tmp/d/. ./tdot`

```text
Successfully copied 4.61kB to /home/student/notes/tdot
[exit 0]
```

## `docker cp web:/tmp/one ./d`

```text
Successfully copied 1B (transferred 2.05kB) to /home/student/notes/d
[exit 0]
```

## `docker cp web:/tmp/d ./one`

```text
cannot copy directory
[exit 1]
```

## `docker cp d web:/tmp/one`

```text
cannot copy directory
[exit 1]
```

## `docker cp one web:/tmp/nothere/`

```text
no such directory
[exit 1]
```

## `docker cp web:/tmp/one ./nothere/`

```text
no such directory
[exit 1]
```

## `docker exec web ls -la /tmp/td /tmp/dc`

```text
/tmp/dc:
total 16
drwxr-xr-x    3 root     root          4096 Dec 28 18:08 .
drwxrwxrwt    1 root     root          4096 Dec 28 18:35 ..
-rw-r--r--    1 root     root             6 Dec 28 18:08 a.txt
drwxr-xr-x    2 root     root          4096 Dec 28 18:08 sub

/tmp/td:
total 20
drwxr-xr-x    4 root     root          4096 Dec 28 18:35 .
drwxrwxrwt    1 root     root          4096 Dec 28 18:35 ..
-rw-r--r--    1 root     root             6 Dec 28 18:08 a.txt
drwxr-xr-x    3 root     root          4096 Dec 28 18:08 d
drwxr-xr-x    2 root     root          4096 Dec 28 18:08 sub
[exit 0]
```

## `ls -la /home/student/notes /home/student/notes/tdback /home/student/notes/tdot`

```text
/home/student/notes:
total 92
drwxr-xr-x 9 root root 4096 Dec 28 18:35 .
drwxr-xr-x 3 root root 4096 Dec 28 16:52 ..
-rw-r--r-- 1 root root    1 Dec 28 18:08 back1
-rw-r--r-- 1 root root 3000 Dec 28 18:08 back3000
drwxr-xr-x 2 root root 4096 Dec 28 18:05 confd
drwxr-xr-x 3 root root 4096 Dec 28 18:35 d
drwxr-xr-x 3 root root 4096 Dec 28 18:08 dback
drwxr-xr-x 3 root root 4096 Dec 28 18:08 dot
-rw-r--r-- 1 root root 3000 Dec 28 18:08 f3000
-rw-r--r-- 1 root root  511 Dec 28 18:08 f511
-rw-r--r-- 1 root root  512 Dec 28 18:08 f512
-rw-r--r-- 1 root root  513 Dec 28 18:08 f513
-rw-r--r-- 1 root root   13 Dec 28 18:05 hostname
-rw-r--r-- 1 root root  644 Dec  2 18:21 nc
-rw-r--r-- 1 root root    1 Dec 28 18:08 one
-rw-r--r-- 1 root root    1 Dec 28 18:08 tback1
-rw-r--r-- 1 root root 3000 Dec 28 18:08 tback3000
drwxr-xr-x 2 root root 4096 Dec 28 18:05 tconfd
drwxr-xr-x 4 root root 4096 Dec 28 18:35 tdback
drwxr-xr-x 3 root root 4096 Dec 28 18:08 tdot
-rw-r--r-- 1 root root   13 Dec 28 18:05 th
-rw-r--r-- 1 root root  644 Dec  2 18:21 tnc
lrwxrwxrwx 1 root root   21 Nov  5 09:19 tos -> ../usr/lib/os-release
-rw-r--r-- 1 root root    1 Dec 28 18:08 two

/home/student/notes/tdback:
total 20
drwxr-xr-x 4 root root 4096 Dec 28 18:35 .
drwxr-xr-x 9 root root 4096 Dec 28 18:35 ..
-rw-r--r-- 1 root root    6 Dec 28 18:08 a.txt
drwxr-xr-x 2 root root 4096 Dec 28 18:08 sub
drwxr-xr-x 4 root root 4096 Dec 28 18:35 td

/home/student/notes/tdot:
total 16
drwxr-xr-x 3 root root 4096 Dec 28 18:08 .
drwxr-xr-x 9 root root 4096 Dec 28 18:35 ..
-rw-r--r-- 1 root root    6 Dec 28 18:08 a.txt
drwxr-xr-x 2 root root 4096 Dec 28 18:08 sub
[exit 0]
```

## More of `docker stats`

Recorded later in the same engine, in a terminal. By then the `sleep 1000` of `al` and `lim` had ended, so both had exited: `docker pause lim` fails, and `docker stats` shows them with zeros. `docker stats --no-stream` with no running container prints nothing, not even the heading. `p1` was started for the paused case.

## `docker pause lim`

```text
Error response from daemon: container 0c295c0e111f6da6233e2281ee8072bf041876b1ab1b4ff43a14357a999c5d33 is not running
[exit 1]
```

## `docker stats --no-stream lim`

```text
CONTAINER ID   NAME      CPU %     MEM USAGE / LIMIT   MEM %     NET I/O   BLOCK I/O   PIDS
0c295c0e111f   lim       0.00%     0B / 0B             0.00%     0B / 0B   0B / 0B     0
[exit 0]
```

## `docker unpause lim`

```text
Error response from daemon: Container 0c295c0e111f6da6233e2281ee8072bf041876b1ab1b4ff43a14357a999c5d33 is not paused
[exit 1]
```

## `docker stats --no-stream al nope lim`

```text
Error response from daemon: No such container: nope
[exit 1]
```

## `docker stats --no-stream --format 'table {{.Name}}\t{{.CPUPerc}}\t{{.PIDs}}' al lim`

```text
NAME      CPU %     PIDS
al        0.00%     0
lim       0.00%     0
[exit 0]
```

## `docker stats --no-stream --format '{{.Container}} {{.ID}} {{.MemPerc}} {{.NetIO}} {{.BlockIO}}' al`

```text
al 376712e9131b 0.00% 0B / 0B 0B / 0B
[exit 0]
```

## `docker stats --no-stream --format '{{json .}}' al`

```text
{"BlockIO":"0B / 0B","CPUPerc":"0.00%","Container":"al","ID":"376712e9131b","MemPerc":"0.00%","MemUsage":"0B / 0B","Name":"al","NetIO":"0B / 0B","PIDs":"0"}
[exit 0]
```

## `docker ps -q`

```text
(no output)
[exit 0]
```

## `docker stats --no-stream`

```text
(no output)
[exit 0]
```


## `docker run -d --name p1 alpine sleep 600`

```text
aa889de6b6aaa7558c0d05e03811ac6316f696cf37eb7ea35b8647237bafd978
[exit 0]
```

## `docker pause p1`

```text
p1
[exit 0]
```

## `docker stats --no-stream p1`

```text
CONTAINER ID   NAME      CPU %     MEM USAGE / LIMIT   MEM %     NET I/O       BLOCK I/O    PIDS
aa889de6b6aa   p1        0.00%     792KiB / 3.292GiB   0.02%     806B / 126B   295kB / 0B   1
[exit 0]
```

## `docker unpause p1`

```text
p1
[exit 0]
```

## `docker stats --no-stream --format '{{json .}}' p1`

```text
{"BlockIO":"295kB / 0B","CPUPerc":"0.00%","Container":"p1","ID":"aa889de6b6aa","MemPerc":"0.02%","MemUsage":"696KiB / 3.292GiB","Name":"p1","NetIO":"806B / 126B","PIDs":"1"}
[exit 0]
```

## `docker rm -f p1`

```text
p1
[exit 0]
```
