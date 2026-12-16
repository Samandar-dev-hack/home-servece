import { useEffect, useRef, type ReactNode } from 'react';
import { useT } from '../i18n/LanguageProvider';
import { prefersReducedMotion } from '../motion';
import { Backdrop } from './Backdrop';
import { CheckOrbit } from './CheckOrbit';
import { LanguageSwitcher } from './LanguageSwitcher';
import { Logo } from './Logo';
import { Mascot, type MascotMood } from './Mascot';
import { PageTitle } from './PageTitle';
import { ThemeToggle } from './ThemeToggle';

export type AuthPhase = 'idle' | 'checking' | 'done';

type Props = {
  title: string;
  children: ReactNode;
  phase?: AuthPhase;
  status?: string;
  mood?: MascotMood;
  shake?: number;
};

export function AuthLayout({ title, children, phase = 'idle', status, mood, shake = 0 }: Props) {
  const t = useT();
  const card = useRef<HTMLElement>(null);

  useEffect(() => {
    if (shake === 0 || prefersReducedMotion()) {
      return;
    }
    card.current?.animate(
      [
        { transform: 'translateX(0)' },
        { transform: 'translateX(-10px)' },
        { transform: 'translateX(9px)' },
        { transform: 'translateX(-6px)' },
        { transform: 'translateX(4px)' },
        { transform: 'translateX(0)' },
      ],
      { duration: 420, easing: 'ease-out' },
    );
  }, [shake]);

  return (
    <>
      <PageTitle>{title}</PageTitle>
      <Backdrop withSpheres withDots />
      <main className="page-enter relative z-[1] mx-auto flex min-h-screen w-full max-w-[420px] flex-col gap-5 px-5 pt-[max(24px,env(safe-area-inset-top))] pb-6 font-sans text-ink">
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
        <div className="flex flex-1 flex-col justify-center pb-10">
          <section
            ref={card}
            data-phase={phase}
            className={`glass rise box-border flex flex-col gap-5 rounded-[26px] p-5 transition-shadow duration-500 ${
              phase === 'done'
                ? 'shadow-[0_0_0_2px_rgb(23_117_74/0.55),0_24px_60px_-20px_rgb(23_117_74/0.7)]'
                : ''
            }`}
          >
            <div className="flex flex-col items-center gap-3 text-center">
              {phase === 'idle' ? <Mascot mood={mood} /> : <CheckOrbit done={phase === 'done'} />}
              <h1 className="m-0 font-display text-[26px] leading-tight font-bold tracking-tight">{title}</h1>
              <p
                role="status"
                className={`m-0 min-h-5 text-sm font-semibold ${phase === 'done' ? 'text-ok' : 'text-muted'}`}
              >
                {phase === 'idle' ? '' : status}
              </p>
            </div>
            {children}
          </section>
        </div>
      </main>
    </>
  );
}
