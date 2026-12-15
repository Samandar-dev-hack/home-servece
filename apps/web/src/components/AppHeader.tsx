import { useLogout } from '../auth/hooks';
import { t } from '../i18n';
import { Logo } from './Logo';

export function AppHeader() {
  const logout = useLogout();
  return (
    <header className="flex h-11 items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <Logo />
        <span className="truncate font-display text-[19px] font-bold tracking-tight">
          {t.common.appName}
        </span>
      </div>
      <button
        type="button"
        onClick={() => logout.mutate()}
        disabled={logout.isPending}
        className="box-border h-11 shrink-0 rounded-[14px] border border-line bg-white px-4 text-sm font-semibold text-ink disabled:opacity-60"
      >
        {t.header.logout}
      </button>
    </header>
  );
}
