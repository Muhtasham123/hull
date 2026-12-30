export interface WorkspaceProblemProps {
  onReset: () => void;
}

/** Shown in place of the workspace when our own code failed. The page around it still works. */
export function WorkspaceProblem({ onReset }: WorkspaceProblemProps) {
  return (
    <div
      role="alert"
      className="flex h-full flex-col items-start gap-4 border border-line bg-base p-6"
    >
      <h2 className="font-mono text-title font-bold">The simulator hit a bug</h2>
      <p>This is our mistake, not yours. Start again with an empty machine to go on.</p>
      <button
        type="button"
        onClick={onReset}
        className="h-11 border border-line-strong px-4 font-mono text-label font-medium hover:bg-hover"
      >
        Reset the machine
      </button>
    </div>
  );
}
