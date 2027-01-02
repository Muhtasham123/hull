# Real output: tar in a container

Recorded on 2 January 2027 with Docker client and engine 29.10.2, in the codespace of this project. The terminal was 160 columns wide. Read [README.md](README.md) first for the known oddities. Commands without a prompt are typed in `/home/student`, whose owner is the user with number 1000; this computer calls that user `node`, and the simulator calls it `student`. Color codes were taken out.

## What to take from it

- **busybox and GNU tar differ** in their texts, and in the size of an archive: GNU rounds up to 10240 bytes.
- **The order of the files inside an archive is the order on the disk.** The simulator sorts them by name.

## Backup and restore

Before these blocks: `docker run -d --name tb -v tnotes:/data -v /home/student/tarwork:/backup alpine sleep 1000`, the same with the name `tu` and `ubuntu`, and in `tb`: `mkdir /data/sub /empty; echo one > /data/a.txt; echo two > /data/sub/b.txt`.

### `docker exec tb tar cf /backup/tb.tar -C /data .`

```text
(no output)
[exit 0]
```

### `docker exec tb tar cvf /backup/tb-v.tar -C /data .`

```text
./
./sub/
./sub/b.txt
./a.txt
[exit 0]
```

### `docker exec tb tar cvf /backup/tb-abs.tar /data`

```text
tar: removing leading '/' from member names
data/
data/sub/
data/sub/b.txt
data/a.txt
[exit 0]
```

### `docker exec tb tar czf /backup/tb.tar.gz /data`

```text
tar: removing leading '/' from member names
[exit 0]
```

### `docker exec tb tar czvf /backup/tb-2.tar.gz -C /data a.txt sub`

```text
a.txt
sub/
sub/b.txt
[exit 0]
```

### `docker exec tb tar -czvf /backup/tb-3.tar.gz -C / data`

```text
data/
data/sub/
data/sub/b.txt
data/a.txt
[exit 0]
```

### `docker exec tb tar tf /backup/tb-v.tar`

```text
./
./sub/
./sub/b.txt
./a.txt
[exit 0]
```

### `docker exec tb tar tvf /backup/tb-v.tar`

```text
drwxr-xr-x root/root         0 2027-01-02 12:17:46 ./
drwxr-xr-x root/root         0 2027-01-02 12:17:46 ./sub/
-rw-r--r-- root/root         4 2027-01-02 12:17:46 ./sub/b.txt
-rw-r--r-- root/root         4 2027-01-02 12:17:46 ./a.txt
[exit 0]
```

### `docker exec tb tar tzf /backup/tb.tar.gz`

```text
data/
data/sub/
data/sub/b.txt
data/a.txt
[exit 0]
```

### `docker exec tb tar tf /backup/tb.tar.gz`

```text
data/
data/sub/
data/sub/b.txt
data/a.txt
[exit 0]
```

### `docker exec tb tar xf /backup/tb.tar.gz -C /empty`

```text
(no output)
[exit 0]
```

### `docker exec tb ls -laR /empty`

```text
/empty:
total 12
drwxr-xr-x    3 root     root          4096 Jan  2 12:17 .
drwxr-xr-x    1 root     root          4096 Jan  2 12:17 ..
drwxr-xr-x    3 root     root          4096 Jan  2 12:17 data

/empty/data:
total 16
drwxr-xr-x    3 root     root          4096 Jan  2 12:17 .
drwxr-xr-x    3 root     root          4096 Jan  2 12:17 ..
-rw-r--r--    1 root     root             4 Jan  2 12:17 a.txt
drwxr-xr-x    2 root     root          4096 Jan  2 12:17 sub

/empty/data/sub:
total 12
drwxr-xr-x    2 root     root          4096 Jan  2 12:17 .
drwxr-xr-x    3 root     root          4096 Jan  2 12:17 ..
-rw-r--r--    1 root     root             4 Jan  2 12:17 b.txt
[exit 0]
```

### `docker exec tb tar xvf /backup/tb-v.tar -C /empty`

```text
./
./sub/
./sub/b.txt
./a.txt
[exit 0]
```

