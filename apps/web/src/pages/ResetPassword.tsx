import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { ApiError } from '../api/client';
import { errorText } from '../api/errors';
import { useCountdown } from '../auth/countdown';
import { usePasswordReset, usePasswordStart } from '../auth/hooks';
import { homePathFor } from '../auth/home-path';
import { AuthLayout } from '../components/AuthLayout';
import { Button } from '../components/Button';
import { CodeStep, isDeadCode } from '../components/CodeStep';
import { Field } from '../components/Field';
import { FormError } from '../components/FormError';
import { useT } from '../i18n/LanguageProvider';

export default function ResetPassword() {
  const t = useT();
  const [phone, setPhone] = useState('');
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [returned, setReturned] = useState(false);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<unknown>(null);
  const navigate = useNavigate();
  const start = usePasswordStart();
  const reset = usePasswordReset();
  const countdown = useCountdown();

  function sendCode(event: FormEvent) {
    event.preventDefault();
    if (start.isPending) {
      return;
    }
    setError(null);
    start.mutate(
      { phone },
      {
        onSuccess: ({ resendIn }) => {
          countdown.start(resendIn);
          setCode('');
          setStep('code');
        },
        onError: setError,
      },
    );
  }

  function resend() {
    if (start.isPending) {
      return;
    }
    setError(null);
    start.mutate(
      { phone },
      {
        onSuccess: ({ resendIn }) => {
          countdown.start(resendIn);
          setCode('');
        },
        onError: (failure) => {
          setError(failure);
          if (failure instanceof ApiError && failure.retryIn !== undefined) {
            countdown.start(failure.retryIn);
          }
        },
      },
    );
  }

  function save() {
    if (reset.isPending) {
      return;
    }
    setError(null);
    reset.mutate(
      { phone, code, password },
      {
        onSuccess: ({ user }) => navigate(homePathFor(user.role), { replace: true }),
        onError: (failure) => {
          setError(failure);
          if (isDeadCode(failure)) {
            setCode('');
          }
        },
      },
    );
  }

  function changeNumber() {
    setError(null);
    setCode('');
    setReturned(true);
    setStep('phone');
  }

  if (step === 'code') {
    return (
      <AuthLayout title={t.reset.title}>
        <CodeStep
          phone={phone}
          code={code}
          onCodeChange={setCode}
          submitLabel={t.reset.submit}
          submitting={reset.isPending}
          error={error}
          secondsLeft={countdown.secondsLeft}
          resending={start.isPending}
          onSubmit={save}
          onResend={resend}
          onChangeNumber={changeNumber}
        >
          <Field
            label={t.reset.newPassword}
            name="password"
            type="password"
            autoComplete="new-password"
            hint={t.register.passwordHint}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </CodeStep>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title={t.reset.title}>
      <form onSubmit={sendCode} noValidate className="flex flex-col gap-4">
        <Field
          label={t.common.phone}
          name="phone"
          type="tel"
          autoComplete="tel"
          placeholder={t.common.phonePlaceholder}
          autoFocus={returned}
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
        />
        <FormError message={error ? errorText(error, t) : undefined} />
        <Button variant="primary" type="submit" disabled={start.isPending}>
          {t.code.send}
        </Button>
      </form>
      <Link
        to="/kirish"
        className="flex min-h-11 items-center justify-center text-base font-semibold text-brand-ink"
      >
        {t.login.title}
      </Link>
    </AuthLayout>
  );
}
