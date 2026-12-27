# Real output: Shells on the host and in containers

Recorded from Docker client and engine 29.10.2 (build 57d3ebd), running in an isolated `docker:29.10.2-dind` container, in a terminal 160 columns wide, with colors removed. Each block shows the command, exactly what it printed, and its exit code in square brackets.

**The host.** The simulated computer is Ubuntu 24.04 with bash, the user `student` and the computer name `hull`. It was recorded as a container `hosttool` made from `ubuntu:24.04`, with the host network, the name `hull`, `curl` installed and the user `student` added with `useradd -m -s /bin/bash`. Its `.bashrc` got two extra lines: `umask 002`, as an Ubuntu user has, and `PROMPT_COMMAND='printf "[exit %s]\n" $?'`, which prints the exit code of every command. The sessions ran with `docker exec -it -u student -w /home/student hosttool bash`, typing one line at a time. The nginx container `web` was published on port 8080.

How to read a bash session:

- A prompt looks like `student@hull:~$ ls`. The window title bash sets with it is left out.
- The empty line after each typed line is the recording's terminal, not output.
- `[exit N]` comes from the PROMPT_COMMAND, not from bash. After `echo -n no newline` it follows the text on the same line, because no newline was printed.
- A line that starts with `> ` is bash asking for the rest of the command.

Containers ran as root without the PROMPT_COMMAND. An Alpine prompt is `/ # `, an Ubuntu one `root@<container ID>:/# `.

**Typed too early.** Each line was typed after a fixed pause. When a command took longer, the next lines were echoed in the middle of its output. Those echoed lines are not output:

- `curl localhost:8080` shows the next line `curl -s localhost:8080` before the page.
- `curl nosuchhost` shows `curl` and `exit` before its error.
- At the start of the Alpine session, and after `ping -c 2 localhost`, `ping -c 1 nosuchhost`, `nslookup nosuchhost` and `apk add curl`, several later lines appear early.
- At the start of the Ubuntu session, `ls`, `pwd`, `whoami`, `hostname`, `id`, `ps` and `ps aux` appear before the first prompt.

**Network.** The engine has IPv6 turned on, so `ping localhost` in Alpine answered from `::1` and `wget localhost` connected to `[::1]:80`. The simulated host has no IPv6. `nslookup nosuchhost` timed out because that engine could not reach a name server from inside the container.

`clear` is shown through `od -c`, so its escape codes can be read.

## `docker exec hosttool hostname`

```text
hull
[exit 0]
```

## `docker exec hosttool curl --version`

```text
curl 8.5.0 (x86_64-pc-linux-gnu) libcurl/8.5.0 OpenSSL/3.0.13 zlib/1.3 brotli/1.1.0 zstd/1.5.5 libidn2/2.3.7 libpsl/0.21.2 (+libidn2/2.3.7) libssh/0.10.6/openssl/zlib nghttp2/1.59.0 librtmp/2.3 OpenLDAP/2.6.10
Release-Date: 2023-12-06, security patched: 8.5.0-2ubuntu10.17
Protocols: dict file ftp ftps gopher gophers http https imap imaps ldap ldaps mqtt pop3 pop3s rtmp rtsp scp sftp smb smbs smtp smtps telnet tftp
Features: alt-svc AsynchDNS brotli GSS-API HSTS HTTP2 HTTPS-proxy IDN IPv6 Kerberos Largefile libz NTLM PSL SPNEGO SSL threadsafe TLS-SRP UnixSockets zstd
[exit 0]
```

## `docker exec -it -u student -w /home/student hosttool bash`

