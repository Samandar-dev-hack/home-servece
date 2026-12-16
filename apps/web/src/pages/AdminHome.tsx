import { Link } from 'react-router';
import { useAdminOverview } from '../admin/hooks';
import { errorText } from '../api/errors';
import { AppHeader } from '../components/AppHeader';
import { PageTitle } from '../components/PageTitle';
import { Button } from '../components/Button';
import { Chevron } from '../components/icons';
import { useT } from '../i18n/LanguageProvider';

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="box-border flex flex-col gap-1 rounded-[16px] border border-line bg-surface p-4">
      <span className="text-sm text-muted">{label}</span>
      <span className="font-display text-[32px] font-bold leading-none tracking-tight">{value}</span>
    </div>
  );
}

export default function AdminHome() {
  const t = useT();
  const overview = useAdminOverview();

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[420px] flex-col gap-5 bg-ground px-5 pt-[max(20px,env(safe-area-inset-top))] pb-5 font-sans text-ink">
      <PageTitle>{t.nav.home}</PageTitle>
      <AppHeader />
      <h1 className="sr-only">{t.nav.home}</h1>
      {overview.isPending && (
        <p role="status" className="m-0 text-base text-muted">
          {t.loading}
        </p>
      )}
      {overview.isError && (
        <div role="alert" className="flex flex-col gap-3">
          <p className="m-0 text-base text-ink">{errorText(overview.error, t)}</p>
          <Button variant="outline" onClick={() => overview.refetch()}>
            {t.common.retry}
          </Button>
        </div>
      )}
      {overview.data && (
        <div className="flex flex-col gap-3">
          <Stat label={t.admin.customers} value={overview.data.customers} />
          <Stat label={t.admin.masters} value={overview.data.masters} />
          <Stat label={t.admin.pendingMasters} value={overview.data.pendingMasters} />
        </div>
      )}
      <Link
        to="/admin/ustalar"
        className="press box-border flex min-h-16 items-center gap-3 rounded-[18px] bg-gradient-to-br from-[color-mix(in_srgb,var(--color-brand)_95%,white)] to-[color-mix(in_srgb,var(--color-brand)_80%,black)] px-4 py-3 text-on-brand no-underline shadow-[0_18px_34px_-16px_color-mix(in_srgb,var(--color-brand)_90%,transparent)]"
      >
        <span className="min-w-0 flex-1 font-display text-lg leading-snug font-semibold">
          {t.admin.mastersLink}
        </span>
        {overview.data && overview.data.pendingMasters > 0 && (
          <span className="flex h-8 min-w-8 items-center justify-center rounded-full bg-accent px-2.5 text-base font-bold text-on-accent tabular-nums">
            {overview.data.pendingMasters}
          </span>
        )}
        <Chevron />
      </Link>
    </main>
  );
}
