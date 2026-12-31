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

**Recorded later, in a fresh `hosttool` set up the same way.** The next session checks the order of `env` after `export` and `unset`, and the tabs `ls` uses between columns. The `.bashrc` in its `ls -la` is 3822 bytes because of the two added lines; a fresh home has the 3771-byte one shown after it. `--time-style=+%s` prints times as seconds since 1970, so the exact times can be copied. The Ubuntu session after them runs `apt-get` with pauses long enough for it to finish; in a terminal `apt-get` redraws its progress line, and every redraw is kept.

## `docker exec -it -u student -w /home/student hosttool bash`

```text
[exit 0]
student@hull:~$ export COLOR=red

[exit 0]
student@hull:~$ env

HOSTNAME=hull
COLOR=red
PWD=/home/student
HOME=/home/student
LS_COLORS=rs=0:di=01;34:ln=01;36:mh=00:pi=40;33:so=01;35:do=01;35:bd=40;33;01:cd=40;33;01:or=40;31;01:mi=00:su=37;41:sg=30;43:ca=00:tw=30;42:ow=34;42:st=37;44:ex=01;32:*.tar=01;31:*.tgz=01;31:*.arc=01;31:*.arj=01;31:*.taz=01;31:*.lha=01;31:*.lz4=01;31:*.lzh=01;31:*.lzma=01;31:*.tlz=01;31:*.txz=01;31:*.tzo=01;31:*.t7z=01;31:*.zip=01;31:*.z=01;31:*.dz=01;31:*.gz=01;31:*.lrz=01;31:*.lz=01;31:*.lzo=01;31:*.xz=01;31:*.zst=01;31:*.tzst=01;31:*.bz2=01;31:*.bz=01;31:*.tbz=01;31:*.tbz2=01;31:*.tz=01;31:*.deb=01;31:*.rpm=01;31:*.jar=01;31:*.war=01;31:*.ear=01;31:*.sar=01;31:*.rar=01;31:*.alz=01;31:*.ace=01;31:*.zoo=01;31:*.cpio=01;31:*.7z=01;31:*.rz=01;31:*.cab=01;31:*.wim=01;31:*.swm=01;31:*.dwm=01;31:*.esd=01;31:*.avif=01;35:*.jpg=01;35:*.jpeg=01;35:*.mjpg=01;35:*.mjpeg=01;35:*.gif=01;35:*.bmp=01;35:*.pbm=01;35:*.pgm=01;35:*.ppm=01;35:*.tga=01;35:*.xbm=01;35:*.xpm=01;35:*.tif=01;35:*.tiff=01;35:*.png=01;35:*.svg=01;35:*.svgz=01;35:*.mng=01;35:*.pcx=01;35:*.mov=01;35:*.mpg=01;35:*.mpeg=01;35:*.m2v=01;35:*.mkv=01;35:*.webm=01;35:*.webp=01;35:*.ogm=01;35:*.mp4=01;35:*.m4v=01;35:*.mp4v=01;35:*.vob=01;35:*.qt=01;35:*.nuv=01;35:*.wmv=01;35:*.asf=01;35:*.rm=01;35:*.rmvb=01;35:*.flc=01;35:*.avi=01;35:*.fli=01;35:*.flv=01;35:*.gl=01;35:*.dl=01;35:*.xcf=01;35:*.xwd=01;35:*.yuv=01;35:*.cgm=01;35:*.emf=01;35:*.ogv=01;35:*.ogx=01;35:*.aac=00;36:*.au=00;36:*.flac=00;36:*.m4a=00;36:*.mid=00;36:*.midi=00;36:*.mka=00;36:*.mp3=00;36:*.mpc=00;36:*.ogg=00;36:*.ra=00;36:*.wav=00;36:*.oga=00;36:*.opus=00;36:*.spx=00;36:*.xspf=00;36:*~=00;90:*#=00;90:*.bak=00;90:*.crdownload=00;90:*.dpkg-dist=00;90:*.dpkg-new=00;90:*.dpkg-old=00;90:*.dpkg-tmp=00;90:*.old=00;90:*.orig=00;90:*.part=00;90:*.rej=00;90:*.rpmnew=00;90:*.rpmorig=00;90:*.rpmsave=00;90:*.swp=00;90:*.tmp=00;90:*.ucf-dist=00;90:*.ucf-new=00;90:*.ucf-old=00;90:
TERM=xterm
SHLVL=1
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
_=/usr/bin/env
[exit 0]
student@hull:~$ export A=1 B=2

[exit 0]
student@hull:~$ env

HOSTNAME=hull
COLOR=red
PWD=/home/student
B=2
A=1
HOME=/home/student
LS_COLORS=rs=0:di=01;34:ln=01;36:mh=00:pi=40;33:so=01;35:do=01;35:bd=40;33;01:cd=40;33;01:or=40;31;01:mi=00:su=37;41:sg=30;43:ca=00:tw=30;42:ow=34;42:st=37;44:ex=01;32:*.tar=01;31:*.tgz=01;31:*.arc=01;31:*.arj=01;31:*.taz=01;31:*.lha=01;31:*.lz4=01;31:*.lzh=01;31:*.lzma=01;31:*.tlz=01;31:*.txz=01;31:*.tzo=01;31:*.t7z=01;31:*.zip=01;31:*.z=01;31:*.dz=01;31:*.gz=01;31:*.lrz=01;31:*.lz=01;31:*.lzo=01;31:*.xz=01;31:*.zst=01;31:*.tzst=01;31:*.bz2=01;31:*.bz=01;31:*.tbz=01;31:*.tbz2=01;31:*.tz=01;31:*.deb=01;31:*.rpm=01;31:*.jar=01;31:*.war=01;31:*.ear=01;31:*.sar=01;31:*.rar=01;31:*.alz=01;31:*.ace=01;31:*.zoo=01;31:*.cpio=01;31:*.7z=01;31:*.rz=01;31:*.cab=01;31:*.wim=01;31:*.swm=01;31:*.dwm=01;31:*.esd=01;31:*.avif=01;35:*.jpg=01;35:*.jpeg=01;35:*.mjpg=01;35:*.mjpeg=01;35:*.gif=01;35:*.bmp=01;35:*.pbm=01;35:*.pgm=01;35:*.ppm=01;35:*.tga=01;35:*.xbm=01;35:*.xpm=01;35:*.tif=01;35:*.tiff=01;35:*.png=01;35:*.svg=01;35:*.svgz=01;35:*.mng=01;35:*.pcx=01;35:*.mov=01;35:*.mpg=01;35:*.mpeg=01;35:*.m2v=01;35:*.mkv=01;35:*.webm=01;35:*.webp=01;35:*.ogm=01;35:*.mp4=01;35:*.m4v=01;35:*.mp4v=01;35:*.vob=01;35:*.qt=01;35:*.nuv=01;35:*.wmv=01;35:*.asf=01;35:*.rm=01;35:*.rmvb=01;35:*.flc=01;35:*.avi=01;35:*.fli=01;35:*.flv=01;35:*.gl=01;35:*.dl=01;35:*.xcf=01;35:*.xwd=01;35:*.yuv=01;35:*.cgm=01;35:*.emf=01;35:*.ogv=01;35:*.ogx=01;35:*.aac=00;36:*.au=00;36:*.flac=00;36:*.m4a=00;36:*.mid=00;36:*.midi=00;36:*.mka=00;36:*.mp3=00;36:*.mpc=00;36:*.ogg=00;36:*.ra=00;36:*.wav=00;36:*.oga=00;36:*.opus=00;36:*.spx=00;36:*.xspf=00;36:*~=00;90:*#=00;90:*.bak=00;90:*.crdownload=00;90:*.dpkg-dist=00;90:*.dpkg-new=00;90:*.dpkg-old=00;90:*.dpkg-tmp=00;90:*.old=00;90:*.orig=00;90:*.part=00;90:*.rej=00;90:*.rpmnew=00;90:*.rpmorig=00;90:*.rpmsave=00;90:*.swp=00;90:*.tmp=00;90:*.ucf-dist=00;90:*.ucf-new=00;90:*.ucf-old=00;90:
TERM=xterm
SHLVL=1
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
_=/usr/bin/env
[exit 0]
student@hull:~$ unset COLOR

[exit 0]
student@hull:~$ env

HOSTNAME=hull
PWD=/home/student
B=2
A=1
HOME=/home/student
LS_COLORS=rs=0:di=01;34:ln=01;36:mh=00:pi=40;33:so=01;35:do=01;35:bd=40;33;01:cd=40;33;01:or=40;31;01:mi=00:su=37;41:sg=30;43:ca=00:tw=30;42:ow=34;42:st=37;44:ex=01;32:*.tar=01;31:*.tgz=01;31:*.arc=01;31:*.arj=01;31:*.taz=01;31:*.lha=01;31:*.lz4=01;31:*.lzh=01;31:*.lzma=01;31:*.tlz=01;31:*.txz=01;31:*.tzo=01;31:*.t7z=01;31:*.zip=01;31:*.z=01;31:*.dz=01;31:*.gz=01;31:*.lrz=01;31:*.lz=01;31:*.lzo=01;31:*.xz=01;31:*.zst=01;31:*.tzst=01;31:*.bz2=01;31:*.bz=01;31:*.tbz=01;31:*.tbz2=01;31:*.tz=01;31:*.deb=01;31:*.rpm=01;31:*.jar=01;31:*.war=01;31:*.ear=01;31:*.sar=01;31:*.rar=01;31:*.alz=01;31:*.ace=01;31:*.zoo=01;31:*.cpio=01;31:*.7z=01;31:*.rz=01;31:*.cab=01;31:*.wim=01;31:*.swm=01;31:*.dwm=01;31:*.esd=01;31:*.avif=01;35:*.jpg=01;35:*.jpeg=01;35:*.mjpg=01;35:*.mjpeg=01;35:*.gif=01;35:*.bmp=01;35:*.pbm=01;35:*.pgm=01;35:*.ppm=01;35:*.tga=01;35:*.xbm=01;35:*.xpm=01;35:*.tif=01;35:*.tiff=01;35:*.png=01;35:*.svg=01;35:*.svgz=01;35:*.mng=01;35:*.pcx=01;35:*.mov=01;35:*.mpg=01;35:*.mpeg=01;35:*.m2v=01;35:*.mkv=01;35:*.webm=01;35:*.webp=01;35:*.ogm=01;35:*.mp4=01;35:*.m4v=01;35:*.mp4v=01;35:*.vob=01;35:*.qt=01;35:*.nuv=01;35:*.wmv=01;35:*.asf=01;35:*.rm=01;35:*.rmvb=01;35:*.flc=01;35:*.avi=01;35:*.fli=01;35:*.flv=01;35:*.gl=01;35:*.dl=01;35:*.xcf=01;35:*.xwd=01;35:*.yuv=01;35:*.cgm=01;35:*.emf=01;35:*.ogv=01;35:*.ogx=01;35:*.aac=00;36:*.au=00;36:*.flac=00;36:*.m4a=00;36:*.mid=00;36:*.midi=00;36:*.mka=00;36:*.mp3=00;36:*.mpc=00;36:*.ogg=00;36:*.ra=00;36:*.wav=00;36:*.oga=00;36:*.opus=00;36:*.spx=00;36:*.xspf=00;36:*~=00;90:*#=00;90:*.bak=00;90:*.crdownload=00;90:*.dpkg-dist=00;90:*.dpkg-new=00;90:*.dpkg-old=00;90:*.dpkg-tmp=00;90:*.old=00;90:*.orig=00;90:*.part=00;90:*.rej=00;90:*.rpmnew=00;90:*.rpmorig=00;90:*.rpmsave=00;90:*.swp=00;90:*.tmp=00;90:*.ucf-dist=00;90:*.ucf-new=00;90:*.ucf-old=00;90:
TERM=xterm
SHLVL=1
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
_=/usr/bin/env
[exit 0]
student@hull:~$ X=1

[exit 0]
student@hull:~$ env

HOSTNAME=hull
PWD=/home/student
B=2
A=1
HOME=/home/student
LS_COLORS=rs=0:di=01;34:ln=01;36:mh=00:pi=40;33:so=01;35:do=01;35:bd=40;33;01:cd=40;33;01:or=40;31;01:mi=00:su=37;41:sg=30;43:ca=00:tw=30;42:ow=34;42:st=37;44:ex=01;32:*.tar=01;31:*.tgz=01;31:*.arc=01;31:*.arj=01;31:*.taz=01;31:*.lha=01;31:*.lz4=01;31:*.lzh=01;31:*.lzma=01;31:*.tlz=01;31:*.txz=01;31:*.tzo=01;31:*.t7z=01;31:*.zip=01;31:*.z=01;31:*.dz=01;31:*.gz=01;31:*.lrz=01;31:*.lz=01;31:*.lzo=01;31:*.xz=01;31:*.zst=01;31:*.tzst=01;31:*.bz2=01;31:*.bz=01;31:*.tbz=01;31:*.tbz2=01;31:*.tz=01;31:*.deb=01;31:*.rpm=01;31:*.jar=01;31:*.war=01;31:*.ear=01;31:*.sar=01;31:*.rar=01;31:*.alz=01;31:*.ace=01;31:*.zoo=01;31:*.cpio=01;31:*.7z=01;31:*.rz=01;31:*.cab=01;31:*.wim=01;31:*.swm=01;31:*.dwm=01;31:*.esd=01;31:*.avif=01;35:*.jpg=01;35:*.jpeg=01;35:*.mjpg=01;35:*.mjpeg=01;35:*.gif=01;35:*.bmp=01;35:*.pbm=01;35:*.pgm=01;35:*.ppm=01;35:*.tga=01;35:*.xbm=01;35:*.xpm=01;35:*.tif=01;35:*.tiff=01;35:*.png=01;35:*.svg=01;35:*.svgz=01;35:*.mng=01;35:*.pcx=01;35:*.mov=01;35:*.mpg=01;35:*.mpeg=01;35:*.m2v=01;35:*.mkv=01;35:*.webm=01;35:*.webp=01;35:*.ogm=01;35:*.mp4=01;35:*.m4v=01;35:*.mp4v=01;35:*.vob=01;35:*.qt=01;35:*.nuv=01;35:*.wmv=01;35:*.asf=01;35:*.rm=01;35:*.rmvb=01;35:*.flc=01;35:*.avi=01;35:*.fli=01;35:*.flv=01;35:*.gl=01;35:*.dl=01;35:*.xcf=01;35:*.xwd=01;35:*.yuv=01;35:*.cgm=01;35:*.emf=01;35:*.ogv=01;35:*.ogx=01;35:*.aac=00;36:*.au=00;36:*.flac=00;36:*.m4a=00;36:*.mid=00;36:*.midi=00;36:*.mka=00;36:*.mp3=00;36:*.mpc=00;36:*.ogg=00;36:*.ra=00;36:*.wav=00;36:*.oga=00;36:*.opus=00;36:*.spx=00;36:*.xspf=00;36:*~=00;90:*#=00;90:*.bak=00;90:*.crdownload=00;90:*.dpkg-dist=00;90:*.dpkg-new=00;90:*.dpkg-old=00;90:*.dpkg-tmp=00;90:*.old=00;90:*.orig=00;90:*.part=00;90:*.rej=00;90:*.rpmnew=00;90:*.rpmorig=00;90:*.rpmsave=00;90:*.swp=00;90:*.tmp=00;90:*.ucf-dist=00;90:*.ucf-new=00;90:*.ucf-old=00;90:
TERM=xterm
SHLVL=1
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
_=/usr/bin/env
[exit 0]
student@hull:~$ echo $X

1
[exit 0]
student@hull:~$ mkdir t

[exit 0]
student@hull:~$ touch t/abcdef t/x t/longer-name-here t/q

[exit 0]
student@hull:~$ ls t

abcdef  longer-name-here  q  x
[exit 0]
student@hull:~$ ls -C t | od -c

0000000   a   b   c   d   e   f  \t   l   o   n   g   e   r   -   n   a
0000020   m   e   -   h   e   r   e           q           x  \n
0000036
[exit 0]
student@hull:~$ ls -la

total 24
drwxr-x--- 3 student student 4096 Dec 27 21:43 .
drwxr-xr-x 1 root    root    4096 Dec 27 21:43 ..
-rw-r--r-- 1 student student  220 Mar 31  2024 .bash_logout
-rw-r--r-- 1 student student 3822 Dec 27 21:43 .bashrc
-rw-r--r-- 1 student student  807 Mar 31  2024 .profile
drwxrwxr-x 2 student student 4096 Dec 27 21:43 t
[exit 0]
student@hull:~$ ls -la ~

total 24
drwxr-x--- 3 student student 4096 Dec 27 21:43 .
drwxr-xr-x 1 root    root    4096 Dec 27 21:43 ..
-rw-r--r-- 1 student student  220 Mar 31  2024 .bash_logout
-rw-r--r-- 1 student student 3822 Dec 27 21:43 .bashrc
-rw-r--r-- 1 student student  807 Mar 31  2024 .profile
drwxrwxr-x 2 student student 4096 Dec 27 21:43 t
[exit 0]
student@hull:~$ ls /

bin  boot  dev  etc  home  lib  lib64  media  mnt  opt  proc  root  run  sbin  srv  sys  tmp  usr  var
[exit 0]
student@hull:~$ ls -l /home

total 8
drwxr-x--- 3 student student 4096 Dec 27 21:43 student
drwxr-x--- 2 ubuntu  ubuntu  4096 Dec 14 17:04 ubuntu
[exit 0]
student@hull:~$ exit

exit
[exit 0]
```