```text
[exit 0]
student@hull:~$ ls

[exit 0]
student@hull:~$ ls -a

.  ..  .bash_logout  .bashrc  .profile
[exit 0]
student@hull:~$ pwd

/home/student
[exit 0]
student@hull:~$ whoami

student
[exit 0]
student@hull:~$ hostname

hull
[exit 0]
student@hull:~$ echo hello world

hello world
[exit 0]
student@hull:~$ echo "$HOME" '$HOME' "$(whoami)"

/home/student $HOME student
[exit 0]
student@hull:~$ echo -n no newline

no newline[exit 0]
student@hull:~$ mkdir notes

[exit 0]
student@hull:~$ mkdir notes

mkdir: cannot create directory 'notes': File exists
[exit 1]
student@hull:~$ ls

notes
[exit 0]
student@hull:~$ cd notes

[exit 0]
student@hull:~/notes$ pwd

/home/student/notes
[exit 0]
student@hull:~/notes$ touch a.txt

[exit 0]
student@hull:~/notes$ echo hi > b.txt

[exit 0]
student@hull:~/notes$ echo more >> b.txt

[exit 0]
student@hull:~/notes$ cat b.txt

hi
more
[exit 0]
student@hull:~/notes$ cat nope.txt

cat: nope.txt: No such file or directory
[exit 1]
student@hull:~/notes$ cat .

cat: .: Is a directory
[exit 1]
student@hull:~/notes$ cat a.txt b.txt

hi
more
[exit 0]
student@hull:~/notes$ ls

a.txt  b.txt
[exit 0]
student@hull:~/notes$ ls -l

total 4
-rw-rw-r-- 1 student student 0 Dec 27 21:21 a.txt
-rw-rw-r-- 1 student student 8 Dec 27 21:21 b.txt
[exit 0]
student@hull:~/notes$ ls -la

total 12
drwxrwxr-x 2 student student 4096 Dec 27 21:21 .
drwxr-x--- 3 student student 4096 Dec 27 21:21 ..
-rw-rw-r-- 1 student student    0 Dec 27 21:21 a.txt
-rw-rw-r-- 1 student student    8 Dec 27 21:21 b.txt
[exit 0]
student@hull:~/notes$ ls nope

ls: cannot access 'nope': No such file or directory
[exit 2]
student@hull:~/notes$ ls -l b.txt

-rw-rw-r-- 1 student student 8 Dec 27 21:21 b.txt
[exit 0]
student@hull:~/notes$ cp b.txt c.txt

[exit 0]
student@hull:~/notes$ cp nope.txt d.txt

cp: cannot stat 'nope.txt': No such file or directory
[exit 1]
student@hull:~/notes$ mv c.txt d.txt

[exit 0]
student@hull:~/notes$ mv nope.txt e.txt

mv: cannot stat 'nope.txt': No such file or directory
[exit 1]
student@hull:~/notes$ mkdir sub

[exit 0]
student@hull:~/notes$ cp sub sub2

cp: -r not specified; omitting directory 'sub'
[exit 1]
student@hull:~/notes$ rm sub

rm: cannot remove 'sub': Is a directory
[exit 1]
student@hull:~/notes$ rm nope.txt

rm: cannot remove 'nope.txt': No such file or directory
[exit 1]
student@hull:~/notes$ rm -r sub

[exit 0]
student@hull:~/notes$ rm -rf nothing

[exit 0]
student@hull:~/notes$ rm a.txt

[exit 0]
student@hull:~/notes$ mkdir x/y

mkdir: cannot create directory 'x/y': No such file or directory
[exit 1]
student@hull:~/notes$ mkdir -p x/y

[exit 0]
student@hull:~/notes$ ls -R

.:
b.txt  d.txt  x

./x:
y

./x/y:
[exit 0]
student@hull:~/notes$ cd nope

bash: cd: nope: No such file or directory
[exit 1]
student@hull:~/notes$ cd b.txt

bash: cd: b.txt: Not a directory
[exit 1]
student@hull:~/notes$ cd ..

[exit 0]
student@hull:~$ pwd

/home/student
[exit 0]
student@hull:~$ cd /

[exit 0]
student@hull:/$ pwd

/
[exit 0]
student@hull:/$ cd

[exit 0]
student@hull:~$ pwd

/home/student
[exit 0]
student@hull:~$ cd ~/notes

[exit 0]
student@hull:~/notes$ pwd

/home/student/notes
[exit 0]
student@hull:~/notes$ exit

exit
[exit 0]
```

## `docker exec -it -u student -w /home/student hosttool bash`

