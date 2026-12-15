import type { ReactNode } from 'react';
import { useT } from '../i18n/LanguageProvider';
import { Logo } from './Logo';

export function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
  const t = useT();
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[420px] flex-col gap-5 bg-ground px-5 py-6 font-sans text-ink">
      <div className="flex h-11 items-center gap-2.5">
        <Logo />
        <span className="font-display text-[19px] font-bold tracking-tight">{t.common.appName}</span>
      </div>
      <section className="box-border flex flex-col gap-5 rounded-[20px] border border-line bg-white p-5">
        <h1 className="m-0 font-display text-[26px] font-bold leading-tight tracking-tight">{title}</h1>
        {children}
      </section>
    </main>
  );
}
