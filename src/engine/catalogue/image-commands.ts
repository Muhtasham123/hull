/*
 * Every command of each catalogue image: the programs in the folders of PATH, and what is
 * built into its shell. Copied from docs/real-output/18-container-shells.md. A command that
 * is here but that the simulator does not run says so, instead of "not found".
 */

/** In every image with BusyBox. */
const BUSYBOX_COMMANDS =
  '. : [ [[ acpid add-shell addgroup adduser adjtimex alias arch arp arping ash awk base64 basename bc beep bg blkdiscard blkid blockdev brctl break bunzip2 busybox bzcat bzip2 cal cat cd chattr chgrp chmod chown chpasswd chroot chvt cksum clear cmp comm command continue cp cpio crond crontab cryptpw cut date dc dd deallocvt delgroup deluser depmod df diff dirname dmesg dnsdomainname dos2unix du dumpkmap echo egrep eject env ether-wake eval exec exit expand export expr factor fallocate false fatattr fbset fbsplash fdflush fdisk fg fgrep find findfs flock fold free fsck fstrim fsync fuser getconf getopt getopts getty grep groups gunzip gzip halt hash hd head help hexdump history hostid hostname hwclock id ifconfig ifdown ifenslave ifup init inotifyd insmod install ionice iostat ip ipaddr ipcalc ipcrm ipcs iplink ipneigh iproute iprule iptunnel jobs kbd_mode kill killall killall5 klogd last less let link linux32 linux64 ln loadfont loadkmap local logger login logread losetup ls lsattr lsmod lsof lsusb lzcat lzma lzop makemime md5sum mdev mesg microcom mkdir mkdosfs mkfifo mkfs.vfat mknod mkpasswd mkswap mktemp modinfo modprobe more mount mountpoint mpstat mv nameif nanddump nandwrite nbd-client nc netstat nice nl nmeter nohup nologin nproc nsenter nslookup ntpd od openvt partprobe passwd paste pgrep pidof ping ping6 pipe_progress pivot_root pkill pmap poweroff printenv printf ps pscan pstree pwd pwdx raidautorun rdate rdev read readahead readlink readonly realpath reboot reformime remove-shell renice reset resize return rev rm rmdir rmmod route run-parts sed sendmail seq set setconsole setfont setkeycodes setlogcons setpriv setserial setsid sh sha1sum sha256sum sha3sum sha512sum shift showkey shred shuf slattach sleep sort source split ssl_client stat strings stty su sum swapoff swapon switch_root sync sysctl syslogd tac tail tar tee test time timeout times top touch tr traceroute traceroute6 trap tree true truncate tty ttysize tunctl type udhcpc udhcpc6 ulimit umask umount unalias uname unexpand uniq unix2dos unlink unlzma unset unshare unxz unzip uptime usleep uudecode uuencode vconfig vi vlock volname wait watch watchdog wc wget which who whoami whois xargs xxd xzcat yes zcat zcip';

