# Real output: Files inside each catalogue image

Recorded from Docker client and engine 29.10.2 (build 57d3ebd), running in an isolated `docker:29.10.2-dind` container. Each block ran this script inside a new container of the image, as root, with the image's own entrypoint replaced by `sh`:

```sh
DIRS="/ /etc /etc/skel /tmp /root /home /var /usr /usr/local/bin /usr/share/nginx/html /etc/nginx /etc/nginx/conf.d /docker-entrypoint.d /data /var/lib/postgresql"
FILES="/etc/skel/.bashrc /etc/skel/.profile /etc/skel/.bash_logout /etc/os-release /usr/lib/os-release /etc/alpine-release /etc/debian_version /etc/issue /etc/motd /etc/passwd /etc/group /usr/share/nginx/html/index.html /usr/share/nginx/html/50x.html /etc/nginx/nginx.conf /etc/nginx/conf.d/default.conf"
describe() {
  case "$1" in /etc/hostname|/etc/hosts|/etc/resolv.conf|/.dockerenv) return ;; esac
  target=""; [ -L "$1" ] && target=$(readlink "$1")
  printf 'entry|%s|%s|%s\n' "$1" "$(stat -c '%A|%U|%G|%s|%Y|%h' "$1")" "$target"
}
for d in $DIRS; do
  [ -d "$d" ] || continue
  describe "$d"
  prefix="$d"; [ "$d" = / ] && prefix=""
  for f in "$prefix"/* "$prefix"/.[!.]*; do
    [ -e "$f" ] || [ -L "$f" ] || continue
    describe "$f"
  done
done
for f in $FILES; do
  [ -f "$f" ] || continue
  printf 'content|%s|%s\n' "$f" "$(base64 "$f" | tr -d '\n')"
done
```

So the lines read:

- `entry|path|mode|owner|group|size in bytes|change time in seconds since 1970|link count|target of a symbolic link`
- `content|path|the file in base64`

This is data for the simulator's catalogue, not something a student types. `/etc/hostname`, `/etc/hosts`, `/etc/resolv.conf` and `/.dockerenv` are left out because Docker writes them for each container. `/dev`, `/proc` and `/sys` are what a running container sees. `/in` is the folder the recording mounted to bring in the script, so it is not part of the image and the catalogue leaves it out. A directory shows link count 1 where the container's writable layer had touched it, as overlay file systems report.

## `docker run --rm -v /capture/inputs:/in:ro --entrypoint sh alpine:latest /in/list-files.sh`

```text
entry|/|drwxr-xr-x|root|root|4096|1798407880|1|
entry|/bin|drwxr-xr-x|root|root|4096|1797335056|2|
entry|/dev|drwxr-xr-x|root|root|340|1798407880|5|
entry|/etc|drwxr-xr-x|root|root|4096|1798407879|1|
entry|/home|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/in|drwxr-xr-x|root|root|4096|1798407677|2|
entry|/lib|drwxr-xr-x|root|root|4096|1797335055|6|
entry|/media|drwxr-xr-x|root|root|4096|1797335055|5|
entry|/mnt|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/opt|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/proc|dr-xr-xr-x|root|root|0|1798407880|182|
entry|/root|drwx------|root|root|4096|1797335055|2|
entry|/run|drwxr-xr-x|root|root|4096|1797335055|3|
entry|/sbin|drwxr-xr-x|root|root|4096|1797335056|2|
entry|/srv|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/sys|dr-xr-xr-x|root|root|0|1798407880|12|
entry|/tmp|drwxrwxrwt|root|root|4096|1797335055|2|
entry|/usr|drwxr-xr-x|root|root|4096|1797335055|7|
entry|/var|drwxr-xr-x|root|root|4096|1797335055|11|
entry|/etc|drwxr-xr-x|root|root|4096|1798407879|1|
entry|/etc/alpine-release|-rw-r--r--|root|root|7|1797334965|1|
entry|/etc/apk|drwxr-xr-x|root|root|4096|1797335056|4|
entry|/etc/busybox-paths.d|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/crontabs|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/fstab|-rw-r--r--|root|root|89|1795976648|1|
entry|/etc/group|-rw-r--r--|root|root|523|1795976648|1|
entry|/etc/inittab|-rw-r--r--|root|root|570|1795976648|1|
entry|/etc/issue|-rw-r--r--|root|root|51|1797334965|1|
entry|/etc/logrotate.d|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/modprobe.d|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/modules|-rw-r--r--|root|root|15|1795976648|1|
entry|/etc/modules-load.d|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/motd|-rw-r--r--|root|root|284|1795976648|1|
entry|/etc/mtab|lrwxrwxrwx|root|root|12|1798407879|1|/proc/mounts
entry|/etc/network|drwxr-xr-x|root|root|4096|1797335055|8|
entry|/etc/nsswitch.conf|-rw-r--r--|root|root|205|1795976648|1|
entry|/etc/opt|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/os-release|lrwxrwxrwx|root|root|21|1797335055|1|../usr/lib/os-release
entry|/etc/passwd|-rw-r--r--|root|root|702|1795976648|1|
entry|/etc/periodic|drwxr-xr-x|root|root|4096|1797335055|7|
entry|/etc/profile|-rw-r--r--|root|root|547|1795976648|1|
entry|/etc/profile.d|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/protocols|-rw-r--r--|root|root|3144|1795976648|1|
entry|/etc/secfixes.d|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/securetty|-rw-r--r--|root|root|156|1796118733|1|
entry|/etc/services|-rw-r--r--|root|root|12813|1795976648|1|
entry|/etc/shadow|-rw-r-----|root|shadow|260|1797335056|1|
entry|/etc/shells|-rw-r--r--|root|root|38|1795976648|1|
entry|/etc/ssl|drwxr-xr-x|root|root|4096|1797335055|4|
entry|/etc/ssl1.1|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/sysctl.conf|-rw-r--r--|root|root|53|1795976648|1|
entry|/etc/sysctl.d|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/udhcpc|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/tmp|drwxrwxrwt|root|root|4096|1797335055|2|
entry|/root|drwx------|root|root|4096|1797335055|2|
entry|/home|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/var|drwxr-xr-x|root|root|4096|1797335055|11|
entry|/var/cache|drwxr-xr-x|root|root|4096|1797335055|4|
entry|/var/empty|dr-xr-xr-x|root|root|4096|1797335055|2|
entry|/var/lib|drwxr-xr-x|root|root|4096|1797335055|3|
entry|/var/local|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/var/lock|lrwxrwxrwx|root|root|11|1797335055|1|../run/lock
entry|/var/log|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/var/mail|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/var/opt|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/var/run|lrwxrwxrwx|root|root|6|1797335055|1|../run
entry|/var/spool|drwxr-xr-x|root|root|4096|1797335055|3|
entry|/var/tmp|drwxrwxrwt|root|root|4096|1797335055|2|
entry|/usr|drwxr-xr-x|root|root|4096|1797335055|7|
entry|/usr/bin|drwxr-xr-x|root|root|4096|1797335056|2|
entry|/usr/lib|drwxr-xr-x|root|root|4096|1797335055|6|
entry|/usr/local|drwxr-xr-x|root|root|4096|1797335055|5|
entry|/usr/sbin|drwxr-xr-x|root|root|4096|1797335056|2|
entry|/usr/share|drwxr-xr-x|root|root|4096|1797335055|5|
entry|/usr/local/bin|drwxr-xr-x|root|root|4096|1797335055|2|
content|/etc/os-release|TkFNRT0iQWxwaW5lIExpbnV4IgpJRD1hbHBpbmUKVkVSU0lPTl9JRD0zLjI1LjEKUFJFVFRZX05BTUU9IkFscGluZSBMaW51eCB2My4yNSIKSE9NRV9VUkw9Imh0dHBzOi8vYWxwaW5lbGludXgub3JnLyIKQlVHX1JFUE9SVF9VUkw9Imh0dHBzOi8vZ2l0bGFiLmFscGluZWxpbnV4Lm9yZy9hbHBpbmUvYXBvcnRzLy0vaXNzdWVzIgo=
content|/usr/lib/os-release|TkFNRT0iQWxwaW5lIExpbnV4IgpJRD1hbHBpbmUKVkVSU0lPTl9JRD0zLjI1LjEKUFJFVFRZX05BTUU9IkFscGluZSBMaW51eCB2My4yNSIKSE9NRV9VUkw9Imh0dHBzOi8vYWxwaW5lbGludXgub3JnLyIKQlVHX1JFUE9SVF9VUkw9Imh0dHBzOi8vZ2l0bGFiLmFscGluZWxpbnV4Lm9yZy9hbHBpbmUvYXBvcnRzLy0vaXNzdWVzIgo=
content|/etc/alpine-release|My4yNS4xCg==
content|/etc/issue|V2VsY29tZSB0byBBbHBpbmUgTGludXggMy4yNQpLZXJuZWwgXHIgb24gXG0gKFxsKQoK
content|/etc/motd|V2VsY29tZSB0byBBbHBpbmUhCgpUaGUgQWxwaW5lIFdpa2kgY29udGFpbnMgYSBsYXJnZSBhbW91bnQgb2YgaG93LXRvIGd1aWRlcyBhbmQgZ2VuZXJhbAppbmZvcm1hdGlvbiBhYm91dCBhZG1pbmlzdHJhdGluZyBBbHBpbmUgc3lzdGVtcy4KU2VlIDxodHRwczovL3dpa2kuYWxwaW5lbGludXgub3JnLz4uCgpZb3UgY2FuIHNldHVwIHRoZSBzeXN0ZW0gd2l0aCB0aGUgY29tbWFuZDogc2V0dXAtYWxwaW5lCgpZb3UgbWF5IGNoYW5nZSB0aGlzIG1lc3NhZ2UgYnkgZWRpdGluZyAvZXRjL21vdGQuCgo=
content|/etc/passwd|cm9vdDp4OjA6MDpyb290Oi9yb290Oi9iaW4vc2gKYmluOng6MToxOmJpbjovYmluOi9zYmluL25vbG9naW4KZGFlbW9uOng6MjoyOmRhZW1vbjovc2Jpbjovc2Jpbi9ub2xvZ2luCmxwOng6NDo3OmxwOi92YXIvc3Bvb2wvbHBkOi9zYmluL25vbG9naW4Kc3luYzp4OjU6MDpzeW5jOi9zYmluOi9iaW4vc3luYwpzaHV0ZG93bjp4OjY6MDpzaHV0ZG93bjovc2Jpbjovc2Jpbi9zaHV0ZG93bgpoYWx0Ong6NzowOmhhbHQ6L3NiaW46L3NiaW4vaGFsdAptYWlsOng6ODoxMjptYWlsOi92YXIvbWFpbDovc2Jpbi9ub2xvZ2luCm5ld3M6eDo5OjEzOm5ld3M6L3Vzci9saWIvbmV3czovc2Jpbi9ub2xvZ2luCnV1Y3A6eDoxMDoxNDp1dWNwOi92YXIvc3Bvb2wvdXVjcHB1YmxpYzovc2Jpbi9ub2xvZ2luCmNyb246eDoxNjoxNjpjcm9uOi92YXIvc3Bvb2wvY3Jvbjovc2Jpbi9ub2xvZ2luCmZ0cDp4OjIxOjIxOjovdmFyL2xpYi9mdHA6L3NiaW4vbm9sb2dpbgpzc2hkOng6MjI6MjI6c3NoZDovZGV2L251bGw6L3NiaW4vbm9sb2dpbgpnYW1lczp4OjM1OjM1OmdhbWVzOi91c3IvZ2FtZXM6L3NiaW4vbm9sb2dpbgpudHA6eDoxMjM6MTIzOk5UUDovdmFyL2VtcHR5Oi9zYmluL25vbG9naW4KZ3Vlc3Q6eDo0MDU6MTAwOmd1ZXN0Oi9kZXYvbnVsbDovc2Jpbi9ub2xvZ2luCm5vYm9keTp4OjY1NTM0OjY1NTM0Om5vYm9keTovOi9zYmluL25vbG9naW4K
content|/etc/group|cm9vdDp4OjA6cm9vdApiaW46eDoxOnJvb3QsYmluLGRhZW1vbgpkYWVtb246eDoyOnJvb3QsYmluLGRhZW1vbgpzeXM6eDozOnJvb3QsYmluCmFkbTp4OjQ6cm9vdCxkYWVtb24KdHR5Ong6NToKZGlzazp4OjY6cm9vdApscDp4Ojc6bHAKa21lbTp4Ojk6CndoZWVsOng6MTA6cm9vdApmbG9wcHk6eDoxMTpyb290Cm1haWw6eDoxMjptYWlsCm5ld3M6eDoxMzpuZXdzCnV1Y3A6eDoxNDp1dWNwCmNyb246eDoxNjpjcm9uCmF1ZGlvOng6MTg6CmNkcm9tOng6MTk6CmRpYWxvdXQ6eDoyMDpyb290CmZ0cDp4OjIxOgpzc2hkOng6MjI6CmlucHV0Ong6MjM6CnRhcGU6eDoyNjpyb290CnZpZGVvOng6Mjc6cm9vdApuZXRkZXY6eDoyODoKcmVuZGVyOng6Mjk6Cmt2bTp4OjM0Omt2bQpnYW1lczp4OjM1OgpzaGFkb3c6eDo0MjoKd3d3LWRhdGE6eDo4MjoKdXNlcnM6eDoxMDA6Z2FtZXMKbnRwOng6MTIzOgphYnVpbGQ6eDozMDA6CnV0bXA6eDo0MDY6CnBpbmc6eDo5OTk6Cm5vZ3JvdXA6eDo2NTUzMzoKbm9ib2R5Ong6NjU1MzQ6Cg==
[exit 0]
```

## `docker run --rm -v /capture/inputs:/in:ro --entrypoint sh alpine:3.24 /in/list-files.sh`

```text
entry|/|drwxr-xr-x|root|root|4096|1798407883|1|
entry|/bin|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/dev|drwxr-xr-x|root|root|340|1798407883|5|
entry|/etc|drwxr-xr-x|root|root|4096|1798407882|1|
entry|/home|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/in|drwxr-xr-x|root|root|4096|1798407677|2|
entry|/lib|drwxr-xr-x|root|root|4096|1793870342|6|
entry|/media|drwxr-xr-x|root|root|4096|1793870342|5|
entry|/mnt|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/opt|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/proc|dr-xr-xr-x|root|root|0|1798407883|182|
entry|/root|drwx------|root|root|4096|1793870342|2|
entry|/run|drwxr-xr-x|root|root|4096|1793870342|3|
entry|/sbin|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/srv|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/sys|dr-xr-xr-x|root|root|0|1798407883|12|
entry|/tmp|drwxrwxrwt|root|root|4096|1793870342|2|
entry|/usr|drwxr-xr-x|root|root|4096|1793870342|7|
entry|/var|drwxr-xr-x|root|root|4096|1793870342|11|
entry|/etc|drwxr-xr-x|root|root|4096|1798407882|1|
entry|/etc/alpine-release|-rw-r--r--|root|root|7|1793870222|1|
entry|/etc/apk|drwxr-xr-x|root|root|4096|1793870342|4|
entry|/etc/busybox-paths.d|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/etc/crontabs|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/etc/fstab|-rw-r--r--|root|root|89|1774381254|1|
entry|/etc/group|-rw-r--r--|root|root|510|1774381254|1|
entry|/etc/inittab|-rw-r--r--|root|root|570|1774381254|1|
entry|/etc/issue|-rw-r--r--|root|root|51|1793870222|1|
entry|/etc/logrotate.d|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/etc/modprobe.d|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/etc/modules|-rw-r--r--|root|root|15|1774381254|1|
entry|/etc/modules-load.d|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/etc/motd|-rw-r--r--|root|root|284|1774381254|1|
entry|/etc/mtab|lrwxrwxrwx|root|root|12|1798407882|1|/proc/mounts
entry|/etc/network|drwxr-xr-x|root|root|4096|1793870342|8|
entry|/etc/nsswitch.conf|-rw-r--r--|root|root|205|1774381254|1|
entry|/etc/opt|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/etc/os-release|lrwxrwxrwx|root|root|21|1793870342|1|../usr/lib/os-release
entry|/etc/passwd|-rw-r--r--|root|root|702|1774381254|1|
entry|/etc/periodic|drwxr-xr-x|root|root|4096|1793870342|7|
entry|/etc/profile|-rw-r--r--|root|root|547|1774381254|1|
entry|/etc/profile.d|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/etc/protocols|-rw-r--r--|root|root|3144|1774381254|1|
entry|/etc/secfixes.d|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/etc/securetty|-rw-r--r--|root|root|156|1768059508|1|
entry|/etc/services|-rw-r--r--|root|root|12813|1774381254|1|
entry|/etc/shadow|-rw-r-----|root|shadow|260|1793870342|1|
entry|/etc/shells|-rw-r--r--|root|root|38|1774381254|1|
entry|/etc/ssl|drwxr-xr-x|root|root|4096|1793870342|4|
entry|/etc/ssl1.1|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/etc/sysctl.conf|-rw-r--r--|root|root|53|1774381254|1|
entry|/etc/sysctl.d|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/etc/udhcpc|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/tmp|drwxrwxrwt|root|root|4096|1793870342|2|
entry|/root|drwx------|root|root|4096|1793870342|2|
entry|/home|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/var|drwxr-xr-x|root|root|4096|1793870342|11|
entry|/var/cache|drwxr-xr-x|root|root|4096|1793870342|4|
entry|/var/empty|dr-xr-xr-x|root|root|4096|1793870342|2|
entry|/var/lib|drwxr-xr-x|root|root|4096|1793870342|3|
entry|/var/local|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/var/lock|lrwxrwxrwx|root|root|11|1793870342|1|../run/lock
entry|/var/log|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/var/mail|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/var/opt|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/var/run|lrwxrwxrwx|root|root|6|1793870342|1|../run
entry|/var/spool|drwxr-xr-x|root|root|4096|1793870342|3|
entry|/var/tmp|drwxrwxrwt|root|root|4096|1793870342|2|
entry|/usr|drwxr-xr-x|root|root|4096|1793870342|7|
entry|/usr/bin|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/usr/lib|drwxr-xr-x|root|root|4096|1793870342|6|
entry|/usr/local|drwxr-xr-x|root|root|4096|1793870342|5|
entry|/usr/sbin|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/usr/share|drwxr-xr-x|root|root|4096|1793870342|5|
entry|/usr/local/bin|drwxr-xr-x|root|root|4096|1793870342|2|
content|/etc/os-release|TkFNRT0iQWxwaW5lIExpbnV4IgpJRD1hbHBpbmUKVkVSU0lPTl9JRD0zLjI0LjQKUFJFVFRZX05BTUU9IkFscGluZSBMaW51eCB2My4yNCIKSE9NRV9VUkw9Imh0dHBzOi8vYWxwaW5lbGludXgub3JnLyIKQlVHX1JFUE9SVF9VUkw9Imh0dHBzOi8vZ2l0bGFiLmFscGluZWxpbnV4Lm9yZy9hbHBpbmUvYXBvcnRzLy0vaXNzdWVzIgo=
content|/usr/lib/os-release|TkFNRT0iQWxwaW5lIExpbnV4IgpJRD1hbHBpbmUKVkVSU0lPTl9JRD0zLjI0LjQKUFJFVFRZX05BTUU9IkFscGluZSBMaW51eCB2My4yNCIKSE9NRV9VUkw9Imh0dHBzOi8vYWxwaW5lbGludXgub3JnLyIKQlVHX1JFUE9SVF9VUkw9Imh0dHBzOi8vZ2l0bGFiLmFscGluZWxpbnV4Lm9yZy9hbHBpbmUvYXBvcnRzLy0vaXNzdWVzIgo=
content|/etc/alpine-release|My4yNC40Cg==
content|/etc/issue|V2VsY29tZSB0byBBbHBpbmUgTGludXggMy4yNApLZXJuZWwgXHIgb24gXG0gKFxsKQoK
content|/etc/motd|V2VsY29tZSB0byBBbHBpbmUhCgpUaGUgQWxwaW5lIFdpa2kgY29udGFpbnMgYSBsYXJnZSBhbW91bnQgb2YgaG93LXRvIGd1aWRlcyBhbmQgZ2VuZXJhbAppbmZvcm1hdGlvbiBhYm91dCBhZG1pbmlzdHJhdGluZyBBbHBpbmUgc3lzdGVtcy4KU2VlIDxodHRwczovL3dpa2kuYWxwaW5lbGludXgub3JnLz4uCgpZb3UgY2FuIHNldHVwIHRoZSBzeXN0ZW0gd2l0aCB0aGUgY29tbWFuZDogc2V0dXAtYWxwaW5lCgpZb3UgbWF5IGNoYW5nZSB0aGlzIG1lc3NhZ2UgYnkgZWRpdGluZyAvZXRjL21vdGQuCgo=
content|/etc/passwd|cm9vdDp4OjA6MDpyb290Oi9yb290Oi9iaW4vc2gKYmluOng6MToxOmJpbjovYmluOi9zYmluL25vbG9naW4KZGFlbW9uOng6MjoyOmRhZW1vbjovc2Jpbjovc2Jpbi9ub2xvZ2luCmxwOng6NDo3OmxwOi92YXIvc3Bvb2wvbHBkOi9zYmluL25vbG9naW4Kc3luYzp4OjU6MDpzeW5jOi9zYmluOi9iaW4vc3luYwpzaHV0ZG93bjp4OjY6MDpzaHV0ZG93bjovc2Jpbjovc2Jpbi9zaHV0ZG93bgpoYWx0Ong6NzowOmhhbHQ6L3NiaW46L3NiaW4vaGFsdAptYWlsOng6ODoxMjptYWlsOi92YXIvbWFpbDovc2Jpbi9ub2xvZ2luCm5ld3M6eDo5OjEzOm5ld3M6L3Vzci9saWIvbmV3czovc2Jpbi9ub2xvZ2luCnV1Y3A6eDoxMDoxNDp1dWNwOi92YXIvc3Bvb2wvdXVjcHB1YmxpYzovc2Jpbi9ub2xvZ2luCmNyb246eDoxNjoxNjpjcm9uOi92YXIvc3Bvb2wvY3Jvbjovc2Jpbi9ub2xvZ2luCmZ0cDp4OjIxOjIxOjovdmFyL2xpYi9mdHA6L3NiaW4vbm9sb2dpbgpzc2hkOng6MjI6MjI6c3NoZDovZGV2L251bGw6L3NiaW4vbm9sb2dpbgpnYW1lczp4OjM1OjM1OmdhbWVzOi91c3IvZ2FtZXM6L3NiaW4vbm9sb2dpbgpudHA6eDoxMjM6MTIzOk5UUDovdmFyL2VtcHR5Oi9zYmluL25vbG9naW4KZ3Vlc3Q6eDo0MDU6MTAwOmd1ZXN0Oi9kZXYvbnVsbDovc2Jpbi9ub2xvZ2luCm5vYm9keTp4OjY1NTM0OjY1NTM0Om5vYm9keTovOi9zYmluL25vbG9naW4K
content|/etc/group|cm9vdDp4OjA6cm9vdApiaW46eDoxOnJvb3QsYmluLGRhZW1vbgpkYWVtb246eDoyOnJvb3QsYmluLGRhZW1vbgpzeXM6eDozOnJvb3QsYmluCmFkbTp4OjQ6cm9vdCxkYWVtb24KdHR5Ong6NToKZGlzazp4OjY6cm9vdApscDp4Ojc6bHAKa21lbTp4Ojk6CndoZWVsOng6MTA6cm9vdApmbG9wcHk6eDoxMTpyb290Cm1haWw6eDoxMjptYWlsCm5ld3M6eDoxMzpuZXdzCnV1Y3A6eDoxNDp1dWNwCmNyb246eDoxNjpjcm9uCmF1ZGlvOng6MTg6CmNkcm9tOng6MTk6CmRpYWxvdXQ6eDoyMDpyb290CmZ0cDp4OjIxOgpzc2hkOng6MjI6CmlucHV0Ong6MjM6CnRhcGU6eDoyNjpyb290CnZpZGVvOng6Mjc6cm9vdApuZXRkZXY6eDoyODoKa3ZtOng6MzQ6a3ZtCmdhbWVzOng6MzU6CnNoYWRvdzp4OjQyOgp3d3ctZGF0YTp4OjgyOgp1c2Vyczp4OjEwMDpnYW1lcwpudHA6eDoxMjM6CmFidWlsZDp4OjMwMDoKdXRtcDp4OjQwNjoKcGluZzp4Ojk5OToKbm9ncm91cDp4OjY1NTMzOgpub2JvZHk6eDo2NTUzNDoK
[exit 0]
```

## `docker run --rm -v /capture/inputs:/in:ro --entrypoint sh ubuntu:latest /in/list-files.sh`

