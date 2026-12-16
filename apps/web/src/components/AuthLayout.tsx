import type { ReactNode } from 'react';
import { useT } from '../i18n/LanguageProvider';
import { Backdrop } from './Backdrop';
import { LanguageSwitcher } from './LanguageSwitcher';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';

export function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
  const t = useT();
  return (
    <>
      <Backdrop withSpheres />
      <main className="page-enter relative z-[1] mx-auto flex min-h-screen w-full max-w-[420px] flex-col gap-5 px-5 py-6 font-sans text-ink">
        <div className="relative flex h-11 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <Logo />
            <span className="truncate font-display text-[19px] font-bold tracking-tight">
              {t.common.appName}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </div>
        <div className="flex flex-1 flex-col justify-center pb-16">
          <section className="glass rise box-border flex flex-col gap-5 rounded-[26px] p-5">
            <h1 className="m-0 font-display text-[26px] font-bold leading-tight tracking-tight">{title}</h1>
            {children}
          </section>
        </div>
      </main>
    </>
  );
}