### `docker exec tb tar xzvf /backup/tb.tar.gz -C /empty`

```text
data/
data/sub/
data/sub/b.txt
data/a.txt
[exit 0]
```

### `docker exec tb tar xf /backup/tb.tar -C /nosuch`

```text
tar: can't change directory to '/nosuch': No such file or directory
[exit 1]
```

### `docker exec tb tar xf /backup/nope.tar`

```text
tar: can't open '/backup/nope.tar': No such file or directory
[exit 1]
```

### `docker exec tb tar tf /backup/nope.tar`

```text
tar: can't open '/backup/nope.tar': No such file or directory
[exit 1]
```

### `docker exec tb tar tzf /backup/tb.tar`

```text
tar: invalid magic
tar: short read
[exit 1]
```

### `docker exec tb tar tf /etc/hostname`

```text
tar: invalid tar magic
[exit 1]
```

### `docker exec tb tar cf /backup/x.tar -C /nosuch .`

```text
tar: can't change directory to '/nosuch': No such file or directory
[exit 1]
```

### `docker exec tb tar cf /backup/x.tar nosuch`

```text
tar: nosuch: No such file or directory
tar: error exit delayed from previous errors
[exit 1]
```

### `docker exec tb tar cf /nosuch/x.tar /data`

```text
tar: can't open '/nosuch/x.tar': No such file or directory
[exit 1]
```

### `docker exec tb tar cf /data/self.tar -C /data .`

```text
tar: ./self.tar: file is the archive; skipping
[exit 0]
```

### `docker exec tb rm -f /data/self.tar`

```text
(no output)
[exit 0]
```

### `docker exec tb tar cf /backup/x.tar`

```text
tar: empty archive
[exit 1]
```

### `docker exec tb tar`

```text
BusyBox v1.38.0 (2026-12-01 09:52:13 UTC) multi-call binary.

Usage: tar c|x|t [-ZzJjahmvokO] [-f TARFILE] [-C DIR] [-T FILE] [-X FILE] [LONGOPT]... [FILE]...

Create, extract, or list files from a tar file

	c	Create
	x	Extract
	t	List
	-f FILE	Name of TARFILE ('-' for stdin/out)
	-C DIR	Change to DIR before operation
	-v	Verbose
	-O	Extract to stdout
	-m	Don't restore mtime
	-o	Don't restore user:group
	-k	Don't replace existing files
	-Z	(De)compress using compress
	-z	(De)compress using gzip
	-J	(De)compress using xz
	-j	(De)compress using bzip2
	--lzma	(De)compress using lzma
	-a	(De)compress based on extension
	-h	Follow symlinks
	-T FILE	File with names to include
	-X FILE	File with glob patterns to exclude
	--exclude PATTERN	Glob pattern to exclude
	--overwrite		Replace existing files
	--strip-components NUM	NUM of leading components to strip
	--no-recursion		Don't descend in directories
	--numeric-owner		Use numeric user:group
	--no-same-permissions	Don't restore access permissions
[exit 1]
```

### `docker exec tb tar cf`

```text
tar: option requires an argument: f
BusyBox v1.38.0 (2026-12-01 09:52:13 UTC) multi-call binary.

Usage: tar c|x|t [-ZzJjahmvokO] [-f TARFILE] [-C DIR] [-T FILE] [-X FILE] [LONGOPT]... [FILE]...

Create, extract, or list files from a tar file

	c	Create
	x	Extract
	t	List
	-f FILE	Name of TARFILE ('-' for stdin/out)
	-C DIR	Change to DIR before operation
	-v	Verbose
	-O	Extract to stdout
	-m	Don't restore mtime
	-o	Don't restore user:group
	-k	Don't replace existing files
	-Z	(De)compress using compress
	-z	(De)compress using gzip
	-J	(De)compress using xz
	-j	(De)compress using bzip2
	--lzma	(De)compress using lzma
	-a	(De)compress based on extension
	-h	Follow symlinks
	-T FILE	File with names to include
	-X FILE	File with glob patterns to exclude
	--exclude PATTERN	Glob pattern to exclude
	--overwrite		Replace existing files
	--strip-components NUM	NUM of leading components to strip
	--no-recursion		Don't descend in directories
	--numeric-owner		Use numeric user:group
	--no-same-permissions	Don't restore access permissions
[exit 1]
```

