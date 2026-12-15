import { useMe } from '../auth/hooks';
import { AppHeader } from '../components/AppHeader';
import { Button } from '../components/Button';
import { t } from '../i18n';

export default function CustomerHome() {
  const me = useMe();
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[420px] flex-col gap-5 bg-ground px-5 py-5 font-sans text-ink">
      <AppHeader />
      <div className="flex flex-col gap-1">
        <p className="m-0 text-sm leading-snug text-muted">
          {t.customer.greeting(me.data?.fullName ?? '')}
        </p>
        <h1 className="m-0 font-display text-[26px] font-bold leading-tight tracking-tight">
          {t.customer.title}
        </h1>
      </div>
      <section className="box-border flex flex-col gap-3.5 rounded-[22px] bg-brand p-5">
        <div className="flex flex-col gap-1.5">
          <h2 className="m-0 font-display text-xl font-semibold leading-snug text-white">
            {t.customer.cardTitle}
          </h2>
          <p className="m-0 text-sm leading-normal text-white">{t.customer.cardText}</p>
        </div>
        <Button variant="primary" surface="brand" disabled aria-describedby="order-soon">
          {t.customer.callMaster}
        </Button>
        <p id="order-soon" className="m-0 text-sm leading-snug text-white">
          {t.customer.comingSoon}
        </p>
      </section>
    </main>
  );
}