```text
entry|/|drwxr-xr-x|root|root|4096|1798407886|1|
entry|/bin|lrwxrwxrwx|root|root|7|1776674791|1|usr/bin
entry|/boot|drwxr-xr-x|root|root|4096|1776674791|2|
entry|/dev|drwxr-xr-x|root|root|340|1798407886|5|
entry|/etc|drwxr-xr-x|root|root|4096|1798407885|1|
entry|/home|drwxr-xr-x|root|root|4096|1795448915|3|
entry|/in|drwxr-xr-x|root|root|4096|1798407677|2|
entry|/lib|lrwxrwxrwx|root|root|7|1776674791|1|usr/lib
entry|/lib64|lrwxrwxrwx|root|root|9|1776674791|1|usr/lib64
entry|/media|drwxr-xr-x|root|root|4096|1795448859|2|
entry|/mnt|drwxr-xr-x|root|root|4096|1795448859|2|
entry|/opt|drwxr-xr-x|root|root|4096|1795448859|2|
entry|/proc|dr-xr-xr-x|root|root|0|1798407886|182|
entry|/root|drwx------|root|root|4096|1795448915|2|
entry|/run|drwxr-xr-x|root|root|4096|1795448915|4|
entry|/sbin|lrwxrwxrwx|root|root|8|1776674791|1|usr/sbin
entry|/srv|drwxr-xr-x|root|root|4096|1795448859|2|
entry|/sys|dr-xr-xr-x|root|root|0|1798407886|12|
entry|/tmp|drwxrwxrwt|root|root|4096|1795448896|2|
entry|/usr|drwxr-xr-x|root|root|4096|1795448846|12|
entry|/var|drwxr-xr-x|root|root|4096|1795448916|11|
entry|/.rock|drwxr-xr-x|root|root|4096|1795448920|2|
entry|/etc|drwxr-xr-x|root|root|4096|1798407885|1|
entry|/etc/alternatives|drwxr-xr-x|root|root|4096|1795448915|2|
entry|/etc/apt|drwxr-xr-x|root|root|4096|1795448915|8|
entry|/etc/bash.bashrc|-rw-r--r--|root|root|2553|1770984968|1|
entry|/etc/bindresvport.blacklist|-rw-r--r--|root|root|367|1773155024|1|
entry|/etc/cloud|drwxr-xr-x|root|root|4096|1795448915|2|
entry|/etc/cron.d|drwxr-xr-x|root|root|4096|1795448915|2|
entry|/etc/cron.daily|drwxr-xr-x|root|root|4096|1795448915|2|
entry|/etc/debconf.conf|-rw-r--r--|root|root|2967|1771264112|1|
entry|/etc/debian_version|-rw-r--r--|root|root|10|1776674791|1|
entry|/etc/default|drwxr-xr-x|root|root|4096|1795448915|2|
entry|/etc/dpkg|drwxr-xr-x|root|root|4096|1795448915|4|
entry|/etc/e2scrub.conf|-rw-r--r--|root|root|685|1770985020|1|
entry|/etc/environment|-rw-r--r--|root|root|106|1795448867|1|
entry|/etc/fstab|-rw-r--r--|root|root|37|1795448858|1|
entry|/etc/gai.conf|-rw-r--r--|root|root|2584|1769201640|1|
entry|/etc/group|-rw-r--r--|root|root|503|1795448912|1|
entry|/etc/group-|-rw-r--r--|root|root|434|1795448867|1|
entry|/etc/gshadow|-rw-r-----|root|shadow|429|1795448912|1|
entry|/etc/gshadow-|-rw-r-----|root|shadow|364|1795448867|1|
entry|/etc/host.conf|-rw-r--r--|root|root|92|1776674791|1|
entry|/etc/init.d|drwxr-xr-x|root|root|4096|1795448915|2|
entry|/etc/issue|-rw-r--r--|root|root|26|1792139870|1|
entry|/etc/issue.net|-rw-r--r--|root|root|19|1792139870|1|
entry|/etc/kernel|drwxr-xr-x|root|root|4096|1795448915|3|
entry|/etc/ld.so.cache|-rw-r--r--|root|root|4679|1795448908|1|
entry|/etc/ld.so.conf|-rw-r--r--|root|root|34|1773155024|1|
entry|/etc/ld.so.conf.d|drwxr-xr-x|root|root|4096|1795448915|2|
entry|/etc/legal|-rw-r--r--|root|root|267|1776674791|1|
entry|/etc/libaudit.conf|-rw-r--r--|root|root|191|1774005434|1|
entry|/etc/login.defs|-rw-r--r--|root|root|5939|1770065124|1|
entry|/etc/logrotate.d|drwxr-xr-x|root|root|4096|1795448915|2|
entry|/etc/lsb-release|-rw-r--r--|root|root|107|1792139870|1|
entry|/etc/machine-id|-rw-r--r--|root|root|0|1795448912|1|
entry|/etc/mke2fs.conf|-rw-r--r--|root|root|775|1770985020|1|
entry|/etc/mtab|lrwxrwxrwx|root|root|12|1798407885|1|/proc/mounts
entry|/etc/networks|-rw-r--r--|root|root|91|1776674791|1|
entry|/etc/nsswitch.conf|-rw-r--r--|root|root|494|1773155024|1|
entry|/etc/opt|drwxr-xr-x|root|root|4096|1795448859|2|
entry|/etc/os-release|lrwxrwxrwx|root|root|21|1792139870|1|../usr/lib/os-release
entry|/etc/pam.conf|-rw-r--r--|root|root|552|1751560396|1|
entry|/etc/pam.d|drwxr-xr-x|root|root|4096|1795448915|2|
entry|/etc/passwd|-rw-r--r--|root|root|888|1795448912|1|
entry|/etc/passwd-|-rw-r--r--|root|root|839|1795448867|1|
entry|/etc/profile|-rw-r--r--|root|root|641|1776674791|1|
entry|/etc/profile.d|drwxr-xr-x|root|root|4096|1795448915|2|
entry|/etc/rc0.d|drwxr-xr-x|root|root|4096|1755283604|2|
entry|/etc/rc1.d|drwxr-xr-x|root|root|4096|1755283604|2|
entry|/etc/rc2.d|drwxr-xr-x|root|root|4096|1755283604|2|
entry|/etc/rc3.d|drwxr-xr-x|root|root|4096|1755283604|2|
entry|/etc/rc4.d|drwxr-xr-x|root|root|4096|1755283604|2|
entry|/etc/rc5.d|drwxr-xr-x|root|root|4096|1755283604|2|
entry|/etc/rc6.d|drwxr-xr-x|root|root|4096|1755283604|2|
entry|/etc/rcS.d|drwxr-xr-x|root|root|4096|1795448915|2|
entry|/etc/rmt|lrwxrwxrwx|root|root|13|1784555102|1|/usr/sbin/rmt
entry|/etc/security|drwxr-xr-x|root|root|4096|1795448915|4|
entry|/etc/selinux|drwxr-xr-x|root|root|4096|1795448915|2|
entry|/etc/shadow|-rw-r-----|root|shadow|502|1795448912|1|
entry|/etc/shadow-|-rw-r-----|root|shadow|474|1795448867|1|
entry|/etc/shells|-rw-r--r--|root|root|118|1795448872|1|
entry|/etc/skel|drwxr-xr-x|root|root|4096|1795448915|2|
entry|/etc/subgid|-rw-r--r--|root|root|20|1795448912|1|
entry|/etc/subgid-|-rw-r--r--|root|root|0|1795448859|1|
entry|/etc/subuid|-rw-r--r--|root|root|20|1795448912|1|
entry|/etc/subuid-|-rw-r--r--|root|root|0|1795448859|1|
entry|/etc/sysctl.d|drwxr-xr-x|root|root|4096|1795448915|2|
entry|/etc/systemd|drwxr-xr-x|root|root|4096|1795448915|4|
entry|/etc/terminfo|drwxr-xr-x|root|root|4096|1795448915|2|
entry|/etc/update-motd.d|drwxr-xr-x|root|root|4096|1795448915|2|
entry|/etc/xattr.conf|-rw-r--r--|root|root|681|1771161961|1|
entry|/etc/.pwd.lock|-rw-------|root|root|0|1795448867|1|
entry|/etc/skel|drwxr-xr-x|root|root|4096|1795448915|2|
entry|/etc/skel/.bash_logout|-rw-r--r--|root|root|220|1770984968|1|
entry|/etc/skel/.bashrc|-rw-r--r--|root|root|3771|1770984968|1|
entry|/etc/skel/.profile|-rw-r--r--|root|root|807|1770984968|1|
entry|/tmp|drwxrwxrwt|root|root|4096|1795448896|2|
entry|/root|drwx------|root|root|4096|1795448915|2|
entry|/root/.bashrc|-rw-r--r--|root|root|3106|1776674791|1|
entry|/root/.profile|-rw-r--r--|root|root|132|1776674791|1|
entry|/home|drwxr-xr-x|root|root|4096|1795448915|3|
entry|/home/ubuntu|drwxr-x---|ubuntu|ubuntu|4096|1795448915|2|
entry|/var|drwxr-xr-x|root|root|4096|1795448916|11|
entry|/var/backups|drwxr-xr-x|root|root|4096|1776674791|2|
entry|/var/cache|drwxr-xr-x|root|root|4096|1795448915|5|
entry|/var/lib|drwxr-xr-x|root|root|4096|1795448918|8|
entry|/var/local|drwxr-xr-x|root|root|4096|1776674791|2|
entry|/var/lock|lrwxrwxrwx|root|root|9|1795448859|1|/run/lock
entry|/var/log|drwxr-xr-x|root|root|4096|1795448916|3|
entry|/var/mail|drwxrwsr-x|root|mail|4096|1795448859|2|
entry|/var/opt|drwxr-xr-x|root|root|4096|1795448859|2|
entry|/var/run|lrwxrwxrwx|root|root|4|1795448859|1|/run
entry|/var/spool|drwxr-xr-x|root|root|4096|1795448916|2|
entry|/var/tmp|drwxrwxrwt|root|root|4096|1776674791|2|
entry|/usr|drwxr-xr-x|root|root|4096|1795448846|12|
entry|/usr/bin|drwxr-xr-x|root|root|12288|1795448918|2|
entry|/usr/games|drwxr-xr-x|root|root|4096|1776674791|2|
entry|/usr/include|drwxr-xr-x|root|root|4096|1776674791|2|
entry|/usr/lib|drwxr-xr-x|root|root|4096|1795448915|14|
entry|/usr/lib64|drwxr-xr-x|root|root|4096|1795448915|2|
entry|/usr/libexec|drwxr-xr-x|root|root|4096|1795448915|7|
entry|/usr/local|drwxr-xr-x|root|root|4096|1795448915|11|
entry|/usr/sbin|drwxr-xr-x|root|root|4096|1795448915|2|
entry|/usr/share|drwxr-xr-x|root|root|4096|1795448915|37|
entry|/usr/src|drwxr-xr-x|root|root|4096|1776674791|2|
entry|/usr/local/bin|drwxr-xr-x|root|root|4096|1795448859|2|
content|/etc/skel/.bashrc|IyB+Ly5iYXNocmM6IGV4ZWN1dGVkIGJ5IGJhc2goMSkgZm9yIG5vbi1sb2dpbiBzaGVsbHMuCiMgc2VlIC91c3Ivc2hhcmUvZG9jL2Jhc2gvZXhhbXBsZXMvc3RhcnR1cC1maWxlcyAoaW4gdGhlIHBhY2thZ2UgYmFzaC1kb2MpCiMgZm9yIGV4YW1wbGVzCgojIElmIG5vdCBydW5uaW5nIGludGVyYWN0aXZlbHksIGRvbid0IGRvIGFueXRoaW5nCmNhc2UgJC0gaW4KICAgICppKikgOzsKICAgICAgKikgcmV0dXJuOzsKZXNhYwoKIyBkb24ndCBwdXQgZHVwbGljYXRlIGxpbmVzIG9yIGxpbmVzIHN0YXJ0aW5nIHdpdGggc3BhY2UgaW4gdGhlIGhpc3RvcnkuCiMgU2VlIGJhc2goMSkgZm9yIG1vcmUgb3B0aW9ucwpISVNUQ09OVFJPTD1pZ25vcmVib3RoCgojIGFwcGVuZCB0byB0aGUgaGlzdG9yeSBmaWxlLCBkb24ndCBvdmVyd3JpdGUgaXQKc2hvcHQgLXMgaGlzdGFwcGVuZAoKIyBmb3Igc2V0dGluZyBoaXN0b3J5IGxlbmd0aCBzZWUgSElTVFNJWkUgYW5kIEhJU1RGSUxFU0laRSBpbiBiYXNoKDEpCkhJU1RTSVpFPTEwMDAKSElTVEZJTEVTSVpFPTIwMDAKCiMgY2hlY2sgdGhlIHdpbmRvdyBzaXplIGFmdGVyIGVhY2ggY29tbWFuZCBhbmQsIGlmIG5lY2Vzc2FyeSwKIyB1cGRhdGUgdGhlIHZhbHVlcyBvZiBMSU5FUyBhbmQgQ09MVU1OUy4Kc2hvcHQgLXMgY2hlY2t3aW5zaXplCgojIElmIHNldCwgdGhlIHBhdHRlcm4gIioqIiB1c2VkIGluIGEgcGF0aG5hbWUgZXhwYW5zaW9uIGNvbnRleHQgd2lsbAojIG1hdGNoIGFsbCBmaWxlcyBhbmQgemVybyBvciBtb3JlIGRpcmVjdG9yaWVzIGFuZCBzdWJkaXJlY3Rvcmllcy4KI3Nob3B0IC1zIGdsb2JzdGFyCgojIG1ha2UgbGVzcyBtb3JlIGZyaWVuZGx5IGZvciBub24tdGV4dCBpbnB1dCBmaWxlcywgc2VlIGxlc3NwaXBlKDEpClsgLXggL3Vzci9iaW4vbGVzc3BpcGUgXSAmJiBldmFsICIkKFNIRUxMPS9iaW4vc2ggbGVzc3BpcGUpIgoKIyBzZXQgdmFyaWFibGUgaWRlbnRpZnlpbmcgdGhlIGNocm9vdCB5b3Ugd29yayBpbiAodXNlZCBpbiB0aGUgcHJvbXB0IGJlbG93KQppZiBbIC16ICIke2RlYmlhbl9jaHJvb3Q6LX0iIF0gJiYgWyAtciAvZXRjL2RlYmlhbl9jaHJvb3QgXTsgdGhlbgogICAgZGViaWFuX2Nocm9vdD0kKGNhdCAvZXRjL2RlYmlhbl9jaHJvb3QpCmZpCgojIHNldCBhIGZhbmN5IHByb21wdCAobm9uLWNvbG9yLCB1bmxlc3Mgd2Uga25vdyB3ZSAid2FudCIgY29sb3IpCmNhc2UgIiRURVJNIiBpbgogICAgeHRlcm0tY29sb3J8Ki0yNTZjb2xvcikgY29sb3JfcHJvbXB0PXllczs7CmVzYWMKCiMgdW5jb21tZW50IGZvciBhIGNvbG9yZWQgcHJvbXB0LCBpZiB0aGUgdGVybWluYWwgaGFzIHRoZSBjYXBhYmlsaXR5OyB0dXJuZWQKIyBvZmYgYnkgZGVmYXVsdCB0byBub3QgZGlzdHJhY3QgdGhlIHVzZXI6IHRoZSBmb2N1cyBpbiBhIHRlcm1pbmFsIHdpbmRvdwojIHNob3VsZCBiZSBvbiB0aGUgb3V0cHV0IG9mIGNvbW1hbmRzLCBub3Qgb24gdGhlIHByb21wdAojZm9yY2VfY29sb3JfcHJvbXB0PXllcwoKaWYgWyAtbiAiJGZvcmNlX2NvbG9yX3Byb21wdCIgXTsgdGhlbgogICAgaWYgWyAteCAvdXNyL2Jpbi90cHV0IF0gJiYgdHB1dCBzZXRhZiAxID4mL2Rldi9udWxsOyB0aGVuCgkjIFdlIGhhdmUgY29sb3Igc3VwcG9ydDsgYXNzdW1lIGl0J3MgY29tcGxpYW50IHdpdGggRWNtYS00OAoJIyAoSVNPL0lFQy02NDI5KS4gKExhY2sgb2Ygc3VjaCBzdXBwb3J0IGlzIGV4dHJlbWVseSByYXJlLCBhbmQgc3VjaAoJIyBhIGNhc2Ugd291bGQgdGVuZCB0byBzdXBwb3J0IHNldGYgcmF0aGVyIHRoYW4gc2V0YWYuKQoJY29sb3JfcHJvbXB0PXllcwogICAgZWxzZQoJY29sb3JfcHJvbXB0PQogICAgZmkKZmkKCmlmIFsgIiRjb2xvcl9wcm9tcHQiID0geWVzIF07IHRoZW4KICAgIFBTMT0nJHtkZWJpYW5fY2hyb290OisoJGRlYmlhbl9jaHJvb3QpfVxbXDAzM1swMTszMm1cXVx1QFxoXFtcMDMzWzAwbVxdOlxbXDAzM1swMTszNG1cXVx3XFtcMDMzWzAwbVxdXCQgJwplbHNlCiAgICBQUzE9JyR7ZGViaWFuX2Nocm9vdDorKCRkZWJpYW5fY2hyb290KX1cdUBcaDpcd1wkICcKZmkKdW5zZXQgY29sb3JfcHJvbXB0IGZvcmNlX2NvbG9yX3Byb21wdAoKIyBJZiB0aGlzIGlzIGFuIHh0ZXJtIHNldCB0aGUgdGl0bGUgdG8gdXNlckBob3N0OmRpcgpjYXNlICIkVEVSTSIgaW4KeHRlcm0qfHJ4dnQqKQogICAgUFMxPSJcW1xlXTA7JHtkZWJpYW5fY2hyb290OisoJGRlYmlhbl9jaHJvb3QpfVx1QFxoOiBcd1xhXF0kUFMxIgogICAgOzsKKikKICAgIDs7CmVzYWMKCiMgZW5hYmxlIGNvbG9yIHN1cHBvcnQgb2YgbHMgYW5kIGFsc28gYWRkIGhhbmR5IGFsaWFzZXMKaWYgWyAteCAvdXNyL2Jpbi9kaXJjb2xvcnMgXTsgdGhlbgogICAgdGVzdCAtciB+Ly5kaXJjb2xvcnMgJiYgZXZhbCAiJChkaXJjb2xvcnMgLWIgfi8uZGlyY29sb3JzKSIgfHwgZXZhbCAiJChkaXJjb2xvcnMgLWIpIgogICAgYWxpYXMgbHM9J2xzIC0tY29sb3I9YXV0bycKICAgICNhbGlhcyBkaXI9J2RpciAtLWNvbG9yPWF1dG8nCiAgICAjYWxpYXMgdmRpcj0ndmRpciAtLWNvbG9yPWF1dG8nCgogICAgYWxpYXMgZ3JlcD0nZ3JlcCAtLWNvbG9yPWF1dG8nCiAgICBhbGlhcyBmZ3JlcD0nZmdyZXAgLS1jb2xvcj1hdXRvJwogICAgYWxpYXMgZWdyZXA9J2VncmVwIC0tY29sb3I9YXV0bycKZmkKCiMgY29sb3JlZCBHQ0Mgd2FybmluZ3MgYW5kIGVycm9ycwojZXhwb3J0IEdDQ19DT0xPUlM9J2Vycm9yPTAxOzMxOndhcm5pbmc9MDE7MzU6bm90ZT0wMTszNjpjYXJldD0wMTszMjpsb2N1cz0wMTpxdW90ZT0wMScKCiMgc29tZSBtb3JlIGxzIGFsaWFzZXMKYWxpYXMgbGw9J2xzIC1hbEYnCmFsaWFzIGxhPSdscyAtQScKYWxpYXMgbD0nbHMgLUNGJwoKIyBBZGQgYW4gImFsZXJ0IiBhbGlhcyBmb3IgbG9uZyBydW5uaW5nIGNvbW1hbmRzLiAgVXNlIGxpa2Ugc286CiMgICBzbGVlcCAxMDsgYWxlcnQKYWxpYXMgYWxlcnQ9J25vdGlmeS1zZW5kIC0tdXJnZW5jeT1sb3cgLWkgIiQoWyAkPyA9IDAgXSAmJiBlY2hvIHRlcm1pbmFsIHx8IGVjaG8gZXJyb3IpIiAiJChoaXN0b3J5fHRhaWwgLW4xfHNlZCAtZSAnXCcncy9eXHMqWzAtOV1cK1xzKi8vO3MvWzsmfF1ccyphbGVydCQvLydcJycpIicKCiMgQWxpYXMgZGVmaW5pdGlvbnMuCiMgWW91IG1heSB3YW50IHRvIHB1dCBhbGwgeW91ciBhZGRpdGlvbnMgaW50byBhIHNlcGFyYXRlIGZpbGUgbGlrZQojIH4vLmJhc2hfYWxpYXNlcywgaW5zdGVhZCBvZiBhZGRpbmcgdGhlbSBoZXJlIGRpcmVjdGx5LgojIFNlZSAvdXNyL3NoYXJlL2RvYy9iYXNoLWRvYy9leGFtcGxlcyBpbiB0aGUgYmFzaC1kb2MgcGFja2FnZS4KCmlmIFsgLWYgfi8uYmFzaF9hbGlhc2VzIF07IHRoZW4KICAgIC4gfi8uYmFzaF9hbGlhc2VzCmZpCgojIGVuYWJsZSBwcm9ncmFtbWFibGUgY29tcGxldGlvbiBmZWF0dXJlcyAoeW91IGRvbid0IG5lZWQgdG8gZW5hYmxlCiMgdGhpcywgaWYgaXQncyBhbHJlYWR5IGVuYWJsZWQgaW4gL2V0Yy9iYXNoLmJhc2hyYyBhbmQgL2V0Yy9wcm9maWxlCiMgc291cmNlcyAvZXRjL2Jhc2guYmFzaHJjKS4KaWYgISBzaG9wdCAtb3EgcG9zaXg7IHRoZW4KICBpZiBbIC1mIC91c3Ivc2hhcmUvYmFzaC1jb21wbGV0aW9uL2Jhc2hfY29tcGxldGlvbiBdOyB0aGVuCiAgICAuIC91c3Ivc2hhcmUvYmFzaC1jb21wbGV0aW9uL2Jhc2hfY29tcGxldGlvbgogIGVsaWYgWyAtZiAvZXRjL2Jhc2hfY29tcGxldGlvbiBdOyB0aGVuCiAgICAuIC9ldGMvYmFzaF9jb21wbGV0aW9uCiAgZmkKZmkK
content|/etc/skel/.profile|IyB+Ly5wcm9maWxlOiBleGVjdXRlZCBieSB0aGUgY29tbWFuZCBpbnRlcnByZXRlciBmb3IgbG9naW4gc2hlbGxzLgojIFRoaXMgZmlsZSBpcyBub3QgcmVhZCBieSBiYXNoKDEpLCBpZiB+Ly5iYXNoX3Byb2ZpbGUgb3Igfi8uYmFzaF9sb2dpbgojIGV4aXN0cy4KIyBzZWUgL3Vzci9zaGFyZS9kb2MvYmFzaC9leGFtcGxlcy9zdGFydHVwLWZpbGVzIGZvciBleGFtcGxlcy4KIyB0aGUgZmlsZXMgYXJlIGxvY2F0ZWQgaW4gdGhlIGJhc2gtZG9jIHBhY2thZ2UuCgojIHRoZSBkZWZhdWx0IHVtYXNrIGlzIHNldCBpbiAvZXRjL3Byb2ZpbGU7IGZvciBzZXR0aW5nIHRoZSB1bWFzawojIGZvciBzc2ggbG9naW5zLCBpbnN0YWxsIGFuZCBjb25maWd1cmUgdGhlIGxpYnBhbS11bWFzayBwYWNrYWdlLgojdW1hc2sgMDIyCgojIGlmIHJ1bm5pbmcgYmFzaAppZiBbIC1uICIkQkFTSF9WRVJTSU9OIiBdOyB0aGVuCiAgICAjIGluY2x1ZGUgLmJhc2hyYyBpZiBpdCBleGlzdHMKICAgIGlmIFsgLWYgIiRIT01FLy5iYXNocmMiIF07IHRoZW4KCS4gIiRIT01FLy5iYXNocmMiCiAgICBmaQpmaQoKIyBzZXQgUEFUSCBzbyBpdCBpbmNsdWRlcyB1c2VyJ3MgcHJpdmF0ZSBiaW4gaWYgaXQgZXhpc3RzCmlmIFsgLWQgIiRIT01FL2JpbiIgXSA7IHRoZW4KICAgIFBBVEg9IiRIT01FL2JpbjokUEFUSCIKZmkKCiMgc2V0IFBBVEggc28gaXQgaW5jbHVkZXMgdXNlcidzIHByaXZhdGUgYmluIGlmIGl0IGV4aXN0cwppZiBbIC1kICIkSE9NRS8ubG9jYWwvYmluIiBdIDsgdGhlbgogICAgUEFUSD0iJEhPTUUvLmxvY2FsL2JpbjokUEFUSCIKZmkK
content|/etc/skel/.bash_logout|IyB+Ly5iYXNoX2xvZ291dDogZXhlY3V0ZWQgYnkgYmFzaCgxKSB3aGVuIGxvZ2luIHNoZWxsIGV4aXRzLgoKIyB3aGVuIGxlYXZpbmcgdGhlIGNvbnNvbGUgY2xlYXIgdGhlIHNjcmVlbiB0byBpbmNyZWFzZSBwcml2YWN5CgppZiBbICIkU0hMVkwiID0gMSBdOyB0aGVuCiAgICBbIC14IC91c3IvYmluL2NsZWFyX2NvbnNvbGUgXSAmJiAvdXNyL2Jpbi9jbGVhcl9jb25zb2xlIC1xCmZpCg==
content|/etc/os-release|UFJFVFRZX05BTUU9IlVidW50dSAyNi4wNC4xIExUUyIKTkFNRT0iVWJ1bnR1IgpWRVJTSU9OX0lEPSIyNi4wNCIKVkVSU0lPTj0iMjYuMDQuMSBMVFMgKFJlc29sdXRlIFJhY2Nvb24pIgpWRVJTSU9OX0NPREVOQU1FPXJlc29sdXRlCklEPXVidW50dQpJRF9MSUtFPWRlYmlhbgpIT01FX1VSTD0iaHR0cHM6Ly93d3cudWJ1bnR1LmNvbS8iClNVUFBPUlRfVVJMPSJodHRwczovL2hlbHAudWJ1bnR1LmNvbS8iCkJVR19SRVBPUlRfVVJMPSJodHRwczovL2J1Z3MubGF1bmNocGFkLm5ldC91YnVudHUvIgpQUklWQUNZX1BPTElDWV9VUkw9Imh0dHBzOi8vd3d3LnVidW50dS5jb20vbGVnYWwvdGVybXMtYW5kLXBvbGljaWVzL3ByaXZhY3ktcG9saWN5IgpVQlVOVFVfQ09ERU5BTUU9cmVzb2x1dGUKTE9HTz11YnVudHUtbG9nbwo=
content|/usr/lib/os-release|UFJFVFRZX05BTUU9IlVidW50dSAyNi4wNC4xIExUUyIKTkFNRT0iVWJ1bnR1IgpWRVJTSU9OX0lEPSIyNi4wNCIKVkVSU0lPTj0iMjYuMDQuMSBMVFMgKFJlc29sdXRlIFJhY2Nvb24pIgpWRVJTSU9OX0NPREVOQU1FPXJlc29sdXRlCklEPXVidW50dQpJRF9MSUtFPWRlYmlhbgpIT01FX1VSTD0iaHR0cHM6Ly93d3cudWJ1bnR1LmNvbS8iClNVUFBPUlRfVVJMPSJodHRwczovL2hlbHAudWJ1bnR1LmNvbS8iCkJVR19SRVBPUlRfVVJMPSJodHRwczovL2J1Z3MubGF1bmNocGFkLm5ldC91YnVudHUvIgpQUklWQUNZX1BPTElDWV9VUkw9Imh0dHBzOi8vd3d3LnVidW50dS5jb20vbGVnYWwvdGVybXMtYW5kLXBvbGljaWVzL3ByaXZhY3ktcG9saWN5IgpVQlVOVFVfQ09ERU5BTUU9cmVzb2x1dGUKTE9HTz11YnVudHUtbG9nbwo=
content|/etc/debian_version|Zm9ya3kvc2lkCg==
content|/etc/issue|VWJ1bnR1IDI2LjA0LjEgTFRTIFxuIFxsCgo=
content|/etc/passwd|cm9vdDp4OjA6MDpyb290Oi9yb290Oi9iaW4vYmFzaApkYWVtb246eDoxOjE6ZGFlbW9uOi91c3Ivc2JpbjovdXNyL3NiaW4vbm9sb2dpbgpiaW46eDoyOjI6YmluOi9iaW46L3Vzci9zYmluL25vbG9naW4Kc3lzOng6MzozOnN5czovZGV2Oi91c3Ivc2Jpbi9ub2xvZ2luCnN5bmM6eDo0OjY1NTM0OnN5bmM6L2JpbjovYmluL3N5bmMKZ2FtZXM6eDo1OjYwOmdhbWVzOi91c3IvZ2FtZXM6L3Vzci9zYmluL25vbG9naW4KbWFuOng6NjoxMjptYW46L3Zhci9jYWNoZS9tYW46L3Vzci9zYmluL25vbG9naW4KbHA6eDo3Ojc6bHA6L3Zhci9zcG9vbC9scGQ6L3Vzci9zYmluL25vbG9naW4KbWFpbDp4Ojg6ODptYWlsOi92YXIvbWFpbDovdXNyL3NiaW4vbm9sb2dpbgpuZXdzOng6OTo5Om5ld3M6L3Zhci9zcG9vbC9uZXdzOi91c3Ivc2Jpbi9ub2xvZ2luCnV1Y3A6eDoxMDoxMDp1dWNwOi92YXIvc3Bvb2wvdXVjcDovdXNyL3NiaW4vbm9sb2dpbgpwcm94eTp4OjEzOjEzOnByb3h5Oi9iaW46L3Vzci9zYmluL25vbG9naW4Kd3d3LWRhdGE6eDozMzozMzp3d3ctZGF0YTovdmFyL3d3dzovdXNyL3NiaW4vbm9sb2dpbgpiYWNrdXA6eDozNDozNDpiYWNrdXA6L3Zhci9iYWNrdXBzOi91c3Ivc2Jpbi9ub2xvZ2luCmxpc3Q6eDozODozODpNYWlsaW5nIExpc3QgTWFuYWdlcjovdmFyL2xpc3Q6L3Vzci9zYmluL25vbG9naW4KaXJjOng6Mzk6Mzk6aXJjZDovcnVuL2lyY2Q6L3Vzci9zYmluL25vbG9naW4KX2FwdDp4OjQyOjY1NTM0Ojovbm9uZXhpc3RlbnQ6L3Vzci9zYmluL25vbG9naW4Kbm9ib2R5Ong6NjU1MzQ6NjU1MzQ6bm9ib2R5Oi9ub25leGlzdGVudDovdXNyL3NiaW4vbm9sb2dpbgp1YnVudHU6eDoxMDAwOjEwMDA6VWJ1bnR1Oi9ob21lL3VidW50dTovYmluL2Jhc2gK
content|/etc/group|cm9vdDp4OjA6CmRhZW1vbjp4OjE6CmJpbjp4OjI6CnN5czp4OjM6CmFkbTp4OjQ6dWJ1bnR1CnR0eTp4OjU6CmRpc2s6eDo2OgpscDp4Ojc6Cm1haWw6eDo4OgpuZXdzOng6OToKdXVjcDp4OjEwOgptYW46eDoxMjoKcHJveHk6eDoxMzoKa21lbTp4OjE1OgpkaWFsb3V0Ong6MjA6dWJ1bnR1CmZheDp4OjIxOgp2b2ljZTp4OjIyOgpjZHJvbTp4OjI0OnVidW50dQpmbG9wcHk6eDoyNTp1YnVudHUKdGFwZTp4OjI2OgpzdWRvOng6Mjc6dWJ1bnR1CmF1ZGlvOng6Mjk6dWJ1bnR1CmRpcDp4OjMwOnVidW50dQp3d3ctZGF0YTp4OjMzOgpiYWNrdXA6eDozNDoKb3BlcmF0b3I6eDozNzoKbGlzdDp4OjM4OgppcmM6eDozOToKc3JjOng6NDA6CnNoYWRvdzp4OjQyOgp1dG1wOng6NDM6CnZpZGVvOng6NDQ6dWJ1bnR1CnNhc2w6eDo0NToKcGx1Z2Rldjp4OjQ2OnVidW50dQpzdGFmZjp4OjUwOgpnYW1lczp4OjYwOgp1c2Vyczp4OjEwMDoKbm9ncm91cDp4OjY1NTM0Ogp1YnVudHU6eDoxMDAwOgo=
[exit 0]
```

## `docker run --rm -v /capture/inputs:/in:ro --entrypoint sh ubuntu:24.04 /in/list-files.sh`

