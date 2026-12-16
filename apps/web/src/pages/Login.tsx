import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { errorText } from '../api/errors';
import { useLogin } from '../auth/hooks';
import { clearWelcome, markWelcome } from '../auth/welcome';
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
    markWelcome();
    login.mutate(
      { phone, password },
      { onSuccess: () => navigate('/salom', { replace: true }), onError: clearWelcome },
    );
  }

  const message = login.error ? errorText(login.error, t) : undefined;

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
        className="flex min-h-11 items-center justify-center text-base font-semibold text-brand-ink"
      >
        {t.login.registerLink}
      </Link>
    </AuthLayout>
  );
}
