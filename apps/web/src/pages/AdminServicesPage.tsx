import { useId, useState, type FormEvent } from 'react';
import { serviceTitle } from '../admin/format';
import { isPriceValid, useAdminServices, useSaveService, type AdminService } from '../admin/hooks';
import { errorText } from '../api/errors';
import { categories, formatAmount } from '../catalog/categories';
import type { PriceKind } from '../catalog/pricing';
import { Button } from '../components/Button';
import { AdminScreen, BackLink } from '../components/CustomerScreen';
import { FormError } from '../components/FormError';
import { CheckIcon } from '../components/icons';
import { LoadError, Loading } from '../components/QueryState';
import { useT } from '../i18n/LanguageProvider';
import { digitsOnly } from '../master/format';

const kinds: PriceKind[] = ['FIXED', 'FROM', 'ON_SITE'];

const fieldLabel = 'text-[11px] font-semibold tracking-[0.08em] text-brand-ink uppercase';
const control =
  'box-border h-12 w-full rounded-[14px] border border-line-strong bg-surface px-3.5 font-sans text-base text-ink outline-none focus:border-brand-ink focus:ring-2 focus:ring-brand/30';

function ServiceRow({ service }: { service: AdminService }) {
  const t = useT();
  const ids = useId();
  const save = useSaveService(service.key);
  const [kind, setKind] = useState<PriceKind>(service.priceKind);
  const [amount, setAmount] = useState(service.amount === null ? '' : String(service.amount));
  const [active, setActive] = useState(service.active);
  const [invalid, setInvalid] = useState(false);

  const edited = () => {
    setInvalid(false);
    save.reset();
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (save.isPending) {
      return;
    }
    const value = kind === 'ON_SITE' ? null : amount ? Number(amount) : null;
    if (!isPriceValid(kind, value)) {
      setInvalid(true);
      save.reset();
      document.getElementById(`${ids}-amount`)?.focus();
      return;
    }
    setInvalid(false);
    save.mutate({ priceKind: kind, amount: value, active });
  };

  const changed =
    kind !== service.priceKind ||
    active !== service.active ||
    (kind !== 'ON_SITE' && amount !== (service.amount === null ? '' : String(service.amount)));
  const message = invalid ? t.errors.PRICE_INVALID : save.error ? errorText(save.error, t) : undefined;
  const errorId = `${ids}-error`;

  return (
    <form
      aria-labelledby={`${ids}-name`}
      onSubmit={submit}
      noValidate
      className="glass box-border flex flex-col gap-3 rounded-[20px] p-4"
    >
      <h3 id={`${ids}-name`} className="m-0 text-base leading-snug font-semibold">
        {serviceTitle(service.key, t)}
      </h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${ids}-kind`} className={fieldLabel}>
            {t.admin.services.kind}
          </label>
          <select
            id={`${ids}-kind`}
            value={kind}
            onChange={(event) => {
              setKind(event.target.value as PriceKind);
              edited();
            }}
            className={control}
          >
            {kinds.map((item) => (
              <option key={item} value={item}>
                {t.admin.services.kinds[item]}
              </option>
            ))}
          </select>
        </div>
        {kind === 'ON_SITE' ? (
          <p className="m-0 flex min-h-12 items-center text-base text-muted">{t.categories.price.onSite}</p>
        ) : (
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${ids}-amount`} className={fieldLabel}>
              {t.admin.services.amount}
            </label>
            <input
              id={`${ids}-amount`}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={amount ? formatAmount(Number(amount)) : ''}
              onChange={(event) => {
                setAmount(digitsOnly(event.target.value));
                edited();
              }}
              aria-invalid={invalid || undefined}
              aria-describedby={`${ids}-hint${message ? ` ${errorId}` : ''}`}
              className={`${control} font-semibold tabular-nums`}
            />
          </div>
        )}
        <label className="flex min-h-12 cursor-pointer items-center gap-2.5 self-start sm:self-end">
          <input
            type="checkbox"
            role="switch"
            checked={active}
            onChange={(event) => {
              setActive(event.target.checked);
              edited();
            }}
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className="relative h-7 w-12 shrink-0 rounded-full bg-line-strong transition-colors duration-200 peer-checked:bg-ok peer-focus-visible:ring-2 peer-focus-visible:ring-brand peer-focus-visible:ring-offset-2 after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-surface after:transition-transform after:duration-200 peer-checked:after:translate-x-5"
          />
          <span className="text-base font-medium">{t.admin.services.active}</span>
        </label>
      </div>
      {kind !== 'ON_SITE' && (
        <p id={`${ids}-hint`} className="m-0 text-xs text-muted">
          {t.admin.services.amountHint}
        </p>
      )}
      <FormError id={errorId} message={message} />
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="submit"
          variant={changed ? 'primary' : 'outline'}
          busy={save.isPending}
          done={save.isSuccess}
          disabled={save.isPending}
          className="sm:w-auto sm:min-w-40"
        >
          {t.admin.services.save}
        </Button>
        <span
          role="status"
          className="flex items-center gap-1.5 text-base font-semibold text-ok empty:hidden"
        >
          {save.isSuccess && (
            <>
              <CheckIcon size={16} />
              {t.admin.services.saved}
            </>
          )}
        </span>
      </div>
    </form>
  );
}

export default function AdminServicesPage() {
  const t = useT();
  const services = useAdminServices();
  return (
    <AdminScreen title={t.admin.services.title}>
      <BackLink to="/admin">{t.admin.back}</BackLink>
      <h1 className="m-0 font-display text-[26px] leading-tight font-bold tracking-tight">
        {t.admin.services.title}
      </h1>
      <p className="m-0 text-base text-muted">{t.categories.priceNote}</p>
      {services.isPending ? (
        <Loading />
      ) : services.isError ? (
        <LoadError error={services.error} onRetry={() => services.refetch()} />
      ) : (
        categories.map((category) => {
          const list = services.data
            .filter((service) => service.category === category.slug)
            .sort((a, b) => a.sortOrder - b.sortOrder);
          if (list.length === 0) {
            return null;
          }
          return (
            <section
              key={category.slug}
              aria-labelledby={`services-${category.slug}`}
              className="flex flex-col gap-3"
            >
              <h2 id={`services-${category.slug}`} className="m-0 font-display text-xl font-semibold">
                {t.categories.titles[category.titleKey]}
              </h2>
              <div className="grid gap-3 lg:grid-cols-2">
                {list.map((service) => (
                  <ServiceRow key={service.key} service={service} />
                ))}
              </div>
            </section>
          );
        })
      )}
    </AdminScreen>
  );
}
