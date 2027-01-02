# Real output: Small web servers in Node.js and Python

Recorded on 2 January 2027 with Docker client and engine 29.10.2 and buildx, in a separate engine that was made only for this. The terminal was 160 columns wide. Read [README.md](README.md) first for the known oddities. The times depend on the computer. What small programs print, how their web servers answer `curl`, and how they end.

## The files

`serve/Dockerfile`:

```text
FROM node:24-alpine
WORKDIR /app
COPY . .
EXPOSE 3000
CMD ["node", "plain.js"]
```

`serve/exits.js`:

```text
console.log('one', 2, true, null, undefined, 1.5);
console.error('bad');
process.exit(3);
```

`serve/exits.py`:

```text
import sys
print("one", 2, True, None, 1.5)
print("bad", file=sys.stderr)
sys.exit(3)
```

`serve/local.js`:

```text
require('http').createServer((req, res) => res.end('hi\n')).listen(3000, '127.0.0.1', () => console.log('local'));
```

`serve/needs.js`:

```text
const express = require('express');
```

`serve/needs.py`:

```text
import flask
```

`serve/plain.js`:

```text
const http = require('http');
const port = process.env.PORT || 3000;
http.createServer((req, res) => {
  console.log(req.method, req.url);
  if (req.url === '/json') {
    res.writeHead(201, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, items: [1, 'two'], none: null }));
    return;
  }
  if (req.url === '/head') {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/plain');
    res.write('one ');
    res.end('two\n');
    return;
  }
  res.end(`Hello from ${require('os').hostname()}\n`);
}).listen(port, () => console.log(`Listening on port ${port}`, 1, true));
```

`serve/Py`:

```text
FROM python:3.14-slim
WORKDIR /app
COPY . .
CMD ["python", "srv.py"]
```

`serve/srv.py`:

```text
import os
from http.server import BaseHTTPRequestHandler, HTTPServer

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/missing":
            self.send_response(404)
        else:
            self.send_response(200)
        self.send_header("Content-Type", "text/plain")
        self.end_headers()
        self.wfile.write(f"Hello {self.path}\n".encode())

print("not flushed")
print("Listening", 8000, True, None, flush=True)
HTTPServer(("0.0.0.0", 8000), Handler).serve_forever()
```

`exapp/Dockerfile`:

```text
FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 3000
CMD ["node", "server.js"]
```

`exapp/package.json`:

```text
{
  "name": "hello",
  "version": "1.0.0",
  "dependencies": {
    "express": "^5.1.0"
  }
}
```

`exapp/server.js`:

```text
const express = require('express');
const app = express();

app.get('/', (req, res) => {
  res.send('Hello from Express\n');
});
app.get('/json', (req, res) => {
  res.status(201).json({ ok: true, items: [1, 'two'] });
});
app.get('/obj', (req, res) => res.send({ a: 1 }));

app.listen(3000, () => console.log('Listening on port 3000'));
```

`pyapp/app.py`:

```text
from http.server import BaseHTTPRequestHandler, HTTPServer


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b"Hello from Python\n")


print("Listening on port 8000", flush=True)
HTTPServer(("", 8000), Handler).serve_forever()
```

`pyapp/Dockerfile`:

```text
FROM python:3.14-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 8000
CMD ["python", "app.py"]
```

`pyapp/requirements.txt`:

```text
flask==3.1.2
```

## `docker run --rm python:3.14-slim python nope.py`

```text
python: can't open file '//nope.py': [Errno 2] No such file or directory
[exit 2]
```

## `docker run --rm python:3.14-slim python --version`

```text
Python 3.14.11
[exit 0]
```

## `docker run --rm python:3.14-slim python -c "print(1+1)"`

```text
2
[exit 0]
```

## `docker run --rm node:24-alpine node nope.js`

```text
node:internal/modules/cjs/loader:1580
  throw err;
  ^

Error: Cannot find module '/nope.js'
    at Module._resolveFilename (node:internal/modules/cjs/loader:1576:15)
    at wrapResolveFilename (node:internal/modules/cjs/loader:1118:27)
    at defaultResolveImplForCJSLoading (node:internal/modules/cjs/loader:1142:10)
    at resolveForCJSWithHooks (node:internal/modules/cjs/loader:1169:12)
    at Module._load (node:internal/modules/cjs/loader:1343:5)
    at wrapModuleLoad (node:internal/modules/cjs/loader:261:19)
    at Module.executeUserEntryPoint [as runMain] (node:internal/modules/run_main:154:5)
    at node:internal/main/run_main_module:33:47 {
  code: 'MODULE_NOT_FOUND',
  requireStack: []
}

Node.js v24.24.0
[exit 1]
```

