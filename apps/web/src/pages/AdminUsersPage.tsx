import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useAdminUsers, useResetPassword, type AdminUser } from '../admin/hooks';
import { errorText } from '../api/errors';
import { Button } from '../components/Button';
import { AdminScreen, BackLink } from '../components/CustomerScreen';
import { Dialog } from '../components/Dialog';
import { FormError } from '../components/FormError';
import { CheckIcon, PhoneIcon } from '../components/icons';
import { LoadError, Loading } from '../components/QueryState';
import { useT } from '../i18n/LanguageProvider';
import { formatDate, formatPhone } from '../orders/format';

function PasswordDialog({ person, onClose }: { person: AdminUser; onClose: () => void }) {
  const t = useT();
  const reset = useResetPassword();
  const [copied, setCopied] = useState(false);
  const copyRef = useRef<HTMLButtonElement>(null);
  const passwordRef = useRef<HTMLParagraphElement>(null);
  const password = reset.data;

  useEffect(() => {
    if (password) {
      copyRef.current?.focus();
    }
  }, [password]);

  const selectPassword = () => {
    const node = passwordRef.current;
    const selection = window.getSelection();
    if (!node || !selection) {
      return;
    }
    const range = document.createRange();
    range.selectNodeContents(node);
    selection.removeAllRanges();
    selection.addRange(range);
  };

  const copy = async () => {
    if (!password) {
      return;
    }
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
    } catch {
      selectPassword();
    }
  };

  return (
    <Dialog
      title={password ? t.admin.users.passwordTitle(person.fullName) : t.admin.users.confirmTitle}
      busy={reset.isPending}
      onClose={onClose}
    >
      {password ? (
        <>
          <p
            ref={passwordRef}
            className="m-0 box-border rounded-[16px] border-2 border-dashed border-brand-ink bg-brand-tint px-4 py-5 text-center font-display text-[30px] leading-tight font-bold tracking-[0.14em] break-all text-ink select-all"
          >
            {password}
          </p>
          <p className="m-0 text-base leading-snug">{t.admin.users.passwordNote}</p>
          <div role="status" className="empty:hidden">
            {copied && (
              <p className="pop m-0 flex items-center gap-2 text-base font-semibold text-ok">
                <CheckIcon size={16} />
                {t.admin.users.copied}
              </p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" onClick={onClose}>
              {t.orders.cancelClose}
            </Button>
            <Button ref={copyRef} variant="primary" onClick={() => void copy()}>
              {t.admin.users.copy}
            </Button>
          </div>
        </>
      ) : (
        <>
          <p className="m-0 text-base leading-snug">{t.admin.users.confirmText(person.fullName)}</p>
          <FormError message={reset.error ? errorText(reset.error, t) : undefined} />
          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" onClick={onClose} disabled={reset.isPending}>
              {t.orders.cancelClose}
            </Button>
            <Button
              variant="primary"
              busy={reset.isPending}
              disabled={reset.isPending}
              onClick={() => reset.mutate(person.id)}
            >
              {t.admin.users.confirm}
            </Button>
          </div>
        </>
      )}
    </Dialog>
  );
}

function UserCard({ person, onReset }: { person: AdminUser; onReset: (opener: HTMLButtonElement) => void }) {
  const t = useT();
  const id = useId();
  return (
    <article
      aria-labelledby={id}
      className="glass box-border flex flex-wrap items-center gap-3 rounded-[20px] p-4"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id={id} className="m-0 text-base leading-snug font-semibold">
            {person.fullName}
          </h2>
          <span
            className={`inline-flex h-6 items-center rounded-full px-2.5 text-[13px] font-semibold ${
              person.role === 'MASTER' ? 'bg-accent text-on-accent' : 'bg-brand-tint text-brand-ink'
            }`}
          >
            {t.admin.users.roles[person.role]}
          </span>
        </div>
        <a
          href={`tel:${person.phone}`}
          className="flex min-h-11 items-center gap-2 self-start text-base font-semibold text-brand-ink tabular-nums no-underline"
        >
          <PhoneIcon />
          {formatPhone(person.phone)}
        </a>
        <p className="m-0 text-sm text-muted">{t.admin.users.registered(formatDate(person.createdAt, t))}</p>
      </div>
      <button
        type="button"
        onClick={(event) => onReset(event.currentTarget)}
        className="press box-border flex h-11 items-center justify-center rounded-[14px] border-[1.5px] border-brand-ink bg-surface px-4 text-base font-semibold text-brand-ink"
      >
        {t.admin.users.newPassword}
      </button>
    </article>
  );
}

export default function AdminUsersPage() {
  const t = useT();
  const ids = useId();
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [target, setTarget] = useState<AdminUser | null>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const users = useAdminUsers(query);

  const search = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setQuery(text.trim());
  };

  return (
    <AdminScreen title={t.admin.users.title}>
      <BackLink to="/admin">{t.admin.back}</BackLink>
      <h1 className="m-0 font-display text-[26px] leading-tight font-bold tracking-tight">
        {t.admin.users.title}
      </h1>
      <form role="search" onSubmit={search} className="flex flex-col gap-1.5">
        <label
          htmlFor={`${ids}-q`}
          className="text-[11px] font-semibold tracking-[0.08em] text-brand-ink uppercase"
        >
          {t.admin.users.search}
        </label>
        <div className="flex gap-2">
          <input
            id={`${ids}-q`}
            type="search"
            value={text}
            onChange={(event) => setText(event.target.value)}
            autoComplete="off"
            enterKeyHint="search"
            className="box-border h-12 min-w-0 flex-1 rounded-[14px] border border-line-strong bg-surface px-4 font-sans text-base text-ink outline-none focus:border-brand-ink focus:ring-2 focus:ring-brand/30"
          />
          <Button type="submit" variant="primary" className="w-auto shrink-0">
            {t.admin.users.searchButton}
          </Button>
        </div>
      </form>
      {users.isPending ? (
        <Loading />
      ) : users.isError ? (
        <LoadError error={users.error} onRetry={() => users.refetch()} />
      ) : users.data.length === 0 ? (
        <p role="status" className="m-0 text-base text-muted">
          {t.admin.users.empty}
        </p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {users.data.map((person) => (
            <UserCard
              key={person.id}
              person={person}
              onReset={(opener) => {
                openerRef.current = opener;
                setTarget(person);
              }}
            />
          ))}
        </div>
      )}
      {target && (
        <PasswordDialog
          person={target}
          onClose={() => {
            setTarget(null);
            openerRef.current?.focus();
          }}
        />
      )}
    </AdminScreen>
  );
}
