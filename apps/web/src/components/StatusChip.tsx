import { useT } from '../i18n/LanguageProvider';
import type { OrderStatus } from '../orders/types';

const tones: Record<OrderStatus, string> = {
  NEW: 'bg-brand-tint text-brand-ink',
  ASSIGNED: 'bg-brand-tint text-brand-ink',
  ACCEPTED: 'bg-brand-tint text-brand-ink',
  ON_THE_WAY: 'bg-accent text-on-accent',
  IN_PROGRESS: 'bg-brand text-on-brand',
  DONE_BY_MASTER: 'bg-ok/15 text-ok',
  CONFIRMED: 'bg-ok text-on-ok',
  CANCELLED: 'bg-error/12 text-error',
};

export function StatusChip({ status, onBrand = false }: { status: OrderStatus; onBrand?: boolean }) {
  const t = useT();
  const tone = onBrand
    ? status === 'CANCELLED'
      ? 'bg-white text-[#b91c1c]'
      : 'bg-accent text-on-accent'
    : tones[status];
  return (
    <span
      className={`inline-flex h-7 shrink-0 items-center rounded-full px-3 text-[13px] leading-none font-semibold whitespace-nowrap ${tone}`}
    >
      {t.orders.status[status]}
    </span>
  );
}
