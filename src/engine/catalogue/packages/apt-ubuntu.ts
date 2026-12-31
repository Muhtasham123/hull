import { CURL_FILES, NEWER_CURL_FILES } from './apt-curl-files';
import type { AptImage } from './package-image';

/*
 * What apt-get printed and wrote in the image ubuntu. Made from the recordings in
 * docs/real-output/16-packages.md.
 */

export const APT_UBUNTU: AptImage = {
  updateLines: [
    'Get:1 http://archive.ubuntu.com/ubuntu resolute InRelease [136 kB]',
    'Get:2 http://security.ubuntu.com/ubuntu resolute-security InRelease [137 kB]',
    'Get:3 http://archive.ubuntu.com/ubuntu resolute-updates InRelease [137 kB]',
    'Get:4 http://security.ubuntu.com/ubuntu resolute-security/universe amd64 Packages [782 kB]',
    'Get:5 http://archive.ubuntu.com/ubuntu resolute-backports InRelease [137 kB]',
    'Get:6 http://security.ubuntu.com/ubuntu resolute-security/multiverse amd64 Packages [54.1 kB]',
    'Get:7 http://security.ubuntu.com/ubuntu resolute-security/main amd64 Packages [1073 kB]',
    'Get:8 http://archive.ubuntu.com/ubuntu resolute/restricted amd64 Packages [189 kB]',
    'Get:9 http://security.ubuntu.com/ubuntu resolute-security/restricted amd64 Packages [850 kB]',
    'Get:10 http://archive.ubuntu.com/ubuntu resolute/universe amd64 Packages [20.1 MB]',
    'Get:11 http://archive.ubuntu.com/ubuntu resolute/multiverse amd64 Packages [352 kB]',
    'Get:12 http://archive.ubuntu.com/ubuntu resolute/main amd64 Packages [1874 kB]',
    'Get:13 http://archive.ubuntu.com/ubuntu resolute-updates/universe amd64 Packages [1024 kB]',
    'Get:14 http://archive.ubuntu.com/ubuntu resolute-updates/restricted amd64 Packages [981 kB]',
    'Get:15 http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 Packages [1345 kB]',
    'Get:16 http://archive.ubuntu.com/ubuntu resolute-updates/multiverse amd64 Packages [41.0 kB]',
    'Get:17 http://archive.ubuntu.com/ubuntu resolute-backports/universe amd64 Packages [3308 B]',
    'Fetched 29.2 MB in 35s (825 kB/s)',
  ],
  repeatedUpdateLines: [
    'Hit:1 http://security.ubuntu.com/ubuntu resolute-security InRelease',
    'Hit:2 http://archive.ubuntu.com/ubuntu resolute InRelease',
    'Hit:3 http://archive.ubuntu.com/ubuntu resolute-updates InRelease',
    'Hit:4 http://archive.ubuntu.com/ubuntu resolute-backports InRelease',
  ],
  listFiles: `
~var
 ~lib
  ~apt
   ~lists
    +archive.ubuntu.com_ubuntu_dists_resolute-backports_InRelease
    +archive.ubuntu.com_ubuntu_dists_resolute-backports_universe_binary-amd64_Packages.lz4
    +archive.ubuntu.com_ubuntu_dists_resolute-updates_InRelease
    +archive.ubuntu.com_ubuntu_dists_resolute-updates_main_binary-amd64_Packages.lz4
    +archive.ubuntu.com_ubuntu_dists_resolute-updates_multiverse_binary-amd64_Packages.lz4
    +archive.ubuntu.com_ubuntu_dists_resolute-updates_restricted_binary-amd64_Packages.lz4
    +archive.ubuntu.com_ubuntu_dists_resolute-updates_universe_binary-amd64_Packages.lz4
    +archive.ubuntu.com_ubuntu_dists_resolute_InRelease
    +archive.ubuntu.com_ubuntu_dists_resolute_main_binary-amd64_Packages.lz4
    +archive.ubuntu.com_ubuntu_dists_resolute_multiverse_binary-amd64_Packages.lz4
    +archive.ubuntu.com_ubuntu_dists_resolute_restricted_binary-amd64_Packages.lz4
    +archive.ubuntu.com_ubuntu_dists_resolute_universe_binary-amd64_Packages.lz4
    +auxfiles
    +lock
    +partial
    +security.ubuntu.com_ubuntu_dists_resolute-security_InRelease
    +security.ubuntu.com_ubuntu_dists_resolute-security_main_binary-amd64_Packages.lz4
    +security.ubuntu.com_ubuntu_dists_resolute-security_multiverse_binary-amd64_Packages.lz4
    +security.ubuntu.com_ubuntu_dists_resolute-security_restricted_binary-amd64_Packages.lz4
    +security.ubuntu.com_ubuntu_dists_resolute-security_universe_binary-amd64_Packages.lz4
`,
  saysSolving: true,
  notUpgraded: 26,
  debconf: {
    runsBeforeUnpacking: true,
    readlineProblem:
      "(Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)",
    readlineProblemInTerminal:
      "(Can't locate Term/ReadLine.pm in @INC (you may need to install the Term::ReadLine module) (@INC entries checked: /etc/perl /usr/local/lib/x86_64-linux-gnu/perl/5.40.1 /usr/local/share/perl/5.40.1 /usr/lib/x86_64-linux-gnu/perl5/5.40 /usr/share/perl5 /usr/lib/x86_64-linux-gnu/perl-base /usr/lib/x86_64-linux-gnu/perl/5.40 /usr/share/perl/5.40 /usr/local/lib/site_perl) at /usr/share/perl5/Debconf/FrontEnd/Readline.pm line 8.)",
    teletypeNeedsTerminal: true,
  },
  archives: {
    openssl:
      'http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 openssl amd64 3.5.5-1ubuntu3.8 [1243 kB]',
    'ca-certificates':
      'http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 ca-certificates all 20261130ubuntu0.26.04.1 [131 kB]',
    'krb5-locales':
      'http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 krb5-locales all 1.22.1-2ubuntu4.4 [15.3 kB]',
    libffi8: 'http://archive.ubuntu.com/ubuntu resolute/main amd64 libffi8 amd64 3.5.2-4 [26.3 kB]',
    libnettle8t64:
      'http://archive.ubuntu.com/ubuntu resolute/main amd64 libnettle8t64 amd64 3.10.2-1 [185 kB]',
    libhogweed6t64:
      'http://archive.ubuntu.com/ubuntu resolute/main amd64 libhogweed6t64 amd64 3.10.2-1 [201 kB]',
    libunistring5:
      'http://archive.ubuntu.com/ubuntu resolute/main amd64 libunistring5 amd64 1.3-2build1 [610 kB]',
    'libidn2-0':
      'http://archive.ubuntu.com/ubuntu resolute/main amd64 libidn2-0 amd64 2.3.8-4build1 [67.6 kB]',
    'libp11-kit0':
      'http://archive.ubuntu.com/ubuntu resolute/main amd64 libp11-kit0 amd64 0.26.2-2 [313 kB]',
    'libtasn1-6':
      'http://archive.ubuntu.com/ubuntu resolute/main amd64 libtasn1-6 amd64 4.21.0-2 [45.3 kB]',
    libgnutls30t64:
      'http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libgnutls30t64 amd64 3.8.12-2ubuntu1.1 [1029 kB]',
    libkrb5support0:
      'http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libkrb5support0 amd64 1.22.1-2ubuntu4.4 [35.1 kB]',
    libk5crypto3:
      'http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libk5crypto3 amd64 1.22.1-2ubuntu4.4 [82.0 kB]',
    libkeyutils1:
      'http://archive.ubuntu.com/ubuntu resolute/main amd64 libkeyutils1 amd64 1.6.3-6ubuntu3 [10.6 kB]',
    'libkrb5-3':
      'http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libkrb5-3 amd64 1.22.1-2ubuntu4.4 [361 kB]',
    'libgssapi-krb5-2':
      'http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libgssapi-krb5-2 amd64 1.22.1-2ubuntu4.4 [147 kB]',
    'bash-completion':
      'http://archive.ubuntu.com/ubuntu resolute/main amd64 bash-completion all 1:2.16.0-8build1 [214 kB]',
    'libnghttp2-14':
      'http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libnghttp2-14 amd64 1.68.0-2ubuntu0.3 [71.2 kB]',
    libpsl5t64:
      'http://archive.ubuntu.com/ubuntu resolute/main amd64 libpsl5t64 amd64 0.21.2-1.1build2 [59.5 kB]',
    publicsuffix:
      'http://archive.ubuntu.com/ubuntu resolute/main amd64 publicsuffix all 20260129.1928-1 [139 kB]',
    libbrotli1:
      'http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libbrotli1 amd64 1.2.0-3ubuntu0.1 [343 kB]',
    'libsasl2-modules-db':
      'http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libsasl2-modules-db amd64 2.1.28+dfsg1-9ubuntu3.1 [18.5 kB]',
    'libsasl2-2':
      'http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libsasl2-2 amd64 2.1.28+dfsg1-9ubuntu3.1 [54.0 kB]',
    'libldap-common':
      'http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libldap-common all 2.6.13+dfsg-0ubuntu0.26.04.1 [25.8 kB]',
    libldap2:
      'http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libldap2 amd64 2.6.13+dfsg-0ubuntu0.26.04.1 [194 kB]',
    librtmp1:
      'http://archive.ubuntu.com/ubuntu resolute/main amd64 librtmp1 amd64 2.4+20151223.gitfa8646d.1-3 [59.0 kB]',
    'libssh2-1t64':
      'http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libssh2-1t64 amd64 1.11.1-1ubuntu0.26.04.4 [138 kB]',
    libcurl4t64:
      'http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libcurl4t64 amd64 8.18.0-1ubuntu2.9 [431 kB]',
    curl: 'http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 curl amd64 8.18.0-1ubuntu2.9 [272 kB]',
    'libsasl2-modules':
      'http://archive.ubuntu.com/ubuntu resolute-updates/main amd64 libsasl2-modules amd64 2.1.28+dfsg1-9ubuntu3.1 [68.6 kB]',
    libcap2:
      'http://archive.ubuntu.com/ubuntu resolute/main amd64 libcap2 amd64 1:2.75-10ubuntu2 [29.3 kB]',
    'iputils-ping':
      'http://archive.ubuntu.com/ubuntu resolute/main amd64 iputils-ping amd64 3:20250605-1ubuntu1 [47.1 kB]',
    'linux-sysctl-defaults':
      'http://archive.ubuntu.com/ubuntu resolute/main amd64 linux-sysctl-defaults all 4.15ubuntu5 [6208 B]',
  },
  namedWithProcessor:
    'libbrotli1 libcap2 libcurl4t64 libffi8 libgnutls30t64 libgssapi-krb5-2 libhogweed6t64 libidn2-0 libk5crypto3 libkeyutils1 libkrb5-3 libkrb5support0 libldap2 libnettle8t64 libnghttp2-14 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules libsasl2-modules-db libssh2-1t64 libtasn1-6 libunistring5',
  setUpNotes: {
    'ca-certificates': [
      '<debconf>',
      'Updating certificates in /etc/ssl/certs...',
      '112 added, 0 removed; done.',
      'Running hooks in /etc/ca-certificates/update.d...',
      'done.',
    ],
    'iputils-ping': ['/var/lib/dpkg/info/iputils-ping.postinst: 8: setcap: not found'],
  },
  triggers: {
    'libc-bin': ['Processing triggers for libc-bin (2.43-2ubuntu2.7) ...'],
    procps: [
      'Processing triggers for procps (2:4.0.4-9ubuntu1) ...',
      'procps: Applying updated sysctl configuration',
      'sysctl: setting key "kernel.sysrq", ignoring: Read-only file system',
      'sysctl: setting key "kernel.core_uses_pid", ignoring: Read-only file system',
      'sysctl: setting key "net.ipv4.conf.default.rp_filter", ignoring: Read-only file system',
      'sysctl: setting key "net.ipv4.conf.eth0.rp_filter", ignoring: Read-only file system',
      'sysctl: setting key "net.ipv4.conf.lo.rp_filter", ignoring: Read-only file system',
      'sysctl: setting key "net.ipv4.conf.default.accept_source_route", ignoring: Read-only file system',
      'sysctl: setting key "net.ipv4.conf.eth0.accept_source_route", ignoring: Read-only file system',
      'sysctl: setting key "net.ipv4.conf.lo.accept_source_route", ignoring: Read-only file system',
      'sysctl: setting key "net.ipv4.conf.default.promote_secondaries", ignoring: Read-only file system',
      'sysctl: setting key "net.ipv4.conf.eth0.promote_secondaries", ignoring: Read-only file system',
      'sysctl: setting key "net.ipv4.conf.lo.promote_secondaries", ignoring: Read-only file system',
      'sysctl: setting key "net.ipv4.ping_group_range", ignoring: Read-only file system',
      'sysctl: setting key "fs.protected_hardlinks", ignoring: Read-only file system',
      'sysctl: setting key "fs.protected_symlinks", ignoring: Read-only file system',
      'sysctl: setting key "fs.protected_regular", ignoring: Read-only file system',
      'sysctl: setting key "fs.protected_fifos", ignoring: Read-only file system',
      'sysctl: setting key "vm.max_map_count", ignoring: Read-only file system',
      'sysctl: setting key "kernel.printk", ignoring: Read-only file system',
      'sysctl: setting key "net.ipv6.conf.all.use_tempaddr", ignoring: Read-only file system',
      'sysctl: setting key "net.ipv6.conf.default.use_tempaddr", ignoring: Read-only file system',
      'sysctl: setting key "kernel.kptr_restrict", ignoring: Read-only file system',
      'sysctl: setting key "kernel.sysrq", ignoring: Read-only file system',
      'sysctl: setting key "vm.max_map_count", ignoring: Read-only file system',
      'sysctl: setting key "net.ipv4.conf.default.rp_filter", ignoring: Read-only file system',
      'sysctl: setting key "net.ipv4.conf.all.rp_filter", ignoring: Read-only file system',
      'sysctl: setting key "kernel.yama.ptrace_scope", ignoring: Read-only file system',
      'sysctl: setting key "vm.mmap_min_addr", ignoring: Read-only file system',
    ],
  },
  installs: {
    curl: {
      suggested:
        'gnutls-bin krb5-doc krb5-user libsasl2-modules-gssapi-mit | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp libsasl2-modules-sql',
      recommended: '',
      downloadSize: '6592 kB',
      diskSpace: '20.1 MB',
      fetched: '6592 kB in 20s (327 kB/s)',
      knownFiles: 7789,
      packages:
        'openssl ca-certificates krb5-locales libffi8 libnettle8t64 libhogweed6t64 libunistring5 libidn2-0 libp11-kit0 libtasn1-6 libgnutls30t64 libkrb5support0 libk5crypto3 libkeyutils1 libkrb5-3 libgssapi-krb5-2 bash-completion libnghttp2-14 libpsl5t64 publicsuffix libbrotli1 libsasl2-modules-db libsasl2-2 libldap-common libldap2 librtmp1 libssh2-1t64 libcurl4t64 curl libsasl2-modules',
      setUp:
        'libkeyutils1 libbrotli1 libsasl2-modules libnghttp2-14 krb5-locales libldap-common libkrb5support0 libsasl2-modules-db libnettle8t64 bash-completion libunistring5 libk5crypto3 libsasl2-2 libffi8 libhogweed6t64 libtasn1-6 libkrb5-3 libssh2-1t64 openssl publicsuffix libldap2 libidn2-0 ca-certificates libp11-kit0 libgssapi-krb5-2 libgnutls30t64 libpsl5t64 librtmp1 libcurl4t64 curl',
      triggers: 'libc-bin',
    },
    'iputils-ping after curl': {
      suggested: '',
      recommended: '',
      downloadSize: '82.5 kB',
      diskSpace: '312 kB',
      fetched: '82.5 kB in 1s (62.4 kB/s)',
      knownFiles: 9604,
      packages: 'libcap2 iputils-ping linux-sysctl-defaults',
      setUp: 'libcap2 linux-sysctl-defaults iputils-ping',
      triggers: 'procps libc-bin',
    },
    'iputils-ping': {
      suggested: '',
      recommended: '',
      downloadSize: '761 kB',
      diskSpace: '2677 kB',
      fetched: '761 kB in 4s (204 kB/s)',
      knownFiles: 7789,
      packages: 'libcap2 libunistring5 libidn2-0 iputils-ping linux-sysctl-defaults',
      setUp: 'libcap2 linux-sysctl-defaults libunistring5 libidn2-0 iputils-ping',
      triggers: 'procps libc-bin',
    },
    'curl after iputils-ping': {
      suggested:
        'gnutls-bin krb5-doc krb5-user libsasl2-modules-gssapi-mit | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp libsasl2-modules-sql',
      recommended: '',
      downloadSize: '5913 kB',
      diskSpace: '17.7 MB',
      fetched: '5913 kB in 5s (1144 kB/s)',
      knownFiles: 7824,
      packages:
        'openssl ca-certificates krb5-locales libffi8 libnettle8t64 libhogweed6t64 libp11-kit0 libtasn1-6 libgnutls30t64 libkrb5support0 libk5crypto3 libkeyutils1 libkrb5-3 libgssapi-krb5-2 bash-completion libnghttp2-14 libpsl5t64 publicsuffix libbrotli1 libsasl2-modules-db libsasl2-2 libldap-common libldap2 librtmp1 libssh2-1t64 libcurl4t64 curl libsasl2-modules',
      setUp:
        'libkeyutils1 libbrotli1 libsasl2-modules libpsl5t64 libnghttp2-14 krb5-locales libldap-common libkrb5support0 libsasl2-modules-db libnettle8t64 bash-completion libk5crypto3 libsasl2-2 libffi8 libhogweed6t64 libtasn1-6 libkrb5-3 libssh2-1t64 openssl publicsuffix libldap2 ca-certificates libp11-kit0 libgssapi-krb5-2 libgnutls30t64 librtmp1 libcurl4t64 curl',
      triggers: 'libc-bin',
    },
    both: {
      suggested:
        'gnutls-bin krb5-doc krb5-user libsasl2-modules-gssapi-mit | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp libsasl2-modules-sql',
      recommended: '',
      downloadSize: '6674 kB',
      diskSpace: '20.4 MB',
      fetched: '6674 kB in 13s (518 kB/s)',
      knownFiles: 7789,
      packages:
        'openssl ca-certificates libcap2 libunistring5 libidn2-0 iputils-ping krb5-locales libffi8 libnettle8t64 libhogweed6t64 libp11-kit0 libtasn1-6 libgnutls30t64 libkrb5support0 libk5crypto3 libkeyutils1 libkrb5-3 libgssapi-krb5-2 linux-sysctl-defaults bash-completion libnghttp2-14 libpsl5t64 publicsuffix libbrotli1 libsasl2-modules-db libsasl2-2 libldap-common libldap2 librtmp1 libssh2-1t64 libcurl4t64 curl libsasl2-modules',
      setUp:
        'libkeyutils1 libbrotli1 libsasl2-modules libnghttp2-14 krb5-locales libldap-common libcap2 libkrb5support0 libsasl2-modules-db libnettle8t64 linux-sysctl-defaults bash-completion libunistring5 libk5crypto3 libsasl2-2 libffi8 libhogweed6t64 libtasn1-6 libkrb5-3 libssh2-1t64 openssl publicsuffix libldap2 libidn2-0 ca-certificates libp11-kit0 libgssapi-krb5-2 iputils-ping libgnutls30t64 libpsl5t64 librtmp1 libcurl4t64 curl',
      triggers: 'procps libc-bin',
    },
  },
  installFiles: {
    curl: [
      CURL_FILES,
      NEWER_CURL_FILES,
      `
~etc
 +gnutls
  +config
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
   +libbrotlicommon.so.1.2.0
   +libbrotlidec.so.1.2.0
   +libbrotlienc.so.1.2.0
   +libffi.so.8
   +libffi.so.8.2.0
   +libgnutls.so.30
   +libgnutls.so.30.41.1
   +libgssapi_krb5.so.2
   +libgssapi_krb5.so.2.2
   +libhogweed.so.6
   +libhogweed.so.6.11
   +libidn2.so.0
   +libidn2.so.0.4.0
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
   +libnettle.so.8
   +libnettle.so.8.11
   +libnghttp2.so.14.29.2
   +libp11-kit.so.0
   +libp11-kit.so.0.4.8
   +libsasl2.so.2
   +libsasl2.so.2.0.25
   +libtasn1.so.6
   +libtasn1.so.6.6.5
   +libunistring.so.5
   +libunistring.so.5.2.0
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
   +bash-completion
    +changelog.Debian.gz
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
   +libffi8
    +changelog.Debian.gz
    +copyright
   +libgnutls30t64
    +changelog.Debian.gz
    +copyright
   +libgssapi-krb5-2
    +NEWS.Debian.gz
    +changelog.Debian.gz
    +copyright
   +libhogweed6t64
    +changelog.Debian.gz
    +copyright
   +libidn2-0
    +changelog.Debian.gz
    +copyright
   +libk5crypto3
    +NEWS.Debian.gz
    +changelog.Debian.gz
    +copyright
   +libkeyutils1
    +changelog.Debian.gz
    +copyright
   +libkrb5-3
    +NEWS.Debian.gz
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
   +libnettle8t64
    +changelog.Debian.gz
    +copyright
   +libnghttp2-14
    +changelog.Debian.gz
   +libp11-kit0
    +changelog.Debian.gz
    +copyright
    +examples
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
   +libssh2-1t64
    +changelog.Debian.gz
   +libtasn1-6
    +changelog.Debian.gz
    +copyright
   +libunistring5
    +changelog.Debian.gz
    +copyright
   +openssl
    +HOWTO
    +changelog.Debian.gz
    +copyright
   +publicsuffix
    +changelog.Debian.gz
  ~fish
   ~vendor_completions.d
  ~lintian
   ~overrides
    +bash-completion
    +libbrotli1
    +libgnutls30t64
    +libgssapi-krb5-2
    +libhogweed6t64
    +libidn2-0
    +libkrb5-3
    +libkrb5support0
    +libnettle8t64
    +libpsl5t64
    +openssl
  ~zsh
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
    +ca-certificates.prerm
    +krb5-locales.list
    +krb5-locales.md5sums
    +libffi8:amd64.list
    +libffi8:amd64.md5sums
    +libffi8:amd64.shlibs
    +libffi8:amd64.symbols
    +libffi8:amd64.triggers
    +libgnutls30t64:amd64.conffiles
    +libgnutls30t64:amd64.list
    +libgnutls30t64:amd64.md5sums
    +libgnutls30t64:amd64.shlibs
    +libgnutls30t64:amd64.symbols
    +libgnutls30t64:amd64.triggers
    +libgssapi-krb5-2:amd64.list
    +libgssapi-krb5-2:amd64.md5sums
    +libgssapi-krb5-2:amd64.postinst
    +libgssapi-krb5-2:amd64.postrm
    +libgssapi-krb5-2:amd64.shlibs
    +libgssapi-krb5-2:amd64.symbols
    +libgssapi-krb5-2:amd64.triggers
    +libhogweed6t64:amd64.list
    +libhogweed6t64:amd64.md5sums
    +libhogweed6t64:amd64.shlibs
    +libhogweed6t64:amd64.symbols
    +libhogweed6t64:amd64.triggers
    +libidn2-0:amd64.list
    +libidn2-0:amd64.md5sums
    +libidn2-0:amd64.shlibs
    +libidn2-0:amd64.symbols
    +libidn2-0:amd64.triggers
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
    +libnettle8t64:amd64.list
    +libnettle8t64:amd64.md5sums
    +libnettle8t64:amd64.shlibs
    +libnettle8t64:amd64.symbols
    +libnettle8t64:amd64.triggers
    +libp11-kit0:amd64.list
    +libp11-kit0:amd64.md5sums
    +libp11-kit0:amd64.shlibs
    +libp11-kit0:amd64.symbols
    +libp11-kit0:amd64.triggers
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
    +libtasn1-6:amd64.list
    +libtasn1-6:amd64.md5sums
    +libtasn1-6:amd64.shlibs
    +libtasn1-6:amd64.symbols
    +libtasn1-6:amd64.triggers
    +libunistring5:amd64.list
    +libunistring5:amd64.md5sums
    +libunistring5:amd64.shlibs
    +libunistring5:amd64.symbols
    +libunistring5:amd64.triggers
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
 ~ld.so.cache
~usr
 ~bin
  +ping
  +ping4
  +ping6
 ~lib
  ~sysctl.d
   +50-default.conf
  ~x86_64-linux-gnu
   +libcap.so.2
   +libcap.so.2.75
   +libidn2.so.0
   +libidn2.so.0.4.0
   +libpsx.so.2
   +libpsx.so.2.75
   +libunistring.so.5
   +libunistring.so.5.2.0
 ~share
  ~doc
   +iputils-ping
    +changelog.Debian.gz
    +copyright
   +libcap2
    +changelog.Debian.gz
    +copyright
   +libidn2-0
    +changelog.Debian.gz
    +copyright
   +libunistring5
    +changelog.Debian.gz
    +copyright
   +linux-sysctl-defaults
    +changelog.gz
    +copyright
  ~lintian
   ~overrides
    +libidn2-0
~var
 ~cache
  ~ldconfig
   ~aux-cache
 ~lib
  ~apt
   ~extended_states
  ~dpkg
   ~info
    +iputils-ping.list
    +iputils-ping.md5sums
    +iputils-ping.postinst
    +libcap2:amd64.list
    +libcap2:amd64.md5sums
    +libcap2:amd64.shlibs
    +libcap2:amd64.symbols
    +libcap2:amd64.triggers
    +libidn2-0:amd64.list
    +libidn2-0:amd64.md5sums
    +libidn2-0:amd64.shlibs
    +libidn2-0:amd64.symbols
    +libidn2-0:amd64.triggers
    +libunistring5:amd64.list
    +libunistring5:amd64.md5sums
    +libunistring5:amd64.shlibs
    +libunistring5:amd64.symbols
    +libunistring5:amd64.triggers
    +linux-sysctl-defaults.list
    +linux-sysctl-defaults.md5sums
   ~lock
   ~status
   +status-old
   ~triggers
    ~Lock
 ~log
  ~apt
   ~eipp.log.xz
   ~history.log
   +term.log
  ~dpkg.log
`,
    ],
  },
  versions: { curl: '8.18.0-1ubuntu2.9', 'iputils-ping': '3:20250605-1ubuntu1' },
  curlVersion: [
    'curl 8.18.0 (x86_64-pc-linux-gnu) libcurl/8.18.0 OpenSSL/3.5.5 zlib/1.3.1 brotli/1.2.0 zstd/1.5.7 libidn2/2.3.8 libpsl/0.21.2 libssh2/1.11.1 nghttp2/1.68.0 librtmp/2.3 mit-krb5/1.22.1 OpenLDAP/2.6.13',
    'Release-Date: 2026-01-07, security patched: 8.18.0-1ubuntu2.9',
    'Protocols: dict file ftp ftps gopher gophers http https imap imaps ipfs ipns ldap ldaps mqtt pop3 pop3s rtmp rtsp scp sftp smb smbs smtp smtps telnet tftp ws wss',
    'Features: alt-svc AsynchDNS brotli GSS-API HSTS HTTP2 HTTPS-proxy IDN IPv6 Kerberos Largefile libz NTLM PSL SPNEGO SSL threadsafe TLS-SRP UnixSockets zstd',
  ],
  pingVersion: [
    'ping from iputils 20250605',
    'libcap: yes, IDN: yes, NLS: no, error.h: yes, getrandom(): yes, __fpending(): yes',
  ],
};