```text
[exit 0]
student@hull:~$ date

Sun Dec 27 21:22:03 UTC 2026
[exit 0]
student@hull:~$ date -u

Sun Dec 27 21:22:04 UTC 2026
[exit 0]
student@hull:~$ env

HOSTNAME=hull
PWD=/home/student
HOME=/home/student
LS_COLORS=rs=0:di=01;34:ln=01;36:mh=00:pi=40;33:so=01;35:do=01;35:bd=40;33;01:cd=40;33;01:or=40;31;01:mi=00:su=37;41:sg=30;43:ca=00:tw=30;42:ow=34;42:st=37;44:ex=01;32:*.tar=01;31:*.tgz=01;31:*.arc=01;31:*.arj=01;31:*.taz=01;31:*.lha=01;31:*.lz4=01;31:*.lzh=01;31:*.lzma=01;31:*.tlz=01;31:*.txz=01;31:*.tzo=01;31:*.t7z=01;31:*.zip=01;31:*.z=01;31:*.dz=01;31:*.gz=01;31:*.lrz=01;31:*.lz=01;31:*.lzo=01;31:*.xz=01;31:*.zst=01;31:*.tzst=01;31:*.bz2=01;31:*.bz=01;31:*.tbz=01;31:*.tbz2=01;31:*.tz=01;31:*.deb=01;31:*.rpm=01;31:*.jar=01;31:*.war=01;31:*.ear=01;31:*.sar=01;31:*.rar=01;31:*.alz=01;31:*.ace=01;31:*.zoo=01;31:*.cpio=01;31:*.7z=01;31:*.rz=01;31:*.cab=01;31:*.wim=01;31:*.swm=01;31:*.dwm=01;31:*.esd=01;31:*.avif=01;35:*.jpg=01;35:*.jpeg=01;35:*.mjpg=01;35:*.mjpeg=01;35:*.gif=01;35:*.bmp=01;35:*.pbm=01;35:*.pgm=01;35:*.ppm=01;35:*.tga=01;35:*.xbm=01;35:*.xpm=01;35:*.tif=01;35:*.tiff=01;35:*.png=01;35:*.svg=01;35:*.svgz=01;35:*.mng=01;35:*.pcx=01;35:*.mov=01;35:*.mpg=01;35:*.mpeg=01;35:*.m2v=01;35:*.mkv=01;35:*.webm=01;35:*.webp=01;35:*.ogm=01;35:*.mp4=01;35:*.m4v=01;35:*.mp4v=01;35:*.vob=01;35:*.qt=01;35:*.nuv=01;35:*.wmv=01;35:*.asf=01;35:*.rm=01;35:*.rmvb=01;35:*.flc=01;35:*.avi=01;35:*.fli=01;35:*.flv=01;35:*.gl=01;35:*.dl=01;35:*.xcf=01;35:*.xwd=01;35:*.yuv=01;35:*.cgm=01;35:*.emf=01;35:*.ogv=01;35:*.ogx=01;35:*.aac=00;36:*.au=00;36:*.flac=00;36:*.m4a=00;36:*.mid=00;36:*.midi=00;36:*.mka=00;36:*.mp3=00;36:*.mpc=00;36:*.ogg=00;36:*.ra=00;36:*.wav=00;36:*.oga=00;36:*.opus=00;36:*.spx=00;36:*.xspf=00;36:*~=00;90:*#=00;90:*.bak=00;90:*.crdownload=00;90:*.dpkg-dist=00;90:*.dpkg-new=00;90:*.dpkg-old=00;90:*.dpkg-tmp=00;90:*.old=00;90:*.orig=00;90:*.part=00;90:*.rej=00;90:*.rpmnew=00;90:*.rpmorig=00;90:*.rpmsave=00;90:*.swp=00;90:*.tmp=00;90:*.ucf-dist=00;90:*.ucf-new=00;90:*.ucf-old=00;90:
TERM=xterm
SHLVL=1
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
_=/usr/bin/env
[exit 0]
student@hull:~$ export COLOR=red

[exit 0]
student@hull:~$ echo $COLOR

red
[exit 0]
student@hull:~$ export

declare -x COLOR="red"
declare -x HOME="/home/student"
declare -x HOSTNAME="hull"
declare -x LS_COLORS="rs=0:di=01;34:ln=01;36:mh=00:pi=40;33:so=01;35:do=01;35:bd=40;33;01:cd=40;33;01:or=40;31;01:mi=00:su=37;41:sg=30;43:ca=00:tw=30;42:ow=34;42:st=37;44:ex=01;32:*.tar=01;31:*.tgz=01;31:*.arc=01;31:*.arj=01;31:*.taz=01;31:*.lha=01;31:*.lz4=01;31:*.lzh=01;31:*.lzma=01;31:*.tlz=01;31:*.txz=01;31:*.tzo=01;31:*.t7z=01;31:*.zip=01;31:*.z=01;31:*.dz=01;31:*.gz=01;31:*.lrz=01;31:*.lz=01;31:*.lzo=01;31:*.xz=01;31:*.zst=01;31:*.tzst=01;31:*.bz2=01;31:*.bz=01;31:*.tbz=01;31:*.tbz2=01;31:*.tz=01;31:*.deb=01;31:*.rpm=01;31:*.jar=01;31:*.war=01;31:*.ear=01;31:*.sar=01;31:*.rar=01;31:*.alz=01;31:*.ace=01;31:*.zoo=01;31:*.cpio=01;31:*.7z=01;31:*.rz=01;31:*.cab=01;31:*.wim=01;31:*.swm=01;31:*.dwm=01;31:*.esd=01;31:*.avif=01;35:*.jpg=01;35:*.jpeg=01;35:*.mjpg=01;35:*.mjpeg=01;35:*.gif=01;35:*.bmp=01;35:*.pbm=01;35:*.pgm=01;35:*.ppm=01;35:*.tga=01;35:*.xbm=01;35:*.xpm=01;35:*.tif=01;35:*.tiff=01;35:*.png=01;35:*.svg=01;35:*.svgz=01;35:*.mng=01;35:*.pcx=01;35:*.mov=01;35:*.mpg=01;35:*.mpeg=01;35:*.m2v=01;35:*.mkv=01;35:*.webm=01;35:*.webp=01;35:*.ogm=01;35:*.mp4=01;35:*.m4v=01;35:*.mp4v=01;35:*.vob=01;35:*.qt=01;35:*.nuv=01;35:*.wmv=01;35:*.asf=01;35:*.rm=01;35:*.rmvb=01;35:*.flc=01;35:*.avi=01;35:*.fli=01;35:*.flv=01;35:*.gl=01;35:*.dl=01;35:*.xcf=01;35:*.xwd=01;35:*.yuv=01;35:*.cgm=01;35:*.emf=01;35:*.ogv=01;35:*.ogx=01;35:*.aac=00;36:*.au=00;36:*.flac=00;36:*.m4a=00;36:*.mid=00;36:*.midi=00;36:*.mka=00;36:*.mp3=00;36:*.mpc=00;36:*.ogg=00;36:*.ra=00;36:*.wav=00;36:*.oga=00;36:*.opus=00;36:*.spx=00;36:*.xspf=00;36:*~=00;90:*#=00;90:*.bak=00;90:*.crdownload=00;90:*.dpkg-dist=00;90:*.dpkg-new=00;90:*.dpkg-old=00;90:*.dpkg-tmp=00;90:*.old=00;90:*.orig=00;90:*.part=00;90:*.rej=00;90:*.rpmnew=00;90:*.rpmorig=00;90:*.rpmsave=00;90:*.swp=00;90:*.tmp=00;90:*.ucf-dist=00;90:*.ucf-new=00;90:*.ucf-old=00;90:"
declare -x OLDPWD
declare -x PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
declare -x PWD="/home/student"
declare -x SHLVL="1"
declare -x TERM="xterm"
[exit 0]
student@hull:~$ COLOR=blue

[exit 0]
student@hull:~$ echo $COLOR

blue
[exit 0]
student@hull:~$ history

    1  ls
    2  ls -a
    3  pwd
    4  whoami
    5  hostname
    6  echo hello world
    7  echo "$HOME" '$HOME' "$(whoami)"
    8  echo -n no newline
    9  mkdir notes
   10  ls
   11  cd notes
   12  pwd
   13  touch a.txt
   14  echo hi > b.txt
   15  echo more >> b.txt
   16  cat b.txt
   17  cat nope.txt
   18  cat .
   19  cat a.txt b.txt
   20  ls
   21  ls -l
   22  ls -la
   23  ls nope
   24  ls -l b.txt
   25  cp b.txt c.txt
   26  cp nope.txt d.txt
   27  mv c.txt d.txt
   28  mv nope.txt e.txt
   29  mkdir sub
   30  cp sub sub2
   31  rm sub
   32  rm nope.txt
   33  rm -r sub
   34  rm -rf nothing
   35  rm a.txt
   36  mkdir x/y
   37  mkdir -p x/y
   38  ls -R
   39  cd nope
   40  cd b.txt
   41  cd ..
   42  pwd
   43  cd /
   44  pwd
   45  cd
   46  pwd
   47  cd ~/notes
   48  pwd
   49  exit
   50  date
   51  date -u
   52  env
   53  export COLOR=red
   54  echo $COLOR
   55  export
   56  COLOR=blue
   57  echo $COLOR
   58  history
[exit 0]
student@hull:~$ nosuchcommand

bash: nosuchcommand: command not found
[exit 127]
student@hull:~$ && ls

bash: syntax error near unexpected token `&&'
[exit 2]
student@hull:~$ ls >

