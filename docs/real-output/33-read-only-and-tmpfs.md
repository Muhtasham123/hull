# Real output: Read-only containers and tmpfs

Recorded on 2 January 2027 with Docker client and engine 29.10.2, in the codespace of this project. The terminal was 160 columns wide. Read [README.md](README.md) first for the known oddities. Commands without a prompt are typed in `/home/student`, whose owner is the user with number 1000; this computer calls that user `node`, and the simulator calls it `student`. Color codes were taken out.

## What to take from it

- **Each program words the same refusal in its own way.** busybox and the GNU programs differ.
- **nginx needs two places to write**: `/var/cache/nginx` and `/run`.
- **A tmpfs is empty again after every start.**

## In alpine and ubuntu

Before these blocks: `docker run -d --name rotest -v ronotes:/data:ro -v /home/student/site:/site:ro alpine sleep 1000`, and the same with the name `rodeb` and `ubuntu`, without `/site`. `/data` is empty.

### `docker exec rotest sh -c 'echo x > /data/b'`

```text
sh: line 0: can't create /data/b: Read-only file system
[exit 1]
```

### `docker exec rotest touch /data/b`

```text
touch: /data/b: Read-only file system
[exit 1]
```

### `docker exec rotest mkdir /data/d`

```text
mkdir: can't create directory '/data/d': Read-only file system
[exit 1]
```

### `docker exec rotest cp /etc/hostname /data/h`

```text
cp: can't create '/data/h': Read-only file system
[exit 1]
```

### `docker exec rotest rm -r /data`

```text
rm: can't remove '/data': Resource busy
[exit 1]
```

### `docker exec rotest mv /etc/motd /data/`

```text
mv: can't create '/data/motd': Read-only file system
[exit 1]
```

### `docker exec rotest sh -c 'echo x >> /data/b'`

```text
sh: line 0: can't create /data/b: Read-only file system
[exit 1]
```

### `docker exec rotest chmod 700 /data`

```text
chmod: /data: Read-only file system
[exit 1]
```

### `docker exec rotest chown 1000 /data`

```text
chown: /data: Read-only file system
[exit 1]
```

### `docker exec rodeb sh -c 'echo x > /data/b'`

```text
sh: 1: cannot create /data/b: Read-only file system
[exit 2]
```

### `docker exec rodeb touch /data/b`

```text
touch: cannot touch '/data/b': Read-only file system
[exit 1]
```

### `docker exec rodeb mkdir /data/d`

```text
mkdir: Read-only file system
[exit 1]
```

### `docker exec rodeb cp /etc/hostname /data/h`

```text
cp: cannot create regular file '/data/h': Read-only file system
[exit 1]
```

### `docker exec rodeb rm -r /data`

```text
rm: cannot remove '/data': Device or resource busy
[exit 1]
```

### `docker exec rodeb mv /etc/motd /data/`

```text
mv: cannot stat '/etc/motd': No such file or directory
[exit 1]
```

### `docker exec rodeb sh -c 'echo x >> /data/b'`

```text
sh: 1: cannot create /data/b: Read-only file system
[exit 2]
```

### `docker exec rodeb chmod 700 /data`

```text
chmod: changing permissions of '/data': Read-only file system
[exit 1]
```

### `docker exec rodeb chown 1000 /data`

```text
chown: changing ownership of '/data': Read-only file system
[exit 1]
```

### `docker exec rodeb bash -c 'echo x > /data/b'`

```text
bash: line 1: /data/b: Read-only file system
[exit 1]
```

### `docker exec rotest rm /site/index.html`

```text
rm: can't remove '/site/index.html': Read-only file system
[exit 1]
```

### `docker exec rotest rm -f /site/index.html`

```text
rm: can't remove '/site/index.html': Read-only file system
[exit 1]
```

### `docker exec rotest rm -r /site/sub`

```text
rm: can't remove '/site/sub': Read-only file system
[exit 1]
```

### `docker exec rotest mv /site/index.html /tmp/`

```text
mv: can't remove '/site/index.html': Read-only file system
[exit 1]
```

### `docker exec rotest mv /site/index.html /site/i2.html`

```text
mv: can't rename '/site/index.html': Read-only file system
[exit 1]
```

### `docker exec rotest touch /site/index.html`

```text
touch: /site/index.html: Read-only file system
[exit 1]
```

### `docker exec rotest sh -c 'echo x > /site/index.html'`

```text
sh: line 0: can't create /site/index.html: Read-only file system
[exit 1]
```

### `docker exec rotest cp /etc/motd /site/index.html`

```text
cp: can't create '/site/index.html': File exists
[exit 1]
```

### `docker exec rotest mkdir /site/sub`

```text
mkdir: can't create directory '/site/sub': File exists
[exit 1]
```

### `docker exec rotest mkdir -p /site/sub`

```text
(no output)
[exit 0]
```

### `docker exec rotest rmdir /site/sub`

```text
rmdir: '/site/sub': Read-only file system
[exit 1]
```

### `docker exec rotest rm /data/nope`

```text
rm: can't remove '/data/nope': No such file or directory
[exit 1]
```

### `docker exec rotest rm -f /data/nope`

```text
(no output)
[exit 0]
```

Before the next blocks: `docker run -d --name roroot --read-only alpine sleep 1000` and `docker run -d --name roroot2 --read-only --tmpfs /tmp --tmpfs /run:size=64k ubuntu sleep 1000`

### `docker exec roroot touch /a`

