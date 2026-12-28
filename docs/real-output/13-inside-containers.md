# Real output: Programs inside containers

Recorded from Docker client and engine 29.10.2 (build 57d3ebd), running in an isolated `docker:29.10.2-dind` container, on 28 December 2026 between 21:21 and 21:27 UTC. Each block shows the command, exactly what it printed, and its exit code in square brackets. None of these ran in a terminal, unless the command has `-t`.

What to know when reading them:

- **Which programs each image has.** The first blocks ask every image of the catalogue for the programs a lesson may use, with `command -v`, and print the missing ones. `hello-world` has no shell, so it is not asked.
- **Process IDs.** Every `docker exec` in `box` took more process IDs than the one `ps` shows, and a different number each time: `ps` was 7, then 12, then 25. `ps` in `ubox` was 8, then 15. No rule gives these numbers, so the simulator does not run `ps` or `top` inside a container.
- **Network.** `appnet` is a user network, `webn` runs `nginx:alpine` on it and `client` runs `alpine` with IPv6 turned off, as on the simulated host. `ping` times change on every run. `nslookup` asks for an IPv4 and an IPv6 address at once and prints the answers in the order they come: `nslookup webn` printed the empty IPv6 answer first, and the same lookup piped into `od -c` printed it last.
- **`ip addr`** names the host's side of the container's network cable, `if142`, whose number changes with every container, and a made-up MAC address. The simulator does not run `ip`.
- **psql** was asked before postgres finished starting in the first batch, and after it in the second. `-c 'select 1'` printed an empty line after `(1 row)`, as `od -c` shows.
- **The engine had IPv6 on**, so `curl localhost` inside `webn` connected from `::1`. The simulated host has no IPv6, so it connects from `127.0.0.1` there.

## `docker run --rm --entrypoint sh alpine -c 'for p in ps top ping wget curl nslookup ip apk apt-get psql redis-cli node python python3 bash; do command -v $p >/dev/null || echo missing $p; done'`

```text
missing curl
missing apt-get
missing psql
missing redis-cli
missing node
missing python
missing python3
missing bash
[exit 0]
```

## `docker run --rm --entrypoint sh alpine:3.24 -c 'for p in ps top ping wget curl nslookup ip apk apt-get psql redis-cli node python python3 bash; do command -v $p >/dev/null || echo missing $p; done'`

```text
missing curl
missing apt-get
missing psql
missing redis-cli
missing node
missing python
missing python3
missing bash
[exit 0]
```

## `docker run --rm --entrypoint sh busybox -c 'for p in ps top ping wget curl nslookup ip apk apt-get psql redis-cli node python python3 bash; do command -v $p >/dev/null || echo missing $p; done'`

```text
missing curl
missing apk
missing apt-get
missing psql
missing redis-cli
missing node
missing python
missing python3
missing bash
[exit 0]
```

## `docker run --rm --entrypoint sh nginx:alpine -c 'for p in ps top ping wget curl nslookup ip apk apt-get psql redis-cli node python python3 bash; do command -v $p >/dev/null || echo missing $p; done'`

```text
missing apt-get
missing psql
missing redis-cli
missing node
missing python
missing python3
missing bash
[exit 0]
```

## `docker run --rm --entrypoint sh nginx -c 'for p in ps top ping wget curl nslookup ip apk apt-get psql redis-cli node python python3 bash; do command -v $p >/dev/null || echo missing $p; done'`

```text
missing ps
missing top
missing ping
missing wget
missing nslookup
missing ip
missing apk
missing psql
missing redis-cli
missing node
missing python
missing python3
[exit 0]
```

## `docker run --rm --entrypoint sh postgres -c 'for p in ps top ping wget curl nslookup ip apk apt-get psql redis-cli node python python3 bash; do command -v $p >/dev/null || echo missing $p; done'`

```text
missing ping
missing wget
missing curl
missing nslookup
missing ip
missing apk
missing redis-cli
missing node
missing python
missing python3
[exit 0]
```

## `docker run --rm --entrypoint sh postgres:17-alpine -c 'for p in ps top ping wget curl nslookup ip apk apt-get psql redis-cli node python python3 bash; do command -v $p >/dev/null || echo missing $p; done'`

