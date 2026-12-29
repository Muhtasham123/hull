# Real output: Shells inside a container

Recorded from Docker client and engine 29.10.2 (build 57d3ebd), running in an isolated `docker:29.10.2-dind` container, on 29 December 2026 between 20:15 and 20:45 UTC. Each block shows the command, what it printed, and its exit code in square brackets.

What to know when reading them:

- **The first blocks are typed sessions.** The same lines were typed into the shell of each image. The block shows the screen: the prompt, the typed line, and the answer.
- **A shell adds variables of its own.** `PWD` and, after the first `cd`, `OLDPWD`. BusyBox's `sh` and bash also set `SHLVL`; dash, the `sh` of Debian and Ubuntu, does not. `docker exec NAME env` starts no shell, so it shows none of these.
- **Ubuntu's bash** also sets `LS_COLORS`, from the `.bashrc` in `/root`. The other images do not.
- **The order of `env`** is the order of the shell's own table, which depends on the names only. bash puts `_` last. It can print `_` before `OLDPWD` when nothing else changed between two programs; the simulator always puts it last.
- **`sh -c` and `bash -c`** name the line in their messages: `sh: line 0:` in BusyBox, `sh: 1:` in dash, `bash: line 1:` in bash. The command's own name comes before the line in BusyBox and after it in the others. The last program of a `bash -c` line sees `SHLVL=0`, because bash turns into that program.
- **A failed `export`** ends a `-c` line of BusyBox and dash with exit code 2. bash goes on.
- **From `ls -d /etc` on**, the lines are here for later. The simulator does not support them.

## `docker run --rm -it -e COLOR=red --hostname box --entrypoint sh alpine`

```text
/ # env
HOSTNAME=box
SHLVL=1
HOME=/root
COLOR=red
TERM=xterm
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
PWD=/
/ # export
export COLOR='red'
export HOME='/root'
export HOSTNAME='box'
export PATH='/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin'
export PWD='/'
export SHLVL='1'
export TERM='xterm'
/ # export X=1
/ # env
HOSTNAME=box
SHLVL=1
HOME=/root
COLOR=red
X=1
TERM=xterm
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
PWD=/
/ # export
export COLOR='red'
export HOME='/root'
export HOSTNAME='box'
export PATH='/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin'
export PWD='/'
export SHLVL='1'
export TERM='xterm'
export X='1'
/ # echo $X
1
/ # X=2
/ # echo $X
2
/ # env | grep X
X=2
/ # Y=3
/ # echo $Y
3
/ # env | grep Y
/ # export Y
/ # env | grep Y
Y=3
/ # cd /tmp
/tmp # env
HOSTNAME=box
SHLVL=1
HOME=/root
OLDPWD=/
COLOR=red
X=2
TERM=xterm
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
Y=3
PWD=/tmp
/tmp # cd /nope
sh: cd: can't cd to /nope: No such file or directory
/tmp # echo $?
2
/tmp # cd
~ # env | grep PWD
OLDPWD=/tmp
PWD=/root
~ # echo $PWD $OLDPWD $SHLVL
/root /tmp 1
~ # export A="a b" B='c$"d'
~ # export
export A='a b'
export B='c$"d'
export COLOR='red'
export HOME='/root'
export HOSTNAME='box'
export OLDPWD='/tmp'
export PATH='/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin'
export PWD='/root'
export SHLVL='1'
export TERM='xterm'
export X='2'
export Y='3'
~ # A=1 B=2
~ # echo $A$B
12
~ # env | grep "^[AB]="
A=1
B=2
~ # export 1a=2
sh: export: 1a: bad variable name
~ # echo $?
2
~ # export a-b=2
sh: export: a-b: bad variable name
~ # PATH=$PATH:/opt/bin
~ # echo $PATH
/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/opt/bin
~ # ls -d /etc
/etc
~ # export Z
~ # export | grep Z
export Z
~ # X=5 env | grep X
X=5
~ # unset X
~ # echo "[$X]"
[]
~ # export PATH=/nowhere
~ # ls
sh: ls: not found
~ # exit
[exit 127]
```

## `docker run --rm -it -e COLOR=red --hostname box --entrypoint sh busybox`

```text
/ # env
HOSTNAME=box
SHLVL=1
HOME=/root
COLOR=red
TERM=xterm
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
PWD=/
/ # export
export COLOR='red'
export HOME='/root'
export HOSTNAME='box'
export PATH='/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin'
export PWD='/'
export SHLVL='1'
export TERM='xterm'
/ # export X=1
/ # env
HOSTNAME=box
SHLVL=1
HOME=/root
COLOR=red
X=1
TERM=xterm
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
PWD=/
/ # export
export COLOR='red'
export HOME='/root'
export HOSTNAME='box'
export PATH='/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin'
export PWD='/'
export SHLVL='1'
export TERM='xterm'
export X='1'
/ # echo $X
1
/ # X=2
/ # echo $X
2
/ # env | grep X
X=2
/ # Y=3
/ # echo $Y
3
/ # env | grep Y
/ # export Y
/ # env | grep Y
Y=3
/ # cd /tmp
/tmp # env
HOSTNAME=box
SHLVL=1
HOME=/root
OLDPWD=/
COLOR=red
X=2
TERM=xterm
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
Y=3
PWD=/tmp
/tmp # cd /nope
sh: cd: can't cd to /nope: No such file or directory
/tmp # echo $?
2
/tmp # cd
~ # env | grep PWD
OLDPWD=/tmp
PWD=/root
~ # echo $PWD $OLDPWD $SHLVL
/root /tmp 1
~ # export A="a b" B='c$"d'
~ # export
export A='a b'
export B='c$"d'
export COLOR='red'
export HOME='/root'
export HOSTNAME='box'
export OLDPWD='/tmp'
export PATH='/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin'
export PWD='/root'
export SHLVL='1'
export TERM='xterm'
export X='2'
export Y='3'
~ # A=1 B=2
~ # echo $A$B
12
~ # env | grep "^[AB]="
A=1
B=2
~ # export 1a=2
sh: export: 1a: bad variable name
~ # echo $?
2
~ # export a-b=2
sh: export: a-b: bad variable name
~ # PATH=$PATH:/opt/bin
~ # echo $PATH
/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/opt/bin
~ # ls -d /etc
/etc
~ # export Z
~ # export | grep Z
export Z
~ # X=5 env | grep X
X=5
~ # unset X
~ # echo "[$X]"
[]
~ # export PATH=/nowhere
~ # ls
sh: ls: not found
~ # exit
[exit 127]
```

## `docker run --rm -it -e COLOR=red --hostname box --entrypoint sh redis:alpine`

```text
/data # env
HOSTNAME=box
SHLVL=1
HOME=/root
COLOR=red
TERM=xterm
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
REDIS_VERSION=8.12.2
PWD=/data
/data # export
export COLOR='red'
export HOME='/root'
export HOSTNAME='box'
export PATH='/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin'
export PWD='/data'
export REDIS_VERSION='8.12.2'
export SHLVL='1'
export TERM='xterm'
/data # export X=1
/data # env
HOSTNAME=box
SHLVL=1
HOME=/root
COLOR=red
X=1
TERM=xterm
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
REDIS_VERSION=8.12.2
PWD=/data
/data # export
export COLOR='red'
export HOME='/root'
export HOSTNAME='box'
export PATH='/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin'
export PWD='/data'
export REDIS_VERSION='8.12.2'
export SHLVL='1'
export TERM='xterm'
export X='1'
/data # echo $X
1
/data # X=2
/data # echo $X
2
/data # env | grep X
X=2
/data # Y=3
/data # echo $Y
3
/data # env | grep Y
/data # export Y
/data # env | grep Y
Y=3
/data # cd /tmp
/tmp # env
HOSTNAME=box
SHLVL=1
HOME=/root
OLDPWD=/data
COLOR=red
X=2
TERM=xterm
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
REDIS_VERSION=8.12.2
Y=3
PWD=/tmp
/tmp # cd /nope
sh: cd: can't cd to /nope: No such file or directory
/tmp # echo $?
2
/tmp # cd
~ # env | grep PWD
OLDPWD=/tmp
PWD=/root
~ # echo $PWD $OLDPWD $SHLVL
/root /tmp 1
~ # export A="a b" B='c$"d'
~ # export
export A='a b'
export B='c$"d'
export COLOR='red'
export HOME='/root'
export HOSTNAME='box'
export OLDPWD='/tmp'
export PATH='/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin'
export PWD='/root'
export REDIS_VERSION='8.12.2'
export SHLVL='1'
export TERM='xterm'
export X='2'
export Y='3'
~ # A=1 B=2
~ # echo $A$B
12
~ # env | grep "^[AB]="
A=1
B=2
~ # export 1a=2
sh: export: 1a: bad variable name
~ # echo $?
2
~ # export a-b=2
sh: export: a-b: bad variable name
~ # PATH=$PATH:/opt/bin
~ # echo $PATH
/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/opt/bin
~ # ls -d /etc
/etc
~ # export Z
~ # export | grep Z
export Z
~ # X=5 env | grep X
X=5
~ # unset X
~ # echo "[$X]"
[]
~ # export PATH=/nowhere
~ # ls
sh: ls: not found
~ # exit
[exit 127]
```

## `docker run --rm -it -e COLOR=red --hostname box --entrypoint sh nginx:alpine`

```text
/ # env
HOSTNAME=box
SHLVL=1
HOME=/root
PKG_RELEASE=1
COLOR=red
DYNPKG_RELEASE=1
ACME_VERSION=0.4.2
TERM=xterm
NGINX_VERSION=1.31.11
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
NJS_VERSION=1.0.2
NJS_RELEASE=1
PWD=/
/ # export
export ACME_VERSION='0.4.2'
export COLOR='red'
export DYNPKG_RELEASE='1'
export HOME='/root'
export HOSTNAME='box'
export NGINX_VERSION='1.31.11'
export NJS_RELEASE='1'
export NJS_VERSION='1.0.2'
export PATH='/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin'
export PKG_RELEASE='1'
export PWD='/'
export SHLVL='1'
export TERM='xterm'
/ # export X=1
/ # env
HOSTNAME=box
SHLVL=1
HOME=/root
PKG_RELEASE=1
COLOR=red
DYNPKG_RELEASE=1
ACME_VERSION=0.4.2
X=1
TERM=xterm
NGINX_VERSION=1.31.11
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
NJS_VERSION=1.0.2
NJS_RELEASE=1
PWD=/
/ # export
export ACME_VERSION='0.4.2'
export COLOR='red'
export DYNPKG_RELEASE='1'
export HOME='/root'
export HOSTNAME='box'
export NGINX_VERSION='1.31.11'
export NJS_RELEASE='1'
export NJS_VERSION='1.0.2'
export PATH='/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin'
export PKG_RELEASE='1'
export PWD='/'
export SHLVL='1'
export TERM='xterm'
export X='1'
/ # echo $X
1
/ # X=2
/ # echo $X
2
/ # env | grep X
X=2
NGINX_VERSION=1.31.11
/ # Y=3
/ # echo $Y
3
/ # env | grep Y
DYNPKG_RELEASE=1
/ # export Y
/ # env | grep Y
DYNPKG_RELEASE=1
Y=3
/ # cd /tmp
/tmp # env
HOSTNAME=box
SHLVL=1
HOME=/root
OLDPWD=/
PKG_RELEASE=1
COLOR=red
DYNPKG_RELEASE=1
ACME_VERSION=0.4.2
X=2
TERM=xterm
NGINX_VERSION=1.31.11
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
NJS_VERSION=1.0.2
NJS_RELEASE=1
Y=3
PWD=/tmp
/tmp # cd /nope
sh: cd: can't cd to /nope: No such file or directory
/tmp # echo $?
2
/tmp # cd
~ # env | grep PWD
OLDPWD=/tmp
PWD=/root
~ # echo $PWD $OLDPWD $SHLVL
/root /tmp 1
~ # export A="a b" B='c$"d'
~ # export
export A='a b'
export ACME_VERSION='0.4.2'
export B='c$"d'
export COLOR='red'
export DYNPKG_RELEASE='1'
export HOME='/root'
export HOSTNAME='box'
export NGINX_VERSION='1.31.11'
export NJS_RELEASE='1'
export NJS_VERSION='1.0.2'
export OLDPWD='/tmp'
export PATH='/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin'
export PKG_RELEASE='1'
export PWD='/root'
export SHLVL='1'
export TERM='xterm'
export X='2'
export Y='3'
~ # A=1 B=2
~ # echo $A$B
12
~ # env | grep "^[AB]="
A=1
B=2
~ # export 1a=2
sh: export: 1a: bad variable name
~ # echo $?
2
~ # export a-b=2
sh: export: a-b: bad variable name
~ # PATH=$PATH:/opt/bin
~ # echo $PATH
/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/opt/bin
~ # ls -d /etc
/etc
~ # export Z
~ # export | grep Z
export Z
~ # X=5 env | grep X
X=5
NGINX_VERSION=1.31.11
~ # unset X
~ # echo "[$X]"
[]
~ # export PATH=/nowhere
~ # ls
sh: ls: not found
~ # exit
[exit 127]
```

## `docker run --rm -it -e COLOR=red --hostname box --entrypoint bash postgres:17-alpine`

```text
box:/# env
HOSTNAME=box
COLOR=red
PWD=/
PG_SHA256=9cf136a703d8ee2f83465c43be4e9e8e7930c82b0bfba13be7e2537be769ac55
HOME=/root
LANG=en_US.utf8
GOSU_VERSION=1.20
PG_MAJOR=17
PG_VERSION=17.12
TERM=xterm
SHLVL=1
DOCKER_PG_LLVM_DEPS=llvm22-dev 		clang22
PGDATA=/var/lib/postgresql/data
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
_=/usr/bin/env
box:/# export
declare -x COLOR="red"
declare -x DOCKER_PG_LLVM_DEPS=$'llvm22-dev \t\tclang22'
declare -x GOSU_VERSION="1.20"
declare -x HOME="/root"
declare -x HOSTNAME="box"
declare -x LANG="en_US.utf8"
declare -x OLDPWD
declare -x PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
declare -x PGDATA="/var/lib/postgresql/data"
declare -x PG_MAJOR="17"
declare -x PG_SHA256="9cf136a703d8ee2f83465c43be4e9e8e7930c82b0bfba13be7e2537be769ac55"
declare -x PG_VERSION="17.12"
declare -x PWD="/"
declare -x SHLVL="1"
declare -x TERM="xterm"
box:/# export X=1
box:/# env
HOSTNAME=box
COLOR=red
PWD=/
PG_SHA256=9cf136a703d8ee2f83465c43be4e9e8e7930c82b0bfba13be7e2537be769ac55
X=1
HOME=/root
LANG=en_US.utf8
GOSU_VERSION=1.20
PG_MAJOR=17
PG_VERSION=17.12
TERM=xterm
SHLVL=1
DOCKER_PG_LLVM_DEPS=llvm22-dev 		clang22
PGDATA=/var/lib/postgresql/data
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
_=/usr/bin/env
box:/# export
declare -x COLOR="red"
declare -x DOCKER_PG_LLVM_DEPS=$'llvm22-dev \t\tclang22'
declare -x GOSU_VERSION="1.20"
declare -x HOME="/root"
declare -x HOSTNAME="box"
declare -x LANG="en_US.utf8"
declare -x OLDPWD
declare -x PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
declare -x PGDATA="/var/lib/postgresql/data"
declare -x PG_MAJOR="17"
declare -x PG_SHA256="9cf136a703d8ee2f83465c43be4e9e8e7930c82b0bfba13be7e2537be769ac55"
declare -x PG_VERSION="17.12"
declare -x PWD="/"
declare -x SHLVL="1"
declare -x TERM="xterm"
declare -x X="1"
box:/# echo $X
1
box:/# X=2
box:/# echo $X
2
box:/# env | grep X
X=2
box:/# Y=3
box:/# echo $Y
3
box:/# env | grep Y
box:/# export Y
box:/# env | grep Y
Y=3
box:/# cd /tmp
box:/tmp# env
HOSTNAME=box
COLOR=red
PWD=/tmp
PG_SHA256=9cf136a703d8ee2f83465c43be4e9e8e7930c82b0bfba13be7e2537be769ac55
Y=3
X=2
HOME=/root
LANG=en_US.utf8
GOSU_VERSION=1.20
PG_MAJOR=17
PG_VERSION=17.12
TERM=xterm
SHLVL=1
DOCKER_PG_LLVM_DEPS=llvm22-dev 		clang22
PGDATA=/var/lib/postgresql/data
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
OLDPWD=/
_=/usr/bin/env
box:/tmp# cd /nope
bash: cd: /nope: No such file or directory
box:/tmp# echo $?
1
box:/tmp# cd
box:~# env | grep PWD
PWD=/root
OLDPWD=/tmp
box:~# echo $PWD $OLDPWD $SHLVL
/root /tmp 1
box:~# export A="a b" B='c$"d'
box:~# export
declare -x A="a b"
declare -x B="c\$\"d"
declare -x COLOR="red"
declare -x DOCKER_PG_LLVM_DEPS=$'llvm22-dev \t\tclang22'
declare -x GOSU_VERSION="1.20"
declare -x HOME="/root"
declare -x HOSTNAME="box"
declare -x LANG="en_US.utf8"
declare -x OLDPWD="/tmp"
declare -x PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
declare -x PGDATA="/var/lib/postgresql/data"
declare -x PG_MAJOR="17"
declare -x PG_SHA256="9cf136a703d8ee2f83465c43be4e9e8e7930c82b0bfba13be7e2537be769ac55"
declare -x PG_VERSION="17.12"
declare -x PWD="/root"
declare -x SHLVL="1"
declare -x TERM="xterm"
declare -x X="2"
declare -x Y="3"
box:~# A=1 B=2
box:~# echo $A$B
12
box:~# env | grep "^[AB]="
B=2
A=1
box:~# export 1a=2
bash: export: `1a=2': not a valid identifier
box:~# echo $?
1
box:~# export a-b=2
bash: export: `a-b=2': not a valid identifier
box:~# PATH=$PATH:/opt/bin
box:~# echo $PATH
/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/opt/bin
box:~# ls -d /etc
/etc
box:~# export Z
box:~# export | grep Z
declare -x Z
box:~# X=5 env | grep X
X=5
box:~# unset X
box:~# echo "[$X]"
[]
box:~# export PATH=/nowhere
box:~# ls
bash: ls: command not found
box:~# exit
exit
[exit 127]
```

