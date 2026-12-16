import { useId } from 'react';
import { priceText, type Quote } from '../catalog/pricing';
import { useT } from '../i18n/LanguageProvider';

export function PriceBreakdown({ price, title }: { price: Quote; title: string }) {
  const t = useT();
  const id = useId();
  return (
    <section aria-labelledby={id} className="glass box-border flex flex-col gap-2 rounded-[22px] p-4">
      <h2 id={id} className="m-0 text-base font-semibold">
        {title}
      </h2>
      <dl className="m-0 flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-3 text-base">
          <dt className="text-muted">{price.kind === 'ON_SITE' ? t.order.inspection : t.order.base}</dt>
          <dd className="m-0 font-medium tabular-nums">{priceText(price.kind, price.base, t)}</dd>
        </div>
        {price.surcharge > 0 && (
          <div className="flex items-baseline justify-between gap-3 text-base">
            <dt className="text-muted">{t.order.surcharge}</dt>
            <dd className="m-0 font-medium text-error tabular-nums">+{priceText('FIXED', price.surcharge, t)}</dd>
          </div>
        )}
        <div className="mt-1 flex items-baseline justify-between gap-3 border-t border-line pt-2.5">
          <dt className="text-base font-semibold">{t.order.total}</dt>
          <dd className="m-0 font-display text-xl font-bold text-brand-ink tabular-nums">
            {priceText(price.kind, price.total, t)}
          </dd>
        </div>
      </dl>
      <p className="m-0 text-sm text-muted">{t.order.material}</p>
    </section>
  );
}
