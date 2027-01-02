# Real output: Volumes in disk usage and prune

Recorded on 2 January 2027 with Docker client and engine 29.10.2, in the codespace of this project. The terminal was 160 columns wide. Read [README.md](README.md) first for the known oddities. Commands without a prompt are typed in `/home/student`, whose owner is the user with number 1000; this computer calls that user `node`, and the simulator calls it `student`. Color codes were taken out.

## What to take from it

- **The size of a volume is the sum of the bytes of its files.** Folders and links count nothing.
- **`docker system prune` keeps volumes.** With `--volumes` it removes the ones without a name that no container uses.
- **A volume is reclaimable** when no container has it, running or stopped.

## Disk usage and prune

Before these blocks, side by side: `docker run -d --name db -e POSTGRES_PASSWORD=secret postgres:17-alpine`, the same as `db19` with `postgres`, `docker run -d --name cache redis:alpine`, the same as `cache2` with `redis`, `docker run -d --name web -v html:/usr/share/nginx/html nginx:alpine`, `docker run --name done1 -v notes:/data alpine sh -c 'echo hello > /data/a; mkdir /data/sub; echo 12345 > /data/sub/b'`, `docker volume create spare`, and `docker run --rm -v spare2:/d alpine sh -c 'echo abc > /d/x; ln -s /etc/motd /d/link'`.

### `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          16        6         2.927GB   1.413GB (48%)
Containers      6         5         139.3kB   8.192kB (5%)
Local Volumes   6         4         80.91MB   13B (0%)
Build Cache     27        0         106.9MB   44.06MB
[exit 0]
```

### `docker system df -v`

```text
Images space usage:

REPOSITORY   TAG           IMAGE ID       CREATED          SIZE      SHARED SIZE   UNIQUE SIZE   CONTAINERS
snap         1             c6297fdff136   52 minutes ago   13MB      13MB          10.09kB       0
python       3.14-slim     6d1ef73b35eb   2 weeks ago      182MB     117.9MB       63.85MB       0
node         24-slim       57701ab7c5e9   2 weeks ago      333MB     0B            333.4MB       0
redis        latest        1a83f8503a70   2 weeks ago      225MB     117.9MB       107MB         1
postgres     latest        a3b48114862b   2 weeks ago      681MB     117.9MB       563.3MB       1
nginx        latest        d7651a0bea49   2 weeks ago      244MB     117.9MB       126MB         0
node         24-alpine     deb5d6677935   2 weeks ago      244MB     13MB          231.4MB       0
golang       1.27-alpine   8a75a689dd0c   2 weeks ago      382MB     13MB          369.3MB       0
postgres     17-alpine     84962f84a57f   2 weeks ago      439MB     13MB          426.4MB       1
alpine       latest        deacde40308b   2 weeks ago      13.1MB    13MB          96.44kB       1
ubuntu       24.04         541f4bc68ba6   2 weeks ago      119MB     0B            119.4MB       0
nginx        alpine        25a0ee122bb0   3 weeks ago      103MB     12.94MB       90.11MB       1
redis        alpine        7c001f908c1f   3 weeks ago      183MB     32B           182.8MB       1
alpine       3.24          f59abe656b69   8 weeks ago      13MB      12.94MB       88.02kB       0
busybox      latest        850f8d5ddea5   7 months ago     6.8MB     0B            6.805MB       0
ubuntu       latest        a8417def3fc3   57 years ago     163MB     0B            162.7MB       0

Containers space usage:

CONTAINER ID   IMAGE                COMMAND                  LOCAL VOLUMES   SIZE      CREATED          STATUS                      NAMES
cee0959e74be   nginx:alpine         "/docker-entrypoint.…"   1               81.9kB    14 seconds ago   Up 12 seconds               web
0179fa3803bc   alpine               "sh -c 'echo hello >…"   1               8.19kB    14 seconds ago   Exited (0) 12 seconds ago   done1
a4d1825fc4f2   redis:alpine         "docker-entrypoint.s…"   0               4.1kB     14 seconds ago   Up 13 seconds               cache
df46b8cd2c71   postgres             "docker-entrypoint.s…"   1               20.5kB    14 seconds ago   Up 13 seconds               db19
eace5a35bf48   postgres:17-alpine   "docker-entrypoint.s…"   1               20.5kB    14 seconds ago   Up 13 seconds               db
a97bd1791ffb   redis                "docker-entrypoint.s…"   0               4.1kB     14 seconds ago   Up 13 seconds               cache2

