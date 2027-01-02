import { solveLab } from '../solve-lab';
import { lab } from './instructions.lab';

const NOW_MS = Date.UTC(2027, 0, 1);
const BUILD = 'docker build -t shop shop';
const RUN = 'docker run -d -p 8080:3000 shop';
const CURL = 'curl localhost:8080';
const START_APP = 'CMD ["node", "/app/server.js"]';

function writeDockerfile(...lines: string[]): string[] {
  return lines.map((line, index) => `echo '${line}' ${index === 0 ? '>' : '>>'} shop/Dockerfile`);
}

function solveWith(...lines: string[]): string[] {
  return [...solveLab(lab, NOW_MS, lines)].sort();
}

describe('the lab of the Dockerfile with four mistakes', () => {
  it('can be done one mistake after the other', () => {
    const buildsOnly = writeDockerfile(
      'FROM node:24-alpine',
      'RUN mkdir /app && cd /app',
      'COPY server.js .',
      'RUN export SHOP_NAME="Corner Shop"',
      START_APP,
    );
    const startsToo = writeDockerfile(
      'FROM node:24-alpine',
      'WORKDIR /app',
      'COPY server.js .',
      'RUN export SHOP_NAME="Corner Shop"',
      START_APP,
    );
    expect(solveWith(BUILD)).toEqual([]);
    expect(solveWith(...buildsOnly, BUILD, RUN, CURL)).toEqual(['build-image']);
    expect(solveWith(...startsToo, BUILD, RUN, CURL)).toEqual(['build-image', 'start-app']);
  });

  it('takes a full path in COPY, another base image, another name and another port', () => {
    const dockerfile = writeDockerfile(
      'FROM node:24-slim',
      'ENV SHOP_NAME=Kiosk',
      'COPY server.js /app/server.js',
      START_APP,
    );
    expect(
      solveWith(
        ...dockerfile,
        'cd shop',
        'docker build -t shop:1.0 .',
        'docker run -d --name kiosk -p 9000:3000 shop:1.0',
        'curl localhost:9000',
      ),
    ).toEqual(['build-image', 'keep-variable', 'reach-app', 'start-app']);
  });

  it('wants the variable in the image, and not only in one container', () => {
    const dockerfile = writeDockerfile(
      'FROM node:24-alpine',
      'WORKDIR /app',
      'COPY server.js .',
      START_APP,
    );
    expect(
      solveWith(
        ...dockerfile,
        BUILD,
        'docker run -d -p 8080:3000 -e SHOP_NAME="Corner Shop" shop',
        CURL,
      ),
    ).toEqual(['build-image', 'start-app']);
  });

  it('wants a published port, and the server in /app', () => {
    const inRoot = writeDockerfile(
      'FROM node:24-alpine',
      'COPY server.js .',
      'ENV SHOP_NAME="Corner Shop"',
      'EXPOSE 3000',
      'CMD ["node", "/server.js"]',
    );
    expect(solveWith(...inRoot, BUILD, 'docker run -d shop', 'curl localhost:3000')).toEqual([
      'build-image',
      'keep-variable',
    ]);
  });

  it('is not done by the example of the lesson', () => {
    expect(
      solveWith(
        'docker build -t shop hello',
        'docker run -d -p 3000:3000 shop',
        'curl localhost:3000',
      ),
    ).toEqual([]);
  });
});
