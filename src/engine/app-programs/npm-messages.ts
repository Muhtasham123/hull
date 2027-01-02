/*
 * What npm prints, copied from docs/real-output/25-run-in-a-build.md. The long usage text and
 * the packages of Express are kept as one text each, because they come as they were printed.
 */

/** Where npm says it wrote its log: the name holds the time. */
export function npmLogNote(atMs: number, homeDirectory = '/root'): string {
  const stamp = new Date(atMs).toISOString().replace(/[:.]/g, '_');
  return `npm error A complete log of this run can be found in: ${homeDirectory}/.npm/_logs/${stamp}-debug-0.log`;
}

/**
 * "npm install" by a user who may not write into the folder. From
 * docs/real-output/31-good-dockerfiles.md.
 */
export function noPermissionLines(modulesPath: string): string[] {
  const library = '/usr/local/lib/node_modules/npm';
  const arborist = `${library}/node_modules/@npmcli/arborist/lib/arborist`;
  return [
    'code EACCES',
    'syscall mkdir',
    `path ${modulesPath}`,
    'errno -13',
    `Error: EACCES: permission denied, mkdir '${modulesPath}'`,
    '    at async mkdir (node:internal/fs/promises:1571:10)',
    `    at async ${arborist}/reify.js:624:20`,
    '    at async Promise.allSettled (index 0)',
    `    at async #reifyPackages (${arborist}/reify.js:353:11)`,
    `    at async Arborist.reify (${arborist}/reify.js:139:7)`,
    `    at async Install.exec (${library}/lib/commands/install.js:158:5)`,
    `    at async Npm.exec (${library}/lib/npm.js:193:9)`,
    `    at async module.exports (${library}/lib/cli/entry.js:67:5) {`,
    '  errno: -13,',
    "  code: 'EACCES',",
    "  syscall: 'mkdir',",
    `  path: '${modulesPath}'`,
    '}',
    '',
    'The operation was rejected by your operating system.',
    'It is likely you do not have the permissions to access this file as the current user',
    '',
    'If you believe this might be a permissions issue, please double-check the permissions of the file and its containing directories, or try running the command again as root/Administrator.',
  ].map((text) => `npm error ${text}`.trimEnd());
}

/** "npm start" in a folder without package.json. */
export function noPackageFileLines(directory: string): string[] {
  const path = directory === '/' ? '/package.json' : `${directory}/package.json`;
  return [
    'npm error code ENOENT',
    'npm error syscall open',
    `npm error path ${path}`,
    'npm error errno -2',
    `npm error enoent Could not read package.json: Error: ENOENT: no such file or directory, open '${path}'`,
    'npm error enoent This is related to npm not being able to find a file.',
    'npm error enoent',
  ];
}

export function missingScriptLines(script: string): string[] {
  return [
    `npm error Missing script: "${script}"`,
    'npm error',
    'npm error To see a list of scripts, run:',
    'npm error   npm run',
  ];
}

/** npm tells about its next version after it used the registry. */
export const NEW_VERSION_NOTICE = [
  'npm notice',
  'npm notice New major version of npm available! 11.21.3 -> 12.2.3',
  'npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3',
  'npm notice To update run: npm install -g npm@12.2.3',
  'npm notice',
];

