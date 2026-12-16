import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useDistricts } from '../catalog/hooks';
import { MasterScreen } from '../components/CustomerScreen';
import { WarningIcon } from '../components/icons';
import { MasterSummary } from '../components/MasterSummary';
import { PageTitle } from '../components/PageTitle';
import { LoadError, Loading } from '../components/QueryState';
import { useT } from '../i18n/LanguageProvider';
import { useMasterProfile } from '../master/hooks';
import type { MasterProfile } from '../master/types';
import { ApplicationForm } from './MasterApplicationPage';
import MasterAvailablePage from './MasterAvailablePage';

const outlineLink =
  'press box-border flex h-12 w-full items-center justify-center rounded-[14px] border-[1.5px] border-brand-ink bg-surface px-5 text-base font-semibold text-brand-ink no-underline';

const primaryLink =
  'press sheen relative box-border flex h-12 w-full items-center justify-center overflow-hidden rounded-[14px] bg-accent px-5 text-base font-semibold text-on-accent no-underline shadow-[0_10px_24px_-12px_rgb(199_154_0/0.8)]';

function Title({ children }: { children: string }) {
  return (
    <>
      <PageTitle>{children}</PageTitle>
      <h1 className="m-0 font-display text-[26px] leading-tight font-bold tracking-tight">{children}</h1>
    </>
  );
}

function PendingView({ profile }: { profile: MasterProfile }) {
  const t = useT();
  const districts = useDistricts();
  return (
    <MasterScreen>
      <Title>{t.master.pendingTitle}</Title>
      <section className="rise box-border flex items-start gap-3 rounded-[22px] bg-gradient-to-br from-[color-mix(in_srgb,var(--color-brand)_95%,white)] to-[color-mix(in_srgb,var(--color-brand)_80%,black)] p-4 text-on-brand shadow-[0_18px_34px_-16px_color-mix(in_srgb,var(--color-brand)_90%,transparent)]">
        <span
          aria-hidden="true"
          className="mt-1.5 size-3 shrink-0 rounded-full bg-accent motion-safe:animate-pulse"
        />
        <p className="m-0 text-base leading-snug">{t.master.pending}</p>
      </section>
      <section className="glass rise box-border flex flex-col gap-3 rounded-[22px] p-4">
        <h2 className="m-0 text-base font-semibold">{t.master.summary.title}</h2>
        <MasterSummary
          categories={profile.categories}
          districtIds={profile.districtIds}
          about={profile.about}
          documents={profile.documents.length}
          appliedAt={profile.appliedAt}
          districts={districts.data}
        />
      </section>
      <Link to="/usta/ariza" className={outlineLink}>
        {t.master.editApplication}
      </Link>
    </MasterScreen>
  );
}

function RejectedView() {
  const t = useT();
  return (
    <MasterScreen>
      <Title>{t.master.rejectedTitle}</Title>
      <p className="m-0 flex items-start gap-2.5 rounded-[18px] border border-error/30 bg-error/10 p-3.5 text-base leading-snug font-medium text-error">
        <WarningIcon size={20} />
        {t.master.rejected}
      </p>
      <Link to="/usta/ariza" className={primaryLink}>
        {t.master.reapply}
      </Link>
    </MasterScreen>
  );
}

function NewApplicationView({ profile }: { profile: MasterProfile }) {
  const t = useT();
  return (
    <MasterScreen>
      <div className="flex flex-col gap-1">
        <Title>{t.master.application.title}</Title>
        <p className="m-0 text-base leading-snug text-muted">{t.master.application.intro}</p>
      </div>
      <ApplicationForm profile={profile} />
    </MasterScreen>
  );
}

export function ApplicationState({ profile }: { profile: MasterProfile }) {
  if (profile.status === 'REJECTED') {
    return <RejectedView />;
  }
  if (!profile.appliedAt) {
    return <NewApplicationView profile={profile} />;
  }
  return <PendingView profile={profile} />;
}

export function RequireApproved({ children }: { children: ReactNode }) {
  const profile = useMasterProfile();
  if (profile.isPending) {
    return (
      <MasterScreen>
        <Loading />
      </MasterScreen>
    );
  }
  if (profile.isError && !profile.data) {
    return (
      <MasterScreen>
        <LoadError error={profile.error} onRetry={() => profile.refetch()} />
      </MasterScreen>
    );
  }
  if (profile.data.status !== 'APPROVED') {
    return <ApplicationState profile={profile.data} />;
  }
  return <>{children}</>;
}

export default function MasterHome() {
  return (
    <RequireApproved>
      <MasterAvailablePage />
    </RequireApproved>
  );
}
