import { Link } from 'react-router';
import { useMe } from '../auth/hooks';
import { categories, type CategorySlug } from '../catalog/categories';
import type { CSSProperties } from 'react';
import { AppHeader } from '../components/AppHeader';
import { Backdrop } from '../components/Backdrop';
import { CategoryIcon } from '../components/CategoryIcon';
import { useT } from '../i18n/LanguageProvider';

const cardStyles: Record<CategorySlug, { card: string; subtitle: string; icon: string; chevron: string }> = {
  elektr: {
    card: 'bg-gradient-to-br from-[#2f66ff] to-[#1240d6] text-on-brand shadow-[0_18px_34px_-16px_rgb(26_86_255/0.9)]',
    subtitle: 'text-on-brand/90',
    icon: 'bg-accent text-on-accent',
    chevron: 'text-on-brand',
  },
  santexnika: {
    card: 'glass text-ink',
    subtitle: 'text-muted',
    icon: 'bg-brand-tint text-brand-ink',
    chevron: 'text-brand-ink',
  },
};

export default function CustomerHome() {
  const t = useT();
  const me = useMe();
  return (
    <>
      <Backdrop />
      <main className="page-enter relative z-[1] mx-auto flex min-h-screen w-full max-w-[420px] flex-col gap-5 px-5 py-5 font-sans text-ink">
        <AppHeader />
        <div className="flex flex-col gap-1">
          <p className="m-0 text-sm leading-snug text-muted">
            {t.customer.greeting(me.data?.fullName ?? '')}
          </p>
          <h1 className="m-0 font-display text-[26px] font-bold leading-tight tracking-tight">
            {t.customer.title}
          </h1>
        </div>
        <nav className="flex flex-col gap-3">
          {categories.map((category, index) => {
            const styles = cardStyles[category.slug];
            return (
              <Link
                key={category.slug}
                to={`/mijoz/xizmat/${category.slug}`}
                style={{ '--i': index } as CSSProperties}
                className={`press rise box-border flex min-h-[72px] w-full items-center gap-3.5 rounded-[22px] p-3.5 no-underline ${styles.card}`}
              >
                <span
                  className={`flex size-12 shrink-0 items-center justify-center rounded-[14px] ${styles.icon}`}
                >
                  <CategoryIcon slug={category.slug} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="font-display text-lg font-semibold leading-snug">
                    {t.categories.titles[category.titleKey]}
                  </span>
                  <span className={`text-sm leading-snug ${styles.subtitle}`}>
                    {t.categories.subtitles[category.subtitleKey]}
                  </span>
                </span>
                <svg
                  viewBox="0 0 24 24"
                  width="24"
                  height="24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className={`shrink-0 ${styles.chevron}`}
                >
                  <path d="m9 6 6 6-6 6" />
                </svg>
              </Link>
            );
          })}
        </nav>
      </main>
    </>
  );
}