## `docker exec hosttool ls -la --time-style=+%s /home/student`

```text
total 28
drwxr-x--- 3 student student 4096 1798407829 .
drwxr-xr-x 1 root    root    4096 1798407812 ..
-rw------- 1 student student  181 1798407829 .bash_history
-rw-r--r-- 1 student student  220 1711874463 .bash_logout
-rw-r--r-- 1 student student 3822 1798407814 .bashrc
-rw-r--r-- 1 student student  807 1711874463 .profile
drwxrwxr-x 2 student student 4096 1798407823 t
[exit 0]
```

## `docker run --rm ubuntu:24.04 sh -c 'useradd -m -s /bin/bash student && ls -la --time-style=+%s /home/student'`

```text
total 20
drwxr-x--- 2 student student 4096 1798407926 .
drwxr-xr-x 1 root    root    4096 1798407926 ..
-rw-r--r-- 1 student student  220 1711874463 .bash_logout
-rw-r--r-- 1 student student 3771 1711874463 .bashrc
-rw-r--r-- 1 student student  807 1711874463 .profile
[exit 0]
```

## `docker run -it --name ubox ubuntu bash`

```text
root@5bb800f7cb0a:/# apt-get update


0% [Working]
0% [Waiting for headers] [Waiting for headers]
0% [Waiting for headers] [Waiting for headers]
                                              
Get:1 http://security.ubuntu.com/ubuntu resolute-security InRelease [137 kB]

0% [Waiting for headers] [1 InRelease 13.9 kB/137 kB 10%]
                                                         
Get:2 http://archive.ubuntu.com/ubuntu resolute InRelease [136 kB]

0% [2 InRelease 13.9 kB/136 kB 10%] [1 InRelease 33.3 kB/137 kB 24%]
                                                                    
0% [2 InRelease 117 kB/136 kB 87%] [1 InRelease 123 kB/137 kB 89%]
                                                                  
0% [2 InRelease 136 kB/136 kB 100%]
                                   
0% [Waiting for headers]
0% [Waiting for headers]
0% [Waiting for headers] [Waiting for headers]
                                              
Get:3 http://archive.ubuntu.com/ubuntu resolute-updates InRelease [137 kB]

0% [3 InRelease 20.7 kB/137 kB 15%] [Waiting for headers]
                                                         
Get:4 http://security.ubuntu.com/ubuntu resolute-security/main amd64 Packages [1073 kB]

0% [3 InRelease 131 kB/137 kB 96%] [4 Packages 5399 B/1073 kB 1%]
                                                                 
0% [4 Packages 16.6 kB/1073 kB 2%]
0% [Waiting for headers] [4 Packages 89.4 kB/1073 kB 8%]
                                                        
Get:5 http://archive.ubuntu.com/ubuntu resolute-backports InRelease [137 kB]

0% [5 InRelease 1112 B/137 kB 1%] [4 Packages 165 kB/1073 kB 15%]
0% [5 InRelease 131 kB/137 kB 96%] [4 Packages 276 kB/1073 kB 26%]
                                                                  
0% [4 Packages 285 kB/1073 kB 27%]
15% [Waiting for headers] [4 Packages 364 kB/1073 kB 34%]
                                                         
Get:6 http://archive.ubuntu.com/ubuntu resolute/multiverse amd64 Packages [352 kB]

16% [6 Packages 12.5 kB/352 kB 4%] [4 Packages 665 kB/1073 kB 62%]
                                                                  
18% [4 Packages 998 kB/1073 kB 93%]
                                   
Get:7 http://archive.ubuntu.com/ubuntu resolute/main amd64 Packages [1874 kB]

18% [7 Packages 27.0 kB/1874 kB 1%] [4 Packages 998 kB/1073 kB 93%]
18% [6 Packages store 0 B] [7 Packages 27.0 kB/1874 kB 1%] [4 Packages 998 kB/1073 kB 93%]
                                                                                          
18% [6 Packages store 0 B] [7 Packages 73.1 kB/1874 kB 4%]
                                                          
19% [7 Packages 109 kB/1874 kB 6%] [Waiting for headers]
19% [4 Packages store 0 B] [7 Packages 109 kB/1874 kB 6%] [Waiting for headers]
                                                                               
Get:8 http://security.ubuntu.com/ubuntu resolute-security/multiverse amd64 Packages [54.1 kB]

19% [4 Packages store 0 B] [7 Packages 209 kB/1874 kB 11%] [8 Packages 2603 B/54.1 kB 5%]
                                                                                         
20% [4 Packages store 0 B] [7 Packages 255 kB/1874 kB 14%]
                                                          
Get:9 http://security.ubuntu.com/ubuntu resolute-security/universe amd64 Packages [779 kB]

20% [4 Packages store 0 B] [7 Packages 283 kB/1874 kB 15%] [9 Packages 15.6 kB/779 kB 2%]
                                                                                         
20% [7 Packages 313 kB/1874 kB 17%] [9 Packages 33.2 kB/779 kB 4%]
20% [8 Packages store 0 B] [7 Packages 313 kB/1874 kB 17%] [9 Packages 33.2 kB/779 kB 4%]
                                                                                         
21% [7 Packages 313 kB/1874 kB 17%] [9 Packages 38.8 kB/779 kB 5%]
23% [7 Packages 567 kB/1874 kB 30%] [9 Packages 445 kB/779 kB 57%]
24% [7 Packages 773 kB/1874 kB 41%] [9 Packages 732 kB/779 kB 94%]
                                                                  
24% [7 Packages 798 kB/1874 kB 43%]
                                   
Get:10 http://security.ubuntu.com/ubuntu resolute-security/restricted amd64 Packages [850 kB]

24% [7 Packages 798 kB/1874 kB 43%] [10 Packages 6206 B/850 kB 1%]
24% [9 Packages store 0 B] [7 Packages 798 kB/1874 kB 43%] [10 Packages 6206 B/850 kB 1%]
                                                                                         
26% [7 Packages 921 kB/1874 kB 49%] [10 Packages 300 kB/850 kB 35%]
28% [7 Packages 1141 kB/1874 kB 61%] [10 Packages 642 kB/850 kB 76%]                                                                               706 kB/s 34s
29% [7 Packages 1376 kB/1874 kB 73%]                                                                                                               706 kB/s 34s
29% [10 Packages store 0 B] [7 Packages 1376 kB/1874 kB 73%]                                                                                       706 kB/s 34s
31% [7 Packages 1862 kB/1874 kB 99%]                                                                                                               706 kB/s 33s
                                                                                                                                                               
Get:11 http://archive.ubuntu.com/ubuntu resolute/restricted amd64 Packages [189 kB]

31% [11 Packages 34.5 kB/189 kB 18%]                                                                                                               706 kB/s 33s
31% [7 Packages store 0 B] [11 Packages 34.5 kB/189 kB 18%]                                                                                        706 kB/s 33s
31% [7 Packages store 0 B]                                                                                                                         706 kB/s 33s
                                                                                                                                                               
Get:12 http://archive.ubuntu.com/ubuntu resolute/universe amd64 Packages [20.1 MB]

31% [7 Packages store 0 B] [12 Packages 1042 B/20.1 MB 0%]                                                                                         706 kB/s 33s
32% [12 Packages 230 kB/20.1 MB 1%]                                                                                                                706 kB/s 32s
32% [11 Packages store 0 B] [12 Packages 230 kB/20.1 MB 1%]                                                                                        706 kB/s 32s
33% [12 Packages 284 kB/20.1 MB 1%]                                                                                                                706 kB/s 32s
35% [12 Packages 1044 kB/20.1 MB 5%]                                                                                                               706 kB/s 31s
37% [12 Packages 1855 kB/20.1 MB 9%]                                                                                                               706 kB/s 30s
40% [12 Packages 2726 kB/20.1 MB 14%]                                                                                                              706 kB/s 29s
42% [12 Packages 3416 kB/20.1 MB 17%]                                                                                                              706 kB/s 28s
43% [12 Packages 3741 kB/20.1 MB 19%]                                                                                                              706 kB/s 28s
44% [12 Packages 4267 kB/20.1 MB 21%]                                                                                                              706 kB/s 27s
45% [12 Packages 4607 kB/20.1 MB 23%]                                                                                                              706 kB/s 26s
46% [12 Packages 4854 kB/20.1 MB 24%]                                                                                                              706 kB/s 26s
47% [12 Packages 5203 kB/20.1 MB 26%]                                                                                                             1032 kB/s 17s
48% [12 Packages 5785 kB/20.1 MB 29%]                                                                                                             1032 kB/s 17s
49% [12 Packages 6238 kB/20.1 MB 31%]                                                                                                             1032 kB/s 16s
51% [12 Packages 6961 kB/20.1 MB 35%]                                                                                                             1032 kB/s 16s
53% [12 Packages 7626 kB/20.1 MB 38%]                                                                                                             1032 kB/s 15s
54% [12 Packages 7807 kB/20.1 MB 39%]                                                                                                             1032 kB/s 15s
54% [12 Packages 7965 kB/20.1 MB 40%]                                                                                                             1032 kB/s 15s
56% [12 Packages 8487 kB/20.1 MB 42%]                                                                                                             1032 kB/s 14s
57% [12 Packages 8858 kB/20.1 MB 44%]                                                                                                             1032 kB/s 14s
58% [12 Packages 9239 kB/20.1 MB 46%]                                                                                                             1032 kB/s 13s
59% [12 Packages 9766 kB/20.1 MB 49%]                                                                                                             1032 kB/s 13s
59% [12 Packages 9811 kB/20.1 MB 49%]                                                                                                             1032 kB/s 13s
60% [12 Packages 10.2 MB/20.1 MB 50%]                                                                                                              822 kB/s 16s
62% [12 Packages 10.8 MB/20.1 MB 54%]                                                                                                              822 kB/s 15s
63% [12 Packages 11.2 MB/20.1 MB 56%]                                                                                                              822 kB/s 14s
64% [12 Packages 11.5 MB/20.1 MB 57%]                                                                                                              822 kB/s 14s
65% [12 Packages 11.8 MB/20.1 MB 59%]                                                                                                              822 kB/s 14s
66% [12 Packages 12.2 MB/20.1 MB 61%]                                                                                                              822 kB/s 13s
66% [12 Packages 12.4 MB/20.1 MB 62%]                                                                                                              822 kB/s 13s
67% [12 Packages 12.8 MB/20.1 MB 64%]                                                                                                              822 kB/s 13s
68% [12 Packages 13.2 MB/20.1 MB 66%]                                                                                                              822 kB/s 12s
70% [12 Packages 13.7 MB/20.1 MB 68%]                                                                                                              822 kB/s 11s
72% [12 Packages 14.4 MB/20.1 MB 72%]                                                                                                              822 kB/s 11s
74% [12 Packages 15.2 MB/20.1 MB 76%]                                                                                                              822 kB/s 10s
75% [12 Packages 15.5 MB/20.1 MB 77%]                                                                                                               881 kB/s 9s
76% [12 Packages 15.9 MB/20.1 MB 79%]                                                                                                               881 kB/s 8s
77% [12 Packages 16.3 MB/20.1 MB 81%]                                                                                                               881 kB/s 8s
78% [12 Packages 16.7 MB/20.1 MB 83%]                                                                                                               881 kB/s 7s
79% [12 Packages 17.1 MB/20.1 MB 85%]                                                                                                               881 kB/s 7s
81% [12 Packages 17.8 MB/20.1 MB 88%]                                                                                                               881 kB/s 6s
83% [12 Packages 18.4 MB/20.1 MB 91%]                                                                                                               881 kB/s 5s
84% [12 Packages 19.0 MB/20.1 MB 94%]                                                                                                               881 kB/s 5s
86% [12 Packages 19.5 MB/20.1 MB 97%]                                                                                                               881 kB/s 4s
87% [12 Packages 19.9 MB/20.1 MB 99%]                                                                                                               881 kB/s 4s
                                                                                                                                                               
Get:13 http://archive.ubuntu.com/ubuntu resolute-updates/universe amd64 Packages [1023 kB]

88% [13 Packages 42.2 kB/1023 kB 4%]                                                                                                                881 kB/s 3s
88% [12 Packages store 0 B] [13 Packages 42.2 kB/1023 kB 4%]                                                                                        881 kB/s 3s
89% [12 Packages store 0 B] [13 Packages 485 kB/1023 kB 47%]                                                                                        881 kB/s 3s
90% [12 Packages store 0 B] [13 Packages 930 kB/1023 kB 91%]                                                                                        881 kB/s 2s
90% [12 Packages store 0 B] [Waiting for headers]                                                                                                   881 kB/s 2s
                                                                                                                                                               
Get:14 http://archive.ubuntu.com/ubuntu resolute-updates/restricted amd64 Packages [977 kB]

90% [12 Packages store 0 B] [14 Packages 8850 B/977 kB 1%]                                                                                          881 kB/s 2s
91% [12 Packages store 0 B] [14 Packages 319 kB/977 kB 33%]                                                                                         934 kB/s 2s
92% [12 Packages store 0 B] [14 Packages 607 kB/977 kB 62%]                                                                                         934 kB/s 1s
93% [12 Packages store 0 B] [14 Packages 852 kB/977 kB 87%]                                                                                         934 kB/s 1s
93% [12 Packages store 0 B] [Waiting for headers]                                                                                                   934 kB/s 1s
                                                                                                                                                               
Get:15 http://archive.ubuntu.com/ubuntu resolute-updates/multiverse amd64 Packages [40.9 kB]

93% [12 Packages store 0 B] [15 Packages 12.1 kB/40.9 kB 30%]                                                                                       934 kB/s 1s
93% [12 Packages store 0 B]                                                                                                                         934 kB/s 1s
                                                                                                                                                               
Get:16 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 Packages [1345 kB]

93% [12 Packages store 0 B] [16 Packages 16.6 kB/1345 kB 1%]                                                                                        934 kB/s 1s
94% [12 Packages store 0 B] [16 Packages 403 kB/1345 kB 30%]                                                                                        934 kB/s 1s
96% [12 Packages store 0 B] [16 Packages 964 kB/1345 kB 72%]                                                                                        934 kB/s 0s
97% [12 Packages store 0 B] [Waiting for headers]                                                                                                   934 kB/s 0s
                                                                                                                                                               
Get:17 http://archive.ubuntu.com/ubuntu resolute-backports/universe amd64 Packages [3308 B]

97% [12 Packages store 0 B] [17 Packages 3308 B/3308 B 100%]                                                                                        934 kB/s 0s
97% [12 Packages store 0 B]                                                                                                                         934 kB/s 0s
97% [12 Packages store 0 B]                                                                                                                         934 kB/s 0s
97% [12 Packages store 0 B]                                                                                                                         934 kB/s 0s
97% [Working]                                                                                                                                       934 kB/s 0s
97% [13 Packages store 0 B]                                                                                                                         934 kB/s 0s
98% [Working]                                                                                                                                       934 kB/s 0s
98% [14 Packages store 0 B]                                                                                                                         934 kB/s 0s
98% [Working]                                                                                                                                       934 kB/s 0s
98% [15 Packages store 0 B]                                                                                                                         934 kB/s 0s
99% [Working]                                                                                                                                       934 kB/s 0s
99% [16 Packages store 0 B]                                                                                                                         934 kB/s 0s
99% [Working]                                                                                                                                       934 kB/s 0s
99% [17 Packages store 0 B]                                                                                                                         934 kB/s 0s
100% [Working]                                                                                                                                      934 kB/s 0s
                                                                                                                                                               
Fetched 29.2 MB in 36s (808 kB/s)

Reading package lists... 0%

Reading package lists... 0%

Reading package lists... 0%

Reading package lists... 6%

Reading package lists... 6%

Reading package lists... 11%

Reading package lists... 28%

Reading package lists... 45%

Reading package lists... 60%

Reading package lists... 67%

Reading package lists... 73%

Reading package lists... 73%

Reading package lists... 74%

Reading package lists... 74%

Reading package lists... 75%

Reading package lists... 75%

Reading package lists... 75%

Reading package lists... 80%

Reading package lists... 80%

Reading package lists... 84%

Reading package lists... 84%

Reading package lists... 88%

Reading package lists... 88%

Reading package lists... 88%

Reading package lists... 88%

Reading package lists... 88%

Reading package lists... 88%

Reading package lists... 92%

Reading package lists... 92%

Reading package lists... 94%

Reading package lists... 96%

Reading package lists... 96%

Reading package lists... 99%

Reading package lists... 99%

Reading package lists... 99%

Reading package lists... 99%

Reading package lists... Done
root@5bb800f7cb0a:/# apt-get install -y curl


Reading package lists... 0%

Reading package lists... 0%

Reading package lists... 0%

Reading package lists... 6%

Reading package lists... 6%

Reading package lists... 6%

Reading package lists... 12%

Reading package lists... 20%

Reading package lists... 27%

Reading package lists... 36%

Reading package lists... 43%

Reading package lists... 46%

Reading package lists... 50%

Reading package lists... 58%

Reading package lists... 65%

Reading package lists... 71%

Reading package lists... 73%

Reading package lists... 73%

Reading package lists... 74%

Reading package lists... 74%

Reading package lists... 75%

Reading package lists... 75%

Reading package lists... 78%

Reading package lists... 80%

Reading package lists... 80%

Reading package lists... 84%

Reading package lists... 84%

Reading package lists... 86%

Reading package lists... 88%

Reading package lists... 88%

Reading package lists... 88%

Reading package lists... 88%

Reading package lists... 88%

Reading package lists... 88%

Reading package lists... 92%

Reading package lists... 92%

Reading package lists... 96%

Reading package lists... 96%

Reading package lists... 99%

Reading package lists... 99%

Reading package lists... 99%

Reading package lists... 99%

Reading package lists... 99%

Reading package lists... Done

Building dependency tree... 0%

Building dependency tree... 0%

Building dependency tree... 39%

Building dependency tree... 50%

Building dependency tree... 50%

Building dependency tree... 56%

Building dependency tree... 67%

Building dependency tree... 77%

Building dependency tree... 92%

Building dependency tree... Done

Reading state information... 0% 

Reading state information... 0%

Reading state information... Done

Solving dependencies... 0%

Solving dependencies... 10%

Solving dependencies... Done
The following additional packages will be installed:
  bash-completion ca-certificates krb5-locales libbrotli1 libcurl4t64 libffi8 libgnutls30t64 libgssapi-krb5-2 libhogweed6t64 libidn2-0 libk5crypto3
  libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2 libnettle8t64 libnghttp2-14 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules
  libsasl2-modules-db libssh2-1t64 libtasn1-6 libunistring5 openssl publicsuffix
Suggested packages:
  gnutls-bin krb5-doc krb5-user libsasl2-modules-gssapi-mit | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp libsasl2-modules-sql
The following NEW packages will be installed:
  bash-completion ca-certificates curl krb5-locales libbrotli1 libcurl4t64 libffi8 libgnutls30t64 libgssapi-krb5-2 libhogweed6t64 libidn2-0 libk5crypto3
  libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2 libnettle8t64 libnghttp2-14 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules
  libsasl2-modules-db libssh2-1t64 libtasn1-6 libunistring5 openssl publicsuffix
0 upgraded, 30 newly installed, 0 to remove and 26 not upgraded.
Need to get 6592 kB of archives.
After this operation, 20.1 MB of additional disk space will be used.

0% [Working]
0% [Connected to archive.ubuntu.com (91.189.92.24)]
                                                   
0% [Waiting for headers]
                        
Get:1 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 openssl amd64 3.5.5-1ubuntu3.8 [1243 kB]

0% [1 openssl 1126 B/1243 kB 0%]
1% [1 openssl 120 kB/1243 kB 10%]
4% [1 openssl 360 kB/1243 kB 29%]
8% [1 openssl 629 kB/1243 kB 51%]
13% [1 openssl 1059 kB/1243 kB 85%]
                                   
16% [Working]
16% [Waiting for headers]
                         
Get:2 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 ca-certificates all 20261130ubuntu0.26.04.1 [131 kB]

16% [2 ca-certificates 1128 B/131 kB 1%]
17% [2 ca-certificates 92.3 kB/131 kB 71%]
                                          
18% [Working]
18% [Connecting to archive.ubuntu.com]
18% [Waiting for headers]                                                                                                                          219 kB/s 23s
                                                                                                                                                               
Get:3 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 krb5-locales all 1.22.1-2ubuntu4.4 [15.3 kB]

18% [3 krb5-locales 13.9 kB/15.3 kB 91%]                                                                                                           219 kB/s 23s
19% [Working]                                                                                                                                      219 kB/s 23s
                                                                                                                                                               
Get:4 http://archive.ubuntu.com/ubuntu resolute/main amd64 libffi8 amd64 3.5.2-4 [26.3 kB]

19% [4 libffi8 5310 B/26.3 kB 20%]                                                                                                                 219 kB/s 23s
20% [Waiting for headers]                                                                                                                          219 kB/s 23s
                                                                                                                                                               
Get:5 http://archive.ubuntu.com/ubuntu resolute/main amd64 libnettle8t64 amd64 3.10.2-1 [185 kB]

20% [5 libnettle8t64 3928 B/185 kB 2%]                                                                                                             219 kB/s 23s
21% [5 libnettle8t64 123 kB/185 kB 66%]                                                                                                            219 kB/s 23s
23% [Waiting for headers]                                                                                                                          219 kB/s 22s
                                                                                                                                                               
Get:6 http://archive.ubuntu.com/ubuntu resolute/main amd64 libhogweed6t64 amd64 3.10.2-1 [201 kB]

23% [6 libhogweed6t64 13.9 kB/201 kB 7%]                                                                                                           219 kB/s 22s
26% [Waiting for headers]                                                                                                                          219 kB/s 21s
                                                                                                                                                               
Get:7 http://archive.ubuntu.com/ubuntu resolute/main amd64 libunistring5 amd64 1.3-2build1 [610 kB]

26% [7 libunistring5 13.7 kB/610 kB 2%]                                                                                                            219 kB/s 21s
28% [7 libunistring5 155 kB/610 kB 25%]                                                                                                            219 kB/s 21s
33% [7 libunistring5 567 kB/610 kB 93%]                                                                                                            219 kB/s 19s
34% [Working]                                                                                                                                      219 kB/s 19s
                                                                                                                                                               
Get:8 http://archive.ubuntu.com/ubuntu resolute/main amd64 libidn2-0 amd64 2.3.8-4build1 [67.6 kB]

34% [8 libidn2-0 1129 B/67.6 kB 2%]                                                                                                                219 kB/s 19s
35% [Working]                                                                                                                                      219 kB/s 18s
                                                                                                                                                               
Get:9 http://archive.ubuntu.com/ubuntu resolute/main amd64 libp11-kit0 amd64 0.26.2-2 [313 kB]

35% [9 libp11-kit0 1128 B/313 kB 0%]                                                                                                               219 kB/s 18s
39% [9 libp11-kit0 303 kB/313 kB 97%]                                                                                                              219 kB/s 17s
40% [Working]                                                                                                                                      219 kB/s 17s
                                                                                                                                                               
Get:10 http://archive.ubuntu.com/ubuntu resolute/main amd64 libtasn1-6 amd64 4.21.0-2 [45.3 kB]

40% [10 libtasn1-6 3930 B/45.3 kB 9%]                                                                                                              219 kB/s 17s
41% [Working]                                                                                                                                      219 kB/s 17s
                                                                                                                                                               
Get:11 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libgnutls30t64 amd64 3.8.12-2ubuntu1.1 [1029 kB]

41% [11 libgnutls30t64 3967 B/1029 kB 0%]                                                                                                          243 kB/s 15s
44% [11 libgnutls30t64 248 kB/1029 kB 24%]                                                                                                         243 kB/s 14s
49% [11 libgnutls30t64 675 kB/1029 kB 66%]                                                                                                         243 kB/s 12s
52% [11 libgnutls30t64 864 kB/1029 kB 84%]                                                                                                         243 kB/s 11s
54% [Connecting to archive.ubuntu.com]                                                                                                             243 kB/s 11s
54% [Connecting to archive.ubuntu.com (91.189.90.12)]                                                                                              243 kB/s 11s
54% [Waiting for headers]                                                                                                                          243 kB/s 11s
                                                                                                                                                               
Get:12 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libkrb5support0 amd64 1.22.1-2ubuntu4.4 [35.1 kB]

54% [12 libkrb5support0 13.9 kB/35.1 kB 40%]                                                                                                       243 kB/s 11s
55% [Working]                                                                                                                                      243 kB/s 11s
                                                                                                                                                               
Get:13 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libk5crypto3 amd64 1.22.1-2ubuntu4.4 [82.0 kB]

55% [13 libk5crypto3 1129 B/82.0 kB 1%]                                                                                                            243 kB/s 11s
57% [Waiting for headers]                                                                                                                          243 kB/s 10s
                                                                                                                                                               
Get:14 http://archive.ubuntu.com/ubuntu resolute/main amd64 libkeyutils1 amd64 1.6.3-6ubuntu3 [10.6 kB]

57% [14 libkeyutils1 2510 B/10.6 kB 24%]                                                                                                           243 kB/s 10s
58% [Working]                                                                                                                                      243 kB/s 10s
                                                                                                                                                               
Get:15 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libkrb5-3 amd64 1.22.1-2ubuntu4.4 [361 kB]

58% [15 libkrb5-3 10.9 kB/361 kB 3%]                                                                                                               243 kB/s 10s
60% [15 libkrb5-3 164 kB/361 kB 45%]                                                                                                               243 kB/s 10s
62% [15 libkrb5-3 343 kB/361 kB 95%]                                                                                                                243 kB/s 9s
63% [Working]                                                                                                                                       243 kB/s 9s
                                                                                                                                                               
Get:16 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libgssapi-krb5-2 amd64 1.22.1-2ubuntu4.4 [147 kB]

63% [16 libgssapi-krb5-2 0 B/147 kB 0%]                                                                                                             243 kB/s 9s
65% [Working]                                                                                                                                       271 kB/s 7s
65% [Connecting to archive.ubuntu.com (91.189.92.24)]                                                                                               271 kB/s 7s
65% [Waiting for headers]                                                                                                                           271 kB/s 7s
                                                                                                                                                               
Get:17 http://archive.ubuntu.com/ubuntu resolute/main amd64 bash-completion all 1:2.16.0-8build1 [214 kB]

65% [17 bash-completion 1128 B/214 kB 1%]                                                                                                           271 kB/s 7s
66% [17 bash-completion 39.0 kB/214 kB 18%]                                                                                                         271 kB/s 7s
67% [17 bash-completion 154 kB/214 kB 72%]                                                                                                          271 kB/s 7s
69% [Working]                                                                                                                                       271 kB/s 6s
69% [Connecting to archive.ubuntu.com (91.189.90.12)]                                                                                               271 kB/s 6s
69% [Waiting for headers]                                                                                                                           271 kB/s 6s
                                                                                                                                                               
Get:18 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libnghttp2-14 amd64 1.68.0-2ubuntu0.3 [71.2 kB]

69% [18 libnghttp2-14 13.9 kB/71.2 kB 20%]                                                                                                          271 kB/s 6s
70% [Working]                                                                                                                                       271 kB/s 6s
                                                                                                                                                               
Get:19 http://archive.ubuntu.com/ubuntu resolute/main amd64 libpsl5t64 amd64 0.21.2-1.1build2 [59.5 kB]

70% [19 libpsl5t64 1130 B/59.5 kB 2%]                                                                                                               271 kB/s 6s
71% [Waiting for headers]                                                                                                                           271 kB/s 6s
                                                                                                                                                               
Get:20 http://archive.ubuntu.com/ubuntu resolute/main amd64 publicsuffix all 20260129.1928-1 [139 kB]

72% [20 publicsuffix 13.9 kB/139 kB 10%]                                                                                                            271 kB/s 6s
74% [Waiting for headers]                                                                                                                           271 kB/s 5s
                                                                                                                                                               
Get:21 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libbrotli1 amd64 1.2.0-3ubuntu0.1 [343 kB]

74% [21 libbrotli1 1128 B/343 kB 0%]                                                                                                                271 kB/s 5s
76% [21 libbrotli1 215 kB/343 kB 63%]                                                                                                               271 kB/s 5s
79% [Working]                                                                                                                                       135 kB/s 9s
                                                                                                                                                               
Get:22 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libsasl2-modules-db amd64 2.1.28+dfsg1-9ubuntu3.1 [18.5 kB]

79% [22 libsasl2-modules-db 2510 B/18.5 kB 14%]                                                                                                     135 kB/s 9s
80% [Waiting for headers]                                                                                                                           135 kB/s 9s
                                                                                                                                                               
Get:23 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libsasl2-2 amd64 2.1.28+dfsg1-9ubuntu3.1 [54.0 kB]

80% [23 libsasl2-2 2510 B/54.0 kB 5%]                                                                                                               135 kB/s 9s
80% [23 libsasl2-2 6770 B/54.0 kB 13%]                                                                                                              135 kB/s 9s
81% [Working]                                                                                                                                       135 kB/s 8s
81% [Waiting for headers]                                                                                                                           135 kB/s 8s
                                                                                                                                                               
Get:24 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libldap-common all 2.6.13+dfsg-0ubuntu0.26.04.1 [25.8 kB]

81% [24 libldap-common 1130 B/25.8 kB 4%]                                                                                                           135 kB/s 8s
82% [Working]                                                                                                                                       135 kB/s 8s
                                                                                                                                                               
Get:25 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libldap2 amd64 2.6.13+dfsg-0ubuntu0.26.04.1 [194 kB]

82% [25 libldap2 1128 B/194 kB 1%]                                                                                                                  135 kB/s 8s
85% [Working]                                                                                                                                       135 kB/s 7s
                                                                                                                                                               
Get:26 http://archive.ubuntu.com/ubuntu resolute/main amd64 librtmp1 amd64 2.4+20151223.gitfa8646d.1-3 [59.0 kB]

85% [26 librtmp1 1130 B/59.0 kB 2%]                                                                                                                 135 kB/s 7s
86% [Working]                                                                                                                                       135 kB/s 6s
                                                                                                                                                               
Get:27 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libssh2-1t64 amd64 1.11.1-1ubuntu0.26.04.4 [138 kB]

86% [27 libssh2-1t64 2508 B/138 kB 2%]                                                                                                              135 kB/s 6s
89% [Working]                                                                                                                                       135 kB/s 5s
                                                                                                                                                               
Get:28 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libcurl4t64 amd64 8.18.0-1ubuntu2.9 [431 kB]

89% [28 libcurl4t64 1128 B/431 kB 0%]                                                                                                               135 kB/s 5s
93% [28 libcurl4t64 388 kB/431 kB 90%]                                                                                                              135 kB/s 2s
95% [Working]                                                                                                                                       135 kB/s 2s
                                                                                                                                                               
Get:29 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 curl amd64 8.18.0-1ubuntu2.9 [272 kB]

95% [29 curl 3908 B/272 kB 1%]                                                                                                                      135 kB/s 2s
99% [Working]                                                                                                                                       135 kB/s 0s
99% [Waiting for headers]                                                                                                                           135 kB/s 0s
                                                                                                                                                               
Get:30 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libsasl2-modules amd64 2.1.28+dfsg1-9ubuntu3.1 [68.6 kB]

99% [30 libsasl2-modules 1129 B/68.6 kB 2%]                                                                                                         135 kB/s 0s
100% [Working]                                                                                                                                      135 kB/s 0s
                                                                                                                                                               
Fetched 6592 kB in 31s (216 kB/s)
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79, <STDIN> line 30.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8, <STDIN> line 30.)
debconf: falling back to frontend: Teletype
Preconfiguring packages ...
Selecting previously unselected package openssl.
(Reading database ... 
(Reading database ... 5%
(Reading database ... 10%
(Reading database ... 15%
(Reading database ... 20%
(Reading database ... 25%
(Reading database ... 30%
(Reading database ... 35%
(Reading database ... 40%
(Reading database ... 45%
(Reading database ... 50%
(Reading database ... 55%
(Reading database ... 60%
(Reading database ... 65%
(Reading database ... 70%
(Reading database ... 75%
(Reading database ... 80%
(Reading database ... 85%
(Reading database ... 90%
(Reading database ... 95%
(Reading database ... 100%
(Reading database ... 7789 files and directories currently installed.)
Preparing to unpack .../00-openssl_3.5.5-1ubuntu3.8_amd64.deb ...
Unpacking openssl (3.5.5-1ubuntu3.8) ...
Selecting previously unselected package ca-certificates.
Preparing to unpack .../01-ca-certificates_20261130ubuntu0.26.04.1_all.deb ...
Unpacking ca-certificates (20261130ubuntu0.26.04.1) ...
Selecting previously unselected package krb5-locales.
Preparing to unpack .../02-krb5-locales_1.22.1-2ubuntu4.4_all.deb ...
Unpacking krb5-locales (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libffi8:amd64.
Preparing to unpack .../03-libffi8_3.5.2-4_amd64.deb ...
Unpacking libffi8:amd64 (3.5.2-4) ...
Selecting previously unselected package libnettle8t64:amd64.
Preparing to unpack .../04-libnettle8t64_3.10.2-1_amd64.deb ...
Unpacking libnettle8t64:amd64 (3.10.2-1) ...
Selecting previously unselected package libhogweed6t64:amd64.
Preparing to unpack .../05-libhogweed6t64_3.10.2-1_amd64.deb ...
Unpacking libhogweed6t64:amd64 (3.10.2-1) ...
Selecting previously unselected package libunistring5:amd64.
Preparing to unpack .../06-libunistring5_1.3-2build1_amd64.deb ...
Unpacking libunistring5:amd64 (1.3-2build1) ...
Selecting previously unselected package libidn2-0:amd64.
Preparing to unpack .../07-libidn2-0_2.3.8-4build1_amd64.deb ...
Unpacking libidn2-0:amd64 (2.3.8-4build1) ...
Selecting previously unselected package libp11-kit0:amd64.
Preparing to unpack .../08-libp11-kit0_0.26.2-2_amd64.deb ...
Unpacking libp11-kit0:amd64 (0.26.2-2) ...
Selecting previously unselected package libtasn1-6:amd64.
Preparing to unpack .../09-libtasn1-6_4.21.0-2_amd64.deb ...
Unpacking libtasn1-6:amd64 (4.21.0-2) ...
Selecting previously unselected package libgnutls30t64:amd64.
Preparing to unpack .../10-libgnutls30t64_3.8.12-2ubuntu1.1_amd64.deb ...
Unpacking libgnutls30t64:amd64 (3.8.12-2ubuntu1.1) ...
Selecting previously unselected package libkrb5support0:amd64.
Preparing to unpack .../11-libkrb5support0_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libkrb5support0:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libk5crypto3:amd64.
Preparing to unpack .../12-libk5crypto3_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libk5crypto3:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libkeyutils1:amd64.
Preparing to unpack .../13-libkeyutils1_1.6.3-6ubuntu3_amd64.deb ...
Unpacking libkeyutils1:amd64 (1.6.3-6ubuntu3) ...
Selecting previously unselected package libkrb5-3:amd64.
Preparing to unpack .../14-libkrb5-3_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libkrb5-3:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libgssapi-krb5-2:amd64.
Preparing to unpack .../15-libgssapi-krb5-2_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libgssapi-krb5-2:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package bash-completion.
Preparing to unpack .../16-bash-completion_1%3a2.16.0-8build1_all.deb ...
Unpacking bash-completion (1:2.16.0-8build1) ...
Selecting previously unselected package libnghttp2-14:amd64.
Preparing to unpack .../17-libnghttp2-14_1.68.0-2ubuntu0.3_amd64.deb ...
Unpacking libnghttp2-14:amd64 (1.68.0-2ubuntu0.3) ...
Selecting previously unselected package libpsl5t64:amd64.
Preparing to unpack .../18-libpsl5t64_0.21.2-1.1build2_amd64.deb ...
Unpacking libpsl5t64:amd64 (0.21.2-1.1build2) ...
Selecting previously unselected package publicsuffix.
Preparing to unpack .../19-publicsuffix_20260129.1928-1_all.deb ...
Unpacking publicsuffix (20260129.1928-1) ...
Selecting previously unselected package libbrotli1:amd64.
Preparing to unpack .../20-libbrotli1_1.2.0-3ubuntu0.1_amd64.deb ...
Unpacking libbrotli1:amd64 (1.2.0-3ubuntu0.1) ...
Selecting previously unselected package libsasl2-modules-db:amd64.
Preparing to unpack .../21-libsasl2-modules-db_2.1.28+dfsg1-9ubuntu3.1_amd64.deb ...
Unpacking libsasl2-modules-db:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Selecting previously unselected package libsasl2-2:amd64.
Preparing to unpack .../22-libsasl2-2_2.1.28+dfsg1-9ubuntu3.1_amd64.deb ...
Unpacking libsasl2-2:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Selecting previously unselected package libldap-common.
Preparing to unpack .../23-libldap-common_2.6.13+dfsg-0ubuntu0.26.04.1_all.deb ...
Unpacking libldap-common (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Selecting previously unselected package libldap2:amd64.
Preparing to unpack .../24-libldap2_2.6.13+dfsg-0ubuntu0.26.04.1_amd64.deb ...
Unpacking libldap2:amd64 (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Selecting previously unselected package librtmp1:amd64.
Preparing to unpack .../25-librtmp1_2.4+20151223.gitfa8646d.1-3_amd64.deb ...
Unpacking librtmp1:amd64 (2.4+20151223.gitfa8646d.1-3) ...
Selecting previously unselected package libssh2-1t64:amd64.
Preparing to unpack .../26-libssh2-1t64_1.11.1-1ubuntu0.26.04.4_amd64.deb ...
Unpacking libssh2-1t64:amd64 (1.11.1-1ubuntu0.26.04.4) ...
Selecting previously unselected package libcurl4t64:amd64.
Preparing to unpack .../27-libcurl4t64_8.18.0-1ubuntu2.9_amd64.deb ...
Unpacking libcurl4t64:amd64 (8.18.0-1ubuntu2.9) ...
Selecting previously unselected package curl.
Preparing to unpack .../28-curl_8.18.0-1ubuntu2.9_amd64.deb ...
Unpacking curl (8.18.0-1ubuntu2.9) ...
Selecting previously unselected package libsasl2-modules:amd64.
Preparing to unpack .../29-libsasl2-modules_2.1.28+dfsg1-9ubuntu3.1_amd64.deb ...
Unpacking libsasl2-modules:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libkeyutils1:amd64 (1.6.3-6ubuntu3) ...
Setting up libbrotli1:amd64 (1.2.0-3ubuntu0.1) ...
Setting up libsasl2-modules:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libnghttp2-14:amd64 (1.68.0-2ubuntu0.3) ...
Setting up krb5-locales (1.22.1-2ubuntu4.4) ...
Setting up libldap-common (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Setting up libkrb5support0:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libsasl2-modules-db:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libnettle8t64:amd64 (3.10.2-1) ...
Setting up bash-completion (1:2.16.0-8build1) ...
Setting up libunistring5:amd64 (1.3-2build1) ...
Setting up libk5crypto3:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libsasl2-2:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libffi8:amd64 (3.5.2-4) ...
Setting up libhogweed6t64:amd64 (3.10.2-1) ...
Setting up libtasn1-6:amd64 (4.21.0-2) ...
Setting up libkrb5-3:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libssh2-1t64:amd64 (1.11.1-1ubuntu0.26.04.4) ...
Setting up openssl (3.5.5-1ubuntu3.8) ...
Setting up publicsuffix (20260129.1928-1) ...
Setting up libldap2:amd64 (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Setting up libidn2-0:amd64 (2.3.8-4build1) ...
Setting up ca-certificates (20261130ubuntu0.26.04.1) ...
debconf: unable to initialize frontend: Dialog
debconf: (No usable dialog-like program is installed, so the dialog based frontend cannot be used. at /usr/share/perl5/Debconf/FrontEnd/Dialog.pm line 79.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)
debconf: falling back to frontend: Teletype
Updating certificates in /etc/ssl/certs...
112 added, 0 removed; done.
Running hooks in /etc/ca-certificates/update.d...
done.
Setting up libp11-kit0:amd64 (0.26.2-2) ...
Setting up libgssapi-krb5-2:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libgnutls30t64:amd64 (3.8.12-2ubuntu1.1) ...
Setting up libpsl5t64:amd64 (0.21.2-1.1build2) ...
Setting up librtmp1:amd64 (2.4+20151223.gitfa8646d.1-3) ...
Setting up libcurl4t64:amd64 (8.18.0-1ubuntu2.9) ...
Setting up curl (8.18.0-1ubuntu2.9) ...
Processing triggers for libc-bin (2.43-2ubuntu2.7) ...
root@5bb800f7cb0a:/# curl --version

curl 8.18.0 (x86_64-pc-linux-gnu) libcurl/8.18.0 OpenSSL/3.5.5 zlib/1.3.1 brotli/1.2.0 zstd/1.5.7 libidn2/2.3.8 libpsl/0.21.2 libssh2/1.11.1 nghttp2/1.68.0 librtmp/2.3 mit-krb5/1.22.1 OpenLDAP/2.6.13
Release-Date: 2026-01-07, security patched: 8.18.0-1ubuntu2.9
Protocols: dict file ftp ftps gopher gophers http https imap imaps ipfs ipns ldap ldaps mqtt pop3 pop3s rtmp rtsp scp sftp smb smbs smtp smtps telnet tftp ws wss
Features: alt-svc AsynchDNS brotli GSS-API HSTS HTTP2 HTTPS-proxy IDN IPv6 Kerberos Largefile libz NTLM PSL SPNEGO SSL threadsafe TLS-SRP UnixSockets zstd
root@5bb800f7cb0a:/# exit

exit
[exit 0]
```

