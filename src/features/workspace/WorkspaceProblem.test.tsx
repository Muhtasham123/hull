import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WorkspaceProblem } from './WorkspaceProblem';

describe('WorkspaceProblem', () => {
  it('says whose mistake it is and offers to start again', async () => {
    const handleReset = vi.fn();
    render(<WorkspaceProblem onReset={handleReset} />);

    expect(screen.getByRole('alert')).toHaveTextContent('This is our mistake, not yours.');
    await userEvent.click(screen.getByRole('button', { name: 'Reset the machine' }));

    expect(handleReset).toHaveBeenCalledOnce();
  });
});