```text
touch: /a: Read-only file system
[exit 1]
```

### `docker exec roroot sh -c 'echo x > /a'`

```text
sh: line 0: can't create /a: Read-only file system
[exit 1]
```

### `docker exec roroot sh -c 'echo x > /etc/hostname'`

```text
sh: line 0: can't create /etc/hostname: Read-only file system
[exit 1]
```

### `docker exec roroot sh -c 'echo x > /etc/motd'`

```text
sh: line 0: can't create /etc/motd: Read-only file system
[exit 1]
```

### `docker exec roroot rm /etc/motd`

```text
rm: can't remove '/etc/motd': Read-only file system
[exit 1]
```

### `docker exec roroot rm -rf /etc/motd`

```text
rm: can't remove '/etc/motd': Read-only file system
[exit 1]
```

### `docker exec roroot mkdir /a`

```text
mkdir: can't create directory '/a': Read-only file system
[exit 1]
```

### `docker exec roroot sh -c 'echo x > /tmp/a'`

```text
sh: line 0: can't create /tmp/a: Read-only file system
[exit 1]
```

### `docker exec roroot sh -c 'echo x > /nosuch/a'`

```text
sh: line 0: can't create /nosuch/a: nonexistent directory
[exit 1]
```

### `docker exec roroot ls -la /tmp`

```text
total 8
drwxrwxrwt    2 root     root          4096 Dec 15 11:44 .
drwxr-xr-x    1 root     root          4096 Jan  2 12:17 ..
[exit 0]
```

### `docker diff roroot`

```text
(no output)
[exit 0]
```

### `docker cp site/index.html roroot:/tmp/`

```text
Error response from daemon: container rootfs is marked read-only
[exit 1]
```

### `docker exec roroot apk add curl`

```text
ERROR: Unable to open log: Read-only file system
[exit 99]
```

### `docker exec roroot2 touch /a`

```text
touch: cannot touch '/a': Read-only file system
[exit 1]
```

### `docker exec roroot2 bash -c 'echo hi > /tmp/a; cat /tmp/a; ls -la /tmp; ls -ld /tmp /run'`

```text
hi
total 8
drwxrwxrwt 2 root root   60 Jan  2 12:17 .
drwxr-xr-x 1 root root 4096 Jan  2 12:17 ..
-rw-r--r-- 1 root root    3 Jan  2 12:17 a
drwxr-xr-x 2 root root 40 Jan  2 12:17 /run
drwxrwxrwt 2 root root 60 Jan  2 12:17 /tmp
[exit 0]
```

### `docker exec roroot2 sh -c 'echo x > /a'`

```text
sh: 1: cannot create /a: Read-only file system
[exit 2]
```

### `docker exec roroot2 rm /etc/hostname`

```text
rm: cannot remove '/etc/hostname': Read-only file system
[exit 1]
```

### `docker exec roroot2 rm /etc/passwd`

```text
rm: cannot remove '/etc/passwd': Read-only file system
[exit 1]
```

### `docker exec roroot2 mkdir /a`

```text
mkdir: Read-only file system
[exit 1]
```

### `docker exec roroot2 cp /etc/passwd /p`

```text
cp: cannot create regular file '/p': Read-only file system
[exit 1]
```

### `docker exec roroot2 mv /etc/passwd /p`

```text
mv: cannot move '/etc/passwd' to '/p': Read-only file system
[exit 1]
```

### `docker exec roroot2 mv /etc/passwd /tmp/p`

```text
mv: cannot remove '/etc/passwd': Read-only file system
[exit 1]
```

### `docker exec roroot2 bash -c 'cat /usr/bin/bash > /run/big'`

```text
cat: /usr/bin/bash: No space left on device
[exit 1]
```

### `docker exec roroot2 cp /usr/bin/bash /run/big2`

```text
cp: error writing '/run/big2': No space left on device
[exit 1]
```

### `docker exec roroot2 ls -la /run`

```text
total 68
drwxr-xr-x 2 root root    80 Jan  2 12:17 .
drwxr-xr-x 1 root root  4096 Jan  2 12:17 ..
-rw-r--r-- 1 root root 65536 Jan  2 12:17 big
-rwxr-xr-x 1 root root     0 Jan  2 12:17 big2
[exit 0]
```

### `docker restart -t 0 roroot2`

```text
roroot2
[exit 0]
```

### `docker exec roroot2 ls -la /tmp`

```text
total 4
drwxrwxrwt 2 root root   40 Jan  2 12:17 .
drwxr-xr-x 1 root root 4096 Jan  2 12:17 ..
[exit 0]
```

### `docker diff roroot2`

```text
(no output)
[exit 0]
```

### `docker run --rm --tmpfs /data alpine ls -ld /data`

```text
drwxrwxrwt    2 root     root            40 Jan  2 12:17 /data
[exit 0]
```

### `docker run --rm --mount type=tmpfs,target=/data alpine ls -ld /data`

```text
drwxrwxrwt    2 root     root            40 Jan  2 12:17 /data
[exit 0]
```

### `docker run --rm --mount type=tmpfs,target=/data ubuntu ls -la /data`

```text
total 4
drwxrwxrwt 2 root root   40 Jan  2 12:17 .
drwxr-xr-x 1 root root 4096 Jan  2 12:17 ..
[exit 0]
```

### `docker run --rm --tmpfs /etc/nginx nginx:alpine ls -la /etc/nginx`

