import { fillVariables } from './variables';

const VALUES: Readonly<Record<string, string>> = { NAME: 'web', EMPTY: '', A_1: 'x' };

function fill(text: string): string {
  const filled = fillVariables(text, (name) => VALUES[name]);
  switch (filled.kind) {
    case 'filled':
      return filled.text;
    case 'wrong':
      return `wrong: ${filled.message}`;
    case 'unsupported':
      return `unsupported: ${filled.what}`;
  }
}

describe('variables in a Dockerfile', () => {
  it.each([
    ['$NAME', 'web'],
    ['${NAME}-1', 'web-1'],
    ['$A_1.txt', 'x.txt'],
    ['"$NAME server"', 'web server'],
    ["'$NAME server'", '$NAME server'],
    ['\\$NAME', '$NAME'],
    ['a\\ b', 'a b'],
    ['it"\'"s', "it's"],
    ['${NOPE:-8080}', '8080'],
    ['${NAME:-8080}', 'web'],
    ['${EMPTY:-8080}', '8080'],
    ['${EMPTY-8080}', ''],
    ['${NAME:+yes}', 'yes'],
    ['${NOPE:+yes}', ''],
    ['$5', '$5'],
    ['$', '$'],
    [
      '"x',
      'wrong: failed to process "\\"x": unexpected end of statement while looking for matching double-quote',
    ],
    [
      "'x",
      'wrong: failed to process "\'x": unexpected end of statement while looking for matching single-quote',
    ],
    ['${', 'wrong: failed to process "${": syntax error: missing \'}\''],
    ['${A', 'wrong: failed to process "${A": unsupported modifier (\uFFFD) in substitution'],
    ['${NAME#w}', 'unsupported: "${NAME#w}" in a Dockerfile'],
  ])('%s becomes %s', (text, expected) => {
    expect(fill(text)).toBe(expected);
  });

  it('names the variables that are not set', () => {
    expect(fillVariables('$NOPE/${NAME}/${OTHER}', (name) => VALUES[name])).toEqual({
      kind: 'filled',
      text: '/web/',
      undefinedNames: ['NOPE', 'OTHER'],
    });
  });

  it('can keep the quotes, for the name of a step', () => {
    const filled = fillVariables('RUN echo "$NAME"', (name) => VALUES[name], {
      removesQuotes: false,
    });
    expect(filled).toMatchObject({ text: 'RUN echo "web"' });
  });
});