## `docker run --rm node:24-alpine node --version`

```text
v24.24.0
[exit 0]
```

## `docker run --rm node:24-alpine npm --version`

```text
11.21.3
[exit 0]
```

## `docker run --rm node:24-alpine nope`

```text
node:internal/modules/cjs/loader:1580
  throw err;
  ^

Error: Cannot find module '/nope'
    at Module._resolveFilename (node:internal/modules/cjs/loader:1576:15)
    at wrapResolveFilename (node:internal/modules/cjs/loader:1118:27)
    at defaultResolveImplForCJSLoading (node:internal/modules/cjs/loader:1142:10)
    at resolveForCJSWithHooks (node:internal/modules/cjs/loader:1169:12)
    at Module._load (node:internal/modules/cjs/loader:1343:5)
    at wrapModuleLoad (node:internal/modules/cjs/loader:261:19)
    at Module.executeUserEntryPoint [as runMain] (node:internal/modules/run_main:154:5)
    at node:internal/main/run_main_module:33:47 {
  code: 'MODULE_NOT_FOUND',
  requireStack: []
}

Node.js v24.24.0
[exit 1]
```

## `docker build -q -t servejs .; docker run -d --name sj -p 4000:3000 servejs; sleep 3; curl -i localhost:4000; curl -I localhost:4000; curl -i localhost:4000/json; echo; curl -i localhost:4000/head; docker logs sj; docker exec sj wget -qO- localhost:3000/json; docker exec sj wget -qO- localhost:3000/head; docker logs sj`

```text
sha256:4a90f3ef5b5ce25c1a8efc6637c920b0556a5254d4e851fd023bdb44ac2aee1d
da327157e6fcb86f5162e1a6d666cec10048683751e80e8c095fc0ffafbcd06b
HTTP/1.1 200 OK
Date: Sat, 02 Jan 2027 01:36:59 GMT
Connection: keep-alive
Keep-Alive: timeout=5
Content-Length: 24

Hello from da327157e6fc
HTTP/1.1 200 OK
Date: Sat, 02 Jan 2027 01:36:59 GMT
Connection: keep-alive
Keep-Alive: timeout=5

HTTP/1.1 201 Created
Content-Type: application/json
Date: Sat, 02 Jan 2027 01:36:59 GMT
Connection: keep-alive
Keep-Alive: timeout=5
Transfer-Encoding: chunked

{"ok":true,"items":[1,"two"],"none":null}
HTTP/1.1 404 Not Found
Content-Type: text/plain
Date: Sat, 02 Jan 2027 01:36:59 GMT
Connection: keep-alive
Keep-Alive: timeout=5
Transfer-Encoding: chunked

one two
Listening on port 3000 1 true
GET /
HEAD /
GET /json
GET /head
{"ok":true,"items":[1,"two"],"none":null}wget: server returned error: HTTP/1.1 404 Not Found
Listening on port 3000 1 true
GET /
HEAD /
GET /json
GET /head
GET /json
GET /head
[exit 0]
```

## `docker run -d --name sl -p 4001:3000 servejs node local.js; sleep 3; docker logs sl; curl localhost:4001; docker exec sl wget -qO- localhost:3000`

```text
a8e267ac3e42990f0aa5f6f8936c8f35852271caa9979ab46c73f42ac4836ba6
local
curl: (56) Recv failure: Connection reset by peer
wget: can't connect to remote host: Connection refused
[exit 1]
```

## `docker run --rm servejs node needs.js`

```text
node:internal/modules/cjs/loader:1580
  throw err;
  ^

Error: Cannot find module 'express'
Require stack:
- /app/needs.js
    at Module._resolveFilename (node:internal/modules/cjs/loader:1576:15)
    at wrapResolveFilename (node:internal/modules/cjs/loader:1118:27)
    at defaultResolveImplForCJSLoading (node:internal/modules/cjs/loader:1142:10)
    at resolveForCJSWithHooks (node:internal/modules/cjs/loader:1169:12)
    at Module._load (node:internal/modules/cjs/loader:1343:5)
    at wrapModuleLoad (node:internal/modules/cjs/loader:261:19)
    at Module.require (node:internal/modules/cjs/loader:1686:12)
    at require (node:internal/modules/helpers:157:16)
    at Object.<anonymous> (/app/needs.js:1:17)
    at Module._compile (node:internal/modules/cjs/loader:1941:14) {
  code: 'MODULE_NOT_FOUND',
  requireStack: [ '/app/needs.js' ]
}

Node.js v24.24.0
[exit 1]
```

