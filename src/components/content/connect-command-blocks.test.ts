import { onInsertCommand } from '@/lib/insert-command';
import { connectCommandBlocks } from './connect-command-blocks';

function makeBlock(): HTMLElement {
  document.body.innerHTML = `
    <div data-command="docker ps">
      <div class="actions" hidden>
        <button data-action="insert">Insert</button>
        <button data-action="copy">Copy</button>
      </div>
    </div>`;
  connectCommandBlocks(document);
  return document.body;
}

function press(body: HTMLElement, action: string): HTMLButtonElement {
  const button = body.querySelector<HTMLButtonElement>(`[data-action="${action}"]`);
  if (button === null) {
    throw new Error(`There is no button "${action}".`);
  }
  button.click();
  return button;
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('connectCommandBlocks', () => {
  it('shows the buttons and gives the command to the shell', async () => {
    const taken: string[] = [];
    const stop = onInsertCommand((command) => {
      taken.push(command);
      return true;
    });
    const body = makeBlock();
    expect(body.querySelector('.actions')).not.toHaveAttribute('hidden');
    const button = press(body, 'insert');
    await vi.advanceTimersByTimeAsync(0);
    expect(taken).toEqual(['docker ps']);
    expect(button).toHaveTextContent('Inserted');
    await vi.advanceTimersByTimeAsync(2000);
    expect(button).toHaveTextContent(/^Insert$/);
    stop();
  });

  it('says so when the shell is busy', async () => {
    const stop = onInsertCommand(() => false);
    const button = press(makeBlock(), 'insert');
    await vi.advanceTimersByTimeAsync(0);
    expect(button).toHaveTextContent('Waits for the prompt');
    stop();
  });

  it('says so when the browser does not let it copy', async () => {
    const button = press(makeBlock(), 'copy');
    await vi.advanceTimersByTimeAsync(0);
    expect(button).toHaveTextContent('Copy failed');
  });
});
