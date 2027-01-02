import { solveLab } from '../solve-lab';
import { lab } from './cmd-and-entrypoint.lab';

const NOW_MS = Date.UTC(2027, 0, 1);

function solveWith(...lines: string[]): string[] {
  return [...solveLab(lab, NOW_MS, lines)].sort();
}

/** Builds the image count from these lines, in the folder of the lab. */
function build(...dockerfile: string[]): string[] {
  return [
    `printf '${dockerfile.join('\\n')}\\n' > count/Dockerfile`,
    'docker build -t count count',
  ];
}

describe('the lab of CMD and ENTRYPOINT', () => {
  it('can be done with another base image, folder and file, and with containers that stay', () => {
    expect(
      solveWith(
        'mkdir tool',
        `printf 'FROM ubuntu\\nCMD ["/etc/passwd"]\\nENTRYPOINT ["/usr/bin/wc", "-l"]\\n' > tool/Counter`,
        'docker build -t count:1 -f tool/Counter tool',
        'docker run -d count:1',
        'docker create --name groups count:1 /etc/group',
        'docker start groups',
        'docker run -it --entrypoint sh count:1',
        'exit',
      ),
    ).toEqual(['build-tool', 'run-default', 'run-other-file', 'run-other-program']);
  });

  it('does not take an image with only a CMD, even when the output is right', () => {
    expect(
      solveWith(
        'docker build -t count count',
        'docker run --rm count',
        'docker run --rm count /etc/group',
        'docker run --rm count wc -l /etc/group',
        'docker run --rm --entrypoint wc count -l /etc/group',
        'docker run --rm --entrypoint cat count /etc/group',
      ),
    ).toEqual([]);
  });

  it('does not take the shell form, which ignores the words', () => {
    expect(
      solveWith(
        ...build('FROM alpine', 'ENTRYPOINT wc -l /etc/passwd'),
        'docker run --rm count',
        'docker run --rm count /etc/group',
      ),
    ).toEqual([]);
  });

  it('wants a default that can be replaced', () => {
    expect(
      solveWith(
        ...build('FROM alpine', 'ENTRYPOINT ["wc", "-l", "/etc/passwd"]'),
        'docker run --rm count',
        'docker run --rm count /etc/group',
      ),
    ).toEqual(['build-tool']);
  });

  it('wants the option in the image, and not typed by hand', () => {
    expect(
      solveWith(
        ...build('FROM alpine', 'ENTRYPOINT ["wc"]', 'CMD ["-l", "/etc/passwd"]'),
        'docker run --rm count /etc/group',
        'docker run --rm count -l /etc/group',
      ),
    ).toEqual(['build-tool']);
  });

  it('does not count a program that prints something else, or one that cannot start', () => {
    expect(
      solveWith(
        ...build('FROM alpine', 'ENTRYPOINT ["cat"]', 'CMD ["/etc/passwd"]'),
        'docker run --rm count',
        'docker run --rm count /etc/group',
        'docker run --entrypoint nosuch count',
      ),
    ).toEqual(['build-tool']);
  });
});