```text
total 4
drwxr-xr-x    2 root     root            40 Jan  2 12:17 .
drwxr-xr-x    1 root     root          4096 Jan  2 12:17 ..
[exit 0]
```

### `docker run --rm --tmpfs /data:ro alpine touch /data/a`

```text
touch: /data/a: Read-only file system
[exit 1]
```

### `docker run --rm --tmpfs /data alpine df -h /data`

```text
Filesystem                Size      Used Available Use% Mounted on
tmpfs                     7.8G         0      7.8G   0% /data
[exit 0]
```

### `docker run --rm --tmpfs /data:size=64m alpine df -h /data`

```text
Filesystem                Size      Used Available Use% Mounted on
tmpfs                    64.0M         0     64.0M   0% /data
[exit 0]
```

### `docker run --rm --tmpfs /data:size=1m alpine sh -c 'head -c 2000000 /dev/zero > /data/big'`

```text
head: standard output: I/O error
[exit 1]
```

### `docker run --rm --read-only -v ronotes:/data alpine sh -c 'echo saved > /data/a; cat /data/a; echo no > /b'`

```text
sh: line 0: can't create /b: Read-only file system
saved
[exit 1]
```

### `docker run --rm --read-only -v ronotes:/newfolder alpine ls -l /newfolder`

```text
total 4
-rw-r--r--    1 root     root             6 Jan  2 12:18 a
[exit 0]
```

### `docker run --name rox --read-only --tmpfs /var/newfolder alpine ls -ld /var/newfolder`

```text
drwxrwxrwt    2 root     root            40 Jan  2 12:18 /var/newfolder
[exit 0]
```

### `docker diff rox`

```text
C /var
A /var/newfolder
[exit 0]
```

### `docker run --rm --read-only alpine cat /etc/hostname`

```text
12418fcdda26
[exit 0]
```

## nginx, redis and postgres

Started with `docker run -d --name rn1 --read-only nginx:alpine`

### `docker logs rn1`

```text
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: can not modify /etc/nginx/conf.d/default.conf (read-only file system?)
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2027/01/02 12:17:45 [emerg] 1#1: mkdir() "/var/cache/nginx/client_temp" failed (30: Read-only file system)
nginx: [emerg] mkdir() "/var/cache/nginx/client_temp" failed (30: Read-only file system)
[exit 0]
```

### `docker ps -a --filter name=^rn1$ --format '{{.Status}}'`

```text
Exited (1) 20 seconds ago
[exit 0]
```

Started with `docker run -d --name rn2 --read-only --tmpfs /run --tmpfs /var/cache/nginx nginx:alpine`

### `docker logs rn2`

```text
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: can not modify /etc/nginx/conf.d/default.conf (read-only file system?)
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2027/01/02 12:17:45 [notice] 1#1: using the "epoll" event method
2027/01/02 12:17:45 [notice] 1#1: nginx/1.31.11
2027/01/02 12:17:45 [notice] 1#1: built by gcc 15.2.0 (Alpine 15.2.0)
2027/01/02 12:17:45 [notice] 1#1: OS: Linux 6.8.0-1073-azure
2027/01/02 12:17:45 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1024:524288
2027/01/02 12:17:45 [notice] 1#1: start worker processes
2027/01/02 12:17:45 [notice] 1#1: start worker process 22
2027/01/02 12:17:45 [notice] 1#1: start worker process 23
2027/01/02 12:17:45 [notice] 1#1: start worker process 24
2027/01/02 12:17:45 [notice] 1#1: start worker process 25
[exit 0]
```

### `docker ps -a --filter name=^rn2$ --format '{{.Status}}'`

```text
Up 19 seconds
[exit 0]
```

Started with `docker run -d --name rn3 --read-only nginx`

### `docker logs rn3`

```text
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: can not modify /etc/nginx/conf.d/default.conf (read-only file system?)
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2027/01/02 12:17:46 [emerg] 1#1: mkdir() "/var/cache/nginx/client_temp" failed (30: Read-only file system)
nginx: [emerg] mkdir() "/var/cache/nginx/client_temp" failed (30: Read-only file system)
[exit 0]
```

### `docker ps -a --filter name=^rn3$ --format '{{.Status}}'`

```text
Exited (1) 19 seconds ago
[exit 0]
```

Started with `docker run -d --name rn4 --read-only --tmpfs /run --tmpfs /var/cache/nginx nginx`

### `docker logs rn4`

```text
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: can not modify /etc/nginx/conf.d/default.conf (read-only file system?)
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2027/01/02 12:17:46 [notice] 1#1: using the "epoll" event method
2027/01/02 12:17:46 [notice] 1#1: nginx/1.31.11
2027/01/02 12:17:46 [notice] 1#1: built by gcc 14.2.0 (Debian 14.2.0-19)
2027/01/02 12:17:46 [notice] 1#1: OS: Linux 6.8.0-1073-azure
2027/01/02 12:17:46 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1024:524288
2027/01/02 12:17:46 [notice] 1#1: start worker processes
2027/01/02 12:17:46 [notice] 1#1: start worker process 20
2027/01/02 12:17:46 [notice] 1#1: start worker process 21
2027/01/02 12:17:46 [notice] 1#1: start worker process 22
2027/01/02 12:17:46 [notice] 1#1: start worker process 23
[exit 0]
```

### `docker ps -a --filter name=^rn4$ --format '{{.Status}}'`

```text
Up 19 seconds
[exit 0]
```

Started with `docker run -d --name rn5 --read-only --tmpfs /var/cache/nginx nginx:alpine`