## `docker run --rm -it -e COLOR=red --hostname box --entrypoint bash ubuntu`

```text
root@box:/# env
HOSTNAME=box
COLOR=red
PWD=/
HOME=/root
LS_COLORS=rs=0:di=01;34:ln=01;36:mh=00:pi=40;33:so=01;35:do=01;35:bd=40;33;01:cd=40;33;01:or=40;31;01:mi=00:su=37;41:sg=30;43:ca=00:tw=30;42:ow=34;42:st=37;44:ex=01;32:*.tar=01;31:*.tgz=01;31:*.arc=01;31:*.arj=01;31:*.taz=01;31:*.lha=01;31:*.lz4=01;31:*.lzh=01;31:*.lzma=01;31:*.tlz=01;31:*.txz=01;31:*.tzo=01;31:*.t7z=01;31:*.zip=01;31:*.z=01;31:*.dz=01;31:*.gz=01;31:*.lrz=01;31:*.lz=01;31:*.lzo=01;31:*.xz=01;31:*.zst=01;31:*.tzst=01;31:*.bz2=01;31:*.bz=01;31:*.tbz=01;31:*.tbz2=01;31:*.tz=01;31:*.deb=01;31:*.rpm=01;31:*.jar=01;31:*.war=01;31:*.ear=01;31:*.sar=01;31:*.rar=01;31:*.alz=01;31:*.ace=01;31:*.zoo=01;31:*.cpio=01;31:*.7z=01;31:*.rz=01;31:*.cab=01;31:*.wim=01;31:*.swm=01;31:*.dwm=01;31:*.esd=01;31:*.avif=01;35:*.jpg=01;35:*.jpeg=01;35:*.mjpg=01;35:*.mjpeg=01;35:*.gif=01;35:*.bmp=01;35:*.pbm=01;35:*.pgm=01;35:*.ppm=01;35:*.tga=01;35:*.xbm=01;35:*.xpm=01;35:*.tif=01;35:*.tiff=01;35:*.png=01;35:*.svg=01;35:*.svgz=01;35:*.mng=01;35:*.pcx=01;35:*.mov=01;35:*.mpg=01;35:*.mpeg=01;35:*.m2v=01;35:*.mkv=01;35:*.webm=01;35:*.webp=01;35:*.ogm=01;35:*.mp4=01;35:*.m4v=01;35:*.mp4v=01;35:*.vob=01;35:*.qt=01;35:*.nuv=01;35:*.wmv=01;35:*.asf=01;35:*.rm=01;35:*.rmvb=01;35:*.flc=01;35:*.avi=01;35:*.fli=01;35:*.flv=01;35:*.gl=01;35:*.dl=01;35:*.xcf=01;35:*.xwd=01;35:*.yuv=01;35:*.cgm=01;35:*.emf=01;35:*.ogv=01;35:*.ogx=01;35:*.aac=00;36:*.au=00;36:*.flac=00;36:*.m4a=00;36:*.mid=00;36:*.midi=00;36:*.mka=00;36:*.mp3=00;36:*.mpc=00;36:*.ogg=00;36:*.ra=00;36:*.wav=00;36:*.oga=00;36:*.opus=00;36:*.spx=00;36:*.xspf=00;36:*~=00;90:*#=00;90:*.bak=00;90:*.old=00;90:*.orig=00;90:*.part=00;90:*.rej=00;90:*.swp=00;90:*.tmp=00;90:*.dpkg-dist=00;90:*.dpkg-old=00;90:*.ucf-dist=00;90:*.ucf-new=00;90:*.ucf-old=00;90:*.rpmnew=00;90:*.rpmorig=00;90:*.rpmsave=00;90:
TERM=xterm
SHLVL=1
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
_=/usr/bin/env
root@box:/# export
declare -x COLOR="red"
declare -x HOME="/root"
declare -x HOSTNAME="box"
declare -x LS_COLORS="rs=0:di=01;34:ln=01;36:mh=00:pi=40;33:so=01;35:do=01;35:bd=40;33;01:cd=40;33;01:or=40;31;01:mi=00:su=37;41:sg=30;43:ca=00:tw=30;42:ow=34;42:st=37;44:ex=01;32:*.tar=01;31:*.tgz=01;31:*.arc=01;31:*.arj=01;31:*.taz=01;31:*.lha=01;31:*.lz4=01;31:*.lzh=01;31:*.lzma=01;31:*.tlz=01;31:*.txz=01;31:*.tzo=01;31:*.t7z=01;31:*.zip=01;31:*.z=01;31:*.dz=01;31:*.gz=01;31:*.lrz=01;31:*.lz=01;31:*.lzo=01;31:*.xz=01;31:*.zst=01;31:*.tzst=01;31:*.bz2=01;31:*.bz=01;31:*.tbz=01;31:*.tbz2=01;31:*.tz=01;31:*.deb=01;31:*.rpm=01;31:*.jar=01;31:*.war=01;31:*.ear=01;31:*.sar=01;31:*.rar=01;31:*.alz=01;31:*.ace=01;31:*.zoo=01;31:*.cpio=01;31:*.7z=01;31:*.rz=01;31:*.cab=01;31:*.wim=01;31:*.swm=01;31:*.dwm=01;31:*.esd=01;31:*.avif=01;35:*.jpg=01;35:*.jpeg=01;35:*.mjpg=01;35:*.mjpeg=01;35:*.gif=01;35:*.bmp=01;35:*.pbm=01;35:*.pgm=01;35:*.ppm=01;35:*.tga=01;35:*.xbm=01;35:*.xpm=01;35:*.tif=01;35:*.tiff=01;35:*.png=01;35:*.svg=01;35:*.svgz=01;35:*.mng=01;35:*.pcx=01;35:*.mov=01;35:*.mpg=01;35:*.mpeg=01;35:*.m2v=01;35:*.mkv=01;35:*.webm=01;35:*.webp=01;35:*.ogm=01;35:*.mp4=01;35:*.m4v=01;35:*.mp4v=01;35:*.vob=01;35:*.qt=01;35:*.nuv=01;35:*.wmv=01;35:*.asf=01;35:*.rm=01;35:*.rmvb=01;35:*.flc=01;35:*.avi=01;35:*.fli=01;35:*.flv=01;35:*.gl=01;35:*.dl=01;35:*.xcf=01;35:*.xwd=01;35:*.yuv=01;35:*.cgm=01;35:*.emf=01;35:*.ogv=01;35:*.ogx=01;35:*.aac=00;36:*.au=00;36:*.flac=00;36:*.m4a=00;36:*.mid=00;36:*.midi=00;36:*.mka=00;36:*.mp3=00;36:*.mpc=00;36:*.ogg=00;36:*.ra=00;36:*.wav=00;36:*.oga=00;36:*.opus=00;36:*.spx=00;36:*.xspf=00;36:*~=00;90:*#=00;90:*.bak=00;90:*.old=00;90:*.orig=00;90:*.part=00;90:*.rej=00;90:*.swp=00;90:*.tmp=00;90:*.dpkg-dist=00;90:*.dpkg-old=00;90:*.ucf-dist=00;90:*.ucf-new=00;90:*.ucf-old=00;90:*.rpmnew=00;90:*.rpmorig=00;90:*.rpmsave=00;90:"
declare -x OLDPWD
declare -x PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
declare -x PWD="/"
declare -x SHLVL="1"
declare -x TERM="xterm"
root@box:/# export X=1
root@box:/# env
HOSTNAME=box
COLOR=red
PWD=/
X=1
HOME=/root
LS_COLORS=rs=0:di=01;34:ln=01;36:mh=00:pi=40;33:so=01;35:do=01;35:bd=40;33;01:cd=40;33;01:or=40;31;01:mi=00:su=37;41:sg=30;43:ca=00:tw=30;42:ow=34;42:st=37;44:ex=01;32:*.tar=01;31:*.tgz=01;31:*.arc=01;31:*.arj=01;31:*.taz=01;31:*.lha=01;31:*.lz4=01;31:*.lzh=01;31:*.lzma=01;31:*.tlz=01;31:*.txz=01;31:*.tzo=01;31:*.t7z=01;31:*.zip=01;31:*.z=01;31:*.dz=01;31:*.gz=01;31:*.lrz=01;31:*.lz=01;31:*.lzo=01;31:*.xz=01;31:*.zst=01;31:*.tzst=01;31:*.bz2=01;31:*.bz=01;31:*.tbz=01;31:*.tbz2=01;31:*.tz=01;31:*.deb=01;31:*.rpm=01;31:*.jar=01;31:*.war=01;31:*.ear=01;31:*.sar=01;31:*.rar=01;31:*.alz=01;31:*.ace=01;31:*.zoo=01;31:*.cpio=01;31:*.7z=01;31:*.rz=01;31:*.cab=01;31:*.wim=01;31:*.swm=01;31:*.dwm=01;31:*.esd=01;31:*.avif=01;35:*.jpg=01;35:*.jpeg=01;35:*.mjpg=01;35:*.mjpeg=01;35:*.gif=01;35:*.bmp=01;35:*.pbm=01;35:*.pgm=01;35:*.ppm=01;35:*.tga=01;35:*.xbm=01;35:*.xpm=01;35:*.tif=01;35:*.tiff=01;35:*.png=01;35:*.svg=01;35:*.svgz=01;35:*.mng=01;35:*.pcx=01;35:*.mov=01;35:*.mpg=01;35:*.mpeg=01;35:*.m2v=01;35:*.mkv=01;35:*.webm=01;35:*.webp=01;35:*.ogm=01;35:*.mp4=01;35:*.m4v=01;35:*.mp4v=01;35:*.vob=01;35:*.qt=01;35:*.nuv=01;35:*.wmv=01;35:*.asf=01;35:*.rm=01;35:*.rmvb=01;35:*.flc=01;35:*.avi=01;35:*.fli=01;35:*.flv=01;35:*.gl=01;35:*.dl=01;35:*.xcf=01;35:*.xwd=01;35:*.yuv=01;35:*.cgm=01;35:*.emf=01;35:*.ogv=01;35:*.ogx=01;35:*.aac=00;36:*.au=00;36:*.flac=00;36:*.m4a=00;36:*.mid=00;36:*.midi=00;36:*.mka=00;36:*.mp3=00;36:*.mpc=00;36:*.ogg=00;36:*.ra=00;36:*.wav=00;36:*.oga=00;36:*.opus=00;36:*.spx=00;36:*.xspf=00;36:*~=00;90:*#=00;90:*.bak=00;90:*.old=00;90:*.orig=00;90:*.part=00;90:*.rej=00;90:*.swp=00;90:*.tmp=00;90:*.dpkg-dist=00;90:*.dpkg-old=00;90:*.ucf-dist=00;90:*.ucf-new=00;90:*.ucf-old=00;90:*.rpmnew=00;90:*.rpmorig=00;90:*.rpmsave=00;90:
TERM=xterm
SHLVL=1
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
_=/usr/bin/env
root@box:/# export
declare -x COLOR="red"
declare -x HOME="/root"
declare -x HOSTNAME="box"
declare -x LS_COLORS="rs=0:di=01;34:ln=01;36:mh=00:pi=40;33:so=01;35:do=01;35:bd=40;33;01:cd=40;33;01:or=40;31;01:mi=00:su=37;41:sg=30;43:ca=00:tw=30;42:ow=34;42:st=37;44:ex=01;32:*.tar=01;31:*.tgz=01;31:*.arc=01;31:*.arj=01;31:*.taz=01;31:*.lha=01;31:*.lz4=01;31:*.lzh=01;31:*.lzma=01;31:*.tlz=01;31:*.txz=01;31:*.tzo=01;31:*.t7z=01;31:*.zip=01;31:*.z=01;31:*.dz=01;31:*.gz=01;31:*.lrz=01;31:*.lz=01;31:*.lzo=01;31:*.xz=01;31:*.zst=01;31:*.tzst=01;31:*.bz2=01;31:*.bz=01;31:*.tbz=01;31:*.tbz2=01;31:*.tz=01;31:*.deb=01;31:*.rpm=01;31:*.jar=01;31:*.war=01;31:*.ear=01;31:*.sar=01;31:*.rar=01;31:*.alz=01;31:*.ace=01;31:*.zoo=01;31:*.cpio=01;31:*.7z=01;31:*.rz=01;31:*.cab=01;31:*.wim=01;31:*.swm=01;31:*.dwm=01;31:*.esd=01;31:*.avif=01;35:*.jpg=01;35:*.jpeg=01;35:*.mjpg=01;35:*.mjpeg=01;35:*.gif=01;35:*.bmp=01;35:*.pbm=01;35:*.pgm=01;35:*.ppm=01;35:*.tga=01;35:*.xbm=01;35:*.xpm=01;35:*.tif=01;35:*.tiff=01;35:*.png=01;35:*.svg=01;35:*.svgz=01;35:*.mng=01;35:*.pcx=01;35:*.mov=01;35:*.mpg=01;35:*.mpeg=01;35:*.m2v=01;35:*.mkv=01;35:*.webm=01;35:*.webp=01;35:*.ogm=01;35:*.mp4=01;35:*.m4v=01;35:*.mp4v=01;35:*.vob=01;35:*.qt=01;35:*.nuv=01;35:*.wmv=01;35:*.asf=01;35:*.rm=01;35:*.rmvb=01;35:*.flc=01;35:*.avi=01;35:*.fli=01;35:*.flv=01;35:*.gl=01;35:*.dl=01;35:*.xcf=01;35:*.xwd=01;35:*.yuv=01;35:*.cgm=01;35:*.emf=01;35:*.ogv=01;35:*.ogx=01;35:*.aac=00;36:*.au=00;36:*.flac=00;36:*.m4a=00;36:*.mid=00;36:*.midi=00;36:*.mka=00;36:*.mp3=00;36:*.mpc=00;36:*.ogg=00;36:*.ra=00;36:*.wav=00;36:*.oga=00;36:*.opus=00;36:*.spx=00;36:*.xspf=00;36:*~=00;90:*#=00;90:*.bak=00;90:*.old=00;90:*.orig=00;90:*.part=00;90:*.rej=00;90:*.swp=00;90:*.tmp=00;90:*.dpkg-dist=00;90:*.dpkg-old=00;90:*.ucf-dist=00;90:*.ucf-new=00;90:*.ucf-old=00;90:*.rpmnew=00;90:*.rpmorig=00;90:*.rpmsave=00;90:"
declare -x OLDPWD
declare -x PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
declare -x PWD="/"
declare -x SHLVL="1"
declare -x TERM="xterm"
declare -x X="1"
root@box:/# echo $X
1
root@box:/# X=2
root@box:/# echo $X
2
root@box:/# env | grep X
X=2
root@box:/# Y=3
root@box:/# echo $Y
3
root@box:/# env | grep Y
root@box:/# export Y
root@box:/# env | grep Y
Y=3
root@box:/# cd /tmp
root@box:/tmp# env
HOSTNAME=box
COLOR=red
PWD=/tmp
Y=3
X=2
HOME=/root
LS_COLORS=rs=0:di=01;34:ln=01;36:mh=00:pi=40;33:so=01;35:do=01;35:bd=40;33;01:cd=40;33;01:or=40;31;01:mi=00:su=37;41:sg=30;43:ca=00:tw=30;42:ow=34;42:st=37;44:ex=01;32:*.tar=01;31:*.tgz=01;31:*.arc=01;31:*.arj=01;31:*.taz=01;31:*.lha=01;31:*.lz4=01;31:*.lzh=01;31:*.lzma=01;31:*.tlz=01;31:*.txz=01;31:*.tzo=01;31:*.t7z=01;31:*.zip=01;31:*.z=01;31:*.dz=01;31:*.gz=01;31:*.lrz=01;31:*.lz=01;31:*.lzo=01;31:*.xz=01;31:*.zst=01;31:*.tzst=01;31:*.bz2=01;31:*.bz=01;31:*.tbz=01;31:*.tbz2=01;31:*.tz=01;31:*.deb=01;31:*.rpm=01;31:*.jar=01;31:*.war=01;31:*.ear=01;31:*.sar=01;31:*.rar=01;31:*.alz=01;31:*.ace=01;31:*.zoo=01;31:*.cpio=01;31:*.7z=01;31:*.rz=01;31:*.cab=01;31:*.wim=01;31:*.swm=01;31:*.dwm=01;31:*.esd=01;31:*.avif=01;35:*.jpg=01;35:*.jpeg=01;35:*.mjpg=01;35:*.mjpeg=01;35:*.gif=01;35:*.bmp=01;35:*.pbm=01;35:*.pgm=01;35:*.ppm=01;35:*.tga=01;35:*.xbm=01;35:*.xpm=01;35:*.tif=01;35:*.tiff=01;35:*.png=01;35:*.svg=01;35:*.svgz=01;35:*.mng=01;35:*.pcx=01;35:*.mov=01;35:*.mpg=01;35:*.mpeg=01;35:*.m2v=01;35:*.mkv=01;35:*.webm=01;35:*.webp=01;35:*.ogm=01;35:*.mp4=01;35:*.m4v=01;35:*.mp4v=01;35:*.vob=01;35:*.qt=01;35:*.nuv=01;35:*.wmv=01;35:*.asf=01;35:*.rm=01;35:*.rmvb=01;35:*.flc=01;35:*.avi=01;35:*.fli=01;35:*.flv=01;35:*.gl=01;35:*.dl=01;35:*.xcf=01;35:*.xwd=01;35:*.yuv=01;35:*.cgm=01;35:*.emf=01;35:*.ogv=01;35:*.ogx=01;35:*.aac=00;36:*.au=00;36:*.flac=00;36:*.m4a=00;36:*.mid=00;36:*.midi=00;36:*.mka=00;36:*.mp3=00;36:*.mpc=00;36:*.ogg=00;36:*.ra=00;36:*.wav=00;36:*.oga=00;36:*.opus=00;36:*.spx=00;36:*.xspf=00;36:*~=00;90:*#=00;90:*.bak=00;90:*.old=00;90:*.orig=00;90:*.part=00;90:*.rej=00;90:*.swp=00;90:*.tmp=00;90:*.dpkg-dist=00;90:*.dpkg-old=00;90:*.ucf-dist=00;90:*.ucf-new=00;90:*.ucf-old=00;90:*.rpmnew=00;90:*.rpmorig=00;90:*.rpmsave=00;90:
TERM=xterm
SHLVL=1
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
OLDPWD=/
_=/usr/bin/env
root@box:/tmp# cd /nope
bash: cd: /nope: No such file or directory
root@box:/tmp# echo $?
1
root@box:/tmp# cd
root@box:~# env | grep PWD
PWD=/root
OLDPWD=/tmp
root@box:~# echo $PWD $OLDPWD $SHLVL
/root /tmp 1
root@box:~# export A="a b" B='c$"d'
root@box:~# export
declare -x A="a b"
declare -x B="c\$\"d"
declare -x COLOR="red"
declare -x HOME="/root"
declare -x HOSTNAME="box"
declare -x LS_COLORS="rs=0:di=01;34:ln=01;36:mh=00:pi=40;33:so=01;35:do=01;35:bd=40;33;01:cd=40;33;01:or=40;31;01:mi=00:su=37;41:sg=30;43:ca=00:tw=30;42:ow=34;42:st=37;44:ex=01;32:*.tar=01;31:*.tgz=01;31:*.arc=01;31:*.arj=01;31:*.taz=01;31:*.lha=01;31:*.lz4=01;31:*.lzh=01;31:*.lzma=01;31:*.tlz=01;31:*.txz=01;31:*.tzo=01;31:*.t7z=01;31:*.zip=01;31:*.z=01;31:*.dz=01;31:*.gz=01;31:*.lrz=01;31:*.lz=01;31:*.lzo=01;31:*.xz=01;31:*.zst=01;31:*.tzst=01;31:*.bz2=01;31:*.bz=01;31:*.tbz=01;31:*.tbz2=01;31:*.tz=01;31:*.deb=01;31:*.rpm=01;31:*.jar=01;31:*.war=01;31:*.ear=01;31:*.sar=01;31:*.rar=01;31:*.alz=01;31:*.ace=01;31:*.zoo=01;31:*.cpio=01;31:*.7z=01;31:*.rz=01;31:*.cab=01;31:*.wim=01;31:*.swm=01;31:*.dwm=01;31:*.esd=01;31:*.avif=01;35:*.jpg=01;35:*.jpeg=01;35:*.mjpg=01;35:*.mjpeg=01;35:*.gif=01;35:*.bmp=01;35:*.pbm=01;35:*.pgm=01;35:*.ppm=01;35:*.tga=01;35:*.xbm=01;35:*.xpm=01;35:*.tif=01;35:*.tiff=01;35:*.png=01;35:*.svg=01;35:*.svgz=01;35:*.mng=01;35:*.pcx=01;35:*.mov=01;35:*.mpg=01;35:*.mpeg=01;35:*.m2v=01;35:*.mkv=01;35:*.webm=01;35:*.webp=01;35:*.ogm=01;35:*.mp4=01;35:*.m4v=01;35:*.mp4v=01;35:*.vob=01;35:*.qt=01;35:*.nuv=01;35:*.wmv=01;35:*.asf=01;35:*.rm=01;35:*.rmvb=01;35:*.flc=01;35:*.avi=01;35:*.fli=01;35:*.flv=01;35:*.gl=01;35:*.dl=01;35:*.xcf=01;35:*.xwd=01;35:*.yuv=01;35:*.cgm=01;35:*.emf=01;35:*.ogv=01;35:*.ogx=01;35:*.aac=00;36:*.au=00;36:*.flac=00;36:*.m4a=00;36:*.mid=00;36:*.midi=00;36:*.mka=00;36:*.mp3=00;36:*.mpc=00;36:*.ogg=00;36:*.ra=00;36:*.wav=00;36:*.oga=00;36:*.opus=00;36:*.spx=00;36:*.xspf=00;36:*~=00;90:*#=00;90:*.bak=00;90:*.old=00;90:*.orig=00;90:*.part=00;90:*.rej=00;90:*.swp=00;90:*.tmp=00;90:*.dpkg-dist=00;90:*.dpkg-old=00;90:*.ucf-dist=00;90:*.ucf-new=00;90:*.ucf-old=00;90:*.rpmnew=00;90:*.rpmorig=00;90:*.rpmsave=00;90:"
declare -x OLDPWD="/tmp"
declare -x PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
declare -x PWD="/root"
declare -x SHLVL="1"
declare -x TERM="xterm"
declare -x X="2"
declare -x Y="3"
root@box:~# A=1 B=2
root@box:~# echo $A$B
12
root@box:~# env | grep "^[AB]="
B=2
A=1
root@box:~# export 1a=2
bash: export: `1a=2': not a valid identifier
root@box:~# echo $?
1
root@box:~# export a-b=2
bash: export: `a-b=2': not a valid identifier
root@box:~# PATH=$PATH:/opt/bin
root@box:~# echo $PATH
/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/opt/bin
root@box:~# ls -d /etc
/etc
root@box:~# export Z
root@box:~# export | grep Z
declare -x Z
root@box:~# X=5 env | grep X
X=5
root@box:~# unset X
root@box:~# echo "[$X]"
[]
root@box:~# export PATH=/nowhere
root@box:~# ls
bash: ls: command not found
root@box:~# exit
exit
[exit 127]
```