## `docker run --rm servejs node exits.js; echo $?`

```text
one 2 true null undefined 1.5
bad
3
[exit 0]
```

## `docker run --rm -e PORT=5 servejs node -e 'console.log("a", process.env.PORT)'`

```text
a 5
[exit 0]
```

## `docker build -q -t servepy -f Py .; docker run -d --name sp -p 4002:8000 servepy; sleep 3; curl -i localhost:4002/a; curl -I localhost:4002; curl -i localhost:4002/missing; docker logs sp; docker stop sp; docker logs sp`

```text
sha256:5d01d167ad27f90c19ac0f9963fb0cded78e418e928418dd4a185f4df7d04f62
c249b4ab9b784866aec3a247841fa6aa93d8400d8471c4f645ea0e85e968baa4
HTTP/1.0 200 OK
Server: BaseHTTP/0.6 Python/3.14.11
Date: Sat, 02 Jan 2027 01:37:17 GMT
Content-Type: text/plain

Hello /a
HTTP/1.0 501 Unsupported method ('HEAD')
Server: BaseHTTP/0.6 Python/3.14.11
Date: Sat, 02 Jan 2027 01:37:18 GMT
Connection: close
Content-Type: text/html;charset=utf-8
Content-Length: 482

HTTP/1.0 404 Not Found
Server: BaseHTTP/0.6 Python/3.14.11
Date: Sat, 02 Jan 2027 01:37:18 GMT
Content-Type: text/plain

Hello /missing
not flushed
Listening 8000 True None
172.18.0.1 - - [02/Jan/2027 01:37:17] "GET /a HTTP/1.1" 200 -
172.18.0.1 - - [02/Jan/2027 01:37:18] code 501, message Unsupported method ('HEAD')
172.18.0.1 - - [02/Jan/2027 01:37:18] "HEAD / HTTP/1.1" 501 -
172.18.0.1 - - [02/Jan/2027 01:37:18] "GET /missing HTTP/1.1" 404 -
sp
not flushed
Listening 8000 True None
172.18.0.1 - - [02/Jan/2027 01:37:17] "GET /a HTTP/1.1" 200 -
172.18.0.1 - - [02/Jan/2027 01:37:18] code 501, message Unsupported method ('HEAD')
172.18.0.1 - - [02/Jan/2027 01:37:18] "HEAD / HTTP/1.1" 501 -
172.18.0.1 - - [02/Jan/2027 01:37:18] "GET /missing HTTP/1.1" 404 -
[exit 0]
```

## `docker run --rm servepy python exits.py; echo $?`

```text
bad
one 2 True None 1.5
3
[exit 0]
```

## `docker run --rm servepy python needs.py; echo $?`

```text
Traceback (most recent call last):
  File "/app/needs.py", line 1, in <module>
    import flask
ModuleNotFoundError: No module named 'flask'
1
[exit 0]
```

## `docker run --rm servepy python -c 'print("hi", 1)'`

```text
hi 1
[exit 0]
```

## `docker run --rm node:24-alpine; echo $?`

```text
0
[exit 0]
```

## `docker run --rm node:24-alpine busybox | head -1; docker run --rm golang:1.27-alpine busybox | head -1`

```text
BusyBox v1.38.0 (2026-12-01 09:52:13 UTC) multi-call binary.
BusyBox v1.38.0 (2026-12-01 09:52:13 UTC) multi-call binary.
write /dev/stdout: broken pipe
[exit 0]
```

## `docker run -d --name t1 node:24-alpine sleep 100; docker exec -t t1 timeout 2 top; docker exec t1 npm --version`