```text
missing curl
missing apt-get
missing redis-cli
missing node
missing python
missing python3
[exit 0]
```

## `docker run --rm --entrypoint sh redis:alpine -c 'for p in ps top ping wget curl nslookup ip apk apt-get psql redis-cli node python python3 bash; do command -v $p >/dev/null || echo missing $p; done'`

```text
missing curl
missing apt-get
missing psql
missing node
missing python
missing python3
missing bash
[exit 0]
```

## `docker run --rm --entrypoint sh redis -c 'for p in ps top ping wget curl nslookup ip apk apt-get psql redis-cli node python python3 bash; do command -v $p >/dev/null || echo missing $p; done'`

```text
missing ps
missing top
missing ping
missing wget
missing curl
missing nslookup
missing ip
missing apk
missing psql
missing node
missing python
missing python3
[exit 0]
```

## `docker run --rm --entrypoint sh ubuntu -c 'for p in ps top ping wget curl nslookup ip apk apt-get psql redis-cli node python python3 bash; do command -v $p >/dev/null || echo missing $p; done'`

```text
missing ping
missing wget
missing curl
missing nslookup
missing ip
missing apk
missing psql
missing redis-cli
missing node
missing python
missing python3
[exit 0]
```

## `docker run --rm --entrypoint sh ubuntu:24.04 -c 'for p in ps top ping wget curl nslookup ip apk apt-get psql redis-cli node python python3 bash; do command -v $p >/dev/null || echo missing $p; done'`

```text
missing ping
missing wget
missing curl
missing nslookup
missing ip
missing apk
missing psql
missing redis-cli
missing node
missing python
missing python3
[exit 0]
```

## `docker exec box ps`

```text
PID   USER     TIME  COMMAND
    1 root      0:00 /bin/sh
    7 root      0:00 ps
[exit 0]
```

## `docker exec box ps`

```text
PID   USER     TIME  COMMAND
    1 root      0:00 /bin/sh
   12 root      0:00 ps
[exit 0]
```

## `docker exec box ls /nope`

```text
ls: /nope: No such file or directory
[exit 1]
```

## `docker exec box ps aux`

```text
PID   USER     TIME  COMMAND
    1 root      0:00 /bin/sh
   25 root      0:00 ps aux
[exit 0]
```

## `docker exec box sh -c 'ps; ps'`

```text
PID   USER     TIME  COMMAND
    1 root      0:00 /bin/sh
   32 root      0:00 sh -c ps; ps
   38 root      0:00 ps
PID   USER     TIME  COMMAND
    1 root      0:00 /bin/sh
   32 root      0:00 ps
[exit 0]
```

## `docker run --rm -i alpine sh -c 'ls >/dev/null; ps'`

```text
PID   USER     TIME  COMMAND
    1 root      0:00 ps
[exit 0]
```

## `docker exec ubox ps`

```text
    PID TTY          TIME CMD
      8 ?        00:00:00 ps
[exit 0]
```

## `docker exec ubox ps`

```text
    PID TTY          TIME CMD
     15 ?        00:00:00 ps
[exit 0]
```

## `docker exec webn ps`

```text
PID   USER     TIME  COMMAND
    1 root      0:00 nginx: master process nginx -g daemon off;
   30 nginx     0:00 nginx: worker process
   31 nginx     0:00 nginx: worker process
   32 root      0:00 ps
[exit 0]
```

## `docker exec client ping -c 2 webn`

```text
PING webn (172.19.0.2): 56 data bytes
64 bytes from 172.19.0.2: seq=0 ttl=64 time=10.422 ms
64 bytes from 172.19.0.2: seq=1 ttl=64 time=0.129 ms

--- webn ping statistics ---
2 packets transmitted, 2 packets received, 0% packet loss
round-trip min/avg/max = 0.129/5.275/10.422 ms
[exit 0]
```

## `docker exec client sh -c 'ping -c 1 $(getent hosts webn | cut -d" " -f1)'`