**Recorded without a terminal.** These show the last screen of `apk add` and `apt-get`, which redraw their progress in a terminal. dpkg also redraws its `(Reading database ...` line with carriage returns; only the last state of that line is kept. `ping` and `wget` ran in an Alpine container with IPv6 turned off, as on the simulated host.

## `docker run --rm --sysctl net.ipv6.conf.all.disable_ipv6=1 alpine ping -c 2 localhost`

```text
PING localhost (127.0.0.1): 56 data bytes
64 bytes from 127.0.0.1: seq=0 ttl=64 time=0.455 ms
64 bytes from 127.0.0.1: seq=1 ttl=64 time=0.134 ms

--- localhost ping statistics ---
2 packets transmitted, 2 packets received, 0% packet loss
round-trip min/avg/max = 0.134/0.294/0.455 ms
[exit 0]
```

## `docker run --rm --sysctl net.ipv6.conf.all.disable_ipv6=1 alpine wget localhost`

```text
Connecting to localhost (127.0.0.1:80)
wget: can't connect to remote host (127.0.0.1): Connection refused
[exit 1]
```

## `docker run --rm alpine apk add curl`

```text
(1/9) Installing brotli-libs (1.2.1-r0)
(2/9) Installing c-ares (1.34.9-r0)
(3/9) Installing libunistring (1.4.2-r0)
(4/9) Installing libidn2 (2.3.8-r0)
(5/9) Installing nghttp2-libs (1.71.0-r0)
(6/9) Installing libpsl (0.21.5-r3)
(7/9) Installing zstd-libs (1.6.0-r1)
(8/9) Installing libcurl (8.24.0-r0)
(9/9) Installing curl (8.24.0-r0)
Executing busybox-1.38.0-r9.trigger
OK: 13.1 MiB in 25 packages
[exit 0]
```

