import type { AptImage } from './package-image';

/*
 * What apt-get printed and wrote in the image nginx. Made from the recordings in
 * docs/real-output/16-packages.md.
 */

export const APT_NGINX: AptImage = {
  updateLines: [
    'Get:1 http://deb.debian.org/debian trixie InRelease [140 kB]',
    'Get:2 http://deb.debian.org/debian trixie-updates InRelease [47.3 kB]',
    'Get:3 http://deb.debian.org/debian-security trixie-security InRelease [43.4 kB]',
    'Get:4 http://deb.debian.org/debian trixie/main amd64 Packages [9679 kB]',
    'Get:5 http://deb.debian.org/debian trixie-updates/main amd64 Packages [1108 B]',
    'Get:6 http://deb.debian.org/debian-security trixie-security/main amd64 Packages [328 kB]',
    'Fetched 10.2 MB in 40s (259 kB/s)',
  ],
  repeatedUpdateLines: [
    'Hit:1 http://deb.debian.org/debian trixie InRelease',
    'Hit:2 http://deb.debian.org/debian trixie-updates InRelease',
    'Hit:3 http://deb.debian.org/debian-security trixie-security InRelease',
  ],
  listFiles: `
~var
 ~lib
  ~apt
   ~lists
    +auxfiles
    +deb.debian.org_debian-security_dists_trixie-security_InRelease
    +deb.debian.org_debian-security_dists_trixie-security_main_binary-amd64_Packages.lz4
    +deb.debian.org_debian_dists_trixie-updates_InRelease
    +deb.debian.org_debian_dists_trixie-updates_main_binary-amd64_Packages.lz4
    +deb.debian.org_debian_dists_trixie_InRelease
    +deb.debian.org_debian_dists_trixie_main_binary-amd64_Packages.lz4
    +lock
    +partial
`,
  saysSolving: false,
  notUpgraded: 0,
  debconf: {
    runsBeforeUnpacking: true,
    readlineProblem:
      "(Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)",
    readlineProblemInTerminal:
      "(Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)",
    teletypeNeedsTerminal: true,
  },
  archives: {
    'iputils-ping':
      'http://deb.debian.org/debian trixie/main amd64 iputils-ping amd64 3:20240905-3 [51.2 kB]',
    'linux-sysctl-defaults':
      'http://deb.debian.org/debian trixie/main amd64 linux-sysctl-defaults all 4.12.1 [5724 B]',
  },
  namedWithProcessor: '',
  setUpNotes: {},
  triggers: {},
  installs: {
    'iputils-ping': {
      suggested: '',
      recommended: '',
      downloadSize: '57.0 kB',
      diskSpace: '211 kB',
      fetched: '57.0 kB in 1s (60.0 kB/s)',
      knownFiles: 6722,
      packages: 'iputils-ping linux-sysctl-defaults',
      setUp: 'linux-sysctl-defaults iputils-ping',
      triggers: '',
    },
  },
  installFiles: {
    'iputils-ping': [
      `
~usr
 ~bin
  +ping
  +ping4
  +ping6
 ~lib
  +sysctl.d
   +50-default.conf
 ~share
  ~doc
   +iputils-ping
    +copyright
   +linux-sysctl-defaults
    +copyright
~var
 ~lib
  ~apt
   ~extended_states
  ~dpkg
   ~info
    +iputils-ping.list
    +iputils-ping.md5sums
    +linux-sysctl-defaults.list
    +linux-sysctl-defaults.md5sums
   ~lock
   ~status
   ~status-old
   ~triggers
    ~Lock
 ~log
  ~apt
   ~eipp.log.xz
   ~history.log
   ~term.log
  ~dpkg.log
`,
    ],
  },
  versions: { curl: '8.14.1-2+deb13u7', 'iputils-ping': '3:20240905-3' },
  curlVersion: [
    'curl 8.14.1 (x86_64-pc-linux-gnu) libcurl/8.14.1 OpenSSL/3.5.10 zlib/1.3.1 brotli/1.1.0 zstd/1.5.7 libidn2/2.3.8 libpsl/0.21.2 libssh2/1.11.1 nghttp2/1.64.0 nghttp3/1.8.0 librtmp/2.3 OpenLDAP/2.6.10',
    'Release-Date: 2025-06-04, security patched: 8.14.1-2+deb13u7',
    'Protocols: dict file ftp ftps gopher gophers http https imap imaps ipfs ipns ldap ldaps mqtt pop3 pop3s rtmp rtsp scp sftp smb smbs smtp smtps telnet tftp ws wss',
    'Features: alt-svc AsynchDNS brotli GSS-API HSTS HTTP2 HTTP3 HTTPS-proxy IDN IPv6 Kerberos Largefile libz NTLM PSL SPNEGO SSL threadsafe TLS-SRP UnixSockets zstd',
  ],
  pingVersion: [
    'ping from iputils 20240905',
    'libcap: yes, IDN: yes, NLS: no, error.h: yes, getrandom(): yes, __fpending(): yes',
  ],
};
