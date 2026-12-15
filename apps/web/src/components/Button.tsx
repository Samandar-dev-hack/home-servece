import type { ButtonHTMLAttributes } from 'react';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant: 'primary' | 'outline';
};

const styles = {
  primary: 'border-0 bg-accent text-ink',
  outline: 'border-[1.5px] border-brand bg-white text-brand',
};

export function Button({ variant, className = '', type = 'button', ...rest }: Props) {
  return (
    <button
      type={type}
      className={`box-border flex h-12 w-full items-center justify-center rounded-[14px] px-5 text-base font-semibold disabled:cursor-not-allowed disabled:opacity-60 ${styles[variant]} ${className}`}
      {...rest}
    />
  );
}
