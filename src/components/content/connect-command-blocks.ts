import { insertCommand } from '@/lib/insert-command';

/** How long a button says what it did, from docs/05-theme.md, section 6. */
const ANSWER_MS = 2000;

/** Makes the buttons of every command block work. Without JavaScript they stay hidden. */
export function connectCommandBlocks(root: ParentNode): void {
  for (const block of root.querySelectorAll<HTMLElement>('[data-command]')) {
    const command = block.dataset['command'] ?? '';
    block.querySelector('.actions')?.removeAttribute('hidden');
    connect(block, 'insert', () =>
      Promise.resolve(insertCommand(command) ? 'Inserted' : 'Waits for the prompt'),
    );
    connect(block, 'copy', () => copy(command));
  }
}

function connect(block: HTMLElement, action: string, act: () => Promise<string>): void {
  const button = block.querySelector<HTMLButtonElement>(`[data-action="${action}"]`);
  if (button === null) {
    return;
  }
  const label = button.textContent;
  let timer: ReturnType<typeof setTimeout> | undefined;
  button.addEventListener('click', () => {
    void act().then((answer) => {
      button.textContent = answer;
      clearTimeout(timer);
      timer = setTimeout(() => {
        button.textContent = label;
      }, ANSWER_MS);
    });
  });
}

async function copy(command: string): Promise<string> {
  try {
    await navigator.clipboard.writeText(command);
    return 'Copied';
  } catch {
    // The browser may forbid it. The text can still be selected by hand.
    return 'Copy failed';
  }
}
