import { useEffect, useId, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ADDRESS_LIMIT, useAddresses } from '../addresses/hooks';
import { errorText } from '../api/errors';
import { formatAmount } from '../catalog/categories';
import { isServiceKey, useCatalog, useDistricts, type CatalogService } from '../catalog/hooks';
import { quote } from '../catalog/pricing';
import {
  AddressFields,
  addressProblem,
  emptyAddress,
  toNewAddress,
  type AddressDraft,
  type AddressProblem,
} from '../components/AddressFields';
import { Button } from '../components/Button';
import { CategoryIcon } from '../components/CategoryIcon';
import { BackLink, CustomerScreen } from '../components/CustomerScreen';
import { FormError } from '../components/FormError';
import { CameraIcon, CheckIcon, CloseIcon, WarningIcon } from '../components/icons';
import { PriceBreakdown } from '../components/PriceBreakdown';
import { LoadError, Loading } from '../components/QueryState';
import { useT } from '../i18n/LanguageProvider';
import { addressLine } from '../orders/format';
import { newClientKey, useCreateOrder } from '../orders/hooks';
import { timeSlots, type CreateOrderInput, type TimeSlot } from '../orders/types';

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const MAX_PHOTOS = 3;
const MIN_ON_SITE_DESCRIPTION = 10;
const MAX_DESCRIPTION = 1000;

type Photo = { id: number; file: File; url: string };

type PhotoProblem = 'PHOTO_INVALID' | 'PHOTO_LIMIT' | 'tooBig';

function previewUrl(file: File): string {
  return typeof URL.createObjectURL === 'function' ? URL.createObjectURL(file) : '';
}

function revoke(url: string): void {
  if (url && typeof URL.revokeObjectURL === 'function') {
    URL.revokeObjectURL(url);
  }
}

