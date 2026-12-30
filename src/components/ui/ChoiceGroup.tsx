import { clsx } from 'clsx';

export interface Choice<Value> {
  value: Value;
  label: string;
  /** Marks a choice that has something new to look at. Read out after the label. */
  news?: string | undefined;
}

export interface ChoiceGroupProps<Value> {
  name: string;
  choices: readonly Choice<Value>[];
  value: Value;
  onChoose: (value: Value) => void;
}

/** A few buttons of which one is on, such as the scenes or the speeds. */
export function ChoiceGroup<Value extends string | number>({
  name,
  choices,
  value,
  onChoose,
}: ChoiceGroupProps<Value>) {
  return (
    <div role="group" aria-label={name} className="flex">
      {choices.map((choice) => (
        <button
          key={choice.value}
          type="button"
          aria-pressed={choice.value === value}
          onClick={() => {
            onChoose(choice.value);
          }}
          className={clsx(
            'relative h-10 border-b-2 px-3 font-mono text-label font-medium hover:bg-hover',
            choice.value === value ? 'border-accent text-text' : 'border-transparent text-muted',
          )}
        >
          {choice.label}
          {choice.news !== undefined && (
            <>
              <span aria-hidden="true" className="absolute top-2 right-1 size-1.5 bg-accent" />
              <span className="sr-only">, {choice.news}</span>
            </>
          )}
        </button>
      ))}
    </div>
  );
}
