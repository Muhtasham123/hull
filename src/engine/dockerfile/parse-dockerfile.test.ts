import { readRecordedBlocks } from '../../../tests/real-output';
import type { RecordedBlock } from '../../../tests/real-output';
import type { InstructionContent } from './instruction';
import { parseDockerfile } from './parse-dockerfile';
import { printExcerpt } from './source-excerpt';

/** The recorded builds that print their Dockerfile first: "cat Typo1; docker build -f Typo1 .". */
function readRecordedFiles() {
  return readRecordedBlocks('24-dockerfile-errors.md').flatMap((block) => {
    const fileName = /^cat (\S+);/.exec(block.command)?.[1];
    return fileName === undefined ? [] : [splitRecording(fileName, block)];
  });
}

function splitRecording(fileName: string, { lines }: RecordedBlock) {
  const progressStart = lines.findIndex((line) => line.startsWith('[+] Building'));
  const fileLines = lines.slice(0, progressStart);
  const excerptStart = lines.findIndex((line) => line.startsWith(`${fileName}:`));
  const error = lines.find((line) => line.startsWith('ERROR: '));
  return {
    fileName,
    text: fileName === 'Empty' ? '' : `${fileLines.join('\n')}\n`,
    excerpt: excerptStart === -1 ? [] : lines.slice(excerptStart, lines.indexOf(error ?? '')),
    error: error?.replace('ERROR: failed to build: failed to solve: ', '') ?? null,
    /** A mistake in the file itself ends the build before the base image is looked up. */
    isFoundWhileReading: !lines.some((line) => line.includes('load metadata')),
  };
}

const FILES = readRecordedFiles();
/** Found when the variables are filled in, which comes after reading. */
const FOUND_LATER = ['BadImage', 'EmptyVar', 'ArgFrom'];

describe('a Dockerfile with a mistake', () => {
  const wrongFiles = FILES.filter(
    ({ error, isFoundWhileReading, fileName }) =>
      error !== null && isFoundWhileReading && !FOUND_LATER.includes(fileName),
  );

  it('has enough recordings to compare with', () => {
    expect(wrongFiles.length).toBeGreaterThan(25);
  });

  it.each(wrongFiles)(
    'gives the recorded error: $fileName',
    ({ fileName, text, excerpt, error }) => {
      const reading = parseDockerfile(text);
      if (reading.kind !== 'wrong') {
        throw new Error(`${fileName} was read as ${reading.kind}.`);
      }
      expect(reading.error.message).toBe(error);
      const printed =
        reading.error.range === null ? [] : printExcerpt(fileName, text, reading.error.range);
      expect(printed.map((line) => line.trimEnd())).toEqual(excerpt);
    },
  );
});

describe('a Dockerfile that Docker accepts', () => {
  const notSimulated = ['OnBuild', 'Maintainer'];

  it.each(FILES.filter(({ error }) => error === null))(
    'is read: $fileName',
    ({ fileName, text }) => {
      const expected = notSimulated.includes(fileName) ? 'unsupported' : 'read';
      expect(parseDockerfile(text).kind).toBe(expected);
    },
  );
});

/** The content of the instructions after "FROM alpine". */
function read(...lines: string[]): InstructionContent[] {
  const reading = parseDockerfile(['FROM alpine', ...lines].join('\n'));
  if (reading.kind !== 'read') {
    throw new Error(`The Dockerfile was ${reading.kind}.`);
  }
  return reading.instructions.slice(1);
}