## `docker run --rm -it -e COLOR=red --hostname box --entrypoint bash ubuntu:24.04`

```text
root@box:/# env
HOSTNAME=box
COLOR=red
PWD=/
HOME=/root
LS_COLORS=rs=0:di=01;34:ln=01;36:mh=00:pi=40;33:so=01;35:do=01;35:bd=40;33;01:cd=40;33;01:or=40;31;01:mi=00:su=37;41:sg=30;43:ca=00:tw=30;42:ow=34;42:st=37;44:ex=01;32:*.tar=01;31:*.tgz=01;31:*.arc=01;31:*.arj=01;31:*.taz=01;31:*.lha=01;31:*.lz4=01;31:*.lzh=01;31:*.lzma=01;31:*.tlz=01;31:*.txz=01;31:*.tzo=01;31:*.t7z=01;31:*.zip=01;31:*.z=01;31:*.dz=01;31:*.gz=01;31:*.lrz=01;31:*.lz=01;31:*.lzo=01;31:*.xz=01;31:*.zst=01;31:*.tzst=01;31:*.bz2=01;31:*.bz=01;31:*.tbz=01;31:*.tbz2=01;31:*.tz=01;31:*.deb=01;31:*.rpm=01;31:*.jar=01;31:*.war=01;31:*.ear=01;31:*.sar=01;31:*.rar=01;31:*.alz=01;31:*.ace=01;31:*.zoo=01;31:*.cpio=01;31:*.7z=01;31:*.rz=01;31:*.cab=01;31:*.wim=01;31:*.swm=01;31:*.dwm=01;31:*.esd=01;31:*.avif=01;35:*.jpg=01;35:*.jpeg=01;35:*.mjpg=01;35:*.mjpeg=01;35:*.gif=01;35:*.bmp=01;35:*.pbm=01;35:*.pgm=01;35:*.ppm=01;35:*.tga=01;35:*.xbm=01;35:*.xpm=01;35:*.tif=01;35:*.tiff=01;35:*.png=01;35:*.svg=01;35:*.svgz=01;35:*.mng=01;35:*.pcx=01;35:*.mov=01;35:*.mpg=01;35:*.mpeg=01;35:*.m2v=01;35:*.mkv=01;35:*.webm=01;35:*.webp=01;35:*.ogm=01;35:*.mp4=01;35:*.m4v=01;35:*.mp4v=01;35:*.vob=01;35:*.qt=01;35:*.nuv=01;35:*.wmv=01;35:*.asf=01;35:*.rm=01;35:*.rmvb=01;35:*.flc=01;35:*.avi=01;35:*.fli=01;35:*.flv=01;35:*.gl=01;35:*.dl=01;35:*.xcf=01;35:*.xwd=01;35:*.yuv=01;35:*.cgm=01;35:*.emf=01;35:*.ogv=01;35:*.ogx=01;35:*.aac=00;36:*.au=00;36:*.flac=00;36:*.m4a=00;36:*.mid=00;36:*.midi=00;36:*.mka=00;36:*.mp3=00;36:*.mpc=00;36:*.ogg=00;36:*.ra=00;36:*.wav=00;36:*.oga=00;36:*.opus=00;36:*.spx=00;36:*.xspf=00;36:*~=00;90:*#=00;90:*.bak=00;90:*.crdownload=00;90:*.dpkg-dist=00;90:*.dpkg-new=00;90:*.dpkg-old=00;90:*.dpkg-tmp=00;90:*.old=00;90:*.orig=00;90:*.part=00;90:*.rej=00;90:*.rpmnew=00;90:*.rpmorig=00;90:*.rpmsave=00;90:*.swp=00;90:*.tmp=00;90:*.ucf-dist=00;90:*.ucf-new=00;90:*.ucf-old=00;90:
TERM=xterm
SHLVL=1
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
_=/usr/bin/env
root@box:/# export
declare -x COLOR="red"
declare -x HOME="/root"
declare -x HOSTNAME="box"
declare -x LS_COLORS="rs=0:di=01;34:ln=01;36:mh=00:pi=40;33:so=01;35:do=01;35:bd=40;33;01:cd=40;33;01:or=40;31;01:mi=00:su=37;41:sg=30;43:ca=00:tw=30;42:ow=34;42:st=37;44:ex=01;32:*.tar=01;31:*.tgz=01;31:*.arc=01;31:*.arj=01;31:*.taz=01;31:*.lha=01;31:*.lz4=01;31:*.lzh=01;31:*.lzma=01;31:*.tlz=01;31:*.txz=01;31:*.tzo=01;31:*.t7z=01;31:*.zip=01;31:*.z=01;31:*.dz=01;31:*.gz=01;31:*.lrz=01;31:*.lz=01;31:*.lzo=01;31:*.xz=01;31:*.zst=01;31:*.tzst=01;31:*.bz2=01;31:*.bz=01;31:*.tbz=01;31:*.tbz2=01;31:*.tz=01;31:*.deb=01;31:*.rpm=01;31:*.jar=01;31:*.war=01;31:*.ear=01;31:*.sar=01;31:*.rar=01;31:*.alz=01;31:*.ace=01;31:*.zoo=01;31:*.cpio=01;31:*.7z=01;31:*.rz=01;31:*.cab=01;31:*.wim=01;31:*.swm=01;31:*.dwm=01;31:*.esd=01;31:*.avif=01;35:*.jpg=01;35:*.jpeg=01;35:*.mjpg=01;35:*.mjpeg=01;35:*.gif=01;35:*.bmp=01;35:*.pbm=01;35:*.pgm=01;35:*.ppm=01;35:*.tga=01;35:*.xbm=01;35:*.xpm=01;35:*.tif=01;35:*.tiff=01;35:*.png=01;35:*.svg=01;35:*.svgz=01;35:*.mng=01;35:*.pcx=01;35:*.mov=01;35:*.mpg=01;35:*.mpeg=01;35:*.m2v=01;35:*.mkv=01;35:*.webm=01;35:*.webp=01;35:*.ogm=01;35:*.mp4=01;35:*.m4v=01;35:*.mp4v=01;35:*.vob=01;35:*.qt=01;35:*.nuv=01;35:*.wmv=01;35:*.asf=01;35:*.rm=01;35:*.rmvb=01;35:*.flc=01;35:*.avi=01;35:*.fli=01;35:*.flv=01;35:*.gl=01;35:*.dl=01;35:*.xcf=01;35:*.xwd=01;35:*.yuv=01;35:*.cgm=01;35:*.emf=01;35:*.ogv=01;35:*.ogx=01;35:*.aac=00;36:*.au=00;36:*.flac=00;36:*.m4a=00;36:*.mid=00;36:*.midi=00;36:*.mka=00;36:*.mp3=00;36:*.mpc=00;36:*.ogg=00;36:*.ra=00;36:*.wav=00;36:*.oga=00;36:*.opus=00;36:*.spx=00;36:*.xspf=00;36:*~=00;90:*#=00;90:*.bak=00;90:*.crdownload=00;90:*.dpkg-dist=00;90:*.dpkg-new=00;90:*.dpkg-old=00;90:*.dpkg-tmp=00;90:*.old=00;90:*.orig=00;90:*.part=00;90:*.rej=00;90:*.rpmnew=00;90:*.rpmorig=00;90:*.rpmsave=00;90:*.swp=00;90:*.tmp=00;90:*.ucf-dist=00;90:*.ucf-new=00;90:*.ucf-old=00;90:"
declare -x OLDPWD
declare -x PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
declare -x PWD="/"
declare -x SHLVL="1"
declare -x TERM="xterm"
root@box:/# export X=1
root@box:/# env
HOSTNAME=box
COLOR=red
PWD=/
X=1
HOME=/root
LS_COLORS=rs=0:di=01;34:ln=01;36:mh=00:pi=40;33:so=01;35:do=01;35:bd=40;33;01:cd=40;33;01:or=40;31;01:mi=00:su=37;41:sg=30;43:ca=00:tw=30;42:ow=34;42:st=37;44:ex=01;32:*.tar=01;31:*.tgz=01;31:*.arc=01;31:*.arj=01;31:*.taz=01;31:*.lha=01;31:*.lz4=01;31:*.lzh=01;31:*.lzma=01;31:*.tlz=01;31:*.txz=01;31:*.tzo=01;31:*.t7z=01;31:*.zip=01;31:*.z=01;31:*.dz=01;31:*.gz=01;31:*.lrz=01;31:*.lz=01;31:*.lzo=01;31:*.xz=01;31:*.zst=01;31:*.tzst=01;31:*.bz2=01;31:*.bz=01;31:*.tbz=01;31:*.tbz2=01;31:*.tz=01;31:*.deb=01;31:*.rpm=01;31:*.jar=01;31:*.war=01;31:*.ear=01;31:*.sar=01;31:*.rar=01;31:*.alz=01;31:*.ace=01;31:*.zoo=01;31:*.cpio=01;31:*.7z=01;31:*.rz=01;31:*.cab=01;31:*.wim=01;31:*.swm=01;31:*.dwm=01;31:*.esd=01;31:*.avif=01;35:*.jpg=01;35:*.jpeg=01;35:*.mjpg=01;35:*.mjpeg=01;35:*.gif=01;35:*.bmp=01;35:*.pbm=01;35:*.pgm=01;35:*.ppm=01;35:*.tga=01;35:*.xbm=01;35:*.xpm=01;35:*.tif=01;35:*.tiff=01;35:*.png=01;35:*.svg=01;35:*.svgz=01;35:*.mng=01;35:*.pcx=01;35:*.mov=01;35:*.mpg=01;35:*.mpeg=01;35:*.m2v=01;35:*.mkv=01;35:*.webm=01;35:*.webp=01;35:*.ogm=01;35:*.mp4=01;35:*.m4v=01;35:*.mp4v=01;35:*.vob=01;35:*.qt=01;35:*.nuv=01;35:*.wmv=01;35:*.asf=01;35:*.rm=01;35:*.rmvb=01;35:*.flc=01;35:*.avi=01;35:*.fli=01;35:*.flv=01;35:*.gl=01;35:*.dl=01;35:*.xcf=01;35:*.xwd=01;35:*.yuv=01;35:*.cgm=01;35:*.emf=01;35:*.ogv=01;35:*.ogx=01;35:*.aac=00;36:*.au=00;36:*.flac=00;36:*.m4a=00;36:*.mid=00;36:*.midi=00;36:*.mka=00;36:*.mp3=00;36:*.mpc=00;36:*.ogg=00;36:*.ra=00;36:*.wav=00;36:*.oga=00;36:*.opus=00;36:*.spx=00;36:*.xspf=00;36:*~=00;90:*#=00;90:*.bak=00;90:*.crdownload=00;90:*.dpkg-dist=00;90:*.dpkg-new=00;90:*.dpkg-old=00;90:*.dpkg-tmp=00;90:*.old=00;90:*.orig=00;90:*.part=00;90:*.rej=00;90:*.rpmnew=00;90:*.rpmorig=00;90:*.rpmsave=00;90:*.swp=00;90:*.tmp=00;90:*.ucf-dist=00;90:*.ucf-new=00;90:*.ucf-old=00;90:
TERM=xterm
SHLVL=1
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
_=/usr/bin/env
root@box:/# export
declare -x COLOR="red"
declare -x HOME="/root"
declare -x HOSTNAME="box"
declare -x LS_COLORS="rs=0:di=01;34:ln=01;36:mh=00:pi=40;33:so=01;35:do=01;35:bd=40;33;01:cd=40;33;01:or=40;31;01:mi=00:su=37;41:sg=30;43:ca=00:tw=30;42:ow=34;42:st=37;44:ex=01;32:*.tar=01;31:*.tgz=01;31:*.arc=01;31:*.arj=01;31:*.taz=01;31:*.lha=01;31:*.lz4=01;31:*.lzh=01;31:*.lzma=01;31:*.tlz=01;31:*.txz=01;31:*.tzo=01;31:*.t7z=01;31:*.zip=01;31:*.z=01;31:*.dz=01;31:*.gz=01;31:*.lrz=01;31:*.lz=01;31:*.lzo=01;31:*.xz=01;31:*.zst=01;31:*.tzst=01;31:*.bz2=01;31:*.bz=01;31:*.tbz=01;31:*.tbz2=01;31:*.tz=01;31:*.deb=01;31:*.rpm=01;31:*.jar=01;31:*.war=01;31:*.ear=01;31:*.sar=01;31:*.rar=01;31:*.alz=01;31:*.ace=01;31:*.zoo=01;31:*.cpio=01;31:*.7z=01;31:*.rz=01;31:*.cab=01;31:*.wim=01;31:*.swm=01;31:*.dwm=01;31:*.esd=01;31:*.avif=01;35:*.jpg=01;35:*.jpeg=01;35:*.mjpg=01;35:*.mjpeg=01;35:*.gif=01;35:*.bmp=01;35:*.pbm=01;35:*.pgm=01;35:*.ppm=01;35:*.tga=01;35:*.xbm=01;35:*.xpm=01;35:*.tif=01;35:*.tiff=01;35:*.png=01;35:*.svg=01;35:*.svgz=01;35:*.mng=01;35:*.pcx=01;35:*.mov=01;35:*.mpg=01;35:*.mpeg=01;35:*.m2v=01;35:*.mkv=01;35:*.webm=01;35:*.webp=01;35:*.ogm=01;35:*.mp4=01;35:*.m4v=01;35:*.mp4v=01;35:*.vob=01;35:*.qt=01;35:*.nuv=01;35:*.wmv=01;35:*.asf=01;35:*.rm=01;35:*.rmvb=01;35:*.flc=01;35:*.avi=01;35:*.fli=01;35:*.flv=01;35:*.gl=01;35:*.dl=01;35:*.xcf=01;35:*.xwd=01;35:*.yuv=01;35:*.cgm=01;35:*.emf=01;35:*.ogv=01;35:*.ogx=01;35:*.aac=00;36:*.au=00;36:*.flac=00;36:*.m4a=00;36:*.mid=00;36:*.midi=00;36:*.mka=00;36:*.mp3=00;36:*.mpc=00;36:*.ogg=00;36:*.ra=00;36:*.wav=00;36:*.oga=00;36:*.opus=00;36:*.spx=00;36:*.xspf=00;36:*~=00;90:*#=00;90:*.bak=00;90:*.crdownload=00;90:*.dpkg-dist=00;90:*.dpkg-new=00;90:*.dpkg-old=00;90:*.dpkg-tmp=00;90:*.old=00;90:*.orig=00;90:*.part=00;90:*.rej=00;90:*.rpmnew=00;90:*.rpmorig=00;90:*.rpmsave=00;90:*.swp=00;90:*.tmp=00;90:*.ucf-dist=00;90:*.ucf-new=00;90:*.ucf-old=00;90:"
declare -x OLDPWD
declare -x PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
declare -x PWD="/"
declare -x SHLVL="1"
declare -x TERM="xterm"
declare -x X="1"
root@box:/# echo $X
1
root@box:/# X=2
root@box:/# echo $X
2
root@box:/# env | grep X
X=2
root@box:/# Y=3
root@box:/# echo $Y
3
root@box:/# env | grep Y
root@box:/# export Y
root@box:/# env | grep Y
Y=3
root@box:/# cd /tmp
root@box:/tmp# env
HOSTNAME=box
COLOR=red
PWD=/tmp
Y=3
X=2
HOME=/root
LS_COLORS=rs=0:di=01;34:ln=01;36:mh=00:pi=40;33:so=01;35:do=01;35:bd=40;33;01:cd=40;33;01:or=40;31;01:mi=00:su=37;41:sg=30;43:ca=00:tw=30;42:ow=34;42:st=37;44:ex=01;32:*.tar=01;31:*.tgz=01;31:*.arc=01;31:*.arj=01;31:*.taz=01;31:*.lha=01;31:*.lz4=01;31:*.lzh=01;31:*.lzma=01;31:*.tlz=01;31:*.txz=01;31:*.tzo=01;31:*.t7z=01;31:*.zip=01;31:*.z=01;31:*.dz=01;31:*.gz=01;31:*.lrz=01;31:*.lz=01;31:*.lzo=01;31:*.xz=01;31:*.zst=01;31:*.tzst=01;31:*.bz2=01;31:*.bz=01;31:*.tbz=01;31:*.tbz2=01;31:*.tz=01;31:*.deb=01;31:*.rpm=01;31:*.jar=01;31:*.war=01;31:*.ear=01;31:*.sar=01;31:*.rar=01;31:*.alz=01;31:*.ace=01;31:*.zoo=01;31:*.cpio=01;31:*.7z=01;31:*.rz=01;31:*.cab=01;31:*.wim=01;31:*.swm=01;31:*.dwm=01;31:*.esd=01;31:*.avif=01;35:*.jpg=01;35:*.jpeg=01;35:*.mjpg=01;35:*.mjpeg=01;35:*.gif=01;35:*.bmp=01;35:*.pbm=01;35:*.pgm=01;35:*.ppm=01;35:*.tga=01;35:*.xbm=01;35:*.xpm=01;35:*.tif=01;35:*.tiff=01;35:*.png=01;35:*.svg=01;35:*.svgz=01;35:*.mng=01;35:*.pcx=01;35:*.mov=01;35:*.mpg=01;35:*.mpeg=01;35:*.m2v=01;35:*.mkv=01;35:*.webm=01;35:*.webp=01;35:*.ogm=01;35:*.mp4=01;35:*.m4v=01;35:*.mp4v=01;35:*.vob=01;35:*.qt=01;35:*.nuv=01;35:*.wmv=01;35:*.asf=01;35:*.rm=01;35:*.rmvb=01;35:*.flc=01;35:*.avi=01;35:*.fli=01;35:*.flv=01;35:*.gl=01;35:*.dl=01;35:*.xcf=01;35:*.xwd=01;35:*.yuv=01;35:*.cgm=01;35:*.emf=01;35:*.ogv=01;35:*.ogx=01;35:*.aac=00;36:*.au=00;36:*.flac=00;36:*.m4a=00;36:*.mid=00;36:*.midi=00;36:*.mka=00;36:*.mp3=00;36:*.mpc=00;36:*.ogg=00;36:*.ra=00;36:*.wav=00;36:*.oga=00;36:*.opus=00;36:*.spx=00;36:*.xspf=00;36:*~=00;90:*#=00;90:*.bak=00;90:*.crdownload=00;90:*.dpkg-dist=00;90:*.dpkg-new=00;90:*.dpkg-old=00;90:*.dpkg-tmp=00;90:*.old=00;90:*.orig=00;90:*.part=00;90:*.rej=00;90:*.rpmnew=00;90:*.rpmorig=00;90:*.rpmsave=00;90:*.swp=00;90:*.tmp=00;90:*.ucf-dist=00;90:*.ucf-new=00;90:*.ucf-old=00;90:
TERM=xterm
SHLVL=1
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
OLDPWD=/
_=/usr/bin/env
root@box:/tmp# cd /nope
bash: cd: /nope: No such file or directory
root@box:/tmp# echo $?
1
root@box:/tmp# cd
root@box:~# env | grep PWD
PWD=/root
OLDPWD=/tmp
root@box:~# echo $PWD $OLDPWD $SHLVL
/root /tmp 1
root@box:~# export A="a b" B='c$"d'
root@box:~# export
declare -x A="a b"
declare -x B="c\$\"d"
declare -x COLOR="red"
declare -x HOME="/root"
declare -x HOSTNAME="box"
declare -x LS_COLORS="rs=0:di=01;34:ln=01;36:mh=00:pi=40;33:so=01;35:do=01;35:bd=40;33;01:cd=40;33;01:or=40;31;01:mi=00:su=37;41:sg=30;43:ca=00:tw=30;42:ow=34;42:st=37;44:ex=01;32:*.tar=01;31:*.tgz=01;31:*.arc=01;31:*.arj=01;31:*.taz=01;31:*.lha=01;31:*.lz4=01;31:*.lzh=01;31:*.lzma=01;31:*.tlz=01;31:*.txz=01;31:*.tzo=01;31:*.t7z=01;31:*.zip=01;31:*.z=01;31:*.dz=01;31:*.gz=01;31:*.lrz=01;31:*.lz=01;31:*.lzo=01;31:*.xz=01;31:*.zst=01;31:*.tzst=01;31:*.bz2=01;31:*.bz=01;31:*.tbz=01;31:*.tbz2=01;31:*.tz=01;31:*.deb=01;31:*.rpm=01;31:*.jar=01;31:*.war=01;31:*.ear=01;31:*.sar=01;31:*.rar=01;31:*.alz=01;31:*.ace=01;31:*.zoo=01;31:*.cpio=01;31:*.7z=01;31:*.rz=01;31:*.cab=01;31:*.wim=01;31:*.swm=01;31:*.dwm=01;31:*.esd=01;31:*.avif=01;35:*.jpg=01;35:*.jpeg=01;35:*.mjpg=01;35:*.mjpeg=01;35:*.gif=01;35:*.bmp=01;35:*.pbm=01;35:*.pgm=01;35:*.ppm=01;35:*.tga=01;35:*.xbm=01;35:*.xpm=01;35:*.tif=01;35:*.tiff=01;35:*.png=01;35:*.svg=01;35:*.svgz=01;35:*.mng=01;35:*.pcx=01;35:*.mov=01;35:*.mpg=01;35:*.mpeg=01;35:*.m2v=01;35:*.mkv=01;35:*.webm=01;35:*.webp=01;35:*.ogm=01;35:*.mp4=01;35:*.m4v=01;35:*.mp4v=01;35:*.vob=01;35:*.qt=01;35:*.nuv=01;35:*.wmv=01;35:*.asf=01;35:*.rm=01;35:*.rmvb=01;35:*.flc=01;35:*.avi=01;35:*.fli=01;35:*.flv=01;35:*.gl=01;35:*.dl=01;35:*.xcf=01;35:*.xwd=01;35:*.yuv=01;35:*.cgm=01;35:*.emf=01;35:*.ogv=01;35:*.ogx=01;35:*.aac=00;36:*.au=00;36:*.flac=00;36:*.m4a=00;36:*.mid=00;36:*.midi=00;36:*.mka=00;36:*.mp3=00;36:*.mpc=00;36:*.ogg=00;36:*.ra=00;36:*.wav=00;36:*.oga=00;36:*.opus=00;36:*.spx=00;36:*.xspf=00;36:*~=00;90:*#=00;90:*.bak=00;90:*.crdownload=00;90:*.dpkg-dist=00;90:*.dpkg-new=00;90:*.dpkg-old=00;90:*.dpkg-tmp=00;90:*.old=00;90:*.orig=00;90:*.part=00;90:*.rej=00;90:*.rpmnew=00;90:*.rpmorig=00;90:*.rpmsave=00;90:*.swp=00;90:*.tmp=00;90:*.ucf-dist=00;90:*.ucf-new=00;90:*.ucf-old=00;90:"
declare -x OLDPWD="/tmp"
declare -x PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
declare -x PWD="/root"
declare -x SHLVL="1"
declare -x TERM="xterm"
declare -x X="2"
declare -x Y="3"
root@box:~# A=1 B=2
root@box:~# echo $A$B
12
root@box:~# env | grep "^[AB]="
B=2
A=1
root@box:~# export 1a=2
bash: export: `1a=2': not a valid identifier
root@box:~# echo $?
1
root@box:~# export a-b=2
bash: export: `a-b=2': not a valid identifier
root@box:~# PATH=$PATH:/opt/bin
root@box:~# echo $PATH
/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/opt/bin
root@box:~# ls -d /etc
/etc
root@box:~# export Z
root@box:~# export | grep Z
declare -x Z
root@box:~# X=5 env | grep X
X=5
root@box:~# unset X
root@box:~# echo "[$X]"
[]
root@box:~# export PATH=/nowhere
root@box:~# ls
bash: ls: command not found
root@box:~# exit
exit
[exit 127]
```

