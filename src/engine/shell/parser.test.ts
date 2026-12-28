import { expandWords } from './expansion';
import type { ExpansionContext } from './expansion';
import { parseLine } from './parser';
import type { ListItem, SimpleCommand } from './parser';

const CONTEXT: ExpansionContext = {
  readVariable: (name) =>
    ({ HOME: '/home/student', NAME: 'web', SPACED: ' a  b ', EMPTY: '' })[name],
  homeDirectory: '/home/student',
  substitute: (source) => `<${source}>\n\n`,
};

function parseItems(line: string): ListItem[] {
  const result = parseLine(line);
  if (result.kind !== 'parsed') {
    throw new Error(`Expected "${line}" to parse, got ${result.kind}`);
  }
  return result.items;
}

function firstCommand(line: string): SimpleCommand {
  const command = parseItems(line)[0]?.pipeline.commands[0];
  if (command === undefined) {
    throw new Error(`"${line}" has no command`);
  }
  return command;
}

function argumentsOf(line: string): string[] {
  return expandWords(firstCommand(line).words, CONTEXT);
}

describe('words and quotes', () => {
  it('splits on spaces and ignores extra spaces', () => {
    expect(argumentsOf('  docker   ps   -a  ')).toEqual(['docker', 'ps', '-a']);
  });

  it('keeps quoted spaces inside one word', () => {
    expect(argumentsOf(`echo "a  b" 'c  d' e\\ f`)).toEqual(['echo', 'a  b', 'c  d', 'e f']);
  });

  it('joins quoted and unquoted pieces that touch', () => {
    expect(argumentsOf(`echo a"b"'c'd`)).toEqual(['echo', 'abcd']);
  });

  it('keeps nested quotes of the other kind', () => {
    expect(argumentsOf(`sh -c "echo 'hi there'"`)).toEqual(['sh', '-c', "echo 'hi there'"]);
    expect(argumentsOf(`echo '"quoted"'`)).toEqual(['echo', '"quoted"']);
  });

  it('makes an empty argument from empty quotes', () => {
    expect(argumentsOf(`echo "" ''`)).toEqual(['echo', '', '']);
  });

  it('understands backslashes inside double quotes', () => {
    expect(argumentsOf(String.raw`echo "a \"b\" \$HOME \\ \n"`)).toEqual([
      'echo',
      String.raw`a "b" $HOME \ \n`,
    ]);
  });

  it('drops comments', () => {
    expect(argumentsOf('echo text # with comment')).toEqual(['echo', 'text']);
    expect(argumentsOf('echo a#b')).toEqual(['echo', 'a#b']);
  });
});

describe('variables and substitution', () => {
  it('fills in variables unquoted and in double quotes, but not in single quotes', () => {
    expect(argumentsOf(`echo $NAME "$NAME" '$NAME' \${NAME}x`)).toEqual([
      'echo',
      'web',
      'web',
      '$NAME',
      'webx',
    ]);
  });

  it('splits unquoted values but not quoted ones', () => {
    expect(argumentsOf('echo $SPACED "$SPACED"')).toEqual(['echo', 'a', 'b', ' a  b ']);
  });

  it('drops an unquoted empty or unset variable but keeps a quoted one', () => {
    expect(argumentsOf('echo $EMPTY $UNSET "$EMPTY"')).toEqual(['echo', '']);
  });

  it('replaces ~ at the start of a word only', () => {
    expect(argumentsOf('ls ~ ~/notes a~ "~"')).toEqual([
      'ls',
      '/home/student',
      '/home/student/notes',
      'a~',
      '~',
    ]);
  });

  it('keeps a dollar sign that starts nothing', () => {
    expect(argumentsOf('echo $ a$ "$"')).toEqual(['echo', '$', 'a$', '$']);
  });

  it('runs $(...) and drops its trailing newlines', () => {
    expect(argumentsOf('docker rm $(docker ps -aq)')).toEqual([
      'docker',
      'rm',
      '<docker',
      'ps',
      '-aq>',
    ]);
  });

  it('keeps $(...) inside double quotes as one word', () => {
    expect(argumentsOf('echo "id: $(docker ps -q)"')).toEqual(['echo', 'id: <docker ps -q>']);
  });

  it('finds the end of $(...) past quotes and nested parentheses', () => {
    expect(argumentsOf(`echo $(echo ")" $(echo 'b)'))`)).toEqual([
      'echo',
      `<echo`,
      `")"`,
      `$(echo`,
      `'b)')>`,
    ]);
  });
});

