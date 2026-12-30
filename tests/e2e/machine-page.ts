import { expect } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

/** Playing a pull takes some seconds, and test computers are slow. */
const PLAY_TIMEOUT_MS = 20_000;

/** The machine view on the playground, read the way a screen reader reads it. */
export class MachinePage {
  readonly objects: Locator;
  readonly position: Locator;
  readonly motions: Locator;

  constructor(readonly page: Page) {
    this.objects = page.getByRole('list', { name: 'Objects in the picture' });
    this.position = page.getByText(/^(Viewing step|Replay, step|Step) \d+ of \d+$/);
    this.motions = page.getByTestId('motions').locator('> *');
  }

  button(name: string): Locator {
    return this.page.getByRole('button', { name, exact: true });
  }

  container(name: string | RegExp): Locator {
    return this.objects.getByRole('button', {
      name: typeof name === 'string' ? new RegExp(`^container ${name}\\b`) : name,
    });
  }

  image(name: string, tag: string): Locator {
    return this.objects.getByRole('button', { name: `image ${name}, ${tag}`, exact: true });
  }

  /** Waits until nothing plays any more. */
  async waitUntilStill(): Promise<void> {
    await expect(this.button('Pause')).toHaveCount(0, { timeout: PLAY_TIMEOUT_MS });
    await expect(this.motions).toHaveCount(0, { timeout: PLAY_TIMEOUT_MS });
  }

  async readStep(): Promise<number> {
    const text = (await this.position.textContent()) ?? '';
    return Number(/step (\d+)/i.exec(text)?.[1]);
  }

  /** Reads the picture as words, to compare two moments. */
  readObjects(): Promise<string[]> {
    return this.objects
      .getByRole('listitem')
      .evaluateAll((items) =>
        items.map((item) => item.querySelector('button')?.ariaLabel ?? item.textContent),
      );
  }
}
