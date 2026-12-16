import { useId, useState, type InputHTMLAttributes, type Ref } from 'react';
import { useT } from '../i18n/LanguageProvider';

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'aria-describedby'> & {
  label: string;
  name: string;
  hint?: string;
  describedBy?: string;
  revealable?: boolean;
  ref?: Ref<HTMLInputElement>;
};

const floated =
  'peer-focus:top-[15px] peer-focus:text-[11px] peer-focus:font-semibold peer-focus:tracking-[0.08em] peer-focus:uppercase peer-focus:text-brand-ink peer-[:not(:placeholder-shown)]:top-[15px] peer-[:not(:placeholder-shown)]:text-[11px] peer-[:not(:placeholder-shown)]:font-semibold peer-[:not(:placeholder-shown)]:tracking-[0.08em] peer-[:not(:placeholder-shown)]:uppercase';

function EyeIcon({ crossed }: { crossed: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="3" />
      {crossed && <path d="M4 4l16 16" />}
    </svg>
  );
}

export function Field({ label, hint, describedBy, revealable = false, type, placeholder, ...input }: Props) {
  const t = useT();
  const id = useId();
  const hintId = `${id}-hint`;
  const [shown, setShown] = useState(false);
  const description = [describedBy, hint ? hintId : undefined].filter(Boolean).join(' ');
  return (
    <div className="flex flex-col gap-1.5">
      <div className="relative">
        <input
          id={id}
          type={revealable && shown ? 'text' : type}
          placeholder={placeholder ?? ' '}
          aria-describedby={description || undefined}
          className={`peer box-border h-14 w-full rounded-[14px] border border-line-strong bg-surface/75 px-4 pt-5 pb-1 text-base text-ink outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-transparent focus:border-brand-ink focus:ring-2 focus:ring-brand/30 focus:placeholder:text-muted ${revealable ? 'pr-12' : ''}`}
          {...input}
        />
        <label
          htmlFor={id}
          className={`pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-base text-muted transition-all duration-200 ${floated}`}
        >
          {label}
        </label>
        {revealable && (
          <button
            type="button"
            onClick={() => setShown((value) => !value)}
            aria-label={shown ? t.common.hidePassword : t.common.showPassword}
            aria-pressed={shown}
            className="absolute top-1/2 right-1.5 flex size-11 -translate-y-1/2 items-center justify-center rounded-[12px] border-0 bg-transparent text-muted"
          >
            <EyeIcon crossed={shown} />
          </button>
        )}
      </div>
      {hint ? (
        <p id={hintId} className="m-0 text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
