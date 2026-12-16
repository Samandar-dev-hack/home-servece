import { useT } from '../i18n/LanguageProvider';

export function PageTitle({ children }: { children: string }) {
  const t = useT();
  return <title>{`${children} · ${t.common.appName}`}</title>;
}
