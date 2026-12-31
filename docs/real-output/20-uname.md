# Real output: uname

Recorded from Docker client and engine 29.10.2, running in an isolated `docker:29.10.2-dind` container, on 30 December 2026. The computer runs Windows with Docker Desktop, so the kernel is the one of its small Linux virtual machine.

What to know:

- **Every container reports the same release and build**, whatever its image is: they share one kernel.
- **The end of `uname -a` differs.** Ubuntu's program adds the processor and the hardware platform, so `x86_64` stands there three times. Debian and BusyBox print it once. Alpine calls the system `Linux`, all others `GNU/Linux`.
- The simulator prints the release that its `docker info` shows, and the build text recorded here (decision 11).

## `docker run --rm --hostname hull ubuntu:24.04 uname -a`

```text
Linux hull 6.18.58.1-microsoft-standard-WSL2 #1 SMP PREEMPT_DYNAMIC Tue Oct 27 00:24:11 UTC 2026 x86_64 x86_64 x86_64 GNU/Linux
[exit 0]
```

## `docker run --rm --hostname hull ubuntu:24.04 uname`

```text
Linux
[exit 0]
```

## `docker run --rm --hostname hull ubuntu:24.04 uname -s`

```text
Linux
[exit 0]
```

## `docker run --rm --hostname hull ubuntu:24.04 uname -n`

```text
hull
[exit 0]
```

## `docker run --rm --hostname hull ubuntu:24.04 uname -r`

```text
6.18.58.1-microsoft-standard-WSL2
[exit 0]
```

## `docker run --rm --hostname hull ubuntu:24.04 uname -v`

```text
#1 SMP PREEMPT_DYNAMIC Tue Oct 27 00:24:11 UTC 2026
[exit 0]
```

## `docker run --rm --hostname hull ubuntu:24.04 uname -m`

```text
x86_64
[exit 0]
```

## `docker run --rm --hostname hull ubuntu:24.04 uname -o`

```text
GNU/Linux
[exit 0]
```

## `docker run --rm --hostname hull ubuntu:24.04 uname -sr`

```text
Linux 6.18.58.1-microsoft-standard-WSL2
[exit 0]
```

## `docker run --rm --hostname hull ubuntu:24.04 uname -x`

```text
uname: invalid option -- 'x'
Try 'uname --help' for more information.
[exit 1]
```

## `docker run --rm alpine uname`

```text
Linux
[exit 0]
```

## `docker run --rm alpine uname -a`

```text
Linux e97a382fd0e5 6.18.58.1-microsoft-standard-WSL2 #1 SMP PREEMPT_DYNAMIC Tue Oct 27 00:24:11 UTC 2026 x86_64 Linux
[exit 0]
```

## `docker run --rm alpine uname -s`

```text
Linux
[exit 0]
```

## `docker run --rm alpine uname -n`

```text
00dcb1a1dd12
[exit 0]
```

## `docker run --rm alpine uname -r`

```text
6.18.58.1-microsoft-standard-WSL2
[exit 0]
```

## `docker run --rm alpine uname -v`

```text
#1 SMP PREEMPT_DYNAMIC Tue Oct 27 00:24:11 UTC 2026
[exit 0]
```

## `docker run --rm alpine uname -m`

```text
x86_64
[exit 0]
```

## `docker run --rm alpine uname -o`

```text
Linux
[exit 0]
```

## `docker run --rm alpine uname -sr`

```text
Linux 6.18.58.1-microsoft-standard-WSL2
[exit 0]
```

## `docker run --rm busybox uname`

```text
Linux
[exit 0]
```

## `docker run --rm busybox uname -a`

```text
Linux b1332d9763b0 6.18.58.1-microsoft-standard-WSL2 #1 SMP PREEMPT_DYNAMIC Tue Oct 27 00:24:11 UTC 2026 x86_64 GNU/Linux
[exit 0]
```

## `docker run --rm busybox uname -s`

```text
Linux
[exit 0]
```

## `docker run --rm busybox uname -n`

```text
2a343ef44494
[exit 0]
```

## `docker run --rm busybox uname -r`

```text
6.18.58.1-microsoft-standard-WSL2
[exit 0]
```

## `docker run --rm busybox uname -v`

```text
#1 SMP PREEMPT_DYNAMIC Tue Oct 27 00:24:11 UTC 2026
[exit 0]
```

## `docker run --rm busybox uname -m`

```text
x86_64
[exit 0]
```

## `docker run --rm busybox uname -o`

```text
GNU/Linux
[exit 0]
```

## `docker run --rm busybox uname -sr`

```text
Linux 6.18.58.1-microsoft-standard-WSL2
[exit 0]
```

## `docker run --rm nginx uname`

```text
Linux
[exit 0]
```

## `docker run --rm nginx uname -a`

```text
Linux f092560c724a 6.18.58.1-microsoft-standard-WSL2 #1 SMP PREEMPT_DYNAMIC Tue Oct 27 00:24:11 UTC 2026 x86_64 GNU/Linux
[exit 0]
```

## `docker run --rm nginx uname -s`

```text
Linux
[exit 0]
```

## `docker run --rm nginx uname -n`

```text
776affc9c4c2
[exit 0]
```

## `docker run --rm nginx uname -r`

```text
6.18.58.1-microsoft-standard-WSL2
[exit 0]
```

## `docker run --rm nginx uname -v`

```text
#1 SMP PREEMPT_DYNAMIC Tue Oct 27 00:24:11 UTC 2026
[exit 0]
```

## `docker run --rm nginx uname -m`

```text
x86_64
[exit 0]
```

## `docker run --rm nginx uname -o`

```text
GNU/Linux
[exit 0]
```

## `docker run --rm nginx uname -sr`

```text
Linux 6.18.58.1-microsoft-standard-WSL2
[exit 0]
```
