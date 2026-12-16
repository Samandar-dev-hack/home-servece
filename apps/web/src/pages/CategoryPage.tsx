import { Link, useParams, useSearchParams } from 'react-router';
import { categories } from '../catalog/categories';
import { isServiceKey, useCatalog, type CatalogService } from '../catalog/hooks';
import { formatAmount } from '../catalog/categories';
import { priceText, quote } from '../catalog/pricing';
import { AccentPicker } from '../components/AccentPicker';
import { BackLink, CustomerScreen } from '../components/CustomerScreen';
import { LoadError, Loading } from '../components/QueryState';
import { useT } from '../i18n/LanguageProvider';
import { useCountUp } from '../motion';
import NotFound from './NotFound';

function PriceTag({ service, urgent }: { service: CatalogService; urgent: boolean }) {
  const t = useT();
  const { total } = quote(service, urgent);
  const shown = formatAmount(useCountUp(total));
  const exact = formatAmount(total);
  const spoken =
    service.priceKind === 'ON_SITE'
      ? `${t.categories.price.inspection} ${t.categories.price.fixed(exact)}`
      : priceText(service.priceKind, total, t);
  return (
    <>
      <span data-price className="sr-only">
        {spoken}
      </span>
      {service.priceKind === 'ON_SITE' ? (
        <span
          aria-hidden="true"
          className="flex w-[108px] shrink-0 flex-col items-center justify-center rounded-[14px] border border-accent/70 bg-accent/15 py-1.5 text-ink"
        >
          <span className="text-[11px] leading-tight font-medium opacity-80">
            {t.categories.price.inspection}
          </span>
          <span className="font-display text-[19px] leading-tight font-bold tabular-nums">{shown}</span>
        </span>
      ) : service.priceKind === 'FROM' ? (
        <span
          aria-hidden="true"
          className="relative flex w-[108px] shrink-0 flex-col items-center justify-center rounded-[14px] bg-brand-tint py-1.5 text-brand-ink"
        >
          <span className="absolute -top-2 -right-1 rounded-full bg-accent px-2 py-0.5 text-[10px] leading-none font-bold tracking-wide text-on-accent">
            {t.categories.price.fromTag}
          </span>
          <span className="font-display text-[19px] leading-tight font-bold tabular-nums">{shown}</span>
          <span className="text-[11px] leading-tight text-muted">{t.categories.price.unitFrom}</span>
        </span>
      ) : (
        <span
          aria-hidden="true"
          className="flex w-[108px] shrink-0 flex-col items-center justify-center rounded-[14px] bg-brand py-1.5 text-on-brand shadow-[0_10px_20px_-12px_var(--color-brand)]"
        >
          <span className="font-display text-[19px] leading-tight font-bold tabular-nums">{shown}</span>
          <span className="text-[11px] leading-tight">{t.categories.price.unit}</span>
        </span>
      )}
    </>
  );
}

function Legend() {
  const t = useT();
  const items = [
    { label: t.categories.price.legendFixed, swatch: 'bg-brand' },
    { label: t.categories.price.legendFrom, swatch: 'bg-brand-tint border border-line' },
    { label: t.categories.price.onSite, swatch: 'bg-accent/20 border border-accent/70' },
  ];
  return (
    <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1.5 p-0 text-xs text-muted">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          <span aria-hidden="true" className={`inline-block h-3 w-4 rounded-[4px] ${item.swatch}`} />
          {item.label}
        </li>
      ))}
    </ul>
  );
}

export default function CategoryPage() {
  const t = useT();
  const { slug } = useParams();
  const [params] = useSearchParams();
  const urgent = params.get('shoshilinch') === '1';
  const catalog = useCatalog();
  const category = categories.find((c) => c.slug === slug);
  if (!category) {
    return <NotFound />;
  }
  const services = (catalog.data ?? []).filter(
    (service) => service.category === category.slug && isServiceKey(service.key),
  );
  const titleId = `category-${category.slug}`;
  return (
    <CustomerScreen title={t.categories.titles[category.titleKey]}>
      <BackLink to={urgent ? '/mijoz/shoshilinch' : '/mijoz'}>{t.categories.back}</BackLink>
      <h1 id={titleId} className="m-0 font-display text-[26px] leading-tight font-bold tracking-tight">
        {t.categories.titles[category.titleKey]}
      </h1>
      {urgent && (
        <p className="sos-ring rise relative m-0 flex items-center gap-2.5 rounded-[18px] bg-gradient-to-br from-[#dc2626] to-[#a51616] px-4 py-3 text-sm leading-snug font-semibold text-white">
          <span className="flex h-7 shrink-0 items-center rounded-full bg-white/20 px-2.5 text-[13px] font-bold">
            +30%
          </span>
          {t.urgent.banner}
        </p>
      )}
      {catalog.isPending ? (
        <Loading />
      ) : catalog.isError ? (
        <LoadError error={catalog.error} onRetry={() => catalog.refetch()} />
      ) : (
        <ul
          aria-labelledby={titleId}
          className="glass rise m-0 box-border flex list-none flex-col overflow-hidden rounded-[22px] p-0"
        >
          {services.map((service, index) => (
            <li key={service.key} className="border-b border-line last:border-b-0">
              <Link
                to={`/mijoz/buyurtma?xizmat=${service.key}${urgent ? '&shoshilinch=1' : ''}`}
                className="press box-border flex min-h-[76px] w-full items-center gap-3 px-4 py-3 text-left text-ink no-underline transition-colors active:bg-brand-tint/60"
              >
                <span aria-hidden="true" className="w-5 shrink-0 font-mono text-[11px] text-muted">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span data-name className="min-w-0 flex-1 text-[15px] leading-snug font-semibold">
                  {isServiceKey(service.key) && t.categories.services[service.key]}
                </span>
                <PriceTag service={service} urgent={urgent} />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Legend />
      <p className="m-0 text-sm leading-snug text-muted">{t.categories.priceNote}</p>
      <AccentPicker />
    </CustomerScreen>
  );
}
