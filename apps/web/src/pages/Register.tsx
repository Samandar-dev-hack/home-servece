import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { ApiError } from '../api/client';
import { errorText } from '../api/errors';
import { useCountdown } from '../auth/countdown';
import { useRegisterStart, useRegisterVerify, type RegisterInput } from '../auth/hooks';
import { homePathFor } from '../auth/home-path';
import { AuthLayout } from '../components/AuthLayout';
import { Button } from '../components/Button';
import { CodeStep, isDeadCode } from '../components/CodeStep';
import { Field } from '../components/Field';
import { FormError } from '../components/FormError';
import { useT } from '../i18n/LanguageProvider';

type RegisterRole = RegisterInput['role'];

export default function Register() {
  const t = useT();
  const [role, setRole] = useState<RegisterRole>('CUSTOMER');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [step, setStep] = useState<'details' | 'code'>('details');
  const [returned, setReturned] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState<unknown>(null);
  const navigate = useNavigate();
  const start = useRegisterStart();
  const verify = useRegisterVerify();
  const countdown = useCountdown();

  function sendCode(event: FormEvent) {
    event.preventDefault();
    if (start.isPending) {
      return;
    }
    setError(null);
    start.mutate(
      { phone, password, fullName, role },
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
      { phone, password, fullName, role },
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

  function confirm() {
    if (verify.isPending) {
      return;
    }
    setError(null);
    verify.mutate(
      { phone, code },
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
    setStep('details');
  }

  if (step === 'code') {
    return (
      <AuthLayout title={t.code.title}>
        <CodeStep
          phone={phone}
          code={code}
          onCodeChange={setCode}
          submitLabel={t.code.submit}
          submitting={verify.isPending}
          error={error}
          secondsLeft={countdown.secondsLeft}
          resending={start.isPending}
          onSubmit={confirm}
          onResend={resend}
          onChangeNumber={changeNumber}
        />
      </AuthLayout>
    );
  }

  const message = error ? errorText(error, t) : undefined;

  const roles: { value: RegisterRole; label: string }[] = [
    { value: 'CUSTOMER', label: t.register.roleCustomer },
    { value: 'MASTER', label: t.register.roleMaster },
  ];

  return (
    <AuthLayout title={t.register.title}>
      <form onSubmit={sendCode} noValidate className="flex flex-col gap-4">
        <fieldset className="m-0 grid grid-cols-2 gap-3 border-0 p-0">
          <legend className="sr-only">{t.register.roleLegend}</legend>
          {roles.map((item) => (
            <label
              key={item.value}
              className="box-border flex min-h-12 min-w-0 cursor-pointer items-center gap-2 rounded-[14px] border border-line bg-surface px-3 py-2 text-sm leading-tight font-semibold has-[:checked]:border-brand-ink has-[:checked]:bg-ground"
            >
              <input
                type="radio"
                name="role"
                value={item.value}
                checked={role === item.value}
                onChange={() => setRole(item.value)}
                className="size-5 shrink-0 accent-brand"
              />
              {item.label}
            </label>
          ))}
        </fieldset>
        <Field
          label={t.register.fullName}
          name="fullName"
          type="text"
          autoComplete="name"
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
        />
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
        <Field
          label={t.common.password}
          name="password"
          type="password"
          autoComplete="new-password"
          hint={t.register.passwordHint}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <FormError message={message} />
        <Button variant="primary" type="submit" disabled={start.isPending}>
          {t.code.send}
        </Button>
      </form>
      <Link
        to="/kirish"
        className="flex min-h-11 items-center justify-center text-base font-semibold text-brand-ink"
      >
        {t.register.loginLink}
      </Link>
    </AuthLayout>
  );
}
