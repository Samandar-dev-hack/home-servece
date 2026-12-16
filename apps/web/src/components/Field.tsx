import { useId, type InputHTMLAttributes, type Ref } from 'react';

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'aria-describedby'> & {
  label: string;
  name: string;
  hint?: string;
  describedBy?: string;
  ref?: Ref<HTMLInputElement>;
};

export function Field({ label, hint, describedBy, ...input }: Props) {
  const id = useId();
  const hintId = `${id}-hint`;
  const description = [describedBy, hint ? hintId : undefined].filter(Boolean).join(' ');
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        aria-describedby={description || undefined}
        className="box-border h-12 w-full rounded-[14px] border border-line bg-surface/75 px-4 transition-shadow text-base text-ink outline-none placeholder:text-muted focus:border-brand-ink focus:ring-2 focus:ring-brand/30"
        {...input}
      />
      {hint ? (
        <p id={hintId} className="m-0 text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
