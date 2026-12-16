import { useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { errorText } from '../api/errors';
import { formatSeconds, useCountdown } from '../auth/countdown';
import { usePasswordReset, usePasswordStart } from '../auth/hooks';
import { homePathFor } from '../auth/home-path';
import { AuthLayout } from '../components/AuthLayout';
import { Button } from '../components/Button';
import { CodeStep, isDeadCode, waitSeconds } from '../components/CodeStep';
import { Field } from '../components/Field';
import { FormError } from '../components/FormError';
import { useT } from '../i18n/LanguageProvider';

export default function ResetPassword() {
  const t = useT();
  const [email, setEmail] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [returned, setReturned] = useState(false);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [resent, setResent] = useState(false);
  const codeInput = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const start = usePasswordStart();
  const reset = usePasswordReset();
  const countdown = useCountdown();
  const wait = useCountdown();

  function sendCode(event: FormEvent) {
    event.preventDefault();
    if (start.isPending || wait.secondsLeft > 0) {
      return;
    }
    setError(null);
    setResent(false);
    start.mutate(
      { email },
      {
        onSuccess: ({ resendIn }) => {
          countdown.start(resendIn);
          setCode('');
          setStep('code');
        },
        onError: (failure) => {
          setError(failure);
          const seconds = waitSeconds(failure);
          if (seconds !== undefined) {
            wait.start(seconds);
          }
        },
      },
    );
  }

  function resend() {
    if (start.isPending || reset.isPending) {
      return;
    }
    setError(null);
    setResent(false);
    start.mutate(
      { email },
      {
        onSuccess: ({ resendIn }) => {
          countdown.start(resendIn);
          setCode('');
          setResent(true);
          codeInput.current?.focus();
        },
        onError: (failure) => {
          setError(failure);
          const seconds = waitSeconds(failure);
          if (seconds !== undefined) {
            countdown.start(seconds);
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
    setResent(false);
    reset.mutate(
      { email, code, password },
      {
        onSuccess: ({ user }) => navigate(homePathFor(user.role), { replace: true }),
        onError: (failure) => {
          setError(failure);
          if (isDeadCode(failure)) {
            setCode('');
            codeInput.current?.focus();
          }
        },
      },
    );
  }

  function changeEmail() {
    setError(null);
    setResent(false);
    setCode('');
    setReturned(true);
    setStep('email');
  }

  if (step === 'code') {
    return (
      <AuthLayout title={t.reset.title}>
        <CodeStep
          email={email}
          code={code}
          onCodeChange={setCode}
          inputRef={codeInput}
          submitLabel={t.reset.submit}
          submitting={reset.isPending}
          error={error}
          notice={resent ? t.code.resent : undefined}
          secondsLeft={countdown.secondsLeft}
          resending={start.isPending}
          onSubmit={save}
          onResend={resend}
          onChangeEmail={changeEmail}
        >
          <Field
            label={t.reset.newPassword}
            name="password"
            type="password"
            autoComplete="new-password"
            hint={t.reset.passwordHint}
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
          label={t.common.email}
          name="email"
          type="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={t.common.emailPlaceholder}
          autoFocus={returned}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <FormError message={error ? errorText(error, t) : undefined} />
        <Button variant="primary" type="submit" disabled={start.isPending || wait.secondsLeft > 0}>
          {wait.secondsLeft > 0 ? t.code.sendIn(formatSeconds(wait.secondsLeft)) : t.code.send}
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
