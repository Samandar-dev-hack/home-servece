import type { ClipboardEvent, FormEvent, ReactNode } from 'react';
import { ApiError } from '../api/client';
import { errorText } from '../api/errors';
import { formatSeconds } from '../auth/countdown';
import { useT } from '../i18n/LanguageProvider';
import { Button } from './Button';
import { Field } from './Field';
import { FormError } from './FormError';

export const CODE_LENGTH = 6;

export function isDeadCode(error: unknown): boolean {
  return error instanceof ApiError && (error.code === 'CODE_EXPIRED' || error.code === 'CODE_ATTEMPTS');
}

function onlyDigits(value: string): string {
  return value.replace(/\D/g, '').slice(0, CODE_LENGTH);
}

type Props = {
  phone: string;
  code: string;
  onCodeChange: (code: string) => void;
  submitLabel: string;
  submitting: boolean;
  error: unknown;
  secondsLeft: number;
  resending: boolean;
  onSubmit: () => void;
  onResend: () => void;
  onChangeNumber: () => void;
  children?: ReactNode;
};

export function CodeStep({
  phone,
  code,
  onCodeChange,
  submitLabel,
  submitting,
  error,
  secondsLeft,
  resending,
  onSubmit,
  onResend,
  onChangeNumber,
  children,
}: Props) {
  const t = useT();
  const ready = code.length === CODE_LENGTH;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!ready || submitting) {
      return;
    }
    onSubmit();
  }

  function paste(event: ClipboardEvent<HTMLInputElement>) {
    const digits = onlyDigits(event.clipboardData.getData('text'));
    if (digits) {
      event.preventDefault();
      onCodeChange(digits);
    }
  }

  return (
    <>
      <p className="m-0 text-base text-muted">{t.code.sentTo(phone.trim().replace(/\s+/g, ' '))}</p>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field
          label={t.code.label}
          name="code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={CODE_LENGTH}
          autoFocus
          value={code}
          onChange={(event) => onCodeChange(onlyDigits(event.target.value))}
          onPaste={paste}
        />
        {children}
        <FormError message={error ? errorText(error, t) : undefined} />
        <Button variant="primary" type="submit" disabled={!ready || submitting}>
          {submitLabel}
        </Button>
      </form>
      <Button variant="outline" disabled={secondsLeft > 0 || resending} onClick={onResend}>
        {secondsLeft > 0 ? t.code.resendIn(formatSeconds(secondsLeft)) : t.code.resend}
      </Button>
      <button
        type="button"
        onClick={onChangeNumber}
        className="flex min-h-11 cursor-pointer items-center justify-center border-0 bg-transparent p-0 text-base font-semibold text-brand-ink"
      >
        {t.code.changeNumber}
      </button>
    </>
  );
}
