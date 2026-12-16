import { Link, useParams, useSearchParams } from 'react-router';
import { categories } from '../catalog/categories';
import { isServiceKey, useCatalog, type CatalogService } from '../catalog/hooks';
import { priceText, quote } from '../catalog/pricing';
import { BackLink, CustomerScreen } from '../components/CustomerScreen';
import { Chevron } from '../components/icons';
import { LoadError, Loading } from '../components/QueryState';
import { useT } from '../i18n/LanguageProvider';
import { useCountUp } from '../motion';
import NotFound from './NotFound';

function Price({ service, urgent }: { service: CatalogService; urgent: boolean }) {
  const t = useT();
  const { total } = quote(service, urgent);
  const shown = useCountUp(total);
  if (service.priceKind === 'ON_SITE') {
    return <span className="shrink-0 text-right text-sm text-muted">{t.categories.price.onSite}</span>;
  }
  return (
    <span
      className={`shrink-0 text-right text-sm font-semibold whitespace-nowrap ${urgent ? 'text-error' : 'text-brand-ink'}`}
    >
      {priceText(service.priceKind, shown, t)}
    </span>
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
    <CustomerScreen>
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
          {services.map((service) => (
            <li key={service.key} className="border-b border-line last:border-b-0">
              <Link
                to={`/mijoz/buyurtma?xizmat=${service.key}${urgent ? '&shoshilinch=1' : ''}`}
                className="box-border flex min-h-14 w-full items-center justify-between gap-3 px-4 py-3 text-left text-base font-medium text-ink no-underline transition-colors active:bg-brand-tint/60"
              >
                <span className="min-w-0 flex-1">{isServiceKey(service.key) && t.categories.services[service.key]}</span>
                <Price service={service} urgent={urgent} />
                <Chevron className="-mr-1 size-5 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p className="m-0 text-sm leading-snug text-muted">{t.categories.priceNote}</p>
    </CustomerScreen>
  );
}
