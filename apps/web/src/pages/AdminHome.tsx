import { useQuery } from '@tanstack/react-query';
import { api, ApiError } from '../api/client';
import { AppHeader } from '../components/AppHeader';
import { Button } from '../components/Button';
import { useT } from '../i18n/LanguageProvider';

type Overview = { customers: number; masters: number; pendingMasters: number };

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="box-border flex flex-col gap-1 rounded-[16px] border border-line bg-white p-4">
      <span className="text-sm text-muted">{label}</span>
      <span className="font-display text-[32px] font-bold leading-none tracking-tight">{value}</span>
    </div>
  );
}

export default function AdminHome() {
  const t = useT();
  const overview = useQuery({
    queryKey: ['admin-overview'],
    retry: false,
    queryFn: () => api<Overview>('/admin/overview'),
  });

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[420px] flex-col gap-5 bg-ground px-5 py-5 font-sans text-ink">
      <AppHeader />
      {overview.isPending && (
        <p role="status" className="m-0 text-base text-muted">
          {t.loading}
        </p>
      )}
      {overview.isError && (
        <div role="alert" className="flex flex-col gap-3">
          <p className="m-0 text-base text-ink">
            {overview.error instanceof ApiError ? overview.error.message : t.errors.unknown}
          </p>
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
    </main>
  );
}
