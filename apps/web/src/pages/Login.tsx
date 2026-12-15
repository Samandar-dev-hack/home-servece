import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { ApiError } from '../api/client';
import { useLogin } from '../auth/hooks';
import { AuthLayout } from '../components/AuthLayout';
import { Button } from '../components/Button';
import { Field } from '../components/Field';
import { FormError } from '../components/FormError';
import { useT } from '../i18n/LanguageProvider';

export default function Login() {
  const t = useT();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();
  const login = useLogin();

  function submit(event: FormEvent) {
    event.preventDefault();
    if (login.isPending) {
      return;
    }
    login.mutate({ phone, password }, { onSuccess: () => navigate('/') });
  }

  const message = login.error
    ? login.error instanceof ApiError
      ? login.error.message
      : t.errors.unknown
    : undefined;

  return (
    <AuthLayout title={t.login.title}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field
          label={t.common.phone}
          name="phone"
          type="tel"
          autoComplete="tel"
          placeholder={t.common.phonePlaceholder}
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
        />
        <Field
          label={t.common.password}
          name="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <FormError message={message} />
        <Button variant="primary" type="submit" disabled={login.isPending}>
          {t.login.submit}
        </Button>
      </form>
      <Link
        to="/royxatdan-otish"
        className="flex min-h-11 items-center justify-center text-base font-semibold text-brand"
      >
        {t.login.registerLink}
      </Link>
    </AuthLayout>
  );
}
