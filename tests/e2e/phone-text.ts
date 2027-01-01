import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';

/* What the text of a lesson must look like at the width of a phone. */

/** Every command is shown to its end. */
export async function expectWholeCommands(page: Page, paths: readonly string[]): Promise<void> {
  for (const path of paths) {
    await page.goto(path);
    const commands = page.locator('.command-block pre');
    await expect(commands.first()).toBeVisible();
    const cutOff = await commands.evaluateAll((blocks) =>
      blocks
        .filter((block) => block.scrollWidth > block.clientWidth)
        .map((block) => block.textContent),
    );
    expect(cutOff, path).toEqual([]);
  }
}

/** No word breaks inside code, and no row starts with a comma or full stop. */
export async function expectWholeWords(page: Page, paths: readonly string[]): Promise<void> {
  for (const path of paths) {
    await page.goto(path);
    const codes = page.locator('.prose :not(pre) > code');
    await expect(codes.first()).toBeVisible();
    const badlyBroken = await codes.evaluateAll((elements) => {
      const rowsOf = (node: Node, start: number, end: number): DOMRect[] => {
        const range = document.createRange();
        range.setStart(node, start);
        range.setEnd(node, end);
        return [...range.getClientRects()];
      };
      return elements
        .filter((code) => {
          const text = code.firstChild;
          if (!(text instanceof Text)) return false;
          const rows = rowsOf(text, 0, text.length);
          const isBrokenWord = !text.data.includes(' ') && rows.length > 1;

          const after = code.nextSibling;
          if (!(after instanceof Text) || !/^[,.;:?!]/.test(after.data)) return isBrokenWord;
          const lastRow = rows.at(-1);
          const mark = rowsOf(after, 0, 1)[0];
          const isMarkAlone = !!lastRow && !!mark && mark.top >= lastRow.bottom;
          return isBrokenWord || isMarkAlone;
        })
        .map((code) => code.textContent);
    });
    expect(badlyBroken, path).toEqual([]);
  }
}
