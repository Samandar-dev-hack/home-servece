import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { errorText } from '../api/errors';
import { useRegister, type RegisterInput } from '../auth/hooks';
import { clearWelcome, markWelcome } from '../auth/welcome';
import { AuthLayout } from '../components/AuthLayout';
import { Button } from '../components/Button';
import { Field } from '../components/Field';
import { FormError } from '../components/FormError';
import { PasswordStrength } from '../components/PasswordStrength';
import { useT } from '../i18n/LanguageProvider';

type RegisterRole = RegisterInput['role'];

export default function Register() {
  const t = useT();
  const [role, setRole] = useState<RegisterRole>('CUSTOMER');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();
  const register = useRegister();

  function submit(event: FormEvent) {
    event.preventDefault();
    if (register.isPending) {
      return;
    }
    markWelcome();
    register.mutate(
      { phone, password, fullName, role },
      { onSuccess: () => navigate('/salom', { replace: true }), onError: clearWelcome },
    );
  }

  const message = register.error ? errorText(register.error, t) : undefined;

  const roles: { value: RegisterRole; label: string }[] = [
    { value: 'CUSTOMER', label: t.register.roleCustomer },
    { value: 'MASTER', label: t.register.roleMaster },
  ];

  return (
    <AuthLayout title={t.register.title}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <fieldset className="m-0 grid grid-cols-2 gap-3 border-0 p-0">
          <legend className="sr-only">{t.register.roleLegend}</legend>
          {roles.map((item) => (
            <label
              key={item.value}
              className="box-border flex min-h-12 min-w-0 cursor-pointer items-center gap-2 press rounded-[14px] border border-line bg-surface/75 px-3 py-2 text-sm leading-tight font-semibold has-[:checked]:border-brand-ink has-[:checked]:bg-ground"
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
        <PasswordStrength password={password} />
        <FormError message={message} />
        <Button variant="primary" type="submit" disabled={register.isPending}>
          {t.register.submit}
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