```text
entry|/|drwxr-xr-x|root|root|4096|1798407893|1|
entry|/bin|lrwxrwxrwx|root|root|7|1713791283|1|usr/bin
entry|/boot|drwxr-xr-x|root|root|4096|1713791283|2|
entry|/dev|drwxr-xr-x|root|root|340|1798407893|5|
entry|/etc|drwxr-xr-x|root|root|4096|1798407893|1|
entry|/home|drwxr-xr-x|root|root|4096|1797267856|3|
entry|/in|drwxr-xr-x|root|root|4096|1798407677|2|
entry|/lib|lrwxrwxrwx|root|root|7|1713791283|1|usr/lib
entry|/lib64|lrwxrwxrwx|root|root|9|1713791283|1|usr/lib64
entry|/media|drwxr-xr-x|root|root|4096|1797267372|2|
entry|/mnt|drwxr-xr-x|root|root|4096|1797267372|2|
entry|/opt|drwxr-xr-x|root|root|4096|1797267372|2|
entry|/proc|dr-xr-xr-x|root|root|0|1798407893|182|
entry|/root|drwx------|root|root|4096|1797267849|2|
entry|/run|drwxr-xr-x|root|root|4096|1797267856|4|
entry|/sbin|lrwxrwxrwx|root|root|8|1713791283|1|usr/sbin
entry|/srv|drwxr-xr-x|root|root|4096|1797267372|2|
entry|/sys|dr-xr-xr-x|root|root|0|1798407893|12|
entry|/tmp|drwxrwxrwt|root|root|4096|1797267849|2|
entry|/usr|drwxr-xr-x|root|root|4096|1797267372|12|
entry|/var|drwxr-xr-x|root|root|4096|1797267849|11|
entry|/etc|drwxr-xr-x|root|root|4096|1798407893|1|
entry|/etc/alternatives|drwxr-xr-x|root|root|4096|1797267840|2|
entry|/etc/apt|drwxr-xr-x|root|root|4096|1797267379|8|
entry|/etc/bash.bashrc|-rw-r--r--|root|root|2319|1711874463|1|
entry|/etc/bindresvport.blacklist|-rw-r--r--|root|root|367|1659454483|1|
entry|/etc/cloud|drwxr-xr-x|root|root|4096|1797267855|2|
entry|/etc/cron.d|drwxr-xr-x|root|root|4096|1797267845|2|
entry|/etc/cron.daily|drwxr-xr-x|root|root|4096|1797267842|2|
entry|/etc/debconf.conf|-rw-r--r--|root|root|2967|1712925653|1|
entry|/etc/debian_version|-rw-r--r--|root|root|11|1713791067|1|
entry|/etc/default|drwxr-xr-x|root|root|4096|1797267845|2|
entry|/etc/dpkg|drwxr-xr-x|root|root|4096|1797267840|4|
entry|/etc/e2scrub.conf|-rw-r--r--|root|root|685|1712587120|1|
entry|/etc/environment|-rw-r--r--|root|root|106|1797267379|1|
entry|/etc/fstab|-rw-r--r--|root|root|37|1797267371|1|
entry|/etc/gai.conf|-rw-r--r--|root|root|2584|1706661298|1|
entry|/etc/gnutls|drwxr-xr-x|root|root|4096|1797267842|2|
entry|/etc/group|-rw-r--r--|root|root|503|1797267856|1|
entry|/etc/group-|-rw-r--r--|root|root|434|1797267379|1|
entry|/etc/gshadow|-rw-r-----|root|shadow|429|1797267856|1|
entry|/etc/gshadow-|-rw-r-----|root|shadow|364|1797267379|1|
entry|/etc/host.conf|-rw-r--r--|root|root|92|1713791067|1|
entry|/etc/init.d|drwxr-xr-x|root|root|4096|1797267845|2|
entry|/etc/issue|-rw-r--r--|root|root|26|1788704983|1|
entry|/etc/issue.net|-rw-r--r--|root|root|19|1788704983|1|
entry|/etc/kernel|drwxr-xr-x|root|root|4096|1797267379|3|
entry|/etc/ld.so.cache|-rw-r--r--|root|root|5068|1797267847|1|
entry|/etc/ld.so.conf|-rw-r--r--|root|root|34|1659454483|1|
entry|/etc/ld.so.conf.d|drwxr-xr-x|root|root|4096|1797267841|2|
entry|/etc/legal|-rw-r--r--|root|root|267|1713791067|1|
entry|/etc/libaudit.conf|-rw-r--r--|root|root|191|1711844401|1|
entry|/etc/login.defs|-rw-r--r--|root|root|12345|1708605023|1|
entry|/etc/logrotate.d|drwxr-xr-x|root|root|4096|1797267842|2|
entry|/etc/lsb-release|-rw-r--r--|root|root|104|1788704983|1|
entry|/etc/machine-id|-rw-r--r--|root|root|0|1797267848|1|
entry|/etc/mke2fs.conf|-rw-r--r--|root|root|744|1712587120|1|
entry|/etc/mtab|lrwxrwxrwx|root|root|12|1798407893|1|/proc/mounts
entry|/etc/networks|-rw-r--r--|root|root|91|1713791067|1|
entry|/etc/nsswitch.conf|-rw-r--r--|root|root|494|1659454483|1|
entry|/etc/opt|drwxr-xr-x|root|root|4096|1797267372|2|
entry|/etc/os-release|lrwxrwxrwx|root|root|21|1788704983|1|../usr/lib/os-release
entry|/etc/pam.conf|-rw-r--r--|root|root|552|1665682918|1|
entry|/etc/pam.d|drwxr-xr-x|root|root|4096|1797267845|2|
entry|/etc/passwd|-rw-r--r--|root|root|888|1797267856|1|
entry|/etc/passwd-|-rw-r--r--|root|root|839|1797267379|1|
entry|/etc/profile|-rw-r--r--|root|root|582|1713791067|1|
entry|/etc/profile.d|drwxr-xr-x|root|root|4096|1797267839|2|
entry|/etc/rc0.d|drwxr-xr-x|root|root|4096|1701849015|2|
entry|/etc/rc1.d|drwxr-xr-x|root|root|4096|1701849015|2|
entry|/etc/rc2.d|drwxr-xr-x|root|root|4096|1701849015|2|
entry|/etc/rc3.d|drwxr-xr-x|root|root|4096|1701849015|2|
entry|/etc/rc4.d|drwxr-xr-x|root|root|4096|1701849015|2|
entry|/etc/rc5.d|drwxr-xr-x|root|root|4096|1701849015|2|
entry|/etc/rc6.d|drwxr-xr-x|root|root|4096|1701849015|2|
entry|/etc/rcS.d|drwxr-xr-x|root|root|4096|1797267378|2|
entry|/etc/rmt|lrwxrwxrwx|root|root|13|1796677986|1|/usr/sbin/rmt
entry|/etc/security|drwxr-xr-x|root|root|4096|1797267847|4|
entry|/etc/selinux|drwxr-xr-x|root|root|4096|1797267674|2|
entry|/etc/shadow|-rw-r-----|root|shadow|502|1797267856|1|
entry|/etc/shadow-|-rw-r-----|root|shadow|474|1797267379|1|
entry|/etc/shells|-rw-r--r--|root|root|118|1797267428|1|
entry|/etc/skel|drwxr-xr-x|root|root|4096|1797267403|2|
entry|/etc/subgid|-rw-r--r--|root|root|20|1797267856|1|
entry|/etc/subgid-|-rw-r--r--|root|root|0|1797267379|1|
entry|/etc/subuid|-rw-r--r--|root|root|20|1797267856|1|
entry|/etc/subuid-|-rw-r--r--|root|root|0|1797267379|1|
entry|/etc/sysctl.conf|-rw-r--r--|root|root|2209|1711294554|1|
entry|/etc/sysctl.d|drwxr-xr-x|root|root|4096|1797267845|2|
entry|/etc/systemd|drwxr-xr-x|root|root|4096|1701849015|4|
entry|/etc/terminfo|drwxr-xr-x|root|root|4096|1797267841|2|
entry|/etc/update-motd.d|drwxr-xr-x|root|root|4096|1797267839|2|
entry|/etc/xattr.conf|-rw-r--r--|root|root|681|1712591650|1|
entry|/etc/.pwd.lock|-rw-------|root|root|0|1797267379|1|
entry|/etc/skel|drwxr-xr-x|root|root|4096|1797267403|2|
entry|/etc/skel/.bash_logout|-rw-r--r--|root|root|220|1711874463|1|
entry|/etc/skel/.bashrc|-rw-r--r--|root|root|3771|1711874463|1|
entry|/etc/skel/.profile|-rw-r--r--|root|root|807|1711874463|1|
entry|/tmp|drwxrwxrwt|root|root|4096|1797267849|2|
entry|/root|drwx------|root|root|4096|1797267849|2|
entry|/root/.bashrc|-rw-r--r--|root|root|3106|1713791067|1|
entry|/root/.profile|-rw-r--r--|root|root|161|1713791067|1|
entry|/home|drwxr-xr-x|root|root|4096|1797267856|3|
entry|/home/ubuntu|drwxr-x---|ubuntu|ubuntu|4096|1797267856|2|
entry|/var|drwxr-xr-x|root|root|4096|1797267849|11|
entry|/var/backups|drwxr-xr-x|root|root|4096|1713791283|2|
entry|/var/cache|drwxr-xr-x|root|root|4096|1797267851|5|
entry|/var/lib|drwxr-xr-x|root|root|4096|1797267428|7|
entry|/var/local|drwxrwsr-x|root|staff|4096|1713791283|2|
entry|/var/lock|lrwxrwxrwx|root|root|9|1797267372|1|/run/lock
entry|/var/log|drwxr-xr-x|root|root|4096|1797267380|3|
entry|/var/mail|drwxrwsr-x|root|mail|4096|1797267372|2|
entry|/var/opt|drwxr-xr-x|root|root|4096|1797267372|2|
entry|/var/run|lrwxrwxrwx|root|root|4|1797267372|1|/run
entry|/var/spool|drwxr-xr-x|root|root|4096|1797267372|2|
entry|/var/tmp|drwxrwxrwt|root|root|4096|1797267849|2|
entry|/usr|drwxr-xr-x|root|root|4096|1797267372|12|
entry|/usr/bin|drwxr-xr-x|root|root|12288|1797267852|2|
entry|/usr/games|drwxr-xr-x|root|root|4096|1713791283|2|
entry|/usr/include|drwxr-xr-x|root|root|4096|1713791283|2|
entry|/usr/lib|drwxr-xr-x|root|root|4096|1797267839|13|
entry|/usr/lib64|drwxr-xr-x|root|root|4096|1797267838|2|
entry|/usr/libexec|drwxr-xr-x|root|root|4096|1797267370|4|
entry|/usr/local|drwxr-xr-x|root|root|4096|1797267372|10|
entry|/usr/sbin|drwxr-xr-x|root|root|4096|1797267855|2|
entry|/usr/share|drwxr-xr-x|root|root|4096|1797267839|34|
entry|/usr/src|drwxr-xr-x|root|root|4096|1713791283|2|
entry|/usr/local/bin|drwxr-xr-x|root|root|4096|1797267372|2|
content|/etc/skel/.bashrc|IyB+Ly5iYXNocmM6IGV4ZWN1dGVkIGJ5IGJhc2goMSkgZm9yIG5vbi1sb2dpbiBzaGVsbHMuCiMgc2VlIC91c3Ivc2hhcmUvZG9jL2Jhc2gvZXhhbXBsZXMvc3RhcnR1cC1maWxlcyAoaW4gdGhlIHBhY2thZ2UgYmFzaC1kb2MpCiMgZm9yIGV4YW1wbGVzCgojIElmIG5vdCBydW5uaW5nIGludGVyYWN0aXZlbHksIGRvbid0IGRvIGFueXRoaW5nCmNhc2UgJC0gaW4KICAgICppKikgOzsKICAgICAgKikgcmV0dXJuOzsKZXNhYwoKIyBkb24ndCBwdXQgZHVwbGljYXRlIGxpbmVzIG9yIGxpbmVzIHN0YXJ0aW5nIHdpdGggc3BhY2UgaW4gdGhlIGhpc3RvcnkuCiMgU2VlIGJhc2goMSkgZm9yIG1vcmUgb3B0aW9ucwpISVNUQ09OVFJPTD1pZ25vcmVib3RoCgojIGFwcGVuZCB0byB0aGUgaGlzdG9yeSBmaWxlLCBkb24ndCBvdmVyd3JpdGUgaXQKc2hvcHQgLXMgaGlzdGFwcGVuZAoKIyBmb3Igc2V0dGluZyBoaXN0b3J5IGxlbmd0aCBzZWUgSElTVFNJWkUgYW5kIEhJU1RGSUxFU0laRSBpbiBiYXNoKDEpCkhJU1RTSVpFPTEwMDAKSElTVEZJTEVTSVpFPTIwMDAKCiMgY2hlY2sgdGhlIHdpbmRvdyBzaXplIGFmdGVyIGVhY2ggY29tbWFuZCBhbmQsIGlmIG5lY2Vzc2FyeSwKIyB1cGRhdGUgdGhlIHZhbHVlcyBvZiBMSU5FUyBhbmQgQ09MVU1OUy4Kc2hvcHQgLXMgY2hlY2t3aW5zaXplCgojIElmIHNldCwgdGhlIHBhdHRlcm4gIioqIiB1c2VkIGluIGEgcGF0aG5hbWUgZXhwYW5zaW9uIGNvbnRleHQgd2lsbAojIG1hdGNoIGFsbCBmaWxlcyBhbmQgemVybyBvciBtb3JlIGRpcmVjdG9yaWVzIGFuZCBzdWJkaXJlY3Rvcmllcy4KI3Nob3B0IC1zIGdsb2JzdGFyCgojIG1ha2UgbGVzcyBtb3JlIGZyaWVuZGx5IGZvciBub24tdGV4dCBpbnB1dCBmaWxlcywgc2VlIGxlc3NwaXBlKDEpClsgLXggL3Vzci9iaW4vbGVzc3BpcGUgXSAmJiBldmFsICIkKFNIRUxMPS9iaW4vc2ggbGVzc3BpcGUpIgoKIyBzZXQgdmFyaWFibGUgaWRlbnRpZnlpbmcgdGhlIGNocm9vdCB5b3Ugd29yayBpbiAodXNlZCBpbiB0aGUgcHJvbXB0IGJlbG93KQppZiBbIC16ICIke2RlYmlhbl9jaHJvb3Q6LX0iIF0gJiYgWyAtciAvZXRjL2RlYmlhbl9jaHJvb3QgXTsgdGhlbgogICAgZGViaWFuX2Nocm9vdD0kKGNhdCAvZXRjL2RlYmlhbl9jaHJvb3QpCmZpCgojIHNldCBhIGZhbmN5IHByb21wdCAobm9uLWNvbG9yLCB1bmxlc3Mgd2Uga25vdyB3ZSAid2FudCIgY29sb3IpCmNhc2UgIiRURVJNIiBpbgogICAgeHRlcm0tY29sb3J8Ki0yNTZjb2xvcikgY29sb3JfcHJvbXB0PXllczs7CmVzYWMKCiMgdW5jb21tZW50IGZvciBhIGNvbG9yZWQgcHJvbXB0LCBpZiB0aGUgdGVybWluYWwgaGFzIHRoZSBjYXBhYmlsaXR5OyB0dXJuZWQKIyBvZmYgYnkgZGVmYXVsdCB0byBub3QgZGlzdHJhY3QgdGhlIHVzZXI6IHRoZSBmb2N1cyBpbiBhIHRlcm1pbmFsIHdpbmRvdwojIHNob3VsZCBiZSBvbiB0aGUgb3V0cHV0IG9mIGNvbW1hbmRzLCBub3Qgb24gdGhlIHByb21wdAojZm9yY2VfY29sb3JfcHJvbXB0PXllcwoKaWYgWyAtbiAiJGZvcmNlX2NvbG9yX3Byb21wdCIgXTsgdGhlbgogICAgaWYgWyAteCAvdXNyL2Jpbi90cHV0IF0gJiYgdHB1dCBzZXRhZiAxID4mL2Rldi9udWxsOyB0aGVuCgkjIFdlIGhhdmUgY29sb3Igc3VwcG9ydDsgYXNzdW1lIGl0J3MgY29tcGxpYW50IHdpdGggRWNtYS00OAoJIyAoSVNPL0lFQy02NDI5KS4gKExhY2sgb2Ygc3VjaCBzdXBwb3J0IGlzIGV4dHJlbWVseSByYXJlLCBhbmQgc3VjaAoJIyBhIGNhc2Ugd291bGQgdGVuZCB0byBzdXBwb3J0IHNldGYgcmF0aGVyIHRoYW4gc2V0YWYuKQoJY29sb3JfcHJvbXB0PXllcwogICAgZWxzZQoJY29sb3JfcHJvbXB0PQogICAgZmkKZmkKCmlmIFsgIiRjb2xvcl9wcm9tcHQiID0geWVzIF07IHRoZW4KICAgIFBTMT0nJHtkZWJpYW5fY2hyb290OisoJGRlYmlhbl9jaHJvb3QpfVxbXDAzM1swMTszMm1cXVx1QFxoXFtcMDMzWzAwbVxdOlxbXDAzM1swMTszNG1cXVx3XFtcMDMzWzAwbVxdXCQgJwplbHNlCiAgICBQUzE9JyR7ZGViaWFuX2Nocm9vdDorKCRkZWJpYW5fY2hyb290KX1cdUBcaDpcd1wkICcKZmkKdW5zZXQgY29sb3JfcHJvbXB0IGZvcmNlX2NvbG9yX3Byb21wdAoKIyBJZiB0aGlzIGlzIGFuIHh0ZXJtIHNldCB0aGUgdGl0bGUgdG8gdXNlckBob3N0OmRpcgpjYXNlICIkVEVSTSIgaW4KeHRlcm0qfHJ4dnQqKQogICAgUFMxPSJcW1xlXTA7JHtkZWJpYW5fY2hyb290OisoJGRlYmlhbl9jaHJvb3QpfVx1QFxoOiBcd1xhXF0kUFMxIgogICAgOzsKKikKICAgIDs7CmVzYWMKCiMgZW5hYmxlIGNvbG9yIHN1cHBvcnQgb2YgbHMgYW5kIGFsc28gYWRkIGhhbmR5IGFsaWFzZXMKaWYgWyAteCAvdXNyL2Jpbi9kaXJjb2xvcnMgXTsgdGhlbgogICAgdGVzdCAtciB+Ly5kaXJjb2xvcnMgJiYgZXZhbCAiJChkaXJjb2xvcnMgLWIgfi8uZGlyY29sb3JzKSIgfHwgZXZhbCAiJChkaXJjb2xvcnMgLWIpIgogICAgYWxpYXMgbHM9J2xzIC0tY29sb3I9YXV0bycKICAgICNhbGlhcyBkaXI9J2RpciAtLWNvbG9yPWF1dG8nCiAgICAjYWxpYXMgdmRpcj0ndmRpciAtLWNvbG9yPWF1dG8nCgogICAgYWxpYXMgZ3JlcD0nZ3JlcCAtLWNvbG9yPWF1dG8nCiAgICBhbGlhcyBmZ3JlcD0nZmdyZXAgLS1jb2xvcj1hdXRvJwogICAgYWxpYXMgZWdyZXA9J2VncmVwIC0tY29sb3I9YXV0bycKZmkKCiMgY29sb3JlZCBHQ0Mgd2FybmluZ3MgYW5kIGVycm9ycwojZXhwb3J0IEdDQ19DT0xPUlM9J2Vycm9yPTAxOzMxOndhcm5pbmc9MDE7MzU6bm90ZT0wMTszNjpjYXJldD0wMTszMjpsb2N1cz0wMTpxdW90ZT0wMScKCiMgc29tZSBtb3JlIGxzIGFsaWFzZXMKYWxpYXMgbGw9J2xzIC1hbEYnCmFsaWFzIGxhPSdscyAtQScKYWxpYXMgbD0nbHMgLUNGJwoKIyBBZGQgYW4gImFsZXJ0IiBhbGlhcyBmb3IgbG9uZyBydW5uaW5nIGNvbW1hbmRzLiAgVXNlIGxpa2Ugc286CiMgICBzbGVlcCAxMDsgYWxlcnQKYWxpYXMgYWxlcnQ9J25vdGlmeS1zZW5kIC0tdXJnZW5jeT1sb3cgLWkgIiQoWyAkPyA9IDAgXSAmJiBlY2hvIHRlcm1pbmFsIHx8IGVjaG8gZXJyb3IpIiAiJChoaXN0b3J5fHRhaWwgLW4xfHNlZCAtZSAnXCcncy9eXHMqWzAtOV1cK1xzKi8vO3MvWzsmfF1ccyphbGVydCQvLydcJycpIicKCiMgQWxpYXMgZGVmaW5pdGlvbnMuCiMgWW91IG1heSB3YW50IHRvIHB1dCBhbGwgeW91ciBhZGRpdGlvbnMgaW50byBhIHNlcGFyYXRlIGZpbGUgbGlrZQojIH4vLmJhc2hfYWxpYXNlcywgaW5zdGVhZCBvZiBhZGRpbmcgdGhlbSBoZXJlIGRpcmVjdGx5LgojIFNlZSAvdXNyL3NoYXJlL2RvYy9iYXNoLWRvYy9leGFtcGxlcyBpbiB0aGUgYmFzaC1kb2MgcGFja2FnZS4KCmlmIFsgLWYgfi8uYmFzaF9hbGlhc2VzIF07IHRoZW4KICAgIC4gfi8uYmFzaF9hbGlhc2VzCmZpCgojIGVuYWJsZSBwcm9ncmFtbWFibGUgY29tcGxldGlvbiBmZWF0dXJlcyAoeW91IGRvbid0IG5lZWQgdG8gZW5hYmxlCiMgdGhpcywgaWYgaXQncyBhbHJlYWR5IGVuYWJsZWQgaW4gL2V0Yy9iYXNoLmJhc2hyYyBhbmQgL2V0Yy9wcm9maWxlCiMgc291cmNlcyAvZXRjL2Jhc2guYmFzaHJjKS4KaWYgISBzaG9wdCAtb3EgcG9zaXg7IHRoZW4KICBpZiBbIC1mIC91c3Ivc2hhcmUvYmFzaC1jb21wbGV0aW9uL2Jhc2hfY29tcGxldGlvbiBdOyB0aGVuCiAgICAuIC91c3Ivc2hhcmUvYmFzaC1jb21wbGV0aW9uL2Jhc2hfY29tcGxldGlvbgogIGVsaWYgWyAtZiAvZXRjL2Jhc2hfY29tcGxldGlvbiBdOyB0aGVuCiAgICAuIC9ldGMvYmFzaF9jb21wbGV0aW9uCiAgZmkKZmkK
content|/etc/skel/.profile|IyB+Ly5wcm9maWxlOiBleGVjdXRlZCBieSB0aGUgY29tbWFuZCBpbnRlcnByZXRlciBmb3IgbG9naW4gc2hlbGxzLgojIFRoaXMgZmlsZSBpcyBub3QgcmVhZCBieSBiYXNoKDEpLCBpZiB+Ly5iYXNoX3Byb2ZpbGUgb3Igfi8uYmFzaF9sb2dpbgojIGV4aXN0cy4KIyBzZWUgL3Vzci9zaGFyZS9kb2MvYmFzaC9leGFtcGxlcy9zdGFydHVwLWZpbGVzIGZvciBleGFtcGxlcy4KIyB0aGUgZmlsZXMgYXJlIGxvY2F0ZWQgaW4gdGhlIGJhc2gtZG9jIHBhY2thZ2UuCgojIHRoZSBkZWZhdWx0IHVtYXNrIGlzIHNldCBpbiAvZXRjL3Byb2ZpbGU7IGZvciBzZXR0aW5nIHRoZSB1bWFzawojIGZvciBzc2ggbG9naW5zLCBpbnN0YWxsIGFuZCBjb25maWd1cmUgdGhlIGxpYnBhbS11bWFzayBwYWNrYWdlLgojdW1hc2sgMDIyCgojIGlmIHJ1bm5pbmcgYmFzaAppZiBbIC1uICIkQkFTSF9WRVJTSU9OIiBdOyB0aGVuCiAgICAjIGluY2x1ZGUgLmJhc2hyYyBpZiBpdCBleGlzdHMKICAgIGlmIFsgLWYgIiRIT01FLy5iYXNocmMiIF07IHRoZW4KCS4gIiRIT01FLy5iYXNocmMiCiAgICBmaQpmaQoKIyBzZXQgUEFUSCBzbyBpdCBpbmNsdWRlcyB1c2VyJ3MgcHJpdmF0ZSBiaW4gaWYgaXQgZXhpc3RzCmlmIFsgLWQgIiRIT01FL2JpbiIgXSA7IHRoZW4KICAgIFBBVEg9IiRIT01FL2JpbjokUEFUSCIKZmkKCiMgc2V0IFBBVEggc28gaXQgaW5jbHVkZXMgdXNlcidzIHByaXZhdGUgYmluIGlmIGl0IGV4aXN0cwppZiBbIC1kICIkSE9NRS8ubG9jYWwvYmluIiBdIDsgdGhlbgogICAgUEFUSD0iJEhPTUUvLmxvY2FsL2JpbjokUEFUSCIKZmkK
content|/etc/skel/.bash_logout|IyB+Ly5iYXNoX2xvZ291dDogZXhlY3V0ZWQgYnkgYmFzaCgxKSB3aGVuIGxvZ2luIHNoZWxsIGV4aXRzLgoKIyB3aGVuIGxlYXZpbmcgdGhlIGNvbnNvbGUgY2xlYXIgdGhlIHNjcmVlbiB0byBpbmNyZWFzZSBwcml2YWN5CgppZiBbICIkU0hMVkwiID0gMSBdOyB0aGVuCiAgICBbIC14IC91c3IvYmluL2NsZWFyX2NvbnNvbGUgXSAmJiAvdXNyL2Jpbi9jbGVhcl9jb25zb2xlIC1xCmZpCg==
content|/etc/os-release|UFJFVFRZX05BTUU9IlVidW50dSAyNC4wNC41IExUUyIKTkFNRT0iVWJ1bnR1IgpWRVJTSU9OX0lEPSIyNC4wNCIKVkVSU0lPTj0iMjQuMDQuNSBMVFMgKE5vYmxlIE51bWJhdCkiClZFUlNJT05fQ09ERU5BTUU9bm9ibGUKSUQ9dWJ1bnR1CklEX0xJS0U9ZGViaWFuCkhPTUVfVVJMPSJodHRwczovL3d3dy51YnVudHUuY29tLyIKU1VQUE9SVF9VUkw9Imh0dHBzOi8vaGVscC51YnVudHUuY29tLyIKQlVHX1JFUE9SVF9VUkw9Imh0dHBzOi8vYnVncy5sYXVuY2hwYWQubmV0L3VidW50dS8iClBSSVZBQ1lfUE9MSUNZX1VSTD0iaHR0cHM6Ly93d3cudWJ1bnR1LmNvbS9sZWdhbC90ZXJtcy1hbmQtcG9saWNpZXMvcHJpdmFjeS1wb2xpY3kiClVCVU5UVV9DT0RFTkFNRT1ub2JsZQpMT0dPPXVidW50dS1sb2dvCg==
content|/usr/lib/os-release|UFJFVFRZX05BTUU9IlVidW50dSAyNC4wNC41IExUUyIKTkFNRT0iVWJ1bnR1IgpWRVJTSU9OX0lEPSIyNC4wNCIKVkVSU0lPTj0iMjQuMDQuNSBMVFMgKE5vYmxlIE51bWJhdCkiClZFUlNJT05fQ09ERU5BTUU9bm9ibGUKSUQ9dWJ1bnR1CklEX0xJS0U9ZGViaWFuCkhPTUVfVVJMPSJodHRwczovL3d3dy51YnVudHUuY29tLyIKU1VQUE9SVF9VUkw9Imh0dHBzOi8vaGVscC51YnVudHUuY29tLyIKQlVHX1JFUE9SVF9VUkw9Imh0dHBzOi8vYnVncy5sYXVuY2hwYWQubmV0L3VidW50dS8iClBSSVZBQ1lfUE9MSUNZX1VSTD0iaHR0cHM6Ly93d3cudWJ1bnR1LmNvbS9sZWdhbC90ZXJtcy1hbmQtcG9saWNpZXMvcHJpdmFjeS1wb2xpY3kiClVCVU5UVV9DT0RFTkFNRT1ub2JsZQpMT0dPPXVidW50dS1sb2dvCg==
content|/etc/debian_version|dHJpeGllL3NpZAo=
content|/etc/issue|VWJ1bnR1IDI0LjA0LjUgTFRTIFxuIFxsCgo=
content|/etc/passwd|cm9vdDp4OjA6MDpyb290Oi9yb290Oi9iaW4vYmFzaApkYWVtb246eDoxOjE6ZGFlbW9uOi91c3Ivc2JpbjovdXNyL3NiaW4vbm9sb2dpbgpiaW46eDoyOjI6YmluOi9iaW46L3Vzci9zYmluL25vbG9naW4Kc3lzOng6MzozOnN5czovZGV2Oi91c3Ivc2Jpbi9ub2xvZ2luCnN5bmM6eDo0OjY1NTM0OnN5bmM6L2JpbjovYmluL3N5bmMKZ2FtZXM6eDo1OjYwOmdhbWVzOi91c3IvZ2FtZXM6L3Vzci9zYmluL25vbG9naW4KbWFuOng6NjoxMjptYW46L3Zhci9jYWNoZS9tYW46L3Vzci9zYmluL25vbG9naW4KbHA6eDo3Ojc6bHA6L3Zhci9zcG9vbC9scGQ6L3Vzci9zYmluL25vbG9naW4KbWFpbDp4Ojg6ODptYWlsOi92YXIvbWFpbDovdXNyL3NiaW4vbm9sb2dpbgpuZXdzOng6OTo5Om5ld3M6L3Zhci9zcG9vbC9uZXdzOi91c3Ivc2Jpbi9ub2xvZ2luCnV1Y3A6eDoxMDoxMDp1dWNwOi92YXIvc3Bvb2wvdXVjcDovdXNyL3NiaW4vbm9sb2dpbgpwcm94eTp4OjEzOjEzOnByb3h5Oi9iaW46L3Vzci9zYmluL25vbG9naW4Kd3d3LWRhdGE6eDozMzozMzp3d3ctZGF0YTovdmFyL3d3dzovdXNyL3NiaW4vbm9sb2dpbgpiYWNrdXA6eDozNDozNDpiYWNrdXA6L3Zhci9iYWNrdXBzOi91c3Ivc2Jpbi9ub2xvZ2luCmxpc3Q6eDozODozODpNYWlsaW5nIExpc3QgTWFuYWdlcjovdmFyL2xpc3Q6L3Vzci9zYmluL25vbG9naW4KaXJjOng6Mzk6Mzk6aXJjZDovcnVuL2lyY2Q6L3Vzci9zYmluL25vbG9naW4KX2FwdDp4OjQyOjY1NTM0Ojovbm9uZXhpc3RlbnQ6L3Vzci9zYmluL25vbG9naW4Kbm9ib2R5Ong6NjU1MzQ6NjU1MzQ6bm9ib2R5Oi9ub25leGlzdGVudDovdXNyL3NiaW4vbm9sb2dpbgp1YnVudHU6eDoxMDAwOjEwMDA6VWJ1bnR1Oi9ob21lL3VidW50dTovYmluL2Jhc2gK
content|/etc/group|cm9vdDp4OjA6CmRhZW1vbjp4OjE6CmJpbjp4OjI6CnN5czp4OjM6CmFkbTp4OjQ6dWJ1bnR1CnR0eTp4OjU6CmRpc2s6eDo2OgpscDp4Ojc6Cm1haWw6eDo4OgpuZXdzOng6OToKdXVjcDp4OjEwOgptYW46eDoxMjoKcHJveHk6eDoxMzoKa21lbTp4OjE1OgpkaWFsb3V0Ong6MjA6dWJ1bnR1CmZheDp4OjIxOgp2b2ljZTp4OjIyOgpjZHJvbTp4OjI0OnVidW50dQpmbG9wcHk6eDoyNTp1YnVudHUKdGFwZTp4OjI2OgpzdWRvOng6Mjc6dWJ1bnR1CmF1ZGlvOng6Mjk6dWJ1bnR1CmRpcDp4OjMwOnVidW50dQp3d3ctZGF0YTp4OjMzOgpiYWNrdXA6eDozNDoKb3BlcmF0b3I6eDozNzoKbGlzdDp4OjM4OgppcmM6eDozOToKc3JjOng6NDA6CnNoYWRvdzp4OjQyOgp1dG1wOng6NDM6CnZpZGVvOng6NDQ6dWJ1bnR1CnNhc2w6eDo0NToKcGx1Z2Rldjp4OjQ2OnVidW50dQpzdGFmZjp4OjUwOgpnYW1lczp4OjYwOgp1c2Vyczp4OjEwMDoKbm9ncm91cDp4OjY1NTM0Ogp1YnVudHU6eDoxMDAwOgo=
[exit 0]
```

## `docker run --rm -v /capture/inputs:/in:ro --entrypoint sh busybox:latest /in/list-files.sh`

```text
entry|/|drwxr-xr-x|root|root|4096|1798407897|1|
entry|/bin|drwxr-xr-x|root|root|12288|1778638909|2|
entry|/dev|drwxr-xr-x|root|root|340|1798407897|5|
entry|/etc|drwxr-xr-x|root|root|4096|1798407897|1|
entry|/home|drwxr-xr-x|nobody|nobody|4096|1778638909|2|
entry|/in|drwxr-xr-x|root|root|4096|1798407677|2|
entry|/lib|drwxr-xr-x|root|root|4096|1778638909|2|
entry|/lib64|lrwxrwxrwx|root|root|3|1778638909|1|lib
entry|/proc|dr-xr-xr-x|root|root|0|1798407897|183|
entry|/root|drwx------|root|root|4096|1778638909|2|
entry|/sys|dr-xr-xr-x|root|root|0|1798407897|12|
entry|/tmp|drwxrwxrwt|root|root|4096|1778638909|2|
entry|/usr|drwxr-xr-x|root|root|4096|1778638909|4|
entry|/var|drwxr-xr-x|root|root|4096|1778638909|4|
entry|/etc|drwxr-xr-x|root|root|4096|1798407897|1|
entry|/etc/group|-rw-r--r--|root|root|306|1778638909|1|
entry|/etc/localtime|-rw-r--r--|root|root|114|1778638909|1|
entry|/etc/mtab|lrwxrwxrwx|root|root|12|1798407897|1|/proc/mounts
entry|/etc/network|drwxr-xr-x|root|root|4096|1778638909|6|
entry|/etc/nsswitch.conf|-rw-r--r--|root|root|494|1778638909|1|
entry|/etc/passwd|-rw-r--r--|root|root|340|1778638909|1|
entry|/etc/shadow|-rw-------|root|root|136|1778638909|1|
entry|/tmp|drwxrwxrwt|root|root|4096|1778638909|2|
entry|/root|drwx------|root|root|4096|1778638909|2|
entry|/home|drwxr-xr-x|nobody|nobody|4096|1778638909|2|
entry|/var|drwxr-xr-x|root|root|4096|1778638909|4|
entry|/var/spool|drwxr-xr-x|root|root|4096|1778638909|3|
entry|/var/www|drwxr-xr-x|root|root|4096|1778638909|2|
entry|/usr|drwxr-xr-x|root|root|4096|1778638909|4|
entry|/usr/bin|drwxr-xr-x|root|root|4096|1778638909|2|
entry|/usr/sbin|drwxr-xr-x|daemon|daemon|4096|1778638909|2|
content|/etc/passwd|cm9vdDp4OjA6MDpyb290Oi9yb290Oi9iaW4vc2gKZGFlbW9uOng6MToxOmRhZW1vbjovdXNyL3NiaW46L2Jpbi9mYWxzZQpiaW46eDoyOjI6YmluOi9iaW46L2Jpbi9mYWxzZQpzeXM6eDozOjM6c3lzOi9kZXY6L2Jpbi9mYWxzZQpzeW5jOng6NDoxMDA6c3luYzovYmluOi9iaW4vc3luYwptYWlsOng6ODo4Om1haWw6L3Zhci9zcG9vbC9tYWlsOi9iaW4vZmFsc2UKd3d3LWRhdGE6eDozMzozMzp3d3ctZGF0YTovdmFyL3d3dzovYmluL2ZhbHNlCm9wZXJhdG9yOng6Mzc6Mzc6T3BlcmF0b3I6L3ZhcjovYmluL2ZhbHNlCm5vYm9keTp4OjY1NTM0OjY1NTM0Om5vYm9keTovaG9tZTovYmluL2ZhbHNlCg==
content|/etc/group|cm9vdDp4OjA6CmRhZW1vbjp4OjE6CmJpbjp4OjI6CnN5czp4OjM6CmFkbTp4OjQ6CnR0eTp4OjU6CmRpc2s6eDo2OgpscDp4Ojc6Cm1haWw6eDo4OgprbWVtOng6OToKd2hlZWw6eDoxMDpyb290CmNkcm9tOng6MTE6CmRpYWxvdXQ6eDoxODoKZmxvcHB5Ong6MTk6CnZpZGVvOng6Mjg6CmF1ZGlvOng6Mjk6CnRhcGU6eDozMjoKd3d3LWRhdGE6eDozMzoKb3BlcmF0b3I6eDozNzoKdXRtcDp4OjQzOgpwbHVnZGV2Ong6NDY6CnN0YWZmOng6NTA6CmxvY2s6eDo1NDoKbmV0ZGV2Ong6ODI6CnVzZXJzOng6MTAwOgpub2JvZHk6eDo2NTUzNDoK
[exit 0]
```

## `docker run --rm -v /capture/inputs:/in:ro --entrypoint sh nginx:alpine /in/list-files.sh`