/** In every Debian and Ubuntu image. */
const GNU_COMMANDS =
  '! . : [ [[ ]] add-shell agetty alias apt apt-cache apt-cdrom apt-config apt-get apt-mark arch awk b2sum base32 base64 basename basenc bash bashbug bg bind blkdiscard blkid blockdev break builtin caller captoinfo case cat cd chage chcon chfn chgpasswd chgrp chmod choom chown chpasswd chroot chrt chsh cksum clear clear_console cmp comm command compgen complete compopt continue coproc cp csplit cut dash date dd deb-systemd-helper deb-systemd-invoke debconf debconf-apt-progress debconf-communicate debconf-copydb debconf-escape debconf-set-selections debconf-show declare df diff diff3 dir dircolors dirname dirs disown dmesg dnsdomainname do domainname done dpkg dpkg-deb dpkg-divert dpkg-maintscript-helper dpkg-preconfigure dpkg-query dpkg-realpath dpkg-reconfigure dpkg-split dpkg-statoverride dpkg-trigger du echo egrep elif else enable env esac eval exec exit expand expiry export expr factor faillock fallocate false fc fg fgrep fi find findfs findmnt flock fmt fold for fsck fsfreeze fstab-decode fstrim function getconf getent getopt getopts getty gpasswd grep groupadd groupdel groupmod groups grpck grpconv grpunconv gunzip gzexe gzip hardlink hash head help history hostid hostname i386 iconv iconvconfig id if in infocmp infotocap install installkernel invoke-rc.d ionice ipcmk ipcrm ipcs ischroot jobs join kill killall5 ld.so ldconfig ldd let link linux32 linux64 ln local locale localedef logger login logname logout losetup ls lsblk lscpu lsipc lslocks lsns mapfile mawk mcookie md5sum mkdir mkfifo mkfs mkhomedir_helper mknod mkswap mktemp more mount mountpoint mv namei nawk newusers nice nisdomainname nl nohup nologin nproc nsenter numfmt od pager pam-auth-update pam_getenv pam_namespace_helper pam_timestamp_check partx passwd paste pathchk perl pidof pinky pldd policy-rc.d popd pr printenv printf prlimit ptx pushd pwck pwconv pwd pwhistory_helper pwunconv rbash read readarray readlink readonly readprofile realpath remove-shell renice reset return rgrep rm rmdir rmt rmt-tar rtcwake run-parts runcon runuser savelog script scriptlive scriptreplay sdiff sed select seq service set setarch setpriv setsid setterm sh sha1sum sha224sum sha256sum sha384sum sha512sum shadowconfig shift shopt shred shuf sleep sort source split start-stop-daemon stat stdbuf stty su sulogin sum suspend swaplabel swapoff swapon sync tabs tac tail tar tarcat taskset tee tempfile test then tic time timeout times toe touch tput tr trap true truncate tset tsort tty type typeset tzselect uclampset ulimit umask umount unalias uname uncompress unexpand uniq unix_chkpwd unix_update unlink unset unshare until update-alternatives update-passwd update-rc.d update-shells useradd userdel usermod users vdir vigr vipw wait wall wc whereis which which.debianutils while who whoami wipefs x86_64 xargs yes ypdomainname zcat zcmp zdiff zdump zegrep zfgrep zforce zgrep zic zless zmore znew zramctl { }';