### `docker exec tb tar --nope`

```text
tar: unrecognized option: nope
BusyBox v1.38.0 (2026-12-01 09:52:13 UTC) multi-call binary.

Usage: tar c|x|t [-ZzJjahmvokO] [-f TARFILE] [-C DIR] [-T FILE] [-X FILE] [LONGOPT]... [FILE]...

Create, extract, or list files from a tar file

	c	Create
	x	Extract
	t	List
	-f FILE	Name of TARFILE ('-' for stdin/out)
	-C DIR	Change to DIR before operation
	-v	Verbose
	-O	Extract to stdout
	-m	Don't restore mtime
	-o	Don't restore user:group
	-k	Don't replace existing files
	-Z	(De)compress using compress
	-z	(De)compress using gzip
	-J	(De)compress using xz
	-j	(De)compress using bzip2
	--lzma	(De)compress using lzma
	-a	(De)compress based on extension
	-h	Follow symlinks
	-T FILE	File with names to include
	-X FILE	File with glob patterns to exclude
	--exclude PATTERN	Glob pattern to exclude
	--overwrite		Replace existing files
	--strip-components NUM	NUM of leading components to strip
	--no-recursion		Don't descend in directories
	--numeric-owner		Use numeric user:group
	--no-same-permissions	Don't restore access permissions
[exit 1]
```

### `docker exec tb sh -c 'cd /data && tar cf /backup/cd.tar .; tar cf /backup/star.tar *; tar tf /backup/star.tar'`

```text
a.txt
sub/
sub/b.txt
[exit 0]
```

### `docker exec tb sh -c 'cd /backup && tar c -f f.tar a.txt; tar cf - /data | tar tf -'`

```text
data/
data/sub/
data/sub/b.txt
data/a.txt
tar: a.txt: No such file or directory
tar: error exit delayed from previous errors
tar: removing leading '/' from member names
[exit 0]
```

### `docker exec tb tar --version`

```text
tar (busybox) 1.38.0
[exit 0]
```

### `docker exec tb tar -cf /backup/dash.tar -C /data --exclude sub .`

```text
(no output)
[exit 0]
```

### `docker exec tb tar tf /backup/dash.tar`

```text
./
./a.txt
[exit 0]
```

### `docker exec tu tar cf /backup/tu.tar -C /data .`

```text
(no output)
[exit 0]
```

### `docker exec tu tar cvf /backup/tu-v.tar -C /data .`

```text
./
./sub/
./sub/b.txt
./a.txt
[exit 0]
```

### `docker exec tu tar cvf /backup/tu-abs.tar /data`

```text
tar: Removing leading `/' from member names
/data/
/data/sub/
/data/sub/b.txt
/data/a.txt
[exit 0]
```

### `docker exec tu tar czf /backup/tu.tar.gz /data`

```text
tar: Removing leading `/' from member names
[exit 0]
```

### `docker exec tu tar czvf /backup/tu-2.tar.gz -C /data a.txt sub`

```text
a.txt
sub/
sub/b.txt
[exit 0]
```

### `docker exec tu tar -czvf /backup/tu-3.tar.gz -C / data`

```text
data/
data/sub/
data/sub/b.txt
data/a.txt
[exit 0]
```

### `docker exec tu tar tf /backup/tu-v.tar`

```text
./
./sub/
./sub/b.txt
./a.txt
[exit 0]
```

### `docker exec tu tar tvf /backup/tu-v.tar`

```text
drwxr-xr-x root/root         0 2027-01-02 12:17 ./
drwxr-xr-x root/root         0 2027-01-02 12:17 ./sub/
-rw-r--r-- root/root         4 2027-01-02 12:17 ./sub/b.txt
-rw-r--r-- root/root         4 2027-01-02 12:17 ./a.txt
[exit 0]
```

### `docker exec tu tar tzf /backup/tu.tar.gz`

```text
data/
data/sub/
data/sub/b.txt
data/a.txt
[exit 0]
```

