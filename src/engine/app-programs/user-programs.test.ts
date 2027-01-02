import { readRecordedBlocks } from '../../../tests/real-output';
import { LineSession } from '../testing/line-session';
import { changeMode } from './file-modes';

const DOCUMENT = '25-run-in-a-build.md';

function recorded(part: string): string[] {
  const block = readRecordedBlocks(DOCUMENT).find(({ command }) => command.includes(part));
  if (block === undefined) {
    throw new Error(`No recording with ${part}.`);
  }
  // The pull in front is not part of it.
  return block.lines.slice(block.lines.findIndex((line) => line.startsWith('Status:')) + 1);
}

/** The time of a file is when the test ran, and /etc/hostname comes from Docker. */
function withoutTimes(lines: readonly string[]): string[] {
  return lines.map((line) => line.replace(/[A-Z][a-z]{2} [ \d]\d [ \d]\d:?\d\d/, 'TIME'));
}

function runIn(image: string, line: string): string[] {
  const session = new LineSession({ terminalColumns: 300 });
  session.run(`docker run -d --name app ${image} sleep 1000`);
  return withoutTimes(session.run(`docker exec app sh -c '${line}'`).lines);
}

describe('users and groups in Alpine', () => {
  const lines = withoutTimes(recorded('adduser -D app; addgroup -S ops'));
  const add = 'adduser -D app; addgroup -S ops; adduser -S -G ops web';

  it('adds them with the recorded numbers', () => {
    expect(runIn('alpine', `${add}; id app; id web`)).toEqual(lines.slice(0, 2));
  });

  // The recording used "tail", which the simulator does not have.
  it('writes the recorded lines in the account files', () => {
    expect(runIn('alpine', `${add}; cat /etc/passwd`).slice(-2)).toEqual(lines.slice(2, 4));
    expect(runIn('alpine', `${add}; cat /etc/group`).slice(-3)).toEqual(lines.slice(4, 7));
  });

  it('makes the home folders', () => {
    expect(runIn('alpine', `${add}; ls -la /home`)).toEqual(lines.slice(7, 12));
  });

  it('refuses an unknown owner and a name that is taken', () => {
    const command = `${add}; chown nope /tmp; adduser -D app; addgroup ops`;
    const unknownOwner = lines.filter((line) => line.startsWith('chown:'));
    expect(runIn('alpine', command)).toEqual([...unknownOwner, ...lines.slice(-2)]);
  });
});

it('changes owners and permissions as recorded', () => {
  const block = readRecordedBlocks(DOCUMENT).find(({ command }) =>
    command.includes('mkdir -p /app/a'),
  );
  const command = block?.command.replace("docker run --rm alpine sh -c '", '').slice(0, -1) ?? '';
  // Without the last "ls -ln", an option that the simulator does not have.
  const supported = command.slice(0, command.lastIndexOf(';'));
  expect(runIn('alpine', supported)).toEqual(withoutTimes(block?.lines ?? []).slice(0, -1));
});

it('takes numbers as owners', () => {
  const lines = runIn('alpine', 'touch /f; chown 1000:1000 /f; ls -l /f');
  expect(lines[0]).toMatch(/^-rw-r--r-- {4}1 1000 {5}1000 /);
});

it('adds users in Debian as recorded', () => {
  const add =
    'adduser --disabled-password --gecos "" app; useradd -m bob; groupadd -r ops; id app; id bob';
  const lines = recorded('adduser --disabled-password');
  expect(runIn('node:24-slim', add)).toEqual(lines.slice(0, 9));
  expect(runIn('node:24-slim', `${add}; cat /etc/passwd`).slice(-3)).toEqual(lines.slice(9, 12));
  expect(runIn('node:24-slim', `${add}; cat /etc/group`).slice(-3)).toEqual(lines.slice(12, 15));
});

it.each([
  ['node:24-alpine', 'node', "'id; pwd; echo $HOME; whoami'"],
  ['alpine', 'nobody', "'id; echo $HOME'"],
  ['alpine', '1000', "'id; whoami; echo $HOME'"],
])('knows who runs a program in %s with -u %s', (image, user, line) => {
  const session = new LineSession({ terminalColumns: 300 });
  session.run(`docker pull ${image}`);
  const result = session.run(`docker run --rm -u ${user} ${image} sh -c ${line}`);
  expect(result.lines).toEqual(recorded(`-u ${user} ${image} sh`));
});

it.each([
  ['-rw-r--r--', '755', '-rwxr-xr-x'],
  ['-rw-r--r--', '0600', '-rw-------'],
  ['-rw-r--r--', '+x', '-rwxr-xr-x'],
  ['drwxr-xr-x', 'u+w,g-r', 'drwx--xr-x'],
  ['-rw-r--r--', 'a=r', '-r--r--r--'],
  ['-rw-r--r--', '999', null],
  ['-rw-r--r--', '4755', null],
])('turns %s with chmod %s into %s', (mode, change, expected) => {
  expect(changeMode(mode, change)).toBe(expected);
});

it.each(['adduser app', 'useradd --badname app', 'chown --from=a b c', 'chmod g+s /tmp'])(
  'says honestly that it does not know "%s"',
  (command) => {
    expect(runIn('node:24-slim', command)[0]).toContain('This simulator does not support');
  },
);