```text
Mem: 3407936K used, 43968K free, 31664K shrd, 441548K buff, 1829948K cached
CPU:   4% usr   9% sys   0% nic  85% idle   0% io   0% irq   0% sirq
Load average: 1.20 1.49 1.98 1/600 15
  PID  PPID USER     STAT   RSS %RSS CPU %CPU COMMAND
    1     0 root     S      916   0%   1   0% sleep 100
    8     0 root     R      796   0%   1   0% top
11.21.3   1 root     S      560   0%   0   0% timeout 2 top
[exit 0]
```

## `docker run -d --name ex2 -p 4003:3000 express; sleep 5; curl -i localhost:4003; echo; curl -i localhost:4003/nope; curl -I localhost:4003`

```text
f64448cb5741bbd6394a4acdd9a8594f8ed866f0b06cf91f15db70cb3a02c15f
HTTP/1.1 200 OK
Date: Sat, 02 Jan 2027 01:44:45 GMT
Connection: keep-alive
Keep-Alive: timeout=5
Content-Length: 19

Hello from Node.js

HTTP/1.1 200 OK
Date: Sat, 02 Jan 2027 01:44:45 GMT
Connection: keep-alive
Keep-Alive: timeout=5
Content-Length: 19

Hello from Node.js
HTTP/1.1 200 OK
Date: Sat, 02 Jan 2027 01:44:45 GMT
Connection: keep-alive
Keep-Alive: timeout=5
[exit 0]
```

## `docker ps -a; docker top sj; docker rm -f sj sl sp t1 ex2`

```text
CONTAINER ID   IMAGE            COMMAND                  CREATED              STATUS                       PORTS                                         NAMES
f64448cb5741   express          "docker-entrypoint.s…"   9 seconds ago        Up 8 seconds                 0.0.0.0:4003->3000/tcp, [::]:4003->3000/tcp   ex2
cf38c2b45fac   node:24-alpine   "docker-entrypoint.s…"   13 seconds ago       Up 12 seconds                                                              t1
e902494504e4   exapp            "docker-entrypoint.s…"   About a minute ago   Up About a minute            3000/tcp                                      hopeful_tu
62f11430017b   exapp            "docker-entrypoint.s…"   About a minute ago   Up About a minute            3000/tcp                                      gallant_lumiere
a603231a29cb   servejs          "docker-entrypoint.s…"   6 minutes ago        Up 6 minutes                 3000/tcp                                      strange_satoshi
c249b4ab9b78   servepy          "python srv.py"          7 minutes ago        Exited (137) 7 minutes ago                                                 sp
a8e267ac3e42   servejs          "docker-entrypoint.s…"   7 minutes ago        Up 7 minutes                 0.0.0.0:4001->3000/tcp, [::]:4001->3000/tcp   sl
da327157e6fc   servejs          "docker-entrypoint.s…"   7 minutes ago        Up 7 minutes                 0.0.0.0:4000->3000/tcp, [::]:4000->3000/tcp   sj
9bf97eb6c9da   hello            "docker-entrypoint.s…"   8 minutes ago        Up 8 minutes                 3000/tcp                                      h2
8829c51de893   hello            "docker-entrypoint.s…"   8 minutes ago        Up 8 minutes                 0.0.0.0:3001->3000/tcp, [::]:3001->3000/tcp   h1
c75d49c229e7   express          "docker-entrypoint.s…"   9 minutes ago        Up 9 minutes                 0.0.0.0:3000->3000/tcp, [::]:3000->3000/tcp   ex
64f76ad8b36f   site             "/docker-entrypoint.…"   11 minutes ago       Up 11 minutes                80/tcp                                        site
PID                 USER                TIME                COMMAND
33842               root                0:00                {MainThread} node plain.js
sj
sl
sp
t1
ex2
[exit 0]
```

## `docker build -q -t exapp .; docker run -d --name ea -p 4010:3000 exapp; sleep 4; curl -i localhost:4010; curl -I localhost:4010; curl -i localhost:4010/json; echo; curl -i localhost:4010/obj; echo; curl -i localhost:4010/nope; curl -I localhost:4010/nope; docker logs ea`

