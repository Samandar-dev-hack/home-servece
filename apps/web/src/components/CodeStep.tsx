import { useId, type ClipboardEvent, type FormEvent, type ReactNode, type Ref } from 'react';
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

export function waitSeconds(error: unknown): number | undefined {
  return error instanceof ApiError && error.code === 'CODE_RESEND_WAIT' ? error.retryIn : undefined;
}

function onlyDigits(value: string): string {
  return value.replace(/\D/g, '').slice(0, CODE_LENGTH);
}

type Props = {
  phone: string;
  code: string;
  onCodeChange: (code: string) => void;
  inputRef: Ref<HTMLInputElement>;
  submitLabel: string;
  submitting: boolean;
  error: unknown;
  notice?: string;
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
  inputRef,
  submitLabel,
  submitting,
  error,
  notice,
  secondsLeft,
  resending,
  onSubmit,
  onResend,
  onChangeNumber,
  children,
}: Props) {
  const t = useT();
  const sentToId = useId();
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
      <p id={sentToId} className="m-0 text-base text-muted">
        {t.code.sentTo(phone.trim().replace(/\s+/g, ' '))}
      </p>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field
          ref={inputRef}
          label={t.code.label}
          name="code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={CODE_LENGTH}
          autoFocus
          describedBy={sentToId}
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
      <div className="flex flex-col">
        <Button variant="outline" disabled={secondsLeft > 0 || resending || submitting} onClick={onResend}>
          {secondsLeft > 0 ? t.code.resendIn(formatSeconds(secondsLeft)) : t.code.resend}
        </Button>
        <p role="status" className="m-0 pt-2 text-center text-sm font-medium text-muted empty:pt-0">
          {notice}
        </p>
      </div>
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