bash: syntax error near unexpected token `newline'
[exit 2]
student@hull:~$ ;

bash: syntax error near unexpected token `;'
[exit 2]
student@hull:~$ ls ;;

bash: syntax error near unexpected token `;;'
[exit 2]
student@hull:~$ | ls

bash: syntax error near unexpected token `|'
[exit 2]
student@hull:~$ ls > ;

bash: syntax error near unexpected token `;'
[exit 2]
student@hull:~$ ls > >

bash: syntax error near unexpected token `>'
[exit 2]
student@hull:~$ ls > 2>&1

bash: syntax error near unexpected token `2'
[exit 2]
student@hull:~$ ls > >>

bash: syntax error near unexpected token `>>'
[exit 2]
student@hull:~$ ls && && ls

bash: syntax error near unexpected token `&&'
[exit 2]
student@hull:~$ cat < nope.txt

bash: nope.txt: No such file or directory
[exit 1]
student@hull:~$ ls 1>&2

notes
[exit 0]
student@hull:~$ echo ${HOME:-x}

/home/student
[exit 0]
student@hull:~$ ls &&

> echo after and

notes
after and
[exit 0]
student@hull:~$ echo "unclosed

> end"

unclosed
end
[exit 0]
student@hull:~$ ls |

> wc -l

1
[exit 0]
student@hull:~$ echo a; echo b

a
b
[exit 0]
student@hull:~$ false && echo yes || echo no

no
[exit 0]
student@hull:~$ true || echo never

[exit 0]
student@hull:~$ false

[exit 1]
student@hull:~$ echo $?

1
[exit 0]
student@hull:~$ echo $NOTSET-end

-end
[exit 0]
student@hull:~$ echo ${HOME}/x

/home/student/x
[exit 0]
student@hull:~$ echo ~ ~/notes

/home/student /home/student/notes
[exit 0]
student@hull:~$ echo '\$HOME' "\$HOME" \$HOME

\$HOME $HOME $HOME
[exit 0]
student@hull:~$ echo a\

> b

ab
[exit 0]
student@hull:~$ # just a comment

[exit 0]
student@hull:~$ echo text # with comment

text
[exit 0]
student@hull:~$ echo one > /dev/null

[exit 0]
student@hull:~$ ls nope 2> /dev/null

[exit 2]
student@hull:~$ ls nope 2>&1 | wc -l

1
[exit 0]
student@hull:~$ > empty.txt

[exit 0]
student@hull:~$ ls -l empty.txt

-rw-rw-r-- 1 student student 0 Dec 27 21:22 empty.txt
[exit 0]
student@hull:~$ cat < empty.txt

[exit 0]
student@hull:~$ sleep 1 &

[1] 1852
[exit 0]
student@hull:~$ echo `whoami`

student
[exit 0]
student@hull:~$ (echo sub)

sub
[1]+  Done                    sleep 1
[exit 0]
student@hull:~$ exit

exit
[exit 0]
```