```text
sha256:e08af46cd1387e49a46e8ee5e192888d5e8c3b97b745b03a621ceef6c7a8d03d
698d66df34a5c790f5371a55b5f075aee37c8e8afabfee10e861b8cc2affba6d
HTTP/1.1 200 OK
X-Powered-By: Express
Content-Type: text/html; charset=utf-8
Content-Length: 19
ETag: W/"13-ZzHFrlVPdFdPT7b6qsGrA9mzNY8"
Date: Sat, 02 Jan 2027 01:40:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

Hello from Express
HTTP/1.1 200 OK
X-Powered-By: Express
Content-Type: text/html; charset=utf-8
Content-Length: 19
ETag: W/"13-ZzHFrlVPdFdPT7b6qsGrA9mzNY8"
Date: Sat, 02 Jan 2027 01:40:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

HTTP/1.1 201 Created
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 29
ETag: W/"1d-1hjSCMLw1xrJn9zMz24aHzAPFI8"
Date: Sat, 02 Jan 2027 01:40:08 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"ok":true,"items":[1,"two"]}
HTTP/1.1 200 OK
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 7
ETag: W/"7-n4nHQM60bXQYySSnisV5QdXpZSA"
Date: Sat, 02 Jan 2027 01:40:09 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"a":1}
HTTP/1.1 404 Not Found
X-Powered-By: Express
Content-Security-Policy: default-src 'none'
X-Content-Type-Options: nosniff
Content-Type: text/html; charset=utf-8
Content-Length: 143
Date: Sat, 02 Jan 2027 01:40:09 GMT
Connection: keep-alive
Keep-Alive: timeout=5

<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Error</title>
</head>
<body>
<pre>Cannot GET /nope</pre>
</body>
</html>
HTTP/1.1 404 Not Found
X-Powered-By: Express
Content-Security-Policy: default-src 'none'
X-Content-Type-Options: nosniff
Content-Type: text/html; charset=utf-8
Content-Length: 144
Date: Sat, 02 Jan 2027 01:40:09 GMT
Connection: keep-alive
Keep-Alive: timeout=5

Listening on port 3000
[exit 0]
```

## `docker run -d --name ea2 -p 4011:3000 exapp npm start; sleep 5; docker logs ea2; docker rm -f ea ea2`

```text
f057ba7b275632ad294340b72351bad7ea7b13a04e2e299fe744f914f5c2505d

> hello@1.0.0 start
> node server.js

Listening on port 3000
ea
ea2
[exit 0]
```

## `docker run --rm exapp node -e "const e = require('express'); const http = require('http'); console.log(typeof e)"`

```text
function
[exit 0]
```

## `docker run --rm --entrypoint node exapp nofile.js`

```text
node:internal/modules/cjs/loader:1580
  throw err;
  ^

Error: Cannot find module '/app/nofile.js'
    at Module._resolveFilename (node:internal/modules/cjs/loader:1576:15)
    at wrapResolveFilename (node:internal/modules/cjs/loader:1118:27)
    at defaultResolveImplForCJSLoading (node:internal/modules/cjs/loader:1142:10)
    at resolveForCJSWithHooks (node:internal/modules/cjs/loader:1169:12)
    at Module._load (node:internal/modules/cjs/loader:1343:5)
    at wrapModuleLoad (node:internal/modules/cjs/loader:261:19)
    at Module.executeUserEntryPoint [as runMain] (node:internal/modules/run_main:154:5)
    at node:internal/main/run_main_module:33:47 {
  code: 'MODULE_NOT_FOUND',
  requireStack: []
}

Node.js v24.24.0
[exit 1]
```

## `docker run --rm python:3.14-slim python -h | head -3`

```text
Unable to find image 'python:3.14-slim' locally
3.14-slim: Pulling from library/python
Digest: sha256:6d1ef73b35eb9aa9e2e268517bc82e2e8ec7a74dbac397b46c70b020331084d0
Status: Downloaded newer image for python:3.14-slim
usage: python [option] ... [-c cmd | -m mod | file | -] [arg] ...
Options (and corresponding environment variables):
-b     : issue warnings about converting bytes/bytearray to str and comparing
[exit 0]
```

## `docker run --rm golang:1.27-alpine go version`

```text
Unable to find image 'golang:1.27-alpine' locally
1.27-alpine: Pulling from library/golang
Digest: sha256:8a75a689dd0c842764e6df05ff6d8a06fd2c2824f3668352f747bef28e6b39fa
Status: Downloaded newer image for golang:1.27-alpine
go version go1.27.5 linux/amd64
[exit 0]
```

## `docker run --rm exapp sh -c 'node --version; npm --version; npm -v; ls node_modules | wc -l'`

```text
v24.24.0
11.21.3
11.21.3
68
[exit 0]
```

## `docker run --rm -t python:3.14-slim pip --version`

