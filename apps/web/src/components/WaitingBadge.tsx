import { waitingText } from '../admin/format';
import { isWaitingLong, type AdminOrderSummary } from '../admin/hooks';
import { useT } from '../i18n/LanguageProvider';

export function WaitingBadge({ order }: { order: AdminOrderSummary }) {
  const t = useT();
  if (!isWaitingLong(order)) {
    return null;
  }
  return (
    <span className="inline-flex h-7 shrink-0 items-center rounded-full bg-error px-3 text-[13px] leading-none font-semibold whitespace-nowrap text-on-error">
      {waitingText(order.waitingMinutes ?? 0, t)}
    </span>
  );
}

export function UrgentBadge() {
  const t = useT();
  return (
    <span className="inline-flex h-7 shrink-0 items-center rounded-full bg-error/10 px-3 text-[13px] leading-none font-semibold whitespace-nowrap text-error">
      {t.orders.urgent}
    </span>
  );
}