```text
entry|/|drwxr-xr-x|root|root|4096|1798407899|1|
entry|/bin|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/dev|drwxr-xr-x|root|root|340|1798407899|5|
entry|/docker-entrypoint.d|drwxr-xr-x|root|root|4096|1796850891|1|
entry|/docker-entrypoint.sh|-rwxr-xr-x|root|root|1620|1796850887|1|
entry|/etc|drwxr-xr-x|root|root|4096|1798407899|1|
entry|/home|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/in|drwxr-xr-x|root|root|4096|1798407677|2|
entry|/lib|drwxr-xr-x|root|root|4096|1793870342|1|
entry|/media|drwxr-xr-x|root|root|4096|1793870342|5|
entry|/mnt|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/opt|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/proc|dr-xr-xr-x|root|root|0|1798407899|183|
entry|/root|drwx------|root|root|4096|1793870342|2|
entry|/run|drwxr-xr-x|root|root|4096|1793870342|3|
entry|/sbin|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/srv|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/sys|dr-xr-xr-x|root|root|0|1798407899|12|
entry|/tmp|drwxrwxrwt|root|root|4096|1793870342|2|
entry|/usr|drwxr-xr-x|root|root|4096|1793870342|1|
entry|/var|drwxr-xr-x|root|root|4096|1793870342|1|
entry|/etc|drwxr-xr-x|root|root|4096|1798407899|1|
entry|/etc/alpine-release|-rw-r--r--|root|root|7|1793870222|1|
entry|/etc/apk|drwxr-xr-x|root|root|4096|1796851113|1|
entry|/etc/busybox-paths.d|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/etc/ca-certificates|drwxr-xr-x|root|root|4096|1796851112|3|
entry|/etc/ca-certificates.conf|-rw-r--r--|root|root|4784|1792510288|1|
entry|/etc/conf.d|drwxr-xr-x|root|root|4096|1796850890|2|
entry|/etc/crontabs|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/etc/fonts|drwxr-xr-x|root|root|4096|1796851112|3|
entry|/etc/fstab|-rw-r--r--|root|root|89|1774381254|1|
entry|/etc/group|-rw-r--r--|root|root|528|1796850888|1|
entry|/etc/group-|-rw-r--r--|root|root|523|1796850888|1|
entry|/etc/init.d|drwxr-xr-x|root|root|4096|1796850890|2|
entry|/etc/inittab|-rw-r--r--|root|root|570|1774381254|1|
entry|/etc/issue|-rw-r--r--|root|root|51|1793870222|1|
entry|/etc/logrotate.d|drwxr-xr-x|root|root|4096|1796850890|1|
entry|/etc/modprobe.d|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/etc/modules|-rw-r--r--|root|root|15|1774381254|1|
entry|/etc/modules-load.d|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/etc/motd|-rw-r--r--|root|root|284|1774381254|1|
entry|/etc/mtab|lrwxrwxrwx|root|root|12|1798407899|1|/proc/mounts
entry|/etc/network|drwxr-xr-x|root|root|4096|1793870342|8|
entry|/etc/nginx|drwxr-xr-x|root|root|4096|1796850890|3|
entry|/etc/nsswitch.conf|-rw-r--r--|root|root|205|1774381254|1|
entry|/etc/opt|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/etc/os-release|lrwxrwxrwx|root|root|21|1793870342|1|../usr/lib/os-release
entry|/etc/passwd|-rw-r--r--|root|root|755|1796850888|1|
entry|/etc/passwd-|-rw-r--r--|root|root|702|1774381254|1|
entry|/etc/periodic|drwxr-xr-x|root|root|4096|1793870342|7|
entry|/etc/profile|-rw-r--r--|root|root|547|1774381254|1|
entry|/etc/profile.d|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/etc/protocols|-rw-r--r--|root|root|3144|1774381254|1|
entry|/etc/secfixes.d|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/etc/securetty|-rw-r--r--|root|root|156|1768059508|1|
entry|/etc/services|-rw-r--r--|root|root|12813|1774381254|1|
entry|/etc/shadow|-rw-r-----|root|shadow|287|1796850888|1|
entry|/etc/shadow-|-rw-r-----|root|shadow|260|1793870342|1|
entry|/etc/shells|-rw-r--r--|root|root|38|1774381254|1|
entry|/etc/ssl|drwxr-xr-x|root|root|4096|1796850888|1|
entry|/etc/ssl1.1|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/etc/sysctl.conf|-rw-r--r--|root|root|53|1774381254|1|
entry|/etc/sysctl.d|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/etc/terminfo|drwxr-xr-x|root|root|4096|1796851112|13|
entry|/etc/udhcpc|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/tmp|drwxrwxrwt|root|root|4096|1793870342|2|
entry|/root|drwx------|root|root|4096|1793870342|2|
entry|/home|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/var|drwxr-xr-x|root|root|4096|1793870342|1|
entry|/var/cache|drwxr-xr-x|root|root|4096|1796851112|1|
entry|/var/empty|dr-xr-xr-x|root|root|4096|1793870342|2|
entry|/var/lib|drwxr-xr-x|root|root|4096|1793870342|3|
entry|/var/local|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/var/lock|lrwxrwxrwx|root|root|11|1793870342|1|../run/lock
entry|/var/log|drwxr-xr-x|root|root|4096|1796850890|1|
entry|/var/mail|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/var/opt|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/var/run|lrwxrwxrwx|root|root|6|1793870342|1|../run
entry|/var/spool|drwxr-xr-x|root|root|4096|1793870342|3|
entry|/var/tmp|drwxrwxrwt|root|root|4096|1793870342|2|
entry|/usr|drwxr-xr-x|root|root|4096|1793870342|1|
entry|/usr/bin|drwxr-xr-x|root|root|4096|1796851113|1|
entry|/usr/lib|drwxr-xr-x|root|root|4096|1796851113|1|
entry|/usr/local|drwxr-xr-x|root|root|4096|1793870342|1|
entry|/usr/sbin|drwxr-xr-x|root|root|4096|1796851112|1|
entry|/usr/share|drwxr-xr-x|root|root|4096|1796851112|1|
entry|/usr/local/bin|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/usr/share/nginx/html|drwxr-xr-x|root|root|4096|1796850890|2|
entry|/usr/share/nginx/html/50x.html|-rw-r--r--|root|root|497|1796235707|1|
entry|/usr/share/nginx/html/index.html|-rw-r--r--|root|root|896|1796235707|1|
entry|/etc/nginx|drwxr-xr-x|root|root|4096|1796850890|3|
entry|/etc/nginx/conf.d|drwxr-xr-x|root|root|4096|1796850890|2|
entry|/etc/nginx/fastcgi.conf|-rw-r--r--|root|root|1077|1796235707|1|
entry|/etc/nginx/fastcgi_params|-rw-r--r--|root|root|1007|1796235707|1|
entry|/etc/nginx/mime.types|-rw-r--r--|root|root|5349|1796235707|1|
entry|/etc/nginx/modules|lrwxrwxrwx|root|root|22|1796850890|1|/usr/lib/nginx/modules
entry|/etc/nginx/nginx.conf|-rw-r--r--|root|root|644|1796235707|1|
entry|/etc/nginx/scgi_params|-rw-r--r--|root|root|636|1796235707|1|
entry|/etc/nginx/uwsgi_params|-rw-r--r--|root|root|664|1796235707|1|
entry|/etc/nginx/conf.d|drwxr-xr-x|root|root|4096|1796850890|2|
entry|/etc/nginx/conf.d/default.conf|-rw-r--r--|root|root|1072|1796235707|1|
entry|/docker-entrypoint.d|drwxr-xr-x|root|root|4096|1796850891|1|
entry|/docker-entrypoint.d/10-listen-on-ipv6-by-default.sh|-rwxr-xr-x|root|root|2138|1796850887|1|
entry|/docker-entrypoint.d/15-local-resolvers.envsh|-rwxr-xr-x|root|root|389|1796850887|1|
entry|/docker-entrypoint.d/20-envsubst-on-templates.sh|-rwxr-xr-x|root|root|3030|1796850887|1|
entry|/docker-entrypoint.d/30-tune-worker-processes.sh|-rwxr-xr-x|root|root|4619|1796850887|1|
content|/etc/os-release|TkFNRT0iQWxwaW5lIExpbnV4IgpJRD1hbHBpbmUKVkVSU0lPTl9JRD0zLjI0LjQKUFJFVFRZX05BTUU9IkFscGluZSBMaW51eCB2My4yNCIKSE9NRV9VUkw9Imh0dHBzOi8vYWxwaW5lbGludXgub3JnLyIKQlVHX1JFUE9SVF9VUkw9Imh0dHBzOi8vZ2l0bGFiLmFscGluZWxpbnV4Lm9yZy9hbHBpbmUvYXBvcnRzLy0vaXNzdWVzIgo=
content|/usr/lib/os-release|TkFNRT0iQWxwaW5lIExpbnV4IgpJRD1hbHBpbmUKVkVSU0lPTl9JRD0zLjI0LjQKUFJFVFRZX05BTUU9IkFscGluZSBMaW51eCB2My4yNCIKSE9NRV9VUkw9Imh0dHBzOi8vYWxwaW5lbGludXgub3JnLyIKQlVHX1JFUE9SVF9VUkw9Imh0dHBzOi8vZ2l0bGFiLmFscGluZWxpbnV4Lm9yZy9hbHBpbmUvYXBvcnRzLy0vaXNzdWVzIgo=
content|/etc/alpine-release|My4yNC40Cg==
content|/etc/issue|V2VsY29tZSB0byBBbHBpbmUgTGludXggMy4yNApLZXJuZWwgXHIgb24gXG0gKFxsKQoK
content|/etc/motd|V2VsY29tZSB0byBBbHBpbmUhCgpUaGUgQWxwaW5lIFdpa2kgY29udGFpbnMgYSBsYXJnZSBhbW91bnQgb2YgaG93LXRvIGd1aWRlcyBhbmQgZ2VuZXJhbAppbmZvcm1hdGlvbiBhYm91dCBhZG1pbmlzdHJhdGluZyBBbHBpbmUgc3lzdGVtcy4KU2VlIDxodHRwczovL3dpa2kuYWxwaW5lbGludXgub3JnLz4uCgpZb3UgY2FuIHNldHVwIHRoZSBzeXN0ZW0gd2l0aCB0aGUgY29tbWFuZDogc2V0dXAtYWxwaW5lCgpZb3UgbWF5IGNoYW5nZSB0aGlzIG1lc3NhZ2UgYnkgZWRpdGluZyAvZXRjL21vdGQuCgo=
content|/etc/passwd|cm9vdDp4OjA6MDpyb290Oi9yb290Oi9iaW4vc2gKYmluOng6MToxOmJpbjovYmluOi9zYmluL25vbG9naW4KZGFlbW9uOng6MjoyOmRhZW1vbjovc2Jpbjovc2Jpbi9ub2xvZ2luCmxwOng6NDo3OmxwOi92YXIvc3Bvb2wvbHBkOi9zYmluL25vbG9naW4Kc3luYzp4OjU6MDpzeW5jOi9zYmluOi9iaW4vc3luYwpzaHV0ZG93bjp4OjY6MDpzaHV0ZG93bjovc2Jpbjovc2Jpbi9zaHV0ZG93bgpoYWx0Ong6NzowOmhhbHQ6L3NiaW46L3NiaW4vaGFsdAptYWlsOng6ODoxMjptYWlsOi92YXIvbWFpbDovc2Jpbi9ub2xvZ2luCm5ld3M6eDo5OjEzOm5ld3M6L3Vzci9saWIvbmV3czovc2Jpbi9ub2xvZ2luCnV1Y3A6eDoxMDoxNDp1dWNwOi92YXIvc3Bvb2wvdXVjcHB1YmxpYzovc2Jpbi9ub2xvZ2luCmNyb246eDoxNjoxNjpjcm9uOi92YXIvc3Bvb2wvY3Jvbjovc2Jpbi9ub2xvZ2luCmZ0cDp4OjIxOjIxOjovdmFyL2xpYi9mdHA6L3NiaW4vbm9sb2dpbgpzc2hkOng6MjI6MjI6c3NoZDovZGV2L251bGw6L3NiaW4vbm9sb2dpbgpnYW1lczp4OjM1OjM1OmdhbWVzOi91c3IvZ2FtZXM6L3NiaW4vbm9sb2dpbgpudHA6eDoxMjM6MTIzOk5UUDovdmFyL2VtcHR5Oi9zYmluL25vbG9naW4KZ3Vlc3Q6eDo0MDU6MTAwOmd1ZXN0Oi9kZXYvbnVsbDovc2Jpbi9ub2xvZ2luCm5vYm9keTp4OjY1NTM0OjY1NTM0Om5vYm9keTovOi9zYmluL25vbG9naW4Kbmdpbng6eDoxMDE6MTAxOm5naW54Oi92YXIvY2FjaGUvbmdpbng6L3NiaW4vbm9sb2dpbgo=
content|/etc/group|cm9vdDp4OjA6cm9vdApiaW46eDoxOnJvb3QsYmluLGRhZW1vbgpkYWVtb246eDoyOnJvb3QsYmluLGRhZW1vbgpzeXM6eDozOnJvb3QsYmluCmFkbTp4OjQ6cm9vdCxkYWVtb24KdHR5Ong6NToKZGlzazp4OjY6cm9vdApscDp4Ojc6bHAKa21lbTp4Ojk6CndoZWVsOng6MTA6cm9vdApmbG9wcHk6eDoxMTpyb290Cm1haWw6eDoxMjptYWlsCm5ld3M6eDoxMzpuZXdzCnV1Y3A6eDoxNDp1dWNwCmNyb246eDoxNjpjcm9uCmF1ZGlvOng6MTg6CmNkcm9tOng6MTk6CmRpYWxvdXQ6eDoyMDpyb290CmZ0cDp4OjIxOgpzc2hkOng6MjI6CmlucHV0Ong6MjM6CnRhcGU6eDoyNjpyb290CnZpZGVvOng6Mjc6cm9vdApuZXRkZXY6eDoyODoKa3ZtOng6MzQ6a3ZtCmdhbWVzOng6MzU6CnNoYWRvdzp4OjQyOgp3d3ctZGF0YTp4OjgyOgp1c2Vyczp4OjEwMDpnYW1lcwpudHA6eDoxMjM6CmFidWlsZDp4OjMwMDoKdXRtcDp4OjQwNjoKcGluZzp4Ojk5OToKbm9ncm91cDp4OjY1NTMzOgpub2JvZHk6eDo2NTUzNDoKbmdpbng6eDoxMDE6bmdpbngK
content|/usr/share/nginx/html/index.html|PCFET0NUWVBFIGh0bWw+CjxodG1sPgo8aGVhZD4KPHRpdGxlPldlbGNvbWUgdG8gbmdpbnghPC90aXRsZT4KPHN0eWxlPgpodG1sIHsgY29sb3Itc2NoZW1lOiBsaWdodCBkYXJrOyB9CmJvZHkgeyB3aWR0aDogMzVlbTsgbWFyZ2luOiAwIGF1dG87CmZvbnQtZmFtaWx5OiBUYWhvbWEsIFZlcmRhbmEsIEFyaWFsLCBzYW5zLXNlcmlmOyB9Cjwvc3R5bGU+CjwvaGVhZD4KPGJvZHk+CjxoMT5XZWxjb21lIHRvIG5naW54ITwvaDE+CjxwPklmIHlvdSBzZWUgdGhpcyBwYWdlLCBuZ2lueCBpcyBzdWNjZXNzZnVsbHkgaW5zdGFsbGVkIGFuZCB3b3JraW5nLgpGdXJ0aGVyIGNvbmZpZ3VyYXRpb24gaXMgcmVxdWlyZWQgZm9yIHRoZSB3ZWIgc2VydmVyLCByZXZlcnNlIHByb3h5LCAKQVBJIGdhdGV3YXksIGxvYWQgYmFsYW5jZXIsIGNvbnRlbnQgY2FjaGUsIG9yIG90aGVyIGZlYXR1cmVzLjwvcD4KCjxwPkZvciBvbmxpbmUgZG9jdW1lbnRhdGlvbiBhbmQgc3VwcG9ydCBwbGVhc2UgcmVmZXIgdG8KPGEgaHJlZj0iaHR0cHM6Ly9uZ2lueC5vcmcvIj5uZ2lueC5vcmc8L2E+Ljxici8+ClRvIGVuZ2FnZSB3aXRoIHRoZSBjb21tdW5pdHkgcGxlYXNlIHZpc2l0CjxhIGhyZWY9Imh0dHBzOi8vY29tbXVuaXR5Lm5naW54Lm9yZy8iPmNvbW11bml0eS5uZ2lueC5vcmc8L2E+Ljxici8+CkZvciBlbnRlcnByaXNlIGdyYWRlIHN1cHBvcnQsIHByb2Zlc3Npb25hbCBzZXJ2aWNlcywgYWRkaXRpb25hbCAKc2VjdXJpdHkgZmVhdHVyZXMgYW5kIGNhcGFiaWxpdGllcyBwbGVhc2UgcmVmZXIgdG8KPGEgaHJlZj0iaHR0cHM6Ly9mNS5jb20vbmdpbngiPmY1LmNvbS9uZ2lueDwvYT4uPC9wPgoKPHA+PGVtPlRoYW5rIHlvdSBmb3IgdXNpbmcgbmdpbnguPC9lbT48L3A+CjwvYm9keT4KPC9odG1sPgo=
content|/usr/share/nginx/html/50x.html|PCFET0NUWVBFIGh0bWw+CjxodG1sPgo8aGVhZD4KPHRpdGxlPkVycm9yPC90aXRsZT4KPHN0eWxlPgpodG1sIHsgY29sb3Itc2NoZW1lOiBsaWdodCBkYXJrOyB9CmJvZHkgeyB3aWR0aDogMzVlbTsgbWFyZ2luOiAwIGF1dG87CmZvbnQtZmFtaWx5OiBUYWhvbWEsIFZlcmRhbmEsIEFyaWFsLCBzYW5zLXNlcmlmOyB9Cjwvc3R5bGU+CjwvaGVhZD4KPGJvZHk+CjxoMT5BbiBlcnJvciBvY2N1cnJlZC48L2gxPgo8cD5Tb3JyeSwgdGhlIHBhZ2UgeW91IGFyZSBsb29raW5nIGZvciBpcyBjdXJyZW50bHkgdW5hdmFpbGFibGUuPGJyLz4KUGxlYXNlIHRyeSBhZ2FpbiBsYXRlci48L3A+CjxwPklmIHlvdSBhcmUgdGhlIHN5c3RlbSBhZG1pbmlzdHJhdG9yIG9mIHRoaXMgcmVzb3VyY2UgdGhlbiB5b3Ugc2hvdWxkIGNoZWNrCnRoZSBlcnJvciBsb2cgZm9yIGRldGFpbHMuPC9wPgo8cD48ZW0+RmFpdGhmdWxseSB5b3VycywgbmdpbnguPC9lbT48L3A+CjwvYm9keT4KPC9odG1sPgo=
content|/etc/nginx/nginx.conf|CnVzZXIgIG5naW54Owp3b3JrZXJfcHJvY2Vzc2VzICBhdXRvOwoKZXJyb3JfbG9nICAvdmFyL2xvZy9uZ2lueC9lcnJvci5sb2cgbm90aWNlOwpwaWQgICAgICAgIC9ydW4vbmdpbngucGlkOwoKCmV2ZW50cyB7CiAgICB3b3JrZXJfY29ubmVjdGlvbnMgIDEwMjQ7Cn0KCgpodHRwIHsKICAgIGluY2x1ZGUgICAgICAgL2V0Yy9uZ2lueC9taW1lLnR5cGVzOwogICAgZGVmYXVsdF90eXBlICBhcHBsaWNhdGlvbi9vY3RldC1zdHJlYW07CgogICAgbG9nX2Zvcm1hdCAgbWFpbiAgJyRyZW1vdGVfYWRkciAtICRyZW1vdGVfdXNlciBbJHRpbWVfbG9jYWxdICIkcmVxdWVzdCIgJwogICAgICAgICAgICAgICAgICAgICAgJyRzdGF0dXMgJGJvZHlfYnl0ZXNfc2VudCAiJGh0dHBfcmVmZXJlciIgJwogICAgICAgICAgICAgICAgICAgICAgJyIkaHR0cF91c2VyX2FnZW50IiAiJGh0dHBfeF9mb3J3YXJkZWRfZm9yIic7CgogICAgYWNjZXNzX2xvZyAgL3Zhci9sb2cvbmdpbngvYWNjZXNzLmxvZyAgbWFpbjsKCiAgICBzZW5kZmlsZSAgICAgICAgb247CiAgICAjdGNwX25vcHVzaCAgICAgb247CgogICAga2VlcGFsaXZlX3RpbWVvdXQgIDY1OwoKICAgICNnemlwICBvbjsKCiAgICBpbmNsdWRlIC9ldGMvbmdpbngvY29uZi5kLyouY29uZjsKfQo=
content|/etc/nginx/conf.d/default.conf|c2VydmVyIHsKICAgIGxpc3RlbiAgICAgICA4MDsKICAgIHNlcnZlcl9uYW1lICBsb2NhbGhvc3Q7CgogICAgI2FjY2Vzc19sb2cgIC92YXIvbG9nL25naW54L2hvc3QuYWNjZXNzLmxvZyAgbWFpbjsKCiAgICBsb2NhdGlvbiAvIHsKICAgICAgICByb290ICAgL3Vzci9zaGFyZS9uZ2lueC9odG1sOwogICAgICAgIGluZGV4ICBpbmRleC5odG1sIGluZGV4Lmh0bTsKICAgIH0KCiAgICAjZXJyb3JfcGFnZSAgNDA0ICAgICAgICAgICAgICAvNDA0Lmh0bWw7CgogICAgIyByZWRpcmVjdCBzZXJ2ZXIgZXJyb3IgcGFnZXMgdG8gdGhlIHN0YXRpYyBwYWdlIC81MHguaHRtbAogICAgIwogICAgZXJyb3JfcGFnZSAgIDUwMCA1MDIgNTAzIDUwNCAgLzUweC5odG1sOwogICAgbG9jYXRpb24gPSAvNTB4Lmh0bWwgewogICAgICAgIHJvb3QgICAvdXNyL3NoYXJlL25naW54L2h0bWw7CiAgICB9CgogICAgIyBwcm94eSB0aGUgUEhQIHNjcmlwdHMgdG8gQXBhY2hlIGxpc3RlbmluZyBvbiAxMjcuMC4wLjE6ODAKICAgICMKICAgICNsb2NhdGlvbiB+IFwucGhwJCB7CiAgICAjICAgIHByb3h5X3Bhc3MgICBodHRwOi8vMTI3LjAuMC4xOwogICAgI30KCiAgICAjIHBhc3MgdGhlIFBIUCBzY3JpcHRzIHRvIEZhc3RDR0kgc2VydmVyIGxpc3RlbmluZyBvbiAxMjcuMC4wLjE6OTAwMAogICAgIwogICAgI2xvY2F0aW9uIH4gXC5waHAkIHsKICAgICMgICAgcm9vdCAgICAgICAgICAgaHRtbDsKICAgICMgICAgZmFzdGNnaV9wYXNzICAgMTI3LjAuMC4xOjkwMDA7CiAgICAjICAgIGZhc3RjZ2lfaW5kZXggIGluZGV4LnBocDsKICAgICMgICAgZmFzdGNnaV9wYXJhbSAgU0NSSVBUX0ZJTEVOQU1FICAvc2NyaXB0cyRmYXN0Y2dpX3NjcmlwdF9uYW1lOwogICAgIyAgICBpbmNsdWRlICAgICAgICBmYXN0Y2dpX3BhcmFtczsKICAgICN9CgogICAgIyBkZW55IGFjY2VzcyB0byAuaHRhY2Nlc3MgZmlsZXMsIGlmIEFwYWNoZSdzIGRvY3VtZW50IHJvb3QKICAgICMgY29uY3VycyB3aXRoIG5naW54J3Mgb25lCiAgICAjCiAgICAjbG9jYXRpb24gfiAvXC5odCB7CiAgICAjICAgIGRlbnkgIGFsbDsKICAgICN9Cn0KCg==
[exit 0]
```

## `docker run --rm -v /capture/inputs:/in:ro --entrypoint sh nginx:latest /in/list-files.sh`

