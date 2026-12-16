import { asRecord, isDbId, isText } from '../common/parse';
import { orderError } from '../orders/order.errors';

export type AddressInput = { districtId: number; street: string; apartment: string | null; landmark: string | null };

const STREET_MIN = 2;
const STREET_MAX = 120;
const APARTMENT_MAX = 20;
const LANDMARK_MAX = 120;

function optionalText(value: unknown, max: number): string | null {
  if (value === undefined || value === null) return null;
  if (!isText(value)) throw orderError('ADDRESS_INVALID');
  const trimmed = value.trim();
  if (trimmed.length > max) throw orderError('ADDRESS_INVALID');
  return trimmed === '' ? null : trimmed;
}

export function parseAddress(body: unknown): AddressInput {
  const raw = asRecord(body);
  if (!isDbId(raw.districtId)) throw orderError('DISTRICT_INVALID');
  const street = isText(raw.street) ? raw.street.trim() : '';
  if (street.length < STREET_MIN || street.length > STREET_MAX) throw orderError('ADDRESS_INVALID');
  return {
    districtId: raw.districtId,
    street,
    apartment: optionalText(raw.apartment, APARTMENT_MAX),
    landmark: optionalText(raw.landmark, LANDMARK_MAX),
  };
}

export function addressText(address: Pick<AddressInput, 'street' | 'apartment' | 'landmark'>): string {
  const apartment = address.apartment ? `, ${address.apartment}` : '';
  const landmark = address.landmark ? ` (${address.landmark})` : '';
  return `${address.street}${apartment}${landmark}`;
}
