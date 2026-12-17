import { OrderStatus, PriceKind } from '@prisma/client';
import { httpError } from '../common/http-errors';
import { asRecord, isDbId } from '../common/parse';
import { orderError } from '../orders/order.errors';

const ORDER_STATUSES: readonly OrderStatus[] = Object.values(OrderStatus);
const PRICE_KINDS: readonly PriceKind[] = Object.values(PriceKind);
const AMOUNT_MIN = 1000;
const AMOUNT_MAX = 50_000_000;
const AMOUNT_STEP = 1000;
const QUERY_MAX = 50;

export type PriceInput = { priceKind: PriceKind; amount: number | null; active: boolean };

export function parseOrderStatus(value: unknown): OrderStatus | null {
  if (value === undefined) return null;
  if (typeof value !== 'string' || !(ORDER_STATUSES as readonly string[]).includes(value))
    throw httpError('BAD_REQUEST');
  return value as OrderStatus;
}

export function parseWaiting(value: unknown): boolean {
  if (value === undefined) return false;
  if (value === '1') return true;
  throw httpError('BAD_REQUEST');
}

export function parseMasterId(body: unknown): number {
  const masterId = asRecord(body).masterId;
  if (!isDbId(masterId)) throw httpError('BAD_REQUEST');
  return masterId;
}

function isAmount(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= AMOUNT_MIN &&
    value <= AMOUNT_MAX &&
    value % AMOUNT_STEP === 0
  );
}

export function parsePrice(body: unknown): PriceInput {
  const raw = asRecord(body);
  const { priceKind, amount, active } = raw;
  if (typeof priceKind !== 'string' || !(PRICE_KINDS as readonly string[]).includes(priceKind))
    throw orderError('PRICE_INVALID');
  if (typeof active !== 'boolean') throw orderError('PRICE_INVALID');
  if (priceKind === 'ON_SITE') {
    if (amount !== null) throw orderError('PRICE_INVALID');
    return { priceKind, amount: null, active };
  }
  if (!isAmount(amount)) throw orderError('PRICE_INVALID');
  return { priceKind: priceKind as PriceKind, amount, active };
}

export function parseUserQuery(value: unknown): string {
  if (value === undefined) return '';
  if (typeof value !== 'string') throw httpError('BAD_REQUEST');
  const trimmed = value.trim();
  if (trimmed.length > QUERY_MAX) throw httpError('BAD_REQUEST');
  return trimmed;
}