## `docker run --rm ubuntu sh -c 'apt-get update && apt-get install -y curl'`

```text
Get:1 http://archive.ubuntu.com/ubuntu resolute InRelease [136 kB]
Get:2 http://security.ubuntu.com/ubuntu resolute-security InRelease [137 kB]
Get:3 http://archive.ubuntu.com/ubuntu resolute-updates InRelease [137 kB]
Get:4 http://archive.ubuntu.com/ubuntu resolute-backports InRelease [137 kB]
Get:5 http://security.ubuntu.com/ubuntu resolute-security/main amd64 Packages [1073 kB]
Get:6 http://archive.ubuntu.com/ubuntu resolute/main amd64 Packages [1874 kB]
Get:7 http://security.ubuntu.com/ubuntu resolute-security/universe amd64 Packages [779 kB]
Get:8 http://archive.ubuntu.com/ubuntu resolute/multiverse amd64 Packages [352 kB]
Get:9 http://archive.ubuntu.com/ubuntu resolute/restricted amd64 Packages [189 kB]
Get:10 http://security.ubuntu.com/ubuntu resolute-security/restricted amd64 Packages [850 kB]
Get:11 http://archive.ubuntu.com/ubuntu resolute/universe amd64 Packages [20.1 MB]
Get:12 http://security.ubuntu.com/ubuntu resolute-security/multiverse amd64 Packages [54.1 kB]
Get:13 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 Packages [1345 kB]
Get:14 http://archive.ubuntu.com/ubuntu resolute-updates/restricted amd64 Packages [977 kB]
Get:15 http://archive.ubuntu.com/ubuntu resolute-updates/multiverse amd64 Packages [40.9 kB]
Get:16 http://archive.ubuntu.com/ubuntu resolute-updates/universe amd64 Packages [1023 kB]
Get:17 http://archive.ubuntu.com/ubuntu resolute-backports/universe amd64 Packages [3308 B]
Fetched 29.2 MB in 40s (729 kB/s)
Reading package lists...
Reading package lists...
Building dependency tree...
Reading state information...
Solving dependencies...
The following additional packages will be installed:
  bash-completion ca-certificates krb5-locales libbrotli1 libcurl4t64 libffi8
  libgnutls30t64 libgssapi-krb5-2 libhogweed6t64 libidn2-0 libk5crypto3
  libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2 libnettle8t64
  libnghttp2-14 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules
  libsasl2-modules-db libssh2-1t64 libtasn1-6 libunistring5 openssl
  publicsuffix
Suggested packages:
  gnutls-bin krb5-doc krb5-user libsasl2-modules-gssapi-mit
  | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp
  libsasl2-modules-sql
The following NEW packages will be installed:
  bash-completion ca-certificates curl krb5-locales libbrotli1 libcurl4t64
  libffi8 libgnutls30t64 libgssapi-krb5-2 libhogweed6t64 libidn2-0
  libk5crypto3 libkeyutils1 libkrb5-3 libkrb5support0 libldap-common libldap2
  libnettle8t64 libnghttp2-14 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2
  libsasl2-modules libsasl2-modules-db libssh2-1t64 libtasn1-6 libunistring5
  openssl publicsuffix
0 upgraded, 30 newly installed, 0 to remove and 26 not upgraded.
Need to get 6592 kB of archives.
After this operation, 20.1 MB of additional disk space will be used.
Get:1 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 openssl amd64 3.5.5-1ubuntu3.8 [1243 kB]
Get:2 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 ca-certificates all 20261130ubuntu0.26.04.1 [131 kB]
Get:3 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 krb5-locales all 1.22.1-2ubuntu4.4 [15.3 kB]
Get:4 http://archive.ubuntu.com/ubuntu resolute/main amd64 libffi8 amd64 3.5.2-4 [26.3 kB]
Get:5 http://archive.ubuntu.com/ubuntu resolute/main amd64 libnettle8t64 amd64 3.10.2-1 [185 kB]
Get:6 http://archive.ubuntu.com/ubuntu resolute/main amd64 libhogweed6t64 amd64 3.10.2-1 [201 kB]
Get:7 http://archive.ubuntu.com/ubuntu resolute/main amd64 libunistring5 amd64 1.3-2build1 [610 kB]
Get:8 http://archive.ubuntu.com/ubuntu resolute/main amd64 libidn2-0 amd64 2.3.8-4build1 [67.6 kB]
Get:9 http://archive.ubuntu.com/ubuntu resolute/main amd64 libp11-kit0 amd64 0.26.2-2 [313 kB]
Get:10 http://archive.ubuntu.com/ubuntu resolute/main amd64 libtasn1-6 amd64 4.21.0-2 [45.3 kB]
Get:11 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libgnutls30t64 amd64 3.8.12-2ubuntu1.1 [1029 kB]
Get:12 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libkrb5support0 amd64 1.22.1-2ubuntu4.4 [35.1 kB]
Get:13 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libk5crypto3 amd64 1.22.1-2ubuntu4.4 [82.0 kB]
Get:14 http://archive.ubuntu.com/ubuntu resolute/main amd64 libkeyutils1 amd64 1.6.3-6ubuntu3 [10.6 kB]
Get:15 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libkrb5-3 amd64 1.22.1-2ubuntu4.4 [361 kB]
Get:16 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libgssapi-krb5-2 amd64 1.22.1-2ubuntu4.4 [147 kB]
Get:17 http://archive.ubuntu.com/ubuntu resolute/main amd64 bash-completion all 1:2.16.0-8build1 [214 kB]
Get:18 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libnghttp2-14 amd64 1.68.0-2ubuntu0.3 [71.2 kB]
Get:19 http://archive.ubuntu.com/ubuntu resolute/main amd64 libpsl5t64 amd64 0.21.2-1.1build2 [59.5 kB]
Get:20 http://archive.ubuntu.com/ubuntu resolute/main amd64 publicsuffix all 20260129.1928-1 [139 kB]
Get:21 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libbrotli1 amd64 1.2.0-3ubuntu0.1 [343 kB]
Get:22 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libsasl2-modules-db amd64 2.1.28+dfsg1-9ubuntu3.1 [18.5 kB]
Get:23 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libsasl2-2 amd64 2.1.28+dfsg1-9ubuntu3.1 [54.0 kB]
Get:24 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libldap-common all 2.6.13+dfsg-0ubuntu0.26.04.1 [25.8 kB]
Get:25 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libldap2 amd64 2.6.13+dfsg-0ubuntu0.26.04.1 [194 kB]
Get:26 http://archive.ubuntu.com/ubuntu resolute/main amd64 librtmp1 amd64 2.4+20151223.gitfa8646d.1-3 [59.0 kB]
Get:27 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libssh2-1t64 amd64 1.11.1-1ubuntu0.26.04.4 [138 kB]
Get:28 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libcurl4t64 amd64 8.18.0-1ubuntu2.9 [431 kB]
Get:29 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 curl amd64 8.18.0-1ubuntu2.9 [272 kB]
Get:30 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libsasl2-modules amd64 2.1.28+dfsg1-9ubuntu3.1 [68.6 kB]
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8, <STDIN> line 30.)
debconf: falling back to frontend: Teletype
debconf: unable to initialize frontend: Teletype
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Noninteractive
Preconfiguring packages ...
Fetched 6592 kB in 28s (232 kB/s)
Selecting previously unselected package openssl.
(Reading database ... 7789 files and directories currently installed.)
Preparing to unpack .../00-openssl_3.5.5-1ubuntu3.8_amd64.deb ...
Unpacking openssl (3.5.5-1ubuntu3.8) ...
Selecting previously unselected package ca-certificates.
Preparing to unpack .../01-ca-certificates_20261130ubuntu0.26.04.1_all.deb ...
Unpacking ca-certificates (20261130ubuntu0.26.04.1) ...
Selecting previously unselected package krb5-locales.
Preparing to unpack .../02-krb5-locales_1.22.1-2ubuntu4.4_all.deb ...
Unpacking krb5-locales (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libffi8:amd64.
Preparing to unpack .../03-libffi8_3.5.2-4_amd64.deb ...
Unpacking libffi8:amd64 (3.5.2-4) ...
Selecting previously unselected package libnettle8t64:amd64.
Preparing to unpack .../04-libnettle8t64_3.10.2-1_amd64.deb ...
Unpacking libnettle8t64:amd64 (3.10.2-1) ...
Selecting previously unselected package libhogweed6t64:amd64.
Preparing to unpack .../05-libhogweed6t64_3.10.2-1_amd64.deb ...
Unpacking libhogweed6t64:amd64 (3.10.2-1) ...
Selecting previously unselected package libunistring5:amd64.
Preparing to unpack .../06-libunistring5_1.3-2build1_amd64.deb ...
Unpacking libunistring5:amd64 (1.3-2build1) ...
Selecting previously unselected package libidn2-0:amd64.
Preparing to unpack .../07-libidn2-0_2.3.8-4build1_amd64.deb ...
Unpacking libidn2-0:amd64 (2.3.8-4build1) ...
Selecting previously unselected package libp11-kit0:amd64.
Preparing to unpack .../08-libp11-kit0_0.26.2-2_amd64.deb ...
Unpacking libp11-kit0:amd64 (0.26.2-2) ...
Selecting previously unselected package libtasn1-6:amd64.
Preparing to unpack .../09-libtasn1-6_4.21.0-2_amd64.deb ...
Unpacking libtasn1-6:amd64 (4.21.0-2) ...
Selecting previously unselected package libgnutls30t64:amd64.
Preparing to unpack .../10-libgnutls30t64_3.8.12-2ubuntu1.1_amd64.deb ...
Unpacking libgnutls30t64:amd64 (3.8.12-2ubuntu1.1) ...
Selecting previously unselected package libkrb5support0:amd64.
Preparing to unpack .../11-libkrb5support0_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libkrb5support0:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libk5crypto3:amd64.
Preparing to unpack .../12-libk5crypto3_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libk5crypto3:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libkeyutils1:amd64.
Preparing to unpack .../13-libkeyutils1_1.6.3-6ubuntu3_amd64.deb ...
Unpacking libkeyutils1:amd64 (1.6.3-6ubuntu3) ...
Selecting previously unselected package libkrb5-3:amd64.
Preparing to unpack .../14-libkrb5-3_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libkrb5-3:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package libgssapi-krb5-2:amd64.
Preparing to unpack .../15-libgssapi-krb5-2_1.22.1-2ubuntu4.4_amd64.deb ...
Unpacking libgssapi-krb5-2:amd64 (1.22.1-2ubuntu4.4) ...
Selecting previously unselected package bash-completion.
Preparing to unpack .../16-bash-completion_1%3a2.16.0-8build1_all.deb ...
Unpacking bash-completion (1:2.16.0-8build1) ...
Selecting previously unselected package libnghttp2-14:amd64.
Preparing to unpack .../17-libnghttp2-14_1.68.0-2ubuntu0.3_amd64.deb ...
Unpacking libnghttp2-14:amd64 (1.68.0-2ubuntu0.3) ...
Selecting previously unselected package libpsl5t64:amd64.
Preparing to unpack .../18-libpsl5t64_0.21.2-1.1build2_amd64.deb ...
Unpacking libpsl5t64:amd64 (0.21.2-1.1build2) ...
Selecting previously unselected package publicsuffix.
Preparing to unpack .../19-publicsuffix_20260129.1928-1_all.deb ...
Unpacking publicsuffix (20260129.1928-1) ...
Selecting previously unselected package libbrotli1:amd64.
Preparing to unpack .../20-libbrotli1_1.2.0-3ubuntu0.1_amd64.deb ...
Unpacking libbrotli1:amd64 (1.2.0-3ubuntu0.1) ...
Selecting previously unselected package libsasl2-modules-db:amd64.
Preparing to unpack .../21-libsasl2-modules-db_2.1.28+dfsg1-9ubuntu3.1_amd64.deb ...
Unpacking libsasl2-modules-db:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Selecting previously unselected package libsasl2-2:amd64.
Preparing to unpack .../22-libsasl2-2_2.1.28+dfsg1-9ubuntu3.1_amd64.deb ...
Unpacking libsasl2-2:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Selecting previously unselected package libldap-common.
Preparing to unpack .../23-libldap-common_2.6.13+dfsg-0ubuntu0.26.04.1_all.deb ...
Unpacking libldap-common (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Selecting previously unselected package libldap2:amd64.
Preparing to unpack .../24-libldap2_2.6.13+dfsg-0ubuntu0.26.04.1_amd64.deb ...
Unpacking libldap2:amd64 (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Selecting previously unselected package librtmp1:amd64.
Preparing to unpack .../25-librtmp1_2.4+20151223.gitfa8646d.1-3_amd64.deb ...
Unpacking librtmp1:amd64 (2.4+20151223.gitfa8646d.1-3) ...
Selecting previously unselected package libssh2-1t64:amd64.
Preparing to unpack .../26-libssh2-1t64_1.11.1-1ubuntu0.26.04.4_amd64.deb ...
Unpacking libssh2-1t64:amd64 (1.11.1-1ubuntu0.26.04.4) ...
Selecting previously unselected package libcurl4t64:amd64.
Preparing to unpack .../27-libcurl4t64_8.18.0-1ubuntu2.9_amd64.deb ...
Unpacking libcurl4t64:amd64 (8.18.0-1ubuntu2.9) ...
Selecting previously unselected package curl.
Preparing to unpack .../28-curl_8.18.0-1ubuntu2.9_amd64.deb ...
Unpacking curl (8.18.0-1ubuntu2.9) ...
Selecting previously unselected package libsasl2-modules:amd64.
Preparing to unpack .../29-libsasl2-modules_2.1.28+dfsg1-9ubuntu3.1_amd64.deb ...
Unpacking libsasl2-modules:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libkeyutils1:amd64 (1.6.3-6ubuntu3) ...
Setting up libbrotli1:amd64 (1.2.0-3ubuntu0.1) ...
Setting up libsasl2-modules:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libnghttp2-14:amd64 (1.68.0-2ubuntu0.3) ...
Setting up krb5-locales (1.22.1-2ubuntu4.4) ...
Setting up libldap-common (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Setting up libkrb5support0:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libsasl2-modules-db:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libnettle8t64:amd64 (3.10.2-1) ...
Setting up bash-completion (1:2.16.0-8build1) ...
Setting up libunistring5:amd64 (1.3-2build1) ...
Setting up libk5crypto3:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libsasl2-2:amd64 (2.1.28+dfsg1-9ubuntu3.1) ...
Setting up libffi8:amd64 (3.5.2-4) ...
Setting up libhogweed6t64:amd64 (3.10.2-1) ...
Setting up libtasn1-6:amd64 (4.21.0-2) ...
Setting up libkrb5-3:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libssh2-1t64:amd64 (1.11.1-1ubuntu0.26.04.4) ...
Setting up openssl (3.5.5-1ubuntu3.8) ...
Setting up publicsuffix (20260129.1928-1) ...
Setting up libldap2:amd64 (2.6.13+dfsg-0ubuntu0.26.04.1) ...
Setting up libidn2-0:amd64 (2.3.8-4build1) ...
Setting up ca-certificates (20261130ubuntu0.26.04.1) ...
debconf: unable to initialize frontend: Dialog
debconf: (TERM is not set, so the dialog frontend is not usable.)
debconf: falling back to frontend: Readline
debconf: unable to initialize frontend: Readline
debconf: (Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)
debconf: falling back to frontend: Teletype
debconf: unable to initialize frontend: Teletype
debconf: (This frontend requires a controlling tty.)
debconf: falling back to frontend: Noninteractive
Updating certificates in /etc/ssl/certs...
112 added, 0 removed; done.
Running hooks in /etc/ca-certificates/update.d...
done.
Setting up libp11-kit0:amd64 (0.26.2-2) ...
Setting up libgssapi-krb5-2:amd64 (1.22.1-2ubuntu4.4) ...
Setting up libgnutls30t64:amd64 (3.8.12-2ubuntu1.1) ...
Setting up libpsl5t64:amd64 (0.21.2-1.1build2) ...
Setting up librtmp1:amd64 (2.4+20151223.gitfa8646d.1-3) ...
Setting up libcurl4t64:amd64 (8.18.0-1ubuntu2.9) ...
Setting up curl (8.18.0-1ubuntu2.9) ...
Processing triggers for libc-bin (2.43-2ubuntu2.7) ...
[exit 0]
```