Local Volumes space usage:

VOLUME NAME                                                        LINKS     SIZE
spare                                                              0         0B
html                                                               1         1.393kB
bd06ac0c6962296712db14f0b7c6145d8d75106d9d1144a63e4a6de48b681c72   1         40.23MB
spare2                                                             0         13B
notes                                                              1         12B
87f0d759f1281efa08759ea40f0576e41ac16f55a6507192e92ce3b799a9cce6   1         40.67MB

Build cache usage: 106.9MB

CACHE ID       CACHE TYPE     SIZE      CREATED              LAST USED            USAGE     SHARED
up08rc9gy3x8   regular        12.4kB    18 minutes ago       18 minutes ago       2         false
jmmuj41nsh1w   source.local   8.19kB    18 minutes ago       18 minutes ago       2         false
id9o9l6fwplg   source.local   4.1kB     18 minutes ago       18 minutes ago       2         false
92hj1zhgkgjo   regular        57.7MB    18 minutes ago       18 minutes ago       1         true
h1t0s9988vxq   regular        1.26MB    18 minutes ago       18 minutes ago       1         true
1607wehqa3fw   regular        444B      18 minutes ago       18 minutes ago       1         true
zsuegwekqle6   source.local   4.1kB     18 minutes ago       18 minutes ago       3         false
uhcctjfssl6x   regular        8.29kB    18 minutes ago       18 minutes ago       2         false
qiic5zlx9zm5   source.local   8.19kB    18 minutes ago       18 minutes ago       3         false
71uyh305wxod   regular        12.4kB    18 minutes ago       18 minutes ago       1         false
3mt5vco3qxb5   source.local   8.19kB    18 minutes ago       18 minutes ago       3         false
gt2njvycodkq   regular        12.5kB    18 minutes ago       18 minutes ago       1         false
48ef94qqj11s   regular        18.8MB    18 minutes ago       18 minutes ago       1         false
wq95a7l61p4q   regular        6.11MB    18 minutes ago       18 minutes ago       1         false
ugf9f5qlex3k   regular        12.5kB    18 minutes ago       18 minutes ago       3         false
ctapgz63unon   source.local   8.19kB    18 minutes ago       18 minutes ago       2         false
sxa89zsikxol   source.local   8.19kB    18 minutes ago       18 minutes ago       2         false
cx0ctujgbv2u   regular        18.8MB    18 minutes ago       18 minutes ago       2         false
vmm168xqp1hu   regular        65.4kB    18 minutes ago       18 minutes ago       1         false
56829jjsry92   source.local   53.2kB    18 minutes ago       18 minutes ago       2         false
m8452z5e7yed   source.local   4.1kB     16 minutes ago       15 minutes ago       9         false
wnuce3dgtjl8   source.local   8.19kB    16 minutes ago       15 minutes ago       9         false
56u08uyc9hxs   source.local   8.19kB    16 minutes ago       15 minutes ago       9         false
josy809vnito   source.local   8.19kB    About a minute ago   About a minute ago   1         false
v4q7zx748waz   source.local   4.1kB     About a minute ago   About a minute ago   1         false
yxlxmgvxceyh   regular        3.87MB    18 minutes ago       About a minute ago   4         true
n8xe9aedebcd   regular        16.5kB    About a minute ago   About a minute ago   1         false
[exit 0]
```

### `docker ps -a -s --format '{{.Names}} {{.Size}} {{.LocalVolumes}} {{.Mounts}}'`

```text
web 81.9kB (virtual 73.5MB) 1 html
done1 8.19kB (virtual 9.15MB) 1 notes
cache 4.1kB (virtual 137MB) 0
db19 20.5kB (virtual 505MB) 1 87f0d759f1281e…
db 20.5kB (virtual 319MB) 1 bd06ac0c696229…
cache2 4.1kB (virtual 164MB) 0
[exit 0]
```

After these with `psql -U postgres -c`: create table notes (id serial primary key, body text); create table notes (id int); select * from nope; insert into notes values (1,'a'); insert into notes values (1,'b'); selec 1; insert into notes (body) values ('a','b'); drop table nope; create table if not exists notes (id int); then `psql -U ana` and `psql -U postgres -d nope`:

### `docker logs db --tail 22`

```text

