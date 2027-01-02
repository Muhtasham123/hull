import type { ApkImage } from './package-image';

/*
 * What apk printed and wrote in each Alpine image. Made from the recordings in
 * docs/real-output/16-packages.md.
 */

const ALPINE_LATEST: ApkImage = {
  updateLines: [
    'v3.25.1-136-g92e20496b4f [https://cdn.alpinelinux.org/v3.25/main]',
    'v3.25.1-139-g3ecf92e631e [https://cdn.alpinelinux.org/v3.25/community]',
    'OK: 28650 distinct packages available',
  ],
  listFiles: `
~lib
 ~apk
  ~db
   +lock
~var
 ~cache
  ~apk
   +APKINDEX.6473a856.tar.gz
   +APKINDEX.65472242.tar.gz
 ~log
  +apk.log
`,
  installLines: [
    '(1/9) Installing brotli-libs (1.2.1-r0)',
    '(2/9) Installing c-ares (1.34.9-r0)',
    '(3/9) Installing libunistring (1.4.2-r0)',
    '(4/9) Installing libidn2 (2.3.8-r0)',
    '(5/9) Installing nghttp2-libs (1.71.0-r0)',
    '(6/9) Installing libpsl (0.21.5-r3)',
    '(7/9) Installing zstd-libs (1.6.0-r1)',
    '(8/9) Installing libcurl (8.24.0-r0)',
    '(9/9) Installing curl (8.24.0-r0)',
    'Executing busybox-1.38.0-r9.trigger',
  ],
  summary: 'OK: 13.1 MiB in 25 packages',
  installFiles: `
~etc
 ~apk
  ~world
~lib
 ~apk
  ~db
   ~installed
   +lock
   ~scripts.tar.gz
   ~triggers
~usr
 ~bin
  +curl
  +wcurl
 ~lib
  +libbrotlicommon.so.1
  +libbrotlicommon.so.1.2.1
  +libbrotlidec.so.1
  +libbrotlidec.so.1.2.1
  +libbrotlienc.so.1
  +libbrotlienc.so.1.2.1
  +libcares.so.2
  +libcares.so.2.19.8
  +libcurl.so.4
  +libcurl.so.4.8.0
  +libidn2.so.0
  +libidn2.so.0.4.0
  +libnghttp2.so.14
  +libnghttp2.so.14.30.0
  +libpsl.so.5
  +libpsl.so.5.3.5
  +libunistring.so.5
  +libunistring.so.5.2.1
  +libzstd.so.1
  +libzstd.so.1.6.0
~var
 ~log
  +apk.log
`,
  curlVersion: [
    'curl 8.24.0 (x86_64-alpine-linux-musl) libcurl/8.24.0 OpenSSL/3.5.10 zlib/1.4 brotli/1.2.1 zstd/1.6.0 c-ares/1.34.9 libidn2/2.3.8 libpsl/0.21.5 nghttp2/1.71.0',
    'Release-Date: 2026-12-09',
    'Protocols: dict file ftp ftps gopher gophers http https imap imaps ipfs ipns mqtt mqtts pop3 pop3s rtsp smtp smtps telnet tftp ws wss',
    'Features: alt-svc AsynchDNS brotli HSTS HTTP2 HTTPS-proxy IDN IPv6 Largefile libz PSL SSL threadsafe UnixSockets zstd',
  ],
};

/**
 * node:24-alpine and golang:1.27-alpine are built on alpine:latest, so curl is the same there.
 * Their own build already wrote apk's log and lock, so these files change instead of being new.
 * Recorded a day later, in docs/real-output/27-language-images.md.
 */
function languageImage(name: string, summary: string): Readonly<Record<string, ApkImage>> {
  const asChanged = (files: string) =>
    files.replace('+lock', '~lock').replace('+apk.log', '~apk.log');
  return {
    [name]: {
      ...ALPINE_LATEST,
      updateLines: [
        'v3.25.1-148-g43f5570bc37 [https://cdn.alpinelinux.org/v3.25/main]',
        'v3.25.1-152-gee525bf2651 [https://cdn.alpinelinux.org/v3.25/community]',
        'OK: 28652 distinct packages available',
      ],
      listFiles: asChanged(ALPINE_LATEST.listFiles),
      installFiles: asChanged(ALPINE_LATEST.installFiles),
      summary,
    },
  };
}