describe('reading instructions', () => {
  it('reads both forms of a command', () => {
    expect(read('CMD ["npm", "start"]')).toMatchObject([
      { kind: 'cmd', command: { kind: 'exec', words: ['npm', 'start'] } },
    ]);
    expect(read('ENTRYPOINT npm start')).toMatchObject([
      { kind: 'entrypoint', command: { kind: 'shell', line: 'npm start' } },
    ]);
    // Single quotes are not JSON, so the shell gets the brackets too.
    expect(read("CMD ['npm']")).toMatchObject([{ command: { kind: 'shell', line: "['npm']" } }]);
  });

  it('joins lines that end in a backslash, and skips comments between them', () => {
    const [run] = read('RUN apk update && \\', '  # the tools', '', '  apk add curl', 'USER app');
    expect(run).toMatchObject({
      command: { kind: 'shell', line: 'apk update &&   apk add curl' },
      startLine: 2,
      endLine: 5,
    });
  });

  it('accepts small letters, but shows the instruction in capitals', () => {
    expect(read('workdir /app')).toMatchObject([
      { kind: 'workdir', value: '/app', typedKeyword: 'workdir', text: 'WORKDIR /app' },
    ]);
  });

  it('reads stages and what is copied from them', () => {
    expect(
      read('FROM node:24-alpine AS build', 'COPY --from=build --chown=app:app /a /b/ /c/'),
    ).toMatchObject([
      { kind: 'from', image: 'node:24-alpine', stageName: 'build' },
      { kind: 'copy', from: 'build', chown: 'app:app', sources: ['/a', '/b/'], destination: '/c/' },
    ]);
    expect(read('ADD ["my file", "/x"]')).toMatchObject([
      { kind: 'add', sources: ['my file'], destination: '/x' },
    ]);
  });

  it('reads names and values, with quotes and the old form', () => {
    expect(read('ENV A=1 B="two words" C=x\\ y')).toMatchObject([
      {
        pairs: [
          { name: 'A', value: '1' },
          { name: 'B', value: '"two words"' },
          { name: 'C', value: 'x\\ y' },
        ],
      },
    ]);
    expect(read('ENV NAME some words')).toMatchObject([
      { pairs: [{ name: 'NAME', value: 'some words' }] },
    ]);
    expect(read('ARG VERSION', 'ARG PORT=80')).toMatchObject([
      { pairs: [{ name: 'VERSION', value: null }] },
      { pairs: [{ name: 'PORT', value: '80' }] },
    ]);
  });

  it('reads a health check', () => {
    expect(
      read('HEALTHCHECK --interval=1m30s --timeout=500ms --retries=5 CMD wget -q localhost'),
    ).toMatchObject([
      {
        command: { kind: 'shell', line: 'wget -q localhost' },
        options: { intervalMs: 90_000, timeoutMs: 500, startPeriodMs: 0, retries: 5 },
      },
    ]);
    expect(read('HEALTHCHECK NONE')).toMatchObject([{ kind: 'healthcheck', command: null }]);
  });

  it('reads the other instructions', () => {
    expect(
      read('EXPOSE 80 53/udp', 'VOLUME ["/data"]', 'SHELL ["/bin/sh", "-ec"]', 'STOPSIGNAL SIGINT'),
    ).toMatchObject([
      { kind: 'expose', values: ['80', '53/udp'] },
      { kind: 'volume', values: ['/data'] },
      { kind: 'shell', words: ['/bin/sh', '-ec'] },
      { kind: 'stopsignal', value: 'SIGINT' },
    ]);
  });

  it.each([
    ['FROM --platform=linux/arm64 alpine', 'FROM --platform in a Dockerfile'],
    ['RUN --mount=type=cache,target=/root/.npm npm ci', 'RUN --mount in a Dockerfile'],
    ['COPY --chmod=755 a b', 'COPY --chmod in a Dockerfile'],
    ['ADD https://example.com/a.txt /', 'ADD with a web address or an archive'],
    ['ADD site.tar.gz /', 'ADD with a web address or an archive'],
    ['RUN <<EOF', 'RUN with "<<" in a Dockerfile'],
  ])('says honestly that it does not know %s', (line, what) => {
    expect(parseDockerfile(`FROM alpine\n${line}\n`)).toEqual({ kind: 'unsupported', what });
  });
});
