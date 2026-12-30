import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { lab } from '@/labs/01-foundations/first-container.lab';
import { useProgressStore } from '@/stores/progress-store';
import { TaskBar } from './TaskBar';

const LESSON = 'foundations/first-container';
const ALL_TASKS = lab.tasks.map(({ id }) => id);
const onReset = vi.fn();

function button(name: string | RegExp): HTMLElement {
  return screen.getByRole('button', { name });
}

function markDone(...taskIds: string[]): void {
  act(() => {
    useProgressStore.getState().markTasksDone(LESSON, taskIds, ALL_TASKS);
  });
}

beforeEach(() => {
  onReset.mockReset();
  localStorage.clear();
  useProgressStore.setState({ lessons: {} });
  render(<TaskBar lab={lab} lessonId={LESSON} onReset={onReset} />);
});

describe('the task bar', () => {
  it('names the next task and counts the finished ones', () => {
    expect(button(/^Tasks 0\/2/)).toHaveTextContent('Run a container from the image hello-world.');
    markDone('first-run');
    expect(button(/^Tasks 1\/2/)).toHaveTextContent('Make a second container');
    expect(screen.getByText('1 of 2 tasks done.')).toBeInTheDocument();
    markDone('second-run');
    expect(button(/^Tasks 2\/2/)).toHaveTextContent('This lesson is complete.');
    expect(screen.queryByRole('button', { name: 'Hint' })).not.toBeInTheDocument();
  });

  it('shows one hint at a time', async () => {
    await userEvent.click(button('Hint'));
    expect(button(/^Tasks/)).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(/^Hint 1:/)).toBeInTheDocument();
    expect(screen.queryByText(/^Hint 2:/)).not.toBeInTheDocument();
    await userEvent.click(button('Next hint'));
    await userEvent.click(button('Next hint'));
    expect(screen.getByText(/^Hint 3:/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Next hint' })).not.toBeInTheDocument();
  });

  it('asks before a reset, with the safe answer in focus', async () => {
    await userEvent.click(button('Reset lab'));
    expect(button('Keep my work')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(onReset).not.toHaveBeenCalled();
    await userEvent.click(button('Reset lab'));
    await userEvent.click(button('Yes, reset'));
    expect(onReset).toHaveBeenCalledOnce();
    expect(button('Reset lab')).toBeInTheDocument();
  });
});