export const APK_IMAGES: Readonly<Record<string, ApkImage>> = {
  'alpine:latest': ALPINE_LATEST,
  'alpine:3.24': {
    updateLines: [
      'v3.24.4-422-g95bf8a97423 [https://dl-cdn.alpinelinux.org/alpine/v3.24/main]',
      'v3.24.4-424-g6ba43891740 [https://dl-cdn.alpinelinux.org/alpine/v3.24/community]',
      'OK: 28682 distinct packages available',
    ],
    listFiles: `
~lib
 ~apk
  ~db
   +lock
~var
 ~cache
  ~apk
   +APKINDEX.630cb808.tar.gz
   +APKINDEX.9c5ff2cc.tar.gz
 ~log
  +apk.log
`,
    installLines: [
      '(1/9) Installing brotli-libs (1.2.1-r0)',
      '(2/9) Installing c-ares (1.34.9-r0)',
      '(3/9) Installing libunistring (1.4.2-r0)',
      '(4/9) Installing libidn2 (2.3.8-r0)',
      '(5/9) Installing nghttp2-libs (1.70.0-r0)',
      '(6/9) Installing libpsl (0.21.5-r3)',
      '(7/9) Installing zstd-libs (1.6.0-r1)',
      '(8/9) Installing libcurl (8.23.0-r0)',
      '(9/9) Installing curl (8.23.0-r0)',
      'Executing busybox-1.37.0-r31.trigger',
    ],
    summary: 'OK: 13.0 MiB in 25 packages',
    installFiles: `
~etc
 ~apk
  ~world
~lib
 ~apk
  ~db
   ~installed
   +lock
   ~scripts.tar.gz
   ~triggers
~usr
 ~bin
  +curl
  +wcurl
 ~lib
  +libbrotlicommon.so.1
  +libbrotlicommon.so.1.2.1
  +libbrotlidec.so.1
  +libbrotlidec.so.1.2.1
  +libbrotlienc.so.1
  +libbrotlienc.so.1.2.1
  +libcares.so.2
  +libcares.so.2.19.8
  +libcurl.so.4
  +libcurl.so.4.8.0
  +libidn2.so.0
  +libidn2.so.0.4.0
  +libnghttp2.so.14
  +libnghttp2.so.14.29.5
  +libpsl.so.5
  +libpsl.so.5.3.5
  +libunistring.so.5
  +libunistring.so.5.2.1
  +libzstd.so.1
  +libzstd.so.1.6.0
~var
 ~log
  +apk.log
`,
    curlVersion: [
      'curl 8.23.0 (x86_64-alpine-linux-musl) libcurl/8.23.0 OpenSSL/3.5.9 zlib/1.3.2 brotli/1.2.1 zstd/1.6.0 c-ares/1.34.9 libidn2/2.3.8 libpsl/0.21.5 nghttp2/1.70.0',
      'Release-Date: 2026-10-14',
      'Protocols: dict file ftp ftps gopher gophers http https imap imaps ipfs ipns mqtt mqtts pop3 pop3s rtsp smtp smtps telnet tftp ws wss',
      'Features: alt-svc AsynchDNS brotli HSTS HTTP2 HTTPS-proxy IDN IPv6 Largefile libz PSL SSL threadsafe UnixSockets zstd',
    ],
  },
  'redis:alpine': {
    updateLines: [
      'v3.23.8-225-gca4b0e0d745 [https://dl-cdn.alpinelinux.org/alpine/v3.23/main]',
      'v3.23.8-224-g4639a5bfe5b [https://dl-cdn.alpinelinux.org/alpine/v3.23/community]',
      'OK: 27593 distinct packages available',
    ],
    listFiles: `
~var
 ~cache
  ~apk
   +APKINDEX.3ebb674c.tar.gz
   +APKINDEX.ab19bef5.tar.gz
 ~log
  ~apk.log
`,
    installLines: [
      '(1/8) Installing brotli-libs (1.2.1-r0)',
      '(2/8) Installing c-ares (1.34.9-r0)',
      '(3/8) Installing libunistring (1.4.1-r0)',
      '(4/8) Installing libidn2 (2.3.8-r0)',
      '(5/8) Installing nghttp2-libs (1.69.0-r0)',
      '(6/8) Installing libpsl (0.21.5-r3)',
      '(7/8) Installing libcurl (8.23.0-r0)',
      '(8/8) Installing curl (8.23.0-r0)',
      'Executing busybox-1.37.0-r30.trigger',
    ],
    summary: 'OK: 16.4 MiB in 31 packages',
    installFiles: `
~etc
 ~apk
  ~world
~lib
 ~apk
  ~db
   ~installed
   ~scripts.tar.gz
   ~triggers
~usr
 ~bin
  +curl
  +wcurl
 ~lib
  +libbrotlicommon.so.1
  +libbrotlicommon.so.1.2.1
  +libbrotlidec.so.1
  +libbrotlidec.so.1.2.1
  +libbrotlienc.so.1
  +libbrotlienc.so.1.2.1
  +libcares.so.2
  +libcares.so.2.19.8
  +libcurl.so.4
  +libcurl.so.4.8.0
  +libidn2.so.0
  +libidn2.so.0.4.0
  +libnghttp2.so.14
  +libnghttp2.so.14.29.4
  +libpsl.so.5
  +libpsl.so.5.3.5
  +libunistring.so.5
  +libunistring.so.5.2.1
~var
 ~log
  ~apk.log
`,
    curlVersion: [
      'curl 8.23.0 (x86_64-alpine-linux-musl) libcurl/8.23.0 OpenSSL/3.5.10 zlib/1.4 brotli/1.2.1 zstd/1.6.0 c-ares/1.34.9 libidn2/2.3.8 libpsl/0.21.5 nghttp2/1.69.0',
      'Release-Date: 2026-10-14',
      'Protocols: dict file ftp ftps gopher gophers http https imap imaps ipfs ipns mqtt mqtts pop3 pop3s rtsp smtp smtps telnet tftp ws wss',
      'Features: alt-svc AsynchDNS brotli HSTS HTTP2 HTTPS-proxy IDN IPv6 Largefile libz PSL SSL threadsafe UnixSockets zstd',
    ],
  },
  'postgres:17-alpine': {
    updateLines: [
      'v3.25.1-136-g92e20496b4f [https://cdn.alpinelinux.org/v3.25/main]',
      'v3.25.1-139-g3ecf92e631e [https://cdn.alpinelinux.org/v3.25/community]',
      'OK: 28652 distinct packages available',
    ],
    listFiles: `
~var
 ~cache
  ~apk
   +APKINDEX.6473a856.tar.gz
   +APKINDEX.65472242.tar.gz
 ~log
  ~apk.log
`,
    installLines: [
      '(1/8) Installing brotli-libs (1.2.1-r0)',
      '(2/8) Installing c-ares (1.34.9-r0)',
      '(3/8) Installing libunistring (1.4.2-r0)',
      '(4/8) Installing libidn2 (2.3.8-r0)',
      '(5/8) Installing nghttp2-libs (1.71.0-r0)',
      '(6/8) Installing libpsl (0.21.5-r3)',
      '(7/8) Installing libcurl (8.24.0-r0)',
      '(8/8) Installing curl (8.24.0-r0)',
      'Executing busybox-1.38.0-r9.trigger',
    ],
    summary: 'OK: 241.4 MiB in 53 packages',
    installFiles: `
~etc
 ~apk
  ~world
~lib
 ~apk
  ~db
   ~installed
   ~scripts.tar.gz
   ~triggers
~usr
 ~bin
  +curl
  +wcurl
 ~lib
  +libbrotlicommon.so.1
  +libbrotlicommon.so.1.2.1
  +libbrotlidec.so.1
  +libbrotlidec.so.1.2.1
  +libbrotlienc.so.1
  +libbrotlienc.so.1.2.1
  +libcares.so.2
  +libcares.so.2.19.8
  +libcurl.so.4
  +libcurl.so.4.8.0
  +libidn2.so.0
  +libidn2.so.0.4.0
  +libnghttp2.so.14
  +libnghttp2.so.14.30.0
  +libpsl.so.5
  +libpsl.so.5.3.5
  +libunistring.so.5
  +libunistring.so.5.2.1
~var
 ~log
  ~apk.log
`,
    curlVersion: [
      'curl 8.24.0 (x86_64-alpine-linux-musl) libcurl/8.24.0 OpenSSL/3.5.10 zlib/1.4 brotli/1.2.1 zstd/1.6.0 c-ares/1.34.9 libidn2/2.3.8 libpsl/0.21.5 nghttp2/1.71.0',
      'Release-Date: 2026-12-09',
      'Protocols: dict file ftp ftps gopher gophers http https imap imaps ipfs ipns mqtt mqtts pop3 pop3s rtsp smtp smtps telnet tftp ws wss',
      'Features: alt-svc AsynchDNS brotli HSTS HTTP2 HTTPS-proxy IDN IPv6 Largefile libz PSL SSL threadsafe UnixSockets zstd',
    ],
  },
  'nginx:alpine': {
    updateLines: [
      'v3.24.4-422-g95bf8a97423 [https://dl-cdn.alpinelinux.org/alpine/v3.24/main]',
      'v3.24.4-424-g6ba43891740 [https://dl-cdn.alpinelinux.org/alpine/v3.24/community]',
      'OK: 28686 distinct packages available',
    ],
    listFiles: `
~var
 ~cache
  ~apk
   +APKINDEX.630cb808.tar.gz
   +APKINDEX.9c5ff2cc.tar.gz
 ~log
  ~apk.log
`,
    installLines: [],
    summary: 'OK: 59.7 MiB in 72 packages',
    installFiles: `
~etc
 ~apk
  ~world
~lib
 ~apk
  ~db
   ~installed
   ~scripts.tar.gz
   ~triggers
~var
 ~log
  ~apk.log
`,
    curlVersion: [
      'curl 8.23.0 (x86_64-alpine-linux-musl) libcurl/8.23.0 OpenSSL/3.5.10 zlib/1.3.2 brotli/1.2.1 zstd/1.6.0 c-ares/1.34.9 libidn2/2.3.8 libpsl/0.21.5 nghttp2/1.70.0',
      'Release-Date: 2026-10-14',
      'Protocols: dict file ftp ftps gopher gophers http https imap imaps ipfs ipns mqtt mqtts pop3 pop3s rtsp smtp smtps telnet tftp ws wss',
      'Features: alt-svc AsynchDNS brotli HSTS HTTP2 HTTPS-proxy IDN IPv6 Largefile libz PSL SSL threadsafe UnixSockets zstd',
    ],
  },
  ...languageImage('node:24-alpine', 'OK: 16.0 MiB in 28 packages'),
  ...languageImage('golang:1.27-alpine', 'OK: 13.3 MiB in 26 packages'),
};