```text
PING 172.19.0.2 (172.19.0.2): 56 data bytes
64 bytes from 172.19.0.2: seq=0 ttl=64 time=0.199 ms

--- 172.19.0.2 ping statistics ---
1 packets transmitted, 1 packets received, 0% packet loss
round-trip min/avg/max = 0.199/0.199/0.199 ms
[exit 0]
```

## `docker exec client ping -c 1 nosuchhost`

```text
ping: bad address 'nosuchhost'
[exit 1]
```

## `docker exec client nslookup webn`

```text
Server:		127.0.0.11
Address:	127.0.0.11:53

Non-authoritative answer:

Non-authoritative answer:
Name:	webn
Address: 172.19.0.2
[exit 0]
```

## `docker exec client nslookup nosuchhost`

```text
Server:		127.0.0.11
Address:	127.0.0.11:53

** server can't find nosuchhost: NXDOMAIN

** server can't find nosuchhost: NXDOMAIN
[exit 1]
```

## `docker exec client wget -qO- http://webn`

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

## `docker exec client wget -O- http://webn`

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
Connecting to webn (172.19.0.2:80)
writing to stdout
-                    100% |********************************|   896  0:00:00 ETA
written to stdout
[exit 0]
```

## `docker exec client wget http://webn/nope`

```text
Connecting to webn (172.19.0.2:80)
wget: server returned error: HTTP/1.1 404 Not Found
[exit 1]
```

## `docker exec client ip addr`

```text
1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN qlen 1000
    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00
    inet 127.0.0.1/8 scope host lo
       valid_lft forever preferred_lft forever
2: eth0@if142: <BROADCAST,MULTICAST,UP,LOWER_UP,M-DOWN> mtu 1500 qdisc noqueue state UP
    link/ether 6a:38:40:26:2e:57 brd ff:ff:ff:ff:ff:ff
    inet 172.19.0.3/16 brd 172.19.255.255 scope global eth0
       valid_lft forever preferred_lft forever
[exit 0]
```

## `docker exec client cat /etc/resolv.conf`

```text
# Generated by Docker Engine.
# This file can be edited; Docker Engine will not make further changes once it
# has been modified.

nameserver 127.0.0.11
options ndots:0

# Based on host file: '/etc/resolv.conf' (internal resolver)
# ExtServers: [host(192.168.65.7)]
# Overrides: []
# Option ndots from: internal
[exit 0]
```

## `docker logs webn`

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
2026/12/28 21:22:10 [notice] 1#1: using the "epoll" event method
2026/12/28 21:22:10 [notice] 1#1: nginx/1.31.11
2026/12/28 21:22:10 [notice] 1#1: built by gcc 15.2.0 (Alpine 15.2.0)
2026/12/28 21:22:10 [notice] 1#1: OS: Linux 6.18.58.1-microsoft-standard-WSL2
2026/12/28 21:22:10 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1048576:1048576
2026/12/28 21:22:10 [notice] 1#1: start worker processes
2026/12/28 21:22:10 [notice] 1#1: start worker process 30
2026/12/28 21:22:10 [notice] 1#1: start worker process 31
172.19.0.3 - - [28/Dec/2026:21:22:28 +0000] "GET / HTTP/1.1" 200 896 "-" "Wget" "-"
172.19.0.3 - - [28/Dec/2026:21:22:29 +0000] "GET / HTTP/1.1" 200 896 "-" "Wget" "-"
2026/12/28 21:22:30 [error] 31#31: *3 open() "/usr/share/nginx/html/nope" failed (2: No such file or directory), client: 172.19.0.3, server: localhost, request: "GET /nope HTTP/1.1", host: "webn"
172.19.0.3 - - [28/Dec/2026:21:22:30 +0000] "GET /nope HTTP/1.1" 404 154 "-" "Wget" "-"
[exit 0]
```

## `docker inspect -f '{{json .NetworkSettings.Networks}}' client`

```text
{"appnet":{"IPAMConfig":null,"Links":null,"Aliases":null,"DriverOpts":null,"GwPriority":0,"NetworkID":"28930a3c99f7e691878b234768c9bcd4bce39ce93e9d8f470b8f0d2638555246","EndpointID":"5e19e622f1c8b4a665d81bcc68fc14c604c1880f1257f81c7e48c85086fd1749","Gateway":"172.19.0.1","IPAddress":"172.19.0.3","MacAddress":"6a:38:40:26:2e:57","IPPrefixLen":16,"IPv6Gateway":"","GlobalIPv6Address":"","GlobalIPv6PrefixLen":0,"DNSNames":["client","c2e9c85f628b"]}}
[exit 0]
```

## `docker run --rm ubuntu sh -c 'ls -l /etc/os-release; stat -c "%s %Y %A %U %G" /usr/lib/os-release; cat /usr/lib/os-release'`

```text
lrwxrwxrwx 1 root root 21 Oct 16 08:37 /etc/os-release -> ../usr/lib/os-release
410 1792139870 -rw-r--r-- root root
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

