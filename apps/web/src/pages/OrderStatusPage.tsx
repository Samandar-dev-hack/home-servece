import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useParams } from 'react-router';
import { ApiError } from '../api/client';
import { errorText } from '../api/errors';
import { isServiceKey, useDistricts } from '../catalog/hooks';
import { Button } from '../components/Button';
import { CategoryIcon } from '../components/CategoryIcon';
import { BackLink, CustomerScreen } from '../components/CustomerScreen';
import { FormError } from '../components/FormError';
import { CheckIcon, CloseIcon, MapIcon, PhoneIcon, TruckIcon, WarningIcon } from '../components/icons';
import { PriceBreakdown } from '../components/PriceBreakdown';
import { LoadError, Loading } from '../components/QueryState';
import { StatusChip } from '../components/StatusChip';
import { useT } from '../i18n/LanguageProvider';
import { districtName, formatDate, formatTime, initialsOf, mapLink } from '../orders/format';
import { useCancelOrder, useOrder } from '../orders/hooks';
import type { OrderDetail, OrderStatus } from '../orders/types';

const flow: OrderStatus[] = [
  'NEW',
  'ASSIGNED',
  'ACCEPTED',
  'ON_THE_WAY',
  'IN_PROGRESS',
  'DONE_BY_MASTER',
  'CONFIRMED',
];

const MIN_REASON = 3;
const MAX_REASON = 300;

type Step = { status: OrderStatus; state: 'done' | 'now' | 'next' | 'cancelled'; time: string };

function timelineOf(order: OrderDetail): Step[] {
  const timeOf = (status: OrderStatus) => {
    const event = [...order.events].reverse().find((item) => item.status === status);
    return event ? formatTime(event.createdAt) : '';
  };
  if (order.status === 'CANCELLED') {
    const reached = new Set(order.events.map((event) => event.status));
    return [
      ...flow
        .filter((status) => reached.has(status))
        .map((status): Step => ({ status, state: 'done', time: timeOf(status) })),
      { status: 'CANCELLED', state: 'cancelled', time: timeOf('CANCELLED') },
    ];
  }
  const current = flow.indexOf(order.status);
  return flow.map((status, index): Step => {
    const done = index < current || order.status === 'CONFIRMED';
    const now = index === current && !done;
    return { status, state: done ? 'done' : now ? 'now' : 'next', time: done || now ? timeOf(status) : '' };
  });
}

