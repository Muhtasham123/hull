import { solveLab } from '../solve-lab';
import { lab } from './first-dockerfile.lab';

const NOW_MS = Date.UTC(2027, 0, 1);

function solveWith(...lines: string[]): string[] {
  return [...solveLab(lab, NOW_MS, lines)].sort();
}

/** Writes shop/Dockerfile from the home folder. */
function writeDockerfile(...lines: string[]): string {
  return `printf '${lines.join('\\n')}\\n' > shop/Dockerfile`;
}

const GOOD_DOCKERFILE = writeDockerfile(
  'FROM node:24-alpine',
  'WORKDIR /app',
  'COPY server.js .',
  'CMD ["node", "server.js"]',
);

describe('the lab of the first Dockerfile', () => {
  it('can be done with another base image, folder, container name and port', () => {
    expect(
      solveWith(
        writeDockerfile(
          'FROM node:24-slim',
          'WORKDIR /srv/shop',
          'COPY . .',
          'EXPOSE 4000',
          'CMD node server.js',
        ),
        'docker build --tag shop:1.0 shop',
        'docker run -d -p 127.0.0.1:9000:4000 shop:1.0',
        'curl http://localhost:9000/',
      ),
    ).toEqual(['build-image', 'get-answer', 'run-app']);
  });

  it('can be done without WORKDIR, and with a tag that is given later', () => {
    expect(
      solveWith(
        writeDockerfile(
          'FROM node:24-alpine',
          'COPY server.js /shop.js',
          'CMD ["node", "/shop.js"]',
        ),
        'docker build -t shop shop',
        'docker tag shop shop:1.0',
        'docker create --name open -p 4000:4000 shop:1.0',
        'docker start open',
        'curl localhost:4000',
      ),
    ).toEqual(['build-image', 'get-answer', 'run-app']);
  });

  it('is not done by the example of the lesson', () => {
    expect(
      solveWith(
        'docker build -t hello hello',
        'docker run -d -p 8080:3000 hello',
        'curl localhost:8080',
        'docker build -t shop:1.0 hello',
        'docker run -d -p 8081:3000 shop:1.0',
        'curl localhost:8081',
      ),
    ).toEqual([]);
  });

  it('wants the name that the task gives', () => {
    expect(solveWith(GOOD_DOCKERFILE, 'docker build -t shop shop')).toEqual([]);
  });

  it('does not take an image without the app', () => {
    expect(
      solveWith(writeDockerfile('FROM node:24-alpine'), 'docker build -t shop:1.0 shop'),
    ).toEqual([]);
  });

  it('notices that the image does not start the app', () => {
    expect(
      solveWith(
        writeDockerfile('FROM node:24-alpine', 'WORKDIR /app', 'COPY server.js .'),
        'docker build -t shop:1.0 shop',
        'docker run -d -p 8081:4000 shop:1.0',
        'curl localhost:8081',
      ),
    ).toEqual(['build-image']);
  });

  it('notices a missing port and the port of the other app', () => {
    expect(
      solveWith(
        GOOD_DOCKERFILE,
        'docker build -t shop:1.0 shop',
        'docker run -d shop:1.0',
        'docker run -d -p 8081:3000 shop:1.0',
        'curl localhost:8081',
      ),
    ).toEqual(['build-image']);
  });
});