## `docker exec -it -u student -w /home/student hosttool bash`

```text
[exit 0]
student@hull:~$ printf 'apple\nbanana\nApple\ncherry\n' | grep -i apple

apple
Apple
[exit 0]
student@hull:~$ printf 'apple\nbanana\n' | grep -v apple

banana
[exit 0]
student@hull:~$ printf 'apple\nbanana\n' | grep -c a

2
[exit 0]
student@hull:~$ printf 'apple\n' | grep nothing

[exit 1]
student@hull:~$ echo $?

1
[exit 0]
student@hull:~$ grep

Usage: grep [OPTION]... PATTERNS [FILE]...
Try 'grep --help' for more information.
[exit 2]
student@hull:~$ printf '1\n2\n3\n4\n' | head -n 2

1
2
[exit 0]
student@hull:~$ printf '1\n2\n3\n4\n' | head -2

1
2
[exit 0]
student@hull:~$ printf '1\n2\n3\n4\n' | tail -n 2

3
4
[exit 0]
student@hull:~$ printf '1\n2\n3\n' | wc -l

3
[exit 0]
student@hull:~$ printf 'b\na\nc\na\n' | sort

a
a
b
c
[exit 0]
student@hull:~$ printf 'a\na\nb\na\n' | uniq

a
b
a
[exit 0]
student@hull:~$ printf 'a b\nc\n' | xargs echo

a b c
[exit 0]
student@hull:~$ printf 'one\ntwo\n' | xargs -n 1 echo got

got one
got two
[exit 0]
student@hull:~$ curl localhost:8080

curl -s localhost:8080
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
student@hull:~$ curl -s localhost:8080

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
student@hull:~$ curl -I localhost:8080

HTTP/1.1 200 OK
Server: nginx/1.31.11
Date: Sun, 27 Dec 2026 21:22:58 GMT
Content-Type: text/html
Content-Length: 896
Last-Modified: Wed, 02 Dec 2026 18:21:47 GMT
Connection: keep-alive
ETag: "6b1061bb-380"
Accept-Ranges: bytes

[exit 0]
student@hull:~$ curl -i localhost:8080/nope

HTTP/1.1 404 Not Found
Server: nginx/1.31.11
Date: Sun, 27 Dec 2026 21:22:59 GMT
Content-Type: text/html
Content-Length: 154
Connection: keep-alive

<html>
<head><title>404 Not Found</title></head>
<body>
<center><h1>404 Not Found</h1></center>
<hr><center>nginx/1.31.11</center>
</body>
</html>
[exit 0]
student@hull:~$ curl localhost:9999

curl: (7) Failed to connect to localhost port 9999 after 0 ms: Couldn't connect to server
[exit 7]
student@hull:~$ curl -s localhost:9999

[exit 7]
student@hull:~$ echo $?

7
[exit 0]
student@hull:~$ curl nosuchhost

curl
exit
curl: (6) Could not resolve host: nosuchhost
[exit 6]
student@hull:~$ curl

curl: try 'curl --help' or 'curl --manual' for more information
[exit 2]
student@hull:~$ exit

exit
[exit 2]
```

## `docker exec -it -u student -w /home/student hosttool bash`

```text
[exit 0]
student@hull:~$ help

GNU bash, version 5.2.21(1)-release (x86_64-pc-linux-gnu)
These shell commands are defined internally.  Type `help' to see this list.
Type `help name' to find out more about the function `name'.
Use `info bash' to find out more about the shell in general.
Use `man -k' or `info' to find out more about commands not in this list.

