# Real output: Docker Compose

Captured from Docker Engine 29.10.2 and Docker Compose 5.8.1 on Linux, in a real terminal 160 columns wide, with colors removed. Each block shows the command, exactly what it printed, and its exit code in square brackets.

How to use these: match the wording, column order, spacing and exit codes. IDs, digests, times, sizes and IP addresses will differ. Read [README.md](README.md) first for the known oddities.

## `docker compose config`

```text
name: shop
services:
  cache:
    image: redis:alpine
    networks:
      default: null
    volumes:
      - type: volume
        source: cache-data
        target: /data
        volume: {}
    healthcheck:
      test:
        - CMD
        - redis-cli
        - ping
      interval: 1s
  web:
    image: nginx:alpine
    networks:
      default: null
    depends_on:
      cache:
        condition: service_healthy
        required: true
    ports:
      - mode: ingress
        target: 80
        published: "8080"
        protocol: tcp
networks:
  default:
    name: shop_default
volumes:
  cache-data:
    name: shop_cache-data
[exit 0]
```

## `docker compose up -d`

```text
[+] up 4/4
 ✔ Network shop_default   Created                                                                                                                           0.0s
 ✔ Volume shop_cache-data Created                                                                                                                           0.0s
 ✔ Container shop-cache-1 Healthy                                                                                                                           1.7s
 ✔ Container shop-web-1   Started                                                                                                                           1.8s
[exit 0]
```

## `docker compose ps`

```text
NAME           IMAGE          COMMAND                  SERVICE   CREATED         STATUS                  PORTS
shop-cache-1   redis:alpine   "docker-entrypoint.s…"   cache     2 seconds ago   Up 1 second (healthy)   6379/tcp
shop-web-1     nginx:alpine   "/docker-entrypoint.…"   web       2 seconds ago   Up Less than a second   0.0.0.0:8080->80/tcp
[exit 0]
```

## `docker compose logs --tail 2`

```text
web-1    | 2026/12/27 16:32:48 [notice] 1#1: start worker process 22
web-1    | 2026/12/27 16:32:48 [notice] 1#1: start worker process 23
cache-1  | 1:M 27 Dec 2026 16:32:47.092 * Ready to accept connections tcp
cache-1  | 1:M 27 Dec 2026 16:32:47.092 # WARNING: Redis does not require authentication and is not protected by network restrictions. Redis will accept connect
ions from any IP address on any network interface.
[exit 0]
```

## `docker compose up -d`

```text
[+] up 2/2
 ✔ Container shop-cache-1 Healthy                                                                                                                           0.0s
 ✔ Container shop-web-1   Running                                                                                                                           0.0s
[exit 0]
```

## `docker compose exec cache redis-cli ping`

```text
PONG
[exit 0]
```

## `docker compose stop web`

```text
[+] stop 1/1
 ✔ Container shop-web-1 Stopped                                                                                                                             0.2s
[exit 0]
```

## `docker compose start web`

```text
[+] start 2/2
 ✔ Container shop-cache-1 Healthy                                                                                                                           0.0s
 ✔ Container shop-web-1   Started                                                                                                                           0.1s
[exit 0]
```

## `docker compose top cache`

```text
SERVICE  #   UID     PID    PPID   C   STIME  TTY  TIME      CMD
cache    1   999     23729  23704  1   16:32  ?    00:00:00  redis-server *:6379
[exit 0]
```

## `docker compose ls`

```text
NAME                STATUS              CONFIG FILES
shop                running(2)          /home/student/shop/compose.yaml
[exit 0]
```

## `docker compose images`

```text
CONTAINER           REPOSITORY          TAG                 PLATFORM            IMAGE ID            SIZE                CREATED
shop-cache-1        redis               alpine              linux/amd64         7c001f908c1f        182MB               2 weeks ago
shop-web-1          nginx               alpine              linux/amd64         25a0ee122bb0        102MB               2 weeks ago
[exit 0]
```

## `docker network ls`

```text
NETWORK ID     NAME           DRIVER    SCOPE
4c97428d84c6   bridge         bridge    local
76ef93dfd5f9   host           host      local
b2bb86809ad5   none           null      local
50f0a9828a5e   shop_default   bridge    local
[exit 0]
```

## `docker volume ls`

```text
DRIVER    VOLUME NAME
local     shop_cache-data
[exit 0]
```

## `docker compose down`

```text
[+] down 3/3
 ✔ Container shop-web-1   Removed                                                                                                                           0.2s
 ✔ Container shop-cache-1 Removed                                                                                                                           0.2s
 ✔ Network shop_default   Removed                                                                                                                           0.2s
[exit 0]
```

## `docker compose down -v`

```text
[+] down 1/1
 ✔ Volume shop_cache-data Removed                                                                                                                           0.0s
[exit 0]
```

## `docker compose down`

```text
(no output)
[exit 0]
```

## `docker compose -f bad.yaml up -d`

```text
validating /home/student/shop/bad.yaml: services.web.imag false schema
[exit 1]
```

## `docker compose -f ver.yaml config`

```text
WARN[0000] /home/student/shop/ver.yaml: the attribute `version` is obsolete, it will be ignored, please remove it to avoid potential confusion
name: shop
services:
  web:
    image: nginx:alpine
    networks:
      default: null
networks:
  default:
    name: shop_default
[exit 0]
```

## `docker compose up`

```text
no configuration file provided: not found
[exit 1]
```