## `docker run --rm -it -e COLOR=red --hostname box --entrypoint bash nginx`

```text
root@box:/# env
HOSTNAME=box
COLOR=red
PWD=/
ACME_VERSION=0.4.2
PKG_RELEASE=1~trixie
HOME=/root
DYNPKG_RELEASE=1~trixie
NJS_VERSION=1.0.2
TERM=xterm
SHLVL=1
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
NGINX_VERSION=1.31.11
NJS_RELEASE=1~trixie
_=/usr/bin/env
root@box:/# export
declare -x ACME_VERSION="0.4.2"
declare -x COLOR="red"
declare -x DYNPKG_RELEASE="1~trixie"
declare -x HOME="/root"
declare -x HOSTNAME="box"
declare -x NGINX_VERSION="1.31.11"
declare -x NJS_RELEASE="1~trixie"
declare -x NJS_VERSION="1.0.2"
declare -x OLDPWD
declare -x PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
declare -x PKG_RELEASE="1~trixie"
declare -x PWD="/"
declare -x SHLVL="1"
declare -x TERM="xterm"
root@box:/# export X=1
root@box:/# env
HOSTNAME=box
COLOR=red
PWD=/
ACME_VERSION=0.4.2
X=1
PKG_RELEASE=1~trixie
HOME=/root
DYNPKG_RELEASE=1~trixie
NJS_VERSION=1.0.2
TERM=xterm
SHLVL=1
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
NGINX_VERSION=1.31.11
NJS_RELEASE=1~trixie
_=/usr/bin/env
root@box:/# export
declare -x ACME_VERSION="0.4.2"
declare -x COLOR="red"
declare -x DYNPKG_RELEASE="1~trixie"
declare -x HOME="/root"
declare -x HOSTNAME="box"
declare -x NGINX_VERSION="1.31.11"
declare -x NJS_RELEASE="1~trixie"
declare -x NJS_VERSION="1.0.2"
declare -x OLDPWD
declare -x PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
declare -x PKG_RELEASE="1~trixie"
declare -x PWD="/"
declare -x SHLVL="1"
declare -x TERM="xterm"
declare -x X="1"
root@box:/# echo $X
1
root@box:/# X=2
root@box:/# echo $X
2
root@box:/# env | grep X
X=2
NGINX_VERSION=1.31.11
root@box:/# Y=3
root@box:/# echo $Y
3
root@box:/# env | grep Y
DYNPKG_RELEASE=1~trixie
root@box:/# export Y
root@box:/# env | grep Y
Y=3
DYNPKG_RELEASE=1~trixie
root@box:/# cd /tmp
root@box:/tmp# env
HOSTNAME=box
COLOR=red
PWD=/tmp
ACME_VERSION=0.4.2
Y=3
X=2
PKG_RELEASE=1~trixie
HOME=/root
DYNPKG_RELEASE=1~trixie
NJS_VERSION=1.0.2
TERM=xterm
SHLVL=1
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
NGINX_VERSION=1.31.11
NJS_RELEASE=1~trixie
OLDPWD=/
_=/usr/bin/env
root@box:/tmp# cd /nope
bash: cd: /nope: No such file or directory
root@box:/tmp# echo $?
1
root@box:/tmp# cd
root@box:~# env | grep PWD
PWD=/root
OLDPWD=/tmp
root@box:~# echo $PWD $OLDPWD $SHLVL
/root /tmp 1
root@box:~# export A="a b" B='c$"d'
root@box:~# export
declare -x A="a b"
declare -x ACME_VERSION="0.4.2"
declare -x B="c\$\"d"
declare -x COLOR="red"
declare -x DYNPKG_RELEASE="1~trixie"
declare -x HOME="/root"
declare -x HOSTNAME="box"
declare -x NGINX_VERSION="1.31.11"
declare -x NJS_RELEASE="1~trixie"
declare -x NJS_VERSION="1.0.2"
declare -x OLDPWD="/tmp"
declare -x PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
declare -x PKG_RELEASE="1~trixie"
declare -x PWD="/root"
declare -x SHLVL="1"
declare -x TERM="xterm"
declare -x X="2"
declare -x Y="3"
root@box:~# A=1 B=2
root@box:~# echo $A$B
12
root@box:~# env | grep "^[AB]="
B=2
A=1
root@box:~# export 1a=2
bash: export: `1a=2': not a valid identifier
root@box:~# echo $?
1
root@box:~# export a-b=2
bash: export: `a-b=2': not a valid identifier
root@box:~# PATH=$PATH:/opt/bin
root@box:~# echo $PATH
/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/opt/bin
root@box:~# ls -d /etc
/etc
root@box:~# export Z
root@box:~# export | grep Z
declare -x Z
root@box:~# X=5 env | grep X
X=5
NGINX_VERSION=1.31.11
root@box:~# unset X
root@box:~# echo "[$X]"
[]
root@box:~# export PATH=/nowhere
root@box:~# ls
bash: ls: command not found
root@box:~# exit
exit
[exit 127]
```