```text
pip 26.3 from /usr/local/lib/python3.14/site-packages/pip (python 3.14)
[exit 0]
```

## `docker run --rm node:24-alpine npm start`

```text
npm error code ENOENT
npm error syscall open
npm error path /package.json
npm error errno -2
npm error enoent Could not read package.json: Error: ENOENT: no such file or directory, open '/package.json'
npm error enoent This is related to npm not being able to find a file.
npm error enoent
npm error A complete log of this run can be found in: /root/.npm/_logs/2027-01-02T01_40_54_742Z-debug-0.log
[exit 254]
```

## `docker run --rm exapp npm run nope`

```text
npm error Missing script: "nope"
npm error
npm error To see a list of scripts, run:
npm error   npm run
npm error A complete log of this run can be found in: /root/.npm/_logs/2027-01-02T01_40_58_798Z-debug-0.log
[exit 1]
```

## `docker run -d --name k1 servejs; docker run -d --name k2 exapp npm start; docker run -d --name k3 servepy; docker run -d --name k4 servepy sh -c 'python srv.py'; docker run -d --name k5 servejs sh -c 'node plain.js'; sleep 5; docker kill -s INT k1 k2 k3 k4 k5; sleep 2; docker ps -a --format '{{.Names}} {{.Status}}'; docker logs k2; docker logs k3`

```text
2c317e41585824576a26313cd56ebb28277c77899e67281d32efcd42c928ff05
11e153991ad971e31c6785ef32dafd290256965e95ea94c6749d0f17325e48b2
33a82ec31e8c27c9575450143470996d76e12c85a6137ac872cdaef17865397a
95229c0a36ab631558c9a505fd318b037a89f02ef6001135bf3d09ed2b861570
c987626993e8a928c92af44f46c3efa9c732b0885ebb36c59dd04f237d6c28a9
k1
k2
k3
k4
k5
k5 Up 9 seconds
k4 Up 12 seconds
k3 Exited (130) 1 second ago
k2 Exited (1) 1 second ago
k1 Up 18 seconds
strange_satoshi Up 4 minutes
sp Exited (137) 4 minutes ago
sl Up 5 minutes
sj Up 5 minutes
h2 Up 6 minutes
h1 Up 6 minutes
ex Up 7 minutes
site Up 8 minutes

> hello@1.0.0 start
> node server.js

Listening on port 3000
npm error path /app
npm error command failed
npm error signal SIGINT
npm error command sh -c node server.js
npm error A complete log of this run can be found in: /root/.npm/_logs/2027-01-02T01_42_09_637Z-debug-0.log
not flushed
Listening 8000 True None
Traceback (most recent call last):
  File "/app/srv.py", line 16, in <module>
    HTTPServer(("0.0.0.0", 8000), Handler).serve_forever()
    ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~^^
  File "/usr/local/lib/python3.14/socketserver.py", line 235, in serve_forever
    ready = selector.select(poll_interval)
  File "/usr/local/lib/python3.14/selectors.py", line 398, in select
    fd_event_list = self._selector.poll(timeout)
KeyboardInterrupt
[exit 0]
```

## `docker stop k1; docker stop k4; docker stop k5; docker ps -a --format '{{.Names}} {{.Status}}'; docker logs k4; docker rm -f k1 k2 k3 k4 k5`

```text
k1
k4
k5
k5 Exited (137) Less than a second ago
k4 Exited (137) 11 seconds ago
k3 Exited (130) 35 seconds ago
k2 Exited (1) 35 seconds ago
k1 Exited (137) 23 seconds ago
strange_satoshi Up 5 minutes
sp Exited (137) 5 minutes ago
sl Up 5 minutes
sj Up 6 minutes
h2 Up 6 minutes
h1 Up 6 minutes
ex Up 8 minutes
site Up 9 minutes
not flushed
Listening 8000 True None
k1
k2
k3
k4
k5
[exit 0]
```

## `docker run -d --name k6 exapp npm start; sleep 5; docker stop k6; docker ps -a --format '{{.Names}} {{.Status}}'; docker logs k6; docker rm k6`

