import { useId } from 'react';
import type { District } from '../catalog/hooks';
import { useT } from '../i18n/LanguageProvider';
import { districtName } from '../orders/format';
import type { NewAddress } from '../orders/types';
import { Field } from './Field';

export type AddressDraft = { districtId: string; street: string; apartment: string; landmark: string };

export type AddressProblem = 'DISTRICT_INVALID' | 'ADDRESS_INVALID';

export const emptyAddress: AddressDraft = { districtId: '', street: '', apartment: '', landmark: '' };

export function addressProblem(draft: AddressDraft): AddressProblem | null {
  if (!draft.districtId) {
    return 'DISTRICT_INVALID';
  }
  if (draft.street.trim().length < 2) {
    return 'ADDRESS_INVALID';
  }
  return null;
}

export function toNewAddress(draft: AddressDraft): NewAddress {
  const apartment = draft.apartment.trim();
  const landmark = draft.landmark.trim();
  return {
    districtId: Number(draft.districtId),
    street: draft.street.trim(),
    ...(apartment ? { apartment } : {}),
    ...(landmark ? { landmark } : {}),
  };
}

export function AddressFields({
  value,
  onChange,
  districts,
  problem,
}: {
  value: AddressDraft;
  onChange: (next: AddressDraft) => void;
  districts: District[] | undefined;
  problem: AddressProblem | null;
}) {
  const t = useT();
  const id = useId();
  const errorId = `${id}-error`;
  const set = (key: keyof AddressDraft) => (event: { target: { value: string } }) =>
    onChange({ ...value, [key]: event.target.value });
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={`${id}-district`}
          className="text-[11px] font-semibold tracking-[0.08em] text-brand-ink uppercase"
        >
          {t.order.district}
        </label>
        <select
          id={`${id}-district`}
          name="districtId"
          value={value.districtId}
          onChange={set('districtId')}
          aria-invalid={problem === 'DISTRICT_INVALID' || undefined}
          aria-describedby={problem === 'DISTRICT_INVALID' ? errorId : undefined}
          className="box-border h-14 w-full rounded-[14px] border border-line bg-surface/75 px-3.5 text-base text-ink outline-none focus:border-brand-ink focus:ring-2 focus:ring-brand/30"
        >
          <option value="">{t.order.districtPlaceholder}</option>
          {districts?.map((district) => (
            <option key={district.id} value={String(district.id)}>
              {districtName(district.id, districts, t)}
            </option>
          ))}
        </select>
      </div>
      <Field
        label={t.order.street}
        name="street"
        value={value.street}
        onChange={set('street')}
        maxLength={120}
        autoComplete="street-address"
        aria-invalid={problem === 'ADDRESS_INVALID' || undefined}
        describedBy={problem === 'ADDRESS_INVALID' ? errorId : undefined}
      />
      <Field
        label={t.order.apartment}
        name="apartment"
        value={value.apartment}
        onChange={set('apartment')}
        maxLength={20}
      />
      <Field
        label={t.order.landmark}
        name="landmark"
        value={value.landmark}
        onChange={set('landmark')}
        maxLength={120}
      />
      {problem && (
        <p id={errorId} role="alert" className="m-0 text-sm font-medium text-error">
          {t.errors[problem]}
        </p>
      )}
    </div>
  );
}
