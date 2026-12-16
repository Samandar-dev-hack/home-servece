import type { ButtonHTMLAttributes } from 'react';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant: 'primary' | 'outline';
  surface?: 'ground' | 'brand';
};

const styles = {
  primary: 'border-0 bg-accent text-on-accent shadow-[0_10px_24px_-12px_rgb(199_154_0/0.8)]',
  outline: 'border-[1.5px] border-brand-ink bg-surface text-brand-ink',
};

const disabledStyles = {
  ground: 'disabled:opacity-60',
  brand: 'disabled:border-[1.5px] disabled:border-on-brand/40 disabled:bg-on-brand/10 disabled:text-on-brand',
};

export function Button({ variant, surface = 'ground', className = '', type = 'button', ...rest }: Props) {
  return (
    <button
      type={type}
      className={`press box-border flex h-12 w-full items-center justify-center rounded-[14px] px-5 text-base font-semibold disabled:cursor-not-allowed ${disabledStyles[surface]} ${styles[variant]} ${className}`}
      {...rest}
    />
  );
}