```text
ecf2d75fcb81b35e3f42bc28c722a5a0c4efc00cf98dd58b3847b6322cd07e1e
k6
k6 Exited (1) 1 second ago
strange_satoshi Up 5 minutes
sp Exited (137) 5 minutes ago
sl Up 6 minutes
sj Up 6 minutes
h2 Up 6 minutes
h1 Up 6 minutes
ex Up 8 minutes
site Up 9 minutes

> hello@1.0.0 start
> node server.js

Listening on port 3000
npm error path /app
npm error command failed
npm error signal SIGTERM
npm error command sh -c node server.js
npm error A complete log of this run can be found in: /root/.npm/_logs/2027-01-02T01_43_01_168Z-debug-0.log
k6
[exit 0]
```

## `docker stats --no-stream $(docker run -d exapp) $(docker run -d exapp npm start); docker ps`

```text
CONTAINER ID   NAME              CPU %     MEM USAGE / LIMIT     MEM %     NET I/O       BLOCK I/O   PIDS
62f11430017b   gallant_lumiere   0.00%     19.98MiB / 3.292GiB   0.59%     600B / 126B   0B / 0B     7
e902494504e4   hopeful_tu        26.53%    39.18MiB / 3.292GiB   1.16%     558B / 126B   0B / 0B     18
CONTAINER ID   IMAGE     COMMAND                  CREATED         STATUS         PORTS                                         NAMES
e902494504e4   exapp     "docker-entrypoint.s…"   3 seconds ago   Up 3 seconds   3000/tcp                                      hopeful_tu
62f11430017b   exapp     "docker-entrypoint.s…"   5 seconds ago   Up 4 seconds   3000/tcp                                      gallant_lumiere
a603231a29cb   servejs   "docker-entrypoint.s…"   5 minutes ago   Up 5 minutes   3000/tcp                                      strange_satoshi
a8e267ac3e42   servejs   "docker-entrypoint.s…"   6 minutes ago   Up 6 minutes   0.0.0.0:4001->3000/tcp, [::]:4001->3000/tcp   sl
da327157e6fc   servejs   "docker-entrypoint.s…"   6 minutes ago   Up 6 minutes   0.0.0.0:4000->3000/tcp, [::]:4000->3000/tcp   sj
9bf97eb6c9da   hello     "docker-entrypoint.s…"   7 minutes ago   Up 7 minutes   3000/tcp                                      h2
8829c51de893   hello     "docker-entrypoint.s…"   7 minutes ago   Up 7 minutes   0.0.0.0:3001->3000/tcp, [::]:3001->3000/tcp   h1
c75d49c229e7   express   "docker-entrypoint.s…"   8 minutes ago   Up 8 minutes   0.0.0.0:3000->3000/tcp, [::]:3000->3000/tcp   ex
64f76ad8b36f   site      "/docker-entrypoint.…"   9 minutes ago   Up 9 minutes   80/tcp                                        site
[exit 0]
```

## `docker run -d --name k7 servepy; sleep 2; docker exec k7 python -c "import os; print(os.getpid())"; docker exec k7 python srv.py; docker exec k7 sh -c 'python srv.py'; docker rm -f k7`

```text
aba8e1ea5f3c2870b6a71cc889f9799394690288b9f3e5a0b439adc07bbdd8b1
7
not flushed
Listening 8000 True None
Traceback (most recent call last):
  File "/app/srv.py", line 16, in <module>
    HTTPServer(("0.0.0.0", 8000), Handler).serve_forever()
    ~~~~~~~~~~^^^^^^^^^^^^^^^^^^^^^^^^^^^^
  File "/usr/local/lib/python3.14/socketserver.py", line 457, in __init__
    self.server_bind()
    ~~~~~~~~~~~~~~~~^^
  File "/usr/local/lib/python3.14/http/server.py", line 148, in server_bind
    socketserver.TCPServer.server_bind(self)
    ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~^^^^^^
  File "/usr/local/lib/python3.14/socketserver.py", line 478, in server_bind
    self.socket.bind(self.server_address)
    ~~~~~~~~~~~~~~~~^^^^^^^^^^^^^^^^^^^^^
OSError: [Errno 98] Address already in use
not flushed
Listening 8000 True None
Traceback (most recent call last):
  File "/app/srv.py", line 16, in <module>
    HTTPServer(("0.0.0.0", 8000), Handler).serve_forever()
    ~~~~~~~~~~^^^^^^^^^^^^^^^^^^^^^^^^^^^^
  File "/usr/local/lib/python3.14/socketserver.py", line 457, in __init__
    self.server_bind()
    ~~~~~~~~~~~~~~~~^^
  File "/usr/local/lib/python3.14/http/server.py", line 148, in server_bind
    socketserver.TCPServer.server_bind(self)
    ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~^^^^^^
  File "/usr/local/lib/python3.14/socketserver.py", line 478, in server_bind
    self.socket.bind(self.server_address)
    ~~~~~~~~~~~~~~~~^^^^^^^^^^^^^^^^^^^^^
OSError: [Errno 98] Address already in use
k7
[exit 0]
```

