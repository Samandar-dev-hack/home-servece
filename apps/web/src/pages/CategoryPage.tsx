import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { categories } from '../catalog/categories';
import { AppHeader } from '../components/AppHeader';
import { useT } from '../i18n/LanguageProvider';
import NotFound from './NotFound';

export default function CategoryPage() {
  const t = useT();
  const { slug } = useParams();
  const [picked, setPicked] = useState(false);
  const category = categories.find((c) => c.slug === slug);
  if (!category) {
    return <NotFound />;
  }
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[420px] flex-col gap-5 bg-ground px-5 py-5 font-sans text-ink">
      <AppHeader />
      <Link to="/mijoz" className="flex min-h-11 items-center self-start text-base font-semibold text-brand-ink">
        {t.categories.back}
      </Link>
      <h1 className="m-0 font-display text-[26px] font-bold leading-tight tracking-tight">
        {t.categories.titles[category.titleKey]}
      </h1>
      <ul className="m-0 box-border flex list-none flex-col overflow-hidden rounded-[18px] border border-line bg-surface p-0">
        {category.services.map((key) => (
          <li key={key} className="border-b border-line last:border-b-0">
            <button
              type="button"
              onClick={() => setPicked(true)}
              className="box-border flex min-h-12 w-full items-center border-0 bg-transparent px-4 py-3 text-left text-base font-medium text-ink"
            >
              {t.categories.services[key]}
            </button>
          </li>
        ))}
      </ul>
      <div role="status">
        {picked && <p className="m-0 text-sm leading-snug text-muted">{t.categories.comingSoon}</p>}
      </div>
    </main>
  );
}
