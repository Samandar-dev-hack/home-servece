import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { categories, formatAmount, servicePrices, type ServicePrice } from '../catalog/categories';
import { AppHeader } from '../components/AppHeader';
import { Backdrop } from '../components/Backdrop';
import type { Dictionary } from '../i18n';
import { useT } from '../i18n/LanguageProvider';
import { useCountUp } from '../motion';
import NotFound from './NotFound';

function Amount({ price, t }: { price: Exclude<ServicePrice, { kind: 'onSite' }>; t: Dictionary }) {
  const amount = formatAmount(useCountUp(price.amount));
  return <>{price.kind === 'from' ? t.categories.price.from(amount) : t.categories.price.fixed(amount)}</>;
}

export default function CategoryPage() {
  const t = useT();
  const { slug } = useParams();
  const [picked, setPicked] = useState(false);
  const category = categories.find((c) => c.slug === slug);
  if (!category) {
    return <NotFound />;
  }
  return (
    <>
      <Backdrop />
      <main className="page-enter relative z-[1] mx-auto flex min-h-screen w-full max-w-[420px] flex-col gap-5 px-5 py-5 font-sans text-ink">
        <AppHeader />
        <Link
          to="/mijoz"
          className="flex min-h-11 items-center self-start text-base font-semibold text-brand-ink"
        >
          {t.categories.back}
        </Link>
        <h1 className="m-0 font-display text-[26px] font-bold leading-tight tracking-tight">
          {t.categories.titles[category.titleKey]}
        </h1>
        <ul className="m-0 box-border flex list-none flex-col overflow-hidden glass rise rounded-[22px] p-0">
          {category.services.map((key) => {
            const price = servicePrices[key];
            return (
              <li key={key} className="border-b border-line last:border-b-0">
                <button
                  type="button"
                  onClick={() => setPicked(true)}
                  className="box-border flex min-h-12 w-full items-center justify-between transition-colors active:bg-brand-tint/60 gap-3 border-0 bg-transparent px-4 py-3 text-left text-base font-medium text-ink"
                >
                  <span>{t.categories.services[key]}</span>
                  <span
                    className={
                      price.kind === 'onSite'
                        ? 'shrink-0 text-right text-sm text-muted'
                        : 'shrink-0 whitespace-nowrap text-right text-sm font-semibold text-brand-ink'
                    }
                  >
                    {price.kind === 'onSite' ? t.categories.price.onSite : <Amount price={price} t={t} />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="m-0 text-sm leading-snug text-muted">{t.categories.priceNote}</p>
        <div role="status">
          {picked && <p className="m-0 text-sm leading-snug text-muted">{t.categories.comingSoon}</p>}
        </div>
      </main>
    </>
  );
}
