import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { errorText } from '../api/errors';
import { useLogin } from '../auth/hooks';
import { AuthLayout } from '../components/AuthLayout';
import { Button } from '../components/Button';
import { Field } from '../components/Field';
import { FormError } from '../components/FormError';
import { useT } from '../i18n/LanguageProvider';

export default function Login() {
  const t = useT();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();
  const login = useLogin();

  function submit(event: FormEvent) {
    event.preventDefault();
    if (login.isPending) {
      return;
    }
    login.mutate({ email, password }, { onSuccess: () => navigate('/') });
  }

  const message = login.error ? errorText(login.error, t) : undefined;

  return (
    <AuthLayout title={t.login.title}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field
          label={t.common.email}
          name="email"
          type="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={t.common.emailPlaceholder}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <Field
          label={t.common.password}
          name="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Link
          to="/parol-tiklash"
          className="-mt-2 flex min-h-11 items-center self-end text-sm font-semibold text-brand-ink"
        >
          {t.login.forgotPassword}
        </Link>
        <FormError message={message} />
        <Button variant="primary" type="submit" disabled={login.isPending}>
          {t.login.submit}
        </Button>
      </form>
      <Link
        to="/royxatdan-otish"
        className="flex min-h-11 items-center justify-center text-base font-semibold text-brand-ink"
      >
        {t.login.registerLink}
      </Link>
    </AuthLayout>
  );
}
