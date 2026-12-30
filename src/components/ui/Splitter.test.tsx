import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { Splitter } from './Splitter';
import type { SplitterProps } from './Splitter';

/** jsdom has no layout, so the whole gets a size here. */
const WHOLE = { left: 100, top: 50, width: 1000, height: 400 };

function Example({ orientation }: Pick<SplitterProps, 'orientation'>) {
  const [share, setShare] = useState(40);
  return (
    <Splitter
      name="Width of the text"
      orientation={orientation}
      share={share}
      smallest={25}
      largest={60}
      findWhole={() => {
        const element = document.createElement('div');
        element.getBoundingClientRect = () => ({ ...new DOMRect(), ...WHOLE });
        return element;
      }}
      onMove={setShare}
    />
  );
}

function splitter(): HTMLElement {
  return screen.getByRole('separator', { name: 'Width of the text' });
}

beforeEach(() => {
  // jsdom does not capture pointers.
  Element.prototype.setPointerCapture = vi.fn();
  Element.prototype.hasPointerCapture = () => true;
});

describe('Splitter', () => {
  it('moves with the arrow keys that fit its direction, within its limits', async () => {
    const user = userEvent.setup();
    render(<Example orientation="vertical" />);
    await user.tab();
    expect(splitter()).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(splitter()).toHaveAttribute('aria-valuenow', '42');
    await user.keyboard('{ArrowLeft}{ArrowLeft}{ArrowUp}{ArrowDown}');
    expect(splitter()).toHaveAttribute('aria-valuenow', '38');
    await user.keyboard('{Home}{ArrowLeft}');
    expect(splitter()).toHaveAttribute('aria-valuenow', '25');
    await user.keyboard('{End}{ArrowRight}');
    expect(splitter()).toHaveAttribute('aria-valuenow', '60');
  });

  it('uses up and down when the line is horizontal', async () => {
    const user = userEvent.setup();
    render(<Example orientation="horizontal" />);
    await user.tab();
    await user.keyboard('{ArrowDown}{ArrowRight}');
    expect(splitter()).toHaveAttribute('aria-valuenow', '42');
  });

  it('follows the pointer', () => {
    render(<Example orientation="vertical" />);
    fireEvent.pointerDown(splitter(), { pointerId: 1, clientX: 500 });
    fireEvent.pointerMove(splitter(), { pointerId: 1, clientX: 600 });
    expect(splitter()).toHaveAttribute('aria-valuenow', '50');
    fireEvent.pointerMove(splitter(), { pointerId: 1, clientX: 1090 });
    expect(splitter()).toHaveAttribute('aria-valuenow', '60');
  });
});