## `docker run --rm -it -e COLOR=red --hostname box --entrypoint bash redis`

```text
root@box:/data# env
HOSTNAME=box
COLOR=red
PWD=/data
HOME=/root
REDIS_VERSION=8.12.2
TERM=xterm
SHLVL=1
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
_=/usr/bin/env
root@box:/data# export
declare -x COLOR="red"
declare -x HOME="/root"
declare -x HOSTNAME="box"
declare -x OLDPWD
declare -x PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
declare -x PWD="/data"
declare -x REDIS_VERSION="8.12.2"
declare -x SHLVL="1"
declare -x TERM="xterm"
root@box:/data# export X=1
root@box:/data# env
HOSTNAME=box
COLOR=red
PWD=/data
X=1
HOME=/root
REDIS_VERSION=8.12.2
TERM=xterm
SHLVL=1
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
_=/usr/bin/env
root@box:/data# export
declare -x COLOR="red"
declare -x HOME="/root"
declare -x HOSTNAME="box"
declare -x OLDPWD
declare -x PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
declare -x PWD="/data"
declare -x REDIS_VERSION="8.12.2"
declare -x SHLVL="1"
declare -x TERM="xterm"
declare -x X="1"
root@box:/data# echo $X
1
root@box:/data# X=2
root@box:/data# echo $X
2
root@box:/data# env | grep X
X=2
root@box:/data# Y=3
root@box:/data# echo $Y
3
root@box:/data# env | grep Y
root@box:/data# export Y
root@box:/data# env | grep Y
Y=3
root@box:/data# cd /tmp
root@box:/tmp# env
HOSTNAME=box
COLOR=red
PWD=/tmp
Y=3
X=2
HOME=/root
REDIS_VERSION=8.12.2
TERM=xterm
SHLVL=1
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
OLDPWD=/data
_=/usr/bin/env
root@box:/tmp# cd /nope
bash: cd: /nope: No such file or directory
root@box:/tmp# echo $?
1
root@box:/tmp# cd
root@box:~# env | grep PWD
PWD=/root
OLDPWD=/tmp
root@box:~# echo $PWD $OLDPWD $SHLVL
/root /tmp 1
root@box:~# export A="a b" B='c$"d'
root@box:~# export
declare -x A="a b"
declare -x B="c\$\"d"
declare -x COLOR="red"
declare -x HOME="/root"
declare -x HOSTNAME="box"
declare -x OLDPWD="/tmp"
declare -x PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
declare -x PWD="/root"
declare -x REDIS_VERSION="8.12.2"
declare -x SHLVL="1"
declare -x TERM="xterm"
declare -x X="2"
declare -x Y="3"
root@box:~# A=1 B=2
root@box:~# echo $A$B
12
root@box:~# env | grep "^[AB]="
B=2
A=1
root@box:~# export 1a=2
bash: export: `1a=2': not a valid identifier
root@box:~# echo $?
1
root@box:~# export a-b=2
bash: export: `a-b=2': not a valid identifier
root@box:~# PATH=$PATH:/opt/bin
root@box:~# echo $PATH
/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/opt/bin
root@box:~# ls -d /etc
/etc
root@box:~# export Z
root@box:~# export | grep Z
declare -x Z
root@box:~# X=5 env | grep X
X=5
root@box:~# unset X
root@box:~# echo "[$X]"
[]
root@box:~# export PATH=/nowhere
root@box:~# ls
bash: ls: command not found
root@box:~# exit
exit
[exit 127]
```

## `docker run --rm -it -e COLOR=red --hostname box --entrypoint bash postgres`

```text
root@box:/# env
HOSTNAME=box
COLOR=red
PWD=/
HOME=/root
LANG=en_US.utf8
GOSU_VERSION=1.20
PG_MAJOR=19
PG_VERSION=19.0-2.pgdg13+1
TERM=xterm
SHLVL=1
PGDATA=/var/lib/postgresql/19/docker
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/usr/lib/postgresql/19/bin
_=/usr/bin/env
root@box:/# export
declare -x COLOR="red"
declare -x GOSU_VERSION="1.20"
declare -x HOME="/root"
declare -x HOSTNAME="box"
declare -x LANG="en_US.utf8"
declare -x OLDPWD
declare -x PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/usr/lib/postgresql/19/bin"
declare -x PGDATA="/var/lib/postgresql/19/docker"
declare -x PG_MAJOR="19"
declare -x PG_VERSION="19.0-2.pgdg13+1"
declare -x PWD="/"
declare -x SHLVL="1"
declare -x TERM="xterm"
root@box:/# export X=1
root@box:/# env
HOSTNAME=box
COLOR=red
PWD=/
X=1
HOME=/root
LANG=en_US.utf8
GOSU_VERSION=1.20
PG_MAJOR=19
PG_VERSION=19.0-2.pgdg13+1
TERM=xterm
SHLVL=1
PGDATA=/var/lib/postgresql/19/docker
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/usr/lib/postgresql/19/bin
_=/usr/bin/env
root@box:/# export
declare -x COLOR="red"
declare -x GOSU_VERSION="1.20"
declare -x HOME="/root"
declare -x HOSTNAME="box"
declare -x LANG="en_US.utf8"
declare -x OLDPWD
declare -x PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/usr/lib/postgresql/19/bin"
declare -x PGDATA="/var/lib/postgresql/19/docker"
declare -x PG_MAJOR="19"
declare -x PG_VERSION="19.0-2.pgdg13+1"
declare -x PWD="/"
declare -x SHLVL="1"
declare -x TERM="xterm"
declare -x X="1"
root@box:/# echo $X
1
root@box:/# X=2
root@box:/# echo $X
2
root@box:/# env | grep X
X=2
root@box:/# Y=3
root@box:/# echo $Y
3
root@box:/# env | grep Y
root@box:/# export Y
root@box:/# env | grep Y
Y=3
root@box:/# cd /tmp
root@box:/tmp# env
HOSTNAME=box
COLOR=red
PWD=/tmp
Y=3
X=2
HOME=/root
LANG=en_US.utf8
GOSU_VERSION=1.20
PG_MAJOR=19
PG_VERSION=19.0-2.pgdg13+1
TERM=xterm
SHLVL=1
PGDATA=/var/lib/postgresql/19/docker
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/usr/lib/postgresql/19/bin
OLDPWD=/
_=/usr/bin/env
root@box:/tmp# cd /nope
bash: cd: /nope: No such file or directory
root@box:/tmp# echo $?
1
root@box:/tmp# cd
root@box:~# env | grep PWD
PWD=/root
OLDPWD=/tmp
root@box:~# echo $PWD $OLDPWD $SHLVL
/root /tmp 1
root@box:~# export A="a b" B='c$"d'
root@box:~# export
declare -x A="a b"
declare -x B="c\$\"d"
declare -x COLOR="red"
declare -x GOSU_VERSION="1.20"
declare -x HOME="/root"
declare -x HOSTNAME="box"
declare -x LANG="en_US.utf8"
declare -x OLDPWD="/tmp"
declare -x PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/usr/lib/postgresql/19/bin"
declare -x PGDATA="/var/lib/postgresql/19/docker"
declare -x PG_MAJOR="19"
declare -x PG_VERSION="19.0-2.pgdg13+1"
declare -x PWD="/root"
declare -x SHLVL="1"
declare -x TERM="xterm"
declare -x X="2"
declare -x Y="3"
root@box:~# A=1 B=2
root@box:~# echo $A$B
12
root@box:~# env | grep "^[AB]="
B=2
A=1
root@box:~# export 1a=2
bash: export: `1a=2': not a valid identifier
root@box:~# echo $?
1
root@box:~# export a-b=2
bash: export: `a-b=2': not a valid identifier
root@box:~# PATH=$PATH:/opt/bin
root@box:~# echo $PATH
/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/usr/lib/postgresql/19/bin:/opt/bin
root@box:~# ls -d /etc
/etc
root@box:~# export Z
root@box:~# export | grep Z
declare -x Z
root@box:~# X=5 env | grep X
X=5
root@box:~# unset X
root@box:~# echo "[$X]"
[]
root@box:~# export PATH=/nowhere
root@box:~# ls
bash: ls: command not found
root@box:~# exit
exit
[exit 127]
```

## `docker run --rm -it -e COLOR=red --hostname box --entrypoint sh ubuntu`

```text
# env
HOSTNAME=box
HOME=/root
COLOR=red
TERM=xterm
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
PWD=/
# export
export COLOR='red'
export HOME='/root'
export HOSTNAME='box'
export PATH='/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin'
export PWD='/'
export TERM='xterm'
# export X=1
# env
HOSTNAME=box
HOME=/root
COLOR=red
X=1
TERM=xterm
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
PWD=/
# export
export COLOR='red'
export HOME='/root'
export HOSTNAME='box'
export PATH='/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin'
export PWD='/'
export TERM='xterm'
export X='1'
# echo $X
1
# X=2
# echo $X
2
# env | grep X
X=2
# Y=3
# echo $Y
3
# env | grep Y
# export Y
# env | grep Y
Y=3
# cd /tmp
# env
HOSTNAME=box
HOME=/root
OLDPWD=/
COLOR=red
X=2
TERM=xterm
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
Y=3
PWD=/tmp
# cd /nope
sh: 17: cd: can't cd to /nope
# echo $?
2
# cd
# env | grep PWD
OLDPWD=/tmp
PWD=/root
# echo $PWD $OLDPWD $SHLVL
/root /tmp
# export A="a b" B='c$"d'
# export
export A='a b'
export B='c$"d'
export COLOR='red'
export HOME='/root'
export HOSTNAME='box'
export OLDPWD='/tmp'
export PATH='/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin'
export PWD='/root'
export TERM='xterm'
export X='2'
export Y='3'
# A=1 B=2
# echo $A$B
12
# env | grep "^[AB]="
A=1
B=2
# export 1a=2
sh: 27: export: 1a: bad variable name
# echo $?
2
# export a-b=2
sh: 29: export: a-b: bad variable name
# PATH=$PATH:/opt/bin
# echo $PATH
/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/opt/bin
# ls -d /etc
/etc
# export Z
# export | grep Z
export Z
# X=5 env | grep X
X=5
# unset X
# echo "[$X]"
[]
# export PATH=/nowhere
# ls
sh: 39: ls: not found
# exit
[exit 127]
```

## `docker exec box-u env`

```text
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
HOSTNAME=box
HOME=/root
[exit 0]
```

## `docker exec -t box-a env`

```text
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
HOSTNAME=box
TERM=xterm
HOME=/root
[exit 0]
```

## `docker exec --workdir /usr box-a sh -c env`

```text
HOSTNAME=box
SHLVL=1
HOME=/root
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
PWD=/usr
[exit 0]
```

