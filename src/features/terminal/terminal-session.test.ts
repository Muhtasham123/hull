import { Terminal } from '@xterm/xterm';
import { createMachine } from '@/engine';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { TerminalSession } from './terminal-session';

/*
 * These tests let a real xterm.js read what the session writes, without showing it, so they
 * check what is on the screen and not which control codes were used.
 */

const NOW_MS = Date.UTC(2027, 0, 1);
const PROMPT = 'student@hull:~$';
const CONTROL_C = '\u0003';
const UP = '\u001b[A';
const LEFT = '\u001b[D';

let terminal: Terminal;
let session: TerminalSession;
let stop: () => void;

function store() {
  return useWorkspaceStore.getState();
}

function open(columns = 80): void {
  terminal = new Terminal({ cols: columns, rows: 24, allowProposedApi: true });
  session = new TerminalSession({
    get columns() {
      return terminal.cols;
    },
    get rows() {
      return terminal.rows;
    },
    write: (text, onWritten) => {
      terminal.write(text, onWritten);
    },
  });
  stop = session.start();
}

function type(data: string): void {
  session.handleData(data);
}

/** Types a line and plays everything that follows. */
function enter(line: string): void {
  type(`${line}\r`);
  playAll();
}

function playAll(): void {
  while (store().playbackStatus === 'playing') {
    store().applyAllSteps();
  }
}

/** The rows with text, without the space after a prompt, and where the cursor is. */
async function readScreen(): Promise<{ rows: string[]; cursor: [number, number] }> {
  await new Promise<void>((resolve) => {
    terminal.write('', resolve);
  });
  const { active } = terminal.buffer;
  const rows = Array.from({ length: active.length }, (_, index) => {
    const text = active.getLine(index)?.translateToString(true) ?? '';
    // The space where a long line was wrapped belongs to the line.
    return active.getLine(index + 1)?.isWrapped === true ? text : text.trimEnd();
  });
  while (rows.at(-1) === '') {
    rows.pop();
  }
  return { rows, cursor: [active.baseY + active.cursorY, active.cursorX] };
}

beforeEach(() => {
  store().openMachine(createMachine('test', NOW_MS));
  open();
});

afterEach(() => {
  stop();
  terminal.dispose();
});

