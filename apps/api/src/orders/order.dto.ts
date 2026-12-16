import { TimeSlot } from '@prisma/client';
import { AddressInput, parseAddress } from '../addresses/address.dto';
import { httpError } from '../common/http-errors';
import { asRecord, isDbId, isPresent, isText } from '../common/parse';
import { orderError } from './order.errors';

export const DESCRIPTION_MIN = 10;
const DESCRIPTION_MAX = 1000;
const SERVICE_KEY_MAX = 64;
const CLIENT_KEY_MIN = 8;
const CLIENT_KEY_MAX = 64;
const REASON_MIN = 3;
const REASON_MAX = 300;
const TIME_SLOTS: readonly TimeSlot[] = ['ASAP', 'TODAY', 'TOMORROW'];

export type PlaceInput = { kind: 'saved'; addressId: number } | { kind: 'new'; address: AddressInput; save: boolean };

export type OrderInput = {
  serviceKey: string;
  description: string;
  urgent: boolean;
  timeSlot: TimeSlot;
  clientKey: string;
  place: PlaceInput;
};

function isTimeSlot(value: unknown): value is TimeSlot {
  return typeof value === 'string' && (TIME_SLOTS as readonly string[]).includes(value);
}

function parseDescription(value: unknown): string {
  if (value === undefined || value === null) return '';
  if (!isText(value)) throw orderError('DESCRIPTION_REQUIRED');
  const trimmed = value.trim();
  if (trimmed.length > DESCRIPTION_MAX) throw orderError('DESCRIPTION_LONG');
  return trimmed;
}

function parsePlace(raw: Record<string, unknown>): PlaceInput {
  const hasId = isPresent(raw.addressId);
  const hasNew = isPresent(raw.address);
  if (hasId === hasNew) throw orderError('ADDRESS_INVALID');
  if (hasId) {
    if (!isDbId(raw.addressId)) throw orderError('ADDRESS_INVALID');
    return { kind: 'saved', addressId: raw.addressId };
  }
  if (typeof raw.address !== 'object' || Array.isArray(raw.address)) throw orderError('ADDRESS_INVALID');
  const save = asRecord(raw.address).save ?? false;
  if (typeof save !== 'boolean') throw orderError('ADDRESS_INVALID');
  return { kind: 'new', address: parseAddress(raw.address), save };
}

export function parseOrder(body: unknown): OrderInput {
  const raw = asRecord(body);
  const serviceKey = raw.serviceKey;
  if (!isText(serviceKey) || serviceKey === '' || serviceKey.length > SERVICE_KEY_MAX) {
    throw orderError('SERVICE_INVALID');
  }
  const description = parseDescription(raw.description);
  const urgent = raw.urgent ?? false;
  if (typeof urgent !== 'boolean') throw httpError('BAD_REQUEST');
  const timeSlot = urgent ? 'ASAP' : raw.timeSlot;
  if (!isTimeSlot(timeSlot)) throw orderError('TIME_INVALID');
  const clientKey = raw.clientKey;
  if (!isText(clientKey) || clientKey.length < CLIENT_KEY_MIN || clientKey.length > CLIENT_KEY_MAX) {
    throw httpError('BAD_REQUEST');
  }
  return { serviceKey, description, urgent, timeSlot, clientKey, place: parsePlace(raw) };
}

export function parseCancelReason(body: unknown): string {
  const reason = asRecord(body).reason;
  const trimmed = isText(reason) ? reason.trim() : '';
  if (trimmed.length < REASON_MIN || trimmed.length > REASON_MAX) throw orderError('CANCEL_REASON_REQUIRED');
  return trimmed;
}