### `docker logs rn5`

```text
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: can not modify /etc/nginx/conf.d/default.conf (read-only file system?)
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2027/01/02 12:17:47 [notice] 1#1: using the "epoll" event method
2027/01/02 12:17:47 [notice] 1#1: nginx/1.31.11
2027/01/02 12:17:47 [notice] 1#1: built by gcc 15.2.0 (Alpine 15.2.0)
2027/01/02 12:17:47 [notice] 1#1: OS: Linux 6.8.0-1073-azure
2027/01/02 12:17:47 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1024:524288
2027/01/02 12:17:47 [emerg] 1#1: open() "/run/nginx.pid" failed (30: Read-only file system)
nginx: [emerg] open() "/run/nginx.pid" failed (30: Read-only file system)
[exit 0]
```

### `docker ps -a --filter name=^rn5$ --format '{{.Status}}'`

```text
Exited (1) 18 seconds ago
[exit 0]
```

Started with `docker run -d --name rn6 --read-only --tmpfs /run nginx:alpine`

### `docker logs rn6`

```text
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: can not modify /etc/nginx/conf.d/default.conf (read-only file system?)
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2027/01/02 12:17:47 [emerg] 1#1: mkdir() "/var/cache/nginx/client_temp" failed (30: Read-only file system)
nginx: [emerg] mkdir() "/var/cache/nginx/client_temp" failed (30: Read-only file system)
[exit 0]
```

### `docker ps -a --filter name=^rn6$ --format '{{.Status}}'`

```text
Exited (1) 18 seconds ago
[exit 0]
```

Started with `docker run -d --name rn7 -v /home/student/emptyconf:/etc/nginx/conf.d nginx:alpine`

### `docker logs rn7`

```text
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: /etc/nginx/conf.d/default.conf is not a file or does not exist
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2027/01/02 12:17:48 [notice] 1#1: using the "epoll" event method
2027/01/02 12:17:48 [notice] 1#1: nginx/1.31.11
2027/01/02 12:17:48 [notice] 1#1: built by gcc 15.2.0 (Alpine 15.2.0)
2027/01/02 12:17:48 [notice] 1#1: OS: Linux 6.8.0-1073-azure
2027/01/02 12:17:48 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1024:524288
2027/01/02 12:17:48 [notice] 1#1: start worker processes
2027/01/02 12:17:48 [notice] 1#1: start worker process 20
2027/01/02 12:17:48 [notice] 1#1: start worker process 21
2027/01/02 12:17:48 [notice] 1#1: start worker process 22
2027/01/02 12:17:48 [notice] 1#1: start worker process 23
[exit 0]
```

### `docker ps -a --filter name=^rn7$ --format '{{.Status}}'`

```text
Up 18 seconds
[exit 0]
```

Started with `docker run -d --name rn8 -v /home/student/site:/usr/share/nginx/html:ro nginx:alpine`