## `docker run --rm ubuntu:24.04 sh -c 'ls -l /etc/os-release; stat -c "%s %Y %A %U %G" /usr/lib/os-release; cat /usr/lib/os-release'`

```text
lrwxrwxrwx 1 root root 21 Sep  6 14:29 /etc/os-release -> ../usr/lib/os-release
400 1788704983 -rw-r--r-- root root
PRETTY_NAME="Ubuntu 24.04.5 LTS"
NAME="Ubuntu"
VERSION_ID="24.04"
VERSION="24.04.5 LTS (Noble Numbat)"
VERSION_CODENAME=noble
ID=ubuntu
ID_LIKE=debian
HOME_URL="https://www.ubuntu.com/"
SUPPORT_URL="https://help.ubuntu.com/"
BUG_REPORT_URL="https://bugs.launchpad.net/ubuntu/"
PRIVACY_POLICY_URL="https://www.ubuntu.com/legal/terms-and-policies/privacy-policy"
UBUNTU_CODENAME=noble
LOGO=ubuntu-logo
[exit 0]
```

## `docker exec cache redis-cli ping`

```text
PONG
[exit 0]
```

## `docker exec cache sh -c 'redis-cli get nothing | od -c'`

```text
0000000  \n
0000001
[exit 0]
```

## `docker exec -t cache redis-cli get nothing`

```text
(nil)
[exit 0]
```

## `docker exec cache redis-cli nosuchcmd`

```text
ERR unknown command 'nosuchcmd'
[exit 0]
```

## `docker exec pgx psql -U postgres -c 'select 1'`

```text
psql: error: connection to server on socket "/run/postgresql/.s.PGSQL.5432" failed: No such file or directory
	Is the server running locally and accepting connections on that socket?
[exit 2]
```

## `docker exec pgy psql -U postgres -c 'select 1'`

```text
psql: error: connection to server on socket "/var/run/postgresql/.s.PGSQL.5432" failed: No such file or directory
	Is the server running locally and accepting connections on that socket?
[exit 2]
```

## `docker exec pgx psql -c 'select 1'`

```text
psql: error: connection to server on socket "/run/postgresql/.s.PGSQL.5432" failed: No such file or directory
	Is the server running locally and accepting connections on that socket?
[exit 2]
```

## `docker exec webn curl -s localhost`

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

## `docker exec webn curl -s http://client`

```text
(no output)
[exit 7]
```

## `docker exec client wget -qO- http://webn/nope`

```text
wget: server returned error: HTTP/1.1 404 Not Found
[exit 1]
```

## `docker exec client wget -qO- http://client`

```text
wget: can't connect to remote host (172.19.0.3): Connection refused
[exit 1]
```

## `docker logs --tail 1 webn`

```text
172.19.0.3 - - [28/Dec/2026:21:25:29 +0000] "GET /nope HTTP/1.1" 404 154 "-" "Wget" "-"
[exit 0]
```

## `docker exec pgx psql -U postgres -c 'select 1'`

```text
 ?column?
----------
        1
(1 row)
[exit 0]
```

## `docker exec pgy psql -U postgres -c 'select 1'`

```text
 ?column?
----------
        1
(1 row)
[exit 0]
```

## `docker exec pgx psql -U postgres -c '\l'`

