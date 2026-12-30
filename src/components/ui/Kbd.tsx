export interface KbdProps {
  name: string;
}

/** The name of a key on the keyboard. */
export function Kbd({ name }: KbdProps) {
  return (
    <kbd className="border border-line-strong px-1 font-mono text-label text-text">{name}</kbd>
  );
}
