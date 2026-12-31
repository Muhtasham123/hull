import { CURL_FILES, NEWER_CURL_FILES } from './apt-curl-files';
import type { AptImage } from './package-image';

/*
 * What apt-get printed and wrote in the image postgres. Made from the recordings in
 * docs/real-output/16-packages.md.
 */

export const APT_POSTGRES: AptImage = {
  updateLines: [
    'Get:1 http://deb.debian.org/debian trixie InRelease [140 kB]',
    'Get:2 http://apt.postgresql.org/pub/repos/apt trixie-pgdg InRelease [241 kB]',
    'Get:3 http://deb.debian.org/debian trixie-updates InRelease [47.3 kB]',
    'Get:4 http://deb.debian.org/debian-security trixie-security InRelease [43.4 kB]',
    'Get:5 http://deb.debian.org/debian trixie/main amd64 Packages [9,679 kB]',
    'Get:6 http://apt.postgresql.org/pub/repos/apt trixie-pgdg/main amd64 Packages [1,344 kB]',
    'Get:7 http://deb.debian.org/debian trixie-updates/main amd64 Packages [1,108 B]',
    'Get:8 http://deb.debian.org/debian-security trixie-security/main amd64 Packages [328 kB]',
    'Fetched 11.8 MB in 27s (444 kB/s)',
  ],
  repeatedUpdateLines: [
    'Hit:1 http://deb.debian.org/debian trixie InRelease',
    'Hit:2 http://apt.postgresql.org/pub/repos/apt trixie-pgdg InRelease',
    'Hit:3 http://deb.debian.org/debian trixie-updates InRelease',
    'Hit:4 http://deb.debian.org/debian-security trixie-security InRelease',
  ],
  listFiles: `
~var
 ~lib
  ~apt
   ~lists
    +apt.postgresql.org_pub_repos_apt_dists_trixie-pgdg_InRelease
    +apt.postgresql.org_pub_repos_apt_dists_trixie-pgdg_main_binary-amd64_Packages.lz4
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
    readlineProblem: '(This frontend requires a controlling tty.)',
    readlineProblemInTerminal: null,
    teletypeNeedsTerminal: true,
  },
  archives: {
    'bash-completion':
      'http://deb.debian.org/debian trixie/main amd64 bash-completion all 1:2.16.0-7 [319 kB]',
    'ca-certificates':
      'http://deb.debian.org/debian trixie/main amd64 ca-certificates all 20250419+deb13u1 [161 kB]',
    libbrotli1:
      'http://deb.debian.org/debian trixie/main amd64 libbrotli1 amd64 1.1.0-2+deb13u1 [304 kB]',
    'libnghttp2-14':
      'http://deb.debian.org/debian trixie/main amd64 libnghttp2-14 amd64 1.64.0-1.1+deb13u2 [75.4 kB]',
    'libnghttp3-9':
      'http://deb.debian.org/debian trixie/main amd64 libnghttp3-9 amd64 1.8.0-1 [67.7 kB]',
    libpsl5t64:
      'http://deb.debian.org/debian trixie/main amd64 libpsl5t64 amd64 0.21.2-1.1+b1 [57.2 kB]',
    librtmp1:
      'http://deb.debian.org/debian trixie/main amd64 librtmp1 amd64 2.4+20151223.gitfa8646d.1-2+b5 [58.8 kB]',
    'libssh2-1t64':
      'http://deb.debian.org/debian trixie/main amd64 libssh2-1t64 amd64 1.11.1-1+deb13u2 [245 kB]',
    libcurl4t64:
      'http://deb.debian.org/debian trixie/main amd64 libcurl4t64 amd64 8.14.1-2+deb13u7 [392 kB]',
    curl: 'http://deb.debian.org/debian trixie/main amd64 curl amd64 8.14.1-2+deb13u7 [270 kB]',
    publicsuffix:
      'http://deb.debian.org/debian trixie/main amd64 publicsuffix all 20250328.1952-0.1 [296 kB]',
    'iputils-ping':
      'http://deb.debian.org/debian trixie/main amd64 iputils-ping amd64 3:20240905-3 [51.2 kB]',
    'linux-sysctl-defaults':
      'http://deb.debian.org/debian trixie/main amd64 linux-sysctl-defaults all 4.12.1 [5,724 B]',
  },
  namedWithProcessor:
    'libbrotli1 libcurl4t64 libnghttp2-14 libnghttp3-9 libpsl5t64 librtmp1 libssh2-1t64',
  setUpNotes: {
    'ca-certificates': [
      '<debconf>',
      'Updating certificates in /etc/ssl/certs...',
      '148 added, 0 removed; done.',
    ],
  },
  triggers: {
    'libc-bin': ['Processing triggers for libc-bin (2.41-12+deb13u6) ...'],
    'ca-certificates': [
      'Processing triggers for ca-certificates (20250419+deb13u1) ...',
      'Updating certificates in /etc/ssl/certs...',
      '0 added, 0 removed; done.',
      'Running hooks in /etc/ca-certificates/update.d...',
      'done.',
    ],
    procps: [
      'Processing triggers for procps (2:4.0.4-9) ...',
      'procps: Applying updated sysctl configuration',
      'sysctl: permission denied on key "kernel.core_pattern"',
      'sysctl: permission denied on key "kernel.sysrq"',
      'sysctl: permission denied on key "kernel.core_uses_pid"',
      'sysctl: permission denied on key "net.ipv4.conf.default.rp_filter"',
      'sysctl: permission denied on key "net.ipv4.conf.eth0.rp_filter"',
      'sysctl: permission denied on key "net.ipv4.conf.lo.rp_filter"',
      'sysctl: permission denied on key "net.ipv4.conf.default.accept_source_route"',
      'sysctl: permission denied on key "net.ipv4.conf.eth0.accept_source_route"',
      'sysctl: permission denied on key "net.ipv4.conf.lo.accept_source_route"',
      'sysctl: permission denied on key "net.ipv4.conf.default.promote_secondaries"',
      'sysctl: permission denied on key "net.ipv4.conf.eth0.promote_secondaries"',
      'sysctl: permission denied on key "net.ipv4.conf.lo.promote_secondaries"',
      'sysctl: permission denied on key "net.ipv4.ping_group_range", ignoring',
      'sysctl: permission denied on key "fs.protected_hardlinks"',
      'sysctl: permission denied on key "fs.protected_symlinks"',
      'sysctl: permission denied on key "fs.protected_regular"',
      'sysctl: permission denied on key "fs.protected_fifos"',
      'sysctl: permission denied on key "vm.max_map_count"',
      'sysctl: permission denied on key "kernel.pid_max"',
    ],
    systemd: ['Processing triggers for systemd (257.13-1~deb13u1) ...'],
  },
  installs: {
    curl: {
      suggested: '',
      recommended: '',
      downloadSize: '2,246 kB',
      diskSpace: '6,551 kB',
      fetched: '2,246 kB in 4s (529 kB/s)',
      knownFiles: 12565,
      packages:
        'bash-completion ca-certificates libbrotli1 libnghttp2-14 libnghttp3-9 libpsl5t64 librtmp1 libssh2-1t64 libcurl4t64 curl publicsuffix',
      setUp:
        'libbrotli1 libpsl5t64 libnghttp2-14 ca-certificates librtmp1 bash-completion libnghttp3-9 libssh2-1t64 publicsuffix libcurl4t64 curl',
      triggers: 'libc-bin ca-certificates',
    },
    'iputils-ping after curl': {
      suggested: '',
      recommended: '',
      downloadSize: '57.0 kB',
      diskSpace: '211 kB',
      fetched: '57.0 kB in 1s (52.1 kB/s)',
      knownFiles: 13887,
      packages: 'iputils-ping linux-sysctl-defaults',
      setUp: 'linux-sysctl-defaults iputils-ping',
      triggers: 'procps systemd',
    },
    'iputils-ping': {
      suggested: '',
      recommended: '',
      downloadSize: '57.0 kB',
      diskSpace: '211 kB',
      fetched: '57.0 kB in 1s (59.7 kB/s)',
      knownFiles: 12565,
      packages: 'iputils-ping linux-sysctl-defaults',
      setUp: 'linux-sysctl-defaults iputils-ping',
      triggers: 'procps systemd',
    },
    'curl after iputils-ping': {
      suggested: '',
      recommended: '',
      downloadSize: '2,246 kB',
      diskSpace: '6,551 kB',
      fetched: '2,246 kB in 6s (350 kB/s)',
      knownFiles: 12580,
      packages:
        'bash-completion ca-certificates libbrotli1 libnghttp2-14 libnghttp3-9 libpsl5t64 librtmp1 libssh2-1t64 libcurl4t64 curl publicsuffix',
      setUp:
        'libbrotli1 libpsl5t64 libnghttp2-14 ca-certificates librtmp1 bash-completion libnghttp3-9 libssh2-1t64 publicsuffix libcurl4t64 curl',
      triggers: 'libc-bin ca-certificates',
    },
    both: {
      suggested: '',
      recommended: '',
      downloadSize: '2,303 kB',
      diskSpace: '6,761 kB',
      fetched: '2,303 kB in 4s (523 kB/s)',
      knownFiles: 12565,
      packages:
        'iputils-ping linux-sysctl-defaults bash-completion ca-certificates libbrotli1 libnghttp2-14 libnghttp3-9 libpsl5t64 librtmp1 libssh2-1t64 libcurl4t64 curl publicsuffix',
      setUp:
        'libbrotli1 libpsl5t64 libnghttp2-14 ca-certificates linux-sysctl-defaults librtmp1 bash-completion libnghttp3-9 libssh2-1t64 iputils-ping publicsuffix libcurl4t64 curl',
      triggers: 'systemd procps libc-bin ca-certificates',
    },
  },
  installFiles: {
    curl: [
      CURL_FILES,
      NEWER_CURL_FILES,
      `
~etc
 ~ssl
  ~certs
   +02265526.0
   +106f3e4d.0
   +228f89db.0
   +244b5494.0
   +2923b3f9.0
   +2b349938.0
   +3513523f.0
   +40547a79.0
   +406c9bb1.0
   +4b718d9b.0
   +4f316efb.0
   +4fd49c6c.0
   +54657681.0
   +5ad8a5d6.0
   +5cd81ad7.0
   +616816f6.0
   +626dceaf.0
   +653b494a.0
   +6b99d060.0
   +706f604c.0
   +749e9e03.0
   +76faf6c0.0
   +81f2d2b1.0
   +8312c4c1.0
   +8d86cdd1.0
   +93bc0acc.0
   +9b5697b0.0
   +9c8dfbd4.0
   +AffirmTrust_Commercial.pem
   +AffirmTrust_Networking.pem
   +AffirmTrust_Premium.pem
   +AffirmTrust_Premium_ECC.pem
   +Atos_TrustedRoot_2011.pem
   +Baltimore_CyberTrust_Root.pem
   +Buypass_Class_2_Root_CA.pem
   +Buypass_Class_3_Root_CA.pem
   +COMODO_Certification_Authority.pem
   +Certigna.pem
   +Certigna_Root_CA.pem
   +CommScope_Public_Trust_ECC_Root-01.pem
   +CommScope_Public_Trust_ECC_Root-02.pem
   +CommScope_Public_Trust_RSA_Root-01.pem
   +CommScope_Public_Trust_RSA_Root-02.pem
   +DigiCert_Assured_ID_Root_CA.pem
   +DigiCert_Global_Root_CA.pem
   +DigiCert_High_Assurance_EV_Root_CA.pem
   +Entrust.net_Premium_2048_Secure_Server_CA.pem
   +Entrust_Root_Certification_Authority.pem
   +Entrust_Root_Certification_Authority_-_EC1.pem
   +Entrust_Root_Certification_Authority_-_G2.pem
   +FIRMAPROFESIONAL_CA_ROOT-A_WEB.pem
   +GLOBALTRUST_2020.pem
   +GTS_Root_R2.pem
   +GlobalSign_Root_CA.pem
   +Go_Daddy_Class_2_CA.pem
   +QuoVadis_Root_CA_1_G3.pem
   +QuoVadis_Root_CA_2.pem
   +QuoVadis_Root_CA_3.pem
   +QuoVadis_Root_CA_3_G3.pem
   +SecureSign_Root_CA12.pem
   +SecureTrust_CA.pem
   +Secure_Global_CA.pem
   +Starfield_Class_2_CA.pem
   +SwissSign_Gold_CA_-_G2.pem
   +TeliaSonera_Root_CA_v1.pem
   +Trustwave_Global_Certification_Authority.pem
   +Trustwave_Global_ECC_P256_Certification_Authority.pem
   +Trustwave_Global_ECC_P384_Certification_Authority.pem
   +XRamp_Global_CA_Root.pem
   +aee5f10d.0
   +b1159c4c.0
   +b66938e9.0
   +b727005e.0
   +ba8887ce.0
   +ca6e4ad9.0
   +certSIGN_ROOT_CA.pem
   +d7e8dc79.0
   +d887a5bb.0
   +e113c810.0
   +e18bfb83.0
   +e36a6752.0
   +e8de2f56.0
   +ePKI_Root_Certification_Authority.pem
   +emSign_ECC_Root_CA_-_C3.pem
   +emSign_Root_CA_-_C1.pem
   +emSign_Root_CA_-_G1.pem
   +f081611a.0
   +f249de83.0
   +f387163d.0
   +f39fc864.0
   +f51bb24c.0
   +fa5da96b.0
~usr
 ~lib
  ~x86_64-linux-gnu
   +libbrotlicommon.so.1.1.0
   +libbrotlidec.so.1.1.0
   +libbrotlienc.so.1.1.0
   +libnghttp2.so.14.28.3
   +libnghttp3.so.9
   +libnghttp3.so.9.2.6
 ~share
  +ca-certificates
   +mozilla
    +AffirmTrust_Commercial.crt
    +AffirmTrust_Networking.crt
    +AffirmTrust_Premium.crt
    +AffirmTrust_Premium_ECC.crt
    +Atos_TrustedRoot_2011.crt
    +Baltimore_CyberTrust_Root.crt
    +Buypass_Class_2_Root_CA.crt
    +Buypass_Class_3_Root_CA.crt
    +COMODO_Certification_Authority.crt
    +Certigna.crt
    +Certigna_Root_CA.crt
    +CommScope_Public_Trust_ECC_Root-01.crt
    +CommScope_Public_Trust_ECC_Root-02.crt
    +CommScope_Public_Trust_RSA_Root-01.crt
    +CommScope_Public_Trust_RSA_Root-02.crt
    +DigiCert_Assured_ID_Root_CA.crt
    +DigiCert_Global_Root_CA.crt
    +DigiCert_High_Assurance_EV_Root_CA.crt
    +Entrust.net_Premium_2048_Secure_Server_CA.crt
    +Entrust_Root_Certification_Authority.crt
    +Entrust_Root_Certification_Authority_-_EC1.crt
    +Entrust_Root_Certification_Authority_-_G2.crt
    +FIRMAPROFESIONAL_CA_ROOT-A_WEB.crt
    +GLOBALTRUST_2020.crt
    +GTS_Root_R2.crt
    +GlobalSign_Root_CA.crt
    +Go_Daddy_Class_2_CA.crt
    +QuoVadis_Root_CA_1_G3.crt
    +QuoVadis_Root_CA_2.crt
    +QuoVadis_Root_CA_3.crt
    +QuoVadis_Root_CA_3_G3.crt
    +SecureSign_Root_CA12.crt
    +SecureTrust_CA.crt
    +Secure_Global_CA.crt
    +Starfield_Class_2_CA.crt
    +SwissSign_Gold_CA_-_G2.crt
    +TeliaSonera_Root_CA_v1.crt
    +Trustwave_Global_Certification_Authority.crt
    +Trustwave_Global_ECC_P256_Certification_Authority.crt
    +Trustwave_Global_ECC_P384_Certification_Authority.crt
    +XRamp_Global_CA_Root.crt
    +certSIGN_ROOT_CA.crt
    +ePKI_Root_Certification_Authority.crt
    +emSign_ECC_Root_CA_-_C3.crt
    +emSign_Root_CA_-_C1.crt
    +emSign_Root_CA_-_G1.crt
  ~doc
   +libnghttp3-9
    +copyright
~var
 ~cache
  ~debconf
   ~config.dat
   ~config.dat-old
   ~templates.dat
   ~templates.dat-old
 ~lib
  ~dpkg
   ~info
    +libnghttp3-9:amd64.list
    +libnghttp3-9:amd64.md5sums
    +libnghttp3-9:amd64.shlibs
    +libnghttp3-9:amd64.symbols
    +libnghttp3-9:amd64.triggers
   ~status-old
   ~triggers
    ~Unincorp
 ~log
  ~apt
   ~term.log
`,
    ],
    'iputils-ping': [
      `
~usr
 ~bin
  +ping
  +ping4
  +ping6
 ~lib
  ~sysctl.d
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