## `docker exec --workdir /usr box-a sh -c 'env; echo done'`

```text
HOSTNAME=box
SHLVL=1
HOME=/root
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
PWD=/usr
done
[exit 0]
```

## `docker exec --workdir /usr box-a sh -c 'export X=1; env'`

```text
HOSTNAME=box
SHLVL=1
HOME=/root
X=1
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
PWD=/usr
[exit 0]
```

## `docker exec --workdir /usr box-a sh -c 'X=1; echo $X; env'`

```text
1
HOSTNAME=box
SHLVL=1
HOME=/root
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
PWD=/usr
[exit 0]
```

## `docker exec --workdir /usr box-a sh -c 'cd /nope'`

```text
sh: cd: line 0: can't cd to /nope: No such file or directory
[exit 2]
```

## `docker exec --workdir /usr box-a sh -c 'cd /nope; echo $?'`

```text
2
sh: cd: line 0: can't cd to /nope: No such file or directory
[exit 0]
```

## `docker exec --workdir /usr box-a sh -c 'cd /tmp; pwd; ls -a'`

```text
/tmp
.
..
[exit 0]
```

## `docker exec --workdir /usr box-a sh -c 'X=1; export X; echo $X; env'`

```text
1
HOSTNAME=box
SHLVL=1
HOME=/root
X=1
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
PWD=/usr
[exit 0]
```

## `docker exec --workdir /usr box-a sh -c 'X=1 Y=2; echo $X$Y'`

```text
12
[exit 0]
```

## `docker exec --workdir /usr box-a sh -c 'export X=1 Y=2; echo $X$Y'`

```text
12
[exit 0]
```

## `docker exec --workdir /usr box-a sh -c export`

```text
export HOME='/root'
export HOSTNAME='box'
export PATH='/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin'
export PWD='/usr'
export SHLVL='1'
[exit 0]
```

## `docker exec --workdir /usr box-a sh -c 'cd /tmp && cd /etc && env'`

```text
HOSTNAME=box
SHLVL=1
HOME=/root
OLDPWD=/tmp
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
PWD=/etc
[exit 0]
```

## `docker exec --workdir /usr box-a sh -c 'export 1a=2; echo $?'`

```text
sh: export: line 0: 1a: bad variable name
[exit 2]
```

## `docker exec --workdir /usr box-a sh -c nosuch`

```text
sh: line 0: nosuch: not found
[exit 127]
```

## `docker exec --workdir /usr box-a sh -c 'nosuch; echo $?'`

```text
127
sh: line 0: nosuch: not found
[exit 0]
```

## `docker exec --workdir /usr box-a sh -c 'echo $PWD $HOME $SHLVL'`

```text
/usr /root 1
[exit 0]
```

## `docker exec --workdir /usr box-a sh -c 'cd; pwd'`

```text
/root
[exit 0]
```

## `docker exec --workdir /usr box-u bash -c env`

```text
HOSTNAME=box
PWD=/usr
HOME=/root
SHLVL=0
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
_=/usr/bin/env
[exit 0]
```

## `docker exec --workdir /usr box-u bash -c 'env; echo done'`

```text
HOSTNAME=box
PWD=/usr
HOME=/root
SHLVL=1
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
_=/usr/bin/env
done
[exit 0]
```

## `docker exec --workdir /usr box-u bash -c 'export X=1; env'`

```text
HOSTNAME=box
PWD=/usr
X=1
HOME=/root
SHLVL=0
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
_=/usr/bin/env
[exit 0]
```

## `docker exec --workdir /usr box-u bash -c 'X=1; echo $X; env'`

```text
1
HOSTNAME=box
PWD=/usr
HOME=/root
SHLVL=0
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
_=/usr/bin/env
[exit 0]
```

## `docker exec --workdir /usr box-u bash -c 'cd /nope'`

```text
bash: line 1: cd: /nope: No such file or directory
[exit 1]
```

## `docker exec --workdir /usr box-u bash -c 'cd /nope; echo $?'`

```text
1
bash: line 1: cd: /nope: No such file or directory
[exit 0]
```

## `docker exec --workdir /usr box-u bash -c 'cd /tmp; pwd; ls -a'`

```text
/tmp
.
..
[exit 0]
```

## `docker exec --workdir /usr box-u bash -c 'X=1; export X; echo $X; env'`

```text
1
HOSTNAME=box
PWD=/usr
X=1
HOME=/root
SHLVL=0
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
_=/usr/bin/env
[exit 0]
```

## `docker exec --workdir /usr box-u bash -c 'X=1 Y=2; echo $X$Y'`

```text
12
[exit 0]
```

## `docker exec --workdir /usr box-u bash -c 'export X=1 Y=2; echo $X$Y'`

```text
12
[exit 0]
```

## `docker exec --workdir /usr box-u bash -c export`

```text
declare -x HOME="/root"
declare -x HOSTNAME="box"
declare -x OLDPWD
declare -x PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
declare -x PWD="/usr"
declare -x SHLVL="1"
[exit 0]
```

## `docker exec --workdir /usr box-u bash -c 'cd /tmp && cd /etc && env'`

```text
HOSTNAME=box
PWD=/etc
HOME=/root
SHLVL=0
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
OLDPWD=/tmp
_=/usr/bin/env
[exit 0]
```

## `docker exec --workdir /usr box-u bash -c 'export 1a=2; echo $?'`

