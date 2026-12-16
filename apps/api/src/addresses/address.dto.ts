import { httpError } from '../common/http-errors';
import { asRecord, isCoordinate, isDbId, isPresent, isText } from '../common/parse';
import { orderError } from '../orders/order.errors';

export type AddressInput = {
  districtId: number;
  street: string;
  house: string;
  apartment: string | null;
  landmark: string | null;
  latitude: number | null;
  longitude: number | null;
};

const STREET_MIN = 2;
const STREET_MAX = 120;
const HOUSE_MAX = 20;
const APARTMENT_MAX = 20;
const LANDMARK_MAX = 120;
const LATITUDE_MAX = 90;
const LONGITUDE_MAX = 180;

function optionalText(value: unknown, max: number): string | null {
  if (value === undefined || value === null) return null;
  if (!isText(value)) throw orderError('ADDRESS_INVALID');
  const trimmed = value.trim();
  if (trimmed.length > max) throw orderError('ADDRESS_INVALID');
  return trimmed === '' ? null : trimmed;
}

function parseHouse(value: unknown): string {
  const house = isText(value) ? value.trim() : '';
  if (house.length < 1 || house.length > HOUSE_MAX) throw orderError('HOUSE_REQUIRED');
  return house;
}

function parseCoordinates(raw: Record<string, unknown>): Pick<AddressInput, 'latitude' | 'longitude'> {
  if (!isPresent(raw.latitude) && !isPresent(raw.longitude)) return { latitude: null, longitude: null };
  if (!isCoordinate(raw.latitude, LATITUDE_MAX) || !isCoordinate(raw.longitude, LONGITUDE_MAX)) {
    throw httpError('BAD_REQUEST');
  }
  return { latitude: raw.latitude, longitude: raw.longitude };
}

export function parseAddress(body: unknown): AddressInput {
  const raw = asRecord(body);
  if (!isDbId(raw.districtId)) throw orderError('DISTRICT_INVALID');
  const street = isText(raw.street) ? raw.street.trim() : '';
  if (street.length < STREET_MIN || street.length > STREET_MAX) throw orderError('ADDRESS_INVALID');
  const house = parseHouse(raw.house);
  return {
    districtId: raw.districtId,
    street,
    house,
    apartment: optionalText(raw.apartment, APARTMENT_MAX),
    landmark: optionalText(raw.landmark, LANDMARK_MAX),
    ...parseCoordinates(raw),
  };
}

export function addressText(address: Pick<AddressInput, 'street' | 'house' | 'apartment' | 'landmark'>): string {
  const house = address.house ? `, ${address.house}` : '';
  const apartment = address.apartment ? `, ${address.apartment}` : '';
  const landmark = address.landmark ? ` (${address.landmark})` : '';
  return `${address.street}${house}${apartment}${landmark}`;
}