### `docker exec tu tar tf /backup/tu.tar.gz`

```text
data/
data/sub/
data/sub/b.txt
data/a.txt
[exit 0]
```

### `docker exec tu tar xf /backup/tu.tar.gz -C /empty`

```text
(no output)
[exit 0]
```

### `docker exec tu ls -laR /empty`

```text
/empty:
total 12
drwxr-xr-x 3 root root 4096 Jan  2 12:17 .
drwxr-xr-x 1 root root 4096 Jan  2 12:17 ..
drwxr-xr-x 3 root root 4096 Jan  2 12:17 data

/empty/data:
total 16
drwxr-xr-x 3 root root 4096 Jan  2 12:17 .
drwxr-xr-x 3 root root 4096 Jan  2 12:17 ..
-rw-r--r-- 1 root root    4 Jan  2 12:17 a.txt
drwxr-xr-x 2 root root 4096 Jan  2 12:17 sub

/empty/data/sub:
total 12
drwxr-xr-x 2 root root 4096 Jan  2 12:17 .
drwxr-xr-x 3 root root 4096 Jan  2 12:17 ..
-rw-r--r-- 1 root root    4 Jan  2 12:17 b.txt
[exit 0]
```

### `docker exec tu tar xvf /backup/tu-v.tar -C /empty`

```text
./
./sub/
./sub/b.txt
./a.txt
[exit 0]
```

### `docker exec tu tar xzvf /backup/tu.tar.gz -C /empty`

```text
data/
data/sub/
data/sub/b.txt
data/a.txt
[exit 0]
```

### `docker exec tu tar xf /backup/tu.tar -C /nosuch`

```text
tar: /nosuch: Cannot open: No such file or directory
tar: Error is not recoverable: exiting now
[exit 2]
```

### `docker exec tu tar xf /backup/nope.tar`

```text
tar: /backup/nope.tar: Cannot open: No such file or directory
tar: Error is not recoverable: exiting now
[exit 2]
```

### `docker exec tu tar tf /backup/nope.tar`

```text
tar: /backup/nope.tar: Cannot open: No such file or directory
tar: Error is not recoverable: exiting now
[exit 2]
```

### `docker exec tu tar tzf /backup/tu.tar`

```text

gzip: stdin: not in gzip format
tar: Child returned status 1
tar: Error is not recoverable: exiting now
[exit 2]
```

### `docker exec tu tar tf /etc/hostname`

```text
tar: This does not look like a tar archive
tar: Exiting with failure status due to previous errors
[exit 2]
```

### `docker exec tu tar cf /backup/x.tar -C /nosuch .`

```text
tar: /nosuch: Cannot open: No such file or directory
tar: Error is not recoverable: exiting now
[exit 2]
```

### `docker exec tu tar cf /backup/x.tar nosuch`

```text
tar: nosuch: Cannot stat: No such file or directory
tar: Exiting with failure status due to previous errors
[exit 2]
```

### `docker exec tu tar cf /nosuch/x.tar /data`

```text
tar: /nosuch/x.tar: Cannot open: No such file or directory
tar: Error is not recoverable: exiting now
[exit 2]
```

### `docker exec tu tar cf /data/self.tar -C /data .`

```text
tar: ./self.tar: archive cannot contain itself; not dumped
[exit 0]
```

### `docker exec tu rm -f /data/self.tar`

```text
(no output)
[exit 0]
```

### `docker exec tu tar cf /backup/x.tar`

```text
tar: Cowardly refusing to create an empty archive
Try 'tar --help' or 'tar --usage' for more information.
[exit 2]
```

### `docker exec tu tar`

```text
tar: You must specify one of the '-Acdtrux', '--delete' or '--test-label' options
Try 'tar --help' or 'tar --usage' for more information.
[exit 2]
```

### `docker exec tu tar cf`

```text
tar: Old option 'f' requires an argument.
Try 'tar --help' or 'tar --usage' for more information.
[exit 2]
```

### `docker exec tu tar --nope`

```text
tar: unrecognized option '--nope'
Try 'tar --help' or 'tar --usage' for more information.
[exit 64]
```

