import { solveLab } from '../solve-lab';
import { lab } from './multi-stage.lab';

const NOW_MS = Date.UTC(2027, 0, 1);
const BUILD = 'docker build -t shop shop';
const RUN = 'docker run --name once shop';

function writeDockerfile(...lines: string[]): string {
  return `printf '%s\\n' ${lines.map((line) => `'${line}'`).join(' ')} > shop/Dockerfile`;
}

function solveWith(...lines: string[]): string[] {
  return [...solveLab(lab, NOW_MS, lines)].sort();
}

describe('the lab of multi-stage builds', () => {
  it('takes an empty base image, another name of the stage and other folders', () => {
    expect(
      solveWith(
        writeDockerfile(
          'FROM golang:1.27-alpine AS tools',
          'WORKDIR /code',
          'COPY go.mod main.go ./',
          'RUN go build -o /out/shop .',
          'FROM scratch',
          'COPY --from=tools /out/shop /shop',
          'CMD ["/shop"]',
        ),
        'cd shop',
        'docker build -t shop:1.0 .',
        'docker run --rm shop:1.0',
        'docker build --target tools -t shop:build .',
      ),
    ).toEqual(['only-first-stage', 'run-program', 'small-image']);
  });

  it('does not accept the Dockerfile as it was, with any name', () => {
    expect(solveWith(BUILD, RUN, 'docker build -t shop:build shop')).toEqual([]);
  });

  it('wants the program in the small image', () => {
    const empty = writeDockerfile('FROM alpine:3.24', 'CMD ["echo", "The shop is open"]');
    expect(solveWith(empty, BUILD, RUN)).toEqual([]);
  });

  it('wants the first stage, and not the small image, as shop:build', () => {
    const stages = writeDockerfile(
      'FROM golang:1.27-alpine AS build',
      'WORKDIR /src',
      'COPY . .',
      'RUN go build -o /app .',
      'FROM alpine:3.24',
      'COPY --from=build /app /usr/local/bin/app',
      'CMD ["app"]',
    );
    expect(solveWith(stages, 'docker build -t shop:build shop')).toEqual(['small-image']);
  });

  it('is not done by the example of the lesson', () => {
    expect(solveWith('docker build -t shop small', RUN)).toEqual([]);
  });
});
