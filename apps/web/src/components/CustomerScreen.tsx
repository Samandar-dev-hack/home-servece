import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { AppHeader } from './AppHeader';
import { Backdrop } from './Backdrop';
import { PageTitle } from './PageTitle';
import { MasterTabBar, TabBar } from './TabBar';

export function Screen({
  children,
  title,
  bar,
  headerLogout = true,
  wide = false,
}: {
  children: ReactNode;
  title?: string;
  bar?: ReactNode;
  headerLogout?: boolean;
  wide?: boolean;
}) {
  return (
    <>
      {title && <PageTitle>{title}</PageTitle>}
      <Backdrop />
      <main
        className={`page-enter relative z-[1] mx-auto flex min-h-screen w-full flex-col gap-5 px-5 pt-[max(20px,env(safe-area-inset-top))] font-sans text-ink ${
          wide ? 'max-w-[960px] md:px-8' : 'max-w-[420px]'
        } ${bar ? 'pb-32' : 'pb-8'}`}
      >
        <AppHeader withLogout={headerLogout} />
        {children}
      </main>
      {bar}
    </>
  );
}

export function CustomerScreen({
  children,
  title,
  tabs = true,
  headerLogout = true,
}: {
  children: ReactNode;
  title?: string;
  tabs?: boolean;
  headerLogout?: boolean;
}) {
  return (
    <Screen title={title} bar={tabs ? <TabBar /> : undefined} headerLogout={headerLogout}>
      {children}
    </Screen>
  );
}

export function MasterScreen({
  children,
  title,
  headerLogout = true,
}: {
  children: ReactNode;
  title?: string;
  headerLogout?: boolean;
}) {
  return (
    <Screen title={title} bar={<MasterTabBar />} headerLogout={headerLogout}>
      {children}
    </Screen>
  );
}

export function AdminScreen({ children, title }: { children: ReactNode; title?: string }) {
  return (
    <Screen title={title} wide>
      {children}
    </Screen>
  );
}

export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="-ml-1 flex min-h-11 items-center gap-1 self-start pr-2 text-base font-semibold text-brand-ink no-underline"
    >
      <svg
        viewBox="0 0 24 24"
        width="22"
        height="22"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="m15 6-6 6 6 6" />
      </svg>
      {children}
    </Link>
  );
}
