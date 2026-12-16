import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { AppHeader } from './AppHeader';
import { Backdrop } from './Backdrop';
import { MasterTabBar, TabBar } from './TabBar';

export function Screen({
  children,
  bar,
  headerLogout = true,
}: {
  children: ReactNode;
  bar?: ReactNode;
  headerLogout?: boolean;
}) {
  return (
    <>
      <Backdrop />
      <main
        className={`page-enter relative z-[1] mx-auto flex min-h-screen w-full max-w-[420px] flex-col gap-5 px-5 pt-5 font-sans text-ink ${
          bar ? 'pb-32' : 'pb-8'
        }`}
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
  tabs = true,
  headerLogout = true,
}: {
  children: ReactNode;
  tabs?: boolean;
  headerLogout?: boolean;
}) {
  return (
    <Screen bar={tabs ? <TabBar /> : undefined} headerLogout={headerLogout}>
      {children}
    </Screen>
  );
}

export function MasterScreen({
  children,
  headerLogout = true,
}: {
  children: ReactNode;
  headerLogout?: boolean;
}) {
  return (
    <Screen bar={<MasterTabBar />} headerLogout={headerLogout}>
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
