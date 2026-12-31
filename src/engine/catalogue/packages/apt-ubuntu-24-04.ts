import { CURL_FILES } from './apt-curl-files';
import type { AptImage } from './package-image';

/*
 * What apt-get printed and wrote in the image ubuntu:24.04. Made from the recordings in
 * docs/real-output/16-packages.md.
 */

export const APT_UBUNTU_24_04: AptImage = {
  updateLines: [
    'Get:1 http://archive.ubuntu.com/ubuntu noble InRelease [256 kB]',
    'Get:2 http://security.ubuntu.com/ubuntu noble-security InRelease [126 kB]',
    'Get:3 http://archive.ubuntu.com/ubuntu noble-updates InRelease [126 kB]',
    'Get:4 http://archive.ubuntu.com/ubuntu noble-backports InRelease [126 kB]',
    'Get:5 http://archive.ubuntu.com/ubuntu noble/main amd64 Packages [1808 kB]',
    'Get:6 http://security.ubuntu.com/ubuntu noble-security/multiverse amd64 Packages [68.4 kB]',
    'Get:7 http://security.ubuntu.com/ubuntu noble-security/universe amd64 Packages [1643 kB]',
    'Get:8 http://archive.ubuntu.com/ubuntu noble/universe amd64 Packages [19.3 MB]',
    'Get:9 http://security.ubuntu.com/ubuntu noble-security/restricted amd64 Packages [2447 kB]',
    'Get:10 http://security.ubuntu.com/ubuntu noble-security/main amd64 Packages [1623 kB]',
    'Get:11 http://archive.ubuntu.com/ubuntu noble/restricted amd64 Packages [117 kB]',
    'Get:12 http://archive.ubuntu.com/ubuntu noble/multiverse amd64 Packages [331 kB]',
    'Get:13 http://archive.ubuntu.com/ubuntu noble-updates/restricted amd64 Packages [2655 kB]',
    'Get:14 http://archive.ubuntu.com/ubuntu noble-updates/main amd64 Packages [1973 kB]',
    'Get:15 http://archive.ubuntu.com/ubuntu noble-updates/universe amd64 Packages [2239 kB]',
    'Get:16 http://archive.ubuntu.com/ubuntu noble-updates/multiverse amd64 Packages [61.4 kB]',
    'Get:17 http://archive.ubuntu.com/ubuntu noble-backports/main amd64 Packages [78.2 kB]',
    'Get:18 http://archive.ubuntu.com/ubuntu noble-backports/multiverse amd64 Packages [669 B]',
    'Get:19 http://archive.ubuntu.com/ubuntu noble-backports/universe amd64 Packages [40.8 kB]',
    'Fetched 35.0 MB in 36s (963 kB/s)',
  ],
  repeatedUpdateLines: [
    'Hit:1 http://security.ubuntu.com/ubuntu noble-security InRelease',
    'Hit:2 http://archive.ubuntu.com/ubuntu noble InRelease',
    'Hit:3 http://archive.ubuntu.com/ubuntu noble-updates InRelease',
    'Hit:4 http://archive.ubuntu.com/ubuntu noble-backports InRelease',
  ],
  listFiles: `
~var
 ~lib
  ~apt
   ~lists
    +archive.ubuntu.com_ubuntu_dists_noble-backports_InRelease
    +archive.ubuntu.com_ubuntu_dists_noble-backports_main_binary-amd64_Packages.lz4
    +archive.ubuntu.com_ubuntu_dists_noble-backports_multiverse_binary-amd64_Packages.lz4
    +archive.ubuntu.com_ubuntu_dists_noble-backports_universe_binary-amd64_Packages.lz4
    +archive.ubuntu.com_ubuntu_dists_noble-updates_InRelease
    +archive.ubuntu.com_ubuntu_dists_noble-updates_main_binary-amd64_Packages.lz4
    +archive.ubuntu.com_ubuntu_dists_noble-updates_multiverse_binary-amd64_Packages.lz4
    +archive.ubuntu.com_ubuntu_dists_noble-updates_restricted_binary-amd64_Packages.lz4
    +archive.ubuntu.com_ubuntu_dists_noble-updates_universe_binary-amd64_Packages.lz4
    +archive.ubuntu.com_ubuntu_dists_noble_InRelease
    +archive.ubuntu.com_ubuntu_dists_noble_main_binary-amd64_Packages.lz4
    +archive.ubuntu.com_ubuntu_dists_noble_multiverse_binary-amd64_Packages.lz4
    +archive.ubuntu.com_ubuntu_dists_noble_restricted_binary-amd64_Packages.lz4
    +archive.ubuntu.com_ubuntu_dists_noble_universe_binary-amd64_Packages.lz4
    +auxfiles
    +lock
    +partial
    +security.ubuntu.com_ubuntu_dists_noble-security_InRelease
    +security.ubuntu.com_ubuntu_dists_noble-security_main_binary-amd64_Packages.lz4
    +security.ubuntu.com_ubuntu_dists_noble-security_multiverse_binary-amd64_Packages.lz4
    +security.ubuntu.com_ubuntu_dists_noble-security_restricted_binary-amd64_Packages.lz4
    +security.ubuntu.com_ubuntu_dists_noble-security_universe_binary-amd64_Packages.lz4
`,
  saysSolving: false,
  notUpgraded: 6,
  debconf: {
    runsBeforeUnpacking: false,
    readlineProblem:
      "(Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.38.2 /usr/local/share/perl/5.38.2 /usr/lib/x86_64-linux-gnu/perl5/5.38 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.38 /usr/share/perl/5.38 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)",
    readlineProblemInTerminal:
      "(Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.38.2 /usr/local/share/perl/5.38.2 /usr/lib/x86_64-linux-gnu/perl5/5.38 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.38 /usr/share/perl/5.38 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)",
    teletypeNeedsTerminal: false,
  },
  archives: {
    openssl:
      'http://archive.ubuntu.com/ubuntu noble-updates/main amd64 openssl amd64 3.0.13-0ubuntu3.18 [1002 kB]',
    'ca-certificates':
      'http://archive.ubuntu.com/ubuntu noble-updates/main amd64 ca-certificates all 20261130ubuntu0.24.04.1 [131 kB]',
    'krb5-locales':
      'http://archive.ubuntu.com/ubuntu noble-updates/main amd64 krb5-locales all 1.20.1-6ubuntu2.13 [16.8 kB]',
    libkrb5support0:
      'http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libkrb5support0 amd64 1.20.1-6ubuntu2.13 [36.4 kB]',
    libk5crypto3:
      'http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libk5crypto3 amd64 1.20.1-6ubuntu2.13 [82.0 kB]',
    libkeyutils1:
      'http://archive.ubuntu.com/ubuntu noble/main amd64 libkeyutils1 amd64 1.6.3-3build1 [9490 B]',
    'libkrb5-3':
      'http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libkrb5-3 amd64 1.20.1-6ubuntu2.13 [348 kB]',
    'libgssapi-krb5-2':
      'http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libgssapi-krb5-2 amd64 1.20.1-6ubuntu2.13 [143 kB]',
    'libnghttp2-14':
      'http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libnghttp2-14 amd64 1.59.0-1ubuntu0.5 [74.7 kB]',
    libpsl5t64:
      'http://archive.ubuntu.com/ubuntu noble/main amd64 libpsl5t64 amd64 0.21.2-1.1build1 [57.1 kB]',
    publicsuffix:
      'http://archive.ubuntu.com/ubuntu noble/main amd64 publicsuffix all 20231001.0357-0.1 [129 kB]',
    libbrotli1:
      'http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libbrotli1 amd64 1.1.0-2ubuntu0.1 [331 kB]',
    'libsasl2-modules-db':
      'http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libsasl2-modules-db amd64 2.1.28+dfsg1-5ubuntu3.2 [20.5 kB]',
    'libsasl2-2':
      'http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libsasl2-2 amd64 2.1.28+dfsg1-5ubuntu3.2 [53.2 kB]',
    libldap2:
      'http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libldap2 amd64 2.6.10+dfsg-0ubuntu0.24.04.1 [198 kB]',
    librtmp1:
      'http://archive.ubuntu.com/ubuntu noble/main amd64 librtmp1 amd64 2.4+20151223.gitfa8646d.1-2build7 [56.3 kB]',
    'libssh-4':
      'http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libssh-4 amd64 0.10.6-2ubuntu0.6 [191 kB]',
    libcurl4t64:
      'http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libcurl4t64 amd64 8.5.0-2ubuntu10.18 [345 kB]',
    curl: 'http://archive.ubuntu.com/ubuntu noble-updates/main amd64 curl amd64 8.5.0-2ubuntu10.18 [226 kB]',
    'libldap-common':
      'http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libldap-common all 2.6.10+dfsg-0ubuntu0.24.04.1 [32.9 kB]',
    'libsasl2-modules':
      'http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libsasl2-modules amd64 2.1.28+dfsg1-5ubuntu3.2 [70.1 kB]',
    'libcap2-bin':
      'http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libcap2-bin amd64 1:2.66-5ubuntu2.4 [34.1 kB]',
    'iputils-ping':
      'http://archive.ubuntu.com/ubuntu noble-updates/main amd64 iputils-ping amd64 3:20240117-1ubuntu0.1 [44.6 kB]',
    'libpam-cap':
      'http://archive.ubuntu.com/ubuntu noble-updates/main amd64 libpam-cap amd64 1:2.66-5ubuntu2.4 [12.5 kB]',
  },
  namedWithProcessor:
    'libbrotli1 libcurl4t64 libgssapi-krb5-2 libk5crypto3 libkeyutils1 libkrb5-3 libkrb5support0 libldap2 libnghttp2-14 libpam-cap libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules libsasl2-modules-db libssh-4',
  setUpNotes: {
    'ca-certificates': [
      '<debconf>',
      'Updating certificates in /etc/ssl/certs...',
      '112 added, 0 removed; done.',
      'Running hooks in /etc/ca-certificates/update.d...',
      'done.',
    ],
    'libpam-cap': ['<debconf>'],
  },
  triggers: { 'libc-bin': ['Processing triggers for libc-bin (2.39-0ubuntu8.13) ...'] },
  installs: {
    curl: {
      suggested:
        'krb5-doc krb5-user libsasl2-modules-gssapi-mit | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp libsasl2-modules-sql',
      recommended: '',
      downloadSize: '3554 kB',
      diskSpace: '9161 kB',
      fetched: '3554 kB in 8s (459 kB/s)',
      knownFiles: 4381,
      packages:
        'openssl ca-certificates krb5-locales libkrb5support0 libk5crypto3 libkeyutils1 libkrb5-3 libgssapi-krb5-2 libnghttp2-14 libpsl5t64 publicsuffix libbrotli1 libsasl2-modules-db libsasl2-2 libldap2 librtmp1 libssh-4 libcurl4t64 curl libldap-common libsasl2-modules',
      setUp:
        'libkeyutils1 libbrotli1 libsasl2-modules libpsl5t64 libnghttp2-14 krb5-locales libldap-common libkrb5support0 libsasl2-modules-db librtmp1 libk5crypto3 libsasl2-2 libkrb5-3 openssl publicsuffix libldap2 ca-certificates libgssapi-krb5-2 libssh-4 libcurl4t64 curl',
      triggers: 'libc-bin',
    },
    'iputils-ping after curl': {
      suggested: '',
      recommended: '',
      downloadSize: '91.2 kB',
      diskSpace: '322 kB',
      fetched: '91.2 kB in 2s (54.4 kB/s)',
      knownFiles: 4980,
      packages: 'libcap2-bin iputils-ping libpam-cap',
      setUp: 'libcap2-bin libpam-cap iputils-ping',
      triggers: '',
    },
    'iputils-ping': {
      suggested: '',
      recommended: '',
      downloadSize: '91.2 kB',
      diskSpace: '322 kB',
      fetched: '91.2 kB in 1s (61.6 kB/s)',
      knownFiles: 4381,
      packages: 'libcap2-bin iputils-ping libpam-cap',
      setUp: 'libcap2-bin libpam-cap iputils-ping',
      triggers: '',
    },
    'curl after iputils-ping': {
      suggested:
        'krb5-doc krb5-user libsasl2-modules-gssapi-mit | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp libsasl2-modules-sql',
      recommended: '',
      downloadSize: '3554 kB',
      diskSpace: '9161 kB',
      fetched: '3554 kB in 25s (143 kB/s)',
      knownFiles: 4413,
      packages:
        'openssl ca-certificates krb5-locales libkrb5support0 libk5crypto3 libkeyutils1 libkrb5-3 libgssapi-krb5-2 libnghttp2-14 libpsl5t64 publicsuffix libbrotli1 libsasl2-modules-db libsasl2-2 libldap2 librtmp1 libssh-4 libcurl4t64 curl libldap-common libsasl2-modules',
      setUp:
        'libkeyutils1 libbrotli1 libsasl2-modules libpsl5t64 libnghttp2-14 krb5-locales libldap-common libkrb5support0 libsasl2-modules-db librtmp1 libk5crypto3 libsasl2-2 libkrb5-3 openssl publicsuffix libldap2 ca-certificates libgssapi-krb5-2 libssh-4 libcurl4t64 curl',
      triggers: 'libc-bin',
    },
    both: {
      suggested:
        'krb5-doc krb5-user libsasl2-modules-gssapi-mit | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp libsasl2-modules-sql',
      recommended: '',
      downloadSize: '3645 kB',
      diskSpace: '9482 kB',
      fetched: '3645 kB in 13s (277 kB/s)',
      knownFiles: 4381,
      packages:
        'openssl ca-certificates libcap2-bin iputils-ping krb5-locales libkrb5support0 libk5crypto3 libkeyutils1 libkrb5-3 libgssapi-krb5-2 libpam-cap libnghttp2-14 libpsl5t64 publicsuffix libbrotli1 libsasl2-modules-db libsasl2-2 libldap2 librtmp1 libssh-4 libcurl4t64 curl libldap-common libsasl2-modules',
      setUp:
        'libkeyutils1 libbrotli1 libsasl2-modules libpsl5t64 libnghttp2-14 krb5-locales libldap-common libkrb5support0 libsasl2-modules-db libcap2-bin librtmp1 libk5crypto3 libsasl2-2 libkrb5-3 openssl libpam-cap iputils-ping publicsuffix libldap2 ca-certificates libgssapi-krb5-2 libssh-4 libcurl4t64 curl',
      triggers: 'libc-bin',
    },
  },
  installFiles: {
    curl: [
      CURL_FILES,
      `
~etc
 +gss
  +mech.d
 +ldap
  +ldap.conf
 +ssl
  +certs
   +2ccbdda3.0
   +30e1580d.0
   +36c6b318.0
   +422cf4bf.0
   +6805c744.0
   +9cd9d94b.0
   +9e654b62.0
   +OISTE_Server_Root_ECC_G1.pem
   +OISTE_Server_Root_RSA_G1.pem
   +SECOM_TLS_ECC_Root_CA_2024.pem
   +SECOM_TLS_RSA_Root_CA_2024.pem
   +SwissSign_RSA_TLS_Root_CA_2022_-_1.pem
   +Telia_EC_TLS_Root_CA_v3.pem
   +Telia_RSA_TLS_Root_CA_v3.pem
   +TrustAsia_TLS_ECC_Root_CA.pem
   +TrustAsia_TLS_RSA_Root_CA.pem
   +b0d5255e.0
   +e-Szigno_TLS_Root_CA_2023.pem
   +f44703f1.0
   +faf4fe6b.0
  +openssl.cnf
  +private
~usr
 ~bin
  +c_rehash
  +openssl
 ~lib
  +sasl2
  +ssl
   +cert.pem
   +certs
   +misc
    +CA.pl
    +tsget
    +tsget.pl
   +openssl.cnf
   +private
  ~x86_64-linux-gnu
   +krb5
    +plugins
     +libkrb5
     +preauth
      +spake.so
   +libbrotlicommon.so.1.1.0
   +libbrotlidec.so.1.1.0
   +libbrotlienc.so.1.1.0
   +libgssapi_krb5.so.2
   +libgssapi_krb5.so.2.2
   +libk5crypto.so.3
   +libk5crypto.so.3.1
   +libkeyutils.so.1
   +libkeyutils.so.1.10
   +libkrb5.so.3
   +libkrb5.so.3.3
   +libkrb5support.so.0
   +libkrb5support.so.0.1
   +liblber.so.2
   +liblber.so.2.0.200
   +libldap.so.2
   +libldap.so.2.0.200
   +libnghttp2.so.14.26.0
   +libsasl2.so.2
   +libsasl2.so.2.0.25
   +libssh.so.4
   +libssh.so.4.9.6
   +sasl2
    +libanonymous.so
    +libanonymous.so.2
    +libanonymous.so.2.0.25
    +libcrammd5.so
    +libcrammd5.so.2
    +libcrammd5.so.2.0.25
    +libdigestmd5.so
    +libdigestmd5.so.2
    +libdigestmd5.so.2.0.25
    +liblogin.so
    +liblogin.so.2
    +liblogin.so.2.0.25
    +libntlm.so
    +libntlm.so.2
    +libntlm.so.2.0.25
    +libplain.so
    +libplain.so.2
    +libplain.so.2.0.25
    +libsasldb.so
    +libsasldb.so.2
    +libsasldb.so.2.0.25
    +libscram.so
    +libscram.so.2
    +libscram.so.2.0.25
 ~share
  +ca-certificates
   +mozilla
    +OISTE_Server_Root_ECC_G1.crt
    +OISTE_Server_Root_RSA_G1.crt
    +SECOM_TLS_ECC_Root_CA_2024.crt
    +SECOM_TLS_RSA_Root_CA_2024.crt
    +SwissSign_RSA_TLS_Root_CA_2022_-_1.crt
    +Telia_EC_TLS_Root_CA_v3.crt
    +Telia_RSA_TLS_Root_CA_v3.crt
    +TrustAsia_TLS_ECC_Root_CA.crt
    +TrustAsia_TLS_RSA_Root_CA.crt
    +e-Szigno_TLS_Root_CA_2023.crt
  ~doc
   +ca-certificates
    +changelog.gz
   +curl
    +changelog.Debian.gz
   +krb5-locales
    +changelog.Debian.gz
    +copyright
   +libbrotli1
    +changelog.Debian.gz
   +libcurl4t64
    +changelog.Debian.gz
   +libgssapi-krb5-2
    +changelog.Debian.gz
    +copyright
   +libk5crypto3
    +changelog.Debian.gz
    +copyright
   +libkeyutils1
    +changelog.Debian.gz
    +copyright
   +libkrb5-3
    +changelog.Debian.gz
    +copyright
   +libkrb5support0
    +changelog.Debian.gz
    +copyright
   +libldap-common
    +changelog.Debian.gz
    +copyright
   +libldap2
    +changelog.Debian.gz
    +copyright
   +libnghttp2-14
    +changelog.Debian.gz
   +libpsl5t64
    +changelog.Debian.gz
   +librtmp1
    +changelog.Debian.gz
   +libsasl2-2
    +changelog.Debian.gz
    +copyright
   +libsasl2-modules
    +changelog.Debian.gz
    +copyright
   +libsasl2-modules-db
    +changelog.Debian.gz
    +copyright
   +libssh-4
    +changelog.Debian.gz
    +copyright
   +openssl
    +HOWTO
    +changelog.Debian.gz
    +changelog.gz
    +copyright
   +publicsuffix
    +changelog.Debian.gz
  ~lintian
   ~overrides
    +libbrotli1
    +libcurl4t64
    +libgssapi-krb5-2
    +libkrb5-3
    +libkrb5support0
    +libpsl5t64
    +libssh-4
    +openssl
  +zsh
   +vendor-completions
~var
 ~cache
  ~debconf
   ~config.dat
   +config.dat-old
   ~templates.dat
   +templates.dat-old
 ~lib
  ~dpkg
   ~info
    +krb5-locales.list
    +krb5-locales.md5sums
    +libgssapi-krb5-2:amd64.list
    +libgssapi-krb5-2:amd64.md5sums
    +libgssapi-krb5-2:amd64.postinst
    +libgssapi-krb5-2:amd64.postrm
    +libgssapi-krb5-2:amd64.shlibs
    +libgssapi-krb5-2:amd64.symbols
    +libgssapi-krb5-2:amd64.triggers
    +libk5crypto3:amd64.list
    +libk5crypto3:amd64.md5sums
    +libk5crypto3:amd64.shlibs
    +libk5crypto3:amd64.symbols
    +libk5crypto3:amd64.triggers
    +libkeyutils1:amd64.list
    +libkeyutils1:amd64.md5sums
    +libkeyutils1:amd64.shlibs
    +libkeyutils1:amd64.symbols
    +libkeyutils1:amd64.triggers
    +libkrb5-3:amd64.list
    +libkrb5-3:amd64.md5sums
    +libkrb5-3:amd64.shlibs
    +libkrb5-3:amd64.symbols
    +libkrb5-3:amd64.triggers
    +libkrb5support0:amd64.list
    +libkrb5support0:amd64.md5sums
    +libkrb5support0:amd64.shlibs
    +libkrb5support0:amd64.symbols
    +libkrb5support0:amd64.triggers
    +libldap-common.conffiles
    +libldap-common.list
    +libldap-common.md5sums
    +libldap2:amd64.list
    +libldap2:amd64.md5sums
    +libldap2:amd64.shlibs
    +libldap2:amd64.symbols
    +libldap2:amd64.triggers
    +libsasl2-2:amd64.list
    +libsasl2-2:amd64.md5sums
    +libsasl2-2:amd64.shlibs
    +libsasl2-2:amd64.triggers
    +libsasl2-modules-db:amd64.list
    +libsasl2-modules-db:amd64.md5sums
    +libsasl2-modules:amd64.list
    +libsasl2-modules:amd64.md5sums
    +libsasl2-modules:amd64.postinst
    +libsasl2-modules:amd64.postrm
    +libsasl2-modules:amd64.preinst
    +libsasl2-modules:amd64.prerm
    +libssh-4:amd64.list
    +libssh-4:amd64.md5sums
    +libssh-4:amd64.shlibs
    +libssh-4:amd64.symbols
    +libssh-4:amd64.triggers
    +openssl.conffiles
    +openssl.list
    +openssl.md5sums
    +openssl.postinst
   +status-old
 ~log
  ~apt
   +term.log
`,
    ],
    'iputils-ping': [
      `
~etc
 ~pam.d
  ~common-account
  ~common-auth
  ~common-password
  ~common-session
  ~common-session-noninteractive
 ~security
  +capability.conf
~usr
 ~bin
  +ping
  +ping4
  +ping6
 ~lib
  ~x86_64-linux-gnu
   ~security
    +pam_cap.so
 ~sbin
  +capsh
  +getcap
  +getpcaps
  +setcap
 ~share
  ~doc
   +iputils-ping
    +changelog.Debian.gz
    +copyright
   +libcap2-bin
    +changelog.Debian.gz
    +copyright
   +libpam-cap
    +changelog.Debian.gz
    +copyright
  ~lintian
   ~overrides
    +libcap2-bin
    +libpam-cap
  ~pam-configs
   +capability
~var
 ~cache
  ~debconf
   ~config.dat
   +config.dat-old
   ~templates.dat
   +templates.dat-old
 ~lib
  ~apt
   ~extended_states
  ~dpkg
   ~info
    +iputils-ping.list
    +iputils-ping.md5sums
    +iputils-ping.postinst
    +libcap2-bin.list
    +libcap2-bin.md5sums
    +libpam-cap:amd64.conffiles
    +libpam-cap:amd64.list
    +libpam-cap:amd64.md5sums
    +libpam-cap:amd64.postinst
    +libpam-cap:amd64.prerm
   ~lock
   ~status
   +status-old
   ~triggers
    ~Lock
  ~pam
   ~account
   ~auth
   ~password
   ~seen
   ~session
   ~session-noninteractive
 ~log
  ~apt
   ~eipp.log.xz
   ~history.log
   +term.log
  ~dpkg.log
`,
    ],
  },
  versions: { curl: '8.5.0-2ubuntu10.18', 'iputils-ping': '3:20240117-1ubuntu0.1' },
  curlVersion: [
    'curl 8.5.0 (x86_64-pc-linux-gnu) libcurl/8.5.0 OpenSSL/3.0.13 zlib/1.3 brotli/1.1.0 zstd/1.5.5 libidn2/2.3.7 libpsl/0.21.2 (+libidn2/2.3.7) libssh/0.10.6/openssl/zlib nghttp2/1.59.0 librtmp/2.3 OpenLDAP/2.6.10',
    'Release-Date: 2023-12-06, security patched: 8.5.0-2ubuntu10.18',
    'Protocols: dict file ftp ftps gopher gophers http https imap imaps ldap ldaps mqtt pop3 pop3s rtmp rtsp scp sftp smb smbs smtp smtps telnet tftp',
    'Features: alt-svc AsynchDNS brotli GSS-API HSTS HTTP2 HTTPS-proxy IDN IPv6 Kerberos Largefile libz NTLM PSL SPNEGO SSL threadsafe TLS-SRP UnixSockets zstd',
  ],
  pingVersion: [
    'ping from iputils 20240117',
    'libcap: yes, IDN: yes, NLS: no, error.h: yes, getrandom(): yes, __fpending(): yes',
  ],
};
