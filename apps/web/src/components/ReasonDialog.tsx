import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { errorText } from '../api/errors';
import { useT } from '../i18n/LanguageProvider';
import { Button } from './Button';
import { FormError } from './FormError';

const MIN_REASON = 3;
const MAX_REASON = 300;

function focusables(root: HTMLElement): HTMLElement[] {
  return Array.from(
    root.querySelectorAll<HTMLElement>(
      'button:not([disabled]), textarea:not([disabled]), a[href], input:not([disabled])',
    ),
  );
}

export function ReasonDialog({
  title,
  label,
  confirmLabel,
  closeLabel,
  requiredText,
  pending,
  error,
  onSubmit,
  onClose,
}: {
  title: string;
  label: string;
  confirmLabel: string;
  closeLabel: string;
  requiredText: string;
  pending: boolean;
  error: unknown;
  onSubmit: (reason: string) => void;
  onClose: () => void;
}) {
  const t = useT();
  const ids = useId();
  const [reason, setReason] = useState('');
  const [tooShort, setTooShort] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const reasonRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    reasonRef.current?.focus();
  }, []);

  useEffect(() => {
    const overlay = overlayRef.current;
    const hidden = Array.from(document.body.children).filter(
      (element) => element !== overlay && !element.hasAttribute('inert'),
    );
    hidden.forEach((element) => element.setAttribute('inert', ''));
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      hidden.forEach((element) => element.removeAttribute('inert'));
      document.body.style.overflow = overflow;
    };
  }, []);

  const close = () => {
    if (!pending) {
      onClose();
    }
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      close();
      return;
    }
    if (event.key !== 'Tab' || !dialogRef.current) {
      return;
    }
    const items = focusables(dialogRef.current);
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  };

  const submit = () => {
    if (pending) {
      return;
    }
    const text = reason.trim();
    if (text.length < MIN_REASON) {
      setTooShort(true);
      reasonRef.current?.focus();
      return;
    }
    setTooShort(false);
    onSubmit(text);
  };

  const message = tooShort ? requiredText : error ? errorText(error, t) : undefined;
  const errorId = `${ids}-error`;

  return createPortal(
    <div
      ref={overlayRef}
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#0b1b3f]/45 p-3 font-sans text-ink"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          close();
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${ids}-title`}
        onKeyDown={onKeyDown}
        className="rise box-border flex w-full max-w-[420px] flex-col gap-4 rounded-[26px] border border-line bg-surface p-5 shadow-2xl"
      >
        <h2 id={`${ids}-title`} className="m-0 font-display text-xl leading-snug font-semibold">
          {title}
        </h2>
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={`${ids}-reason`}
            className="text-[11px] font-semibold tracking-[0.08em] text-brand-ink uppercase"
          >
            {label}
          </label>
          <textarea
            ref={reasonRef}
            id={`${ids}-reason`}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            rows={3}
            maxLength={MAX_REASON}
            aria-invalid={tooShort || undefined}
            aria-describedby={message ? errorId : undefined}
            className="box-border w-full resize-none rounded-[14px] border border-line-strong bg-surface px-4 py-3 font-sans text-base text-ink outline-none focus:border-brand-ink focus:ring-2 focus:ring-brand/30"
          />
        </div>
        <FormError id={errorId} message={message} />
        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" onClick={close} disabled={pending}>
            {closeLabel}
          </Button>
          <button
            type="button"
            onClick={submit}
            disabled={pending}
            className="press box-border flex h-12 w-full items-center justify-center gap-2 rounded-[14px] border-0 bg-[#dc2626] px-4 text-base font-semibold text-white disabled:opacity-70"
          >
            {pending && (
              <span
                aria-hidden="true"
                className="size-[18px] shrink-0 animate-spin rounded-full border-[2.5px] border-current border-t-transparent"
              />
            )}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
