import { CategoryCards } from '../components/CategoryCards';
import { BackLink, CustomerScreen } from '../components/CustomerScreen';
import { WarningIcon } from '../components/icons';
import { useT } from '../i18n/LanguageProvider';

export default function UrgentPage() {
  const t = useT();
  return (
    <CustomerScreen title={t.urgent.title}>
      <BackLink to="/mijoz">{t.categories.back}</BackLink>
      <section className="sos-ring rise relative box-border flex flex-col gap-2 rounded-[24px] bg-gradient-to-br from-[#dc2626] to-[#a51616] p-5 text-white shadow-[0_18px_34px_-16px_rgb(220_38_38/0.85)]">
        <span className="flex size-12 items-center justify-center rounded-[14px] bg-white/20">
          <WarningIcon size={26} />
        </span>
        <h1 className="m-0 font-display text-[26px] leading-tight font-bold tracking-tight">
          {t.urgent.title}
        </h1>
        <p className="m-0 text-base leading-snug text-white">{t.urgent.note}</p>
      </section>
      <h2 className="m-0 font-display text-lg leading-snug font-semibold">{t.urgent.question}</h2>
      <CategoryCards urgent offset={1} />
      <p className="m-0 flex items-start gap-2.5 rounded-[18px] border border-error/30 bg-error/10 p-3.5 text-sm leading-snug font-medium text-error">
        <WarningIcon size={20} />
        {t.order.danger}
      </p>
    </CustomerScreen>
  );
}
