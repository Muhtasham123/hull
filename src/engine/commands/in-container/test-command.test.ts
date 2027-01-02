import { LineSession } from '../../testing/line-session';

/** "test" and "[" print nothing, so the lines below show the exit code with "&&" and "||". */

const session = new LineSession();
session.run('docker pull alpine');

function ask(question: string): string {
  return session.run(`docker run --rm alpine sh -c "${question} && echo yes || echo no"`).text;
}

describe('test and [', () => {
  it.each([
    ['test -f /etc/passwd', 'yes'],
    ['test -f /etc', 'no'],
    ['test -f /nothing', 'no'],
    ['test -d /etc', 'yes'],
    ['test -e /etc', 'yes'],
    ['test -s /etc/passwd', 'yes'],
    ['test -z text', 'no'],
    ['test -n text', 'yes'],
    ['test one = one', 'yes'],
    ['test one != one', 'no'],
    ['test ! -f /nothing', 'yes'],
    ['[ -f /etc/passwd ]', 'yes'],
    ['[ one = two ]', 'no'],
  ])('%s: %s', (question, answer) => {
    expect(ask(question)).toBe(`${answer}\n`);
  });

  it.each(['test one -gt two', 'test -x /bin/sh', '[ -f /etc/passwd'])(
    'says that it does not know: %s',
    (question) => {
      expect(ask(question)).toContain('This simulator does not support');
    },
  );
});

describe('sh -ec', () => {
  it.each([
    ['false; echo after', [], 1],
    ['false && echo never; echo after', ['after'], 0],
    ['false || echo instead; echo after', ['instead', 'after'], 0],
    ['echo one; echo two', ['one', 'two'], 0],
  ])('ends at the first failure, but not at a question: %s', (line, lines, exitCode) => {
    const result = session.run(`docker run --rm alpine sh -ec "${line}"`);
    expect({ lines: result.lines, exitCode: result.exitCode }).toEqual({ lines, exitCode });
  });
});