2027-01-02 12:20:19.090 UTC [1] LOG:  starting PostgreSQL 17.12 on x86_64-pc-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit
2027-01-02 12:20:19.090 UTC [1] LOG:  listening on IPv4 address "0.0.0.0", port 5432
2027-01-02 12:20:19.090 UTC [1] LOG:  listening on IPv6 address "::", port 5432
2027-01-02 12:20:19.096 UTC [1] LOG:  listening on Unix socket "/run/postgresql/.s.PGSQL.5432"
2027-01-02 12:20:19.102 UTC [54] LOG:  database system was shut down at 2027-01-02 12:20:18 UTC
2027-01-02 12:20:19.110 UTC [1] LOG:  database system is ready to accept connections
2027-01-02 12:20:29.295 UTC [71] ERROR:  relation "notes" already exists
2027-01-02 12:20:29.295 UTC [71] STATEMENT:  create table notes (id int)
2027-01-02 12:20:29.381 UTC [78] ERROR:  relation "nope" does not exist at character 15
2027-01-02 12:20:29.381 UTC [78] STATEMENT:  select * from nope
2027-01-02 12:20:29.556 UTC [92] ERROR:  duplicate key value violates unique constraint "notes_pkey"
2027-01-02 12:20:29.556 UTC [92] DETAIL:  Key (id)=(1) already exists.
2027-01-02 12:20:29.556 UTC [92] STATEMENT:  insert into notes values (1,'b')
2027-01-02 12:20:29.642 UTC [99] ERROR:  syntax error at or near "selec" at character 1
2027-01-02 12:20:29.642 UTC [99] STATEMENT:  selec 1
2027-01-02 12:20:29.727 UTC [106] ERROR:  INSERT has more expressions than target columns at character 38
2027-01-02 12:20:29.727 UTC [106] STATEMENT:  insert into notes (body) values ('a','b')
2027-01-02 12:20:29.826 UTC [113] ERROR:  table "nope" does not exist
2027-01-02 12:20:29.826 UTC [113] STATEMENT:  drop table nope
2027-01-02 12:20:30.006 UTC [127] FATAL:  role "ana" does not exist
2027-01-02 12:20:30.095 UTC [134] FATAL:  database "nope" does not exist
[exit 0]
```

In db19: select * from nope; create table x

### `docker logs db19 --tail 5`

```text
2027-01-02 12:20:19.124 UTC [1] LOG:  database system is ready to accept connections
2027-01-02 12:20:30.213 UTC [82] ERROR:  relation "nope" does not exist at character 15
2027-01-02 12:20:30.213 UTC [82] STATEMENT:  select * from nope
2027-01-02 12:20:30.332 UTC [89] ERROR:  syntax error at end of input at character 15
2027-01-02 12:20:30.332 UTC [89] STATEMENT:  create table x
[exit 0]
```

### `docker stop cache`

```text
cache
[exit 0]
```

### `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          16        6         2.927GB   1.413GB (48%)
Containers      6         4         147.5kB   20.48kB (13%)
Local Volumes   6         4         81.38MB   13B (0%)
Build Cache     27        0         106.9MB   44.06MB
[exit 0]
```

### `docker volume ls`

```text
DRIVER    VOLUME NAME
local     87f0d759f1281efa08759ea40f0576e41ac16f55a6507192e92ce3b799a9cce6
local     bd06ac0c6962296712db14f0b7c6145d8d75106d9d1144a63e4a6de48b681c72
local     html
local     notes
local     spare
local     spare2
[exit 0]
```

### `docker container prune -f`

```text
Deleted Containers:
0179fa3803bc5fe7c0e42356f6750f3115ea98c75796d0176eaef606198a4a93
a4d1825fc4f28d29a6dabaa859fc6c126e4708e3fbeeeedeeff6127d64c5d71a