function Steps({ step }: { step: 2 | 3 }) {
  const t = useT();
  const labels = [t.order.steps.service, t.order.steps.problem, t.order.steps.place];
  return (
    <ol aria-label={t.order.steps.label} className="m-0 flex list-none gap-2 p-0">
      {labels.map((label, index) => {
        const number = index + 1;
        const done = number < step;
        const current = number === step;
        return (
          <li
            key={label}
            aria-current={current ? 'step' : undefined}
            className="flex min-w-0 flex-1 flex-col gap-1.5"
          >
            <span
              aria-hidden="true"
              className={`h-1.5 rounded-full transition-colors duration-500 ${
                done ? 'bg-ok' : current ? 'bg-brand' : 'bg-line'
              }`}
            />
            <span
              className={`flex items-center gap-1 text-xs leading-tight font-semibold ${
                done ? 'text-ok' : current ? 'text-brand-ink' : 'text-muted'
              }`}
            >
              {done ? <CheckIcon size={12} /> : <span aria-hidden="true">{number}.</span>}
              <span className="min-w-0">{label}</span>
              {done && <span className="sr-only">{`, ${t.order.stepDone}`}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`glass box-border flex flex-col gap-3 rounded-[22px] p-4 ${className}`}>{children}</div>
  );
}

export default function OrderPage() {
  const t = useT();
  const [params] = useSearchParams();
  const catalog = useCatalog();
  const key = params.get('xizmat') ?? '';
  if (catalog.isPending) {
    return (
      <CustomerScreen tabs={false}>
        <Loading />
      </CustomerScreen>
    );
  }
  if (catalog.isError) {
    return (
      <CustomerScreen tabs={false}>
        <LoadError error={catalog.error} onRetry={() => catalog.refetch()} />
      </CustomerScreen>
    );
  }
  const service = catalog.data.find((item) => item.key === key && isServiceKey(item.key));
  if (!service) {
    return (
      <CustomerScreen>
        <FormError message={t.errors.SERVICE_INVALID} />
        <Link
          to="/mijoz"
          className="flex min-h-11 items-center self-start text-base font-semibold text-brand-ink"
        >
          {t.notFound.home}
        </Link>
      </CustomerScreen>
    );
  }
  return <OrderForm key={service.key} service={service} initialUrgent={params.get('shoshilinch') === '1'} />;
}

function OrderForm({ service, initialUrgent }: { service: CatalogService; initialUrgent: boolean }) {
  const t = useT();
  const navigate = useNavigate();
  const ids = useId();
  const [clientKey] = useState(newClientKey);
  const [step, setStep] = useState<2 | 3>(2);
  const [description, setDescription] = useState('');
  const [descriptionMissing, setDescriptionMissing] = useState(false);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [photoProblem, setPhotoProblem] = useState<PhotoProblem | null>(null);
  const [urgent, setUrgent] = useState(initialUrgent);
  const [choice, setChoice] = useState<number | 'new' | null>(null);
  const [draft, setDraft] = useState<AddressDraft>(emptyAddress);
  const [problem, setProblem] = useState<AddressProblem | null>(null);
  const [saveAddress, setSaveAddress] = useState(true);
  const [timeSlot, setTimeSlot] = useState<TimeSlot>('ASAP');
  const addresses = useAddresses();
  const districts = useDistricts();
  const create = useCreateOrder();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  const photoIds = useRef(0);
  const photosRef = useRef(photos);
  photosRef.current = photos;

  useEffect(() => () => photosRef.current.forEach((photo) => revoke(photo.url)), []);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step]);

  const onSite = service.priceKind === 'ON_SITE';
  const price = quote(service, urgent);
  const saved = addresses.data ?? [];
  const selected = choice ?? saved[0]?.id ?? 'new';
  const canSave = saved.length < ADDRESS_LIMIT;
  const slots = urgent ? (['ASAP'] as const) : timeSlots;
  const serviceName = isServiceKey(service.key) ? t.categories.services[service.key] : service.key;
  const descriptionReady = description.trim().length >= MIN_ON_SITE_DESCRIPTION;
  const addressOptions: { value: number | 'new'; text: string }[] = [
    ...saved.map((address) => ({ value: address.id, text: addressLine(address, districts.data, t) })),
    { value: 'new', text: t.order.newAddress },
  ];

  const addPhotos = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    let issue: PhotoProblem | null = null;
    const next = [...photos];
    for (const file of files) {
      if (!PHOTO_TYPES.includes(file.type)) {
        issue = 'PHOTO_INVALID';
        continue;
      }
      if (file.size > MAX_PHOTO_BYTES) {
        issue = 'tooBig';
        continue;
      }
      if (next.length >= MAX_PHOTOS) {
        issue = 'PHOTO_LIMIT';
        break;
      }
      photoIds.current += 1;
      next.push({ id: photoIds.current, file, url: previewUrl(file) });
    }
    setPhotos(next);
    setPhotoProblem(issue);
  };

  const removePhoto = (photo: Photo) => {
    revoke(photo.url);
    setPhotos((list) => list.filter((item) => item.id !== photo.id));
    setPhotoProblem(null);
  };

  const toggleUrgent = (value: boolean) => {
    setUrgent(value);
    if (value) {
      setTimeSlot('ASAP');
    }
  };

  const next = () => {
    if (onSite && !descriptionReady) {
      setDescriptionMissing(true);
      return;
    }
    setDescriptionMissing(false);
    setStep(3);
  };

  const submit = () => {
    if (create.isPending) {
      return;
    }
    const input: CreateOrderInput = {
      serviceKey: service.key,
      description: description.trim(),
      urgent,
      timeSlot: urgent ? 'ASAP' : timeSlot,
      clientKey,
    };
    if (selected === 'new') {
      const issue = addressProblem(draft);
      setProblem(issue);
      if (issue) {
        return;
      }
      input.address = { ...toNewAddress(draft), save: canSave && saveAddress };
    } else {
      input.addressId = selected;
    }
    create.reset();
    create.mutate(
      { input, photos: photos.map((photo) => photo.file) },
      {
        onSuccess: ({ order, photosFailed }) =>
          navigate(`/mijoz/buyurtmalar/${order.id}`, {
            replace: true,
            state: { created: true, photosFailed },
          }),
      },
    );
  };

  const photoText =
    photoProblem === 'tooBig' ? t.order.photoTooBig : photoProblem ? t.errors[photoProblem] : undefined;
  const descriptionHintId = `${ids}-description-hint`;
  const descriptionErrorId = `${ids}-description-error`;
  const photosHintId = `${ids}-photos-hint`;
  const backTo = `/mijoz/xizmat/${service.category}${initialUrgent ? '?shoshilinch=1' : ''}`;

  return (
    <CustomerScreen title={serviceName} tabs={false}>
      <BackLink to={backTo}>{t.categories.titles[service.category]}</BackLink>
      <div className="flex items-center gap-3">
        <span
          className={`flex size-12 shrink-0 items-center justify-center rounded-[14px] ${
            service.category === 'elektr' ? 'bg-accent text-on-accent' : 'bg-brand-tint text-brand-ink'
          }`}
        >
          <CategoryIcon slug={service.category} />
        </span>
        <h1 className="m-0 font-display text-[24px] leading-tight font-bold tracking-tight">{serviceName}</h1>
      </div>
      <Steps step={step} />

      {step === 2 ? (
        <section className="flex flex-col gap-4">
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="m-0 font-display text-xl leading-snug font-semibold outline-none"
          >
            {t.order.problemTitle}
          </h2>
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={`${ids}-description`}
              className="text-[11px] font-semibold tracking-[0.08em] text-brand-ink uppercase"
            >
              {t.order.description}
            </label>
            <textarea
              id={`${ids}-description`}
              name="description"
              value={description}
              onChange={(event) => {
                setDescription(event.target.value);
                if (descriptionMissing && event.target.value.trim().length >= MIN_ON_SITE_DESCRIPTION) {
                  setDescriptionMissing(false);
                }
              }}
              rows={4}
              maxLength={MAX_DESCRIPTION}
              required={onSite}
              aria-invalid={descriptionMissing || undefined}
              aria-describedby={`${descriptionHintId}${descriptionMissing ? ` ${descriptionErrorId}` : ''}`}
              className="box-border min-h-28 w-full resize-y rounded-[14px] border border-line-strong bg-surface/75 px-4 py-3 font-sans text-base text-ink outline-none focus:border-brand-ink focus:ring-2 focus:ring-brand/30"
            />
            <p id={descriptionHintId} className="m-0 flex justify-between gap-3 text-sm text-muted">
              <span>{onSite ? t.order.descriptionRequired : t.order.descriptionOptional}</span>
              <span aria-hidden="true" className="shrink-0 tabular-nums">
                {description.length}/{MAX_DESCRIPTION}
              </span>
            </p>
            {descriptionMissing && (
              <p id={descriptionErrorId} role="alert" className="m-0 text-sm font-medium text-error">
                {t.errors.DESCRIPTION_REQUIRED}
              </p>
            )}
          </div>

          <div role="status">
            {onSite && descriptionReady && (
              <div className="pop flex flex-col gap-1 rounded-[18px] border border-accent/70 bg-accent/15 p-3.5 text-ink">
                <p className="m-0 text-base font-semibold">{t.order.feeTitle(formatAmount(price.total))}</p>
                <p className="m-0 text-sm text-ink">{t.order.feeNote}</p>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <label
              className={`glass box-border flex min-h-16 cursor-pointer items-center gap-3 rounded-[18px] p-3.5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand ${
                photos.length >= MAX_PHOTOS ? 'cursor-not-allowed opacity-60' : ''
              }`}
            >
              <input
                type="file"
                accept={PHOTO_TYPES.join(',')}
                multiple
                onChange={addPhotos}
                disabled={photos.length >= MAX_PHOTOS}
                aria-describedby={photosHintId}
                className="sr-only"
              />
              <span className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-brand-tint text-brand-ink">
                <CameraIcon />
              </span>
              <span className="flex flex-col">
                <span className="text-base font-semibold">{t.order.photos}</span>
                <span id={photosHintId} className="text-sm text-muted">
                  {t.order.photosHint}
                </span>
              </span>
            </label>
            {photos.length > 0 && (
              <ul className="m-0 grid list-none grid-cols-3 gap-2 p-0">
                {photos.map((photo, index) => (
                  <li
                    key={photo.id}
                    className="pop relative aspect-square overflow-hidden rounded-[14px] bg-brand-tint"
                  >
                    {photo.url ? (
                      <img
                        src={photo.url}
                        alt={t.order.photoAlt(String(index + 1))}
                        className="size-full object-cover"
                      />
                    ) : (
                      <span className="flex size-full items-center justify-center text-brand-ink">
                        <CameraIcon />
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => removePhoto(photo)}
                      aria-label={t.order.removePhoto(String(index + 1))}
                      className="absolute top-1 right-1 flex size-11 items-center justify-center rounded-full border-0 bg-transparent p-0"
                    >
                      <span className="flex size-7 items-center justify-center rounded-full bg-[#0b1b3f]/70 text-white">
                        <CloseIcon size={14} />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {photoText && (
              <p role="alert" className="m-0 text-sm font-medium text-error">
                {photoText}
              </p>
            )}
          </div>

          {service.category === 'elektr' && (
            <p className="m-0 flex items-start gap-2.5 rounded-[18px] border border-error/30 bg-error/10 p-3.5 text-sm leading-snug font-medium text-error">
              <WarningIcon size={20} />
              {t.order.danger}
            </p>
          )}

          <label className="glass box-border flex min-h-16 cursor-pointer items-center gap-3 rounded-[18px] p-3.5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand">
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-base font-semibold">{t.order.urgent}</span>
              <span className="text-sm text-muted">{t.order.urgentHint}</span>
            </span>
            <input
              type="checkbox"
              role="switch"
              checked={urgent}
              onChange={(event) => toggleUrgent(event.target.checked)}
              className="sr-only"
            />
            <span
              aria-hidden="true"
              className={`relative h-8 w-14 shrink-0 rounded-full transition-colors duration-300 ${
                urgent ? 'bg-[#dc2626]' : 'bg-line-strong'
              }`}
            >
              <span
                className={`absolute top-1 left-1 size-6 rounded-full bg-white shadow transition-transform duration-300 ${
                  urgent ? 'translate-x-6' : ''
                }`}
              />
            </span>
          </label>

          <Button variant="primary" onClick={next}>
            {t.order.next}
          </Button>
        </section>
      ) : (
        <section className="flex flex-col gap-4">
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="m-0 font-display text-xl leading-snug font-semibold outline-none"
          >
            {t.order.steps.place}
          </h2>

          <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
            <legend className="mb-2 p-0 text-base font-semibold">{t.order.address}</legend>
            {addresses.isPending && <Loading />}
            {addresses.isError && <LoadError error={addresses.error} onRetry={() => addresses.refetch()} />}
            {saved.length > 0 &&
              addressOptions.map((option) => (
                <label
                  key={option.value}
                  className={`box-border flex min-h-14 cursor-pointer items-center gap-3 rounded-[16px] border px-4 py-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand ${
                    selected === option.value ? 'border-brand-ink bg-brand-tint' : 'glass'
                  }`}
                >
                  <input
                    type="radio"
                    name={`${ids}-address`}
                    checked={selected === option.value}
                    onChange={() => {
                      setChoice(option.value);
                      setProblem(null);
                    }}
                    className="size-5 shrink-0 accent-brand"
                  />
                  <span className="min-w-0 text-base">{option.text}</span>
                </label>
              ))}
          </fieldset>

          {selected === 'new' && !addresses.isPending && (
            <Card>
              <AddressFields
                value={draft}
                onChange={(value) => {
                  setDraft(value);
                  if (problem && !addressProblem(value)) {
                    setProblem(null);
                  }
                }}
                districts={districts.data}
                problem={problem}
              />
              {canSave && (
                <label className="flex min-h-11 cursor-pointer items-center gap-3 text-base">
                  <input
                    type="checkbox"
                    checked={saveAddress}
                    onChange={(event) => setSaveAddress(event.target.checked)}
                    className="size-5 shrink-0 accent-brand"
                  />
                  {t.order.saveAddress}
                </label>
              )}
            </Card>
          )}

          <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
            <legend className="mb-2 p-0 text-base font-semibold">{t.order.time}</legend>
            <div className="flex flex-wrap gap-2">
              {slots.map((slot) => {
                const chosen = urgent ? slot === 'ASAP' : timeSlot === slot;
                return (
                  <label
                    key={slot}
                    className={`box-border flex h-11 cursor-pointer items-center rounded-full px-4 text-base font-semibold transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand has-[:focus-visible]:ring-offset-2 ${
                      chosen ? 'bg-brand text-on-brand' : 'glass text-ink'
                    }`}
                  >
                    <input
                      type="radio"
                      name={`${ids}-time`}
                      checked={chosen}
                      onChange={() => setTimeSlot(slot)}
                      className="sr-only"
                    />
                    {t.order.slots[slot]}
                  </label>
                );
              })}
            </div>
            {urgent && <p className="m-0 text-sm text-muted">{t.order.urgentAsap}</p>}
          </fieldset>

          <PriceBreakdown price={price} title={t.order.summary} />

          <FormError message={create.error ? errorText(create.error, t) : undefined} />

          <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3">
            <Button variant="outline" onClick={() => setStep(2)} disabled={create.isPending}>
              {t.order.back}
            </Button>
            <Button variant="primary" onClick={submit} busy={create.isPending} disabled={create.isPending}>
              {create.isPending ? t.order.sending : t.order.submit}
            </Button>
          </div>
        </section>
      )}
    </CustomerScreen>
  );
}