```text
entry|/|drwxr-xr-x|root|root|4096|1798407903|1|
entry|/bin|lrwxrwxrwx|root|root|7|1794169200|1|usr/bin
entry|/boot|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/dev|drwxr-xr-x|root|root|340|1798407903|5|
entry|/docker-entrypoint.d|drwxr-xr-x|root|root|4096|1797646637|1|
entry|/docker-entrypoint.sh|-rwxr-xr-x|root|root|1620|1797646615|1|
entry|/etc|drwxr-xr-x|root|root|4096|1798407903|1|
entry|/home|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/in|drwxr-xr-x|root|root|4096|1798407677|2|
entry|/lib|lrwxrwxrwx|root|root|7|1794169200|1|usr/lib
entry|/lib64|lrwxrwxrwx|root|root|9|1794169200|1|usr/lib64
entry|/media|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/mnt|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/opt|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/proc|dr-xr-xr-x|root|root|0|1798407903|183|
entry|/root|drwx------|root|root|4096|1797552000|2|
entry|/run|drwxr-xr-x|root|root|4096|1797552000|3|
entry|/sbin|lrwxrwxrwx|root|root|8|1794169200|1|usr/sbin
entry|/srv|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/sys|dr-xr-xr-x|root|root|0|1798407903|12|
entry|/tmp|drwxrwxrwt|root|root|4096|1797552000|2|
entry|/usr|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/var|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/etc|drwxr-xr-x|root|root|4096|1798407903|1|
entry|/etc/alternatives|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/apt|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/etc/bash.bashrc|-rw-r--r--|root|root|1997|1783875501|1|
entry|/etc/bindresvport.blacklist|-rw-r--r--|root|root|367|1791654999|1|
entry|/etc/ca-certificates|drwxr-xr-x|root|root|4096|1797646620|3|
entry|/etc/ca-certificates.conf|-rw-r--r--|root|root|6349|1797646622|1|
entry|/etc/cron.daily|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/debconf.conf|-rw-r--r--|root|root|2967|1741608435|1|
entry|/etc/debian_version|-rw-r--r--|root|root|5|1794169200|1|
entry|/etc/default|drwxr-xr-x|root|root|4096|1797646635|1|
entry|/etc/dpkg|drwxr-xr-x|root|root|4096|1797552000|4|
entry|/etc/environment|-rw-r--r--|root|root|0|1797552000|1|
entry|/etc/fonts|drwxr-xr-x|root|root|4096|1797646636|4|
entry|/etc/fstab|-rw-r--r--|root|root|37|1797552000|1|
entry|/etc/gai.conf|-rw-r--r--|root|root|2584|1738085493|1|
entry|/etc/group|-rw-r--r--|root|root|447|1797646617|1|
entry|/etc/group-|-rw-r--r--|root|root|434|1797552000|1|
entry|/etc/gshadow|-rw-r-----|root|shadow|374|1797646617|1|
entry|/etc/gshadow-|-rw-r-----|root|shadow|364|1797552000|1|
entry|/etc/gss|drwxr-xr-x|root|root|4096|1797646631|3|
entry|/etc/host.conf|-rw-r--r--|root|root|9|1794169200|1|
entry|/etc/init.d|drwxr-xr-x|root|root|4096|1797646635|2|
entry|/etc/issue|-rw-r--r--|root|root|27|1794169200|1|
entry|/etc/issue.net|-rw-r--r--|root|root|20|1794169200|1|
entry|/etc/kernel|drwxr-xr-x|root|root|4096|1793626894|3|
entry|/etc/ld.so.cache|-rw-r--r--|root|root|15263|1797646636|1|
entry|/etc/ld.so.conf|-rw-r--r--|root|root|34|1791654999|1|
entry|/etc/ld.so.conf.d|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/libaudit.conf|-rw-r--r--|root|root|191|1787993676|1|
entry|/etc/localtime|lrwxrwxrwx|root|root|27|1797552000|1|/usr/share/zoneinfo/Etc/UTC
entry|/etc/login.defs|-rw-r--r--|root|root|5939|1745058028|1|
entry|/etc/logrotate.d|drwxr-xr-x|root|root|4096|1797646635|1|
entry|/etc/motd|-rw-r--r--|root|root|286|1794169200|1|
entry|/etc/mtab|lrwxrwxrwx|root|root|12|1798407903|1|/proc/mounts
entry|/etc/nginx|drwxr-xr-x|root|root|4096|1797646635|3|
entry|/etc/nsswitch.conf|-rw-r--r--|root|root|494|1791654999|1|
entry|/etc/opt|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/os-release|lrwxrwxrwx|root|root|21|1794169200|1|../usr/lib/os-release
entry|/etc/pam.conf|-rw-r--r--|root|root|552|1751218846|1|
entry|/etc/pam.d|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/passwd|-rw-r--r--|root|root|890|1797646617|1|
entry|/etc/passwd-|-rw-r--r--|root|root|839|1797552000|1|
entry|/etc/profile|-rw-r--r--|root|root|828|1794169200|1|
entry|/etc/profile.d|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/etc/rc0.d|drwxr-xr-x|root|root|4096|1797646635|1|
entry|/etc/rc1.d|drwxr-xr-x|root|root|4096|1797646635|1|
entry|/etc/rc2.d|drwxr-xr-x|root|root|4096|1797646635|1|
entry|/etc/rc3.d|drwxr-xr-x|root|root|4096|1797646635|1|
entry|/etc/rc4.d|drwxr-xr-x|root|root|4096|1797646635|1|
entry|/etc/rc5.d|drwxr-xr-x|root|root|4096|1797646635|1|
entry|/etc/rc6.d|drwxr-xr-x|root|root|4096|1797646635|1|
entry|/etc/rcS.d|drwxr-xr-x|root|root|4096|1755697141|2|
entry|/etc/rmt|lrwxrwxrwx|root|root|13|1734532634|1|/usr/sbin/rmt
entry|/etc/security|drwxr-xr-x|root|root|4096|1797552000|4|
entry|/etc/selinux|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/shadow|-rw-r-----|root|shadow|494|1797646617|1|
entry|/etc/shadow-|-rw-r-----|root|shadow|474|1797552000|1|
entry|/etc/shells|-rw-r--r--|root|root|118|1797552000|1|
entry|/etc/skel|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/ssl|drwxr-xr-x|root|root|4096|1797646621|4|
entry|/etc/subgid|-rw-r--r--|root|root|0|1797552000|1|
entry|/etc/subuid|-rw-r--r--|root|root|0|1797552000|1|
entry|/etc/systemd|drwxr-xr-x|root|root|4096|1755697141|1|
entry|/etc/terminfo|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/update-motd.d|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/xattr.conf|-rw-r--r--|root|root|681|1740133751|1|
entry|/etc/.pwd.lock|-rw-------|root|root|0|1797552000|1|
entry|/etc/skel|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/skel/.bash_logout|-rw-r--r--|root|root|220|1783875501|1|
entry|/etc/skel/.bashrc|-rw-r--r--|root|root|3526|1783875501|1|
entry|/etc/skel/.profile|-rw-r--r--|root|root|807|1783875501|1|
entry|/tmp|drwxrwxrwt|root|root|4096|1797552000|2|
entry|/root|drwx------|root|root|4096|1797552000|2|
entry|/root/.bashrc|-rw-r--r--|root|root|607|1794169200|1|
entry|/root/.profile|-rw-r--r--|root|root|132|1794169200|1|
entry|/home|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/var|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/var/backups|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/var/cache|drwxr-xr-x|root|root|4096|1797646634|1|
entry|/var/lib|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/var/local|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/var/lock|lrwxrwxrwx|root|root|9|1797552000|1|/run/lock
entry|/var/log|drwxr-xr-x|root|root|4096|1797646634|1|
entry|/var/mail|drwxrwsr-x|root|mail|4096|1797552000|2|
entry|/var/opt|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/var/run|lrwxrwxrwx|root|root|4|1797552000|1|/run
entry|/var/spool|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/var/tmp|drwxrwxrwt|root|root|4096|1794169200|2|
entry|/usr|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/usr/bin|drwxr-xr-x|root|root|4096|1797646635|1|
entry|/usr/games|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/usr/include|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/usr/lib|drwxr-xr-x|root|root|4096|1797646634|1|
entry|/usr/lib64|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/usr/libexec|drwxr-xr-x|root|root|4096|1797552000|4|
entry|/usr/local|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/usr/sbin|drwxr-xr-x|root|root|4096|1797646634|1|
entry|/usr/share|drwxr-xr-x|root|root|4096|1797646634|1|
entry|/usr/src|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/usr/local/bin|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/usr/share/nginx/html|drwxr-xr-x|root|root|4096|1797646634|2|
entry|/usr/share/nginx/html/50x.html|-rw-r--r--|root|root|497|1796233944|1|
entry|/usr/share/nginx/html/index.html|-rw-r--r--|root|root|896|1796233944|1|
entry|/etc/nginx|drwxr-xr-x|root|root|4096|1797646635|3|
entry|/etc/nginx/conf.d|drwxr-xr-x|root|root|4096|1797646635|2|
entry|/etc/nginx/fastcgi_params|-rw-r--r--|root|root|1007|1796233944|1|
entry|/etc/nginx/mime.types|-rw-r--r--|root|root|5349|1796233944|1|
entry|/etc/nginx/modules|lrwxrwxrwx|root|root|22|1796234971|1|/usr/lib/nginx/modules
entry|/etc/nginx/nginx.conf|-rw-r--r--|root|root|644|1796234971|1|
entry|/etc/nginx/scgi_params|-rw-r--r--|root|root|636|1796233944|1|
entry|/etc/nginx/uwsgi_params|-rw-r--r--|root|root|664|1796233944|1|
entry|/etc/nginx/conf.d|drwxr-xr-x|root|root|4096|1797646635|2|
entry|/etc/nginx/conf.d/default.conf|-rw-r--r--|root|root|1072|1796234971|1|
entry|/docker-entrypoint.d|drwxr-xr-x|root|root|4096|1797646637|1|
entry|/docker-entrypoint.d/10-listen-on-ipv6-by-default.sh|-rwxr-xr-x|root|root|2138|1797646615|1|
entry|/docker-entrypoint.d/15-local-resolvers.envsh|-rwxr-xr-x|root|root|389|1797646615|1|
entry|/docker-entrypoint.d/20-envsubst-on-templates.sh|-rwxr-xr-x|root|root|3030|1797646615|1|
entry|/docker-entrypoint.d/30-tune-worker-processes.sh|-rwxr-xr-x|root|root|4619|1797646615|1|
content|/etc/skel/.bashrc|IyB+Ly5iYXNocmM6IGV4ZWN1dGVkIGJ5IGJhc2goMSkgZm9yIG5vbi1sb2dpbiBzaGVsbHMuCiMgc2VlIC91c3Ivc2hhcmUvZG9jL2Jhc2gvZXhhbXBsZXMvc3RhcnR1cC1maWxlcyAoaW4gdGhlIHBhY2thZ2UgYmFzaC1kb2MpCiMgZm9yIGV4YW1wbGVzCgojIElmIG5vdCBydW5uaW5nIGludGVyYWN0aXZlbHksIGRvbid0IGRvIGFueXRoaW5nCmNhc2UgJC0gaW4KICAgICppKikgOzsKICAgICAgKikgcmV0dXJuOzsKZXNhYwoKIyBkb24ndCBwdXQgZHVwbGljYXRlIGxpbmVzIG9yIGxpbmVzIHN0YXJ0aW5nIHdpdGggc3BhY2UgaW4gdGhlIGhpc3RvcnkuCiMgU2VlIGJhc2goMSkgZm9yIG1vcmUgb3B0aW9ucwpISVNUQ09OVFJPTD1pZ25vcmVib3RoCgojIGFwcGVuZCB0byB0aGUgaGlzdG9yeSBmaWxlLCBkb24ndCBvdmVyd3JpdGUgaXQKc2hvcHQgLXMgaGlzdGFwcGVuZAoKIyBmb3Igc2V0dGluZyBoaXN0b3J5IGxlbmd0aCBzZWUgSElTVFNJWkUgYW5kIEhJU1RGSUxFU0laRSBpbiBiYXNoKDEpCkhJU1RTSVpFPTEwMDAKSElTVEZJTEVTSVpFPTIwMDAKCiMgY2hlY2sgdGhlIHdpbmRvdyBzaXplIGFmdGVyIGVhY2ggY29tbWFuZCBhbmQsIGlmIG5lY2Vzc2FyeSwKIyB1cGRhdGUgdGhlIHZhbHVlcyBvZiBMSU5FUyBhbmQgQ09MVU1OUy4Kc2hvcHQgLXMgY2hlY2t3aW5zaXplCgojIElmIHNldCwgdGhlIHBhdHRlcm4gIioqIiB1c2VkIGluIGEgcGF0aG5hbWUgZXhwYW5zaW9uIGNvbnRleHQgd2lsbAojIG1hdGNoIGFsbCBmaWxlcyBhbmQgemVybyBvciBtb3JlIGRpcmVjdG9yaWVzIGFuZCBzdWJkaXJlY3Rvcmllcy4KI3Nob3B0IC1zIGdsb2JzdGFyCgojIG1ha2UgbGVzcyBtb3JlIGZyaWVuZGx5IGZvciBub24tdGV4dCBpbnB1dCBmaWxlcywgc2VlIGxlc3NwaXBlKDEpCiNbIC14IC91c3IvYmluL2xlc3NwaXBlIF0gJiYgZXZhbCAiJChTSEVMTD0vYmluL3NoIGxlc3NwaXBlKSIKCiMgc2V0IHZhcmlhYmxlIGlkZW50aWZ5aW5nIHRoZSBjaHJvb3QgeW91IHdvcmsgaW4gKHVzZWQgaW4gdGhlIHByb21wdCBiZWxvdykKaWYgWyAteiAiJHtkZWJpYW5fY2hyb290Oi19IiBdICYmIFsgLXIgL2V0Yy9kZWJpYW5fY2hyb290IF07IHRoZW4KICAgIGRlYmlhbl9jaHJvb3Q9JChjYXQgL2V0Yy9kZWJpYW5fY2hyb290KQpmaQoKIyBzZXQgYSBmYW5jeSBwcm9tcHQgKG5vbi1jb2xvciwgdW5sZXNzIHdlIGtub3cgd2UgIndhbnQiIGNvbG9yKQpjYXNlICIkVEVSTSIgaW4KICAgIHh0ZXJtLWNvbG9yfCotMjU2Y29sb3IpIGNvbG9yX3Byb21wdD15ZXM7Owplc2FjCgojIHVuY29tbWVudCBmb3IgYSBjb2xvcmVkIHByb21wdCwgaWYgdGhlIHRlcm1pbmFsIGhhcyB0aGUgY2FwYWJpbGl0eTsgdHVybmVkCiMgb2ZmIGJ5IGRlZmF1bHQgdG8gbm90IGRpc3RyYWN0IHRoZSB1c2VyOiB0aGUgZm9jdXMgaW4gYSB0ZXJtaW5hbCB3aW5kb3cKIyBzaG91bGQgYmUgb24gdGhlIG91dHB1dCBvZiBjb21tYW5kcywgbm90IG9uIHRoZSBwcm9tcHQKI2ZvcmNlX2NvbG9yX3Byb21wdD15ZXMKCmlmIFsgLW4gIiRmb3JjZV9jb2xvcl9wcm9tcHQiIF07IHRoZW4KICAgIGlmIFsgLXggL3Vzci9iaW4vdHB1dCBdICYmIHRwdXQgc2V0YWYgMSA+Ji9kZXYvbnVsbDsgdGhlbgoJIyBXZSBoYXZlIGNvbG9yIHN1cHBvcnQ7IGFzc3VtZSBpdCdzIGNvbXBsaWFudCB3aXRoIEVjbWEtNDgKCSMgKElTTy9JRUMtNjQyOSkuIChMYWNrIG9mIHN1Y2ggc3VwcG9ydCBpcyBleHRyZW1lbHkgcmFyZSwgYW5kIHN1Y2gKCSMgYSBjYXNlIHdvdWxkIHRlbmQgdG8gc3VwcG9ydCBzZXRmIHJhdGhlciB0aGFuIHNldGFmLikKCWNvbG9yX3Byb21wdD15ZXMKICAgIGVsc2UKCWNvbG9yX3Byb21wdD0KICAgIGZpCmZpCgppZiBbICIkY29sb3JfcHJvbXB0IiA9IHllcyBdOyB0aGVuCiAgICBQUzE9JyR7ZGViaWFuX2Nocm9vdDorKCRkZWJpYW5fY2hyb290KX1cW1wwMzNbMDE7MzJtXF1cdUBcaFxbXDAzM1swMG1cXTpcW1wwMzNbMDE7MzRtXF1cd1xbXDAzM1swMG1cXVwkICcKZWxzZQogICAgUFMxPScke2RlYmlhbl9jaHJvb3Q6KygkZGViaWFuX2Nocm9vdCl9XHVAXGg6XHdcJCAnCmZpCnVuc2V0IGNvbG9yX3Byb21wdCBmb3JjZV9jb2xvcl9wcm9tcHQKCiMgSWYgdGhpcyBpcyBhbiB4dGVybSBzZXQgdGhlIHRpdGxlIHRvIHVzZXJAaG9zdDpkaXIKY2FzZSAiJFRFUk0iIGluCnh0ZXJtKnxyeHZ0KikKICAgIFBTMT0iXFtcZV0wOyR7ZGViaWFuX2Nocm9vdDorKCRkZWJpYW5fY2hyb290KX1cdUBcaDogXHdcYVxdJFBTMSIKICAgIDs7CiopCiAgICA7Owplc2FjCgojIGVuYWJsZSBjb2xvciBzdXBwb3J0IG9mIGxzIGFuZCBhbHNvIGFkZCBoYW5keSBhbGlhc2VzCmlmIFsgLXggL3Vzci9iaW4vZGlyY29sb3JzIF07IHRoZW4KICAgIHRlc3QgLXIgfi8uZGlyY29sb3JzICYmIGV2YWwgIiQoZGlyY29sb3JzIC1iIH4vLmRpcmNvbG9ycykiIHx8IGV2YWwgIiQoZGlyY29sb3JzIC1iKSIKICAgIGFsaWFzIGxzPSdscyAtLWNvbG9yPWF1dG8nCiAgICAjYWxpYXMgZGlyPSdkaXIgLS1jb2xvcj1hdXRvJwogICAgI2FsaWFzIHZkaXI9J3ZkaXIgLS1jb2xvcj1hdXRvJwoKICAgICNhbGlhcyBncmVwPSdncmVwIC0tY29sb3I9YXV0bycKICAgICNhbGlhcyBmZ3JlcD0nZmdyZXAgLS1jb2xvcj1hdXRvJwogICAgI2FsaWFzIGVncmVwPSdlZ3JlcCAtLWNvbG9yPWF1dG8nCmZpCgojIGNvbG9yZWQgR0NDIHdhcm5pbmdzIGFuZCBlcnJvcnMKI2V4cG9ydCBHQ0NfQ09MT1JTPSdlcnJvcj0wMTszMTp3YXJuaW5nPTAxOzM1Om5vdGU9MDE7MzY6Y2FyZXQ9MDE7MzI6bG9jdXM9MDE6cXVvdGU9MDEnCgojIHNvbWUgbW9yZSBscyBhbGlhc2VzCiNhbGlhcyBsbD0nbHMgLWwnCiNhbGlhcyBsYT0nbHMgLUEnCiNhbGlhcyBsPSdscyAtQ0YnCgojIEFsaWFzIGRlZmluaXRpb25zLgojIFlvdSBtYXkgd2FudCB0byBwdXQgYWxsIHlvdXIgYWRkaXRpb25zIGludG8gYSBzZXBhcmF0ZSBmaWxlIGxpa2UKIyB+Ly5iYXNoX2FsaWFzZXMsIGluc3RlYWQgb2YgYWRkaW5nIHRoZW0gaGVyZSBkaXJlY3RseS4KIyBTZWUgL3Vzci9zaGFyZS9kb2MvYmFzaC1kb2MvZXhhbXBsZXMgaW4gdGhlIGJhc2gtZG9jIHBhY2thZ2UuCgppZiBbIC1mIH4vLmJhc2hfYWxpYXNlcyBdOyB0aGVuCiAgICAuIH4vLmJhc2hfYWxpYXNlcwpmaQoKIyBlbmFibGUgcHJvZ3JhbW1hYmxlIGNvbXBsZXRpb24gZmVhdHVyZXMgKHlvdSBkb24ndCBuZWVkIHRvIGVuYWJsZQojIHRoaXMsIGlmIGl0J3MgYWxyZWFkeSBlbmFibGVkIGluIC9ldGMvYmFzaC5iYXNocmMgYW5kIC9ldGMvcHJvZmlsZQojIHNvdXJjZXMgL2V0Yy9iYXNoLmJhc2hyYykuCmlmICEgc2hvcHQgLW9xIHBvc2l4OyB0aGVuCiAgaWYgWyAtZiAvdXNyL3NoYXJlL2Jhc2gtY29tcGxldGlvbi9iYXNoX2NvbXBsZXRpb24gXTsgdGhlbgogICAgLiAvdXNyL3NoYXJlL2Jhc2gtY29tcGxldGlvbi9iYXNoX2NvbXBsZXRpb24KICBlbGlmIFsgLWYgL2V0Yy9iYXNoX2NvbXBsZXRpb24gXTsgdGhlbgogICAgLiAvZXRjL2Jhc2hfY29tcGxldGlvbgogIGZpCmZpCg==
content|/etc/skel/.profile|IyB+Ly5wcm9maWxlOiBleGVjdXRlZCBieSB0aGUgY29tbWFuZCBpbnRlcnByZXRlciBmb3IgbG9naW4gc2hlbGxzLgojIFRoaXMgZmlsZSBpcyBub3QgcmVhZCBieSBiYXNoKDEpLCBpZiB+Ly5iYXNoX3Byb2ZpbGUgb3Igfi8uYmFzaF9sb2dpbgojIGV4aXN0cy4KIyBzZWUgL3Vzci9zaGFyZS9kb2MvYmFzaC9leGFtcGxlcy9zdGFydHVwLWZpbGVzIGZvciBleGFtcGxlcy4KIyB0aGUgZmlsZXMgYXJlIGxvY2F0ZWQgaW4gdGhlIGJhc2gtZG9jIHBhY2thZ2UuCgojIHRoZSBkZWZhdWx0IHVtYXNrIGlzIHNldCBpbiAvZXRjL3Byb2ZpbGU7IGZvciBzZXR0aW5nIHRoZSB1bWFzawojIGZvciBzc2ggbG9naW5zLCBpbnN0YWxsIGFuZCBjb25maWd1cmUgdGhlIGxpYnBhbS11bWFzayBwYWNrYWdlLgojdW1hc2sgMDIyCgojIGlmIHJ1bm5pbmcgYmFzaAppZiBbIC1uICIkQkFTSF9WRVJTSU9OIiBdOyB0aGVuCiAgICAjIGluY2x1ZGUgLmJhc2hyYyBpZiBpdCBleGlzdHMKICAgIGlmIFsgLWYgIiRIT01FLy5iYXNocmMiIF07IHRoZW4KCS4gIiRIT01FLy5iYXNocmMiCiAgICBmaQpmaQoKIyBzZXQgUEFUSCBzbyBpdCBpbmNsdWRlcyB1c2VyJ3MgcHJpdmF0ZSBiaW4gaWYgaXQgZXhpc3RzCmlmIFsgLWQgIiRIT01FL2JpbiIgXSA7IHRoZW4KICAgIFBBVEg9IiRIT01FL2JpbjokUEFUSCIKZmkKCiMgc2V0IFBBVEggc28gaXQgaW5jbHVkZXMgdXNlcidzIHByaXZhdGUgYmluIGlmIGl0IGV4aXN0cwppZiBbIC1kICIkSE9NRS8ubG9jYWwvYmluIiBdIDsgdGhlbgogICAgUEFUSD0iJEhPTUUvLmxvY2FsL2JpbjokUEFUSCIKZmkK
content|/etc/skel/.bash_logout|IyB+Ly5iYXNoX2xvZ291dDogZXhlY3V0ZWQgYnkgYmFzaCgxKSB3aGVuIGxvZ2luIHNoZWxsIGV4aXRzLgoKIyB3aGVuIGxlYXZpbmcgdGhlIGNvbnNvbGUgY2xlYXIgdGhlIHNjcmVlbiB0byBpbmNyZWFzZSBwcml2YWN5CgppZiBbICIkU0hMVkwiID0gMSBdOyB0aGVuCiAgICBbIC14IC91c3IvYmluL2NsZWFyX2NvbnNvbGUgXSAmJiAvdXNyL2Jpbi9jbGVhcl9jb25zb2xlIC1xCmZpCg==
content|/etc/os-release|UFJFVFRZX05BTUU9IkRlYmlhbiBHTlUvTGludXggMTMgKHRyaXhpZSkiCk5BTUU9IkRlYmlhbiBHTlUvTGludXgiClZFUlNJT05fSUQ9IjEzIgpWRVJTSU9OPSIxMyAodHJpeGllKSIKVkVSU0lPTl9DT0RFTkFNRT10cml4aWUKREVCSUFOX1ZFUlNJT05fRlVMTD0xMy44CklEPWRlYmlhbgpIT01FX1VSTD0iaHR0cHM6Ly93d3cuZGViaWFuLm9yZy8iClNVUFBPUlRfVVJMPSJodHRwczovL3d3dy5kZWJpYW4ub3JnL3N1cHBvcnQiCkJVR19SRVBPUlRfVVJMPSJodHRwczovL2J1Z3MuZGViaWFuLm9yZy8iCg==
content|/usr/lib/os-release|UFJFVFRZX05BTUU9IkRlYmlhbiBHTlUvTGludXggMTMgKHRyaXhpZSkiCk5BTUU9IkRlYmlhbiBHTlUvTGludXgiClZFUlNJT05fSUQ9IjEzIgpWRVJTSU9OPSIxMyAodHJpeGllKSIKVkVSU0lPTl9DT0RFTkFNRT10cml4aWUKREVCSUFOX1ZFUlNJT05fRlVMTD0xMy44CklEPWRlYmlhbgpIT01FX1VSTD0iaHR0cHM6Ly93d3cuZGViaWFuLm9yZy8iClNVUFBPUlRfVVJMPSJodHRwczovL3d3dy5kZWJpYW4ub3JnL3N1cHBvcnQiCkJVR19SRVBPUlRfVVJMPSJodHRwczovL2J1Z3MuZGViaWFuLm9yZy8iCg==
content|/etc/debian_version|MTMuOAo=
content|/etc/issue|RGViaWFuIEdOVS9MaW51eCAxMyBcbiBcbAoK
content|/etc/motd|ClRoZSBwcm9ncmFtcyBpbmNsdWRlZCB3aXRoIHRoZSBEZWJpYW4gR05VL0xpbnV4IHN5c3RlbSBhcmUgZnJlZSBzb2Z0d2FyZTsKdGhlIGV4YWN0IGRpc3RyaWJ1dGlvbiB0ZXJtcyBmb3IgZWFjaCBwcm9ncmFtIGFyZSBkZXNjcmliZWQgaW4gdGhlCmluZGl2aWR1YWwgZmlsZXMgaW4gL3Vzci9zaGFyZS9kb2MvKi9jb3B5cmlnaHQuCgpEZWJpYW4gR05VL0xpbnV4IGNvbWVzIHdpdGggQUJTT0xVVEVMWSBOTyBXQVJSQU5UWSwgdG8gdGhlIGV4dGVudApwZXJtaXR0ZWQgYnkgYXBwbGljYWJsZSBsYXcuCg==
content|/etc/passwd|cm9vdDp4OjA6MDpyb290Oi9yb290Oi9iaW4vYmFzaApkYWVtb246eDoxOjE6ZGFlbW9uOi91c3Ivc2JpbjovdXNyL3NiaW4vbm9sb2dpbgpiaW46eDoyOjI6YmluOi9iaW46L3Vzci9zYmluL25vbG9naW4Kc3lzOng6MzozOnN5czovZGV2Oi91c3Ivc2Jpbi9ub2xvZ2luCnN5bmM6eDo0OjY1NTM0OnN5bmM6L2JpbjovYmluL3N5bmMKZ2FtZXM6eDo1OjYwOmdhbWVzOi91c3IvZ2FtZXM6L3Vzci9zYmluL25vbG9naW4KbWFuOng6NjoxMjptYW46L3Zhci9jYWNoZS9tYW46L3Vzci9zYmluL25vbG9naW4KbHA6eDo3Ojc6bHA6L3Zhci9zcG9vbC9scGQ6L3Vzci9zYmluL25vbG9naW4KbWFpbDp4Ojg6ODptYWlsOi92YXIvbWFpbDovdXNyL3NiaW4vbm9sb2dpbgpuZXdzOng6OTo5Om5ld3M6L3Zhci9zcG9vbC9uZXdzOi91c3Ivc2Jpbi9ub2xvZ2luCnV1Y3A6eDoxMDoxMDp1dWNwOi92YXIvc3Bvb2wvdXVjcDovdXNyL3NiaW4vbm9sb2dpbgpwcm94eTp4OjEzOjEzOnByb3h5Oi9iaW46L3Vzci9zYmluL25vbG9naW4Kd3d3LWRhdGE6eDozMzozMzp3d3ctZGF0YTovdmFyL3d3dzovdXNyL3NiaW4vbm9sb2dpbgpiYWNrdXA6eDozNDozNDpiYWNrdXA6L3Zhci9iYWNrdXBzOi91c3Ivc2Jpbi9ub2xvZ2luCmxpc3Q6eDozODozODpNYWlsaW5nIExpc3QgTWFuYWdlcjovdmFyL2xpc3Q6L3Vzci9zYmluL25vbG9naW4KaXJjOng6Mzk6Mzk6aXJjZDovcnVuL2lyY2Q6L3Vzci9zYmluL25vbG9naW4KX2FwdDp4OjQyOjY1NTM0Ojovbm9uZXhpc3RlbnQ6L3Vzci9zYmluL25vbG9naW4Kbm9ib2R5Ong6NjU1MzQ6NjU1MzQ6bm9ib2R5Oi9ub25leGlzdGVudDovdXNyL3NiaW4vbm9sb2dpbgpuZ2lueDp4OjEwMToxMDE6bmdpbnggdXNlcjovbm9uZXhpc3RlbnQ6L2Jpbi9mYWxzZQo=
content|/etc/group|cm9vdDp4OjA6CmRhZW1vbjp4OjE6CmJpbjp4OjI6CnN5czp4OjM6CmFkbTp4OjQ6CnR0eTp4OjU6CmRpc2s6eDo2OgpscDp4Ojc6Cm1haWw6eDo4OgpuZXdzOng6OToKdXVjcDp4OjEwOgptYW46eDoxMjoKcHJveHk6eDoxMzoKa21lbTp4OjE1OgpkaWFsb3V0Ong6MjA6CmZheDp4OjIxOgp2b2ljZTp4OjIyOgpjZHJvbTp4OjI0OgpmbG9wcHk6eDoyNToKdGFwZTp4OjI2OgpzdWRvOng6Mjc6CmF1ZGlvOng6Mjk6CmRpcDp4OjMwOgp3d3ctZGF0YTp4OjMzOgpiYWNrdXA6eDozNDoKb3BlcmF0b3I6eDozNzoKbGlzdDp4OjM4OgppcmM6eDozOToKc3JjOng6NDA6CnNoYWRvdzp4OjQyOgp1dG1wOng6NDM6CnZpZGVvOng6NDQ6CnNhc2w6eDo0NToKcGx1Z2Rldjp4OjQ2OgpzdGFmZjp4OjUwOgpnYW1lczp4OjYwOgp1c2Vyczp4OjEwMDoKbm9ncm91cDp4OjY1NTM0OgpuZ2lueDp4OjEwMToK
content|/usr/share/nginx/html/index.html|PCFET0NUWVBFIGh0bWw+CjxodG1sPgo8aGVhZD4KPHRpdGxlPldlbGNvbWUgdG8gbmdpbnghPC90aXRsZT4KPHN0eWxlPgpodG1sIHsgY29sb3Itc2NoZW1lOiBsaWdodCBkYXJrOyB9CmJvZHkgeyB3aWR0aDogMzVlbTsgbWFyZ2luOiAwIGF1dG87CmZvbnQtZmFtaWx5OiBUYWhvbWEsIFZlcmRhbmEsIEFyaWFsLCBzYW5zLXNlcmlmOyB9Cjwvc3R5bGU+CjwvaGVhZD4KPGJvZHk+CjxoMT5XZWxjb21lIHRvIG5naW54ITwvaDE+CjxwPklmIHlvdSBzZWUgdGhpcyBwYWdlLCBuZ2lueCBpcyBzdWNjZXNzZnVsbHkgaW5zdGFsbGVkIGFuZCB3b3JraW5nLgpGdXJ0aGVyIGNvbmZpZ3VyYXRpb24gaXMgcmVxdWlyZWQgZm9yIHRoZSB3ZWIgc2VydmVyLCByZXZlcnNlIHByb3h5LCAKQVBJIGdhdGV3YXksIGxvYWQgYmFsYW5jZXIsIGNvbnRlbnQgY2FjaGUsIG9yIG90aGVyIGZlYXR1cmVzLjwvcD4KCjxwPkZvciBvbmxpbmUgZG9jdW1lbnRhdGlvbiBhbmQgc3VwcG9ydCBwbGVhc2UgcmVmZXIgdG8KPGEgaHJlZj0iaHR0cHM6Ly9uZ2lueC5vcmcvIj5uZ2lueC5vcmc8L2E+Ljxici8+ClRvIGVuZ2FnZSB3aXRoIHRoZSBjb21tdW5pdHkgcGxlYXNlIHZpc2l0CjxhIGhyZWY9Imh0dHBzOi8vY29tbXVuaXR5Lm5naW54Lm9yZy8iPmNvbW11bml0eS5uZ2lueC5vcmc8L2E+Ljxici8+CkZvciBlbnRlcnByaXNlIGdyYWRlIHN1cHBvcnQsIHByb2Zlc3Npb25hbCBzZXJ2aWNlcywgYWRkaXRpb25hbCAKc2VjdXJpdHkgZmVhdHVyZXMgYW5kIGNhcGFiaWxpdGllcyBwbGVhc2UgcmVmZXIgdG8KPGEgaHJlZj0iaHR0cHM6Ly9mNS5jb20vbmdpbngiPmY1LmNvbS9uZ2lueDwvYT4uPC9wPgoKPHA+PGVtPlRoYW5rIHlvdSBmb3IgdXNpbmcgbmdpbnguPC9lbT48L3A+CjwvYm9keT4KPC9odG1sPgo=
content|/usr/share/nginx/html/50x.html|PCFET0NUWVBFIGh0bWw+CjxodG1sPgo8aGVhZD4KPHRpdGxlPkVycm9yPC90aXRsZT4KPHN0eWxlPgpodG1sIHsgY29sb3Itc2NoZW1lOiBsaWdodCBkYXJrOyB9CmJvZHkgeyB3aWR0aDogMzVlbTsgbWFyZ2luOiAwIGF1dG87CmZvbnQtZmFtaWx5OiBUYWhvbWEsIFZlcmRhbmEsIEFyaWFsLCBzYW5zLXNlcmlmOyB9Cjwvc3R5bGU+CjwvaGVhZD4KPGJvZHk+CjxoMT5BbiBlcnJvciBvY2N1cnJlZC48L2gxPgo8cD5Tb3JyeSwgdGhlIHBhZ2UgeW91IGFyZSBsb29raW5nIGZvciBpcyBjdXJyZW50bHkgdW5hdmFpbGFibGUuPGJyLz4KUGxlYXNlIHRyeSBhZ2FpbiBsYXRlci48L3A+CjxwPklmIHlvdSBhcmUgdGhlIHN5c3RlbSBhZG1pbmlzdHJhdG9yIG9mIHRoaXMgcmVzb3VyY2UgdGhlbiB5b3Ugc2hvdWxkIGNoZWNrCnRoZSBlcnJvciBsb2cgZm9yIGRldGFpbHMuPC9wPgo8cD48ZW0+RmFpdGhmdWxseSB5b3VycywgbmdpbnguPC9lbT48L3A+CjwvYm9keT4KPC9odG1sPgo=
content|/etc/nginx/nginx.conf|CnVzZXIgIG5naW54Owp3b3JrZXJfcHJvY2Vzc2VzICBhdXRvOwoKZXJyb3JfbG9nICAvdmFyL2xvZy9uZ2lueC9lcnJvci5sb2cgbm90aWNlOwpwaWQgICAgICAgIC9ydW4vbmdpbngucGlkOwoKCmV2ZW50cyB7CiAgICB3b3JrZXJfY29ubmVjdGlvbnMgIDEwMjQ7Cn0KCgpodHRwIHsKICAgIGluY2x1ZGUgICAgICAgL2V0Yy9uZ2lueC9taW1lLnR5cGVzOwogICAgZGVmYXVsdF90eXBlICBhcHBsaWNhdGlvbi9vY3RldC1zdHJlYW07CgogICAgbG9nX2Zvcm1hdCAgbWFpbiAgJyRyZW1vdGVfYWRkciAtICRyZW1vdGVfdXNlciBbJHRpbWVfbG9jYWxdICIkcmVxdWVzdCIgJwogICAgICAgICAgICAgICAgICAgICAgJyRzdGF0dXMgJGJvZHlfYnl0ZXNfc2VudCAiJGh0dHBfcmVmZXJlciIgJwogICAgICAgICAgICAgICAgICAgICAgJyIkaHR0cF91c2VyX2FnZW50IiAiJGh0dHBfeF9mb3J3YXJkZWRfZm9yIic7CgogICAgYWNjZXNzX2xvZyAgL3Zhci9sb2cvbmdpbngvYWNjZXNzLmxvZyAgbWFpbjsKCiAgICBzZW5kZmlsZSAgICAgICAgb247CiAgICAjdGNwX25vcHVzaCAgICAgb247CgogICAga2VlcGFsaXZlX3RpbWVvdXQgIDY1OwoKICAgICNnemlwICBvbjsKCiAgICBpbmNsdWRlIC9ldGMvbmdpbngvY29uZi5kLyouY29uZjsKfQo=
content|/etc/nginx/conf.d/default.conf|c2VydmVyIHsKICAgIGxpc3RlbiAgICAgICA4MDsKICAgIHNlcnZlcl9uYW1lICBsb2NhbGhvc3Q7CgogICAgI2FjY2Vzc19sb2cgIC92YXIvbG9nL25naW54L2hvc3QuYWNjZXNzLmxvZyAgbWFpbjsKCiAgICBsb2NhdGlvbiAvIHsKICAgICAgICByb290ICAgL3Vzci9zaGFyZS9uZ2lueC9odG1sOwogICAgICAgIGluZGV4ICBpbmRleC5odG1sIGluZGV4Lmh0bTsKICAgIH0KCiAgICAjZXJyb3JfcGFnZSAgNDA0ICAgICAgICAgICAgICAvNDA0Lmh0bWw7CgogICAgIyByZWRpcmVjdCBzZXJ2ZXIgZXJyb3IgcGFnZXMgdG8gdGhlIHN0YXRpYyBwYWdlIC81MHguaHRtbAogICAgIwogICAgZXJyb3JfcGFnZSAgIDUwMCA1MDIgNTAzIDUwNCAgLzUweC5odG1sOwogICAgbG9jYXRpb24gPSAvNTB4Lmh0bWwgewogICAgICAgIHJvb3QgICAvdXNyL3NoYXJlL25naW54L2h0bWw7CiAgICB9CgogICAgIyBwcm94eSB0aGUgUEhQIHNjcmlwdHMgdG8gQXBhY2hlIGxpc3RlbmluZyBvbiAxMjcuMC4wLjE6ODAKICAgICMKICAgICNsb2NhdGlvbiB+IFwucGhwJCB7CiAgICAjICAgIHByb3h5X3Bhc3MgICBodHRwOi8vMTI3LjAuMC4xOwogICAgI30KCiAgICAjIHBhc3MgdGhlIFBIUCBzY3JpcHRzIHRvIEZhc3RDR0kgc2VydmVyIGxpc3RlbmluZyBvbiAxMjcuMC4wLjE6OTAwMAogICAgIwogICAgI2xvY2F0aW9uIH4gXC5waHAkIHsKICAgICMgICAgcm9vdCAgICAgICAgICAgaHRtbDsKICAgICMgICAgZmFzdGNnaV9wYXNzICAgMTI3LjAuMC4xOjkwMDA7CiAgICAjICAgIGZhc3RjZ2lfaW5kZXggIGluZGV4LnBocDsKICAgICMgICAgZmFzdGNnaV9wYXJhbSAgU0NSSVBUX0ZJTEVOQU1FICAvc2NyaXB0cyRmYXN0Y2dpX3NjcmlwdF9uYW1lOwogICAgIyAgICBpbmNsdWRlICAgICAgICBmYXN0Y2dpX3BhcmFtczsKICAgICN9CgogICAgIyBkZW55IGFjY2VzcyB0byAuaHRhY2Nlc3MgZmlsZXMsIGlmIEFwYWNoZSdzIGRvY3VtZW50IHJvb3QKICAgICMgY29uY3VycyB3aXRoIG5naW54J3Mgb25lCiAgICAjCiAgICAjbG9jYXRpb24gfiAvXC5odCB7CiAgICAjICAgIGRlbnkgIGFsbDsKICAgICN9Cn0KCg==
[exit 0]
```

## `docker run --rm -v /capture/inputs:/in:ro --entrypoint sh redis:alpine /in/list-files.sh`

```text
entry|/|drwxr-xr-x|root|root|4096|1798407908|1|
entry|/bin|drwxr-xr-x|root|root|4096|1796754089|1|
entry|/data|drwxr-xr-x|redis|redis|4096|1796754090|2|
entry|/dev|drwxr-xr-x|root|root|340|1798407908|5|
entry|/etc|drwxr-xr-x|root|root|4096|1798407908|1|
entry|/home|drwxr-xr-x|root|root|4096|1796752943|1|
entry|/in|drwxr-xr-x|root|root|4096|1798407677|2|
entry|/lib|drwxr-xr-x|root|root|4096|1793870359|1|
entry|/media|drwxr-xr-x|root|root|4096|1793870359|5|
entry|/mnt|drwxr-xr-x|root|root|4096|1793870359|2|
entry|/opt|drwxr-xr-x|root|root|4096|1793870359|2|
entry|/proc|dr-xr-xr-x|root|root|0|1798407908|183|
entry|/root|drwx------|root|root|4096|1793870359|2|
entry|/run|drwxr-xr-x|root|root|4096|1793870359|3|
entry|/sbin|drwxr-xr-x|root|root|4096|1793870360|2|
entry|/srv|drwxr-xr-x|root|root|4096|1793870359|2|
entry|/sys|dr-xr-xr-x|root|root|0|1798407908|12|
entry|/tmp|drwxrwxrwt|root|root|4096|1793870359|2|
entry|/usr|drwxr-xr-x|root|root|4096|1796754089|1|
entry|/var|drwxr-xr-x|root|root|4096|1793870359|1|
entry|/etc|drwxr-xr-x|root|root|4096|1798407908|1|
entry|/etc/alpine-release|-rw-r--r--|root|root|7|1793870223|1|
entry|/etc/apk|drwxr-xr-x|root|root|4096|1796754089|1|
entry|/etc/busybox-paths.d|drwxr-xr-x|root|root|4096|1793870359|2|
entry|/etc/crontabs|drwxr-xr-x|root|root|4096|1793870359|2|
entry|/etc/fstab|-rw-r--r--|root|root|89|1774422169|1|
entry|/etc/group|-rw-r--r--|root|root|529|1796752943|1|
entry|/etc/group-|-rw-r--r--|root|root|524|1796752943|1|
entry|/etc/inittab|-rw-r--r--|root|root|570|1774422169|1|
entry|/etc/issue|-rw-r--r--|root|root|51|1793870223|1|
entry|/etc/logrotate.d|drwxr-xr-x|root|root|4096|1793870359|2|
entry|/etc/modprobe.d|drwxr-xr-x|root|root|4096|1793870359|2|
entry|/etc/modules|-rw-r--r--|root|root|15|1774422169|1|
entry|/etc/modules-load.d|drwxr-xr-x|root|root|4096|1793870359|2|
entry|/etc/motd|-rw-r--r--|root|root|284|1774422169|1|
entry|/etc/mtab|lrwxrwxrwx|root|root|12|1798407908|1|/proc/mounts
entry|/etc/network|drwxr-xr-x|root|root|4096|1793870359|8|
entry|/etc/nsswitch.conf|-rw-r--r--|root|root|205|1774422169|1|
entry|/etc/opt|drwxr-xr-x|root|root|4096|1793870359|2|
entry|/etc/os-release|lrwxrwxrwx|root|root|21|1793870359|1|../usr/lib/os-release
entry|/etc/passwd|-rw-r--r--|root|root|746|1796752943|1|
entry|/etc/passwd-|-rw-r--r--|root|root|702|1774422169|1|
entry|/etc/periodic|drwxr-xr-x|root|root|4096|1793870359|7|
entry|/etc/profile|-rw-r--r--|root|root|547|1774422169|1|
entry|/etc/profile.d|drwxr-xr-x|root|root|4096|1793870359|2|
entry|/etc/protocols|-rw-r--r--|root|root|3144|1774422169|1|
entry|/etc/secfixes.d|drwxr-xr-x|root|root|4096|1793870359|2|
entry|/etc/securetty|-rw-r--r--|root|root|156|1765894768|1|
entry|/etc/services|-rw-r--r--|root|root|12813|1774422169|1|
entry|/etc/shadow|-rw-r-----|root|shadow|287|1796752943|1|
entry|/etc/shadow-|-rw-r-----|root|shadow|260|1793870360|1|
entry|/etc/shells|-rw-r--r--|root|root|38|1796754089|1|
entry|/etc/ssl|drwxr-xr-x|root|root|4096|1796753465|1|
entry|/etc/ssl1.1|drwxr-xr-x|root|root|4096|1793870359|2|
entry|/etc/sysctl.conf|-rw-r--r--|root|root|53|1774422169|1|
entry|/etc/sysctl.d|drwxr-xr-x|root|root|4096|1793870359|2|
entry|/etc/udhcpc|drwxr-xr-x|root|root|4096|1793870359|2|
entry|/tmp|drwxrwxrwt|root|root|4096|1793870359|2|
entry|/root|drwx------|root|root|4096|1793870359|2|
entry|/home|drwxr-xr-x|root|root|4096|1796752943|1|
entry|/home/redis|drwxr-sr-x|redis|redis|4096|1796752943|2|
entry|/var|drwxr-xr-x|root|root|4096|1793870359|1|
entry|/var/cache|drwxr-xr-x|root|root|4096|1793870359|4|
entry|/var/empty|dr-xr-xr-x|root|root|4096|1793870359|2|
entry|/var/lib|drwxr-xr-x|root|root|4096|1793870359|3|
entry|/var/local|drwxr-xr-x|root|root|4096|1793870359|2|
entry|/var/lock|lrwxrwxrwx|root|root|11|1793870359|1|../run/lock
entry|/var/log|drwxr-xr-x|root|root|4096|1796752943|1|
entry|/var/mail|drwxr-xr-x|root|root|4096|1793870359|2|
entry|/var/opt|drwxr-xr-x|root|root|4096|1793870359|2|
entry|/var/run|lrwxrwxrwx|root|root|6|1793870359|1|../run
entry|/var/spool|drwxr-xr-x|root|root|4096|1793870359|3|
entry|/var/tmp|drwxrwxrwt|root|root|4096|1793870359|2|
entry|/usr|drwxr-xr-x|root|root|4096|1796754089|1|
entry|/usr/bin|drwxr-xr-x|root|root|4096|1796754089|1|
entry|/usr/lib|drwxr-xr-x|root|root|4096|1796754089|1|
entry|/usr/local|drwxr-xr-x|root|root|4096|1796753496|1|
entry|/usr/sbin|drwxr-xr-x|root|root|4096|1796754089|1|
entry|/usr/share|drwxr-xr-x|root|root|4096|1796752944|1|
entry|/usr/src|drwxr-xr-x|root|root|4096|1796754089|2|
entry|/usr/local/bin|drwxr-xr-x|root|root|4096|1796754090|1|
entry|/usr/local/bin/docker-entrypoint.sh|-rwxr-xr-x|root|root|5065|1796752942|1|
entry|/usr/local/bin/redis-benchmark|-rwxr-xr-x|root|root|6931120|1796754085|1|
entry|/usr/local/bin/redis-check-aof|lrwxrwxrwx|root|root|12|1796754085|1|redis-server
entry|/usr/local/bin/redis-check-rdb|lrwxrwxrwx|root|root|12|1796754085|1|redis-server
entry|/usr/local/bin/redis-cli|-rwxr-xr-x|root|root|8044608|1796754085|1|
entry|/usr/local/bin/redis-sentinel|lrwxrwxrwx|root|root|12|1796754085|1|redis-server
entry|/usr/local/bin/redis-server|-rwxr-xr-x|root|root|26682416|1796754085|1|
entry|/data|drwxr-xr-x|redis|redis|4096|1796754090|2|
content|/etc/os-release|TkFNRT0iQWxwaW5lIExpbnV4IgpJRD1hbHBpbmUKVkVSU0lPTl9JRD0zLjIzLjgKUFJFVFRZX05BTUU9IkFscGluZSBMaW51eCB2My4yMyIKSE9NRV9VUkw9Imh0dHBzOi8vYWxwaW5lbGludXgub3JnLyIKQlVHX1JFUE9SVF9VUkw9Imh0dHBzOi8vZ2l0bGFiLmFscGluZWxpbnV4Lm9yZy9hbHBpbmUvYXBvcnRzLy0vaXNzdWVzIgo=
content|/usr/lib/os-release|TkFNRT0iQWxwaW5lIExpbnV4IgpJRD1hbHBpbmUKVkVSU0lPTl9JRD0zLjIzLjgKUFJFVFRZX05BTUU9IkFscGluZSBMaW51eCB2My4yMyIKSE9NRV9VUkw9Imh0dHBzOi8vYWxwaW5lbGludXgub3JnLyIKQlVHX1JFUE9SVF9VUkw9Imh0dHBzOi8vZ2l0bGFiLmFscGluZWxpbnV4Lm9yZy9hbHBpbmUvYXBvcnRzLy0vaXNzdWVzIgo=
content|/etc/alpine-release|My4yMy44Cg==
content|/etc/issue|V2VsY29tZSB0byBBbHBpbmUgTGludXggMy4yMwpLZXJuZWwgXHIgb24gXG0gKFxsKQoK
content|/etc/motd|V2VsY29tZSB0byBBbHBpbmUhCgpUaGUgQWxwaW5lIFdpa2kgY29udGFpbnMgYSBsYXJnZSBhbW91bnQgb2YgaG93LXRvIGd1aWRlcyBhbmQgZ2VuZXJhbAppbmZvcm1hdGlvbiBhYm91dCBhZG1pbmlzdHJhdGluZyBBbHBpbmUgc3lzdGVtcy4KU2VlIDxodHRwczovL3dpa2kuYWxwaW5lbGludXgub3JnLz4uCgpZb3UgY2FuIHNldHVwIHRoZSBzeXN0ZW0gd2l0aCB0aGUgY29tbWFuZDogc2V0dXAtYWxwaW5lCgpZb3UgbWF5IGNoYW5nZSB0aGlzIG1lc3NhZ2UgYnkgZWRpdGluZyAvZXRjL21vdGQuCgo=
content|/etc/passwd|cm9vdDp4OjA6MDpyb290Oi9yb290Oi9iaW4vc2gKYmluOng6MToxOmJpbjovYmluOi9zYmluL25vbG9naW4KZGFlbW9uOng6MjoyOmRhZW1vbjovc2Jpbjovc2Jpbi9ub2xvZ2luCmxwOng6NDo3OmxwOi92YXIvc3Bvb2wvbHBkOi9zYmluL25vbG9naW4Kc3luYzp4OjU6MDpzeW5jOi9zYmluOi9iaW4vc3luYwpzaHV0ZG93bjp4OjY6MDpzaHV0ZG93bjovc2Jpbjovc2Jpbi9zaHV0ZG93bgpoYWx0Ong6NzowOmhhbHQ6L3NiaW46L3NiaW4vaGFsdAptYWlsOng6ODoxMjptYWlsOi92YXIvbWFpbDovc2Jpbi9ub2xvZ2luCm5ld3M6eDo5OjEzOm5ld3M6L3Vzci9saWIvbmV3czovc2Jpbi9ub2xvZ2luCnV1Y3A6eDoxMDoxNDp1dWNwOi92YXIvc3Bvb2wvdXVjcHB1YmxpYzovc2Jpbi9ub2xvZ2luCmNyb246eDoxNjoxNjpjcm9uOi92YXIvc3Bvb2wvY3Jvbjovc2Jpbi9ub2xvZ2luCmZ0cDp4OjIxOjIxOjovdmFyL2xpYi9mdHA6L3NiaW4vbm9sb2dpbgpzc2hkOng6MjI6MjI6c3NoZDovZGV2L251bGw6L3NiaW4vbm9sb2dpbgpnYW1lczp4OjM1OjM1OmdhbWVzOi91c3IvZ2FtZXM6L3NiaW4vbm9sb2dpbgpudHA6eDoxMjM6MTIzOk5UUDovdmFyL2VtcHR5Oi9zYmluL25vbG9naW4KZ3Vlc3Q6eDo0MDU6MTAwOmd1ZXN0Oi9kZXYvbnVsbDovc2Jpbi9ub2xvZ2luCm5vYm9keTp4OjY1NTM0OjY1NTM0Om5vYm9keTovOi9zYmluL25vbG9naW4KcmVkaXM6eDo5OTk6MTAwMDo6L2hvbWUvcmVkaXM6L3NiaW4vbm9sb2dpbgo=
content|/etc/group|cm9vdDp4OjA6cm9vdApiaW46eDoxOnJvb3QsYmluLGRhZW1vbgpkYWVtb246eDoyOnJvb3QsYmluLGRhZW1vbgpzeXM6eDozOnJvb3QsYmluCmFkbTp4OjQ6cm9vdCxkYWVtb24KdHR5Ong6NToKZGlzazp4OjY6cm9vdApscDp4Ojc6bHAKa21lbTp4Ojk6CndoZWVsOng6MTA6cm9vdApmbG9wcHk6eDoxMTpyb290Cm1haWw6eDoxMjptYWlsCm5ld3M6eDoxMzpuZXdzCnV1Y3A6eDoxNDp1dWNwCmNyb246eDoxNjpjcm9uCmF1ZGlvOng6MTg6CmNkcm9tOng6MTk6CmRpYWxvdXQ6eDoyMDpyb290CmZ0cDp4OjIxOgpzc2hkOng6MjI6CmlucHV0Ong6MjM6CnRhcGU6eDoyNjpyb290CnZpZGVvOng6Mjc6cm9vdApuZXRkZXY6eDoyODoKa3ZtOng6MzQ6a3ZtCmdhbWVzOng6MzU6CnNoYWRvdzp4OjQyOgp3d3ctZGF0YTp4OjgyOgp1c2Vyczp4OjEwMDpnYW1lcwpudHA6eDoxMjM6CmFidWlsZDp4OjMwMDoKdXRtcDp4OjQwNjoKcGluZzp4Ojk5OToKbm9ncm91cDp4OjY1NTMzOgpub2JvZHk6eDo2NTUzNDoKcmVkaXM6eDoxMDAwOnJlZGlzCg==
[exit 0]
```

