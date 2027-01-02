import { childPath } from '../files/paths';
import type { FileEntry } from '../types/machine';

/*
 * The folder node_modules after Express was installed. The simulator knows its folders and how
 * much is in them, and not the 609 files inside. Measured with "du" in
 * docs/real-output/25-run-in-a-build.md and 31-good-dockerfiles.md.
 */

const INNER_LOCK_BYTES = 31_124;
/** On the disk, without the 68 folders themselves. */
const PACKAGE_BYTES = 4_481_000;

/** The 68 folders in node_modules after Express was installed. */
const EXPRESS_FOLDERS = `
accepts async-function async-generator-function body-parser bytes call-bind-apply-helpers
call-bound content-disposition content-type cookie cookie-signature debug depd dunder-proto
ee-first encodeurl es-define-property es-errors es-object-atoms escape-html etag express
finalhandler forwarded fresh function-bind generator-function get-intrinsic get-proto gopd
has-symbols hasown http-errors iconv-lite inherits ipaddr.js is-promise math-intrinsics
media-typer merge-descriptors mime-db mime-types ms negotiator object-inspect on-finished once
parseurl path-to-regexp proxy-addr qs range-parser raw-body router safer-buffer send
serve-static setprototypeof side-channel side-channel-list side-channel-map
side-channel-weakmap statuses toidentifier type-is unpipe vary wrappy
`
  .trim()
  .split(/\s+/);

export type FileOwner = Pick<
  Extract<FileEntry, { kind: 'file' }>,
  'owner' | 'group' | 'modifiedAtMs'
>;

/** Every path that the installation makes below "node_modules", with that folder first. */
export function listExpressFiles(
  modulesPath: string,
  owner: FileOwner,
): (readonly [path: string, entry: FileEntry])[] {
  const folder = { kind: 'directory' as const, mode: 'drwxr-xr-x', ...owner };
  const unknownBytes = Math.round(PACKAGE_BYTES / EXPRESS_FOLDERS.length);
  return [
    [modulesPath, folder],
    [
      childPath(modulesPath, '.package-lock.json'),
      { kind: 'file', mode: '-rw-r--r--', ...owner, content: null, sizeBytes: INNER_LOCK_BYTES },
    ],
    ...EXPRESS_FOLDERS.map(
      (name) => [childPath(modulesPath, name), { ...folder, unknownBytes }] as const,
    ),
  ];
}
