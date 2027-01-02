import { describe, expect, it } from 'vitest';
import { readRecordedBlocks } from '../../../tests/real-output';
import { assertMachineIsValid } from '../testing/assert-machine-is-valid';
import { LineSession } from '../testing/line-session';

/*
 * What a student does in module 4, typed as they type it: a small Node.js app, its image, a
 * container, the page, a change, and a second build. The "Finished when" of phase 5: the
 * second build has the same pattern of CACHED lines as the real one in
 * docs/real-output/03-build-and-advanced.md.
 */

const BUILDS = '03-build-and-advanced.md';

/** The same steps as the image of the recording, with Node.js. */
const DOCKERFILE = [
  'FROM node:24-alpine AS build',
  'WORKDIR /app',
  'COPY package.json .',
  'RUN npm install',
  'COPY src ./src',
  '',
  'FROM node:24-alpine',
  'WORKDIR /app',
  'COPY --from=build /app .',
  'EXPOSE 3000',
  'CMD ["node", "src/server.js"]',
];

function serverThatSays(text: string): string[] {
  return [
    "const http = require('node:http');",
    'const server = http.createServer((request, response) => {',
    `  response.end('${text}\\n');`,
    '});',
    "server.listen(3000, () => console.log('Listening on port 3000'));",
  ];
}

/** Writes a file with "echo", because the editor comes later. */
function writeFile(session: LineSession, path: string, lines: readonly string[]): void {
  lines.forEach((line, index) => {
    const quoted = line.replaceAll("'", `'"'"'`);
    const { exitCode } = session.run(`echo '${quoted}' ${index === 0 ? '>' : '>>'} ${path}`);
    expect(exitCode).toBe(0);
  });
}

/** Each step of a Dockerfile, such as "CACHED [build 2/5] WORKDIR". */
function readSteps(lines: readonly string[]): string[] {
  return lines.flatMap((line) => {
    const match = /^ => ((?:CACHED )?\[[a-z0-9-]+ \d\/\d\] [A-Z]+)/.exec(line);
    // Whether the base image was asked for before or after the build folder says nothing.
    return match?.[1] === undefined || match[1].endsWith('FROM') ? [] : [match[1]];
  });
}

function run(session: LineSession, line: string): string[] {
  const { lines, exitCode } = session.run(line);
  expect({ line, exitCode }).toEqual({ line, exitCode: 0 });
  assertMachineIsValid(session.machine);
  return lines;
}

describe('the story of phase 5', () => {
  const session = new LineSession({ terminalColumns: 160 });
  run(session, 'mkdir -p app/src && cd app');
  writeFile(session, 'package.json', ['{ "name": "app", "version": "1.0.0" }']);
  writeFile(session, 'src/server.js', serverThatSays('Hello from my image'));
  writeFile(session, 'Dockerfile', DOCKERFILE);

  const firstBuild = run(session, 'docker build -t notes:1.0 .');
  run(session, 'docker run -d --name app -p 8080:3000 notes:1.0');
  session.wait(1000);
  const firstPage = run(session, 'curl -s localhost:8080');
  const log = run(session, 'docker logs app');

  const cachedBuild = run(session, 'docker build -t notes:1.0 .');

  writeFile(session, 'src/server.js', serverThatSays('Hello again'));
  const secondBuild = run(session, 'docker build -t notes:1.1 .');
  const pageBefore = run(session, 'curl -s localhost:8080');
  run(session, 'docker rm -f app');
  run(session, 'docker run -d --name app -p 8080:3000 notes:1.1');
  session.wait(1000);
  const pageAfter = run(session, 'curl -s localhost:8080');

  it('builds the app, starts it and gets its page', () => {
    expect(firstBuild.join('\n')).toMatch(/^\[\+\] Building [\d.]+s \(11\/11\) FINISHED/m);
    expect(firstPage).toEqual(['Hello from my image']);
    expect(log).toEqual(['Listening on port 3000']);
  });

  it('shows the new page only from a container of the new image', () => {
    expect(pageBefore).toEqual(['Hello from my image']);
    expect(pageAfter).toEqual(['Hello again']);
  });

  it.each([
    ['the first build', firstBuild, 'docker build -t notes:1.0 .', 0],
    ['the same build again', cachedBuild, 'docker build -t notes:1.0 .', 1],
    ['the build after a changed file', secondBuild, 'docker build -t notes:1.1 .', 0],
  ])('has the CACHED lines of the recording: %s', (_name, lines, command, occurrence) => {
    const blocks = readRecordedBlocks(BUILDS).filter((block) => block.command === command);
    const recorded = readSteps(blocks[occurrence]?.lines ?? []);
    expect(recorded).toHaveLength(5);
    expect(readSteps(lines)).toEqual(recorded);
  });
});