Total reclaimed space: 20.48kB
[exit 0]
```

### `docker volume ls`

```text
DRIVER    VOLUME NAME
local     87f0d759f1281efa08759ea40f0576e41ac16f55a6507192e92ce3b799a9cce6
local     bd06ac0c6962296712db14f0b7c6145d8d75106d9d1144a63e4a6de48b681c72
local     html
local     notes
local     spare
local     spare2
[exit 0]
```

### `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          16        4         2.927GB   1.596GB (54%)
Containers      4         4         127kB     0B (0%)
Local Volumes   6         3         81.38MB   25B (0%)
Build Cache     27        0         106.9MB   44.06MB
[exit 0]
```

### `echo n | docker system prune --volumes`

```text
WARNING! This will remove:
  - all stopped containers
  - all networks not used by at least one container
  - all anonymous volumes not used by at least one container
  - all dangling images
  - unused build cache

Are you sure you want to continue? [y/N]
[exit 0]
```

### `docker system prune -f`

```text
Deleted build cache objects:
wnuce3dgtjl8i2pzx8dyaq0jd
zsuegwekqle6mc960ftmzz9fn
wq95a7l61p4qv3ooz2pqqgmkq
m8452z5e7yedh5mdeq608s6v4
n8xe9aedebcdswoe418ilp579
48ef94qqj11s13764g1944dwt
ctapgz63unonu0qdb96guosf3
v4q7zx748wazoi4lbdcm0le0u
jmmuj41nsh1wgg147ke5o8o8o
josy809vnitory9s6njejkf38
up08rc9gy3x8o4wbkzsdubpro
sxa89zsikxolrjas3j5tmb4qx
56829jjsry923f4jyaqfy4sfk
qiic5zlx9zm5ge15kgbxzjr5p
id9o9l6fwplgxi67leqkoi1ci
vmm168xqp1hu5quharfd172np
3mt5vco3qxb5qdf1quxww0mxa
56u08uyc9hxszh9tkl1f1wo47
gt2njvycodkqxiaomo7m6xkkf
cx0ctujgbv2ukujpm8y0wt768
71uyh305wxodb1m7fxhrvk435
ugf9f5qlex3koriaaokpdwxr1
uhcctjfssl6xbb0f39c8ss1gc

Total reclaimed space: 44.06MB
[exit 0]
```

### `docker volume ls`

```text
DRIVER    VOLUME NAME
local     87f0d759f1281efa08759ea40f0576e41ac16f55a6507192e92ce3b799a9cce6
local     339f2741ecca2715c4ff25ffbc67829fdf68b261d47e2bd578b20ea2e0d4b091
local     bd06ac0c6962296712db14f0b7c6145d8d75106d9d1144a63e4a6de48b681c72
local     html
local     notes
local     spare
local     spare2
local     spare3
[exit 0]
```

### `docker system prune -f --volumes`

```text
Deleted Containers:
972abddb641df0015bc7f20021cbe713c41e10d7d401cf648fca5b09f41a41bc

Deleted Volumes:
339f2741ecca2715c4ff25ffbc67829fdf68b261d47e2bd578b20ea2e0d4b091
dd9148a680ad69ab55c4af4064b77c8b663671d93e935b36d2846c608d8e9dd2

Total reclaimed space: 8.2kB
[exit 0]
```

### `docker volume ls`

```text
DRIVER    VOLUME NAME
local     87f0d759f1281efa08759ea40f0576e41ac16f55a6507192e92ce3b799a9cce6
local     bd06ac0c6962296712db14f0b7c6145d8d75106d9d1144a63e4a6de48b681c72
local     html
local     notes
local     spare
local     spare2
local     spare3
[exit 0]
```

### `docker rm -fv db db19 cache2 web`

```text
db
db19
cache2
web
[exit 0]
```

### `docker volume ls`

```text
DRIVER    VOLUME NAME
local     html
local     notes
local     spare
local     spare2
local     spare3
[exit 0]
```

### `docker volume prune -af`

```text
Deleted Volumes:
spare2
notes
spare
html
spare3

Total reclaimed space: 1.418kB
[exit 0]
```

### `docker system df`

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          16        0         2.927GB   2.783GB (95%)
Containers      0         0         0B        0B
Local Volumes   0         0         0B        0B
Build Cache     4         0         62.81MB   0B
[exit 0]
```

### `docker run --rm alpine sh -c 'which tar; which df; which du'`

```text
/bin/tar
/bin/df
/usr/bin/du
[exit 0]
```
