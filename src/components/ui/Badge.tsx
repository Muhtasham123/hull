export interface BadgeProps {
  label: string;
}

/** One word about the state of something, such as "running". */
export function Badge({ label }: BadgeProps) {
  return (
    <span className="border border-line-strong px-2 font-mono text-label font-medium text-muted">
      {label}
    </span>
  );
}