## Recorded on 28 December 2026: `curl` against nginx

These blocks were recorded at about 20:48 UTC on 28 December 2026, in a second isolated `docker:29.10.2-dind` engine. A tool container `hosttool2` was made from `ubuntu:24.04` with the host network, the name `hull` and `curl` installed, and every `curl` ran in it with `docker exec`, without a terminal. `web` is `nginx:alpine` published on port 8080, `web2` is `nginx` on port 8081, `cache` is `redis:alpine` on 6379 and `pg` is `postgres:17-alpine` on 5432. The last block ran after `docker stop web`.

What to know when reading them:

- Without `-s`, curl draws a progress meter on stderr when its output is not a terminal. Its speeds change on every run. In the bash sessions above, where the output was the terminal, there is no meter.
- `172.18.0.1` is the gateway of that engine's default bridge network. Docker's proxy connects to the container from there, so nginx logs it as the client. The simulated bridge has its own gateway.
- That engine's computer had 2 CPUs, so nginx started 2 workers, and the first one, `30`, answered every request. The `*N` in an error line counts the connections since nginx started.
- The error line of a missing file comes before its access line. In `docker logs --tail 3 web` above, the order of the two streams was mixed.
- After `docker stop web`, curl took 3 ms to fail. In the bash session above it took 0 ms.

