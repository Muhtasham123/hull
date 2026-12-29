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
    curl: `
~etc
 +ca-certificates
  +update.d
 +ca-certificates.conf
 +gss
  +mech.d
 ~ld.so.cache
 +ldap
  +ldap.conf
 +ssl
  +certs
   +002c0b4f.0
   +0179095f.0
   +062cdee6.0
   +064e0aa9.0
   +06dc52d5.0
   +09789157.0
   +0a775a30.0
   +0b1b94ef.0
   +0b9bc432.0
   +0bf05006.0
   +0f5dc4f3.0
   +0f6fa695.0
   +1001acf7.0
   +1cef98f5.0
   +1d3472b9.0
   +1e08bfd1.0
   +1e09d511.0
   +2ae6433e.0
   +2ccbdda3.0
   +30e1580d.0
   +32888f65.0
   +36c6b318.0
   +3bde41ac.0
   +3e359ba6.0
   +3fb36b73.0
   +40193066.0
   +4042bcee.0
   +422cf4bf.0
   +48bec511.0
   +4bfab552.0
   +5443e9e3.0
   +5860aaa6.0
   +5931b5bc.0
   +5f15c80c.0
   +5f618aec.0
   +607986c7.0
   +6805c744.0
   +68dd7389.0
   +6a9bdba3.0
   +6d41d539.0
   +6fa5da56.0
   +75d1b2ed.0
   +7719f463.0
   +773e07ad.0
   +7a3adc42.0
   +7a780d93.0
   +7f3d5d1d.0
   +7fa05551.0
   +8160b96c.0
   +8508e720.0
   +865fbdf9.0
   +878d9bca.0
   +8cb5ee0f.0
   +8d89cda1.0
   +8f103249.0
   +9046744a.0
   +90c5a3c8.0
   +930ac5d2.0
   +9482e63a.0
   +9846683b.0
   +988a38cb.0
   +9b46e03d.0
   +9bf03295.0
   +9cd9d94b.0
   +9d04f354.0
   +9e654b62.0
   +9ef4a08a.0
   +9f727ac7.0
   +ACCVRAIZ1.pem
   +AC_RAIZ_FNMT-RCM.pem
   +AC_RAIZ_FNMT-RCM_SERVIDORES_SEGUROS.pem
   +ANF_Secure_Server_Root_CA.pem
   +Actalis_Authentication_Root_CA.pem
   +Amazon_Root_CA_1.pem
   +Amazon_Root_CA_2.pem
   +Amazon_Root_CA_3.pem
   +Amazon_Root_CA_4.pem
   +Atos_TrustedRoot_Root_CA_ECC_TLS_2021.pem
   +Atos_TrustedRoot_Root_CA_RSA_TLS_2021.pem
   +Autoridad_de_Certificacion_Firmaprofesional_CIF_A62634068.pem
   +BJCA_Global_Root_CA1.pem
   +BJCA_Global_Root_CA2.pem
   +CA_Disig_Root_R2.pem
   +CFCA_EV_ROOT.pem
   +COMODO_ECC_Certification_Authority.pem
   +COMODO_RSA_Certification_Authority.pem
   +Certainly_Root_E1.pem
   +Certainly_Root_R1.pem
   +Certum_EC-384_CA.pem
   +Certum_Trusted_Network_CA.pem
   +Certum_Trusted_Network_CA_2.pem
   +Certum_Trusted_Root_CA.pem
   +D-TRUST_BR_Root_CA_1_2020.pem
   +D-TRUST_BR_Root_CA_2_2023.pem
   +D-TRUST_EV_Root_CA_1_2020.pem
   +D-TRUST_EV_Root_CA_2_2023.pem
   +D-TRUST_Root_Class_3_CA_2_2009.pem
   +D-TRUST_Root_Class_3_CA_2_EV_2009.pem
   +DigiCert_Assured_ID_Root_G2.pem
   +DigiCert_Assured_ID_Root_G3.pem
   +DigiCert_Global_Root_G2.pem
   +DigiCert_Global_Root_G3.pem
   +DigiCert_TLS_ECC_P384_Root_G5.pem
   +DigiCert_TLS_RSA4096_Root_G5.pem
   +DigiCert_Trusted_Root_G4.pem
   +GDCA_TrustAUTH_R5_ROOT.pem
   +GTS_Root_R1.pem
   +GTS_Root_R3.pem
   +GTS_Root_R4.pem
   +GlobalSign_ECC_Root_CA_-_R4.pem
   +GlobalSign_ECC_Root_CA_-_R5.pem
   +GlobalSign_Root_CA_-_R3.pem
   +GlobalSign_Root_CA_-_R6.pem
   +GlobalSign_Root_E46.pem
   +GlobalSign_Root_R46.pem
   +Go_Daddy_Root_Certificate_Authority_-_G2.pem
   +HARICA_TLS_ECC_Root_CA_2021.pem
   +HARICA_TLS_RSA_Root_CA_2021.pem
   +Hellenic_Academic_and_Research_Institutions_ECC_RootCA_2015.pem
   +Hellenic_Academic_and_Research_Institutions_RootCA_2015.pem
   +HiPKI_Root_CA_-_G1.pem
   +Hongkong_Post_Root_CA_3.pem
   +ISRG_Root_X1.pem
   +ISRG_Root_X2.pem
   +IdenTrust_Commercial_Root_CA_1.pem
   +IdenTrust_Public_Sector_Root_CA_1.pem
   +Izenpe.com.pem
   +Microsec_e-Szigno_Root_CA_2009.pem
   +Microsoft_ECC_Root_Certificate_Authority_2017.pem
   +Microsoft_RSA_Root_Certificate_Authority_2017.pem
   +NAVER_Global_Root_Certification_Authority.pem
   +NetLock_Arany_=Class_Gold=_Főtanúsítvány.pem
   +OISTE_Server_Root_ECC_G1.pem
   +OISTE_Server_Root_RSA_G1.pem
   +OISTE_WISeKey_Global_Root_GB_CA.pem
   +OISTE_WISeKey_Global_Root_GC_CA.pem
   +QuoVadis_Root_CA_2_G3.pem
   +SECOM_TLS_ECC_Root_CA_2024.pem
   +SECOM_TLS_RSA_Root_CA_2024.pem
   +SSL.com_EV_Root_Certification_Authority_ECC.pem
   +SSL.com_EV_Root_Certification_Authority_RSA_R2.pem
   +SSL.com_Root_Certification_Authority_ECC.pem
   +SSL.com_Root_Certification_Authority_RSA.pem
   +SSL.com_TLS_ECC_Root_CA_2022.pem
   +SSL.com_TLS_RSA_Root_CA_2022.pem
   +SZAFIR_ROOT_CA2.pem
   +Sectigo_Public_Server_Authentication_Root_E46.pem
   +Sectigo_Public_Server_Authentication_Root_R46.pem
   +SecureSign_Root_CA14.pem
   +SecureSign_Root_CA15.pem
   +Security_Communication_ECC_RootCA1.pem
   +Security_Communication_RootCA2.pem
   +Starfield_Root_Certificate_Authority_-_G2.pem
   +Starfield_Services_Root_Certificate_Authority_-_G2.pem
   +SwissSign_RSA_TLS_Root_CA_2022_-_1.pem
   +T-TeleSec_GlobalRoot_Class_2.pem
   +T-TeleSec_GlobalRoot_Class_3.pem
   +TUBITAK_Kamu_SM_SSL_Kok_Sertifikasi_-_Surum_1.pem
   +TWCA_CYBER_Root_CA.pem
   +TWCA_Global_Root_CA.pem
   +TWCA_Root_Certification_Authority.pem
   +Telekom_Security_TLS_ECC_Root_2020.pem
   +Telekom_Security_TLS_RSA_Root_2023.pem
   +Telia_EC_TLS_Root_CA_v3.pem
   +Telia_RSA_TLS_Root_CA_v3.pem
   +Telia_Root_CA_v2.pem
   +TrustAsia_Global_Root_CA_G3.pem
   +TrustAsia_Global_Root_CA_G4.pem
   +TrustAsia_TLS_ECC_Root_CA.pem
   +TrustAsia_TLS_RSA_Root_CA.pem
   +TunTrust_Root_CA.pem
   +UCA_Extended_Validation_Root.pem
   +UCA_Global_G2_Root.pem
   +USERTrust_ECC_Certification_Authority.pem
   +USERTrust_RSA_Certification_Authority.pem
   +a09a51ae.0
   +a3418fda.0
   +a89d74c2.0
   +a94d09e5.0
   +b0d5255e.0
   +b0e59380.0
   +b433981b.0
   +b7a5b843.0
   +b81b93f0.0
   +b8d25de6.0
   +bf53fb88.0
   +c01eb047.0
   +c28a8a30.0
   +ca-certificates.crt
   +cbf06781.0
   +cc450945.0
   +cd58d51e.0
   +cd8c0d63.0
   +ce5e74ef.0
   +certSIGN_Root_CA_G2.pem
   +d4dae3dd.0
   +d52c538d.0
   +d6325660.0
   +da0cfd1d.0
   +dc4d6a89.0
   +dd8e9d41.0
   +ddcda989.0
   +de6d66f3.0
   +e-Szigno_Root_CA_2017.pem
   +e-Szigno_TLS_Root_CA_2023.pem
   +e35234b1.0
   +e73d606e.0
   +e868b802.0
   +ecccd8db.0
   +ed858448.0
   +eed8c118.0
   +ef954a4e.0
   +f0c70a8d.0
   +f30dd6ad.0
   +f44703f1.0
   +faf4fe6b.0
   +fb717492.0
   +fc5a8f99.0
   +fd64f3fc.0
   +fe8a2cd8.0
   +feffd413.0
   +ff34af3f.0
   +ffdd40f9.0
   +vTrus_ECC_Root_CA.pem
   +vTrus_Root_CA.pem
  +openssl.cnf
  +private
~usr
 ~bin
  +c_rehash
  +curl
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
   +libbrotlicommon.so.1
   +libbrotlicommon.so.1.1.0
   +libbrotlidec.so.1
   +libbrotlidec.so.1.1.0
   +libbrotlienc.so.1
   +libbrotlienc.so.1.1.0
   +libcurl.so.4
   +libcurl.so.4.8.0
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
   +libnghttp2.so.14
   +libnghttp2.so.14.26.0
   +libpsl.so.5
   +libpsl.so.5.3.4
   +librtmp.so.1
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
 ~local
  ~share
   +ca-certificates
 ~sbin
  +update-ca-certificates
 ~share
  +ca-certificates
   +mozilla
    +ACCVRAIZ1.crt
    +AC_RAIZ_FNMT-RCM.crt
    +AC_RAIZ_FNMT-RCM_SERVIDORES_SEGUROS.crt
    +ANF_Secure_Server_Root_CA.crt
    +Actalis_Authentication_Root_CA.crt
    +Amazon_Root_CA_1.crt
    +Amazon_Root_CA_2.crt
    +Amazon_Root_CA_3.crt
    +Amazon_Root_CA_4.crt
    +Atos_TrustedRoot_Root_CA_ECC_TLS_2021.crt
    +Atos_TrustedRoot_Root_CA_RSA_TLS_2021.crt
    +Autoridad_de_Certificacion_Firmaprofesional_CIF_A62634068.crt
    +BJCA_Global_Root_CA1.crt
    +BJCA_Global_Root_CA2.crt
    +CA_Disig_Root_R2.crt
    +CFCA_EV_ROOT.crt
    +COMODO_ECC_Certification_Authority.crt
    +COMODO_RSA_Certification_Authority.crt
    +Certainly_Root_E1.crt
    +Certainly_Root_R1.crt
    +Certum_EC-384_CA.crt
    +Certum_Trusted_Network_CA.crt
    +Certum_Trusted_Network_CA_2.crt
    +Certum_Trusted_Root_CA.crt
    +D-TRUST_BR_Root_CA_1_2020.crt
    +D-TRUST_BR_Root_CA_2_2023.crt
    +D-TRUST_EV_Root_CA_1_2020.crt
    +D-TRUST_EV_Root_CA_2_2023.crt
    +D-TRUST_Root_Class_3_CA_2_2009.crt
    +D-TRUST_Root_Class_3_CA_2_EV_2009.crt
    +DigiCert_Assured_ID_Root_G2.crt
    +DigiCert_Assured_ID_Root_G3.crt
    +DigiCert_Global_Root_G2.crt
    +DigiCert_Global_Root_G3.crt
    +DigiCert_TLS_ECC_P384_Root_G5.crt
    +DigiCert_TLS_RSA4096_Root_G5.crt
    +DigiCert_Trusted_Root_G4.crt
    +GDCA_TrustAUTH_R5_ROOT.crt
    +GTS_Root_R1.crt
    +GTS_Root_R3.crt
    +GTS_Root_R4.crt
    +GlobalSign_ECC_Root_CA_-_R4.crt
    +GlobalSign_ECC_Root_CA_-_R5.crt
    +GlobalSign_Root_CA_-_R3.crt
    +GlobalSign_Root_CA_-_R6.crt
    +GlobalSign_Root_E46.crt
    +GlobalSign_Root_R46.crt
    +Go_Daddy_Root_Certificate_Authority_-_G2.crt
    +HARICA_TLS_ECC_Root_CA_2021.crt
    +HARICA_TLS_RSA_Root_CA_2021.crt
    +Hellenic_Academic_and_Research_Institutions_ECC_RootCA_2015.crt
    +Hellenic_Academic_and_Research_Institutions_RootCA_2015.crt
    +HiPKI_Root_CA_-_G1.crt
    +Hongkong_Post_Root_CA_3.crt
    +ISRG_Root_X1.crt
    +ISRG_Root_X2.crt
    +IdenTrust_Commercial_Root_CA_1.crt
    +IdenTrust_Public_Sector_Root_CA_1.crt
    +Izenpe.com.crt
    +Microsec_e-Szigno_Root_CA_2009.crt
    +Microsoft_ECC_Root_Certificate_Authority_2017.crt
    +Microsoft_RSA_Root_Certificate_Authority_2017.crt
    +NAVER_Global_Root_Certification_Authority.crt
    +NetLock_Arany_=Class_Gold=_Főtanúsítvány.crt
    +OISTE_Server_Root_ECC_G1.crt
    +OISTE_Server_Root_RSA_G1.crt
    +OISTE_WISeKey_Global_Root_GB_CA.crt
    +OISTE_WISeKey_Global_Root_GC_CA.crt
    +QuoVadis_Root_CA_2_G3.crt
    +SECOM_TLS_ECC_Root_CA_2024.crt
    +SECOM_TLS_RSA_Root_CA_2024.crt
    +SSL.com_EV_Root_Certification_Authority_ECC.crt
    +SSL.com_EV_Root_Certification_Authority_RSA_R2.crt
    +SSL.com_Root_Certification_Authority_ECC.crt
    +SSL.com_Root_Certification_Authority_RSA.crt
    +SSL.com_TLS_ECC_Root_CA_2022.crt
    +SSL.com_TLS_RSA_Root_CA_2022.crt
    +SZAFIR_ROOT_CA2.crt
    +Sectigo_Public_Server_Authentication_Root_E46.crt
    +Sectigo_Public_Server_Authentication_Root_R46.crt
    +SecureSign_Root_CA14.crt
    +SecureSign_Root_CA15.crt
    +Security_Communication_ECC_RootCA1.crt
    +Security_Communication_RootCA2.crt
    +Starfield_Root_Certificate_Authority_-_G2.crt
    +Starfield_Services_Root_Certificate_Authority_-_G2.crt
    +SwissSign_RSA_TLS_Root_CA_2022_-_1.crt
    +T-TeleSec_GlobalRoot_Class_2.crt
    +T-TeleSec_GlobalRoot_Class_3.crt
    +TUBITAK_Kamu_SM_SSL_Kok_Sertifikasi_-_Surum_1.crt
    +TWCA_CYBER_Root_CA.crt
    +TWCA_Global_Root_CA.crt
    +TWCA_Root_Certification_Authority.crt
    +Telekom_Security_TLS_ECC_Root_2020.crt
    +Telekom_Security_TLS_RSA_Root_2023.crt
    +Telia_EC_TLS_Root_CA_v3.crt
    +Telia_RSA_TLS_Root_CA_v3.crt
    +Telia_Root_CA_v2.crt
    +TrustAsia_Global_Root_CA_G3.crt
    +TrustAsia_Global_Root_CA_G4.crt
    +TrustAsia_TLS_ECC_Root_CA.crt
    +TrustAsia_TLS_RSA_Root_CA.crt
    +TunTrust_Root_CA.crt
    +UCA_Extended_Validation_Root.crt
    +UCA_Global_G2_Root.crt
    +USERTrust_ECC_Certification_Authority.crt
    +USERTrust_RSA_Certification_Authority.crt
    +certSIGN_Root_CA_G2.crt
    +e-Szigno_Root_CA_2017.crt
    +e-Szigno_TLS_Root_CA_2023.crt
    +vTrus_ECC_Root_CA.crt
    +vTrus_Root_CA.crt
  ~doc
   +ca-certificates
    +changelog.gz
    +copyright
    +examples
     +ca-certificates-local
      +debian
       +copyright
       +source
      +local
   +curl
    +changelog.Debian.gz
    +copyright
   +krb5-locales
    +changelog.Debian.gz
    +copyright
   +libbrotli1
    +changelog.Debian.gz
    +copyright
   +libcurl4t64
    +changelog.Debian.gz
    +copyright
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
    +copyright
   +libpsl5t64
    +changelog.Debian.gz
    +copyright
   +librtmp1
    +changelog.Debian.gz
    +copyright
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
    +copyright
    +examples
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
  +publicsuffix
   +effective_tld_names.dat
   +public_suffix_list.dafsa
   +public_suffix_list.dat
  +zsh
   +vendor-completions
    +_curl
~var
 ~cache
  ~debconf
   ~config.dat
   +config.dat-old
   ~templates.dat
   +templates.dat-old
  ~ldconfig
   ~aux-cache
 ~lib
  ~apt
   ~extended_states
  ~dpkg
   ~info
    +ca-certificates.config
    +ca-certificates.list
    +ca-certificates.md5sums
    +ca-certificates.postinst
    +ca-certificates.postrm
    +ca-certificates.templates
    +ca-certificates.triggers
    +curl.list
    +curl.md5sums
    +krb5-locales.list
    +krb5-locales.md5sums
    +libbrotli1:amd64.list
    +libbrotli1:amd64.md5sums
    +libbrotli1:amd64.shlibs
    +libbrotli1:amd64.symbols
    +libbrotli1:amd64.triggers
    +libcurl4t64:amd64.list
    +libcurl4t64:amd64.md5sums
    +libcurl4t64:amd64.shlibs
    +libcurl4t64:amd64.symbols
    +libcurl4t64:amd64.triggers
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
    +libnghttp2-14:amd64.list
    +libnghttp2-14:amd64.md5sums
    +libnghttp2-14:amd64.shlibs
    +libnghttp2-14:amd64.symbols
    +libnghttp2-14:amd64.triggers
    +libpsl5t64:amd64.list
    +libpsl5t64:amd64.md5sums
    +libpsl5t64:amd64.shlibs
    +libpsl5t64:amd64.symbols
    +libpsl5t64:amd64.triggers
    +librtmp1:amd64.list
    +librtmp1:amd64.md5sums
    +librtmp1:amd64.shlibs
    +librtmp1:amd64.symbols
    +librtmp1:amd64.triggers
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
    +publicsuffix.list
    +publicsuffix.md5sums
   ~lock
   ~status
   +status-old
   ~triggers
    ~Lock
    +update-ca-certificates
    +update-ca-certificates-fresh
 ~log
  ~apt
   ~eipp.log.xz
   ~history.log
   +term.log
  ~dpkg.log
`,
    'iputils-ping': `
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