describe('the prompt', () => {
  it('waits with the cursor behind it', async () => {
    expect(await readScreen()).toEqual({ rows: [PROMPT], cursor: [0, PROMPT.length + 1] });
  });

  it('comes back below the output', async () => {
    enter('echo hello');
    const { rows } = await readScreen();
    expect(rows).toEqual([`${PROMPT} echo hello`, 'hello', PROMPT]);
  });

  it('follows on the same row after output without a line break', async () => {
    enter('echo -n hello');
    type('ls');
    const { rows } = await readScreen();
    expect(rows).toEqual([`${PROMPT} echo -n hello`, `hello${PROMPT} ls`]);
  });

  it('names the container inside one, and the host again after exit', async () => {
    enter('docker run -it --name box ubuntu');
    const inside = await readScreen();
    expect(inside.rows.at(-1)).toMatch(/^root@[0-9a-f]{12}:\/#$/);
    enter('exit');
    expect((await readScreen()).rows.at(-1)).toBe(PROMPT);
  });
});

describe('editing', () => {
  it('puts typed text in the middle of the line', async () => {
    type(`docker web${LEFT.repeat(3)}stop `);
    const { rows, cursor } = await readScreen();
    expect(rows).toEqual([`${PROMPT} docker stop web`]);
    expect(cursor).toEqual([0, `${PROMPT} docker stop `.length]);
  });

  it('wraps a long line, and finds its way in it', async () => {
    stop();
    terminal.dispose();
    open(30);
    const line = 'docker run -d --name web -p 8080:80 nginx';
    type(line);
    expect((await readScreen()).rows.join('')).toBe(`${PROMPT} ${line}`);

    type('\u0001sudo ');
    const { rows, cursor } = await readScreen();
    expect(rows.join('')).toBe(`${PROMPT} sudo ${line}`);
    expect(cursor).toEqual([0, `${PROMPT} sudo `.length]);
  });

  it('keeps the cursor right when a row is exactly full', async () => {
    stop();
    terminal.dispose();
    open(20);
    type('abcd');
    expect((await readScreen()).cursor).toEqual([1, 0]);
    type('e\u007f\u007f');
    expect(await readScreen()).toEqual({ rows: [`${PROMPT} abc`], cursor: [0, 19] });
  });

  it('draws the line again after the terminal changed its size', async () => {
    const line = 'docker run -d --name web -p 8080:80 nginx';
    type(line);
    await readScreen();
    session.resize(() => {
      terminal.resize(30, 24);
    });
    await readScreen();
    type(' x');
    expect((await readScreen()).rows.join('')).toBe(`${PROMPT} ${line} x`);
  });
});

describe('history and completion', () => {
  it('brings back the last line', async () => {
    enter('echo one');
    type(UP);
    expect((await readScreen()).rows.at(-1)).toBe(`${PROMPT} echo one`);
  });

  it('completes a word with Tab, and lists the choices at the second Tab', async () => {
    type('docker imag\t');
    expect((await readScreen()).rows).toEqual([`${PROMPT} docker image`]);
    type('\t');
    const { rows } = await readScreen();
    expect(rows).toEqual([`${PROMPT} docker image`, 'image   images', `${PROMPT} docker image`]);
  });
});

describe('several lines', () => {
  it('runs pasted lines one after the other', async () => {
    type('\u001b[200~echo one\recho two\recho th\u001b[201~');
    playAll();
    playAll();
    const { rows } = await readScreen();
    expect(rows).toEqual([
      `${PROMPT} echo one`,
      'one',
      `${PROMPT} echo two`,
      'two',
      `${PROMPT} echo th`,
    ]);
  });

  it('asks for the rest of a line that ends in a backslash', async () => {
    type('echo one \\\r');
    expect((await readScreen()).rows).toEqual([`${PROMPT} echo one \\`, '>']);
    enter('two');
    expect((await readScreen()).rows.slice(2)).toEqual(['one two', PROMPT]);
    type(UP);
    expect((await readScreen()).rows.at(-1)).toBe(`${PROMPT} echo one two`);
  });

  it('keeps what is typed while a command runs', async () => {
    type('docker pull alpine\r');
    type('echo later\r');
    playAll();
    playAll();
    expect((await readScreen()).rows.slice(-3)).toEqual([`${PROMPT} echo later`, 'later', PROMPT]);
  });
});

describe('Ctrl+C', () => {
  it('gives up the typed line', async () => {
    type(`docker rm${CONTROL_C}`);
    playAll();
    expect((await readScreen()).rows).toEqual([`${PROMPT} docker rm^C`, PROMPT]);
  });

  it('stops a container in the foreground and forgets what was typed ahead', async () => {
    enter('docker run --name web nginx');
    type(`ls${CONTROL_C}`);
    playAll();
    const { rows } = await readScreen();
    expect(rows.some((row) => row.startsWith('ls^C'))).toBe(true);
    expect(rows.at(-1)).toBe(PROMPT);
  });
});

describe('lines that replace each other', () => {
  it('shows each layer of a pull once', async () => {
    enter('docker pull nginx');
    const { rows } = await readScreen();
    const layerRows = rows.filter((row) => /^[0-9a-f]{12}: /.test(row));
    expect(new Set(layerRows.map((row) => row.slice(0, 12))).size).toBe(layerRows.length);
    expect(layerRows.every((row) => /(Pull|Download) complete$/.test(row))).toBe(true);
    expect(rows.at(-1)).toBe(PROMPT);
  });
});

describe('a window narrower than a line of a pull', () => {
  it('cuts the line, so that each layer keeps its own row', async () => {
    stop();
    open(20);
    enter('docker pull nginx:alpine');
    const { rows } = await readScreen();
    const layers = rows.filter((row) => /^[0-9a-f]{12}: /.test(row));
    expect(layers).toHaveLength(10);
    for (const layer of layers) {
      expect(layer).toMatch(/^[0-9a-f]{12}: (Pull c|Downlo)$/);
    }
  });
});

describe('Ctrl+L', () => {
  it('leaves only the prompt and the typed line', async () => {
    enter('echo -n hello');
    type('ls\u000c');
    expect(await readScreen()).toMatchObject({ rows: [`${PROMPT} ls`], cursor: [0, 18] });
  });

  it('keeps the question that waits for an answer', async () => {
    enter('docker create --name old alpine');
    enter('docker container prune');
    type('n\u000c');
    expect((await readScreen()).rows).toEqual(['Are you sure you want to continue? [y/N] n']);
  });
});

describe('a screen that keeps changing', () => {
  it('shows ^C in docker stats, and the prompt after it on the same row', async () => {
    enter('docker run -dit --name box alpine');
    enter('docker stats');
    type(CONTROL_C);
    playAll();
    const { rows } = await readScreen();
    expect(rows[0]).toMatch(/^CONTAINER ID/);
    expect(rows.at(-1)).toBe(`^C${PROMPT}`);
  });

  it('gives its keys to top, and shows the prompt below it after q', async () => {
    enter('docker run -dit --name box alpine');
    enter('docker exec -it box top');
    type('x');
    expect((await readScreen()).rows.at(-1)).toMatch(/\/bin\/sh$/);
    type('q');
    playAll();
    expect((await readScreen()).rows.slice(-2)).toEqual([
      expect.stringMatching(/\/bin\/sh$/) as string,
      PROMPT,
    ]);
  });
});

describe('a shell whose container ends', () => {
  it('leaves its row as it was, and the host is back below it', async () => {
    vi.useFakeTimers({ now: NOW_MS, toFake: ['Date'] });
    enter('docker run -d --name short alpine sleep 7');
    enter('docker exec -it short sh');
    type('ls');
    vi.setSystemTime(NOW_MS + 60_000);
    store().passTime();
    vi.useRealTimers();
    expect((await readScreen()).rows.slice(-2)).toEqual(['/ # ls', PROMPT]);
  });
});

describe('a question', () => {
  it('takes the answer on its own row', async () => {
    enter('docker create --name old alpine');
    enter('docker container prune');
    type('nope\u007f\u007f\u007f');
    expect((await readScreen()).rows.at(-1)).toBe('Are you sure you want to continue? [y/N] n');
    enter('');
    expect((await readScreen()).rows.at(-1)).toBe(PROMPT);
  });
});

describe('a command from the lesson text', () => {
  it('is put at the prompt in place of what was there, without running', async () => {
    type('docker p');
    expect(session.insertLine('docker run hello-world')).toBe(true);
    const { rows, cursor } = await readScreen();
    expect(rows).toEqual([`${PROMPT} docker run hello-world`]);
    expect(cursor).toEqual([0, `${PROMPT} docker run hello-world`.length]);
    expect(store().playbackStatus).toBe('idle');
    expect(store().commandHistory).toEqual([]);

    playAll();
    enter('');
    expect(store().commandHistory).toEqual(['docker run hello-world']);
  });

  it('waits for the prompt while a command runs', async () => {
    type('docker pull alpine\r');
    expect(session.insertLine('docker images')).toBe(false);
    playAll();
    expect((await readScreen()).rows.at(-1)).toBe(`${PROMPT} docker images`);
    expect(store().playbackStatus).toBe('idle');
  });

  it('waits while the terminal changes its size', async () => {
    session.resize(() => {
      terminal.resize(30, 24);
    });
    expect(session.insertLine('docker images')).toBe(false);
    expect((await readScreen()).rows).toEqual([`${PROMPT} docker images`]);
  });

  it('comes before an Enter that was pressed after it', async () => {
    session.resize(() => {
      terminal.resize(60, 24);
    });
    session.insertLine('echo one');
    type('\r');
    await readScreen();
    playAll();
    expect((await readScreen()).rows).toEqual([`${PROMPT} echo one`, 'one', PROMPT]);
    expect(store().commandHistory).toEqual(['echo one']);

    type('docker pull alpine\r');
    session.insertLine('echo two');
    type(' three\r');
    playAll();
    playAll();
    expect((await readScreen()).rows.slice(-3)).toEqual([
      `${PROMPT} echo two three`,
      'two three',
      PROMPT,
    ]);
  });

  it('is still there after Ctrl+C stopped what it waited for', async () => {
    type('docker run nginx\r');
    playAll();
    type('typed ahead');
    session.insertLine('docker ps -a');
    type(CONTROL_C);
    playAll();
    expect((await readScreen()).rows.at(-1)).toBe(`${PROMPT} docker ps -a`);
  });
});

describe('a machine from an earlier visit', () => {
  it('is announced above the prompt', async () => {
    stop();
    terminal.dispose();
    store().openMachine(createMachine('test', NOW_MS), {
      commandHistory: ['docker ps'],
      clockAheadMs: 0,
    });
    open();
    expect((await readScreen()).rows).toEqual([
      'Welcome back. Your machine is as you left it.',
      PROMPT,
    ]);
    type(UP);
    expect((await readScreen()).rows.at(-1)).toBe(`${PROMPT} docker ps`);
  });
});