function Timeline({ order }: { order: OrderDetail }) {
  const t = useT();
  const id = useId();
  const steps = timelineOf(order);
  return (
    <section className="glass box-border flex flex-col gap-3 rounded-[22px] p-4">
      <h2 id={id} className="m-0 text-base font-semibold">
        {t.orders.history}
      </h2>
      <ol aria-labelledby={id} className="m-0 flex list-none flex-col p-0">
        {steps.map((step, index) => {
          const last = index === steps.length - 1;
          const marker =
            step.state === 'done'
              ? 'bg-ok text-white'
              : step.state === 'now'
                ? 'step-now bg-brand text-on-brand'
                : step.state === 'cancelled'
                  ? 'bg-error text-white'
                  : 'border-2 border-line bg-surface';
          return (
            <li
              key={step.status}
              aria-current={step.state === 'now' || step.state === 'cancelled' ? 'step' : undefined}
              className="flex gap-3.5"
            >
              <span aria-hidden="true" className="flex w-6 shrink-0 flex-col items-center">
                <span
                  className={`box-border flex size-6 shrink-0 items-center justify-center rounded-full ${marker}`}
                >
                  {step.state === 'done' && <CheckIcon size={13} />}
                  {step.state === 'now' && <span className="size-2 rounded-full bg-on-brand" />}
                  {step.state === 'cancelled' && <CloseIcon size={12} />}
                </span>
                {!last && (
                  <span
                    className={`min-h-5 w-0.5 flex-1 transition-colors duration-500 ${
                      step.state === 'done' ? 'bg-ok' : 'bg-line'
                    }`}
                  />
                )}
              </span>
              <span
                className={`flex min-w-0 flex-1 items-start justify-between gap-2 pt-0.5 ${last ? '' : 'pb-4'}`}
              >
                <span
                  className={`text-[15px] leading-snug ${
                    step.state === 'now'
                      ? 'font-bold text-brand-ink'
                      : step.state === 'cancelled'
                        ? 'font-bold text-error'
                        : step.state === 'done'
                          ? 'font-medium text-ink'
                          : 'font-medium text-muted'
                  }`}
                >
                  {t.orders.status[step.status]}
                  {step.state === 'done' && <span className="sr-only">{`, ${t.order.stepDone}`}</span>}
                </span>
                {step.time && <span className="shrink-0 text-sm text-muted tabular-nums">{step.time}</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function EtaCard({ minutes, setAt }: { minutes: number; setAt: string | null }) {
  const t = useT();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(timer);
  }, []);
  const start = setAt ? new Date(setAt).getTime() : now;
  const elapsed = Math.max(0, (now - start) / 60_000);
  const left = Math.max(0, Math.ceil(minutes - elapsed));
  const progress = minutes > 0 ? Math.min(1, elapsed / minutes) : 1;
  return (
    <section
      role="status"
      aria-label={t.orders.etaLabel}
      className="rise box-border flex flex-col gap-3 rounded-[22px] bg-gradient-to-br from-[#2f66ff] to-[#1240d6] p-4 text-on-brand shadow-[0_18px_34px_-16px_rgb(26_86_255/0.9)]"
    >
      <p className="m-0 text-sm text-on-brand/85">{t.orders.etaLabel}</p>
      <p className="m-0 font-display text-[28px] leading-none font-bold tracking-tight">
        {left > 0 ? t.orders.eta(String(left)) : t.orders.arriving}
      </p>
      <div aria-hidden="true" className="road mx-[17px] my-3">
        <span className="road-fill" style={{ width: `${progress * 100}%` }} />
        <span className="road-truck" style={{ left: `${progress * 100}%` }}>
          <TruckIcon size={20} />
        </span>
      </div>
    </section>
  );
}

function MasterCard({ order }: { order: OrderDetail }) {
  const t = useT();
  if (!order.master) {
    return null;
  }
  return (
    <section className="glass box-border flex flex-col gap-3.5 rounded-[22px] p-4">
      <div className="flex items-center gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand font-display text-[17px] font-semibold text-on-brand">
          {initialsOf(order.master.fullName)}
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="m-0 text-base leading-snug font-semibold">{order.master.fullName}</p>
          <p className="m-0 text-sm text-muted">
            {t.orders.master} · {t.categories.titles[order.category]}
          </p>
        </div>
      </div>
      {order.master.phone && (
        <a
          href={`tel:${order.master.phone}`}
          className="press sheen relative box-border flex h-12 items-center justify-center gap-2 overflow-hidden rounded-[14px] bg-accent px-5 text-base font-semibold text-on-accent no-underline shadow-[0_10px_24px_-12px_rgb(199_154_0/0.8)]"
        >
          <PhoneIcon />
          {t.orders.call}
        </a>
      )}
    </section>
  );
}

function focusables(root: HTMLElement): HTMLElement[] {
  return Array.from(
    root.querySelectorAll<HTMLElement>(
      'button:not([disabled]), textarea:not([disabled]), a[href], input:not([disabled])',
    ),
  );
}

function CancelDialog({
  orderId,
  onClose,
  onDone,
}: {
  orderId: number;
  onClose: () => void;
  onDone: () => void;
}) {
  const t = useT();
  const ids = useId();
  const cancel = useCancelOrder(orderId);
  const [reason, setReason] = useState('');
  const [tooShort, setTooShort] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const reasonRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    reasonRef.current?.focus();
  }, []);

  const close = () => {
    if (!cancel.isPending) {
      onClose();
    }
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      close();
      return;
    }
    if (event.key !== 'Tab' || !dialogRef.current) {
      return;
    }
    const items = focusables(dialogRef.current);
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  };

  const submit = () => {
    if (cancel.isPending) {
      return;
    }
    const text = reason.trim();
    if (text.length < MIN_REASON) {
      setTooShort(true);
      reasonRef.current?.focus();
      return;
    }
    setTooShort(false);
    cancel.mutate(text, { onSuccess: onDone });
  };

  const message = tooShort
    ? t.errors.CANCEL_REASON_REQUIRED
    : cancel.error
      ? errorText(cancel.error, t)
      : undefined;

  return createPortal(
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#0b1b3f]/45 p-3 font-sans text-ink"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          close();
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${ids}-title`}
        onKeyDown={onKeyDown}
        className="rise box-border flex w-full max-w-[420px] flex-col gap-4 rounded-[26px] border border-line bg-surface p-5 shadow-2xl"
      >
        <h2 id={`${ids}-title`} className="m-0 font-display text-xl leading-snug font-semibold">
          {t.orders.cancelTitle}
        </h2>
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={`${ids}-reason`}
            className="text-[11px] font-semibold tracking-[0.08em] text-brand-ink uppercase"
          >
            {t.orders.cancelReason}
          </label>
          <textarea
            ref={reasonRef}
            id={`${ids}-reason`}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            rows={3}
            maxLength={MAX_REASON}
            aria-invalid={tooShort || undefined}
            className="box-border w-full resize-none rounded-[14px] border border-line bg-surface px-4 py-3 font-sans text-base text-ink outline-none focus:border-brand-ink focus:ring-2 focus:ring-brand/30"
          />
        </div>
        <FormError message={message} />
        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" onClick={close} disabled={cancel.isPending}>
            {t.orders.cancelClose}
          </Button>
          <button
            type="button"
            onClick={submit}
            disabled={cancel.isPending}
            className="press box-border flex h-12 w-full items-center justify-center gap-2 rounded-[14px] border-0 bg-[#dc2626] px-4 text-base font-semibold text-white disabled:opacity-70"
          >
            {cancel.isPending && (
              <span
                aria-hidden="true"
                className="size-[18px] shrink-0 animate-spin rounded-full border-[2.5px] border-current border-t-transparent"
              />
            )}
            {t.orders.cancelConfirm}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

type ArrivalState = { created?: boolean; photosFailed?: boolean } | null;

export default function OrderStatusPage() {
  const t = useT();
  const { id } = useParams();
  const orderId = Number(id);
  const order = useOrder(orderId);
  const districts = useDistricts();
  const location = useLocation();
  const arrival = location.state as ArrivalState;
  const [cancelOpen, setCancelOpen] = useState(false);
  const openerRef = useRef<HTMLButtonElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const back = <BackLink to="/mijoz/buyurtmalar">{t.orders.title}</BackLink>;

  const notFound =
    !Number.isInteger(orderId) ||
    orderId <= 0 ||
    (order.error instanceof ApiError && (order.error.status === 404 || order.error.status === 403));

  if (notFound) {
    return (
      <CustomerScreen>
        {back}
        <p className="m-0 font-display text-xl font-semibold">{t.orders.notFound}</p>
      </CustomerScreen>
    );
  }
  if (order.isPending) {
    return (
      <CustomerScreen>
        {back}
        <Loading />
      </CustomerScreen>
    );
  }
  if (order.isError && !order.data) {
    return (
      <CustomerScreen>
        {back}
        <LoadError error={order.error} onRetry={() => order.refetch()} />
      </CustomerScreen>
    );
  }

  const data = order.data;
  const place = [districtName(data.districtId, districts.data, t), data.addressText]
    .filter(Boolean)
    .join(', ');
  const cannotCancelNote = !data.canCancel && (data.status === 'ON_THE_WAY' || data.status === 'IN_PROGRESS');

  return (
    <CustomerScreen>
      {back}
      <div className="flex flex-col gap-1">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="m-0 font-display text-[24px] leading-tight font-bold tracking-tight outline-none"
        >
          {t.orders.number(String(data.id))}
        </h1>
        <p className="m-0 text-sm text-muted">{formatDate(data.createdAt)}</p>
      </div>

      {arrival?.created && (
        <div role="status" className="pop flex flex-col gap-1 rounded-[18px] bg-ok/12 p-3.5 text-ok">
          <p className="m-0 flex items-center gap-2 text-base font-semibold">
            <CheckIcon size={18} />
            {t.orders.created}
          </p>
          {arrival.photosFailed && <p className="m-0 text-sm text-ink">{t.orders.photosFailed}</p>}
        </div>
      )}

      <section className="rise box-border flex flex-col gap-3 rounded-[22px] bg-gradient-to-br from-[#2f66ff] to-[#1240d6] p-5 text-on-brand shadow-[0_18px_34px_-16px_rgb(26_86_255/0.9)]">
        <div className="flex items-center gap-3">
          <span
            className={`flex size-11 shrink-0 items-center justify-center rounded-[13px] ${
              data.category === 'elektr' ? 'bg-accent text-on-accent' : 'bg-white/20 text-on-brand'
            }`}
          >
            <CategoryIcon slug={data.category} size={22} />
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="m-0 text-sm text-on-brand/85">{t.categories.titles[data.category]}</p>
            <p className="m-0 font-display text-xl leading-snug font-semibold">
              {isServiceKey(data.serviceKey) ? t.categories.services[data.serviceKey] : data.serviceKey}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusChip status={data.status} onBrand />
          {data.urgent && (
            <span className="inline-flex h-7 items-center rounded-full bg-[#dc2626] px-3 text-[13px] font-semibold text-white">
              {t.orders.urgent}
            </span>
          )}
        </div>
        {data.status === 'NEW' && <p className="m-0 text-sm text-on-brand/90">{t.orders.searching}</p>}
      </section>

      {data.status === 'ON_THE_WAY' && data.etaMinutes !== null && (
        <EtaCard minutes={data.etaMinutes} setAt={data.etaSetAt} />
      )}

      {data.status === 'CANCELLED' && data.cancelReason && (
        <p className="m-0 flex items-start gap-2.5 rounded-[18px] border border-error/30 bg-error/10 p-3.5 text-sm leading-snug font-medium text-error">
          <WarningIcon size={20} />
          {t.orders.cancelledReason(data.cancelReason)}
        </p>
      )}

      <Timeline order={data} />
      <MasterCard order={data} />
      <PriceBreakdown
        price={{ kind: data.priceKind, base: data.baseAmount, surcharge: data.surcharge, total: data.total }}
        title={t.orders.price}
      />

      <section className="glass box-border flex flex-col gap-3 rounded-[22px] p-4">
        <dl className="m-0 flex flex-col gap-3">
          <div className="flex flex-col gap-0.5">
            <dt className="text-sm text-muted">{t.orders.address}</dt>
            <dd className="m-0 flex flex-col items-start gap-1 text-base">
              {place}
              {data.latitude !== null && data.longitude !== null && (
                <a
                  href={mapLink(data.latitude, data.longitude)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-11 items-center gap-1.5 text-[15px] font-semibold text-brand-ink underline underline-offset-4"
                >
                  <MapIcon />
                  {t.orders.openMap}
                </a>
              )}
            </dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-sm text-muted">{t.orders.time}</dt>
            <dd className="m-0 text-base">{t.order.slots[data.timeSlot]}</dd>
          </div>
          {data.description && (
            <div className="flex flex-col gap-0.5">
              <dt className="text-sm text-muted">{t.orders.description}</dt>
              <dd className="m-0 text-base break-words whitespace-pre-line">{data.description}</dd>
            </div>
          )}
        </dl>
        {data.photos.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="m-0 text-sm text-muted">{t.orders.photos}</p>
            <ul className="m-0 grid list-none grid-cols-3 gap-2 p-0">
              {data.photos.map((photo, index) => (
                <li key={photo.id} className="aspect-square overflow-hidden rounded-[14px] bg-brand-tint">
                  <img
                    src={`/api/orders/${data.id}/photos/${photo.id}`}
                    alt={t.order.photoAlt(String(index + 1))}
                    loading="lazy"
                    className="size-full object-cover"
                  />
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {data.canCancel && (
        <button
          ref={openerRef}
          type="button"
          onClick={() => setCancelOpen(true)}
          className="min-h-11 self-center border-0 bg-transparent px-3 font-sans text-[15px] font-medium text-muted underline underline-offset-4"
        >
          {t.orders.cancel}
        </button>
      )}
      {cannotCancelNote && (
        <p className="m-0 text-center text-sm leading-snug text-muted">{t.orders.cancelLocked}</p>
      )}

      {cancelOpen && (
        <CancelDialog
          orderId={data.id}
          onClose={() => {
            setCancelOpen(false);
            openerRef.current?.focus();
          }}
          onDone={() => {
            setCancelOpen(false);
            headingRef.current?.focus();
          }}
        />
      )}
    </CustomerScreen>
  );
}