## `docker exec hosttool2 curl localhost:8080`

```text
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed

  0     0    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0
  0   896    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0<!DOCTYPE html>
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

100   896  100   896    0     0   8669      0 --:--:-- --:--:-- --:--:--  8615
[exit 0]
```

## `docker exec hosttool2 curl -s localhost:8080`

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

## `docker exec hosttool2 curl -I localhost:8080`

```text
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed

  0     0    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0HTTP/1.1 200 OK
Server: nginx/1.31.11
Date: Mon, 28 Dec 2026 20:48:06 GMT
Content-Type: text/html
Content-Length: 896
Last-Modified: Wed, 02 Dec 2026 18:21:47 GMT
Connection: keep-alive
ETag: "6b1061bb-380"
Accept-Ranges: bytes


  0   896    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0
[exit 0]
```

## `docker exec hosttool2 curl -i localhost:8080/nope`

```text
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed

  0     0    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0
100   154  100   154    0     0   2041      0 --:--:-- --:--:-- --:--:--  2053
HTTP/1.1 404 Not Found
Server: nginx/1.31.11
Date: Mon, 28 Dec 2026 20:48:07 GMT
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
```

## `docker exec hosttool2 curl -s http://localhost:8080/index.html`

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

## `docker exec hosttool2 curl -s 127.0.0.1:8080/50x.html`