### `docker exec tu sh -c 'cd /data && tar cf /backup/cd.tar .; tar cf /backup/star.tar *; tar tf /backup/star.tar'`

```text
a.txt
sub/
sub/b.txt
[exit 0]
```

### `docker exec tu sh -c 'cd /backup && tar c -f f.tar a.txt; tar cf - /data | tar tf -'`

```text
tar: a.txt: Cannot stat: No such file or directory
tar: Exiting with failure status due to previous errors
tar: Removing leading `/' from member names
data/
data/sub/
data/sub/b.txt
data/a.txt
[exit 0]
```

### `docker exec tu tar --version`

```text
tar (GNU tar) 1.35
Copyright (C) 2023 Free Software Foundation, Inc.
License GPLv3+: GNU GPL version 3 or later <https://gnu.org/licenses/gpl.html>.
This is free software: you are free to change and redistribute it.
There is NO WARRANTY, to the extent permitted by law.

Written by John Gilmore and Jay Fenlason.
[exit 0]
```

### `docker exec tu tar -cf /backup/dash.tar -C /data --exclude sub .`

```text
(no output)
[exit 0]
```

### `docker exec tu tar tf /backup/dash.tar`

```text
./
./a.txt
[exit 0]
```

### `ls -l tarwork`

```text
total 132
-rw-r--r-- 1 root root 10240 Jan  2 12:17 cd.tar
-rw-r--r-- 1 root root 10240 Jan  2 12:17 dash.tar
-rw-r--r-- 1 root root 10240 Jan  2 12:17 f.tar
-rw-r--r-- 1 root root 10240 Jan  2 12:17 star.tar
-rw-r--r-- 1 root root   154 Jan  2 12:17 tb-2.tar.gz
-rw-r--r-- 1 root root   174 Jan  2 12:17 tb-3.tar.gz
-rw-r--r-- 1 root root  4096 Jan  2 12:17 tb-abs.tar
-rw-r--r-- 1 root root  4096 Jan  2 12:17 tb-v.tar
-rw-r--r-- 1 root root  4096 Jan  2 12:17 tb.tar
-rw-r--r-- 1 root root   174 Jan  2 12:17 tb.tar.gz
-rw-r--r-- 1 root root   167 Jan  2 12:17 tu-2.tar.gz
-rw-r--r-- 1 root root   188 Jan  2 12:17 tu-3.tar.gz
-rw-r--r-- 1 root root 10240 Jan  2 12:17 tu-abs.tar
-rw-r--r-- 1 root root 10240 Jan  2 12:17 tu-v.tar
-rw-r--r-- 1 root root 10240 Jan  2 12:17 tu.tar
-rw-r--r-- 1 root root   188 Jan  2 12:17 tu.tar.gz
-rw-r--r-- 1 root root 10240 Jan  2 12:17 x.tar
[exit 0]
```

### `docker run --rm -v tnotes:/data:ro -v ./tarwork:/backup alpine tar xf /backup/tb.tar -C /data`

```text
tar: can't remove old file ./sub/b.txt: Read-only file system
[exit 1]
```

### `docker run --rm -v tnotes:/data:ro -v ./tarwork:/backup ubuntu tar xf /backup/tb.tar -C /data`

```text
tar: ./sub/b.txt: Cannot open: File exists
tar: ./sub: Cannot utime: Read-only file system
tar: ./sub: Cannot change ownership to uid 0, gid 0: Read-only file system
tar: ./a.txt: Cannot open: File exists
tar: .: Cannot utime: Read-only file system
tar: .: Cannot change ownership to uid 0, gid 0: Read-only file system
tar: Exiting with failure status due to previous errors
[exit 2]
```

### `docker run --rm -v ./tarwork:/backup:ro alpine tar cf /backup/ro.tar /etc/motd`

```text
tar: can't open '/backup/ro.tar': Read-only file system
[exit 1]
```

### `docker run --rm -v ./tarwork:/backup:ro ubuntu tar cf /backup/ro.tar /etc/passwd`

```text
tar: /backup/ro.tar: Cannot open: Read-only file system
tar: Error is not recoverable: exiting now
[exit 2]
```