describe('lists and pipelines', () => {
  it('reads a && b || c with the right conditions', () => {
    const items = parseItems('docker ps && echo up || echo down');

    expect(items.map((item) => item.runsWhen)).toEqual([
      'always',
      'previous-succeeded',
      'previous-failed',
    ]);
  });

  it('reads ; and several pasted lines as separate commands', () => {
    const items = parseItems('echo a; echo b\necho c\n\n');

    expect(items).toHaveLength(3);
    expect(items.every((item) => item.runsWhen === 'always')).toBe(true);
  });

  it('joins a line that ends with a backslash to the next one', () => {
    expect(argumentsOf('docker run \\\n  -d nginx')).toEqual(['docker', 'run', '-d', 'nginx']);
  });

  it('lets && and | continue on the next line', () => {
    expect(parseItems('echo a &&\necho b')).toHaveLength(2);
    expect(parseItems('docker ps |\ngrep web')[0]?.pipeline.commands).toHaveLength(2);
  });

  it('reads a pipeline of three commands', () => {
    const commands = parseItems('docker ps -a | grep web | wc -l')[0]?.pipeline.commands ?? [];

    expect(commands.map((command) => expandWords(command.words, CONTEXT)[0])).toEqual([
      'docker',
      'grep',
      'wc',
    ]);
  });

  it('gives an empty list for a blank line or a comment', () => {
    expect(parseItems('   ')).toEqual([]);
    expect(parseItems('# nothing here')).toEqual([]);
  });
});

describe('redirections', () => {
  it('reads > and >>', () => {
    const command = firstCommand('echo hi > a.txt >> b.txt');

    expect(command.redirections.map((redirection) => redirection.isAppend)).toEqual([false, true]);
    expect(argumentsOf('echo hi > a.txt')).toEqual(['echo', 'hi']);
  });

  it('reads 2>, 2>&1 and a file name right after >', () => {
    const command = firstCommand('ls nope 2>/dev/null 2>&1 >out');

    expect(command.redirections).toEqual([
      expect.objectContaining({
        fileDescriptor: 2,
        target: expect.objectContaining({ kind: 'file' }),
      }),
      { fileDescriptor: 2, isAppend: false, target: { kind: 'stdout' } },
      expect.objectContaining({ fileDescriptor: 1 }),
    ]);
  });

  it('treats a 2 that is part of a word as an argument', () => {
    expect(argumentsOf('echo a2>out')).toEqual(['echo', 'a2']);
  });

  it('accepts > with no command', () => {
    const command = firstCommand('> empty.txt');

    expect(command.words).toEqual([]);
    expect(command.redirections).toHaveLength(1);
  });
});

describe('syntax errors', () => {
  it.each([
    ['&& ls', '&&'],
    ['ls && && ls', '&&'],
    ['| ls', '|'],
    [';', ';'],
    ['ls >', 'newline'],
    ['ls > ;', ';'],
    ['ls > >', '>'],
    ['ls > 2>&1', '2'],
    ['ls ;;', ';;'],
    ['ls > >>', '>>'],
  ])('reports the unexpected token of %s', (line, token) => {
    expect(parseLine(line)).toEqual({ kind: 'syntax-error', unexpectedToken: token });
  });

  it.each([
    ['echo "unclosed', 'double-quote'],
    ["echo 'unclosed", 'single-quote'],
    ['echo $(docker ps', 'parenthesis'],
    ['docker run \\', 'line'],
    ['ls &&', 'line'],
    ['ls |', 'line'],
    ['echo ${HOME', 'line'],
  ])('knows that %s is not finished', (line, missing) => {
    expect(parseLine(line)).toEqual({ kind: 'incomplete', missing });
  });

  it.each([
    ['cat < file', 'reading input with <'],
    ['sleep 1 &', 'running a command in the background with &'],
    ['ls &> out', 'the &> redirection'],
    ['echo `whoami`', 'backquote command substitution'],
    ['echo "`whoami`"', 'backquote command substitution'],
    ['(echo sub)', 'subshells with ( )'],
    ['echo ${HOME:-x}', 'the expansion ${HOME:-x}'],
    ['ls 1>&2', 'this kind of >& redirection'],
    ['ls >&2', 'this kind of >& redirection'],
  ])('says that %s is not supported', (line, feature) => {
    expect(parseLine(line)).toEqual({ kind: 'unsupported', feature });
  });
});