```text
<!DOCTYPE html>
<html>
<head>
<title>Error</title>
<style>
html { color-scheme: light dark; }
body { width: 35em; margin: 0 auto;
font-family: Tahoma, Verdana, Arial, sans-serif; }
</style>
</head>
<body>
<h1>An error occurred.</h1>
<p>Sorry, the page you are looking for is currently unavailable.<br/>
Please try again later.</p>
<p>If you are the system administrator of this resource then you should check
the error log for details.</p>
<p><em>Faithfully yours, nginx.</em></p>
</body>
</html>
[exit 0]
```

## `docker exec hosttool2 curl -sI localhost:8080/nope`

```text
HTTP/1.1 404 Not Found
Server: nginx/1.31.11
Date: Mon, 28 Dec 2026 20:48:14 GMT
Content-Type: text/html
Content-Length: 154
Connection: keep-alive

[exit 0]
```

## `docker exec hosttool2 curl -s -o /dev/null -w '%{http_code}' localhost:8080`

```text
200
[exit 0]
```

## `docker logs web`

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
2026/12/28 20:48:02 [notice] 1#1: using the "epoll" event method
2026/12/28 20:48:02 [notice] 1#1: nginx/1.31.11
2026/12/28 20:48:02 [notice] 1#1: built by gcc 15.2.0 (Alpine 15.2.0)
2026/12/28 20:48:02 [notice] 1#1: OS: Linux 6.18.58.1-microsoft-standard-WSL2
2026/12/28 20:48:02 [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1048576:1048576
2026/12/28 20:48:02 [notice] 1#1: start worker processes
2026/12/28 20:48:02 [notice] 1#1: start worker process 30
2026/12/28 20:48:02 [notice] 1#1: start worker process 31
172.18.0.1 - - [28/Dec/2026:20:48:05 +0000] "GET / HTTP/1.1" 200 896 "-" "curl/8.5.0" "-"
172.18.0.1 - - [28/Dec/2026:20:48:05 +0000] "GET / HTTP/1.1" 200 896 "-" "curl/8.5.0" "-"
172.18.0.1 - - [28/Dec/2026:20:48:06 +0000] "HEAD / HTTP/1.1" 200 0 "-" "curl/8.5.0" "-"
2026/12/28 20:48:07 [error] 30#30: *4 open() "/usr/share/nginx/html/nope" failed (2: No such file or directory), client: 172.18.0.1, server: localhost, request: "GET /nope HTTP/1.1", host: "localhost:8080"
172.18.0.1 - - [28/Dec/2026:20:48:07 +0000] "GET /nope HTTP/1.1" 404 154 "-" "curl/8.5.0" "-"
172.18.0.1 - - [28/Dec/2026:20:48:08 +0000] "GET /index.html HTTP/1.1" 200 896 "-" "curl/8.5.0" "-"
172.18.0.1 - - [28/Dec/2026:20:48:12 +0000] "GET /50x.html HTTP/1.1" 200 497 "-" "curl/8.5.0" "-"
2026/12/28 20:48:14 [error] 30#30: *7 open() "/usr/share/nginx/html/nope" failed (2: No such file or directory), client: 172.18.0.1, server: localhost, request: "HEAD /nope HTTP/1.1", host: "localhost:8080"
172.18.0.1 - - [28/Dec/2026:20:48:14 +0000] "HEAD /nope HTTP/1.1" 404 0 "-" "curl/8.5.0" "-"
172.18.0.1 - - [28/Dec/2026:20:48:15 +0000] "GET / HTTP/1.1" 200 896 "-" "curl/8.5.0" "-"
[exit 0]
```

## `docker top web`

```text
PID                 USER                TIME                COMMAND
13236               root                0:00                nginx: master process nginx -g daemon off;
13295               101                 0:00                nginx: worker process
13296               101                 0:00                nginx: worker process
[exit 0]
```

## `docker exec hosttool2 curl -I localhost:8081`

```text
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed

  0     0    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0HTTP/1.1 200 OK
Server: nginx/1.31.11
Date: Mon, 28 Dec 2026 20:48:20 GMT
Content-Type: text/html
Content-Length: 896
Last-Modified: Wed, 02 Dec 2026 17:52:24 GMT
Connection: keep-alive
ETag: "6b105ad8-380"
Accept-Ranges: bytes


  0   896    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0
[exit 0]
```

## `docker exec hosttool2 curl -s localhost:8081/nope`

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

## `docker logs --tail 2 web2`

```text
2026/12/28 20:48:21 [error] 29#29: *2 open() "/usr/share/nginx/html/nope" failed (2: No such file or directory), client: 172.18.0.1, server: localhost, request: "GET /nope HTTP/1.1", host: "localhost:8081"
172.18.0.1 - - [28/Dec/2026:20:48:21 +0000] "GET /nope HTTP/1.1" 404 154 "-" "curl/8.5.0" "-"
[exit 0]
```

## `docker exec hosttool2 curl localhost:6379`

```text
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed

  0     0    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0
  0     0    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0
curl: (52) Empty reply from server
[exit 52]
```

## `docker logs --tail 2 cache`

```text
1:M 28 Dec 2026 20:48:37.201 # Event loop cycle off-CPU (starvation): took 27784us, 27657us off-CPU, 0 commands, 1 involuntary / 0 voluntary context switches
1:M 28 Dec 2026 20:48:40.815 # Possible SECURITY ATTACK detected. It looks like somebody is sending POST or Host: commands to Redis. This is likely due to an attacker attempting to use Cross Protocol Scripting to compromise your Redis instance. Connection from 172.18.0.1:39846 aborted.
[exit 0]
```

## `docker exec hosttool2 curl localhost:5432`

```text
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed

  0     0    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0
  0     0    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0
curl: (56) Recv failure: Connection reset by peer
[exit 56]
```

## `docker exec hosttool2 curl https://localhost:8080`

```text
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed

  0     0    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0
  0     0    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0
curl: (35) OpenSSL/3.0.13: error:0A00010B:SSL routines::wrong version number
[exit 35]
```

## `docker exec hosttool2 curl -s -X POST localhost:8080`

```text
<html>
<head><title>405 Not Allowed</title></head>
<body>
<center><h1>405 Not Allowed</h1></center>
<hr><center>nginx/1.31.11</center>
</body>
</html>
[exit 0]
```

## `docker exec hosttool2 curl -v localhost:8080`

```text
* Host localhost:8080 was resolved.
* IPv6: ::1
* IPv4: 127.0.0.1
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed

  0     0    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0*   Trying [::1]:8080...
* Connected to localhost (::1) port 8080
> GET / HTTP/1.1
> Host: localhost:8080
> User-Agent: curl/8.5.0
> Accept: */*
>
< HTTP/1.1 200 OK
< Server: nginx/1.31.11
< Date: Mon, 28 Dec 2026 20:48:49 GMT
< Content-Type: text/html
< Content-Length: 896
< Last-Modified: Wed, 02 Dec 2026 18:21:47 GMT
< Connection: keep-alive
< ETag: "6b1061bb-380"
< Accept-Ranges: bytes
<

  0   896    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0{ [896 bytes data]

100   896  100   896    0     0  72970      0 --:--:-- --:--:-- --:--:-- 68923
* Connection #0 to host localhost left intact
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

## `docker exec hosttool2 curl localhost:8080`

```text
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed

  0     0    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0
  0     0    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0
curl: (7) Failed to connect to localhost port 8080 after 3 ms: Couldn't connect to server
[exit 7]
```

## Recorded on 28 December 2026: `history` in bash

Recorded at about 21:02 UTC on 28 December 2026, in the same engine as the `curl` blocks above. Each block made a new user `student` in a fresh `ubuntu:24.04` container and ran `bash -i` as that user, reading the typed lines from its input instead of a terminal. The first block pulled `ubuntu:24.04` into that engine.

- The second block typed `pwd`, `pwd`, ` echo hidden` (with a space first), `ls`, `history`, `history 2`, `history -c`, `history`, `history x` and `history 1 2`, and threw bash's messages away. `ls` printed nothing, because the new home folder is empty. After `history -c` only the next line was left.
- The third block typed the lines of a file `hist-input`: `history x`, `echo $?`, `history 1 2`, `echo $?`, `history -z`, `echo $?`, `history 0`, `echo $?`, `history -3` and `echo $?`. `tail -n +3` drops the two lines bash prints when it has no terminal. A line after a prompt is the typed line, which bash shows because it reads its input itself.

## `docker run --rm -i --name hull-hist-capture --hostname hull ubuntu:24.04 bash -c "useradd -m -s /bin/bash student; grep -n HIST /home/student/.bashrc"`

```text
Unable to find image 'ubuntu:24.04' locally
24.04: Pulling from library/ubuntu
973cd1c1109b: Pulling fs layer
88657e69aee8: Download complete
973cd1c1109b: Download complete
973cd1c1109b: Pull complete
Digest: sha256:541f4bc68ba6724c7bbf055e3f8e9fd1be134f690a5521a22e7904249ed82f09
Status: Downloaded newer image for ubuntu:24.04
13:HISTCONTROL=ignoreboth
18:# for setting history length see HISTSIZE and HISTFILESIZE in bash(1)
19:HISTSIZE=1000
20:HISTFILESIZE=2000
[exit 0]
```

## `docker run --rm -i --name hull-hist-capture --hostname hull ubuntu:24.04 bash -c "useradd -m -s /bin/bash student; su - student -c 'printf \"pwd\\npwd\\n echo hidden\\nls\\nhistory\\nhistory 2\\nhistory -c\\nhistory\\nhistory x\\nhistory 1 2\\n\" | bash -i 2>/dev/null'"`

```text
/home/student
/home/student
hidden
    1  pwd
    2  ls
    3  history
    3  history
    4  history 2
    1  history
[exit 1]
```

## `docker run --rm -i --name hull-hist-capture --hostname hull ubuntu:24.04 bash -c "useradd -m -s /bin/bash student; cat > /tmp/in; chmod 644 /tmp/in; su - student -c 'bash -i < /tmp/in 2>&1 | tail -n +3'" < hist-input`

```text
student@hull:~$ history x
bash: history: x: numeric argument required
student@hull:~$ echo $?
1
student@hull:~$ history 1 2
bash: history: too many arguments
student@hull:~$ echo $?
1
student@hull:~$ history -z
bash: history: -z: invalid option
history: usage: history [-c] [-d offset] [n] or history -anrw [filename] or history -ps arg [arg...]
student@hull:~$ echo $?
2
student@hull:~$ history 0
student@hull:~$ echo $?
0
student@hull:~$ history -3
bash: history: -3: invalid option
history: usage: history [-c] [-d offset] [n] or history -anrw [filename] or history -ps arg [arg...]
student@hull:~$ echo $?
2
student@hull:~$ exit
[exit 0]
```

## Writing where bash cannot open the file

Recorded on 31 December 2026 from GNU bash 5.2.26(1)-release (x86_64-pc-msys), the bash of Git for Windows, not from the Ubuntu container above. Ubuntu 24.04 has bash 5.2 too, and bash writes these messages by itself. `notes` is a folder and `list.txt` a file, in the folder where the lines were typed.

## `bash --norc -i`

```text
bash-5.2$ echo hi > nofolder/list.txt
bash: nofolder/list.txt: No such file or directory
bash-5.2$ echo "exit $?"
exit 1
bash-5.2$ echo hi > notes
bash: notes: Is a directory
bash-5.2$ echo "exit $?"
exit 1
bash-5.2$ echo hi >> nofolder/list.txt
bash: nofolder/list.txt: No such file or directory
bash-5.2$ echo hi > list.txt/x
bash: list.txt/x: Not a directory
bash-5.2$ echo hi > nofolder/list.txt && echo no
bash: nofolder/list.txt: No such file or directory
bash-5.2$ echo a | cat > nofolder/a; echo "exit $?"
bash: nofolder/a: No such file or directory
exit 1
[exit 0]
```