const CI_USAGE = `
npm error Clean install a project
npm error
npm error Usage:
npm error npm ci
npm error
npm error Options:
npm error [--install-strategy <hoisted|nested|shallow|linked>] [--legacy-bundling]
npm error [--global-style] [--omit <dev|optional|peer> [--omit <dev|optional|peer> ...]]
npm error [--include <prod|dev|optional|peer> [--include <prod|dev|optional|peer> ...]]
npm error [--strict-peer-deps] [--foreground-scripts] [--ignore-scripts]
npm error [--allow-directory <all|none|root>] [--allow-file <all|none|root>]
npm error [--allow-git <all|none|root>] [--allow-remote <all|none|root>]
npm error [--allow-scripts <package-list> [--allow-scripts <package-list> ...]]
npm error [--strict-allow-scripts] [--dangerously-allow-all-scripts] [--no-audit]
npm error [--no-bin-links] [--no-fund] [--dry-run]
npm error [-w|--workspace <workspace-name> [-w|--workspace <workspace-name> ...]]
npm error [--workspaces] [--include-workspace-root] [--install-links]
npm error
npm error   --install-strategy
npm error     Sets the strategy for installing packages in node_modules.
npm error
npm error   --legacy-bundling
npm error     Instead of hoisting package installs in \`node_modules\`, install packages
npm error
npm error   --global-style
npm error     Only install direct dependencies in the top level \`node_modules\`,
npm error
npm error   --omit
npm error     Dependency types to omit from the installation tree on disk.
npm error
npm error   --include
npm error     Option that allows for defining which types of dependencies to install.
npm error
npm error   --strict-peer-deps
npm error     If set to \`true\`, and \`--legacy-peer-deps\` is not set, then _any_
npm error
npm error   --foreground-scripts
npm error     Run all build scripts (ie, \`preinstall\`, \`install\`, and
npm error
npm error   --ignore-scripts
npm error     If true, npm does not run scripts specified in package.json files.
npm error
npm error   --allow-directory
npm error     Limits the ability for npm to install dependencies from directories.
npm error
npm error   --allow-file
npm error     Limits the ability for npm to install dependencies from tarball files.
npm error
npm error   --allow-git
npm error     Limits the ability for npm to fetch dependencies from git references.
npm error
npm error   --allow-remote
npm error     Limits the ability for npm to fetch dependencies from urls.
npm error
npm error   --allow-scripts
npm error     Comma-separated list of packages whose install-time lifecycle scripts
npm error
npm error   --strict-allow-scripts
npm error     If \`true\`, turn the install-script policy from a warning into a hard
npm error
npm error   --dangerously-allow-all-scripts
npm error     If \`true\`, bypass the \`allowScripts\` policy entirely and run every
npm error
npm error   --audit
npm error     When "true" submit audit reports alongside the current npm command to the
npm error
npm error   --bin-links
npm error     Tells npm to create symlinks (or \`.cmd\` shims on Windows) for package
npm error
npm error   --fund
npm error     When "true" displays the message at the end of each \`npm install\`
npm error
npm error   --dry-run
npm error     Indicates that you don't want npm to make any changes and that it should
npm error
npm error   -w|--workspace
npm error     Enable running a command in the context of the configured workspaces of the
npm error
npm error   --workspaces
npm error     Set to true to run the command in the context of **all** configured
npm error
npm error   --include-workspace-root
npm error     Include the workspace root when workspaces are enabled for a command.
npm error
npm error   --install-links
npm error     When set file: protocol dependencies will be packed and installed as
npm error
npm error
npm error aliases: clean-install, ic, install-clean, isntall-clean
npm error
npm error Run "npm help ci" for more info
`;

/** "npm ci" without package-lock.json. */
export function noLockLines(): string[] {
  return [
    'npm error code EUSAGE',
    'npm error',
    'npm error The `npm ci` command can only install with an existing package-lock.json or',
    'npm error npm-shrinkwrap.json with lockfileVersion >= 1. Run an install with npm@5 or',
    'npm error later to generate a package-lock.json file, then try again.',
    'npm error',
    ...CI_USAGE.trim().split('\n'),
  ];
}

/** "npm ci" when package.json asks for Express and package-lock.json does not know it. */
export function outdatedLockLines(): string[] {
  return [
    'npm error code EUSAGE',
    'npm error',
    'npm error `npm ci` can only install packages when your package.json and package-lock.json or npm-shrinkwrap.json are in sync. Please update your lock file with `npm install` before continuing',
    'npm error',
    ...MISSING_FROM_LOCK.trim()
      .split(/\s+/)
      .map((name) => `npm error Missing: ${name} from lock file`),
    'npm error',
    ...CI_USAGE.trim().split('\n'),
  ];
}

const MISSING_FROM_LOCK = `
express@5.3.0 accepts@2.0.0 body-parser@2.4.0 content-disposition@2.0.1 content-type@2.1.0
cookie@0.7.2 cookie-signature@1.2.2 debug@4.4.3 depd@2.0.0 encodeurl@2.0.3 escape-html@1.0.3
etag@1.8.1 finalhandler@2.1.1 fresh@2.0.0 http-errors@2.0.1 merge-descriptors@2.0.0
mime-types@3.0.2 on-finished@2.4.2 once@1.4.0 parseurl@1.3.3 proxy-addr@2.0.8 qs@6.17.2
range-parser@1.3.0 router@2.3.0 send@1.2.1 serve-static@2.2.1 statuses@2.0.2 type-is@2.1.0
vary@1.1.2 negotiator@1.1.0 bytes@3.1.2 iconv-lite@0.7.4 raw-body@3.0.2 ms@2.1.3 inherits@2.0.4
setprototypeof@1.2.0 toidentifier@1.0.1 safer-buffer@2.1.2 mime-db@1.54.0 ee-first@1.1.1
wrappy@1.0.2 forwarded@0.2.0 ipaddr.js@1.9.1 es-define-property@1.0.1 side-channel@1.1.1
unpipe@1.0.0 is-promise@4.0.0 path-to-regexp@8.4.2 es-errors@1.3.0 object-inspect@1.14.0
side-channel-list@1.0.1 side-channel-map@1.0.1 side-channel-weakmap@1.0.2 call-bound@1.0.4
get-intrinsic@1.3.2 call-bind-apply-helpers@1.0.2 function-bind@1.1.2 async-function@1.0.0
async-generator-function@1.0.0 es-object-atoms@1.1.2 generator-function@2.0.1 get-proto@1.0.1
gopd@1.2.0 has-symbols@1.1.0 hasown@2.0.4 math-intrinsics@1.1.0 dunder-proto@1.0.1
media-typer@1.1.1
`;