A star (*) next to a name means that the command is disabled.

 job_spec [&]                                                                    history [-c] [-d offset] [n] or history -anrw [filename] or history -ps arg >
 (( expression ))                                                                if COMMANDS; then COMMANDS; [ elif COMMANDS; then COMMANDS; ]... [ else COMM>
 . filename [arguments]                                                          jobs [-lnprs] [jobspec ...] or jobs -x command [args]
 :                                                                               kill [-s sigspec | -n signum | -sigspec] pid | jobspec ... or kill -l [sigsp>
 [ arg... ]                                                                      let arg [arg ...]
 [[ expression ]]                                                                local [option] name[=value] ...
 alias [-p] [name[=value] ... ]                                                  logout [n]
 bg [job_spec ...]                                                               mapfile [-d delim] [-n count] [-O origin] [-s count] [-t] [-u fd] [-C callba>
 bind [-lpsvPSVX] [-m keymap] [-f filename] [-q name] [-u name] [-r keyseq] [->  popd [-n] [+N | -N]
 break [n]                                                                       printf [-v var] format [arguments]
 builtin [shell-builtin [arg ...]]                                               pushd [-n] [+N | -N | dir]
 caller [expr]                                                                   pwd [-LP]
 case WORD in [PATTERN [| PATTERN]...) COMMANDS ;;]... esac                      read [-ers] [-a array] [-d delim] [-i text] [-n nchars] [-N nchars] [-p prom>
 cd [-L|[-P [-e]] [-@]] [dir]                                                    readarray [-d delim] [-n count] [-O origin] [-s count] [-t] [-u fd] [-C call>
 command [-pVv] command [arg ...]                                                readonly [-aAf] [name[=value] ...] or readonly -p
 compgen [-abcdefgjksuv] [-o option] [-A action] [-G globpat] [-W wordlist] [->  return [n]
 complete [-abcdefgjksuv] [-pr] [-DEI] [-o option] [-A action] [-G globpat] [->  select NAME [in WORDS ... ;] do COMMANDS; done
 compopt [-o|+o option] [-DEI] [name ...]                                        set [-abefhkmnptuvxBCEHPT] [-o option-name] [--] [-] [arg ...]
 continue [n]                                                                    shift [n]
 coproc [NAME] command [redirections]                                            shopt [-pqsu] [-o] [optname ...]
 declare [-aAfFgiIlnrtux] [name[=value] ...] or declare -p [-aAfFilnrtux] [nam>  source filename [arguments]
 dirs [-clpv] [+N] [-N]                                                          suspend [-f]
 disown [-h] [-ar] [jobspec ... | pid ...]                                       test [expr]
 echo [-neE] [arg ...]                                                           time [-p] pipeline
 enable [-a] [-dnps] [-f filename] [name ...]                                    times
 eval [arg ...]                                                                  trap [-lp] [[arg] signal_spec ...]
 exec [-cl] [-a name] [command [argument ...]] [redirection ...]                 true
 exit [n]                                                                        type [-afptP] name [name ...]
 export [-fn] [name[=value] ...] or export -p                                    typeset [-aAfFgiIlnrtux] name[=value] ... or typeset -p [-aAfFilnrtux] [name>
 false                                                                           ulimit [-SHabcdefiklmnpqrstuvxPRT] [limit]
 fc [-e ename] [-lnr] [first] [last] or fc -s [pat=rep] [command]                umask [-p] [-S] [mode]
 fg [job_spec]                                                                   unalias [-a] name [name ...]
 for NAME [in WORDS ... ] ; do COMMANDS; done                                    unset [-f] [-v] [-n] [name ...]
 for (( exp1; exp2; exp3 )); do COMMANDS; done                                   until COMMANDS; do COMMANDS-2; done
 function name { COMMANDS ; } or name () { COMMANDS ; }                          variables - Names and meanings of some shell variables
 getopts optstring name [arg ...]                                                wait [-fn] [-p var] [id ...]
 hash [-lr] [-p pathname] [-dt] [name ...]                                       while COMMANDS; do COMMANDS-2; done
 help [-dms] [pattern ...]                                                       { COMMANDS ; }
[exit 0]
student@hull:~$ exit

exit
[exit 0]
```

## `docker exec -t hosttool clear | od -c`

```text
0000000 033   [   H 033   [   2   J 033   [   3   J
0000013
[exit 0]
```

## `docker exec hosttool sh -c 'TERM=xterm-256color clear' | od -c`

```text
0000000 033   [   H 033   [   2   J 033   [   3   J
0000013
[exit 0]
```

## `docker logs --tail 3 web`

```text
172.18.0.1 - - [27/Dec/2026:21:22:58 +0000] "HEAD / HTTP/1.1" 200 0 "-" "curl/8.5.0" "-"
172.18.0.1 - - [27/Dec/2026:21:22:59 +0000] "GET /nope HTTP/1.1" 404 154 "-" "curl/8.5.0" "-"
2026/12/27 21:22:59 [error] 32#32: *4 open() "/usr/share/nginx/html/nope" failed (2: No such file or directory), client: 172.18.0.1, server: localhost, request: "GET /nope HTTP/1.1", host: "localhost:8080"
[exit 0]
```

## `docker run -it --name box alpine sh`

```text
ls
ls
ls -l
pwd
/ # ls
cd /etc
bin    dev    etc    home   lib    media  mnt    opt    proc   root   run    sbin   srv    sys    tmp    usr    var
/ # ls -l
total 56
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 bin
drwxr-xr-x    5 root     root           360 Dec 27 21:23 dev
drwxr-xr-x    1 root     root          4096 Dec 27 21:23 etc
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 home
drwxr-xr-x    6 root     root          4096 Dec 15 11:44 lib
drwxr-xr-x    5 root     root          4096 Dec 15 11:44 media
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 mnt
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 opt
dr-xr-xr-x  191 root     root             0 Dec 27 21:23 proc
drwx------    1 root     root          4096 Dec 27 21:23 root
drwxr-xr-x    3 root     root          4096 Dec 15 11:44 run
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 sbin
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 srv
dr-xr-xr-x   12 root     root             0 Dec 27 21:23 sys
drwxrwxrwt    2 root     root          4096 Dec 15 11:44 tmp
drwxr-xr-x    7 root     root          4096 Dec 15 11:44 usr
drwxr-xr-x   11 root     root          4096 Dec 15 11:44 var
/ # pwd
/
/ # cd /etc
/etc # pwd
/etc
/etc # cat hostname
dff72a3de6d2
/etc # cat os-release
NAME="Alpine Linux"
ID=alpine
VERSION_ID=3.25.1
PRETTY_NAME="Alpine Linux v3.25"
HOME_URL="https://alpinelinux.org/"
BUG_REPORT_URL="https://gitlab.alpinelinux.org/alpine/aports/-/issues"
/etc # cat nope
cat: can't open 'nope': No such file or directory
/etc # cd nope
sh: cd: can't cd to nope: No such file or directory
/etc # cd /
/ # mkdir /data
/ # mkdir /data
mkdir: can't create directory '/data': File exists
/ # mkdir /a/b
mkdir: can't create directory '/a/b': No such file or directory
/ # touch /data/a
/ # echo hi > /data/b
/ # cat /data/b
hi
/ # ls /data
a  b
/ # ls -l /data
total 4
-rw-r--r--    1 root     root             0 Dec 27 21:23 a
-rw-r--r--    1 root     root             3 Dec 27 21:23 b
/ # rm /data
rm: '/data' is a directory
/ # rm nope
rm: can't remove 'nope': No such file or directory
/ # rm -r /data
/ # env
HOSTNAME=dff72a3de6d2
SHLVL=1
HOME=/root
OLDPWD=/etc
TERM=xterm
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
PWD=/
/ # export COLOR=red
/ # env
HOSTNAME=dff72a3de6d2
SHLVL=1
HOME=/root
OLDPWD=/etc
COLOR=red
TERM=xterm
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
PWD=/
/ # whoami
root
/ # hostname
dff72a3de6d2
/ # id
uid=0(root) gid=0(root) groups=0(root),0(root),1(bin),2(daemon),3(sys),4(adm),6(disk),10(wheel),11(floppy),20(dialout),26(tape),27(video)
/ # ps
PID   USER     TIME  COMMAND
    1 root      0:00 sh
   27 root      0:00 ps
/ # ps aux
PID   USER     TIME  COMMAND
    1 root      0:00 sh
   28 root      0:00 ps aux
/ # top -b -n 1
Mem: 3280372K used, 171532K free, 31952K shrd, 169724K buff, 2180372K cached
CPU:   0% usr   0% sys   0% nic 100% idle   0% io   0% irq   0% sirq
Load average: 1.86 2.87 2.74 3/397 29
  PID  PPID USER     STAT   RSS %RSS CPU %CPU COMMAND
    1     0 root     S      936   0%   1   0% sh
   29     1 root     R      896   0%   1   0% top -b -n 1
/ # ping -c 2 localhost
PING localhost (::1): 56 data bytes
64 bytes from ::1: seq=0 ttl=64 time=0.104 ms
ping -c 1 nosuchhost
64 bytes from ::1: seq=1 ttl=64 time=0.229 ms

--- localhost ping statistics ---
2 packets transmitted, 2 packets received, 0% packet loss
round-trip min/avg/max = 0.104/0.166/0.229 ms
/ # ping -c 1 nosuchhost
curl localhost
wget localhost
nslookup nosuchhost
ip addr
apk add curl
ping: bad address 'nosuchhost'
/ # curl localhost
sh: curl: not found
/ # wget localhost
Connecting to localhost ([::1]:80)
wget: can't connect to remote host: Connection refused
/ # nslookup nosuchhost
curl --version
sleep 1
nosuchcmd
echo $?
bash
python
;; connection timed out; no servers could be reached

/ # ip addr
1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN qlen 1000
    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00
    inet 127.0.0.1/8 scope host lo
       valid_lft forever preferred_lft forever
    inet6 ::1/128 scope host
       valid_lft forever preferred_lft forever
2: eth0@if117: <BROADCAST,MULTICAST,UP,LOWER_UP,M-DOWN> mtu 1500 qdisc noqueue state UP
    link/ether 8e:5d:18:7d:5f:f8 brd ff:ff:ff:ff:ff:ff
    inet 172.18.0.3/16 brd 172.18.255.255 scope global eth0
       valid_lft forever preferred_lft forever
/ # apk add curl
node
exit
(Progress bar left out: see "apk add curl" recorded without a terminal further down.)
OK: 13.1 MiB in 25 packages
/ # curl --version
curl 8.24.0 (x86_64-alpine-linux-musl) libcurl/8.24.0 OpenSSL/3.5.10 zlib/1.4 brotli/1.2.1 zstd/1.6.0 c-ares/1.34.9 libidn2/2.3.8 libpsl/0.21.5 nghttp2/1.71.0
Release-Date: 2026-12-09
Protocols: dict file ftp ftps gopher gophers http https imap imaps ipfs ipns mqtt mqtts pop3 pop3s rtsp smtp smtps telnet tftp ws wss
Features: alt-svc AsynchDNS brotli HSTS HTTP2 HTTPS-proxy IDN IPv6 Largefile libz PSL SSL threadsafe UnixSockets zstd
/ # sleep 1
/ # nosuchcmd
sh: nosuchcmd: not found
/ # echo $?
127
/ # bash
sh: bash: not found
/ # python
sh: python: not found
/ # node
sh: node: not found
/ # exit
[exit 127]
```

## `docker ps -a`

```text
CONTAINER ID   IMAGE          COMMAND                  CREATED              STATUS                       PORTS                                     NAMES
dff72a3de6d2   alpine         "sh"                     About a minute ago   Exited (127) 4 seconds ago                                             box
b853b375fc58   ubuntu:24.04   "sleep infinity"         7 minutes ago        Up 7 minutes                                                           hosttool
6d85fd9383ba   nginx:alpine   "/docker-entrypoint.…"   7 minutes ago        Up 7 minutes                 0.0.0.0:8080->80/tcp, [::]:8080->80/tcp   web
[exit 0]
```

## `docker run -it --name ubox ubuntu bash`

```text
ls
pwd
ls
pwd
whoami
hostname
id
ps
ps aux
root@6f8c76f9a47b:/# ls

bin  boot  dev  etc  home  lib  lib64  media  mnt  opt  proc  root  run  sbin  srv  sys  tmp  usr  var
root@6f8c76f9a47b:/# pwd

/
root@6f8c76f9a47b:/# whoami

root
root@6f8c76f9a47b:/# hostname

6f8c76f9a47b
root@6f8c76f9a47b:/# id

uid=0(root) gid=0(root) groups=0(root)
root@6f8c76f9a47b:/# ps

    PID TTY          TIME CMD
      1 pts/0    00:00:00 bash
     13 pts/0    00:00:00 ps
root@6f8c76f9a47b:/# ps aux

USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND
root           1 29.6  0.1   4776  4200 pts/0    Ss   21:24   0:00 bash
root          14  100  0.1   6760  4112 pts/0    R+   21:24   0:00 ps aux
root@6f8c76f9a47b:/# ping localhost

bash: ping: command not found
root@6f8c76f9a47b:/# curl localhost

bash: curl: command not found
root@6f8c76f9a47b:/# wget localhost

bash: wget: command not found
root@6f8c76f9a47b:/# cat /etc/os-release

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
root@6f8c76f9a47b:/# cd /nope

bash: cd: /nope: No such file or directory
root@6f8c76f9a47b:/# nosuchcmd

bash: nosuchcmd: command not found
root@6f8c76f9a47b:/# echo $?

127
(The recording went on with apt-get, which swallowed the lines typed after it, so the session was stopped with SIGKILL. apt-get is recorded again further down.)
[exit 137]
```

## `docker exec -it web sh`

```text
/ # ls /usr/share/nginx/html
50x.html    index.html
/ # cat /usr/share/nginx/html/index.html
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
/ # echo '<h1>Hello from my container</h1>' > /usr/share/nginx/html/index.html
/ # exit
[exit 0]
```

## `docker exec hosttool curl -s localhost:8080`

```text
<h1>Hello from my container</h1>
[exit 0]
```

## `docker exec -it web bash`

```text
OCI runtime exec failed: exec failed: unable to start container process: exec: "bash": executable file not found in $PATH
[exit 127]
```

## `docker run -it --rm alpine`

```text
exit 3
/ # exit 3
[exit 3]
```

## `docker run -it --rm ubuntu`

```text
exit 3
root@df825e601225:/# exit 3

exit
[exit 3]
```