## `docker run -d --name k8 servejs; sleep 2; docker exec k8 node plain.js; docker exec k8 node -e 'console.log(process.pid)'; docker exec k8 ps; docker rm -f k8`

```text
853c1cb708800c149b2383ad2fc8a0f24bebdc721468c8a3b285349712863efa
node:events:505
    throw er; // Unhandled 'error' event
    ^

Error: listen EADDRINUSE: address already in use :::3000
    at Server.setupListenHandle [as _listen2] (node:net:2390:16)
    at listenInCluster (node:net:2504:12)
    at Server.listen (node:net:2629:7)
    at Object.<anonymous> (/app/plain.js:18:4)
    at Module._compile (node:internal/modules/cjs/loader:1941:14)
    at Object..js (node:internal/modules/cjs/loader:2072:10)
    at Module.load (node:internal/modules/cjs/loader:1663:32)
    at Module._load (node:internal/modules/cjs/loader:1453:12)
    at wrapModuleLoad (node:internal/modules/cjs/loader:261:19)
    at Module.executeUserEntryPoint [as runMain] (node:internal/modules/run_main:154:5)
Emitted 'error' event on Server instance at:
    at emitErrorNT (node:net:2483:8)
    at process.processTicksAndRejections (node:internal/process/task_queues:90:21) {
  code: 'EADDRINUSE',
  errno: -98,
  syscall: 'listen',
  address: '::',
  port: 3000
}

Node.js v24.24.0
27
PID   USER     TIME  COMMAND
    1 root      0:00 {MainThread} node plain.js
   39 root      0:00 ps
k8
[exit 0]
```

## `docker build -q -t site -f Site .; docker history site | head -3; docker images site; docker run -d --name site site; docker logs site; docker exec site curl -s localhost`

```text
sha256:e382826bc9f4cae3051c082504e58e22cd06f0cf95112f91b45065922e87e6b8
IMAGE          CREATED         CREATED BY                                      SIZE      COMMENT
e382826bc9f4   2 seconds ago   COPY a.txt /usr/share/nginx/html/index.html …   24.6kB    buildkit.dockerfile.v0
<missing>      3 weeks ago     RUN /bin/sh -c set -x     && apkArch="$(cat …   52.3MB    buildkit.dockerfile.v0
                                                                                                                                            i Info →   U  In Use
IMAGE         ID             DISK USAGE   CONTENT SIZE   EXTRA
site:latest   e382826bc9f4        102MB         28.8MB
64f76ad8b36f3a3699dbde01207e49aba2ed2dfd8525cfa89fed4bd2800d39f7
/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration
/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/
/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh
10-listen-on-ipv6-by-default.sh: info: Getting the checksum of /etc/nginx/conf.d/default.conf
10-listen-on-ipv6-by-default.sh: info: Enabled listen on IPv6 in /etc/nginx/conf.d/default.conf
/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh
/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh
/docker-entrypoint.sh: Configuration complete; ready for start up
hello
[exit 0]
```

## `docker build -q -t express .; docker run -d --name ex -p 3000:3000 express; sleep 4; docker logs ex; wget -S -qO- localhost:3000; wget -qO- localhost:3000/nope`

```text
sha256:5f267c61211973b39af9c6c4203497d96056913f6f8e18f08b5990de35189acb
c75d49c229e720b416f7cd60a62bbe8fdac4e4d01b54089b58666f94c0329189
Listening on port 3000
  HTTP/1.1 200 OK
  Date: Sat, 02 Jan 2027 01:34:57 GMT
  Connection: close
  Content-Length: 19

Hello from Node.js
Hello from Node.js
[exit 0]
```

## `docker run --rm node:24-alpine node -e "console.log('hi', 1)"`

```text
Unable to find image 'node:24-alpine' locally
24-alpine: Pulling from library/node
Digest: sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
Status: Downloaded newer image for node:24-alpine
hi 1
[exit 0]
```
