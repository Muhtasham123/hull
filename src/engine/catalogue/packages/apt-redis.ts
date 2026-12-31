import { CURL_FILES, NEWER_CURL_FILES } from './apt-curl-files';
import type { AptImage } from './package-image';

/*
 * What apt-get printed and wrote in the image redis. Made from the recordings in
 * docs/real-output/16-packages.md.
 */

export const APT_REDIS: AptImage = {
  updateLines: [
    'Get:1 http://deb.debian.org/debian trixie InRelease [140 kB]',
    'Get:2 http://deb.debian.org/debian trixie-updates InRelease [47.3 kB]',
    'Get:3 http://deb.debian.org/debian-security trixie-security InRelease [43.4 kB]',
    'Get:4 http://deb.debian.org/debian trixie/main amd64 Packages [9679 kB]',
    'Get:5 http://deb.debian.org/debian trixie-updates/main amd64 Packages [1108 B]',
    'Get:6 http://deb.debian.org/debian-security trixie-security/main amd64 Packages [328 kB]',
    'Fetched 10.2 MB in 13s (816 kB/s)',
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
    'bash-completion':
      'http://deb.debian.org/debian trixie/main amd64 bash-completion all 1:2.16.0-7 [319 kB]',
    openssl:
      'http://deb.debian.org/debian-security trixie-security/main amd64 openssl amd64 3.5.10-1~deb13u1 [1524 kB]',
    'ca-certificates':
      'http://deb.debian.org/debian trixie/main amd64 ca-certificates all 20250419+deb13u1 [161 kB]',
    'krb5-locales':
      'http://deb.debian.org/debian-security trixie-security/main amd64 krb5-locales all 1.21.3-5+deb13u2 [102 kB]',
    libbrotli1:
      'http://deb.debian.org/debian trixie/main amd64 libbrotli1 amd64 1.1.0-2+deb13u1 [304 kB]',
    libkrb5support0:
      'http://deb.debian.org/debian-security trixie-security/main amd64 libkrb5support0 amd64 1.21.3-5+deb13u2 [34.0 kB]',
    'libcom-err2':
      'http://deb.debian.org/debian trixie/main amd64 libcom-err2 amd64 1.47.2-3+b12 [25.0 kB]',
    libk5crypto3:
      'http://deb.debian.org/debian-security trixie-security/main amd64 libk5crypto3 amd64 1.21.3-5+deb13u2 [82.0 kB]',
    libkeyutils1:
      'http://deb.debian.org/debian trixie/main amd64 libkeyutils1 amd64 1.6.3-6 [9456 B]',
    'libkrb5-3':
      'http://deb.debian.org/debian-security trixie-security/main amd64 libkrb5-3 amd64 1.21.3-5+deb13u2 [328 kB]',
    'libgssapi-krb5-2':
      'http://deb.debian.org/debian-security trixie-security/main amd64 libgssapi-krb5-2 amd64 1.21.3-5+deb13u2 [139 kB]',
    libunistring5:
      'http://deb.debian.org/debian trixie/main amd64 libunistring5 amd64 1.3-2 [477 kB]',
    'libidn2-0': 'http://deb.debian.org/debian trixie/main amd64 libidn2-0 amd64 2.3.8-2 [109 kB]',
    'libsasl2-modules-db':
      'http://deb.debian.org/debian trixie/main amd64 libsasl2-modules-db amd64 2.1.28+dfsg1-9 [19.8 kB]',
    'libsasl2-2':
      'http://deb.debian.org/debian trixie/main amd64 libsasl2-2 amd64 2.1.28+dfsg1-9 [57.5 kB]',
    libldap2:
      'http://deb.debian.org/debian trixie/main amd64 libldap2 amd64 2.6.10+dfsg-1 [194 kB]',
    'libnghttp2-14':
      'http://deb.debian.org/debian trixie/main amd64 libnghttp2-14 amd64 1.64.0-1.1+deb13u2 [75.4 kB]',
    'libnghttp3-9':
      'http://deb.debian.org/debian trixie/main amd64 libnghttp3-9 amd64 1.8.0-1 [67.7 kB]',
    libpsl5t64:
      'http://deb.debian.org/debian trixie/main amd64 libpsl5t64 amd64 0.21.2-1.1+b1 [57.2 kB]',
    libffi8: 'http://deb.debian.org/debian trixie/main amd64 libffi8 amd64 3.4.8-2 [24.1 kB]',
    'libp11-kit0':
      'http://deb.debian.org/debian trixie/main amd64 libp11-kit0 amd64 0.25.5-3 [425 kB]',
    'libtasn1-6':
      'http://deb.debian.org/debian trixie/main amd64 libtasn1-6 amd64 4.20.0-2+deb13u1 [50.1 kB]',
    libgnutls30t64:
      'http://deb.debian.org/debian trixie/main amd64 libgnutls30t64 amd64 3.8.9-3+deb13u4 [1469 kB]',
    librtmp1:
      'http://deb.debian.org/debian trixie/main amd64 librtmp1 amd64 2.4+20151223.gitfa8646d.1-2+b5 [58.8 kB]',
    'libssh2-1t64':
      'http://deb.debian.org/debian trixie/main amd64 libssh2-1t64 amd64 1.11.1-1+deb13u2 [245 kB]',
    libcurl4t64:
      'http://deb.debian.org/debian trixie/main amd64 libcurl4t64 amd64 8.14.1-2+deb13u7 [392 kB]',
    curl: 'http://deb.debian.org/debian trixie/main amd64 curl amd64 8.14.1-2+deb13u7 [270 kB]',
    'libldap-common':
      'http://deb.debian.org/debian trixie/main amd64 libldap-common all 2.6.10+dfsg-1 [35.1 kB]',
    'libsasl2-modules':
      'http://deb.debian.org/debian trixie/main amd64 libsasl2-modules amd64 2.1.28+dfsg1-9 [66.7 kB]',
    publicsuffix:
      'http://deb.debian.org/debian trixie/main amd64 publicsuffix all 20250328.1952-0.1 [296 kB]',
    'iputils-ping':
      'http://deb.debian.org/debian trixie/main amd64 iputils-ping amd64 3:20240905-3 [51.2 kB]',
    'linux-sysctl-defaults':
      'http://deb.debian.org/debian trixie/main amd64 linux-sysctl-defaults all 4.12.1 [5724 B]',
  },
  namedWithProcessor:
    'libbrotli1 libcom-err2 libcurl4t64 libffi8 libgnutls30t64 libgssapi-krb5-2 libidn2-0 libk5crypto3 libkeyutils1 libkrb5-3 libkrb5support0 libldap2 libnghttp2-14 libnghttp3-9 libp11-kit0 libpsl5t64 librtmp1 libsasl2-2 libsasl2-modules libsasl2-modules-db libssh2-1t64 libtasn1-6 libunistring5',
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
  },
  installs: {
    curl: {
      suggested:
        'gnutls-bin krb5-doc krb5-user libsasl2-modules-gssapi-mit | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp libsasl2-modules-sql',
      recommended: '',
      downloadSize: '7417 kB',
      diskSpace: '21.3 MB',
      fetched: '7417 kB in 15s (501 kB/s)',
      knownFiles: 4949,
      packages:
        'bash-completion openssl ca-certificates krb5-locales libbrotli1 libkrb5support0 libcom-err2 libk5crypto3 libkeyutils1 libkrb5-3 libgssapi-krb5-2 libunistring5 libidn2-0 libsasl2-modules-db libsasl2-2 libldap2 libnghttp2-14 libnghttp3-9 libpsl5t64 libffi8 libp11-kit0 libtasn1-6 libgnutls30t64 librtmp1 libssh2-1t64 libcurl4t64 curl libldap-common libsasl2-modules publicsuffix',
      setUp:
        'libkeyutils1 libbrotli1 libsasl2-modules libnghttp2-14 krb5-locales libcom-err2 libldap-common libkrb5support0 libsasl2-modules-db bash-completion libunistring5 libk5crypto3 libsasl2-2 libnghttp3-9 libffi8 libtasn1-6 libkrb5-3 libssh2-1t64 openssl publicsuffix libldap2 libidn2-0 ca-certificates libp11-kit0 libgssapi-krb5-2 libgnutls30t64 libpsl5t64 librtmp1 libcurl4t64 curl',
      triggers: 'libc-bin ca-certificates',
    },
    'iputils-ping after curl': {
      suggested: '',
      recommended: '',
      downloadSize: '57.0 kB',
      diskSpace: '211 kB',
      fetched: '57.0 kB in 1s (67.2 kB/s)',
      knownFiles: 6859,
      packages: 'iputils-ping linux-sysctl-defaults',
      setUp: 'linux-sysctl-defaults iputils-ping',
      triggers: '',
    },
    'iputils-ping': {
      suggested: '',
      recommended: '',
      downloadSize: '643 kB',
      diskSpace: '2810 kB',
      fetched: '643 kB in 3s (208 kB/s)',
      knownFiles: 4949,
      packages: 'libunistring5 libidn2-0 iputils-ping linux-sysctl-defaults',
      setUp: 'linux-sysctl-defaults libunistring5 libidn2-0 iputils-ping',
      triggers: 'libc-bin',
    },
    'curl after iputils-ping': {
      suggested:
        'gnutls-bin krb5-doc krb5-user libsasl2-modules-gssapi-mit | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp libsasl2-modules-sql',
      recommended: '',
      downloadSize: '6831 kB',
      diskSpace: '18.7 MB',
      fetched: '6831 kB in 9s (727 kB/s)',
      knownFiles: 5008,
      packages:
        'bash-completion openssl ca-certificates krb5-locales libbrotli1 libkrb5support0 libcom-err2 libk5crypto3 libkeyutils1 libkrb5-3 libgssapi-krb5-2 libsasl2-modules-db libsasl2-2 libldap2 libnghttp2-14 libnghttp3-9 libpsl5t64 libffi8 libp11-kit0 libtasn1-6 libgnutls30t64 librtmp1 libssh2-1t64 libcurl4t64 curl libldap-common libsasl2-modules publicsuffix',
      setUp:
        'libkeyutils1 libbrotli1 libsasl2-modules libpsl5t64 libnghttp2-14 krb5-locales libcom-err2 libldap-common libkrb5support0 libsasl2-modules-db bash-completion libk5crypto3 libsasl2-2 libnghttp3-9 libffi8 libtasn1-6 libkrb5-3 libssh2-1t64 openssl publicsuffix libldap2 ca-certificates libp11-kit0 libgssapi-krb5-2 libgnutls30t64 librtmp1 libcurl4t64 curl',
      triggers: 'libc-bin ca-certificates',
    },
    both: {
      suggested:
        'gnutls-bin krb5-doc krb5-user libsasl2-modules-gssapi-mit | libsasl2-modules-gssapi-heimdal libsasl2-modules-ldap libsasl2-modules-otp libsasl2-modules-sql',
      recommended: '',
      downloadSize: '7474 kB',
      diskSpace: '21.5 MB',
      fetched: '7474 kB in 8s (918 kB/s)',
      knownFiles: 4949,
      packages:
        'libunistring5 libidn2-0 iputils-ping linux-sysctl-defaults bash-completion openssl ca-certificates krb5-locales libbrotli1 libkrb5support0 libcom-err2 libk5crypto3 libkeyutils1 libkrb5-3 libgssapi-krb5-2 libsasl2-modules-db libsasl2-2 libldap2 libnghttp2-14 libnghttp3-9 libpsl5t64 libffi8 libp11-kit0 libtasn1-6 libgnutls30t64 librtmp1 libssh2-1t64 libcurl4t64 curl libldap-common libsasl2-modules publicsuffix',
      setUp:
        'libkeyutils1 libbrotli1 libsasl2-modules libnghttp2-14 krb5-locales libcom-err2 libldap-common libkrb5support0 libsasl2-modules-db linux-sysctl-defaults bash-completion libunistring5 libk5crypto3 libsasl2-2 libnghttp3-9 libffi8 libtasn1-6 libkrb5-3 libssh2-1t64 openssl publicsuffix libldap2 libidn2-0 ca-certificates libp11-kit0 libgssapi-krb5-2 iputils-ping libgnutls30t64 libpsl5t64 librtmp1 libcurl4t64 curl',
      triggers: 'libc-bin ca-certificates',
    },
  },
  installFiles: {
    curl: [
      CURL_FILES,
      NEWER_CURL_FILES,
      `
~etc
 +gss
  +mech.d
 +ldap
  +ldap.conf
 +ssl
  +certs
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
   +libcom_err.so.2
   +libcom_err.so.2.1
   +libffi.so.8
   +libffi.so.8.1.4
   +libgnutls.so.30
   +libgnutls.so.30.40.3
   +libgssapi_krb5.so.2
   +libgssapi_krb5.so.2.2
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
   +libnghttp2.so.14.28.3
   +libnghttp3.so.9
   +libnghttp3.so.9.2.6
   +libp11-kit.so.0
   +libp11-kit.so.0.4.1
   +libsasl2.so.2
   +libsasl2.so.2.0.25
   +libtasn1.so.6
   +libtasn1.so.6.6.4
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
   +krb5-locales
    +copyright
   +libcom-err2
    +copyright
   +libffi8
    +copyright
   +libgnutls30t64
    +copyright
   +libgssapi-krb5-2
    +copyright
   +libidn2-0
    +copyright
   +libk5crypto3
    +copyright
   +libkeyutils1
    +copyright
   +libkrb5-3
    +copyright
   +libkrb5support0
    +copyright
   +libldap-common
    +copyright
   +libldap2
    +copyright
   +libnghttp3-9
    +copyright
   +libp11-kit0
    +copyright
    +examples
   +libsasl2-2
    +copyright
   +libsasl2-modules
    +copyright
   +libsasl2-modules-db
    +copyright
   +libtasn1-6
    +copyright
   +libunistring5
    +copyright
   +openssl
    +HOWTO
    +copyright
~var
 ~cache
  ~debconf
   +config.dat
   +config.dat-old
   +passwords.dat
   +templates.dat
   +templates.dat-old
   +tmp.ci
 ~lib
  ~dpkg
   ~info
    +krb5-locales.list
    +krb5-locales.md5sums
    +libcom-err2:amd64.list
    +libcom-err2:amd64.md5sums
    +libcom-err2:amd64.shlibs
    +libcom-err2:amd64.symbols
    +libcom-err2:amd64.triggers
    +libffi8:amd64.list
    +libffi8:amd64.md5sums
    +libffi8:amd64.shlibs
    +libffi8:amd64.symbols
    +libffi8:amd64.triggers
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
    +libnghttp3-9:amd64.list
    +libnghttp3-9:amd64.md5sums
    +libnghttp3-9:amd64.shlibs
    +libnghttp3-9:amd64.symbols
    +libnghttp3-9:amd64.triggers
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
~etc
 ~ld.so.cache
~usr
 ~bin
  +ping
  +ping4
  +ping6
 ~lib
  +sysctl.d
   +50-default.conf
  ~x86_64-linux-gnu
   +libidn2.so.0
   +libidn2.so.0.4.0
   +libunistring.so.5
   +libunistring.so.5.2.0
 ~share
  ~doc
   +iputils-ping
    +copyright
   +libidn2-0
    +copyright
   +libunistring5
    +copyright
   +linux-sysctl-defaults
    +copyright
~var
 ~cache
  ~debconf
   +config.dat
   +passwords.dat
   +templates.dat
   +tmp.ci
  ~ldconfig
   ~aux-cache
 ~lib
  ~apt
   ~extended_states
  ~dpkg
   ~info
    +iputils-ping.list
    +iputils-ping.md5sums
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
