import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import { t } from '../i18n';
import { useMe } from './hooks';
import { homePathFor } from './home-path';
import type { Role } from './types';

function Loading() {
  return (
    <p role="status" className="m-0 p-5 font-sans text-base text-muted">
      {t.loading}
    </p>
  );
}

export function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const me = useMe();
  if (me.isPending) {
    return <Loading />;
  }
  if (!me.data) {
    return <Navigate to="/kirish" replace />;
  }
  if (me.data.role !== role) {
    return <Navigate to={homePathFor(me.data.role)} replace />;
  }
  return <>{children}</>;
}

export function RedirectIfLoggedIn({ children }: { children: ReactNode }) {
  const me = useMe();
  if (me.isPending) {
    return <Loading />;
  }
  if (me.data) {
    return <Navigate to={homePathFor(me.data.role)} replace />;
  }
  return <>{children}</>;
}

export function HomeRedirect() {
  const me = useMe();
  if (me.isPending) {
    return <Loading />;
  }
  return <Navigate to={me.data ? homePathFor(me.data.role) : '/kirish'} replace />;
}