```text
1
bash: line 1: export: `1a=2': not a valid identifier
[exit 0]
```

## `docker exec --workdir /usr box-u bash -c nosuch`

```text
bash: line 1: nosuch: command not found
[exit 127]
```

## `docker exec --workdir /usr box-u bash -c 'nosuch; echo $?'`

```text
127
bash: line 1: nosuch: command not found
[exit 0]
```

## `docker exec --workdir /usr box-u bash -c 'echo $PWD $HOME $SHLVL'`

```text
/usr /root 1
[exit 0]
```

## `docker exec --workdir /usr box-u bash -c 'cd; pwd'`

```text
/root
[exit 0]
```

## `docker exec --workdir /usr box-u sh -c env`

```text
HOSTNAME=box
HOME=/root
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
PWD=/usr
[exit 0]
```

## `docker exec --workdir /usr box-u sh -c 'env; echo done'`

```text
HOSTNAME=box
HOME=/root
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
PWD=/usr
done
[exit 0]
```

## `docker exec --workdir /usr box-u sh -c 'export X=1; env'`

```text
HOSTNAME=box
HOME=/root
X=1
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
PWD=/usr
[exit 0]
```

## `docker exec --workdir /usr box-u sh -c 'X=1; echo $X; env'`

```text
1
HOSTNAME=box
HOME=/root
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
PWD=/usr
[exit 0]
```

## `docker exec --workdir /usr box-u sh -c 'cd /nope'`

```text
sh: 1: cd: can't cd to /nope
[exit 2]
```

## `docker exec --workdir /usr box-u sh -c 'cd /nope; echo $?'`

```text
2
sh: 1: cd: can't cd to /nope
[exit 0]
```

## `docker exec --workdir /usr box-u sh -c 'cd /tmp; pwd; ls -a'`

```text
/tmp
.
..
[exit 0]
```

## `docker exec --workdir /usr box-u sh -c 'X=1; export X; echo $X; env'`

```text
1
HOSTNAME=box
HOME=/root
X=1
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
PWD=/usr
[exit 0]
```

## `docker exec --workdir /usr box-u sh -c 'X=1 Y=2; echo $X$Y'`

```text
12
[exit 0]
```

## `docker exec --workdir /usr box-u sh -c 'export X=1 Y=2; echo $X$Y'`

```text
12
[exit 0]
```

## `docker exec --workdir /usr box-u sh -c export`

```text
export HOME='/root'
export HOSTNAME='box'
export PATH='/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin'
export PWD='/usr'
[exit 0]
```

## `docker exec --workdir /usr box-u sh -c 'cd /tmp && cd /etc && env'`

```text
HOSTNAME=box
HOME=/root
OLDPWD=/tmp
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
PWD=/etc
[exit 0]
```

## `docker exec --workdir /usr box-u sh -c 'export 1a=2; echo $?'`

```text
sh: 1: export: 1a: bad variable name
[exit 2]
```

## `docker exec --workdir /usr box-u sh -c nosuch`

```text
sh: 1: nosuch: not found
[exit 127]
```

## `docker exec --workdir /usr box-u sh -c 'nosuch; echo $?'`

```text
127
sh: 1: nosuch: not found
[exit 0]
```

## `docker exec --workdir /usr box-u sh -c 'echo $PWD $HOME $SHLVL'`

```text
/usr /root
[exit 0]
```

## `docker exec --workdir /usr box-u sh -c 'cd; pwd'`

```text
/root
[exit 0]
```

## `docker exec box-a sh -c help`

```text
Built-in commands:
------------------
	. : [ [[ alias bg break cd command continue echo eval exec exit
	export false fg getopts hash help history jobs kill let local
	printf pwd read readonly return set shift source test times trap
	true type ulimit umask unalias unset wait
[exit 0]
```

# Every command each image has

The files in the folders of `PATH`, the applets of BusyBox, and in the Debian and Ubuntu images what is built into bash. The list shows which commands are real but not simulated, so that the simulator does not say `not found` for them.

## `commands in alpine`

```text
[ [[ acpid add-shell addgroup adduser adjtimex apk arch arp arping ash awk base64 basename bbconfig bc beep blkdiscard blkid blockdev brctl bunzip2 busybox bzcat bzip2 cal cat chattr chgrp chmod chown chpasswd chroot chvt cksum clear cmp comm cp cpio crond crontab cryptpw cttyhack cut date dc dd deallocvt delgroup deluser depmod df diff dirname dmesg dnsdomainname dos2unix du dumpkmap echo egrep eject env ether-wake expand expr factor fallocate false fatattr fbset fbsplash fdflush fdisk fgrep find findfs flock fold free fsck fstrim fsync fuser getconf getent getopt getty grep groups gunzip gzip halt hd head hexdump hostid hostname hwclock iconv id ifconfig ifdown ifenslave ifup init inotifyd insmod install ionice iostat ip ipaddr ipcalc ipcrm ipcs iplink ipneigh iproute iprule iptunnel kbd_mode kill killall killall5 klogd last ldconfig ldd less link linux32 linux64 ln loadfont loadkmap logger login logread losetup ls lsattr lsblk lsmod lsof lsusb lzcat lzma lzop lzopcat makemime md5sum mdev mesg microcom mkdir mkdosfs mkfifo mkfs.vfat mknod mkpasswd mkswap mktemp modinfo modprobe more mount mountpoint mpstat mv nameif nanddump nandwrite nbd-client nc netstat nice nl nmeter nohup nologin nproc nsenter nslookup ntpd od openvt partprobe passwd paste pgrep pidof ping ping6 pipe_progress pivot_root pkill pmap poweroff printenv printf ps pscan pstree pwd pwdx raidautorun rdate rdev readahead readlink realpath reboot reformime remove-shell renice reset resize rev rfkill rm rmdir rmmod route run-parts scanelf sed sendmail seq setconsole setfont setkeycodes setlogcons setpriv setserial setsid sh sha1sum sha256sum sha384sum sha3sum sha512sum showkey shred shuf slattach sleep sort split ssl_client stat strings stty su sum swapoff swapon switch_root sync sysctl syslogd tac tail tar tee test time timeout top touch tr traceroute traceroute6 tree true truncate tty ttysize tunctl udhcpc udhcpc6 umount uname unexpand uniq unix2dos unlink unlzma unlzop unshare unxz unzip uptime usleep uudecode uuencode uuidgen vconfig vi vlock vmstat volname watch watchdog wc wget which who whoami whois xargs xxd xzcat yes zcat zcip
[exit 0]
```

## `commands in alpine:3.24`

```text
[ [[ acpid add-shell addgroup adduser adjtimex apk arch arp arping ash awk base64 basename bbconfig bc beep blkdiscard blkid blockdev brctl bunzip2 busybox bzcat bzip2 cal cat chattr chgrp chmod chown chpasswd chroot chvt cksum clear cmp comm cp cpio crond crontab cryptpw cut date dc dd deallocvt delgroup deluser depmod df diff dirname dmesg dnsdomainname dos2unix du dumpkmap echo egrep eject env ether-wake expand expr factor fallocate false fatattr fbset fbsplash fdflush fdisk fgrep find findfs flock fold free fsck fstrim fsync fuser getconf getent getopt getty grep groups gunzip gzip halt hd head hexdump hostid hostname hwclock iconv id ifconfig ifdown ifenslave ifup init inotifyd insmod install ionice iostat ip ipaddr ipcalc ipcrm ipcs iplink ipneigh iproute iprule iptunnel kbd_mode kill killall killall5 klogd last ldconfig ldd less link linux32 linux64 ln loadfont loadkmap logger login logread losetup ls lsattr lsmod lsof lsusb lzcat lzma lzop lzopcat makemime md5sum mdev mesg microcom mkdir mkdosfs mkfifo mkfs.vfat mknod mkpasswd mkswap mktemp modinfo modprobe more mount mountpoint mpstat mv nameif nanddump nandwrite nbd-client nc netstat nice nl nmeter nohup nologin nproc nsenter nslookup ntpd od openvt partprobe passwd paste pgrep pidof ping ping6 pipe_progress pivot_root pkill pmap poweroff printenv printf ps pscan pstree pwd pwdx raidautorun rdate rdev readahead readlink realpath reboot reformime remove-shell renice reset resize rev rfkill rm rmdir rmmod route run-parts scanelf sed sendmail seq setconsole setfont setkeycodes setlogcons setpriv setserial setsid sh sha1sum sha256sum sha3sum sha512sum showkey shred shuf slattach sleep sort split ssl_client stat strings stty su sum swapoff swapon switch_root sync sysctl syslogd tac tail tar tee test time timeout top touch tr traceroute traceroute6 tree true truncate tty ttysize tunctl udhcpc udhcpc6 umount uname unexpand uniq unix2dos unlink unlzma unlzop unshare unxz unzip uptime usleep uudecode uuencode vconfig vi vlock volname watch watchdog wc wget which who whoami whois xargs xxd xzcat yes zcat zcip
[exit 0]
```

## `commands in busybox`

```text
[ [[ acpid add-shell addgroup adduser adjtimex ar arch arp arping ascii ash awk base32 base64 basename bc beep blkdiscard blkid blockdev bootchartd brctl bunzip2 busybox bzcat bzip2 cal cat chat chattr chgrp chmod chown chpasswd chpst chroot chrt chvt cksum clear cmp comm conspy cp cpio crc32 crond crontab cryptpw cttyhack cut date dc dd deallocvt delgroup deluser depmod devmem df dhcprelay diff dirname dmesg dnsd dnsdomainname dos2unix dpkg dpkg-deb du dumpkmap dumpleases echo ed egrep eject env envdir envuidgid ether-wake expand expr factor fakeidentd fallocate false fatattr fbset fbsplash fdflush fdformat fdisk fgconsole fgrep find findfs flock fold free freeramdisk fsck fsck.minix fsfreeze fstrim fsync ftpd ftpget ftpput fuser getconf getfattr getopt getty grep groups gunzip gzip halt hd hdparm head hexdump hexedit hostid hostname httpd hush hwclock i2cdetect i2cdump i2cget i2cset i2ctransfer id ifconfig ifdown ifenslave ifplugd ifup inetd init inotifyd insmod install ionice iostat ip ipaddr ipcalc ipcrm ipcs iplink ipneigh iproute iprule iptunnel kbd_mode kill killall killall5 klogd last less link linux32 linux64 linuxrc ln loadfont loadkmap logger login logname logread losetup lpd lpq lpr ls lsattr lsblk lsmod lsof lspci lsscsi lsusb lzcat lzma lzop makedevs makemime man md5sum mdev mesg microcom mim mkdir mkdosfs mke2fs mkfifo mkfs.ext2 mkfs.minix mkfs.vfat mknod mkpasswd mkswap mktemp modinfo modprobe more mount mountpoint mpstat mt mv nameif nanddump nandwrite nbd-client nc netstat nice nl nmeter nohup nologin nproc nsenter nslookup ntpd od openvt partprobe passwd paste patch pgrep pidof ping ping6 pipe_progress pivot_root pkill pmap popmaildir poweroff powertop printenv printf ps pscan pstree pwd pwdx raidautorun rdate rdev readahead readlink readprofile realpath reboot reformime remove-shell renice reset resize resume rev rm rmdir rmmod route rpm rpm2cpio rtcwake run-init run-parts runlevel runsv runsvdir rx script scriptreplay sed seedrng sendmail seq setarch setconsole setfattr setfont setkeycodes setlogcons setpriv setserial setsid setuidgid sh sha1sum sha256sum sha384sum sha3sum sha512sum showkey shred shuf slattach sleep smemcap softlimit sort split ssl_client ssl_server start-stop-daemon stat strings stty su sulogin sum sv svc svlogd svok swapoff swapon switch_root sync sysctl syslogd tac tail tar taskset tc tcpsvd tee telnet telnetd test tftp tftpd time timeout top touch tr traceroute traceroute6 tree true truncate ts tsort tty ttysize tunctl ubiattach ubidetach ubimkvol ubirename ubirmvol ubirsvol ubiupdatevol udhcpc udhcpc6 udhcpd udpsvd uevent umount uname unexpand uniq unix2dos unlink unlzma unshare unxz unzip uptime users usleep uudecode uuencode uuidgen vconfig vi vlock vmstat volname w wall watch watchdog wc wget which who whoami whois xargs xxd xz xzcat yes zcat zcip
[exit 0]
```

## `commands in nginx:alpine`

```text
[ [[ acpid add-shell addgroup adduser adjtimex apk arch arp arping ash awk base64 basename bbconfig bc beep blkdiscard blkid blockdev brctl bunzip2 busybox bzcat bzip2 c_rehash cal cat chattr chgrp chmod chown chpasswd chroot chvt cksum clear cmp comm cp cpio crond crontab cryptpw curl cut cxpm date dc dd deallocvt delgroup deluser depmod df diff dirname dmesg dnsdomainname dos2unix du dumpkmap echo egrep eject env envsubst ether-wake expand expr factor fallocate false fatattr fbset fbsplash fc-cache fc-cat fc-conflist fc-list fc-match fc-pattern fc-query fc-scan fc-validate fdflush fdisk fgrep find findfs flock fold free fsck fstrim fsync fuser geoiplookup geoiplookup6 getconf getent getopt getty grep groups gunzip gzip halt hd head hexdump hostid hostname hwclock iconv id ifconfig ifdown ifenslave ifup init inotifyd insmod install ionice iostat ip ipaddr ipcalc ipcrm ipcs iplink ipneigh iproute iprule iptunnel kbd_mode kill killall killall5 klogd last ldconfig ldd less link linux32 linux64 ln loadfont loadkmap logger login logread losetup ls lsattr lsmod lsof lsusb lzcat lzma lzop lzopcat makemime md5sum mdev mesg microcom mkdir mkdosfs mkfifo mkfs.vfat mknod mkpasswd mkswap mktemp modinfo modprobe more mount mountpoint mpstat mv nameif nanddump nandwrite nbd-client nc netstat nginx nginx-debug nice njs nl nmeter nohup nologin nproc nsenter nslookup ntpd od openvt partprobe passwd paste pgrep pidof ping ping6 pipe_progress pivot_root pkill pmap poweroff printenv printf ps pscan pstree pwd pwdx raidautorun rdate rdev readahead readlink realpath reboot reformime remove-shell renice reset resize rev rfkill rm rmdir rmmod route run-parts scanelf sed sendmail seq setconsole setfont setkeycodes setlogcons setpriv setserial setsid sh sha1sum sha256sum sha3sum sha512sum showkey shred shuf slattach sleep sort split ssl_client stat strings stty su sum swapoff swapon switch_root sxpm sync sysctl syslogd tac tail tar tee test time timeout top touch tr traceroute traceroute6 tree true truncate tty ttysize tunctl udhcpc udhcpc6 umount uname unexpand uniq unix2dos unlink unlzma unlzop unshare unxz unzip update-ca-certificates uptime usleep uudecode uuencode vconfig vi vlock volname watch watchdog wc wcurl wget which who whoami whois xargs xsltproc xxd xzcat yes yuvconvert zcat zcip
[exit 0]
```

## `commands in redis:alpine`

```text
[ [[ acpid add-shell addgroup adduser adjtimex apk arch arp arping ash awk base64 basename bbconfig bc beep blkdiscard blkid blockdev brctl bunzip2 busybox bzcat bzip2 cal cat chattr chgrp chmod chown chpasswd chroot chvt cksum clear cmp comm cp cpio crond crontab cryptpw cut date dc dd deallocvt delgroup deluser depmod df diff dirname dmesg dnsdomainname docker-entrypoint.sh dos2unix du dumpkmap echo egrep eject env ether-wake expand expr factor fallocate false fatattr fbset fbsplash fdflush fdisk fgrep find findfs flock fold free fsck fstrim fsync fuser getconf getent getopt getty grep groups gunzip gzip halt hd head hexdump hostid hostname hwclock iconv id ifconfig ifdown ifenslave ifup init inotifyd insmod install ionice iostat ip ipaddr ipcalc ipcrm ipcs iplink ipneigh iproute iprule iptunnel kbd_mode kill killall killall5 klogd last ldconfig ldd less link linux32 linux64 ln loadfont loadkmap logger login logread losetup ls lsattr lsmod lsof lsusb lzcat lzma lzop lzopcat makemime md5sum mdev mesg microcom mkdir mkdosfs mkfifo mkfs.vfat mknod mkpasswd mkswap mktemp modinfo modprobe more mount mountpoint mpstat mv nameif nanddump nandwrite nbd-client nc netstat nice nl nmeter nohup nologin nproc nsenter nslookup ntpd od openvt partprobe passwd paste pgrep pidof ping ping6 pipe_progress pivot_root pkill pmap poweroff printenv printf ps pscan pstree pwd pwdx raidautorun rdate rdev readahead readlink realpath reboot redis-benchmark redis-check-aof redis-check-rdb redis-cli redis-sentinel redis-server reformime remove-shell renice reset resize rev rfkill rm rmdir rmmod route run-parts scanelf sed sendmail seq setconsole setfont setkeycodes setlogcons setpriv setserial setsid sh sha1sum sha256sum sha3sum sha512sum showkey shred shuf slattach sleep sort split ssl_client stat strings stty su sum swapoff swapon switch_root sync sysctl syslogd tac tail tar tee test time timeout top touch tr traceroute traceroute6 tree true truncate tty ttysize tunctl udhcpc udhcpc6 umount uname unexpand uniq unix2dos unlink unlzma unlzop unshare unxz unzip uptime usleep uudecode uuencode vconfig vi vlock volname watch watchdog wc wget which who whoami whois xargs xxd xzcat yes zcat zcip
[exit 0]
```

## `commands in postgres:17-alpine`

```text
[ [[ acpid add-shell addgroup adduser adjtimex apk arch arp arping ash awk base64 basename bash bbconfig bc beep blkdiscard blkid blockdev brctl bunzip2 busybox bzcat bzip2 cal cat chattr chgrp chmod chown chpasswd chroot chvt cksum clear clusterdb cmp comm cp cpio createdb createuser crond crontab cryptpw cttyhack cut date dc dd deallocvt delgroup deluser depmod df diff dirname dmesg dnsdomainname docker-enforce-initdb.sh docker-ensure-initdb.sh docker-entrypoint.sh dos2unix dropdb dropuser du dumpkmap echo ecpg egrep eject env ether-wake expand expr factor fallocate false fatattr fbset fbsplash fdflush fdisk fgrep find findfs flock fold free fsck fstrim fsync fuser getconf getent getopt getty gosu grep groups gunzip gzip halt hd head hexdump hostid hostname hwclock iconv id ifconfig ifdown ifenslave ifup init initdb inotifyd insmod install ionice iostat ip ipaddr ipcalc ipcrm ipcs iplink ipneigh iproute iprule iptunnel kbd_mode kill killall killall5 klogd last ldconfig ldd less link linux32 linux64 ln loadfont loadkmap logger login logread losetup ls lsattr lsblk lsmod lsof lsusb lzcat lzma lzop lzopcat makemime md5sum mdev mesg microcom mkdir mkdosfs mkfifo mkfs.vfat mknod mkpasswd mkswap mktemp modinfo modprobe more mount mountpoint mpstat mv nameif nanddump nandwrite nbd-client nc netstat nice nl nmeter nohup nologin nproc nsenter nslookup ntpd od oid2name openvt partprobe passwd paste pg_amcheck pg_archivecleanup pg_basebackup pg_checksums pg_combinebackup pg_config pg_controldata pg_createsubscriber pg_ctl pg_dump pg_dumpall pg_isready pg_receivewal pg_recvlogical pg_resetwal pg_restore pg_rewind pg_test_fsync pg_test_timing pg_upgrade pg_verifybackup pg_waldump pg_walsummary pgbench pgrep pidof pinentry ping ping6 pipe_progress pivot_root pkill pmap postgres poweroff printenv printf ps pscan psql pstree pwd pwdx pzstd raidautorun rdate rdev readahead readlink realpath reboot reformime reindexdb remove-shell renice reset resize rev rfkill rm rmdir rmmod route run-parts scanelf sed sendmail seq setconsole setfont setkeycodes setlogcons setpriv setserial setsid sh sha1sum sha256sum sha384sum sha3sum sha512sum showkey shred shuf slattach sleep sort split ssl_client stat strings stty su sum swapoff swapon switch_root sync sysctl syslogd tac tail tar tee test time timeout top touch tr traceroute traceroute6 tree true truncate tty ttysize tunctl udhcpc udhcpc6 umount uname unexpand uniq unix2dos unlink unlzma unlzop unshare unxz unzip unzstd uptime usleep uudecode uuencode uuidgen vacuumdb vacuumlo vconfig vi vlock vmstat volname watch watchdog wc wget which who whoami whois xargs xsltproc xxd xzcat yes zcat zcip zstd zstdcat zstdgrep zstdless zstdmt
[exit 0]
```

## `commands in ubuntu`

```text
! . : [ [[ ]] add-shell agetty alias apt apt-cache apt-cdrom apt-config apt-get apt-mark arch awk b2sum badblocks base32 base64 basename basenc bash bashbug bg bind blkdiscard blkid blockdev break builtin caller captoinfo case cat cd chage chattr chcon chfn chgpasswd chgrp chmod choom chown chpasswd chroot chrt chsh cksum clear clear_console cmp comm command compgen complete compopt continue coproc coreutils cp csplit cut dash date dd deb-systemd-helper deb-systemd-invoke debconf debconf-apt-progress debconf-communicate debconf-copydb debconf-escape debconf-set-selections debconf-show debugfs declare df diff diff3 dir dircolors dirname dirs disown dmesg dnsdomainname do domainname done dpkg dpkg-deb dpkg-divert dpkg-maintscript-helper dpkg-preconfigure dpkg-query dpkg-realpath dpkg-reconfigure dpkg-split dpkg-statoverride dpkg-trigger du dumpe2fs e2freefrag e2fsck e2image e2label e2mmpstatus e2scrub e2scrub_all e2undo e4crypt e4defrag echo egrep elif else enable env esac eval exec exit expand expiry export expr factor faillock fallocate false fc fg fgrep fi filefrag find findfs findmnt flock fmt fold for free fsck fsck.ext2 fsck.ext3 fsck.ext4 fsfreeze fstab-decode fstrim function getconf getent getopt getopts getty gnu[ gnuarch gnub2sum gnubase32 gnubase64 gnubasename gnubasenc gnucat gnuchcon gnuchgrp gnuchmod gnuchown gnuchroot gnucksum gnucomm gnucp gnucsplit gnucut gnudate gnudd gnudf gnudir gnudircolors gnudirname gnudu gnuecho gnuenv gnuexpand gnuexpr gnufactor gnufalse gnufmt gnufold gnugroups gnuhead gnuhostid gnuid gnuinstall gnujoin gnulink gnuln gnulogname gnuls gnumd5sum gnumkdir gnumkfifo gnumknod gnumktemp gnumv gnunice gnunl gnunohup gnunproc gnunumfmt gnuod gnupaste gnupathchk gnupinky gnupr gnuprintenv gnuprintf gnuptx gnupwd gnureadlink gnurealpath gnurm gnurmdir gnuruncon gnuseq gnusha1sum gnusha224sum gnusha256sum gnusha384sum gnusha512sum gnushred gnushuf gnusleep gnusort gnusplit gnustat gnustdbuf gnustty gnusum gnusync gnutac gnutail gnutee gnutest gnutimeout gnutouch gnutr gnutrue gnutruncate gnutsort gnutty gnuuname gnuunexpand gnuuniq gnuunlink gnuusers gnuvdir gnuwc gnuwho gnuwhoami gnuyes gpasswd gpgv grep groupadd groupdel groupmod groups grpck grpconv grpunconv gunzip gzexe gzip hardlink hash hashsum head help history hostid hostname i386 iconv iconvconfig id if in infocmp infotocap initctl install installkernel invoke-rc.d ionice ipcmk ipcrm ipcs ischroot jobs join kill killall5 ld.so ldconfig ldd let link linux32 linux64 ln local locale locale-check localedef logger login logname logout logsave losetup ls lsattr lsblk lscpu lsipc lslocks lsns man mapfile mawk mcookie md5sum mkdir mke2fs mkfifo mkfs mkfs.ext2 mkfs.ext3 mkfs.ext4 mkhomedir_helper mklost+found mknod mkswap mktemp more mount mountpoint mv namei nawk newusers nice nisdomainname nl nohup nologin nproc nsenter numfmt od pager pam-auth-update pam_extrausers_chkpwd pam_extrausers_update pam_getenv pam_namespace_helper pam_timestamp_check partx passwd paste pathchk pebble perl perl5.40.1 pgrep pidof pidwait pinky pkill pldd pmap policy-rc.d popd pr printenv printf prlimit ps ptx pushd pwck pwconv pwd pwdx pwhistory_helper pwunconv rbash read readarray readlink readonly readprofile realpath remove-shell renice reset resize2fs return rgrep rm rmdir rmt rmt-tar rtcwake run-parts runcon runuser savelog script scriptlive scriptreplay sdiff sed select select-editor sensible-browser sensible-editor sensible-pager sensible-terminal seq service set setarch setpriv setsid setterm sh sha1sum sha224sum sha256sum sha3-224sum sha3-256sum sha3-384sum sha3-512sum sha384sum sha3sum sha512sum shadowconfig shake128sum shake256sum shift shopt shred shuf skill slabtop sleep snice sort source split start-stop-daemon stat stdbuf stty su sulogin sum suspend swaplabel swapoff swapon sync sysctl tabs tac tail tar tarcat taskset tee tempfile test then tic time timeout times tload toe top touch tput tr trap true truncate tset tsort tty tune2fs type typeset tzselect uclampset ulimit umask umount unalias uname uncompress unexpand uniq unix_chkpwd unix_update unlink unset unshare until update-alternatives update-passwd update-rc.d update-shells uptime useradd userdel usermod users vdir vigr vipw vmstat w wait wall watch wc whereis which which.debianutils while who whoami wipefs x86_64 xargs yes ypdomainname zcat zcmp zdiff zdump zegrep zfgrep zforce zgrep zic zless zmore znew zramctl { }
[exit 0]
```

## `commands in ubuntu:24.04`

```text
! . : [ [[ ]] add-shell addpart agetty alias apt apt-cache apt-cdrom apt-config apt-get apt-key apt-mark arch awk b2sum badblocks base32 base64 basename basenc bash bashbug bg bind blkdiscard blkid blkzone blockdev break builtin caller captoinfo case cat cd chage chattr chcon chcpu chfn chgpasswd chgrp chmem chmod choom chown chpasswd chroot chrt chsh cksum clear clear_console cmp comm command compgen complete compopt continue coproc cp cpgr cppw csplit ctrlaltdel cut dash date dd deb-systemd-helper deb-systemd-invoke debconf debconf-apt-progress debconf-communicate debconf-copydb debconf-escape debconf-set-selections debconf-show debugfs declare delpart df diff diff3 dir dircolors dirname dirs disown dmesg dnsdomainname do domainname done dpkg dpkg-deb dpkg-divert dpkg-maintscript-helper dpkg-preconfigure dpkg-query dpkg-realpath dpkg-reconfigure dpkg-split dpkg-statoverride dpkg-trigger du dumpe2fs e2freefrag e2fsck e2image e2label e2mmpstatus e2scrub e2scrub_all e2undo e4crypt e4defrag echo egrep elif else enable env esac eval exec exit expand expiry export expr factor faillock faillog fallocate false fc fg fgrep fi filefrag find findfs findmnt flock fmt fold for free fsck fsck.cramfs fsck.ext2 fsck.ext3 fsck.ext4 fsck.minix fsfreeze fstab-decode fstrim function getconf getent getopt getopts getty gpasswd gpgv grep groupadd groupdel groupmems groupmod groups grpck grpconv grpunconv gunzip gzexe gzip hardlink hash head help history hostid hostname i386 iconv iconvconfig id if in infocmp infotocap initctl install installkernel invoke-rc.d ionice ipcmk ipcrm ipcs ischroot isosize jobs join kill killall5 last lastb lastlog ld.so ldattach ldconfig ldconfig.real ldd let link linux32 linux64 ln local locale locale-check localedef logger login logname logout logsave losetup ls lsattr lsblk lscpu lsipc lslocks lslogins lsmem lsns man mapfile mawk mcookie md5sum md5sum.textutils mesg mkdir mke2fs mkfifo mkfs mkfs.bfs mkfs.cramfs mkfs.ext2 mkfs.ext3 mkfs.ext4 mkfs.minix mkhomedir_helper mklost+found mknod mkswap mktemp more mount mountpoint mv namei nawk newgrp newusers nice nisdomainname nl nohup nologin nproc nsenter numfmt od pager pam-auth-update pam_extrausers_chkpwd pam_extrausers_update pam_getenv pam_namespace_helper pam_timestamp_check partx passwd paste pathchk perl perl5.38.2 pgrep pidof pidwait pinky pivot_root pkill pldd pmap policy-rc.d popd pr printenv printf prlimit ps ptx pushd pwck pwconv pwd pwdx pwhistory_helper pwunconv rbash read readarray readlink readonly readprofile realpath remove-shell rename.ul renice reset resize2fs resizepart return rev rgrep rm rmdir rmt rmt-tar rtcwake run-parts runcon runuser savelog script scriptlive scriptreplay sdiff sed select select-editor sensible-browser sensible-editor sensible-pager sensible-terminal seq service set setarch setpriv setsid setterm sg sh sha1sum sha224sum sha256sum sha384sum sha512sum shadowconfig shift shopt shred shuf skill slabtop sleep snice sort source split start-stop-daemon stat stdbuf stty su sulogin sum suspend swaplabel swapoff swapon switch_root sync sysctl tabs tac tail tar tarcat taskset tee tempfile test then tic time timeout times tload toe top touch tput tr trap true truncate tset tsort tty tune2fs type typeset tzselect uclampset ulimit umask umount unalias uname uncompress unexpand uniq unix_chkpwd unix_update unlink unminimize unset unshare until update-alternatives update-passwd update-rc.d update-shells uptime useradd userdel usermod users utmpdump vdir vigr vipw vmstat w wait wall watch wc wdctl whereis which which.debianutils while who whoami wipefs x86_64 xargs yes ypdomainname zcat zcmp zdiff zdump zegrep zfgrep zforce zgrep zic zless zmore znew zramctl { }
[exit 0]
```

## `commands in nginx`

```text
! . : [ [[ ]] add-shell agetty alias apt apt-cache apt-cdrom apt-config apt-get apt-mark arch awk b2sum base32 base64 basename basenc bash bashbug bg bind blkdiscard blkid blkzone blockdev break builtin c_rehash caller captoinfo case cat cd chage chcon chcpu chfn chgpasswd chgrp chmem chmod choom chown chpasswd chroot chrt chsh cksum clear clear_console cmp comm command compgen complete compopt continue coproc cp csplit curl cut dash date dd deb-systemd-helper deb-systemd-invoke debconf debconf-apt-progress debconf-communicate debconf-copydb debconf-escape debconf-set-selections debconf-show declare df diff diff3 dir dircolors dirname dirs disown dmesg dnsdomainname do domainname done dpkg dpkg-deb dpkg-divert dpkg-maintscript-helper dpkg-preconfigure dpkg-query dpkg-realpath dpkg-reconfigure dpkg-split dpkg-statoverride dpkg-trigger du echo egrep elif else enable env envsubst esac eval exec exit expand expiry export expr factor faillock fallocate false fc fg fgrep fi find findfs findmnt flock fmt fold for fsck fsfreeze fstab-decode fstrim function getconf getent getopt getopts gettext gettext.sh getty gpasswd grep groupadd groupdel groupmod groups grpck grpconv grpunconv gunzip gzexe gzip hardlink hash head help history hostid hostname i386 iconv iconvconfig id if in infocmp infotocap install installkernel invoke-rc.d ionice ipcmk ipcrm ipcs ischroot isosize jobs join kill killall5 ld.so ldattach ldconfig ldd let link linux32 linux64 ln local locale localedef logger login logname logout losetup ls lsblk lscpu lsipc lslocks lslogins lsmem lsns mapfile mawk mcookie md5sum mkdir mkfifo mkfs mkhomedir_helper mknod mkswap mktemp more mount mountpoint mv namei nawk newgrp newusers ngettext nginx nginx-debug nice nisdomainname njs nl nohup nologin nproc nsenter numfmt od openssl pager pam-auth-update pam_getenv pam_namespace_helper pam_timestamp_check partx passwd paste pathchk perl perl5.40.1 pidof pinky pivot_root pldd policy-rc.d popd pr printenv printf prlimit ptx pushd pwck pwconv pwd pwhistory_helper pwunconv rbash read readarray readlink readonly readprofile realpath remove-shell rename.ul renice reset return rev rgrep rm rmdir rmt rmt-tar rtcwake run-parts runcon runuser savelog script scriptlive scriptreplay sdiff sed select seq service set setarch setpriv setsid setterm sg sh sha1sum sha224sum sha256sum sha384sum sha512sum shadowconfig shift shopt shred shuf sleep sort source split sqv start-stop-daemon stat stdbuf stty su sulogin sum suspend swaplabel swapoff swapon switch_root sync tabs tac tail tar tarcat taskset tee tempfile test then tic time timeout times toe touch tput tr trap true truncate tset tsort tty type typeset tzselect uclampset ulimit umask umount unalias uname uncompress unexpand uniq unix_chkpwd unix_update unlink unset unshare until update-alternatives update-ca-certificates update-passwd update-rc.d update-shells useradd userdel usermod users vdir vigr vipw wait wall wc wcurl wdctl whereis which which.debianutils while who whoami wipefs x86_64 xargs yes ypdomainname zcat zcmp zdiff zdump zegrep zfgrep zforce zgrep zic zless zmore znew zramctl { }
[exit 0]
```

## `commands in redis`

```text
! . : [ [[ ]] add-shell agetty alias apt apt-cache apt-cdrom apt-config apt-get apt-mark arch awk b2sum base32 base64 basename basenc bash bashbug bg bind blkdiscard blkid blkzone blockdev break builtin caller captoinfo case cat cd chage chcon chcpu chfn chgpasswd chgrp chmem chmod choom chown chpasswd chroot chrt chsh cksum clear clear_console cmp comm command compgen complete compopt continue coproc cp csplit cut dash date dd deb-systemd-helper deb-systemd-invoke debconf debconf-apt-progress debconf-communicate debconf-copydb debconf-escape debconf-set-selections debconf-show declare df diff diff3 dir dircolors dirname dirs disown dmesg dnsdomainname do docker-entrypoint.sh domainname done dpkg dpkg-deb dpkg-divert dpkg-maintscript-helper dpkg-preconfigure dpkg-query dpkg-realpath dpkg-reconfigure dpkg-split dpkg-statoverride dpkg-trigger du echo egrep elif else enable env esac eval exec exit expand expiry export expr factor faillock fallocate false fc fg fgrep fi find findfs findmnt flock fmt fold for fsck fsfreeze fstab-decode fstrim function getconf getent getopt getopts getty gpasswd grep groupadd groupdel groupmod groups grpck grpconv grpunconv gunzip gzexe gzip hardlink hash head help history hostid hostname i386 iconv iconvconfig id if in infocmp infotocap install installkernel invoke-rc.d ionice ipcmk ipcrm ipcs ischroot isosize jobs join kill killall5 ld.so ldattach ldconfig ldd let link linux32 linux64 ln local locale localedef logger login logname logout losetup ls lsblk lscpu lsipc lslocks lslogins lsmem lsns mapfile mawk mcookie md5sum mkdir mkfifo mkfs mkhomedir_helper mknod mkswap mktemp more mount mountpoint mv namei nawk newgrp newusers nice nisdomainname nl nohup nologin nproc nsenter numfmt od pager pam-auth-update pam_getenv pam_namespace_helper pam_timestamp_check partx passwd paste pathchk perl perl5.40.1 pidof pinky pivot_root pldd policy-rc.d popd pr printenv printf prlimit ptx pushd pwck pwconv pwd pwhistory_helper pwunconv rbash read readarray readlink readonly readprofile realpath redis-benchmark redis-check-aof redis-check-rdb redis-cli redis-sentinel redis-server remove-shell rename.ul renice reset return rev rgrep rm rmdir rmt rmt-tar rtcwake run-parts runcon runuser savelog script scriptlive scriptreplay sdiff sed select seq service set setarch setpriv setsid setterm sg sh sha1sum sha224sum sha256sum sha384sum sha512sum shadowconfig shift shopt shred shuf sleep sort source split sqv start-stop-daemon stat stdbuf stty su sulogin sum suspend swaplabel swapoff swapon switch_root sync tabs tac tail tar tarcat taskset tee tempfile test then tic time timeout times toe touch tput tr trap true truncate tset tsort tty type typeset tzselect uclampset ulimit umask umount unalias uname uncompress unexpand uniq unix_chkpwd unix_update unlink unset unshare until update-alternatives update-passwd update-rc.d update-shells useradd userdel usermod users vdir vigr vipw wait wall wc wdctl whereis which which.debianutils while who whoami wipefs x86_64 xargs yes ypdomainname zcat zcmp zdiff zdump zegrep zfgrep zforce zgrep zic zless zmore znew zramctl { }
[exit 0]
```

## `commands in postgres`

```text
! . : [ [[ ]] add-shell addgroup adduser agetty alias apt apt-cache apt-cdrom apt-config apt-get apt-mark arch awk b2sum base32 base64 basename basenc bash bashbug bg bind blkdiscard blkid blkzone blockdev break builtin busctl c_rehash caller captoinfo case cat cd chage chcon chcpu chfn chgpasswd chgrp chmem chmod choom chown chpasswd chroot chrt chsh cksum clear clear_console clusterdb cmp comm command compgen complete compopt continue coproc corelist cp cpan cpan5.40-x86_64-linux-gnu createdb createlang createuser csplit cut dash date dd deb-systemd-helper deb-systemd-invoke debconf debconf-apt-progress debconf-communicate debconf-copydb debconf-escape debconf-set-selections debconf-show declare delgroup deluser df diff diff3 dir dircolors dirmngr dirmngr-client dirname dirs disown dmesg dnsdomainname do docker-enforce-initdb.sh docker-ensure-initdb.sh docker-entrypoint.sh domainname done dpkg dpkg-deb dpkg-divert dpkg-maintscript-helper dpkg-preconfigure dpkg-query dpkg-realpath dpkg-reconfigure dpkg-split dpkg-statoverride dpkg-trigger dropdb droplang dropuser du echo egrep elif else enable enc2xs encguess env esac eval exec exit expand expiry export expr factor faillock fallocate false fc fg fgrep fi find findfs findmnt flock fmt fold for free fsck fsfreeze fstab-decode fstrim function getconf getent getopt getopts getty gosu gpasswd gpg gpg-agent gpg-connect-agent gpgconf gpgsm grep groupadd groupdel groupmod groups grpck grpconv grpunconv gunzip gzexe gzip h2ph h2xs hardlink hash head help history hostid hostname hostnamectl i386 iconv iconvconfig id if in infocmp infotocap initdb install installkernel instmodsh invoke-rc.d ionice ipcmk ipcrm ipcs ischroot isosize jobs join journalctl json_pp kernel-install kill killall5 ld.so ldattach ldconfig ldd less lessecho lessfile lesskey lesspipe let libnetcfg link linux32 linux64 ln local locale locale-gen localectl localedef logger login loginctl logname logout losetup ls lsblk lscpu lsipc lslocks lslogins lsmem lsns lzcat lzcmp lzdiff lzegrep lzfgrep lzgrep lzless lzma lzmainfo lzmore make-ssl-cert mapfile mawk mcookie md5sum mkdir mkfifo mkfs mkhomedir_helper mknod mkswap mktemp more mount mountpoint mv namei nawk networkctl newgrp newusers nice nisdomainname nl nohup nologin nproc nsenter numfmt od oid2name openssl pager pam-auth-update pam_getenv pam_namespace_helper pam_timestamp_check partx passwd paste pathchk perl perl5.40-x86_64-linux-gnu perl5.40.1 perlbug perldoc perlivp perlthanks pg_amcheck pg_archivecleanup pg_backupcluster pg_basebackup pg_checksums pg_combinebackup pg_config pg_conftool pg_controldata pg_createcluster pg_createsubscriber pg_ctl pg_ctlcluster pg_dropcluster pg_dump pg_dumpall pg_isready pg_lsclusters pg_receivewal pg_receivexlog pg_recvlogical pg_renamecluster pg_resetwal pg_restore pg_restorecluster pg_rewind pg_test_fsync pg_test_timing pg_updatedicts pg_upgrade pg_upgradecluster pg_verifybackup pg_virtualenv pg_waldump pg_walsummary pgbench pgrep piconv pidof pidwait pinentry pinentry-curses pinky pivot_root pkill pl2pm pldd pmap pod2html pod2man pod2text pod2usage podchecker policy-rc.d popd postgres pr printenv printf prlimit prove ps psql ptar ptardiff ptargrep ptx pushd pwck pwconv pwd pwdx pwhistory_helper pwunconv pzstd rbash read readarray readlink readonly readprofile realpath reindexdb remove-shell rename.ul renice reset return rev rgrep rm rmdir rmt rmt-tar rtcwake run-parts run0 runcon runuser savelog script scriptlive scriptreplay sdiff sed select select-editor sensible-browser sensible-editor sensible-pager sensible-terminal seq service set setarch setpriv setsid setterm sg sh sha1sum sha224sum sha256sum sha384sum sha512sum shadowconfig shasum shift shopt shred shuf skill slabtop sleep snice sort source splain split sqv start-stop-daemon stat stdbuf streamzip stty su sulogin sum suspend swaplabel swapoff swapon switch_root sync sysctl systemctl systemd-ac-power systemd-analyze systemd-ask-password systemd-cat systemd-cgls systemd-cgtop systemd-confext systemd-creds systemd-delta systemd-detect-virt systemd-escape systemd-firstboot systemd-id128 systemd-inhibit systemd-machine-id-setup systemd-mount systemd-notify systemd-path systemd-run systemd-socket-activate systemd-stdio-bridge systemd-sysext systemd-sysusers systemd-tmpfiles systemd-tty-ask-password-agent systemd-umount systemd-vpick tabs tac tail tar tarcat taskset tee tempfile test then tic time timedatectl timeout times tload toe top touch tput tr trap true truncate tset tsort tty type typeset tzselect ucf ucfq ucfr uclampset ulimit umask umount unalias uname uncompress unexpand uniq unix_chkpwd unix_update unlink unlzma unset unshare until unxz unzstd update-alternatives update-locale update-passwd update-rc.d update-shells uptime useradd userdel usermod users vacuumdb vacuumlo validlocale varlinkctl vdir vigr vipw vmstat w wait wall watch wc wdctl whereis which which.debianutils while who whoami wipefs x86_64 xargs xsubpp xz xzcat xzcmp xzdiff xzegrep xzfgrep xzgrep xzless xzmore yes ypdomainname zcat zcmp zdiff zdump zegrep zfgrep zforce zgrep zic zipdetails zless zmore znew zramctl zstd zstdcat zstdgrep zstdless zstdmt { }
[exit 0]
```
