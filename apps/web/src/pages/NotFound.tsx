import { Link } from 'react-router';
import { PageTitle } from '../components/PageTitle';
import { useT } from '../i18n/LanguageProvider';

export default function NotFound() {
  const t = useT();
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[420px] flex-col items-start gap-4 bg-ground px-5 py-8 font-sans text-ink">
      <PageTitle>{t.notFound.title}</PageTitle>
      <h1 className="m-0 font-display text-[26px] font-bold leading-tight tracking-tight">
        {t.notFound.title}
      </h1>
      <Link to="/" className="flex min-h-11 items-center text-base font-semibold text-brand-ink">
        {t.notFound.home}
      </Link>
    </main>
  );
}