/** What each image has besides those, by repository and tag. */
const OTHER_COMMANDS: Readonly<Record<string, { common: string; others: string }>> = {
  'alpine:latest': {
    common: BUSYBOX_COMMANDS,
    others:
      'apk bbconfig cttyhack getent iconv ldconfig ldd lsblk lzopcat rfkill scanelf sha384sum unlzop uuidgen vmstat',
  },
  'alpine:3.24': {
    common: BUSYBOX_COMMANDS,
    others: 'apk bbconfig getent iconv ldconfig ldd lzopcat rfkill scanelf unlzop',
  },
  'busybox:latest': {
    common: BUSYBOX_COMMANDS,
    others:
      'ar ascii base32 bootchartd chat chpst chrt conspy crc32 cttyhack devmem dhcprelay dnsd dpkg dpkg-deb dumpleases ed envdir envuidgid fakeidentd fdformat fgconsole freeramdisk fsck.minix fsfreeze ftpd ftpget ftpput getfattr hdparm hexedit httpd hush i2cdetect i2cdump i2cget i2cset i2ctransfer ifplugd inetd linuxrc logname lpd lpq lpr lsblk lspci lsscsi makedevs man mim mke2fs mkfs.ext2 mkfs.minix mt patch popmaildir powertop readprofile resume rpm rpm2cpio rtcwake run-init runlevel runsv runsvdir rx script scriptreplay seedrng setarch setfattr setuidgid sha384sum smemcap softlimit ssl_server start-stop-daemon sulogin sv svc svlogd svok taskset tc tcpsvd telnet telnetd tftp tftpd ts tsort ubiattach ubidetach ubimkvol ubirename ubirmvol ubirsvol ubiupdatevol udhcpd udpsvd uevent users uuidgen vmstat w wall xz',
  },
  'nginx:alpine': {
    common: BUSYBOX_COMMANDS,
    others:
      'apk bbconfig c_rehash curl cxpm envsubst fc-cache fc-cat fc-conflist fc-list fc-match fc-pattern fc-query fc-scan fc-validate geoiplookup geoiplookup6 getent iconv ldconfig ldd lzopcat nginx nginx-debug njs rfkill scanelf sxpm unlzop update-ca-certificates wcurl xsltproc yuvconvert',
  },
  'redis:alpine': {
    common: BUSYBOX_COMMANDS,
    others:
      'apk bbconfig docker-entrypoint.sh getent iconv ldconfig ldd lzopcat redis-benchmark redis-check-aof redis-check-rdb redis-cli redis-sentinel redis-server rfkill scanelf unlzop',
  },
  'postgres:17-alpine': {
    common: BUSYBOX_COMMANDS,
    others:
      'apk bash bbconfig clusterdb createdb createuser cttyhack docker-enforce-initdb.sh docker-ensure-initdb.sh docker-entrypoint.sh dropdb dropuser ecpg getent gosu iconv initdb ldconfig ldd lsblk lzopcat oid2name pg_amcheck pg_archivecleanup pg_basebackup pg_checksums pg_combinebackup pg_config pg_controldata pg_createsubscriber pg_ctl pg_dump pg_dumpall pg_isready pg_receivewal pg_recvlogical pg_resetwal pg_restore pg_rewind pg_test_fsync pg_test_timing pg_upgrade pg_verifybackup pg_waldump pg_walsummary pgbench pinentry postgres psql pzstd reindexdb rfkill scanelf sha384sum unlzop unzstd uuidgen vacuumdb vacuumlo vmstat xsltproc zstd zstdcat zstdgrep zstdless zstdmt',
  },
  'ubuntu:latest': {
    common: GNU_COMMANDS,
    others:
      'badblocks chattr coreutils debugfs dumpe2fs e2freefrag e2fsck e2image e2label e2mmpstatus e2scrub e2scrub_all e2undo e4crypt e4defrag filefrag free fsck.ext2 fsck.ext3 fsck.ext4 gnu[ gnuarch gnub2sum gnubase32 gnubase64 gnubasename gnubasenc gnucat gnuchcon gnuchgrp gnuchmod gnuchown gnuchroot gnucksum gnucomm gnucp gnucsplit gnucut gnudate gnudd gnudf gnudir gnudircolors gnudirname gnudu gnuecho gnuenv gnuexpand gnuexpr gnufactor gnufalse gnufmt gnufold gnugroups gnuhead gnuhostid gnuid gnuinstall gnujoin gnulink gnuln gnulogname gnuls gnumd5sum gnumkdir gnumkfifo gnumknod gnumktemp gnumv gnunice gnunl gnunohup gnunproc gnunumfmt gnuod gnupaste gnupathchk gnupinky gnupr gnuprintenv gnuprintf gnuptx gnupwd gnureadlink gnurealpath gnurm gnurmdir gnuruncon gnuseq gnusha1sum gnusha224sum gnusha256sum gnusha384sum gnusha512sum gnushred gnushuf gnusleep gnusort gnusplit gnustat gnustdbuf gnustty gnusum gnusync gnutac gnutail gnutee gnutest gnutimeout gnutouch gnutr gnutrue gnutruncate gnutsort gnutty gnuuname gnuunexpand gnuuniq gnuunlink gnuusers gnuvdir gnuwc gnuwho gnuwhoami gnuyes gpgv hashsum initctl locale-check logsave lsattr man mke2fs mkfs.ext2 mkfs.ext3 mkfs.ext4 mklost+found pam_extrausers_chkpwd pam_extrausers_update pebble perl5.40.1 pgrep pidwait pkill pmap ps pwdx resize2fs select-editor sensible-browser sensible-editor sensible-pager sensible-terminal sha3-224sum sha3-256sum sha3-384sum sha3-512sum sha3sum shake128sum shake256sum skill slabtop snice sysctl tload top tune2fs uptime vmstat w watch',
  },
  'ubuntu:24.04': {
    common: GNU_COMMANDS,
    others:
      'addpart apt-key badblocks blkzone chattr chcpu chmem cpgr cppw ctrlaltdel debugfs delpart dumpe2fs e2freefrag e2fsck e2image e2label e2mmpstatus e2scrub e2scrub_all e2undo e4crypt e4defrag faillog filefrag free fsck.cramfs fsck.ext2 fsck.ext3 fsck.ext4 fsck.minix gpgv groupmems initctl isosize last lastb lastlog ldattach ldconfig.real locale-check logsave lsattr lslogins lsmem man md5sum.textutils mesg mke2fs mkfs.bfs mkfs.cramfs mkfs.ext2 mkfs.ext3 mkfs.ext4 mkfs.minix mklost+found newgrp pam_extrausers_chkpwd pam_extrausers_update perl5.38.2 pgrep pidwait pivot_root pkill pmap ps pwdx rename.ul resize2fs resizepart rev select-editor sensible-browser sensible-editor sensible-pager sensible-terminal sg skill slabtop snice switch_root sysctl tload top tune2fs unminimize uptime utmpdump vmstat w watch wdctl',
  },
  'nginx:latest': {
    common: GNU_COMMANDS,
    others:
      'blkzone c_rehash chcpu chmem curl envsubst gettext gettext.sh isosize ldattach lslogins lsmem newgrp ngettext nginx nginx-debug njs openssl perl5.40.1 pivot_root rename.ul rev sg sqv switch_root update-ca-certificates wcurl wdctl',
  },
  'redis:latest': {
    common: GNU_COMMANDS,
    others:
      'blkzone chcpu chmem docker-entrypoint.sh isosize ldattach lslogins lsmem newgrp perl5.40.1 pivot_root redis-benchmark redis-check-aof redis-check-rdb redis-cli redis-sentinel redis-server rename.ul rev sg sqv switch_root wdctl',
  },
  'postgres:latest': {
    common: GNU_COMMANDS,
    others:
      'addgroup adduser blkzone busctl c_rehash chcpu chmem clusterdb corelist cpan cpan5.40-x86_64-linux-gnu createdb createlang createuser delgroup deluser dirmngr dirmngr-client docker-enforce-initdb.sh docker-ensure-initdb.sh docker-entrypoint.sh dropdb droplang dropuser enc2xs encguess free gosu gpg gpg-agent gpg-connect-agent gpgconf gpgsm h2ph h2xs hostnamectl initdb instmodsh isosize journalctl json_pp kernel-install ldattach less lessecho lessfile lesskey lesspipe libnetcfg locale-gen localectl loginctl lslogins lsmem lzcat lzcmp lzdiff lzegrep lzfgrep lzgrep lzless lzma lzmainfo lzmore make-ssl-cert networkctl newgrp oid2name openssl perl5.40-x86_64-linux-gnu perl5.40.1 perlbug perldoc perlivp perlthanks pg_amcheck pg_archivecleanup pg_backupcluster pg_basebackup pg_checksums pg_combinebackup pg_config pg_conftool pg_controldata pg_createcluster pg_createsubscriber pg_ctl pg_ctlcluster pg_dropcluster pg_dump pg_dumpall pg_isready pg_lsclusters pg_receivewal pg_receivexlog pg_recvlogical pg_renamecluster pg_resetwal pg_restore pg_restorecluster pg_rewind pg_test_fsync pg_test_timing pg_updatedicts pg_upgrade pg_upgradecluster pg_verifybackup pg_virtualenv pg_waldump pg_walsummary pgbench pgrep piconv pidwait pinentry pinentry-curses pivot_root pkill pl2pm pmap pod2html pod2man pod2text pod2usage podchecker postgres prove ps psql ptar ptardiff ptargrep pwdx pzstd reindexdb rename.ul rev run0 select-editor sensible-browser sensible-editor sensible-pager sensible-terminal sg shasum skill slabtop snice splain sqv streamzip switch_root sysctl systemctl systemd-ac-power systemd-analyze systemd-ask-password systemd-cat systemd-cgls systemd-cgtop systemd-confext systemd-creds systemd-delta systemd-detect-virt systemd-escape systemd-firstboot systemd-id128 systemd-inhibit systemd-machine-id-setup systemd-mount systemd-notify systemd-path systemd-run systemd-socket-activate systemd-stdio-bridge systemd-sysext systemd-sysusers systemd-tmpfiles systemd-tty-ask-password-agent systemd-umount systemd-vpick timedatectl tload top ucf ucfq ucfr unlzma unxz unzstd update-locale uptime vacuumdb vacuumlo validlocale varlinkctl vmstat w watch wdctl xsubpp xz xzcat xzcmp xzdiff xzegrep xzfgrep xzgrep xzless xzmore zipdetails zstd zstdcat zstdgrep zstdless zstdmt',
  },
};

/** The commands of "ubuntu:24.04", or null for an image that was not recorded. */
export function commandsOfImage(repository: string, tag: string): ReadonlySet<string> | null {
  const commands = OTHER_COMMANDS[`${repository}:${tag}`];
  return commands === undefined
    ? null
    : new Set([...commands.common.split(' '), ...commands.others.split(' ')]);
}