### `docker logs rn8`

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
2027/01/02 12:17:48 [notice] 1#1: using the "epoll" event method
2027/01/02 12:17:48 [notice] 1#1: nginx/1.31.11
2027/01/02 12:17:48 [notice] 1#1: built by gcc 15.2.0 (Alpine 15.2.0)
2027/01/02 12:17:48 [notice] 1#1: OS: Linux 6.8.0-1073-azure
2027/01/02 12:17:48 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1024:524288
2027/01/02 12:17:48 [notice] 1#1: start worker processes
2027/01/02 12:17:48 [notice] 1#1: start worker process 29
2027/01/02 12:17:48 [notice] 1#1: start worker process 30
2027/01/02 12:17:48 [notice] 1#1: start worker process 31
2027/01/02 12:17:48 [notice] 1#1: start worker process 32
[exit 0]
```

### `docker ps -a --filter name=^rn8$ --format '{{.Status}}'`

```text
Up 17 seconds
[exit 0]
```

Started with `docker run -d --name rn9 --read-only --tmpfs /var/cache/nginx --tmpfs /var/run nginx:alpine`

### `docker logs rn9`

```text
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: can not modify /etc/nginx/conf.d/default.conf (read-only file system?)
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2027/01/02 12:17:49 [notice] 1#1: using the "epoll" event method
2027/01/02 12:17:49 [notice] 1#1: nginx/1.31.11
2027/01/02 12:17:49 [notice] 1#1: built by gcc 15.2.0 (Alpine 15.2.0)
2027/01/02 12:17:49 [notice] 1#1: OS: Linux 6.8.0-1073-azure
2027/01/02 12:17:49 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1024:524288
2027/01/02 12:17:49 [notice] 1#1: start worker processes
2027/01/02 12:17:49 [notice] 1#1: start worker process 20
2027/01/02 12:17:49 [notice] 1#1: start worker process 21
2027/01/02 12:17:49 [notice] 1#1: start worker process 22
2027/01/02 12:17:49 [notice] 1#1: start worker process 23
[exit 0]
```

### `docker ps -a --filter name=^rn9$ --format '{{.Status}}'`

```text
Up 17 seconds
[exit 0]
```

Started with `docker run -d --name rn10 --read-only --tmpfs /var/cache/nginx --tmpfs /var/run nginx`

### `docker logs rn10`

```text
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: can not modify /etc/nginx/conf.d/default.conf (read-only file system?)
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
2027/01/02 12:17:49 [notice] 1#1: using the "epoll" event method
2027/01/02 12:17:49 [notice] 1#1: nginx/1.31.11
2027/01/02 12:17:49 [notice] 1#1: built by gcc 14.2.0 (Debian 14.2.0-19)
2027/01/02 12:17:49 [notice] 1#1: OS: Linux 6.8.0-1073-azure
2027/01/02 12:17:49 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1024:524288
2027/01/02 12:17:49 [notice] 1#1: start worker processes
2027/01/02 12:17:49 [notice] 1#1: start worker process 21
2027/01/02 12:17:49 [notice] 1#1: start worker process 22
2027/01/02 12:17:49 [notice] 1#1: start worker process 23
2027/01/02 12:17:49 [notice] 1#1: start worker process 24
[exit 0]
```

### `docker ps -a --filter name=^rn10$ --format '{{.Status}}'`

```text
Up 16 seconds
[exit 0]
```

Started with `docker run -d --name rr1 --read-only redis:alpine`

### `docker logs rr1`

```text
Starting Redis Server
1:C 02 Jan 2027 12:17:50.619 # WARNING Memory overcommit must be enabled! Without it, a background save or replication may fail under low memory condition. Being disabled, it can also cause failures without low memory condition, see https://github.com/jemalloc/jemalloc/issues/1328. To fix this issue add 'vm.overcommit_memory = 1' to /etc/sysctl.conf and then reboot or run the command 'sysctl vm.overcommit_memory=1' for this to take effect.
1:C 02 Jan 2027 12:17:50.619 * oO0OoO0OoO0Oo Redis is starting oO0OoO0OoO0Oo
1:C 02 Jan 2027 12:17:50.619 * Redis version=8.12.2, bits=64, commit=00000000, modified=1, pid=1, just started
1:C 02 Jan 2027 12:17:50.619 * Configuration loaded
1:M 02 Jan 2027 12:17:50.620 * Increased maximum number of open files to 10032 (it was originally set to 1024).
1:M 02 Jan 2027 12:17:50.652 * monotonic clock: X86 TSC @ 2445 ticks/us
1:M 02 Jan 2027 12:17:50.656 * Running mode=standalone, port=6379.
1:M 02 Jan 2027 12:17:50.661 * <bf> RedisBloom version 8.12.0 (Git=unknown)
1:M 02 Jan 2027 12:17:50.663 * <bf> Registering configuration options: [
1:M 02 Jan 2027 12:17:50.663 * <bf> 	{ bf-error-rate       :      0.01 }
1:M 02 Jan 2027 12:17:50.663 * <bf> 	{ bf-initial-size     :       100 }
1:M 02 Jan 2027 12:17:50.663 * <bf> 	{ bf-expansion-factor :         2 }
1:M 02 Jan 2027 12:17:50.663 * <bf> 	{ cf-bucket-size      :         2 }
1:M 02 Jan 2027 12:17:50.663 * <bf> 	{ cf-initial-size     :      1024 }
1:M 02 Jan 2027 12:17:50.663 * <bf> 	{ cf-max-iterations   :        20 }
1:M 02 Jan 2027 12:17:50.663 * <bf> 	{ cf-expansion-factor :         1 }
1:M 02 Jan 2027 12:17:50.663 * <bf> 	{ cf-max-expansions   :        32 }
1:M 02 Jan 2027 12:17:50.663 * <bf> ]
1:M 02 Jan 2027 12:17:50.664 * Module 'bf' loaded from /usr/local/lib/redis/modules//redisbloom.so
1:M 02 Jan 2027 12:17:51.044 * <search> search-workers default: 4 (min of MAX_WORKER_THREADS=16 and CPU cores)
1:M 02 Jan 2027 12:17:51.053 * <search> Redis version found by RedisSearch : 8.12.2 - oss
1:M 02 Jan 2027 12:17:51.054 * <search> RediSearch version 8.12.1 (Git=)
1:M 02 Jan 2027 12:17:51.054 * <search> gc: ON, prefix min length: 2, min word length to stem: 4, prefix max expansions: 200, query timeout (ms): 500, timeout policy: return, oom policy: return, cursor read size: 1000, cursor max idle (ms): 300000, max doctable size: 1000000, max number of search results:  1000000, default scorer: BM25STD,
1:M 02 Jan 2027 12:17:51.054 * <search> Initialized thread pools!
1:M 02 Jan 2027 12:17:51.054 * <search> Enabled workers threadpool of size 4
1:M 02 Jan 2027 12:17:51.058 * <search> Subscribe to config changes
1:M 02 Jan 2027 12:17:51.058 * <search> Subscribe to cluster slot migration events
1:M 02 Jan 2027 12:17:51.058 * <search> Subscribe to cluster topology change events
1:M 02 Jan 2027 12:17:51.058 * <search> Enabled role change notification
1:M 02 Jan 2027 12:17:51.059 * <search> Cluster configuration: AUTO partitions, type: 0, coordinator timeout: 0ms
1:M 02 Jan 2027 12:17:51.061 * Module 'search' loaded from /usr/local/lib/redis/modules//redisearch.so
1:M 02 Jan 2027 12:17:51.072 * <timeseries> RedisTimeSeries version 81200, git_sha=
1:M 02 Jan 2027 12:17:51.072 * <timeseries> Redis version found by RedisTimeSeries : 8.12.2 - oss
1:M 02 Jan 2027 12:17:51.072 * <timeseries> Registering configuration options: [
1:M 02 Jan 2027 12:17:51.072 * <timeseries> 	{ ts-compaction-policy   :              }
1:M 02 Jan 2027 12:17:51.072 * <timeseries> 	{ ts-num-threads         :            3 }
1:M 02 Jan 2027 12:17:51.072 * <timeseries> 	{ ts-libmr-protocol      :     INTERNAL }
1:M 02 Jan 2027 12:17:51.072 * <timeseries> 	{ ts-retention-policy    :            0 }
1:M 02 Jan 2027 12:17:51.072 * <timeseries> 	{ ts-duplicate-policy    :        block }
1:M 02 Jan 2027 12:17:51.072 * <timeseries> 	{ ts-chunk-size-bytes    :         4096 }
1:M 02 Jan 2027 12:17:51.072 * <timeseries> 	{ ts-encoding            :   compressed }
1:M 02 Jan 2027 12:17:51.072 * <timeseries> 	{ ts-ignore-max-time-diff:            0 }
1:M 02 Jan 2027 12:17:51.072 * <timeseries> 	{ ts-ignore-max-val-diff :     0.000000 }
1:M 02 Jan 2027 12:17:51.072 * <timeseries> 	{ ts-topology-events     :         true }
1:M 02 Jan 2027 12:17:51.072 * <timeseries> ]
1:M 02 Jan 2027 12:17:51.074 * <timeseries> Detected redis oss (cluster-enabled=no)
1:M 02 Jan 2027 12:17:51.075 * <timeseries> Subscribe to ASM events
1:M 02 Jan 2027 12:17:51.075 * <timeseries> Subscribe to topology changes events
1:M 02 Jan 2027 12:17:51.075 * <timeseries> Enabled diskless replication
1:M 02 Jan 2027 12:17:51.075 * Module 'timeseries' loaded from /usr/local/lib/redis/modules//redistimeseries.so
1:M 02 Jan 2027 12:17:51.306 * <ReJSON> Created new data type 'ReJSON-RL'
1:M 02 Jan 2027 12:17:51.312 * <ReJSON> version: 81200 git sha: unknown branch: unknown
1:M 02 Jan 2027 12:17:51.312 * <ReJSON> Exported RedisJSON_V1 API
1:M 02 Jan 2027 12:17:51.312 * <ReJSON> Exported RedisJSON_V2 API
1:M 02 Jan 2027 12:17:51.312 * <ReJSON> Exported RedisJSON_V3 API
1:M 02 Jan 2027 12:17:51.312 * <ReJSON> Exported RedisJSON_V4 API
1:M 02 Jan 2027 12:17:51.312 * <ReJSON> Exported RedisJSON_V5 API
1:M 02 Jan 2027 12:17:51.312 * <ReJSON> Exported RedisJSON_V6 API
1:M 02 Jan 2027 12:17:51.312 * <ReJSON> Exported RedisJSON_V7 API
1:M 02 Jan 2027 12:17:51.312 * <ReJSON> Exported RedisJSON_V8 API
1:M 02 Jan 2027 12:17:51.312 * <ReJSON> Exported RedisJSON_V9 API
1:M 02 Jan 2027 12:17:51.312 * <ReJSON> Exported RedisJSON_V10 API
1:M 02 Jan 2027 12:17:51.312 * <ReJSON> Enabled diskless replication
1:M 02 Jan 2027 12:17:51.312 * <ReJSON> Initialized shared string cache, thread safe: true.
1:M 02 Jan 2027 12:17:51.313 * Module 'ReJSON' loaded from /usr/local/lib/redis/modules//rejson.so
1:M 02 Jan 2027 12:17:51.313 * <search> Acquired RedisJSON_V10 API
1:M 02 Jan 2027 12:17:51.313 * Server initialized
1:M 02 Jan 2027 12:17:51.316 * Ready to accept connections tcp
1:M 02 Jan 2027 12:17:51.316 # WARNING: Redis does not require authentication and is not protected by network restrictions. Redis will accept connections from any IP address on any network interface.
[exit 0]
```

### `docker ps -a --filter name=^rr1$ --format '{{.Status}}'`

```text
Up 16 seconds
[exit 0]
```

Started with `docker run -d --name rr2 --read-only redis`

### `docker logs rr2`

```text
Warning: cannot change owner to 'redis' for '.': chown: changing ownership of '.': Read-only file system. Use SKIP_FIX_PERMS=1 to skip permission changes.
Warning: cannot change mode to 'u+rwx' for '.': chmod: changing permissions of '.': Read-only file system. Use SKIP_FIX_PERMS=1 to skip permission changes.
Starting Redis Server
1:C 02 Jan 2027 12:17:50.700 # WARNING Memory overcommit must be enabled! Without it, a background save or replication may fail under low memory condition. Being disabled, it can also cause failures without low memory condition, see https://github.com/jemalloc/jemalloc/issues/1328. To fix this issue add 'vm.overcommit_memory = 1' to /etc/sysctl.conf and then reboot or run the command 'sysctl vm.overcommit_memory=1' for this to take effect.
1:C 02 Jan 2027 12:17:50.700 * oO0OoO0OoO0Oo Redis is starting oO0OoO0OoO0Oo
1:C 02 Jan 2027 12:17:50.700 * Redis version=8.12.2, bits=64, commit=00000000, modified=1, pid=1, just started
1:C 02 Jan 2027 12:17:50.700 * Configuration loaded
1:M 02 Jan 2027 12:17:50.701 * Increased maximum number of open files to 10032 (it was originally set to 1024).
1:M 02 Jan 2027 12:17:50.732 * monotonic clock: X86 TSC @ 2445 ticks/us
1:M 02 Jan 2027 12:17:50.734 * Running mode=standalone, port=6379.
1:M 02 Jan 2027 12:17:50.735 * <bf> RedisBloom version 8.12.0 (Git=unknown)
1:M 02 Jan 2027 12:17:50.735 * <bf> Registering configuration options: [
1:M 02 Jan 2027 12:17:50.735 * <bf> 	{ bf-error-rate       :      0.01 }
1:M 02 Jan 2027 12:17:50.735 * <bf> 	{ bf-initial-size     :       100 }
1:M 02 Jan 2027 12:17:50.735 * <bf> 	{ bf-expansion-factor :         2 }
1:M 02 Jan 2027 12:17:50.735 * <bf> 	{ cf-bucket-size      :         2 }
1:M 02 Jan 2027 12:17:50.735 * <bf> 	{ cf-initial-size     :      1024 }
1:M 02 Jan 2027 12:17:50.735 * <bf> 	{ cf-max-iterations   :        20 }
1:M 02 Jan 2027 12:17:50.735 * <bf> 	{ cf-expansion-factor :         1 }
1:M 02 Jan 2027 12:17:50.735 * <bf> 	{ cf-max-expansions   :        32 }
1:M 02 Jan 2027 12:17:50.735 * <bf> ]
1:M 02 Jan 2027 12:17:50.736 * Module 'bf' loaded from /usr/local/lib/redis/modules//redisbloom.so
1:M 02 Jan 2027 12:17:50.762 * <search> search-workers default: 4 (min of MAX_WORKER_THREADS=16 and CPU cores)
1:M 02 Jan 2027 12:17:50.762 * <search> Redis version found by RedisSearch : 8.12.2 - oss
1:M 02 Jan 2027 12:17:50.762 * <search> RediSearch version 8.12.1 (Git=)
1:M 02 Jan 2027 12:17:50.763 * <search> gc: ON, prefix min length: 2, min word length to stem: 4, prefix max expansions: 200, query timeout (ms): 500, timeout policy: return, oom policy: return, cursor read size: 1000, cursor max idle (ms): 300000, max doctable size: 1000000, max number of search results:  1000000, default scorer: BM25STD,
1:M 02 Jan 2027 12:17:50.763 * <search> Initialized thread pools!
1:M 02 Jan 2027 12:17:50.763 * <search> Enabled workers threadpool of size 4
1:M 02 Jan 2027 12:17:50.763 * <search> Subscribe to config changes
1:M 02 Jan 2027 12:17:50.763 * <search> Subscribe to cluster slot migration events
1:M 02 Jan 2027 12:17:50.763 * <search> Subscribe to cluster topology change events
1:M 02 Jan 2027 12:17:50.763 * <search> Enabled role change notification
1:M 02 Jan 2027 12:17:50.764 * <search> Cluster configuration: AUTO partitions, type: 0, coordinator timeout: 0ms
1:M 02 Jan 2027 12:17:50.764 * Module 'search' loaded from /usr/local/lib/redis/modules//redisearch.so
1:M 02 Jan 2027 12:17:50.765 * <timeseries> RedisTimeSeries version 81200, git_sha=
1:M 02 Jan 2027 12:17:50.765 * <timeseries> Redis version found by RedisTimeSeries : 8.12.2 - oss
1:M 02 Jan 2027 12:17:50.765 * <timeseries> Registering configuration options: [
1:M 02 Jan 2027 12:17:50.765 * <timeseries> 	{ ts-compaction-policy   :              }
1:M 02 Jan 2027 12:17:50.765 * <timeseries> 	{ ts-num-threads         :            3 }
1:M 02 Jan 2027 12:17:50.765 * <timeseries> 	{ ts-libmr-protocol      :     INTERNAL }
1:M 02 Jan 2027 12:17:50.765 * <timeseries> 	{ ts-retention-policy    :            0 }
1:M 02 Jan 2027 12:17:50.765 * <timeseries> 	{ ts-duplicate-policy    :        block }
1:M 02 Jan 2027 12:17:50.765 * <timeseries> 	{ ts-chunk-size-bytes    :         4096 }
1:M 02 Jan 2027 12:17:50.765 * <timeseries> 	{ ts-encoding            :   compressed }
1:M 02 Jan 2027 12:17:50.765 * <timeseries> 	{ ts-ignore-max-time-diff:            0 }
1:M 02 Jan 2027 12:17:50.765 * <timeseries> 	{ ts-ignore-max-val-diff :     0.000000 }
1:M 02 Jan 2027 12:17:50.765 * <timeseries> 	{ ts-topology-events     :         true }
1:M 02 Jan 2027 12:17:50.765 * <timeseries> ]
1:M 02 Jan 2027 12:17:50.765 * <timeseries> Detected redis oss (cluster-enabled=no)
1:M 02 Jan 2027 12:17:50.765 * <timeseries> Subscribe to ASM events
1:M 02 Jan 2027 12:17:50.765 * <timeseries> Subscribe to topology changes events
1:M 02 Jan 2027 12:17:50.765 * <timeseries> Enabled diskless replication
1:M 02 Jan 2027 12:17:50.767 * Module 'timeseries' loaded from /usr/local/lib/redis/modules//redistimeseries.so
1:M 02 Jan 2027 12:17:50.767 * <ReJSON> Created new data type 'ReJSON-RL'
1:M 02 Jan 2027 12:17:50.767 * <ReJSON> version: 81200 git sha: unknown branch: unknown
1:M 02 Jan 2027 12:17:50.768 * <ReJSON> Exported RedisJSON_V1 API
1:M 02 Jan 2027 12:17:50.768 * <ReJSON> Exported RedisJSON_V2 API
1:M 02 Jan 2027 12:17:50.768 * <ReJSON> Exported RedisJSON_V3 API
1:M 02 Jan 2027 12:17:50.768 * <ReJSON> Exported RedisJSON_V4 API
1:M 02 Jan 2027 12:17:50.768 * <ReJSON> Exported RedisJSON_V5 API
1:M 02 Jan 2027 12:17:50.768 * <ReJSON> Exported RedisJSON_V6 API
1:M 02 Jan 2027 12:17:50.768 * <ReJSON> Exported RedisJSON_V7 API
1:M 02 Jan 2027 12:17:50.768 * <ReJSON> Exported RedisJSON_V8 API
1:M 02 Jan 2027 12:17:50.768 * <ReJSON> Exported RedisJSON_V9 API
1:M 02 Jan 2027 12:17:50.768 * <ReJSON> Exported RedisJSON_V10 API
1:M 02 Jan 2027 12:17:50.768 * <ReJSON> Enabled diskless replication
1:M 02 Jan 2027 12:17:50.768 * <ReJSON> Initialized shared string cache, thread safe: true.
1:M 02 Jan 2027 12:17:50.768 * Module 'ReJSON' loaded from /usr/local/lib/redis/modules//rejson.so
1:M 02 Jan 2027 12:17:50.768 * <search> Acquired RedisJSON_V10 API
1:M 02 Jan 2027 12:17:50.768 * Server initialized
1:M 02 Jan 2027 12:17:50.768 * Ready to accept connections tcp
1:M 02 Jan 2027 12:17:50.768 # WARNING: Redis does not require authentication and is not protected by network restrictions. Redis will accept connections from any IP address on any network interface.
[exit 0]
```

### `docker ps -a --filter name=^rr2$ --format '{{.Status}}'`

```text
Up 16 seconds
[exit 0]
```

Started with `docker run -d --name rp1 --read-only postgres:17-alpine`

### `docker logs rp1`

```text
chmod: /run/postgresql: Read-only file system
chmod: /run/postgresql: Read-only file system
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
sh: line 0: locale: not found
2027-01-02 12:17:53.064 UTC [35] WARNING:  no usable system locales were found
performing post-bootstrap initialization ... ok
syncing data to disk ... ok


