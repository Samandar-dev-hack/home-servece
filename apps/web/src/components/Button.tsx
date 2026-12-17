import type { ButtonHTMLAttributes, Ref } from 'react';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  ref?: Ref<HTMLButtonElement>;
  variant: 'primary' | 'outline';
  surface?: 'ground' | 'brand';
  busy?: boolean;
  done?: boolean;
};

const styles = {
  primary: 'sheen border-0 bg-accent text-on-accent shadow-[0_10px_24px_-12px_rgb(199_154_0/0.8)]',
  outline: 'border-[1.5px] border-brand-ink bg-surface text-brand-ink',
};

const doneStyle = 'border-0 bg-ok text-on-ok shadow-[0_10px_24px_-12px_rgb(23_117_74/0.9)]';

const disabledStyles = {
  ground: 'disabled:opacity-60',
  brand: 'disabled:border-[1.5px] disabled:border-on-brand/40 disabled:bg-on-brand/10 disabled:text-on-brand',
};

function Spinner() {
  return (
    <span
      aria-hidden="true"
      className="size-[18px] shrink-0 animate-spin rounded-full border-[2.5px] border-current border-t-transparent"
    />
  );
}

function Check() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="pop shrink-0"
    >
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

export function Button({
  variant,
  surface = 'ground',
  busy = false,
  done = false,
  className = '',
  type = 'button',
  children,
  ...rest
}: Props) {
  const quiet = busy || done ? '' : disabledStyles[surface];
  return (
    <button
      type={type}
      className={`press relative box-border flex h-12 w-full items-center justify-center gap-2.5 overflow-hidden rounded-[14px] px-5 text-base font-semibold transition-[background-color,color,box-shadow] duration-300 disabled:cursor-not-allowed ${quiet} ${done ? doneStyle : styles[variant]} ${className}`}
      {...rest}
    >
      {done ? <Check /> : busy ? <Spinner /> : null}
      {children}
    </button>
  );
}
