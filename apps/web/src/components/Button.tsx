import type { ButtonHTMLAttributes } from 'react';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant: 'primary' | 'outline';
  surface?: 'ground' | 'brand';
};

const styles = {
  primary: 'border-0 bg-accent text-ink',
  outline: 'border-[1.5px] border-brand bg-white text-brand',
};

const disabledStyles = {
  ground: 'disabled:opacity-60',
  brand: 'disabled:border-[1.5px] disabled:border-white/40 disabled:bg-white/10 disabled:text-white',
};

export function Button({ variant, surface = 'ground', className = '', type = 'button', ...rest }: Props) {
  return (
    <button
      type={type}
      className={`box-border flex h-12 w-full items-center justify-center rounded-[14px] px-5 text-base font-semibold disabled:cursor-not-allowed ${disabledStyles[surface]} ${styles[variant]} ${className}`}
      {...rest}
    />
  );
}
