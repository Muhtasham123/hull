import { createBuildId } from '../format/id';
import { shortName } from '../commands/docker/image-reference';
import type { ImageReference } from '../commands/docker/image-reference';
import type { FileTree, Machine } from '../types/machine';
import { contextKey, NOTHING_SENT_BYTES, sentContextBytes, sentFileBytes } from './build-context';
import { createSourceKey } from './cache-key';
import { layerSizeBytes } from './layer-size';
import { NO_PACKAGES } from './stage-files';
import { formatTransferSize } from './transfer-size';
import { createVertex } from './vertex';
import type { Vertex } from './vertex';

/*
 * The lines marked "[internal]": what the docker command sends to the daemon before the first
 * step. Sizes and texts from docs/real-output/23-builds.md.
 */

const DURATION_MS = { dockerfile: 150, metadata: 150, missing: 300, ignore: 50, context: 100 };
const BLOCK_BYTES = 4096;

type SourceKind = 'dockerfile' | 'dockerignore' | 'context';

export class SourceVertices {
  constructor(
    private readonly machine: Machine,
    private readonly contextFolder: string,
    private readonly nowMs: number,
  ) {}

  /** The text is null when there is no such file. */
  dockerfile(name: string, text: string | null): Vertex {
    const bytes = sentTextBytes(name, text);
    return createVertex({
      name: `[internal] load build definition from ${name}`,
      durationMs: DURATION_MS.dockerfile,
      details: [transferred('dockerfile', bytes)],
      title: 'Send the Dockerfile',
      narration:
        'The docker command sends the Dockerfile to the Docker daemon, which does the build.',
      events: [{ type: 'trace.api-request', method: 'POST', path: '/build' }],
      results: text === null ? [] : this.store('dockerfile', folderBytes(bytes)),
    });
  }

  metadata(name: string, reference: ImageReference, isMissing: boolean): Vertex {
    return createVertex({
      name: `[internal] load metadata for ${name}`,
      state: isMissing ? 'error' : 'done',
      error: isMissing ? 'not found' : null,
      durationMs: isMissing ? DURATION_MS.missing : DURATION_MS.metadata,
      title: 'Look up the base image',
      narration: `The daemon finds out which image ${shortName(reference)} is now.`,
      events: [{ type: 'trace.registry-request', host: reference.registry, purpose: 'manifest' }],
    });
  }

  ignoreFile(text: string | null): Vertex {
    const bytes = sentTextBytes('.dockerignore', text);
    return createVertex({
      name: '[internal] load .dockerignore',
      durationMs: DURATION_MS.ignore,
      details: [transferred('context', bytes)],
      title: 'Read .dockerignore',
      narration:
        text === null
          ? 'There is no .dockerignore file, so no file is left out.'
          : 'The .dockerignore file says which files are not sent to the daemon.',
      results: this.store('dockerignore', folderBytes(bytes)),
    });
  }

  /** Only files that a COPY or ADD names are sent, and only when they changed. */
  context(files: FileTree): Vertex {
    const earlier = this.machine.buildCache[contextKey(this.contextFolder)];
    const { bytes, fileCount } = sentContextBytes(files, earlier);
    return createVertex({
      name: '[internal] load build context',
      durationMs: DURATION_MS.context,
      details: [transferred('context', bytes)],
      title: 'Send the build context',
      narration:
        fileCount === 0
          ? 'No file changed since the last build, so nothing is sent again.'
          : 'The docker command sends the files that COPY needs to the daemon.',
      events: [{ type: 'trace.build-context-sent', fileCount, sizeBytes: bytes }],
      results: this.store('context', layerSizeBytes(files), files),
    });
  }

  /** The daemon keeps what it got, so that the next build sends less. */
  private store(what: SourceKind, sizeBytes: number, files: FileTree = {}): Vertex['results'] {
    const { seed, eventCount, buildCache } = this.machine;
    const key = createSourceKey(what, this.contextFolder);
    const earlier = buildCache[key];
    const entry = {
      key,
      id: earlier?.id ?? createBuildId(seed, eventCount, key),
      kind: 'source' as const,
      description: `local source for ${what}`,
      layer: null,
      // Files that are not needed this time stay known, and are not sent again next time.
      files: { ...earlier?.files, ...files },
      packages: NO_PACKAGES,
      sizeBytes,
      isExported: false,
      createdAtMs: earlier?.createdAtMs ?? this.nowMs,
      lastUsedAtMs: this.nowMs,
      usageCount: (earlier?.usageCount ?? 0) + 1,
    };
    return [{ type: 'build-cache.stored', entry }];
  }
}

function sentTextBytes(name: string, text: string | null): number {
  return text === null
    ? NOTHING_SENT_BYTES
    : sentFileBytes(name, new TextEncoder().encode(text).length);
}

function transferred(what: 'dockerfile' | 'context', bytes: number): Vertex['details'][number] {
  return { text: `transferring ${what}: ${formatTransferSize(bytes)}`, durationMs: 0 };
}

/** The folder of a sent file, with the file in it unless there was none. */
function folderBytes(sentBytes: number): number {
  const isMissing = sentBytes === NOTHING_SENT_BYTES;
  return BLOCK_BYTES + (isMissing ? 0 : Math.ceil(sentBytes / BLOCK_BYTES) * BLOCK_BYTES);
}