## `docker run --rm -v /capture/inputs:/in:ro --entrypoint sh redis:latest /in/list-files.sh`

```text
entry|/|drwxr-xr-x|root|root|4096|1798407911|1|
entry|/bin|lrwxrwxrwx|root|root|7|1794169200|1|usr/bin
entry|/boot|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/data|drwxr-xr-x|redis|redis|4096|1797647982|2|
entry|/dev|drwxr-xr-x|root|root|340|1798407911|5|
entry|/etc|drwxr-xr-x|root|root|4096|1798407910|1|
entry|/home|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/in|drwxr-xr-x|root|root|4096|1798407677|2|
entry|/lib|lrwxrwxrwx|root|root|7|1794169200|1|usr/lib
entry|/lib64|lrwxrwxrwx|root|root|9|1794169200|1|usr/lib64
entry|/media|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/mnt|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/opt|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/proc|dr-xr-xr-x|root|root|0|1798407911|183|
entry|/root|drwx------|root|root|4096|1797647966|1|
entry|/run|drwxr-xr-x|root|root|4096|1797552000|3|
entry|/sbin|lrwxrwxrwx|root|root|8|1794169200|1|usr/sbin
entry|/srv|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/sys|dr-xr-xr-x|root|root|0|1798407911|12|
entry|/tmp|drwxrwxrwt|root|root|4096|1797552000|2|
entry|/usr|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/var|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/etc|drwxr-xr-x|root|root|4096|1798407910|1|
entry|/etc/alternatives|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/apt|drwxr-xr-x|root|root|4096|1797552000|8|
entry|/etc/bash.bashrc|-rw-r--r--|root|root|1997|1783875501|1|
entry|/etc/bindresvport.blacklist|-rw-r--r--|root|root|367|1791654999|1|
entry|/etc/cron.daily|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/debconf.conf|-rw-r--r--|root|root|2967|1741608435|1|
entry|/etc/debian_version|-rw-r--r--|root|root|5|1794169200|1|
entry|/etc/default|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/dpkg|drwxr-xr-x|root|root|4096|1797552000|4|
entry|/etc/environment|-rw-r--r--|root|root|0|1797552000|1|
entry|/etc/fstab|-rw-r--r--|root|root|37|1797552000|1|
entry|/etc/gai.conf|-rw-r--r--|root|root|2584|1738085493|1|
entry|/etc/group|-rw-r--r--|root|root|447|1797647533|1|
entry|/etc/group-|-rw-r--r--|root|root|434|1797552000|1|
entry|/etc/gshadow|-rw-r-----|root|shadow|374|1797647533|1|
entry|/etc/gshadow-|-rw-r-----|root|shadow|364|1797552000|1|
entry|/etc/host.conf|-rw-r--r--|root|root|9|1794169200|1|
entry|/etc/issue|-rw-r--r--|root|root|27|1794169200|1|
entry|/etc/issue.net|-rw-r--r--|root|root|20|1794169200|1|
entry|/etc/kernel|drwxr-xr-x|root|root|4096|1793626894|3|
entry|/etc/ld.so.cache|-rw-r--r--|root|root|4095|1797647980|1|
entry|/etc/ld.so.conf|-rw-r--r--|root|root|34|1791654999|1|
entry|/etc/ld.so.conf.d|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/libaudit.conf|-rw-r--r--|root|root|191|1787993676|1|
entry|/etc/localtime|lrwxrwxrwx|root|root|27|1797552000|1|/usr/share/zoneinfo/Etc/UTC
entry|/etc/login.defs|-rw-r--r--|root|root|5939|1745058028|1|
entry|/etc/logrotate.d|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/motd|-rw-r--r--|root|root|286|1794169200|1|
entry|/etc/mtab|lrwxrwxrwx|root|root|12|1798407910|1|/proc/mounts
entry|/etc/nsswitch.conf|-rw-r--r--|root|root|494|1791654999|1|
entry|/etc/opt|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/os-release|lrwxrwxrwx|root|root|21|1794169200|1|../usr/lib/os-release
entry|/etc/pam.conf|-rw-r--r--|root|root|552|1751218846|1|
entry|/etc/pam.d|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/passwd|-rw-r--r--|root|root|876|1797647533|1|
entry|/etc/passwd-|-rw-r--r--|root|root|839|1797552000|1|
entry|/etc/profile|-rw-r--r--|root|root|828|1794169200|1|
entry|/etc/profile.d|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/etc/rc0.d|drwxr-xr-x|root|root|4096|1755697141|2|
entry|/etc/rc1.d|drwxr-xr-x|root|root|4096|1755697141|2|
entry|/etc/rc2.d|drwxr-xr-x|root|root|4096|1755697141|2|
entry|/etc/rc3.d|drwxr-xr-x|root|root|4096|1755697141|2|
entry|/etc/rc4.d|drwxr-xr-x|root|root|4096|1755697141|2|
entry|/etc/rc5.d|drwxr-xr-x|root|root|4096|1755697141|2|
entry|/etc/rc6.d|drwxr-xr-x|root|root|4096|1755697141|2|
entry|/etc/rcS.d|drwxr-xr-x|root|root|4096|1755697141|2|
entry|/etc/rmt|lrwxrwxrwx|root|root|13|1734532634|1|/usr/sbin/rmt
entry|/etc/security|drwxr-xr-x|root|root|4096|1797552000|4|
entry|/etc/selinux|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/shadow|-rw-r-----|root|shadow|494|1797647533|1|
entry|/etc/shadow-|-rw-r-----|root|shadow|474|1797552000|1|
entry|/etc/shells|-rw-r--r--|root|root|118|1797552000|1|
entry|/etc/skel|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/subgid|-rw-r--r--|root|root|0|1797552000|1|
entry|/etc/subuid|-rw-r--r--|root|root|0|1797552000|1|
entry|/etc/systemd|drwxr-xr-x|root|root|4096|1755697141|4|
entry|/etc/terminfo|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/update-motd.d|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/xattr.conf|-rw-r--r--|root|root|681|1740133751|1|
entry|/etc/.pwd.lock|-rw-------|root|root|0|1797552000|1|
entry|/etc/skel|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/skel/.bash_logout|-rw-r--r--|root|root|220|1783875501|1|
entry|/etc/skel/.bashrc|-rw-r--r--|root|root|3526|1783875501|1|
entry|/etc/skel/.profile|-rw-r--r--|root|root|807|1783875501|1|
entry|/tmp|drwxrwxrwt|root|root|4096|1797552000|2|
entry|/root|drwx------|root|root|4096|1797647966|1|
entry|/root/.bashrc|-rw-r--r--|root|root|607|1794169200|1|
entry|/root/.profile|-rw-r--r--|root|root|132|1794169200|1|
entry|/root/.wget-hsts|-rw-r--r--|root|root|165|1797647573|1|
entry|/home|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/var|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/var/backups|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/var/cache|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/var/lib|drwxr-xr-x|root|root|4096|1797647979|1|
entry|/var/local|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/var/lock|lrwxrwxrwx|root|root|9|1797552000|1|/run/lock
entry|/var/log|drwxr-xr-x|root|root|4096|1797647548|1|
entry|/var/mail|drwxrwsr-x|root|mail|4096|1797552000|2|
entry|/var/opt|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/var/run|lrwxrwxrwx|root|root|4|1797552000|1|/run
entry|/var/spool|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/var/tmp|drwxrwxrwt|root|root|4096|1794169200|2|
entry|/usr|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/usr/bin|drwxr-xr-x|root|root|12288|1797552000|2|
entry|/usr/games|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/usr/include|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/usr/lib|drwxr-xr-x|root|root|4096|1797552000|11|
entry|/usr/lib64|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/usr/libexec|drwxr-xr-x|root|root|4096|1797552000|4|
entry|/usr/local|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/usr/sbin|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/usr/share|drwxr-xr-x|root|root|4096|1797552000|35|
entry|/usr/src|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/usr/local/bin|drwxr-xr-x|root|root|4096|1797647982|1|
entry|/usr/local/bin/docker-entrypoint.sh|-rwxr-xr-x|root|root|5075|1797647533|1|
entry|/usr/local/bin/redis-benchmark|-rwxr-xr-x|root|root|6836056|1797647966|1|
entry|/usr/local/bin/redis-check-aof|lrwxrwxrwx|root|root|12|1797647966|1|redis-server
entry|/usr/local/bin/redis-check-rdb|lrwxrwxrwx|root|root|12|1797647966|1|redis-server
entry|/usr/local/bin/redis-cli|-rwxr-xr-x|root|root|8004992|1797647966|1|
entry|/usr/local/bin/redis-sentinel|lrwxrwxrwx|root|root|12|1797647966|1|redis-server
entry|/usr/local/bin/redis-server|-rwxr-xr-x|root|root|26090920|1797647966|1|
entry|/data|drwxr-xr-x|redis|redis|4096|1797647982|2|
content|/etc/skel/.bashrc|IyB+Ly5iYXNocmM6IGV4ZWN1dGVkIGJ5IGJhc2goMSkgZm9yIG5vbi1sb2dpbiBzaGVsbHMuCiMgc2VlIC91c3Ivc2hhcmUvZG9jL2Jhc2gvZXhhbXBsZXMvc3RhcnR1cC1maWxlcyAoaW4gdGhlIHBhY2thZ2UgYmFzaC1kb2MpCiMgZm9yIGV4YW1wbGVzCgojIElmIG5vdCBydW5uaW5nIGludGVyYWN0aXZlbHksIGRvbid0IGRvIGFueXRoaW5nCmNhc2UgJC0gaW4KICAgICppKikgOzsKICAgICAgKikgcmV0dXJuOzsKZXNhYwoKIyBkb24ndCBwdXQgZHVwbGljYXRlIGxpbmVzIG9yIGxpbmVzIHN0YXJ0aW5nIHdpdGggc3BhY2UgaW4gdGhlIGhpc3RvcnkuCiMgU2VlIGJhc2goMSkgZm9yIG1vcmUgb3B0aW9ucwpISVNUQ09OVFJPTD1pZ25vcmVib3RoCgojIGFwcGVuZCB0byB0aGUgaGlzdG9yeSBmaWxlLCBkb24ndCBvdmVyd3JpdGUgaXQKc2hvcHQgLXMgaGlzdGFwcGVuZAoKIyBmb3Igc2V0dGluZyBoaXN0b3J5IGxlbmd0aCBzZWUgSElTVFNJWkUgYW5kIEhJU1RGSUxFU0laRSBpbiBiYXNoKDEpCkhJU1RTSVpFPTEwMDAKSElTVEZJTEVTSVpFPTIwMDAKCiMgY2hlY2sgdGhlIHdpbmRvdyBzaXplIGFmdGVyIGVhY2ggY29tbWFuZCBhbmQsIGlmIG5lY2Vzc2FyeSwKIyB1cGRhdGUgdGhlIHZhbHVlcyBvZiBMSU5FUyBhbmQgQ09MVU1OUy4Kc2hvcHQgLXMgY2hlY2t3aW5zaXplCgojIElmIHNldCwgdGhlIHBhdHRlcm4gIioqIiB1c2VkIGluIGEgcGF0aG5hbWUgZXhwYW5zaW9uIGNvbnRleHQgd2lsbAojIG1hdGNoIGFsbCBmaWxlcyBhbmQgemVybyBvciBtb3JlIGRpcmVjdG9yaWVzIGFuZCBzdWJkaXJlY3Rvcmllcy4KI3Nob3B0IC1zIGdsb2JzdGFyCgojIG1ha2UgbGVzcyBtb3JlIGZyaWVuZGx5IGZvciBub24tdGV4dCBpbnB1dCBmaWxlcywgc2VlIGxlc3NwaXBlKDEpCiNbIC14IC91c3IvYmluL2xlc3NwaXBlIF0gJiYgZXZhbCAiJChTSEVMTD0vYmluL3NoIGxlc3NwaXBlKSIKCiMgc2V0IHZhcmlhYmxlIGlkZW50aWZ5aW5nIHRoZSBjaHJvb3QgeW91IHdvcmsgaW4gKHVzZWQgaW4gdGhlIHByb21wdCBiZWxvdykKaWYgWyAteiAiJHtkZWJpYW5fY2hyb290Oi19IiBdICYmIFsgLXIgL2V0Yy9kZWJpYW5fY2hyb290IF07IHRoZW4KICAgIGRlYmlhbl9jaHJvb3Q9JChjYXQgL2V0Yy9kZWJpYW5fY2hyb290KQpmaQoKIyBzZXQgYSBmYW5jeSBwcm9tcHQgKG5vbi1jb2xvciwgdW5sZXNzIHdlIGtub3cgd2UgIndhbnQiIGNvbG9yKQpjYXNlICIkVEVSTSIgaW4KICAgIHh0ZXJtLWNvbG9yfCotMjU2Y29sb3IpIGNvbG9yX3Byb21wdD15ZXM7Owplc2FjCgojIHVuY29tbWVudCBmb3IgYSBjb2xvcmVkIHByb21wdCwgaWYgdGhlIHRlcm1pbmFsIGhhcyB0aGUgY2FwYWJpbGl0eTsgdHVybmVkCiMgb2ZmIGJ5IGRlZmF1bHQgdG8gbm90IGRpc3RyYWN0IHRoZSB1c2VyOiB0aGUgZm9jdXMgaW4gYSB0ZXJtaW5hbCB3aW5kb3cKIyBzaG91bGQgYmUgb24gdGhlIG91dHB1dCBvZiBjb21tYW5kcywgbm90IG9uIHRoZSBwcm9tcHQKI2ZvcmNlX2NvbG9yX3Byb21wdD15ZXMKCmlmIFsgLW4gIiRmb3JjZV9jb2xvcl9wcm9tcHQiIF07IHRoZW4KICAgIGlmIFsgLXggL3Vzci9iaW4vdHB1dCBdICYmIHRwdXQgc2V0YWYgMSA+Ji9kZXYvbnVsbDsgdGhlbgoJIyBXZSBoYXZlIGNvbG9yIHN1cHBvcnQ7IGFzc3VtZSBpdCdzIGNvbXBsaWFudCB3aXRoIEVjbWEtNDgKCSMgKElTTy9JRUMtNjQyOSkuIChMYWNrIG9mIHN1Y2ggc3VwcG9ydCBpcyBleHRyZW1lbHkgcmFyZSwgYW5kIHN1Y2gKCSMgYSBjYXNlIHdvdWxkIHRlbmQgdG8gc3VwcG9ydCBzZXRmIHJhdGhlciB0aGFuIHNldGFmLikKCWNvbG9yX3Byb21wdD15ZXMKICAgIGVsc2UKCWNvbG9yX3Byb21wdD0KICAgIGZpCmZpCgppZiBbICIkY29sb3JfcHJvbXB0IiA9IHllcyBdOyB0aGVuCiAgICBQUzE9JyR7ZGViaWFuX2Nocm9vdDorKCRkZWJpYW5fY2hyb290KX1cW1wwMzNbMDE7MzJtXF1cdUBcaFxbXDAzM1swMG1cXTpcW1wwMzNbMDE7MzRtXF1cd1xbXDAzM1swMG1cXVwkICcKZWxzZQogICAgUFMxPScke2RlYmlhbl9jaHJvb3Q6KygkZGViaWFuX2Nocm9vdCl9XHVAXGg6XHdcJCAnCmZpCnVuc2V0IGNvbG9yX3Byb21wdCBmb3JjZV9jb2xvcl9wcm9tcHQKCiMgSWYgdGhpcyBpcyBhbiB4dGVybSBzZXQgdGhlIHRpdGxlIHRvIHVzZXJAaG9zdDpkaXIKY2FzZSAiJFRFUk0iIGluCnh0ZXJtKnxyeHZ0KikKICAgIFBTMT0iXFtcZV0wOyR7ZGViaWFuX2Nocm9vdDorKCRkZWJpYW5fY2hyb290KX1cdUBcaDogXHdcYVxdJFBTMSIKICAgIDs7CiopCiAgICA7Owplc2FjCgojIGVuYWJsZSBjb2xvciBzdXBwb3J0IG9mIGxzIGFuZCBhbHNvIGFkZCBoYW5keSBhbGlhc2VzCmlmIFsgLXggL3Vzci9iaW4vZGlyY29sb3JzIF07IHRoZW4KICAgIHRlc3QgLXIgfi8uZGlyY29sb3JzICYmIGV2YWwgIiQoZGlyY29sb3JzIC1iIH4vLmRpcmNvbG9ycykiIHx8IGV2YWwgIiQoZGlyY29sb3JzIC1iKSIKICAgIGFsaWFzIGxzPSdscyAtLWNvbG9yPWF1dG8nCiAgICAjYWxpYXMgZGlyPSdkaXIgLS1jb2xvcj1hdXRvJwogICAgI2FsaWFzIHZkaXI9J3ZkaXIgLS1jb2xvcj1hdXRvJwoKICAgICNhbGlhcyBncmVwPSdncmVwIC0tY29sb3I9YXV0bycKICAgICNhbGlhcyBmZ3JlcD0nZmdyZXAgLS1jb2xvcj1hdXRvJwogICAgI2FsaWFzIGVncmVwPSdlZ3JlcCAtLWNvbG9yPWF1dG8nCmZpCgojIGNvbG9yZWQgR0NDIHdhcm5pbmdzIGFuZCBlcnJvcnMKI2V4cG9ydCBHQ0NfQ09MT1JTPSdlcnJvcj0wMTszMTp3YXJuaW5nPTAxOzM1Om5vdGU9MDE7MzY6Y2FyZXQ9MDE7MzI6bG9jdXM9MDE6cXVvdGU9MDEnCgojIHNvbWUgbW9yZSBscyBhbGlhc2VzCiNhbGlhcyBsbD0nbHMgLWwnCiNhbGlhcyBsYT0nbHMgLUEnCiNhbGlhcyBsPSdscyAtQ0YnCgojIEFsaWFzIGRlZmluaXRpb25zLgojIFlvdSBtYXkgd2FudCB0byBwdXQgYWxsIHlvdXIgYWRkaXRpb25zIGludG8gYSBzZXBhcmF0ZSBmaWxlIGxpa2UKIyB+Ly5iYXNoX2FsaWFzZXMsIGluc3RlYWQgb2YgYWRkaW5nIHRoZW0gaGVyZSBkaXJlY3RseS4KIyBTZWUgL3Vzci9zaGFyZS9kb2MvYmFzaC1kb2MvZXhhbXBsZXMgaW4gdGhlIGJhc2gtZG9jIHBhY2thZ2UuCgppZiBbIC1mIH4vLmJhc2hfYWxpYXNlcyBdOyB0aGVuCiAgICAuIH4vLmJhc2hfYWxpYXNlcwpmaQoKIyBlbmFibGUgcHJvZ3JhbW1hYmxlIGNvbXBsZXRpb24gZmVhdHVyZXMgKHlvdSBkb24ndCBuZWVkIHRvIGVuYWJsZQojIHRoaXMsIGlmIGl0J3MgYWxyZWFkeSBlbmFibGVkIGluIC9ldGMvYmFzaC5iYXNocmMgYW5kIC9ldGMvcHJvZmlsZQojIHNvdXJjZXMgL2V0Yy9iYXNoLmJhc2hyYykuCmlmICEgc2hvcHQgLW9xIHBvc2l4OyB0aGVuCiAgaWYgWyAtZiAvdXNyL3NoYXJlL2Jhc2gtY29tcGxldGlvbi9iYXNoX2NvbXBsZXRpb24gXTsgdGhlbgogICAgLiAvdXNyL3NoYXJlL2Jhc2gtY29tcGxldGlvbi9iYXNoX2NvbXBsZXRpb24KICBlbGlmIFsgLWYgL2V0Yy9iYXNoX2NvbXBsZXRpb24gXTsgdGhlbgogICAgLiAvZXRjL2Jhc2hfY29tcGxldGlvbgogIGZpCmZpCg==
content|/etc/skel/.profile|IyB+Ly5wcm9maWxlOiBleGVjdXRlZCBieSB0aGUgY29tbWFuZCBpbnRlcnByZXRlciBmb3IgbG9naW4gc2hlbGxzLgojIFRoaXMgZmlsZSBpcyBub3QgcmVhZCBieSBiYXNoKDEpLCBpZiB+Ly5iYXNoX3Byb2ZpbGUgb3Igfi8uYmFzaF9sb2dpbgojIGV4aXN0cy4KIyBzZWUgL3Vzci9zaGFyZS9kb2MvYmFzaC9leGFtcGxlcy9zdGFydHVwLWZpbGVzIGZvciBleGFtcGxlcy4KIyB0aGUgZmlsZXMgYXJlIGxvY2F0ZWQgaW4gdGhlIGJhc2gtZG9jIHBhY2thZ2UuCgojIHRoZSBkZWZhdWx0IHVtYXNrIGlzIHNldCBpbiAvZXRjL3Byb2ZpbGU7IGZvciBzZXR0aW5nIHRoZSB1bWFzawojIGZvciBzc2ggbG9naW5zLCBpbnN0YWxsIGFuZCBjb25maWd1cmUgdGhlIGxpYnBhbS11bWFzayBwYWNrYWdlLgojdW1hc2sgMDIyCgojIGlmIHJ1bm5pbmcgYmFzaAppZiBbIC1uICIkQkFTSF9WRVJTSU9OIiBdOyB0aGVuCiAgICAjIGluY2x1ZGUgLmJhc2hyYyBpZiBpdCBleGlzdHMKICAgIGlmIFsgLWYgIiRIT01FLy5iYXNocmMiIF07IHRoZW4KCS4gIiRIT01FLy5iYXNocmMiCiAgICBmaQpmaQoKIyBzZXQgUEFUSCBzbyBpdCBpbmNsdWRlcyB1c2VyJ3MgcHJpdmF0ZSBiaW4gaWYgaXQgZXhpc3RzCmlmIFsgLWQgIiRIT01FL2JpbiIgXSA7IHRoZW4KICAgIFBBVEg9IiRIT01FL2JpbjokUEFUSCIKZmkKCiMgc2V0IFBBVEggc28gaXQgaW5jbHVkZXMgdXNlcidzIHByaXZhdGUgYmluIGlmIGl0IGV4aXN0cwppZiBbIC1kICIkSE9NRS8ubG9jYWwvYmluIiBdIDsgdGhlbgogICAgUEFUSD0iJEhPTUUvLmxvY2FsL2JpbjokUEFUSCIKZmkK
content|/etc/skel/.bash_logout|IyB+Ly5iYXNoX2xvZ291dDogZXhlY3V0ZWQgYnkgYmFzaCgxKSB3aGVuIGxvZ2luIHNoZWxsIGV4aXRzLgoKIyB3aGVuIGxlYXZpbmcgdGhlIGNvbnNvbGUgY2xlYXIgdGhlIHNjcmVlbiB0byBpbmNyZWFzZSBwcml2YWN5CgppZiBbICIkU0hMVkwiID0gMSBdOyB0aGVuCiAgICBbIC14IC91c3IvYmluL2NsZWFyX2NvbnNvbGUgXSAmJiAvdXNyL2Jpbi9jbGVhcl9jb25zb2xlIC1xCmZpCg==
content|/etc/os-release|UFJFVFRZX05BTUU9IkRlYmlhbiBHTlUvTGludXggMTMgKHRyaXhpZSkiCk5BTUU9IkRlYmlhbiBHTlUvTGludXgiClZFUlNJT05fSUQ9IjEzIgpWRVJTSU9OPSIxMyAodHJpeGllKSIKVkVSU0lPTl9DT0RFTkFNRT10cml4aWUKREVCSUFOX1ZFUlNJT05fRlVMTD0xMy44CklEPWRlYmlhbgpIT01FX1VSTD0iaHR0cHM6Ly93d3cuZGViaWFuLm9yZy8iClNVUFBPUlRfVVJMPSJodHRwczovL3d3dy5kZWJpYW4ub3JnL3N1cHBvcnQiCkJVR19SRVBPUlRfVVJMPSJodHRwczovL2J1Z3MuZGViaWFuLm9yZy8iCg==
content|/usr/lib/os-release|UFJFVFRZX05BTUU9IkRlYmlhbiBHTlUvTGludXggMTMgKHRyaXhpZSkiCk5BTUU9IkRlYmlhbiBHTlUvTGludXgiClZFUlNJT05fSUQ9IjEzIgpWRVJTSU9OPSIxMyAodHJpeGllKSIKVkVSU0lPTl9DT0RFTkFNRT10cml4aWUKREVCSUFOX1ZFUlNJT05fRlVMTD0xMy44CklEPWRlYmlhbgpIT01FX1VSTD0iaHR0cHM6Ly93d3cuZGViaWFuLm9yZy8iClNVUFBPUlRfVVJMPSJodHRwczovL3d3dy5kZWJpYW4ub3JnL3N1cHBvcnQiCkJVR19SRVBPUlRfVVJMPSJodHRwczovL2J1Z3MuZGViaWFuLm9yZy8iCg==
content|/etc/debian_version|MTMuOAo=
content|/etc/issue|RGViaWFuIEdOVS9MaW51eCAxMyBcbiBcbAoK
content|/etc/motd|ClRoZSBwcm9ncmFtcyBpbmNsdWRlZCB3aXRoIHRoZSBEZWJpYW4gR05VL0xpbnV4IHN5c3RlbSBhcmUgZnJlZSBzb2Z0d2FyZTsKdGhlIGV4YWN0IGRpc3RyaWJ1dGlvbiB0ZXJtcyBmb3IgZWFjaCBwcm9ncmFtIGFyZSBkZXNjcmliZWQgaW4gdGhlCmluZGl2aWR1YWwgZmlsZXMgaW4gL3Vzci9zaGFyZS9kb2MvKi9jb3B5cmlnaHQuCgpEZWJpYW4gR05VL0xpbnV4IGNvbWVzIHdpdGggQUJTT0xVVEVMWSBOTyBXQVJSQU5UWSwgdG8gdGhlIGV4dGVudApwZXJtaXR0ZWQgYnkgYXBwbGljYWJsZSBsYXcuCg==
content|/etc/passwd|cm9vdDp4OjA6MDpyb290Oi9yb290Oi9iaW4vYmFzaApkYWVtb246eDoxOjE6ZGFlbW9uOi91c3Ivc2JpbjovdXNyL3NiaW4vbm9sb2dpbgpiaW46eDoyOjI6YmluOi9iaW46L3Vzci9zYmluL25vbG9naW4Kc3lzOng6MzozOnN5czovZGV2Oi91c3Ivc2Jpbi9ub2xvZ2luCnN5bmM6eDo0OjY1NTM0OnN5bmM6L2JpbjovYmluL3N5bmMKZ2FtZXM6eDo1OjYwOmdhbWVzOi91c3IvZ2FtZXM6L3Vzci9zYmluL25vbG9naW4KbWFuOng6NjoxMjptYW46L3Zhci9jYWNoZS9tYW46L3Vzci9zYmluL25vbG9naW4KbHA6eDo3Ojc6bHA6L3Zhci9zcG9vbC9scGQ6L3Vzci9zYmluL25vbG9naW4KbWFpbDp4Ojg6ODptYWlsOi92YXIvbWFpbDovdXNyL3NiaW4vbm9sb2dpbgpuZXdzOng6OTo5Om5ld3M6L3Zhci9zcG9vbC9uZXdzOi91c3Ivc2Jpbi9ub2xvZ2luCnV1Y3A6eDoxMDoxMDp1dWNwOi92YXIvc3Bvb2wvdXVjcDovdXNyL3NiaW4vbm9sb2dpbgpwcm94eTp4OjEzOjEzOnByb3h5Oi9iaW46L3Vzci9zYmluL25vbG9naW4Kd3d3LWRhdGE6eDozMzozMzp3d3ctZGF0YTovdmFyL3d3dzovdXNyL3NiaW4vbm9sb2dpbgpiYWNrdXA6eDozNDozNDpiYWNrdXA6L3Zhci9iYWNrdXBzOi91c3Ivc2Jpbi9ub2xvZ2luCmxpc3Q6eDozODozODpNYWlsaW5nIExpc3QgTWFuYWdlcjovdmFyL2xpc3Q6L3Vzci9zYmluL25vbG9naW4KaXJjOng6Mzk6Mzk6aXJjZDovcnVuL2lyY2Q6L3Vzci9zYmluL25vbG9naW4KX2FwdDp4OjQyOjY1NTM0Ojovbm9uZXhpc3RlbnQ6L3Vzci9zYmluL25vbG9naW4Kbm9ib2R5Ong6NjU1MzQ6NjU1MzQ6bm9ib2R5Oi9ub25leGlzdGVudDovdXNyL3NiaW4vbm9sb2dpbgpyZWRpczp4Ojk5OTo5OTk6Oi9ob21lL3JlZGlzOi9iaW4vc2gK
content|/etc/group|cm9vdDp4OjA6CmRhZW1vbjp4OjE6CmJpbjp4OjI6CnN5czp4OjM6CmFkbTp4OjQ6CnR0eTp4OjU6CmRpc2s6eDo2OgpscDp4Ojc6Cm1haWw6eDo4OgpuZXdzOng6OToKdXVjcDp4OjEwOgptYW46eDoxMjoKcHJveHk6eDoxMzoKa21lbTp4OjE1OgpkaWFsb3V0Ong6MjA6CmZheDp4OjIxOgp2b2ljZTp4OjIyOgpjZHJvbTp4OjI0OgpmbG9wcHk6eDoyNToKdGFwZTp4OjI2OgpzdWRvOng6Mjc6CmF1ZGlvOng6Mjk6CmRpcDp4OjMwOgp3d3ctZGF0YTp4OjMzOgpiYWNrdXA6eDozNDoKb3BlcmF0b3I6eDozNzoKbGlzdDp4OjM4OgppcmM6eDozOToKc3JjOng6NDA6CnNoYWRvdzp4OjQyOgp1dG1wOng6NDM6CnZpZGVvOng6NDQ6CnNhc2w6eDo0NToKcGx1Z2Rldjp4OjQ2OgpzdGFmZjp4OjUwOgpnYW1lczp4OjYwOgp1c2Vyczp4OjEwMDoKbm9ncm91cDp4OjY1NTM0OgpyZWRpczp4Ojk5OToK
[exit 0]
```