Success. You can now start the database server using:

    pg_ctl -D /var/lib/postgresql/data -l logfile start

initdb: warning: enabling "trust" authentication for local connections
initdb: hint: You can change this by editing pg_hba.conf or using the option -A, or --auth-local and --auth-host, the next time you run initdb.
waiting for server to start....2027-01-02 12:17:55.407 UTC [41] LOG:  starting PostgreSQL 17.12 on x86_64-pc-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit
2027-01-02 12:17:55.407 UTC [41] FATAL:  could not create lock file "/run/postgresql/.s.PGSQL.5432.lock": Read-only file system
2027-01-02 12:17:55.410 UTC [41] LOG:  database system is shut down
 stopped waiting
pg_ctl: could not start server
Examine the log output.
[exit 0]
```

### `docker ps -a --filter name=^rp1$ --format '{{.Status}}'`

```text
Exited (1) 11 seconds ago
[exit 0]
```

Started with `docker run -d --name rp2 --read-only postgres`

### `docker logs rp2`

```text
chmod: changing permissions of '/run/postgresql': Read-only file system
chmod: changing permissions of '/run/postgresql': Read-only file system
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
waiting for server to start....2027-01-02 12:17:55.410 UTC [54] LOG:  starting PostgreSQL 19.0 (Debian 19.0-2.pgdg13+1) on x86_64-pc-linux-gnu, compiled by gcc (Debian 14.2.0-19) 14.2.0, 64-bit
2027-01-02 12:17:55.410 UTC [54] FATAL:  could not create lock file "/var/run/postgresql/.s.PGSQL.5432.lock": Read-only file system
2027-01-02 12:17:55.414 UTC [54] LOG:  database system is shut down
 stopped waiting
pg_ctl: could not start server
Examine the log output.
[exit 0]
```

### `docker ps -a --filter name=^rp2$ --format '{{.Status}}'`

```text
Exited (1) 11 seconds ago
[exit 0]
```

### `docker diff rn2`

```text
(no output)
[exit 0]
```

### `docker exec rn2 ls -la /run /var/cache/nginx`

```text
/run:
total 8
drwxr-xr-x    2 root     root            60 Jan  2 12:17 .
drwxr-xr-x    1 root     root          4096 Jan  2 12:17 ..
-rw-r--r--    1 root     root             2 Jan  2 12:17 nginx.pid

/var/cache/nginx:
total 4
drwxr-xr-x    7 root     root           140 Jan  2 12:17 .
drwxr-xr-x    1 root     root          4096 Dec  9 21:18 ..
drwx------    2 nginx    root            40 Jan  2 12:17 client_temp
drwx------    2 nginx    root            40 Jan  2 12:17 fastcgi_temp
drwx------    2 nginx    root            40 Jan  2 12:17 proxy_temp
drwx------    2 nginx    root            40 Jan  2 12:17 scgi_temp
drwx------    2 nginx    root            40 Jan  2 12:17 uwsgi_temp
[exit 0]
```
