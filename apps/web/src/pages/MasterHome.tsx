import { useMe } from '../auth/hooks';
import { AppHeader } from '../components/AppHeader';
import { Backdrop } from '../components/Backdrop';
import { useT } from '../i18n/LanguageProvider';

export default function MasterHome() {
  const t = useT();
  const me = useMe();
  const status = me.data?.masterStatus;
  const notice =
    status === 'APPROVED' ? t.master.approved : status === 'REJECTED' ? t.master.rejected : t.master.pending;
  return (
    <>
      <Backdrop />
      <main className="page-enter relative z-[1] mx-auto flex min-h-screen w-full max-w-[420px] flex-col gap-5 px-5 py-5 font-sans text-ink">
        <AppHeader />
        <section className="glass rise box-border rounded-[22px] p-5">
          <p className="m-0 text-base leading-normal">{notice}</p>
        </section>
      </main>
    </>
  );
}