## `docker run --rm -v /capture/inputs:/in:ro --entrypoint sh postgres:latest /in/list-files.sh`

```text
entry|/|drwxr-xr-x|root|root|4096|1798407916|1|
entry|/bin|lrwxrwxrwx|root|root|7|1794169200|1|usr/bin
entry|/boot|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/dev|drwxr-xr-x|root|root|340|1798407916|5|
entry|/docker-entrypoint-initdb.d|drwxr-xr-x|root|root|4096|1797647440|2|
entry|/etc|drwxr-xr-x|root|root|4096|1798407914|1|
entry|/home|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/in|drwxr-xr-x|root|root|4096|1798407677|2|
entry|/lib|lrwxrwxrwx|root|root|7|1794169200|1|usr/lib
entry|/lib64|lrwxrwxrwx|root|root|9|1794169200|1|usr/lib64
entry|/media|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/mnt|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/opt|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/proc|dr-xr-xr-x|root|root|0|1798407916|183|
entry|/root|drwx------|root|root|4096|1797647447|1|
entry|/run|drwxr-xr-x|root|root|4096|1797647447|1|
entry|/sbin|lrwxrwxrwx|root|root|8|1794169200|1|usr/sbin
entry|/srv|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/sys|dr-xr-xr-x|root|root|0|1798407916|12|
entry|/tmp|drwxrwxrwt|root|root|4096|1797552000|2|
entry|/usr|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/var|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/etc|drwxr-xr-x|root|root|4096|1798407914|1|
entry|/etc/X11|drwxr-xr-x|root|root|4096|1797647424|3|
entry|/etc/adduser.conf|-rw-r--r--|root|root|3981|1746555946|1|
entry|/etc/alternatives|drwxr-xr-x|root|root|12288|1797647452|1|
entry|/etc/apt|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/etc/bash.bashrc|-rw-r--r--|root|root|1997|1783875501|1|
entry|/etc/bindresvport.blacklist|-rw-r--r--|root|root|367|1791654999|1|
entry|/etc/binfmt.d|drwxr-xr-x|root|root|4096|1776109085|2|
entry|/etc/credstore|drwx------|root|root|4096|1776109085|2|
entry|/etc/credstore.encrypted|drwx------|root|root|4096|1776109085|2|
entry|/etc/cron.daily|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/debconf.conf|-rw-r--r--|root|root|2967|1741608435|1|
entry|/etc/debian_version|-rw-r--r--|root|root|5|1794169200|1|
entry|/etc/default|drwxr-xr-x|root|root|4096|1797647436|1|
entry|/etc/deluser.conf|-rw-r--r--|root|root|1706|1746555946|1|
entry|/etc/dpkg|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/etc/environment|-rw-r--r--|root|root|0|1797552000|1|
entry|/etc/ethertypes|-rw-r--r--|root|root|1936|1742080810|1|
entry|/etc/fstab|-rw-r--r--|root|root|37|1797552000|1|
entry|/etc/gai.conf|-rw-r--r--|root|root|2584|1738085493|1|
entry|/etc/group|-rw-r--r--|root|root|520|1797647447|1|
entry|/etc/group-|-rw-r--r--|root|root|512|1797647447|1|
entry|/etc/gshadow|-rw-r-----|root|shadow|440|1797647447|1|
entry|/etc/gshadow-|-rw-r-----|root|shadow|432|1797647447|1|
entry|/etc/gss|drwxr-xr-x|root|root|4096|1797647450|3|
entry|/etc/host.conf|-rw-r--r--|root|root|9|1794169200|1|
entry|/etc/init.d|drwxr-xr-x|root|root|4096|1797647447|2|
entry|/etc/inputrc|-rw-r--r--|root|root|1875|1734096674|1|
entry|/etc/issue|-rw-r--r--|root|root|27|1794169200|1|
entry|/etc/issue.net|-rw-r--r--|root|root|20|1794169200|1|
entry|/etc/kernel|drwxr-xr-x|root|root|4096|1797647445|1|
entry|/etc/ld.so.cache|-rw-r--r--|root|root|7035|1797647457|1|
entry|/etc/ld.so.conf|-rw-r--r--|root|root|34|1791654999|1|
entry|/etc/ld.so.conf.d|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/libaudit.conf|-rw-r--r--|root|root|191|1787993676|1|
entry|/etc/locale.alias|-rw-r--r--|root|root|2996|1796556453|1|
entry|/etc/locale.conf|-rw-r--r--|root|root|35|1797647436|1|
entry|/etc/locale.gen|-rw-r--r--|root|root|9580|1797647436|1|
entry|/etc/localtime|lrwxrwxrwx|root|root|27|1797552000|1|/usr/share/zoneinfo/Etc/UTC
entry|/etc/logcheck|drwxr-xr-x|root|root|4096|1797647424|3|
entry|/etc/login.defs|-rw-r--r--|root|root|5939|1745058028|1|
entry|/etc/logrotate.d|drwxr-xr-x|root|root|4096|1797647447|1|
entry|/etc/machine-id|-r--r--r--|root|root|33|1797647447|1|
entry|/etc/modules-load.d|drwxr-xr-x|root|root|4096|1797647445|2|
entry|/etc/motd|-rw-r--r--|root|root|286|1794169200|1|
entry|/etc/mtab|lrwxrwxrwx|root|root|12|1798407914|1|/proc/mounts
entry|/etc/networks|-rw-r--r--|root|root|60|1797647447|1|
entry|/etc/nsswitch.conf|-rw-r--r--|root|root|494|1791654999|1|
entry|/etc/opt|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/os-release|lrwxrwxrwx|root|root|21|1794169200|1|../usr/lib/os-release
entry|/etc/pam.conf|-rw-r--r--|root|root|552|1751218846|1|
entry|/etc/pam.d|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/passwd|-rw-r--r--|root|root|962|1797647447|1|
entry|/etc/passwd-|-rw-r--r--|root|root|889|1797647419|1|
entry|/etc/perl|drwxr-xr-x|root|root|4096|1797647446|3|
entry|/etc/postgresql|drwxr-xr-x|root|root|4096|1795084426|2|
entry|/etc/postgresql-common|drwxr-xr-x|root|root|4096|1797647448|3|
entry|/etc/profile|-rw-r--r--|root|root|828|1794169200|1|
entry|/etc/profile.d|drwxr-xr-x|root|root|4096|1797647445|1|
entry|/etc/protocols|-rw-r--r--|root|root|3144|1666045145|1|
entry|/etc/rc0.d|drwxr-xr-x|root|root|4096|1797647447|1|
entry|/etc/rc1.d|drwxr-xr-x|root|root|4096|1797647447|1|
entry|/etc/rc2.d|drwxr-xr-x|root|root|4096|1797647447|1|
entry|/etc/rc3.d|drwxr-xr-x|root|root|4096|1797647447|1|
entry|/etc/rc4.d|drwxr-xr-x|root|root|4096|1797647447|1|
entry|/etc/rc5.d|drwxr-xr-x|root|root|4096|1797647447|1|
entry|/etc/rc6.d|drwxr-xr-x|root|root|4096|1797647447|1|
entry|/etc/rcS.d|drwxr-xr-x|root|root|4096|1797647447|1|
entry|/etc/rmt|lrwxrwxrwx|root|root|13|1734532634|1|/usr/sbin/rmt
entry|/etc/rpc|-rw-r--r--|root|root|911|1666045462|1|
entry|/etc/security|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/etc/selinux|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/services|-rw-r--r--|root|root|12990|1742079322|1|
entry|/etc/shadow|-rw-r-----|root|shadow|529|1797647447|1|
entry|/etc/shadow-|-rw-r-----|root|shadow|497|1797647419|1|
entry|/etc/shells|-rw-r--r--|root|root|118|1797552000|1|
entry|/etc/skel|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/ssh|drwxr-xr-x|root|root|4096|1797647445|3|
entry|/etc/ssl|drwxr-xr-x|root|root|4096|1797647447|4|
entry|/etc/subgid|-rw-r--r--|root|root|0|1797552000|1|
entry|/etc/subuid|-rw-r--r--|root|root|0|1797552000|1|
entry|/etc/sysctl.d|drwxr-xr-x|root|root|4096|1797647447|2|
entry|/etc/systemd|drwxr-xr-x|root|root|4096|1797647447|1|
entry|/etc/terminfo|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/tmpfiles.d|drwxr-xr-x|root|root|4096|1776109085|2|
entry|/etc/ucf.conf|-rw-r--r--|root|root|1259|1747644732|1|
entry|/etc/update-motd.d|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/vconsole.conf|lrwxrwxrwx|root|root|16|1797647447|1|default/keyboard
entry|/etc/xattr.conf|-rw-r--r--|root|root|681|1740133751|1|
entry|/etc/xdg|drwxr-xr-x|root|root|4096|1797647445|3|
entry|/etc/.pwd.lock|-rw-------|root|root|0|1797552000|1|
entry|/etc/skel|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/etc/skel/.bash_logout|-rw-r--r--|root|root|220|1783875501|1|
entry|/etc/skel/.bashrc|-rw-r--r--|root|root|3526|1783875501|1|
entry|/etc/skel/.profile|-rw-r--r--|root|root|807|1783875501|1|
entry|/tmp|drwxrwxrwt|root|root|4096|1797552000|2|
entry|/root|drwx------|root|root|4096|1797647447|1|
entry|/root/.bashrc|-rw-r--r--|root|root|607|1794169200|1|
entry|/root/.profile|-rw-r--r--|root|root|132|1794169200|1|
entry|/root/.ssh|drwx------|root|root|4096|1797647447|2|
entry|/root/.wget-hsts|-rw-r--r--|root|root|165|1797647431|1|
entry|/home|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/var|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/var/backups|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/var/cache|drwxr-xr-x|root|root|4096|1797647447|1|
entry|/var/lib|drwxr-xr-x|root|root|4096|1797647447|1|
entry|/var/local|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/var/lock|lrwxrwxrwx|root|root|9|1797552000|1|/run/lock
entry|/var/log|drwxr-xr-x|root|root|4096|1797647447|1|
entry|/var/mail|drwxrwsr-x|root|mail|4096|1797552000|2|
entry|/var/opt|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/var/run|lrwxrwxrwx|root|root|4|1797552000|1|/run
entry|/var/spool|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/var/tmp|drwxrwxrwt|root|root|4096|1794169200|2|
entry|/usr|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/usr/bin|drwxr-xr-x|root|root|4096|1797647446|1|
entry|/usr/games|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/usr/include|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/usr/lib|drwxr-xr-x|root|root|4096|1797647451|1|
entry|/usr/lib64|drwxr-xr-x|root|root|4096|1797552000|2|
entry|/usr/libexec|drwxr-xr-x|root|root|4096|1797552000|4|
entry|/usr/local|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/usr/sbin|drwxr-xr-x|root|root|4096|1797647446|1|
entry|/usr/share|drwxr-xr-x|root|root|4096|1797647451|1|
entry|/usr/src|drwxr-xr-x|root|root|4096|1794169200|2|
entry|/usr/local/bin|drwxr-xr-x|root|root|4096|1797647459|1|
entry|/usr/local/bin/docker-enforce-initdb.sh|lrwxrwxrwx|root|root|23|1797647459|1|docker-ensure-initdb.sh
entry|/usr/local/bin/docker-ensure-initdb.sh|-rwxr-xr-x|root|root|2317|1797647418|1|
entry|/usr/local/bin/docker-entrypoint.sh|-rwxr-xr-x|root|root|14780|1797647418|1|
entry|/usr/local/bin/gosu|-rwxr-xr-x|root|root|1774474|1792921141|1|
entry|/var/lib/postgresql|drwxrwxrwt|postgres|postgres|4096|1797647419|2|
content|/etc/skel/.bashrc|IyB+Ly5iYXNocmM6IGV4ZWN1dGVkIGJ5IGJhc2goMSkgZm9yIG5vbi1sb2dpbiBzaGVsbHMuCiMgc2VlIC91c3Ivc2hhcmUvZG9jL2Jhc2gvZXhhbXBsZXMvc3RhcnR1cC1maWxlcyAoaW4gdGhlIHBhY2thZ2UgYmFzaC1kb2MpCiMgZm9yIGV4YW1wbGVzCgojIElmIG5vdCBydW5uaW5nIGludGVyYWN0aXZlbHksIGRvbid0IGRvIGFueXRoaW5nCmNhc2UgJC0gaW4KICAgICppKikgOzsKICAgICAgKikgcmV0dXJuOzsKZXNhYwoKIyBkb24ndCBwdXQgZHVwbGljYXRlIGxpbmVzIG9yIGxpbmVzIHN0YXJ0aW5nIHdpdGggc3BhY2UgaW4gdGhlIGhpc3RvcnkuCiMgU2VlIGJhc2goMSkgZm9yIG1vcmUgb3B0aW9ucwpISVNUQ09OVFJPTD1pZ25vcmVib3RoCgojIGFwcGVuZCB0byB0aGUgaGlzdG9yeSBmaWxlLCBkb24ndCBvdmVyd3JpdGUgaXQKc2hvcHQgLXMgaGlzdGFwcGVuZAoKIyBmb3Igc2V0dGluZyBoaXN0b3J5IGxlbmd0aCBzZWUgSElTVFNJWkUgYW5kIEhJU1RGSUxFU0laRSBpbiBiYXNoKDEpCkhJU1RTSVpFPTEwMDAKSElTVEZJTEVTSVpFPTIwMDAKCiMgY2hlY2sgdGhlIHdpbmRvdyBzaXplIGFmdGVyIGVhY2ggY29tbWFuZCBhbmQsIGlmIG5lY2Vzc2FyeSwKIyB1cGRhdGUgdGhlIHZhbHVlcyBvZiBMSU5FUyBhbmQgQ09MVU1OUy4Kc2hvcHQgLXMgY2hlY2t3aW5zaXplCgojIElmIHNldCwgdGhlIHBhdHRlcm4gIioqIiB1c2VkIGluIGEgcGF0aG5hbWUgZXhwYW5zaW9uIGNvbnRleHQgd2lsbAojIG1hdGNoIGFsbCBmaWxlcyBhbmQgemVybyBvciBtb3JlIGRpcmVjdG9yaWVzIGFuZCBzdWJkaXJlY3Rvcmllcy4KI3Nob3B0IC1zIGdsb2JzdGFyCgojIG1ha2UgbGVzcyBtb3JlIGZyaWVuZGx5IGZvciBub24tdGV4dCBpbnB1dCBmaWxlcywgc2VlIGxlc3NwaXBlKDEpCiNbIC14IC91c3IvYmluL2xlc3NwaXBlIF0gJiYgZXZhbCAiJChTSEVMTD0vYmluL3NoIGxlc3NwaXBlKSIKCiMgc2V0IHZhcmlhYmxlIGlkZW50aWZ5aW5nIHRoZSBjaHJvb3QgeW91IHdvcmsgaW4gKHVzZWQgaW4gdGhlIHByb21wdCBiZWxvdykKaWYgWyAteiAiJHtkZWJpYW5fY2hyb290Oi19IiBdICYmIFsgLXIgL2V0Yy9kZWJpYW5fY2hyb290IF07IHRoZW4KICAgIGRlYmlhbl9jaHJvb3Q9JChjYXQgL2V0Yy9kZWJpYW5fY2hyb290KQpmaQoKIyBzZXQgYSBmYW5jeSBwcm9tcHQgKG5vbi1jb2xvciwgdW5sZXNzIHdlIGtub3cgd2UgIndhbnQiIGNvbG9yKQpjYXNlICIkVEVSTSIgaW4KICAgIHh0ZXJtLWNvbG9yfCotMjU2Y29sb3IpIGNvbG9yX3Byb21wdD15ZXM7Owplc2FjCgojIHVuY29tbWVudCBmb3IgYSBjb2xvcmVkIHByb21wdCwgaWYgdGhlIHRlcm1pbmFsIGhhcyB0aGUgY2FwYWJpbGl0eTsgdHVybmVkCiMgb2ZmIGJ5IGRlZmF1bHQgdG8gbm90IGRpc3RyYWN0IHRoZSB1c2VyOiB0aGUgZm9jdXMgaW4gYSB0ZXJtaW5hbCB3aW5kb3cKIyBzaG91bGQgYmUgb24gdGhlIG91dHB1dCBvZiBjb21tYW5kcywgbm90IG9uIHRoZSBwcm9tcHQKI2ZvcmNlX2NvbG9yX3Byb21wdD15ZXMKCmlmIFsgLW4gIiRmb3JjZV9jb2xvcl9wcm9tcHQiIF07IHRoZW4KICAgIGlmIFsgLXggL3Vzci9iaW4vdHB1dCBdICYmIHRwdXQgc2V0YWYgMSA+Ji9kZXYvbnVsbDsgdGhlbgoJIyBXZSBoYXZlIGNvbG9yIHN1cHBvcnQ7IGFzc3VtZSBpdCdzIGNvbXBsaWFudCB3aXRoIEVjbWEtNDgKCSMgKElTTy9JRUMtNjQyOSkuIChMYWNrIG9mIHN1Y2ggc3VwcG9ydCBpcyBleHRyZW1lbHkgcmFyZSwgYW5kIHN1Y2gKCSMgYSBjYXNlIHdvdWxkIHRlbmQgdG8gc3VwcG9ydCBzZXRmIHJhdGhlciB0aGFuIHNldGFmLikKCWNvbG9yX3Byb21wdD15ZXMKICAgIGVsc2UKCWNvbG9yX3Byb21wdD0KICAgIGZpCmZpCgppZiBbICIkY29sb3JfcHJvbXB0IiA9IHllcyBdOyB0aGVuCiAgICBQUzE9JyR7ZGViaWFuX2Nocm9vdDorKCRkZWJpYW5fY2hyb290KX1cW1wwMzNbMDE7MzJtXF1cdUBcaFxbXDAzM1swMG1cXTpcW1wwMzNbMDE7MzRtXF1cd1xbXDAzM1swMG1cXVwkICcKZWxzZQogICAgUFMxPScke2RlYmlhbl9jaHJvb3Q6KygkZGViaWFuX2Nocm9vdCl9XHVAXGg6XHdcJCAnCmZpCnVuc2V0IGNvbG9yX3Byb21wdCBmb3JjZV9jb2xvcl9wcm9tcHQKCiMgSWYgdGhpcyBpcyBhbiB4dGVybSBzZXQgdGhlIHRpdGxlIHRvIHVzZXJAaG9zdDpkaXIKY2FzZSAiJFRFUk0iIGluCnh0ZXJtKnxyeHZ0KikKICAgIFBTMT0iXFtcZV0wOyR7ZGViaWFuX2Nocm9vdDorKCRkZWJpYW5fY2hyb290KX1cdUBcaDogXHdcYVxdJFBTMSIKICAgIDs7CiopCiAgICA7Owplc2FjCgojIGVuYWJsZSBjb2xvciBzdXBwb3J0IG9mIGxzIGFuZCBhbHNvIGFkZCBoYW5keSBhbGlhc2VzCmlmIFsgLXggL3Vzci9iaW4vZGlyY29sb3JzIF07IHRoZW4KICAgIHRlc3QgLXIgfi8uZGlyY29sb3JzICYmIGV2YWwgIiQoZGlyY29sb3JzIC1iIH4vLmRpcmNvbG9ycykiIHx8IGV2YWwgIiQoZGlyY29sb3JzIC1iKSIKICAgIGFsaWFzIGxzPSdscyAtLWNvbG9yPWF1dG8nCiAgICAjYWxpYXMgZGlyPSdkaXIgLS1jb2xvcj1hdXRvJwogICAgI2FsaWFzIHZkaXI9J3ZkaXIgLS1jb2xvcj1hdXRvJwoKICAgICNhbGlhcyBncmVwPSdncmVwIC0tY29sb3I9YXV0bycKICAgICNhbGlhcyBmZ3JlcD0nZmdyZXAgLS1jb2xvcj1hdXRvJwogICAgI2FsaWFzIGVncmVwPSdlZ3JlcCAtLWNvbG9yPWF1dG8nCmZpCgojIGNvbG9yZWQgR0NDIHdhcm5pbmdzIGFuZCBlcnJvcnMKI2V4cG9ydCBHQ0NfQ09MT1JTPSdlcnJvcj0wMTszMTp3YXJuaW5nPTAxOzM1Om5vdGU9MDE7MzY6Y2FyZXQ9MDE7MzI6bG9jdXM9MDE6cXVvdGU9MDEnCgojIHNvbWUgbW9yZSBscyBhbGlhc2VzCiNhbGlhcyBsbD0nbHMgLWwnCiNhbGlhcyBsYT0nbHMgLUEnCiNhbGlhcyBsPSdscyAtQ0YnCgojIEFsaWFzIGRlZmluaXRpb25zLgojIFlvdSBtYXkgd2FudCB0byBwdXQgYWxsIHlvdXIgYWRkaXRpb25zIGludG8gYSBzZXBhcmF0ZSBmaWxlIGxpa2UKIyB+Ly5iYXNoX2FsaWFzZXMsIGluc3RlYWQgb2YgYWRkaW5nIHRoZW0gaGVyZSBkaXJlY3RseS4KIyBTZWUgL3Vzci9zaGFyZS9kb2MvYmFzaC1kb2MvZXhhbXBsZXMgaW4gdGhlIGJhc2gtZG9jIHBhY2thZ2UuCgppZiBbIC1mIH4vLmJhc2hfYWxpYXNlcyBdOyB0aGVuCiAgICAuIH4vLmJhc2hfYWxpYXNlcwpmaQoKIyBlbmFibGUgcHJvZ3JhbW1hYmxlIGNvbXBsZXRpb24gZmVhdHVyZXMgKHlvdSBkb24ndCBuZWVkIHRvIGVuYWJsZQojIHRoaXMsIGlmIGl0J3MgYWxyZWFkeSBlbmFibGVkIGluIC9ldGMvYmFzaC5iYXNocmMgYW5kIC9ldGMvcHJvZmlsZQojIHNvdXJjZXMgL2V0Yy9iYXNoLmJhc2hyYykuCmlmICEgc2hvcHQgLW9xIHBvc2l4OyB0aGVuCiAgaWYgWyAtZiAvdXNyL3NoYXJlL2Jhc2gtY29tcGxldGlvbi9iYXNoX2NvbXBsZXRpb24gXTsgdGhlbgogICAgLiAvdXNyL3NoYXJlL2Jhc2gtY29tcGxldGlvbi9iYXNoX2NvbXBsZXRpb24KICBlbGlmIFsgLWYgL2V0Yy9iYXNoX2NvbXBsZXRpb24gXTsgdGhlbgogICAgLiAvZXRjL2Jhc2hfY29tcGxldGlvbgogIGZpCmZpCg==
content|/etc/skel/.profile|IyB+Ly5wcm9maWxlOiBleGVjdXRlZCBieSB0aGUgY29tbWFuZCBpbnRlcnByZXRlciBmb3IgbG9naW4gc2hlbGxzLgojIFRoaXMgZmlsZSBpcyBub3QgcmVhZCBieSBiYXNoKDEpLCBpZiB+Ly5iYXNoX3Byb2ZpbGUgb3Igfi8uYmFzaF9sb2dpbgojIGV4aXN0cy4KIyBzZWUgL3Vzci9zaGFyZS9kb2MvYmFzaC9leGFtcGxlcy9zdGFydHVwLWZpbGVzIGZvciBleGFtcGxlcy4KIyB0aGUgZmlsZXMgYXJlIGxvY2F0ZWQgaW4gdGhlIGJhc2gtZG9jIHBhY2thZ2UuCgojIHRoZSBkZWZhdWx0IHVtYXNrIGlzIHNldCBpbiAvZXRjL3Byb2ZpbGU7IGZvciBzZXR0aW5nIHRoZSB1bWFzawojIGZvciBzc2ggbG9naW5zLCBpbnN0YWxsIGFuZCBjb25maWd1cmUgdGhlIGxpYnBhbS11bWFzayBwYWNrYWdlLgojdW1hc2sgMDIyCgojIGlmIHJ1bm5pbmcgYmFzaAppZiBbIC1uICIkQkFTSF9WRVJTSU9OIiBdOyB0aGVuCiAgICAjIGluY2x1ZGUgLmJhc2hyYyBpZiBpdCBleGlzdHMKICAgIGlmIFsgLWYgIiRIT01FLy5iYXNocmMiIF07IHRoZW4KCS4gIiRIT01FLy5iYXNocmMiCiAgICBmaQpmaQoKIyBzZXQgUEFUSCBzbyBpdCBpbmNsdWRlcyB1c2VyJ3MgcHJpdmF0ZSBiaW4gaWYgaXQgZXhpc3RzCmlmIFsgLWQgIiRIT01FL2JpbiIgXSA7IHRoZW4KICAgIFBBVEg9IiRIT01FL2JpbjokUEFUSCIKZmkKCiMgc2V0IFBBVEggc28gaXQgaW5jbHVkZXMgdXNlcidzIHByaXZhdGUgYmluIGlmIGl0IGV4aXN0cwppZiBbIC1kICIkSE9NRS8ubG9jYWwvYmluIiBdIDsgdGhlbgogICAgUEFUSD0iJEhPTUUvLmxvY2FsL2JpbjokUEFUSCIKZmkK
content|/etc/skel/.bash_logout|IyB+Ly5iYXNoX2xvZ291dDogZXhlY3V0ZWQgYnkgYmFzaCgxKSB3aGVuIGxvZ2luIHNoZWxsIGV4aXRzLgoKIyB3aGVuIGxlYXZpbmcgdGhlIGNvbnNvbGUgY2xlYXIgdGhlIHNjcmVlbiB0byBpbmNyZWFzZSBwcml2YWN5CgppZiBbICIkU0hMVkwiID0gMSBdOyB0aGVuCiAgICBbIC14IC91c3IvYmluL2NsZWFyX2NvbnNvbGUgXSAmJiAvdXNyL2Jpbi9jbGVhcl9jb25zb2xlIC1xCmZpCg==
content|/etc/os-release|UFJFVFRZX05BTUU9IkRlYmlhbiBHTlUvTGludXggMTMgKHRyaXhpZSkiCk5BTUU9IkRlYmlhbiBHTlUvTGludXgiClZFUlNJT05fSUQ9IjEzIgpWRVJTSU9OPSIxMyAodHJpeGllKSIKVkVSU0lPTl9DT0RFTkFNRT10cml4aWUKREVCSUFOX1ZFUlNJT05fRlVMTD0xMy44CklEPWRlYmlhbgpIT01FX1VSTD0iaHR0cHM6Ly93d3cuZGViaWFuLm9yZy8iClNVUFBPUlRfVVJMPSJodHRwczovL3d3dy5kZWJpYW4ub3JnL3N1cHBvcnQiCkJVR19SRVBPUlRfVVJMPSJodHRwczovL2J1Z3MuZGViaWFuLm9yZy8iCg==
content|/usr/lib/os-release|UFJFVFRZX05BTUU9IkRlYmlhbiBHTlUvTGludXggMTMgKHRyaXhpZSkiCk5BTUU9IkRlYmlhbiBHTlUvTGludXgiClZFUlNJT05fSUQ9IjEzIgpWRVJTSU9OPSIxMyAodHJpeGllKSIKVkVSU0lPTl9DT0RFTkFNRT10cml4aWUKREVCSUFOX1ZFUlNJT05fRlVMTD0xMy44CklEPWRlYmlhbgpIT01FX1VSTD0iaHR0cHM6Ly93d3cuZGViaWFuLm9yZy8iClNVUFBPUlRfVVJMPSJodHRwczovL3d3dy5kZWJpYW4ub3JnL3N1cHBvcnQiCkJVR19SRVBPUlRfVVJMPSJodHRwczovL2J1Z3MuZGViaWFuLm9yZy8iCg==
content|/etc/debian_version|MTMuOAo=
content|/etc/issue|RGViaWFuIEdOVS9MaW51eCAxMyBcbiBcbAoK
content|/etc/motd|ClRoZSBwcm9ncmFtcyBpbmNsdWRlZCB3aXRoIHRoZSBEZWJpYW4gR05VL0xpbnV4IHN5c3RlbSBhcmUgZnJlZSBzb2Z0d2FyZTsKdGhlIGV4YWN0IGRpc3RyaWJ1dGlvbiB0ZXJtcyBmb3IgZWFjaCBwcm9ncmFtIGFyZSBkZXNjcmliZWQgaW4gdGhlCmluZGl2aWR1YWwgZmlsZXMgaW4gL3Vzci9zaGFyZS9kb2MvKi9jb3B5cmlnaHQuCgpEZWJpYW4gR05VL0xpbnV4IGNvbWVzIHdpdGggQUJTT0xVVEVMWSBOTyBXQVJSQU5UWSwgdG8gdGhlIGV4dGVudApwZXJtaXR0ZWQgYnkgYXBwbGljYWJsZSBsYXcuCg==
content|/etc/passwd|cm9vdDp4OjA6MDpyb290Oi9yb290Oi9iaW4vYmFzaApkYWVtb246eDoxOjE6ZGFlbW9uOi91c3Ivc2JpbjovdXNyL3NiaW4vbm9sb2dpbgpiaW46eDoyOjI6YmluOi9iaW46L3Vzci9zYmluL25vbG9naW4Kc3lzOng6MzozOnN5czovZGV2Oi91c3Ivc2Jpbi9ub2xvZ2luCnN5bmM6eDo0OjY1NTM0OnN5bmM6L2JpbjovYmluL3N5bmMKZ2FtZXM6eDo1OjYwOmdhbWVzOi91c3IvZ2FtZXM6L3Vzci9zYmluL25vbG9naW4KbWFuOng6NjoxMjptYW46L3Zhci9jYWNoZS9tYW46L3Vzci9zYmluL25vbG9naW4KbHA6eDo3Ojc6bHA6L3Zhci9zcG9vbC9scGQ6L3Vzci9zYmluL25vbG9naW4KbWFpbDp4Ojg6ODptYWlsOi92YXIvbWFpbDovdXNyL3NiaW4vbm9sb2dpbgpuZXdzOng6OTo5Om5ld3M6L3Zhci9zcG9vbC9uZXdzOi91c3Ivc2Jpbi9ub2xvZ2luCnV1Y3A6eDoxMDoxMDp1dWNwOi92YXIvc3Bvb2wvdXVjcDovdXNyL3NiaW4vbm9sb2dpbgpwcm94eTp4OjEzOjEzOnByb3h5Oi9iaW46L3Vzci9zYmluL25vbG9naW4Kd3d3LWRhdGE6eDozMzozMzp3d3ctZGF0YTovdmFyL3d3dzovdXNyL3NiaW4vbm9sb2dpbgpiYWNrdXA6eDozNDozNDpiYWNrdXA6L3Zhci9iYWNrdXBzOi91c3Ivc2Jpbi9ub2xvZ2luCmxpc3Q6eDozODozODpNYWlsaW5nIExpc3QgTWFuYWdlcjovdmFyL2xpc3Q6L3Vzci9zYmluL25vbG9naW4KaXJjOng6Mzk6Mzk6aXJjZDovcnVuL2lyY2Q6L3Vzci9zYmluL25vbG9naW4KX2FwdDp4OjQyOjY1NTM0Ojovbm9uZXhpc3RlbnQ6L3Vzci9zYmluL25vbG9naW4Kbm9ib2R5Ong6NjU1MzQ6NjU1MzQ6bm9ib2R5Oi9ub25leGlzdGVudDovdXNyL3NiaW4vbm9sb2dpbgpwb3N0Z3Jlczp4Ojk5OTo5OTk6Oi92YXIvbGliL3Bvc3RncmVzcWw6L2Jpbi9iYXNoCnN5c3RlbWQtbmV0d29yazp4Ojk5Nzo5OTc6c3lzdGVtZCBOZXR3b3JrIE1hbmFnZW1lbnQ6LzovdXNyL3NiaW4vbm9sb2dpbgo=
content|/etc/group|cm9vdDp4OjA6CmRhZW1vbjp4OjE6CmJpbjp4OjI6CnN5czp4OjM6CmFkbTp4OjQ6CnR0eTp4OjU6CmRpc2s6eDo2OgpscDp4Ojc6Cm1haWw6eDo4OgpuZXdzOng6OToKdXVjcDp4OjEwOgptYW46eDoxMjoKcHJveHk6eDoxMzoKa21lbTp4OjE1OgpkaWFsb3V0Ong6MjA6CmZheDp4OjIxOgp2b2ljZTp4OjIyOgpjZHJvbTp4OjI0OgpmbG9wcHk6eDoyNToKdGFwZTp4OjI2OgpzdWRvOng6Mjc6CmF1ZGlvOng6Mjk6CmRpcDp4OjMwOgp3d3ctZGF0YTp4OjMzOgpiYWNrdXA6eDozNDoKb3BlcmF0b3I6eDozNzoKbGlzdDp4OjM4OgppcmM6eDozOToKc3JjOng6NDA6CnNoYWRvdzp4OjQyOgp1dG1wOng6NDM6CnZpZGVvOng6NDQ6CnNhc2w6eDo0NToKcGx1Z2Rldjp4OjQ2OgpzdGFmZjp4OjUwOgpnYW1lczp4OjYwOgp1c2Vyczp4OjEwMDoKbm9ncm91cDp4OjY1NTM0Ogpwb3N0Z3Jlczp4Ojk5OToKc3lzdGVtZC1qb3VybmFsOng6OTk4OgpzeXN0ZW1kLW5ldHdvcms6eDo5OTc6CnNzbC1jZXJ0Ong6MTAxOnBvc3RncmVzCg==
[exit 0]
```

## `docker run --rm -v /capture/inputs:/in:ro --entrypoint sh postgres:17-alpine /in/list-files.sh`