```text
                                                    List of databases
   Name    |  Owner   | Encoding | Locale Provider |  Collate   |   Ctype    | Locale | ICU Rules |   Access privileges
-----------+----------+----------+-----------------+------------+------------+--------+-----------+-----------------------
 postgres  | postgres | UTF8     | libc            | en_US.utf8 | en_US.utf8 |        |           |
 template0 | postgres | UTF8     | libc            | en_US.utf8 | en_US.utf8 |        |           | =c/postgres          +
           |          |          |                 |            |            |        |           | postgres=CTc/postgres
 template1 | postgres | UTF8     | libc            | en_US.utf8 | en_US.utf8 |        |           | =c/postgres          +
           |          |          |                 |            |            |        |           | postgres=CTc/postgres
(3 rows)
[exit 0]
```

## `docker exec pgx psql -U postgres -c 'select version()'`

```text
                                         version
------------------------------------------------------------------------------------------
 PostgreSQL 17.12 on x86_64-pc-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit
(1 row)
[exit 0]
```

## `docker exec pgx psql -c 'select 1'`

```text
psql: error: connection to server on socket "/run/postgresql/.s.PGSQL.5432" failed: FATAL:  role "root" does not exist
[exit 2]
```

## `docker exec pgx psql -U nobody -c 'select 1'`

```text
psql: error: connection to server on socket "/run/postgresql/.s.PGSQL.5432" failed: FATAL:  role "nobody" does not exist
[exit 2]
```

## `docker exec webn curl -s localhost/nope`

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

## `docker logs --tail 3 webn`

```text
2026/12/28 21:26:11 [notice] 1#1: start worker process 31
2026/12/28 21:26:16 [error] 30#30: *1 open() "/usr/share/nginx/html/nope" failed (2: No such file or directory), client: ::1, server: localhost, request: "GET /nope HTTP/1.1", host: "localhost"
::1 - - [28/Dec/2026:21:26:16 +0000] "GET /nope HTTP/1.1" 404 154 "-" "curl/8.23.0" "-"
[exit 0]
```

## `docker exec webn curl localhost/nope`

```text
  % Total    % Received % Xferd  Average Speed  Time    Time    Time   Current
                                 Dload  Upload  Total   Spent   Left   Speed

  0      0   0      0   0      0      0      0                              0
100    154 <html>
<head><title>404 Not Found</title></head>
<body>
<center><h1>404 Not Found</h1></center>
<hr><center>nginx/1.31.11</center>
</body>
</html>
100    154   0      0   9543      0                              0
100    154 100    154   0      0   8636      0                              0
100    154 100    154   0      0   8617      0                              0
[exit 0]
```

## `docker exec pgx sh -c "psql -U postgres -c 'select 1' | od -c | tail -n 3"`

```text
0000020   -   -   -   -   -  \n                                   1  \n
0000040   (   1       r   o   w   )  \n  \n
0000051
[exit 0]
```

## `docker exec pgx sh -c "psql -U nobody -c 'select 1' 2>&1 | od -c | tail -n 3"`

```text
0000140       "   n   o   b   o   d   y   "       d   o   e   s       n
0000160   o   t       e   x   i   s   t  \n
0000171
[exit 0]
```

## `docker exec client sh -c 'nslookup webn | od -c | tail -n 4'`

```text
0000140   .   0   .   2  \n  \n   N   o   n   -   a   u   t   h   o   r
0000160   i   t   a   t   i   v   e       a   n   s   w   e   r   :  \n
0000200  \n
0000201
[exit 0]
```

## `docker exec client sh -c 'nslookup nosuchhost 2>&1 | od -c | tail -n 4'`

```text
0000140       c   a   n   '   t       f   i   n   d       n   o   s   u
0000160   c   h   h   o   s   t   :       N   X   D   O   M   A   I   N
0000200  \n  \n
0000202
[exit 0]
```

## `docker exec client sh -c 'nslookup nosuchhost >/dev/null'`

```text
(no output)
[exit 1]
```

## `docker exec client sh -c 'ping -c 1 webn | od -c | tail -n 3'`

```text
0000320   6   /   5   .   1   1   6   /   5   .   1   1   6       m   s
0000340  \n
0000341
[exit 0]
```
