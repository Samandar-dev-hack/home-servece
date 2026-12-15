import { errorText } from '../api/errors';
import { useLogout } from '../auth/hooks';
import { useT } from '../i18n/LanguageProvider';
import { FormError } from './FormError';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';

export function AppHeader() {
  const t = useT();
  const logout = useLogout();
  const message = logout.error ? errorText(logout.error, t) : undefined;
  return (
    <header className="flex flex-col gap-2">
      <div className="relative flex h-11 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Logo />
          <span className="truncate font-display text-[19px] font-bold tracking-tight max-[399px]:sr-only">
            {t.common.appName}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => logout.mutate()}
            disabled={logout.isPending}
            className="box-border h-11 shrink-0 rounded-[14px] border border-line bg-surface px-4 text-sm font-semibold text-ink disabled:opacity-60"
          >
            {t.header.logout}
          </button>
        </div>
      </div>
      <FormError message={message} />
    </header>
  );
}