```text
entry|/|drwxr-xr-x|root|root|4096|1798407922|1|
entry|/bin|drwxr-xr-x|root|root|4096|1797387927|1|
entry|/dev|drwxr-xr-x|root|root|340|1798407922|5|
entry|/docker-entrypoint-initdb.d|drwxr-xr-x|root|root|4096|1797387764|2|
entry|/etc|drwxr-xr-x|root|root|4096|1798407922|1|
entry|/home|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/in|drwxr-xr-x|root|root|4096|1798407677|2|
entry|/lib|drwxr-xr-x|root|root|4096|1797335055|1|
entry|/media|drwxr-xr-x|root|root|4096|1797335055|5|
entry|/mnt|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/opt|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/proc|dr-xr-xr-x|root|root|0|1798407922|183|
entry|/root|drwx------|root|root|4096|1797335055|2|
entry|/run|drwxr-xr-x|root|root|4096|1797387761|1|
entry|/sbin|drwxr-xr-x|root|root|4096|1797335056|2|
entry|/srv|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/sys|dr-xr-xr-x|root|root|0|1798407922|12|
entry|/tmp|drwxrwxrwt|root|root|4096|1797335055|2|
entry|/usr|drwxr-xr-x|root|root|4096|1797387927|1|
entry|/var|drwxr-xr-x|root|root|4096|1797335055|1|
entry|/etc|drwxr-xr-x|root|root|4096|1798407922|1|
entry|/etc/alpine-release|-rw-r--r--|root|root|7|1797334965|1|
entry|/etc/apk|drwxr-xr-x|root|root|4096|1797387927|1|
entry|/etc/bash|drwxr-xr-x|root|root|4096|1797387927|2|
entry|/etc/busybox-paths.d|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/crontabs|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/fstab|-rw-r--r--|root|root|89|1795976648|1|
entry|/etc/group|-rw-r--r--|root|root|546|1797387761|1|
entry|/etc/group-|-rw-r--r--|root|root|538|1797387761|1|
entry|/etc/inittab|-rw-r--r--|root|root|570|1795976648|1|
entry|/etc/inputrc|-rw-r--r--|root|root|1748|1769144791|1|
entry|/etc/issue|-rw-r--r--|root|root|51|1797334965|1|
entry|/etc/krb5.conf|-rw-r--r--|root|root|450|1782478507|1|
entry|/etc/logrotate.d|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/modprobe.d|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/modules|-rw-r--r--|root|root|15|1795976648|1|
entry|/etc/modules-load.d|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/motd|-rw-r--r--|root|root|284|1795976648|1|
entry|/etc/mtab|lrwxrwxrwx|root|root|12|1798407921|1|/proc/mounts
entry|/etc/network|drwxr-xr-x|root|root|4096|1797335055|8|
entry|/etc/nsswitch.conf|-rw-r--r--|root|root|205|1795976648|1|
entry|/etc/openldap|drwxr-xr-x|root|root|4096|1797387786|2|
entry|/etc/opt|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/os-release|lrwxrwxrwx|root|root|21|1797335055|1|../usr/lib/os-release
entry|/etc/passwd|-rw-r--r--|root|root|748|1797387761|1|
entry|/etc/passwd-|-rw-r--r--|root|root|702|1795976648|1|
entry|/etc/periodic|drwxr-xr-x|root|root|4096|1797335055|7|
entry|/etc/profile|-rw-r--r--|root|root|547|1795976648|1|
entry|/etc/profile.d|drwxr-xr-x|root|root|4096|1797387927|1|
entry|/etc/protocols|-rw-r--r--|root|root|3144|1795976648|1|
entry|/etc/secfixes.d|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/securetty|-rw-r--r--|root|root|156|1796118733|1|
entry|/etc/services|-rw-r--r--|root|root|12813|1795976648|1|
entry|/etc/shadow|-rw-r-----|root|shadow|290|1797387761|1|
entry|/etc/shadow-|-rw-r-----|root|shadow|260|1797335056|1|
entry|/etc/shells|-rw-r--r--|root|root|48|1797387927|1|
entry|/etc/ssl|drwxr-xr-x|root|root|4096|1797335055|1|
entry|/etc/ssl1.1|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/sysctl.conf|-rw-r--r--|root|root|53|1795976648|1|
entry|/etc/sysctl.d|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/terminfo|drwxr-xr-x|root|root|4096|1797387782|13|
entry|/etc/udhcpc|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/tmp|drwxrwxrwt|root|root|4096|1797335055|2|
entry|/root|drwx------|root|root|4096|1797335055|2|
entry|/home|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/var|drwxr-xr-x|root|root|4096|1797335055|1|
entry|/var/cache|drwxr-xr-x|root|root|4096|1797335055|4|
entry|/var/empty|dr-xr-xr-x|root|root|4096|1797335055|2|
entry|/var/lib|drwxr-xr-x|root|root|4096|1797387927|1|
entry|/var/local|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/var/lock|lrwxrwxrwx|root|root|11|1797335055|1|../run/lock
entry|/var/log|drwxr-xr-x|root|root|4096|1797387761|1|
entry|/var/mail|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/var/opt|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/var/run|lrwxrwxrwx|root|root|6|1797335055|1|../run
entry|/var/spool|drwxr-xr-x|root|root|4096|1797335055|3|
entry|/var/tmp|drwxrwxrwt|root|root|4096|1797335055|2|
entry|/usr|drwxr-xr-x|root|root|4096|1797387927|1|
entry|/usr/bin|drwxr-xr-x|root|root|4096|1797387927|1|
entry|/usr/lib|drwxr-xr-x|root|root|4096|1797387927|1|
entry|/usr/local|drwxr-xr-x|root|root|4096|1797387922|1|
entry|/usr/sbin|drwxr-xr-x|root|root|4096|1797387927|1|
entry|/usr/share|drwxr-xr-x|root|root|4096|1797387927|1|
entry|/usr/src|drwxr-xr-x|root|root|4096|1797387927|2|
entry|/usr/local/bin|drwxr-xr-x|root|root|4096|1797387928|1|
entry|/usr/local/bin/clusterdb|-rwxr-xr-x|root|root|125336|1797387923|1|
entry|/usr/local/bin/createdb|-rwxr-xr-x|root|root|125136|1797387923|1|
entry|/usr/local/bin/createuser|-rwxr-xr-x|root|root|125920|1797387923|1|
entry|/usr/local/bin/docker-enforce-initdb.sh|lrwxrwxrwx|root|root|23|1797387928|1|docker-ensure-initdb.sh
entry|/usr/local/bin/docker-ensure-initdb.sh|-rwxr-xr-x|root|root|2317|1797387761|1|
entry|/usr/local/bin/docker-entrypoint.sh|-rwxr-xr-x|root|root|14780|1797387761|1|
entry|/usr/local/bin/dropdb|-rwxr-xr-x|root|root|120568|1797387923|1|
entry|/usr/local/bin/dropuser|-rwxr-xr-x|root|root|120496|1797387923|1|
entry|/usr/local/bin/ecpg|-rwxr-xr-x|root|root|1084440|1797387922|1|
entry|/usr/local/bin/gosu|-rwxr-xr-x|root|root|1774474|1797387762|1|
entry|/usr/local/bin/initdb|-rwxr-xr-x|root|root|220040|1797387922|1|
entry|/usr/local/bin/oid2name|-rwxr-xr-x|root|root|67560|1797387925|1|
entry|/usr/local/bin/pg_amcheck|-rwxr-xr-x|root|root|156480|1797387922|1|
entry|/usr/local/bin/pg_archivecleanup|-rwxr-xr-x|root|root|63208|1797387922|1|
entry|/usr/local/bin/pg_basebackup|-rwxr-xr-x|root|root|224856|1797387922|1|
entry|/usr/local/bin/pg_checksums|-rwxr-xr-x|root|root|98784|1797387922|1|
entry|/usr/local/bin/pg_combinebackup|-rwxr-xr-x|root|root|190928|1797387922|1|
entry|/usr/local/bin/pg_config|-rwxr-xr-x|root|root|61640|1797387922|1|
entry|/usr/local/bin/pg_controldata|-rwxr-xr-x|root|root|76040|1797387922|1|
entry|/usr/local/bin/pg_createsubscriber|-rwxr-xr-x|root|root|151312|1797387922|1|
entry|/usr/local/bin/pg_ctl|-rwxr-xr-x|root|root|91064|1797387922|1|
entry|/usr/local/bin/pg_dump|-rwxr-xr-x|root|root|525216|1797387922|1|
entry|/usr/local/bin/pg_dumpall|-rwxr-xr-x|root|root|174232|1797387922|1|
entry|/usr/local/bin/pg_isready|-rwxr-xr-x|root|root|115944|1797387923|1|
entry|/usr/local/bin/pg_receivewal|-rwxr-xr-x|root|root|134104|1797387922|1|
entry|/usr/local/bin/pg_recvlogical|-rwxr-xr-x|root|root|129584|1797387922|1|
entry|/usr/local/bin/pg_resetwal|-rwxr-xr-x|root|root|90496|1797387922|1|
entry|/usr/local/bin/pg_restore|-rwxr-xr-x|root|root|286888|1797387922|1|
entry|/usr/local/bin/pg_rewind|-rwxr-xr-x|root|root|219296|1797387922|1|
entry|/usr/local/bin/pg_test_fsync|-rwxr-xr-x|root|root|68504|1797387922|1|
entry|/usr/local/bin/pg_test_timing|-rwxr-xr-x|root|root|57840|1797387922|1|
entry|/usr/local/bin/pg_upgrade|-rwxr-xr-x|root|root|234488|1797387922|1|
entry|/usr/local/bin/pg_verifybackup|-rwxr-xr-x|root|root|142896|1797387922|1|
entry|/usr/local/bin/pg_waldump|-rwxr-xr-x|root|root|141336|1797387922|1|
entry|/usr/local/bin/pg_walsummary|-rwxr-xr-x|root|root|90592|1797387923|1|
entry|/usr/local/bin/pgbench|-rwxr-xr-x|root|root|260776|1797387923|1|
entry|/usr/local/bin/postgres|-rwxr-xr-x|root|root|11390456|1797387921|1|
entry|/usr/local/bin/psql|-rwxr-xr-x|root|root|846736|1797387923|1|
entry|/usr/local/bin/reindexdb|-rwxr-xr-x|root|root|134472|1797387923|1|
entry|/usr/local/bin/vacuumdb|-rwxr-xr-x|root|root|134976|1797387923|1|
entry|/usr/local/bin/vacuumlo|-rwxr-xr-x|root|root|63208|1797387926|1|
entry|/var/lib/postgresql|drwxrwxrwt|postgres|postgres|4096|1797387928|1|
entry|/var/lib/postgresql/data|drwxrwxrwt|postgres|postgres|4096|1797387928|2|
content|/etc/os-release|TkFNRT0iQWxwaW5lIExpbnV4IgpJRD1hbHBpbmUKVkVSU0lPTl9JRD0zLjI1LjEKUFJFVFRZX05BTUU9IkFscGluZSBMaW51eCB2My4yNSIKSE9NRV9VUkw9Imh0dHBzOi8vYWxwaW5lbGludXgub3JnLyIKQlVHX1JFUE9SVF9VUkw9Imh0dHBzOi8vZ2l0bGFiLmFscGluZWxpbnV4Lm9yZy9hbHBpbmUvYXBvcnRzLy0vaXNzdWVzIgo=
content|/usr/lib/os-release|TkFNRT0iQWxwaW5lIExpbnV4IgpJRD1hbHBpbmUKVkVSU0lPTl9JRD0zLjI1LjEKUFJFVFRZX05BTUU9IkFscGluZSBMaW51eCB2My4yNSIKSE9NRV9VUkw9Imh0dHBzOi8vYWxwaW5lbGludXgub3JnLyIKQlVHX1JFUE9SVF9VUkw9Imh0dHBzOi8vZ2l0bGFiLmFscGluZWxpbnV4Lm9yZy9hbHBpbmUvYXBvcnRzLy0vaXNzdWVzIgo=
content|/etc/alpine-release|My4yNS4xCg==
content|/etc/issue|V2VsY29tZSB0byBBbHBpbmUgTGludXggMy4yNQpLZXJuZWwgXHIgb24gXG0gKFxsKQoK
content|/etc/motd|V2VsY29tZSB0byBBbHBpbmUhCgpUaGUgQWxwaW5lIFdpa2kgY29udGFpbnMgYSBsYXJnZSBhbW91bnQgb2YgaG93LXRvIGd1aWRlcyBhbmQgZ2VuZXJhbAppbmZvcm1hdGlvbiBhYm91dCBhZG1pbmlzdHJhdGluZyBBbHBpbmUgc3lzdGVtcy4KU2VlIDxodHRwczovL3dpa2kuYWxwaW5lbGludXgub3JnLz4uCgpZb3UgY2FuIHNldHVwIHRoZSBzeXN0ZW0gd2l0aCB0aGUgY29tbWFuZDogc2V0dXAtYWxwaW5lCgpZb3UgbWF5IGNoYW5nZSB0aGlzIG1lc3NhZ2UgYnkgZWRpdGluZyAvZXRjL21vdGQuCgo=
content|/etc/passwd|cm9vdDp4OjA6MDpyb290Oi9yb290Oi9iaW4vc2gKYmluOng6MToxOmJpbjovYmluOi9zYmluL25vbG9naW4KZGFlbW9uOng6MjoyOmRhZW1vbjovc2Jpbjovc2Jpbi9ub2xvZ2luCmxwOng6NDo3OmxwOi92YXIvc3Bvb2wvbHBkOi9zYmluL25vbG9naW4Kc3luYzp4OjU6MDpzeW5jOi9zYmluOi9iaW4vc3luYwpzaHV0ZG93bjp4OjY6MDpzaHV0ZG93bjovc2Jpbjovc2Jpbi9zaHV0ZG93bgpoYWx0Ong6NzowOmhhbHQ6L3NiaW46L3NiaW4vaGFsdAptYWlsOng6ODoxMjptYWlsOi92YXIvbWFpbDovc2Jpbi9ub2xvZ2luCm5ld3M6eDo5OjEzOm5ld3M6L3Vzci9saWIvbmV3czovc2Jpbi9ub2xvZ2luCnV1Y3A6eDoxMDoxNDp1dWNwOi92YXIvc3Bvb2wvdXVjcHB1YmxpYzovc2Jpbi9ub2xvZ2luCmNyb246eDoxNjoxNjpjcm9uOi92YXIvc3Bvb2wvY3Jvbjovc2Jpbi9ub2xvZ2luCmZ0cDp4OjIxOjIxOjovdmFyL2xpYi9mdHA6L3NiaW4vbm9sb2dpbgpzc2hkOng6MjI6MjI6c3NoZDovZGV2L251bGw6L3NiaW4vbm9sb2dpbgpnYW1lczp4OjM1OjM1OmdhbWVzOi91c3IvZ2FtZXM6L3NiaW4vbm9sb2dpbgpudHA6eDoxMjM6MTIzOk5UUDovdmFyL2VtcHR5Oi9zYmluL25vbG9naW4KZ3Vlc3Q6eDo0MDU6MTAwOmd1ZXN0Oi9kZXYvbnVsbDovc2Jpbi9ub2xvZ2luCm5vYm9keTp4OjY1NTM0OjY1NTM0Om5vYm9keTovOi9zYmluL25vbG9naW4KcG9zdGdyZXM6eDo3MDo3MDo6L3Zhci9saWIvcG9zdGdyZXNxbDovYmluL3NoCg==
content|/etc/group|cm9vdDp4OjA6cm9vdApiaW46eDoxOnJvb3QsYmluLGRhZW1vbgpkYWVtb246eDoyOnJvb3QsYmluLGRhZW1vbgpzeXM6eDozOnJvb3QsYmluCmFkbTp4OjQ6cm9vdCxkYWVtb24KdHR5Ong6NToKZGlzazp4OjY6cm9vdApscDp4Ojc6bHAKa21lbTp4Ojk6CndoZWVsOng6MTA6cm9vdApmbG9wcHk6eDoxMTpyb290Cm1haWw6eDoxMjptYWlsCm5ld3M6eDoxMzpuZXdzCnV1Y3A6eDoxNDp1dWNwCmNyb246eDoxNjpjcm9uCmF1ZGlvOng6MTg6CmNkcm9tOng6MTk6CmRpYWxvdXQ6eDoyMDpyb290CmZ0cDp4OjIxOgpzc2hkOng6MjI6CmlucHV0Ong6MjM6CnRhcGU6eDoyNjpyb290CnZpZGVvOng6Mjc6cm9vdApuZXRkZXY6eDoyODoKcmVuZGVyOng6Mjk6Cmt2bTp4OjM0Omt2bQpnYW1lczp4OjM1OgpzaGFkb3c6eDo0MjoKd3d3LWRhdGE6eDo4MjoKdXNlcnM6eDoxMDA6Z2FtZXMKbnRwOng6MTIzOgphYnVpbGQ6eDozMDA6CnV0bXA6eDo0MDY6CnBpbmc6eDo5OTk6Cm5vZ3JvdXA6eDo2NTUzMzoKbm9ib2R5Ong6NjU1MzQ6CnBvc3RncmVzOng6NzA6cG9zdGdyZXMK
[exit 0]
```

## Files Docker writes into each container

Docker adds `/.dockerenv` and writes `/etc/hostname`, `/etc/hosts` and `/etc/resolv.conf` when it creates a container. The first container below is on the default bridge network, the second on a network the student made, `appnet`. This engine has IPv6 on, which adds the `::1` and `fe00::` lines to `/etc/hosts`; `/etc/resolv.conf` copies the name server of the computer Docker runs on. The simulated host has no IPv6 and its own name server, so it cannot print these two files. The two listings after them show what BusyBox `ls -la` prints in Alpine.

## `docker run --rm alpine sh -c 'stat -c "%A|%U|%G|%s|%Y|%h|%n" /.dockerenv /etc/hostname /etc/hosts /etc/resolv.conf; cat /etc/hostname /etc/hosts /etc/resolv.conf'`

```text
-rwxr-xr-x|root|root|0|1798409550|1|/.dockerenv
-rw-r--r--|root|root|13|1798409550|1|/etc/hostname
-rw-r--r--|root|root|172|1798409551|1|/etc/hosts
-rw-r--r--|root|root|222|1798409551|1|/etc/resolv.conf
459d6c1affe1
127.0.0.1	localhost
::1	localhost ip6-localhost ip6-loopback
fe00::	ip6-localnet
ff00::	ip6-mcastprefix
ff02::1	ip6-allnodes
ff02::2	ip6-allrouters
172.18.0.2	459d6c1affe1
# Generated by Docker Engine.
# This file can be edited; Docker Engine will not make further changes once it
# has been modified.

nameserver 192.168.65.7

# Based on host file: '/etc/resolv.conf' (legacy)
# Overrides: []
[exit 0]
```

## `docker run --rm --network appnet alpine sh -c 'stat -c "%A|%U|%G|%s|%Y|%h|%n" /.dockerenv /etc/hostname /etc/hosts /etc/resolv.conf; cat /etc/hostname /etc/hosts /etc/resolv.conf'`

```text
-rwxr-xr-x|root|root|0|1798409554|1|/.dockerenv
-rw-r--r--|root|root|13|1798409556|1|/etc/hostname
-rw-r--r--|root|root|172|1798409558|1|/etc/hosts
-rw-r--r--|root|root|312|1798409558|1|/etc/resolv.conf
8f7dd24cf4a8
127.0.0.1	localhost
::1	localhost ip6-localhost ip6-loopback
fe00::	ip6-localnet
ff00::	ip6-mcastprefix
ff02::1	ip6-allnodes
ff02::2	ip6-allrouters
172.19.0.2	8f7dd24cf4a8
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

## `docker run --rm alpine ls -la /`

```text
total 64
drwxr-xr-x    1 root     root          4096 Dec 27 22:12 .
drwxr-xr-x    1 root     root          4096 Dec 27 22:12 ..
-rwxr-xr-x    1 root     root             0 Dec 27 22:12 .dockerenv
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 bin
drwxr-xr-x    5 root     root           340 Dec 27 22:12 dev
drwxr-xr-x    1 root     root          4096 Dec 27 22:12 etc
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 home
drwxr-xr-x    6 root     root          4096 Dec 15 11:44 lib
drwxr-xr-x    5 root     root          4096 Dec 15 11:44 media
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 mnt
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 opt
dr-xr-xr-x  181 root     root             0 Dec 27 22:12 proc
drwx------    2 root     root          4096 Dec 15 11:44 root
drwxr-xr-x    3 root     root          4096 Dec 15 11:44 run
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 sbin
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 srv
dr-xr-xr-x   12 root     root             0 Dec 27 22:12 sys
drwxrwxrwt    2 root     root          4096 Dec 15 11:44 tmp
drwxr-xr-x    7 root     root          4096 Dec 15 11:44 usr
drwxr-xr-x   11 root     root          4096 Dec 15 11:44 var
[exit 0]
```

## `docker run --rm alpine ls -la /etc`

```text
total 156
drwxr-xr-x    1 root     root          4096 Dec 27 22:12 .
drwxr-xr-x    1 root     root          4096 Dec 27 22:12 ..
-rw-r--r--    1 root     root             7 Dec 15 11:42 alpine-release
drwxr-xr-x    4 root     root          4096 Dec 15 11:44 apk
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 busybox-paths.d
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 crontabs
-rw-r--r--    1 root     root            89 Nov 29 18:24 fstab
-rw-r--r--    1 root     root           523 Nov 29 18:24 group
-rw-r--r--    1 root     root            13 Dec 27 22:12 hostname
-rw-r--r--    1 root     root           172 Dec 27 22:12 hosts
-rw-r--r--    1 root     root           570 Nov 29 18:24 inittab
-rw-r--r--    1 root     root            51 Dec 15 11:42 issue
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 logrotate.d
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 modprobe.d
-rw-r--r--    1 root     root            15 Nov 29 18:24 modules
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 modules-load.d
-rw-r--r--    1 root     root           284 Nov 29 18:24 motd
lrwxrwxrwx    1 root     root            12 Dec 27 22:12 mtab -> /proc/mounts
drwxr-xr-x    8 root     root          4096 Dec 15 11:44 network
-rw-r--r--    1 root     root           205 Nov 29 18:24 nsswitch.conf
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 opt
lrwxrwxrwx    1 root     root            21 Dec 15 11:44 os-release -> ../usr/lib/os-release
-rw-r--r--    1 root     root           702 Nov 29 18:24 passwd
drwxr-xr-x    7 root     root          4096 Dec 15 11:44 periodic
-rw-r--r--    1 root     root           547 Nov 29 18:24 profile
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 profile.d
-rw-r--r--    1 root     root          3144 Nov 29 18:24 protocols
-rw-r--r--    1 root     root           222 Dec 27 22:12 resolv.conf
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 secfixes.d
-rw-r--r--    1 root     root           156 Dec  1 09:52 securetty
-rw-r--r--    1 root     root         12813 Nov 29 18:24 services
-rw-r-----    1 root     shadow         260 Dec 15 11:44 shadow
-rw-r--r--    1 root     root            38 Nov 29 18:24 shells
drwxr-xr-x    4 root     root          4096 Dec 15 11:44 ssl
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 ssl1.1
-rw-r--r--    1 root     root            53 Nov 29 18:24 sysctl.conf
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 sysctl.d
drwxr-xr-x    2 root     root          4096 Dec 15 11:44 udhcpc
[exit 0]
```

## More folders, recorded later

Recorded on 2026-12-28 in the same way, for the folders that servers write into when they start, with this script as `/in/list-more.sh`. A folder that holds nothing is listed only by its own line; a folder named twice in `DIRS` shows twice.

```sh
DIRS="/run /run/lock /var/cache /var/cache/nginx /run/postgresql /var/run"
describe() {
  target=""; [ -L "$1" ] && target=$(readlink "$1")
  printf 'entry|%s|%s|%s\n' "$1" "$(stat -c '%A|%U|%G|%s|%Y|%h' "$1")" "$target"
}
for d in $DIRS; do
  [ -L "$d" ] && { describe "$d"; continue; }
  [ -d "$d" ] || continue
  describe "$d"
  for f in "$d"/* "$d"/.[!.]*; do
    [ -e "$f" ] || [ -L "$f" ] || continue
    describe "$f"
  done
done
```

## `docker run --rm -v /capture/inputs:/in:ro --entrypoint sh alpine:latest /in/list-more.sh`

```text
entry|/run|drwxr-xr-x|root|root|4096|1797335055|3|
entry|/run/lock|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/run/lock|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/var/cache|drwxr-xr-x|root|root|4096|1797335055|4|
entry|/var/cache/apk|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/var/cache/misc|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/var/run|lrwxrwxrwx|root|root|6|1797335055|1|../run
[exit 0]
```

## `docker run --rm -v /capture/inputs:/in:ro --entrypoint sh alpine:3.24 /in/list-more.sh`

```text
entry|/run|drwxr-xr-x|root|root|4096|1793870342|3|
entry|/run/lock|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/run/lock|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/var/cache|drwxr-xr-x|root|root|4096|1793870342|4|
entry|/var/cache/apk|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/var/cache/misc|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/var/run|lrwxrwxrwx|root|root|6|1793870342|1|../run
[exit 0]
```

## `docker run --rm -v /capture/inputs:/in:ro --entrypoint sh ubuntu:latest /in/list-more.sh`

```text
entry|/run|drwxr-xr-x|root|root|4096|1795448915|4|
entry|/run/lock|drwxrwxrwt|root|root|4096|1795448859|2|
entry|/run/systemd|drwxr-xr-x|root|root|4096|1795448915|2|
entry|/run/lock|drwxrwxrwt|root|root|4096|1795448859|2|
entry|/var/cache|drwxr-xr-x|root|root|4096|1795448915|5|
entry|/var/cache/apt|drwxr-xr-x|root|root|4096|1795448915|3|
entry|/var/cache/debconf|drwxr-xr-x|root|root|4096|1795448916|3|
entry|/var/cache/ldconfig|drwx------|root|root|4096|1795448916|2|
entry|/var/run|lrwxrwxrwx|root|root|4|1795448859|1|/run
[exit 0]
```

## `docker run --rm -v /capture/inputs:/in:ro --entrypoint sh ubuntu:24.04 /in/list-more.sh`

```text
entry|/run|drwxr-xr-x|root|root|4096|1797267856|4|
entry|/run/lock|drwxrwxrwt|root|root|4096|1797267372|2|
entry|/run/systemd|drwxr-xr-x|root|root|4096|1797267856|2|
entry|/run/lock|drwxrwxrwt|root|root|4096|1797267372|2|
entry|/var/cache|drwxr-xr-x|root|root|4096|1797267851|5|
entry|/var/cache/apt|drwxr-xr-x|root|root|4096|1797267856|3|
entry|/var/cache/debconf|drwxr-xr-x|root|root|4096|1797267849|2|
entry|/var/cache/ldconfig|drwx------|root|root|4096|1797267847|2|
entry|/var/run|lrwxrwxrwx|root|root|4|1797267372|1|/run
[exit 0]
```

## `docker run --rm -v /capture/inputs:/in:ro --entrypoint sh busybox:latest /in/list-more.sh`

```text
(no output)
[exit 0]
```

## `docker run --rm -v /capture/inputs:/in:ro --entrypoint sh nginx:alpine /in/list-more.sh`

```text
entry|/run|drwxr-xr-x|root|root|4096|1793870342|3|
entry|/run/lock|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/run/lock|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/var/cache|drwxr-xr-x|root|root|4096|1796851112|1|
entry|/var/cache/apk|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/var/cache/fontconfig|drwxr-xr-x|root|root|4096|1796851112|2|
entry|/var/cache/misc|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/var/cache/nginx|drwxr-xr-x|root|root|4096|1796850890|2|
entry|/var/cache/nginx|drwxr-xr-x|root|root|4096|1796850890|2|
entry|/var/run|lrwxrwxrwx|root|root|6|1793870342|1|../run
[exit 0]
```

## `docker run --rm -v /capture/inputs:/in:ro --entrypoint sh nginx:latest /in/list-more.sh`

```text
entry|/run|drwxr-xr-x|root|root|4096|1797552000|3|
entry|/run/lock|drwxrwxrwt|root|root|4096|1797552000|2|
entry|/run/lock|drwxrwxrwt|root|root|4096|1797552000|2|
entry|/var/cache|drwxr-xr-x|root|root|4096|1797646634|1|
entry|/var/cache/apt|drwxr-xr-x|root|root|4096|1797646618|1|
entry|/var/cache/debconf|drwxr-xr-x|root|root|4096|1797646636|1|
entry|/var/cache/ldconfig|drwx------|root|root|4096|1797646636|1|
entry|/var/cache/nginx|drwxr-xr-x|root|root|4096|1796234971|2|
entry|/var/cache/nginx|drwxr-xr-x|root|root|4096|1796234971|2|
entry|/var/run|lrwxrwxrwx|root|root|4|1797552000|1|/run
[exit 0]
```

## `docker run --rm -v /capture/inputs:/in:ro --entrypoint sh redis:alpine /in/list-more.sh`

```text
entry|/run|drwxr-xr-x|root|root|4096|1793870359|3|
entry|/run/lock|drwxr-xr-x|root|root|4096|1793870359|2|
entry|/run/lock|drwxr-xr-x|root|root|4096|1793870359|2|
entry|/var/cache|drwxr-xr-x|root|root|4096|1793870359|4|
entry|/var/cache/apk|drwxr-xr-x|root|root|4096|1793870359|2|
entry|/var/cache/misc|drwxr-xr-x|root|root|4096|1793870359|2|
entry|/var/run|lrwxrwxrwx|root|root|6|1793870359|1|../run
[exit 0]
```

## `docker run --rm -v /capture/inputs:/in:ro --entrypoint sh redis:latest /in/list-more.sh`

```text
entry|/run|drwxr-xr-x|root|root|4096|1797552000|3|
entry|/run/lock|drwxrwxrwt|root|root|4096|1797552000|2|
entry|/run/lock|drwxrwxrwt|root|root|4096|1797552000|2|
entry|/var/cache|drwxr-xr-x|root|root|4096|1797552000|1|
entry|/var/cache/apt|drwxr-xr-x|root|root|4096|1797647535|1|
entry|/var/cache/debconf|drwxr-xr-x|root|root|4096|1797647981|1|
entry|/var/cache/ldconfig|drwx------|root|root|4096|1797647980|1|
entry|/var/run|lrwxrwxrwx|root|root|4|1797552000|1|/run
[exit 0]
```

## `docker run --rm -v /capture/inputs:/in:ro --entrypoint sh postgres:latest /in/list-more.sh`

```text
entry|/run|drwxr-xr-x|root|root|4096|1797647447|1|
entry|/run/adduser|-rw-r--r--|root|root|0|1797647447|1|
entry|/run/lock|drwxrwxrwt|root|root|4096|1797647447|1|
entry|/run/log|drwxr-xr-x|root|root|4096|1797647447|2|
entry|/run/postgresql|drwxrwsrwt|postgres|postgres|4096|1797647419|2|
entry|/run/sendsigs.omit.d|drwxr-xr-x|root|root|4096|1797647447|2|
entry|/run/shm|lrwxrwxrwx|root|root|8|1797647447|1|/dev/shm
entry|/run/sshd|drwxr-xr-x|root|root|4096|1797647447|2|
entry|/run/systemd|drwxr-xr-x|root|root|4096|1797647447|9|
entry|/run/user|drwxr-xr-x|root|root|4096|1797647447|2|
entry|/run/lock|drwxrwxrwt|root|root|4096|1797647447|1|
entry|/run/lock/subsys|drwxr-xr-x|root|root|4096|1797647447|2|
entry|/var/cache|drwxr-xr-x|root|root|4096|1797647447|1|
entry|/var/cache/adduser|drwxr-xr-x|root|root|4096|1746555946|2|
entry|/var/cache/apt|drwxr-xr-x|root|root|4096|1797647421|1|
entry|/var/cache/debconf|drwxr-xr-x|root|root|4096|1797647452|1|
entry|/var/cache/ldconfig|drwx------|root|root|4096|1797647457|1|
entry|/var/cache/postgresql|drwxr-xr-x|root|root|4096|1797647447|3|
entry|/var/cache/private|drwx------|root|root|4096|1797647447|2|
entry|/run/postgresql|drwxrwsrwt|postgres|postgres|4096|1797647419|2|
entry|/var/run|lrwxrwxrwx|root|root|4|1797552000|1|/run
[exit 0]
```

## `docker run --rm -v /capture/inputs:/in:ro --entrypoint sh postgres:17-alpine /in/list-more.sh`

```text
entry|/run|drwxr-xr-x|root|root|4096|1797387761|1|
entry|/run/lock|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/run/postgresql|drwxrwsrwt|postgres|postgres|4096|1797387761|2|
entry|/run/lock|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/var/cache|drwxr-xr-x|root|root|4096|1797335055|4|
entry|/var/cache/apk|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/var/cache/misc|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/run/postgresql|drwxrwsrwt|postgres|postgres|4096|1797387761|2|
entry|/var/run|lrwxrwxrwx|root|root|6|1797335055|1|../run
[exit 0]
```

## `/etc/profile.d` of the alpine images, recorded later

Recorded on 2026-12-28 in the same way, with `list-more.sh` changed to `DIRS="/etc/profile.d"` and saved as `/in/list-profile.sh`, so `docker system df` can tell which files a container added there.

list-more.sh
## `docker run --rm -v /capture/inputs:/in:ro --entrypoint sh alpine:latest /in/list-profile.sh`

```text
entry|/etc/profile.d|drwxr-xr-x|root|root|4096|1797335055|2|
entry|/etc/profile.d/20locale.sh|-rw-r--r--|root|root|97|1795976648|1|
entry|/etc/profile.d/README|-rw-r--r--|root|root|249|1795976648|1|
entry|/etc/profile.d/color_prompt.sh.disabled|-rw-r--r--|root|root|447|1795976648|1|
[exit 0]
```

## `docker run --rm -v /capture/inputs:/in:ro --entrypoint sh alpine:3.24 /in/list-profile.sh`

```text
entry|/etc/profile.d|drwxr-xr-x|root|root|4096|1793870342|2|
entry|/etc/profile.d/20locale.sh|-rw-r--r--|root|root|97|1774381254|1|
entry|/etc/profile.d/README|-rw-r--r--|root|root|249|1774381254|1|
entry|/etc/profile.d/color_prompt.sh.disabled|-rw-r--r--|root|root|447|1774381254|1|
[exit 0]
```
